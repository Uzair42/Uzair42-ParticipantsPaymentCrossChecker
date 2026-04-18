import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb, getUserByEmail, upsertUser, getParticipantByUserId, createParticipant } from "../mongodb";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { ONE_YEAR_MS, COOKIE_NAME } from "@shared/const";
import { sdk } from "../_core/sdk";
import { getSessionCookieOptions } from "../_core/cookies";
import { OAuth2Client } from "google-auth-library";

const SEMESTERS = z.enum(["2", "4", "6", "8", "ADP"]);
const SHIFTS = z.enum(["morning", "evening"]);

export const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user),
  
  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { success: true } as const;
  }),

  /**
   * Participant registration — NO Google, NO password.
   * Creates user + participant record + auto-logs them in with a session cookie.
   */
  participantRegister: publicProcedure
    .input(
      z.object({
        name: z.string().min(1, "Name is required"),
        email: z.string().email("Valid email is required"),
        phone: z.string().min(10, "Valid phone number is required"),
        rollNumber: z.string().min(1, "Roll number is required"),
        semester: SEMESTERS,
        shift: SHIFTS,
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();

      // Check if email already registered
      const existing = await getUserByEmail(input.email);
      if (existing) {
        // Check if they already have a participant record
        const existingParticipant = await getParticipantByUserId(existing._id!);
        if (existingParticipant) {
          // Auto-login existing participant
          const sessionToken = await sdk.createSessionToken(existing.openId, {
            name: existing.name,
            expiresInMs: ONE_YEAR_MS,
          });
          const cookieOptions = getSessionCookieOptions(ctx.req);
          ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
          return { success: false, error: "Already registered. You have been signed in.", participant: existingParticipant };
        }
      }

      // Create user record (or get existing)
      const openId = existing?.openId || `participant_${nanoid()}`;
      const user = await upsertUser({
        openId,
        name: input.name,
        email: input.email,
        loginMethod: "direct",
        role: "participant",
      });

      // Create participant record
      const participant = await createParticipant({
        userId: user._id!,
        name: input.name,
        email: input.email,
        phone: input.phone,
        rollNumber: input.rollNumber,
        semester: input.semester,
        shift: input.shift,
      });

      // Auto-login: set session cookie
      const sessionToken = await sdk.createSessionToken(openId, {
        name: input.name,
        expiresInMs: ONE_YEAR_MS,
      });
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      return { success: true, participant };
    }),

  /**
   * Participant sign-in — just email + roll number, no password needed.
   */
  participantLogin: publicProcedure
    .input(
      z.object({
        email: z.string().email("Valid email is required"),
        rollNumber: z.string().min(1, "Roll number is required"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      const user = await getUserByEmail(input.email);
      if (!user) {
        throw new Error("No account found with this email. Please register first.");
      }

      // Verify roll number matches
      const participant = await getParticipantByUserId(user._id!);
      if (!participant || participant.rollNumber !== input.rollNumber) {
        throw new Error("Email and roll number do not match our records.");
      }

      // Set session cookie
      const sessionToken = await sdk.createSessionToken(user.openId, {
        name: user.name,
        expiresInMs: ONE_YEAR_MS,
      });
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      return { success: true, user: { name: user.name, email: user.email, role: user.role } };
    }),

  /**
   * Admin login with email + password
   */
  login: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const user = await getUserByEmail(input.email);
      if (!user || !user.hashedPassword) {
        throw new Error("Invalid email or password");
      }
      const isValid = await bcrypt.compare(input.password, user.hashedPassword);
      if (!isValid) {
        throw new Error("Invalid email or password");
      }
      
      const sessionToken = await sdk.createSessionToken(user.openId, {
        name: user.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      
      return { success: true, user };
    }),
    
  /**
   * Admin registration with email + password
   */
  register: publicProcedure
    .input(z.object({ name: z.string(), email: z.string().email(), password: z.string().min(6) }))
    .mutation(async ({ input, ctx }) => {
      const existing = await getUserByEmail(input.email);
      if (existing) {
        throw new Error("Email already registered");
      }
      const hashedPassword = await bcrypt.hash(input.password, 10);
      const db = await getDb();
      const openId = `loc_${nanoid()}`;
      if (db) {
        await upsertUser({
          openId,
          name: input.name,
          email: input.email,
          loginMethod: "email",
          hashedPassword,
        });
      }
      
      const sessionToken = await sdk.createSessionToken(openId, {
        name: input.name,
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      
      return { success: true };
    }),

  /**
   * Google login (for admins only now)
   */
  googleLogin: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const client = new OAuth2Client(process.env.VITE_GOOGLE_CLIENT_ID);
      const ticket = await client.verifyIdToken({
        idToken: input.token,
        audience: process.env.VITE_GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        throw new Error("Invalid Google token");
      }
      
      let user = await getUserByEmail(payload.email);
      let openId = user?.openId;
      if (!user) {
        openId = `google_${payload.sub}`;
        const db = await getDb();
        if (db) {
          await upsertUser({
            openId,
            name: payload.name || "Google User",
            email: payload.email,
            loginMethod: "google",
          });
          user = await getUserByEmail(payload.email);
        }
      }
      
      const sessionToken = await sdk.createSessionToken(openId!, {
        name: user?.name || payload.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      
      return { success: true };
    })
});

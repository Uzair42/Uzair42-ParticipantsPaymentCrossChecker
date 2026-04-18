import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb, getUserByEmail, upsertUser } from "../mongodb";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { ONE_YEAR_MS, COOKIE_NAME } from "@shared/const";
import { sdk } from "../_core/sdk";
import { getSessionCookieOptions } from "../_core/cookies";
import { OAuth2Client } from "google-auth-library";

export const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user),
  
  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { success: true } as const;
  }),
  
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

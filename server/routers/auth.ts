import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { publicProcedure, router } from "../_core/trpc";
import { getSessionCookieOptions } from "../_core/cookies";
import { sdk } from "../_core/sdk";
import {
  createParticipant,
  getParticipantByEmailAndRollNumber,
  getParticipantsByRollNumber,
  getParticipantByUserId,
  getUserByEmail,
  upsertUser,
} from "../mongodb";
import { nanoid } from "nanoid";

const SEMESTERS = z.enum(["2", "4", "6", "8", "ADP"]);
const SHIFTS = z.enum(["morning", "evening"]);
const ADMIN_EMAIL = "murraycollege@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Party2026GMCIT_Honey";
const ADMIN_OPEN_ID = "admin_murray_college";
const ADMIN_NAME = "Murray College Admin";

export const authRouter = router({
  me: publicProcedure.query(({ ctx }) => {
    if (!ctx.user) {
      return null;
    }

    return {
      _id: ctx.user._id?.toString(),
      name: ctx.user.name,
      email: ctx.user.email,
      role: ctx.user.role,
    };
  }),

  adminLogin: publicProcedure
    .input(
      z.object({
        email: z.string().email("Valid email is required"),
        password: z.string().min(1, "Password is required"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (
        input.email.trim().toLowerCase() !== ADMIN_EMAIL ||
        input.password !== ADMIN_PASSWORD
      ) {
        throw new Error("Invalid admin email or password.");
      }

      const adminUser = await upsertUser({
        openId: ADMIN_OPEN_ID,
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        loginMethod: "direct",
        role: "admin",
      });

      const sessionToken = await sdk.createSessionToken(adminUser.openId, {
        name: adminUser.name,
      });

      ctx.res.cookie(
        COOKIE_NAME,
        sessionToken,
        getSessionCookieOptions(ctx.req)
      );

      return {
        success: true,
        user: {
          _id: adminUser._id?.toString(),
          name: adminUser.name,
          email: adminUser.email,
          role: adminUser.role,
        },
      };
    }),

  logout: publicProcedure.mutation(({ ctx }) => {
    ctx.res.clearCookie(COOKIE_NAME, getSessionCookieOptions(ctx.req));
    return { success: true } as const;
  }),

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
    .mutation(async ({ input }) => {
      const trimmedRollNumber = input.rollNumber.trim();
      const existingUser = await getUserByEmail(input.email);
      if (existingUser?.role === "admin") {
        throw new Error("This email is already in use for an admin account.");
      }

      if (existingUser?._id) {
        const existingParticipant = await getParticipantByUserId(existingUser._id);
        if (existingParticipant) {
          return {
            success: false,
            error: "Already registered.",
            participant: existingParticipant,
          };
        }
      }

      const openId = existingUser?.openId || `participant_${nanoid()}`;
      const user = await upsertUser({
        openId,
        name: input.name,
        email: input.email,
        loginMethod: "direct",
        role: "participant",
      });

      const participant = await createParticipant({
        userId: user._id!,
        name: input.name,
        email: input.email,
        phone: input.phone,
        rollNumber: trimmedRollNumber,
        semester: input.semester,
        shift: input.shift,
      });

      const matchingParticipants = await getParticipantsByRollNumber(trimmedRollNumber);
      const requiresManualReview = matchingParticipants.length > 1;

      return {
        success: true,
        participant,
        requiresManualReview,
        message: requiresManualReview
          ? "This roll number already exists in another registration. Your payment can still be submitted, but card approval will wait for admin review."
          : "Registration completed successfully.",
      };
    }),

  participantLogin: publicProcedure
    .input(
      z.object({
        email: z.string().email("Valid email is required"),
        rollNumber: z.string().min(1, "Roll number is required"),
      })
    )
    .mutation(async ({ input }) => {
      const participant = await getParticipantByEmailAndRollNumber(
        input.email,
        input.rollNumber.trim()
      );

      if (!participant) {
        throw new Error("Email and roll number do not match our records.");
      }

      return { success: true, participant };
    }),
});

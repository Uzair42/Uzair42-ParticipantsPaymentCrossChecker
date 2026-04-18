import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  createParticipant,
  getParticipantByEmailAndRollNumber,
  getParticipantByUserId,
  getUserByEmail,
  upsertUser,
} from "../mongodb";
import { nanoid } from "nanoid";

const SEMESTERS = z.enum(["2", "4", "6", "8", "ADP"]);
const SHIFTS = z.enum(["morning", "evening"]);

export const authRouter = router({
  me: publicProcedure.query(() => null),

  logout: publicProcedure.mutation(() => ({ success: true } as const)),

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
        rollNumber: input.rollNumber,
        semester: input.semester,
        shift: input.shift,
      });

      return { success: true, participant };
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
        input.rollNumber
      );

      if (!participant) {
        throw new Error("Email and roll number do not match our records.");
      }

      return { success: true, participant };
    }),
});

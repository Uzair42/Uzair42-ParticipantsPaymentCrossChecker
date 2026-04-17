import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import {
  createParticipant,
  createPaymentSubmission,
  getParticipantByUserId,
  getPaymentSubmissionByParticipantId,
  getInvitationCardByParticipantId,
  getUserById,
  Participant,
  PaymentSubmission,
  InvitationCard,
} from "../mongodb";
import { uploadFile, validateFile } from "../cloudinary";
import { sendPaymentApprovalEmail, sendPaymentRejectionEmail } from "../email";
import { ObjectId } from "mongodb";

const PAYMENT_METHODS = z.enum(["JazzCash", "EasyPaisa", "Allied Bank", "Other"]);
const SEMESTERS = z.enum(["2", "4", "6", "8", "ADP"]);
const SHIFTS = z.enum(["morning", "evening"]);

// Helper to convert user ID to ObjectId
function getUserObjectId(userId: string | number | ObjectId | undefined): ObjectId {
  if (!userId) throw new Error("User ID is required");
  if (userId instanceof ObjectId) return userId;
  if (typeof userId === "string") return new ObjectId(userId);
  // If it's a number, convert to string first
  return new ObjectId(String(userId));
}

export const participantRouter = router({
  /**
   * Register a participant with academic details
   */
  register: protectedProcedure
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
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      try {
        const userId = getUserObjectId(ctx.user.id);

        // Check if participant already exists
        const existingParticipant = await getParticipantByUserId(userId);

        if (existingParticipant) {
          return {
            success: false,
            error: "Participant already registered",
            participant: existingParticipant,
          };
        }

        // Create new participant
        const participant = await createParticipant({
          userId,
          name: input.name,
          email: input.email,
          phone: input.phone,
          rollNumber: input.rollNumber,
          semester: input.semester,
          shift: input.shift,
        });

        return {
          success: true,
          participant,
        };
      } catch (error) {
        console.error("Participant registration error:", error);
        throw new Error("Failed to register participant");
      }
    }),

  /**
   * Get participant profile
   */
  getProfile: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    try {
      const userId = getUserObjectId(ctx.user.id);
      const participant = await getParticipantByUserId(userId);

      if (!participant) {
        return null;
      }

      return participant;
    } catch (error) {
      console.error("Get participant profile error:", error);
      throw new Error("Failed to get participant profile");
    }
  }),

  /**
   * Submit payment with screenshot
   */
  submitPayment: protectedProcedure
    .input(
      z.object({
        accountName: z.string().min(1, "Account name is required"),
        accountNumber: z.string().min(1, "Account number is required"),
        paymentMethod: PAYMENT_METHODS,
        screenshotBase64: z.string().min(1, "Screenshot is required"),
        screenshotFileName: z.string().min(1, "File name is required"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      try {
        const userId = getUserObjectId(ctx.user.id);

        // Get participant
        const participant = await getParticipantByUserId(userId);

        if (!participant || !participant._id) {
          throw new Error("Participant not registered");
        }

        // Check if already has a pending or approved payment
        const existingPayment = await getPaymentSubmissionByParticipantId(
          participant._id
        );

        if (
          existingPayment &&
          (existingPayment.status === "pending" ||
            existingPayment.status === "approved")
        ) {
          return {
            success: false,
            error: `You already have a ${existingPayment.status} payment submission`,
          };
        }

        // Convert base64 to buffer
        const buffer = Buffer.from(input.screenshotBase64, "base64");

        // Create a File-like object for validation
        const file = {
          name: input.screenshotFileName,
          size: buffer.length,
          type: "image/jpeg", // Assume JPEG for now
        };

        // Validate file
        const validation = validateFile(
          file as unknown as File,
          5,
          ["image/jpeg", "image/png", "image/webp"]
        );

        if (!validation.valid) {
          return {
            success: false,
            error: validation.error,
          };
        }

        // Upload to Cloudinary
        const uploadResult = await uploadFile(
          buffer,
          input.screenshotFileName,
          `event-payments/${participant.rollNumber}`
        );

        // Create payment submission
        const payment = await createPaymentSubmission({
          participantId: participant._id,
          screenshotUrl: uploadResult.secureUrl,
          screenshotCloudinaryKey: uploadResult.publicId,
          accountName: input.accountName,
          accountNumber: input.accountNumber,
          paymentMethod: input.paymentMethod,
          status: "pending",
        });

        return {
          success: true,
          payment,
          message: "Payment submitted successfully. Admins will verify shortly.",
        };
      } catch (error) {
        console.error("Payment submission error:", error);
        throw new Error("Failed to submit payment");
      }
    }),

  /**
   * Get payment status
   */
  getPaymentStatus: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    try {
      const userId = getUserObjectId(ctx.user.id);
      const participant = await getParticipantByUserId(userId);

      if (!participant || !participant._id) {
        return null;
      }

      const payment = await getPaymentSubmissionByParticipantId(
        participant._id
      );

      if (!payment) {
        return null;
      }

      return {
        ...payment,
        participantId: payment.participantId.toString(),
        verifiedBy: payment.verifiedBy?.toString(),
      };
    } catch (error) {
      console.error("Get payment status error:", error);
      throw new Error("Failed to get payment status");
    }
  }),

  /**
   * Get invitation card details
   */
  getInvitationCard: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new Error("User not authenticated");
    }

    try {
      const userId = getUserObjectId(ctx.user.id);
      const participant = await getParticipantByUserId(userId);

      if (!participant || !participant._id) {
        return null;
      }

      const card = await getInvitationCardByParticipantId(participant._id);

      if (!card) {
        return null;
      }

      return {
        ...card,
        participantId: card.participantId.toString(),
        paymentSubmissionId: card.paymentSubmissionId.toString(),
      };
    } catch (error) {
      console.error("Get invitation card error:", error);
      throw new Error("Failed to get invitation card");
    }
  }),

  /**
   * Download invitation card (PDF or image)
   */
  downloadCard: protectedProcedure
    .input(
      z.object({
        format: z.enum(["pdf", "image"]),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.user) {
        throw new Error("User not authenticated");
      }

      try {
        const userId = getUserObjectId(ctx.user.id);
        const participant = await getParticipantByUserId(userId);

        if (!participant || !participant._id) {
          throw new Error("Participant not found");
        }

        const card = await getInvitationCardByParticipantId(participant._id);

        if (!card) {
          throw new Error("Invitation card not found");
        }

        const payment = await getPaymentSubmissionByParticipantId(
          participant._id
        );

        if (!payment || payment.status !== "approved") {
          throw new Error("Payment not approved");
        }

        return {
          success: true,
          card,
          participant,
          format: input.format,
        };
      } catch (error) {
        console.error("Download card error:", error);
        throw new Error("Failed to download card");
      }
    }),
});

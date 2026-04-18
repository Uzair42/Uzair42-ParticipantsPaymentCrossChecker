import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getAllPaymentSubmissions,
  getPaymentSubmissionById,
  getPaymentSubmissionsByStatus,
  updatePaymentSubmission,
  createInvitationCard,
  getAllAdmins,
  promoteUserToAdmin,
  getParticipantByUserId,
  getUserById,
  getInvitationCardByParticipantId,
} from "../mongodb";
import { deleteFile } from "../cloudinary";
import { generateQRCodeData, createQRCodePayload } from "../qrcode";
import { sendPaymentApprovalEmail, sendPaymentRejectionEmail, sendAdminNotificationEmail } from "../email";
import { ObjectId } from "mongodb";

// Helper to check if user is admin
function requireAdmin(userRole: string | undefined): void {
  if (userRole !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
}

// Helper to convert user ID to ObjectId
function getUserObjectId(userId: string | number | ObjectId | undefined): ObjectId {
  if (!userId) throw new Error("User ID is required");
  if (userId instanceof ObjectId) return userId;
  if (typeof userId === "string") return new ObjectId(userId);
  return new ObjectId(String(userId));
}

export const adminRouter = router({
  /**
   * List all payment submissions with pagination
   */
  listPayments: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        skip: z.number().min(0).default(0),
        status: z.enum(["pending", "approved", "rejected"]).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.user?.role);

      try {
        let payments;

        if (input.status) {
          payments = await getPaymentSubmissionsByStatus(input.status);
          // Apply pagination to filtered results
          payments = payments.slice(input.skip, input.skip + input.limit);
        } else {
          payments = await getAllPaymentSubmissions(input.limit, input.skip);
        }

        // Enrich with participant and user data
        const enrichedPayments = await Promise.all(
          payments.map(async (payment) => {
            const participant = await getParticipantByUserId(payment.participantId);
            const user = participant ? await getUserById(participant.userId) : null;

            return {
              ...payment,
              participantId: payment.participantId.toString(),
              verifiedBy: payment.verifiedBy?.toString(),
              participant: {
                rollNumber: participant?.rollNumber,
                semester: participant?.semester,
                shift: participant?.shift,
                phone: participant?.phone,
              },
              user: {
                name: user?.name,
                email: user?.email,
                phone: user?.phone,
              },
            };
          })
        );

        return {
          success: true,
          payments: enrichedPayments,
          total: payments.length,
        };
      } catch (error) {
        console.error("List payments error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list payments",
        });
      }
    }),

  /**
   * Get single payment submission details
   */
  getPaymentDetails: protectedProcedure
    .input(z.object({ paymentId: z.string() }))
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.user?.role);

      try {
        const payment = await getPaymentSubmissionById(new ObjectId(input.paymentId));

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        // Get participant and user details
        const participant = await getParticipantByUserId(payment.participantId);
        const user = participant ? await getUserById(participant.userId) : null;

        return {
          success: true,
          payment: {
            ...payment,
            participantId: payment.participantId.toString(),
            verifiedBy: payment.verifiedBy?.toString(),
          },
          participant,
          user,
        };
      } catch (error) {
        console.error("Get payment details error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get payment details",
        });
      }
    }),

  /**
   * Approve payment submission
   */
  approvePayment: protectedProcedure
    .input(
      z.object({
        paymentId: z.string(),
        adminNotes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.user?.role);

      try {
        const adminId = getUserObjectId(ctx.user?._id);
        const paymentId = new ObjectId(input.paymentId);

        // Get payment
        const payment = await getPaymentSubmissionById(paymentId);

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        // Update payment status
        const updatedPayment = await updatePaymentSubmission(paymentId, {
          status: "approved",
          verifiedBy: adminId,
          verifiedAt: new Date(),
          adminNotes: input.adminNotes,
        });

        if (!updatedPayment) {
          throw new Error("Failed to update payment");
        }

        // Generate invitation card
        const qrCodeData = generateQRCodeData();
        const card = await createInvitationCard({
          participantId: payment.participantId,
          paymentSubmissionId: paymentId,
          qrCodeData,
          cardGeneratedAt: new Date(),
        });

        // Get participant and user for email
        const participant = await getParticipantByUserId(payment.participantId);
        const user = participant ? await getUserById(participant.userId) : null;

        if (user?.email) {
          const downloadLink = `${process.env.FRONTEND_URL || "https://event.example.com"}/dashboard?card=${card._id}`;

          try {
            await sendPaymentApprovalEmail(user.email, user.name || "Participant", downloadLink);
          } catch (emailError) {
            console.error("Failed to send approval email:", emailError);
            // Don't fail the mutation if email fails
          }
        }

        return {
          success: true,
          payment: updatedPayment,
          card,
          message: "Payment approved and invitation card generated",
        };
      } catch (error) {
        console.error("Approve payment error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to approve payment",
        });
      }
    }),

  /**
   * Reject payment submission
   */
  rejectPayment: protectedProcedure
    .input(
      z.object({
        paymentId: z.string(),
        reason: z.string().min(1, "Rejection reason is required"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.user?.role);

      try {
        const adminId = getUserObjectId(ctx.user?._id);
        const paymentId = new ObjectId(input.paymentId);

        // Get payment
        const payment = await getPaymentSubmissionById(paymentId);

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        // Update payment status
        const updatedPayment = await updatePaymentSubmission(paymentId, {
          status: "rejected",
          verifiedBy: adminId,
          verifiedAt: new Date(),
          adminNotes: input.reason,
        });

        if (!updatedPayment) {
          throw new Error("Failed to update payment");
        }

        // Delete screenshot from Cloudinary
        try {
          await deleteFile(payment.screenshotCloudinaryKey);
        } catch (deleteError) {
          console.error("Failed to delete screenshot:", deleteError);
          // Don't fail the mutation if deletion fails
        }

        // Get participant and user for email
        const participant = await getParticipantByUserId(payment.participantId);
        const user = participant ? await getUserById(participant.userId) : null;

        if (user?.email) {
          try {
            await sendPaymentRejectionEmail(user.email, user.name || "Participant", input.reason);
          } catch (emailError) {
            console.error("Failed to send rejection email:", emailError);
            // Don't fail the mutation if email fails
          }
        }

        return {
          success: true,
          payment: updatedPayment,
          message: "Payment rejected and participant notified",
        };
      } catch (error) {
        console.error("Reject payment error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to reject payment",
        });
      }
    }),

  /**
   * Get all admins
   */
  listAdmins: protectedProcedure.query(async ({ ctx }) => {
    requireAdmin(ctx.user?.role);

    try {
      const admins = await getAllAdmins();

      return {
        success: true,
        admins: admins.map((admin) => ({
          _id: admin._id?.toString(),
          name: admin.name,
          email: admin.email,
          createdAt: admin.createdAt,
        })),
        total: admins.length,
      };
    } catch (error) {
      console.error("List admins error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to list admins",
      });
    }
  }),

  /**
   * Promote user to admin (super-admin only)
   */
  promoteToAdmin: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Only allow the owner/super-admin to promote users
      if (ctx.user?.role !== "admin" || ctx.user?.openId !== process.env.OWNER_OPEN_ID) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only super-admin can promote users",
        });
      }

      try {
        const updatedUser = await promoteUserToAdmin(new ObjectId(input.userId));

        if (!updatedUser) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "User not found",
          });
        }

        return {
          success: true,
          user: updatedUser,
          message: "User promoted to admin",
        };
      } catch (error) {
        console.error("Promote to admin error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to promote user",
        });
      }
    }),

  /**
   * Get dashboard statistics
   */
  getStats: protectedProcedure.query(async ({ ctx }) => {
    requireAdmin(ctx.user?.role);

    try {
      const pendingPayments = await getPaymentSubmissionsByStatus("pending");
      const approvedPayments = await getPaymentSubmissionsByStatus("approved");
      const rejectedPayments = await getPaymentSubmissionsByStatus("rejected");

      return {
        success: true,
        stats: {
          totalPending: pendingPayments.length,
          totalApproved: approvedPayments.length,
          totalRejected: rejectedPayments.length,
          totalSubmissions:
            pendingPayments.length + approvedPayments.length + rejectedPayments.length,
        },
      };
    } catch (error) {
      console.error("Get stats error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to get statistics",
      });
    }
  }),
});

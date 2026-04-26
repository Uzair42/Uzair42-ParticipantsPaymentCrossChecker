import { ObjectId } from "mongodb";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "../_core/trpc";
import {
  blockParticipant,
  createAdminMessage,
  createInvitationCard,
  deleteParticipant,
  deletePaymentSubmission,
  getAllAdmins,
  getAllParticipants,
  getAllPaymentSubmissions,
  getActiveEventSettings,
  getInvitationCardByParticipantId,
  getParticipantById,
  getParticipantsByRollNumber,
  getLatestPaymentSubmissionsByParticipantIds,
  getPaymentSubmissionById,
  getPaymentSubmissionByParticipantId,
  getPaymentSubmissionsByStatus,
  getUserById,
  promoteUserToAdmin,
  updateInvitationCard,
  upsertActiveEventSettings,
  updatePaymentSubmission,
  updateParticipant,
  getAllAdminMessages,
  addReplyToMessage,
  getMessagesByParticipantIdAdmin,
  markMessageReadWithTimestamp,
  getAllVisitors,
  createNotice,
  getAllNotices,
  deleteNotice,
  updateNotice,
} from "../mongodb";
import { deleteFile } from "../cloudinary";
import { createQRCodePayload, generateQRCodeData } from "../qrcode";
import { sendPaymentApprovalEmail, sendPaymentRejectionEmail, sendPersonalizedEmail } from "../email";
import { ObjectId } from "mongodb";
import { getTemplate, getTemplateList } from "../cardTemplates";

const eventSettingsSchema = z.object({
  eventCode: z.string().min(2, "Event code is required"),
  eventTitle: z.string().min(2, "Event title is required"),
  eventSubtitle: z.string().optional().default(""),
  eventDate: z.string().min(1, "Event date is required"),
  eventTime: z.string().min(1, "Event time is required"),
  venue: z.string().min(2, "Venue is required"),
  expiresAt: z.string().min(1, "Expiry is required"),
  instructions: z.string().optional().default(""),
  contactInfo: z.string().optional().default(""),
  mapLocation: z.object({
    lat: z.number(),
    lng: z.number(),
    zoom: z.number().min(1).max(20).default(15),
    venueName: z.string(),
    startLat: z.number(),
    startLng: z.number(),
    startName: z.string(),
  }).optional(),
});

async function getRollNumberReviewState(participantId: ObjectId) {
  const participant = await getParticipantById(participantId);

  if (!participant) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Participant not found",
    });
  }

  const matchingParticipants = await getParticipantsByRollNumber(participant.rollNumber);
  const latestPaymentsByParticipantId = await getLatestPaymentSubmissionsByParticipantIds(
    matchingParticipants.flatMap((entry) => (entry._id ? [entry._id] : []))
  );

  const conflicts = await Promise.all(
    matchingParticipants
      .filter((entry) => entry._id && entry._id.toString() !== participantId.toString())
      .map(async (entry) => {
        const latestPayment = entry._id
          ? latestPaymentsByParticipantId.get(entry._id.toString()) ?? null
          : null;

        if (!latestPayment || latestPayment.status === "rejected") {
          return null;
        }

        const user = await getUserById(entry.userId);

        return {
          participantId: entry._id!.toString(),
          name: entry.name,
          email: user?.email ?? entry.email,
          phone: entry.phone,
          semester: entry.semester,
          shift: entry.shift,
          paymentId: latestPayment._id?.toString() ?? null,
          paymentStatus: latestPayment.status,
          submittedAt: latestPayment.createdAt,
        };
      })
  );

  const activeConflicts = conflicts.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return {
    participant,
    hasActiveConflict: activeConflicts.length > 0,
    activeConflicts,
  };
}

async function assertNoDuplicateApprovalConflict(participantId: ObjectId) {
  const reviewState = await getRollNumberReviewState(participantId);

  if (reviewState.hasActiveConflict) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "Duplicate roll number detected. Review the conflicting participant records and reject the fake submission before approving or refreshing a card.",
    });
  }

  return reviewState;
}

async function buildInvitationCardForPayment(paymentId: ObjectId) {
  const payment = await getPaymentSubmissionById(paymentId);
  const settings = await getActiveEventSettings();

  if (!payment) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Payment not found",
    });
  }

  if (!settings) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Configure event details before generating cards",
    });
  }

  const participant = await getParticipantById(payment.participantId);

  if (!participant) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Participant not found",
    });
  }

  await assertNoDuplicateApprovalConflict(payment.participantId);

  const qrToken = generateQRCodeData();
  const qrPayload = createQRCodePayload(
    payment.participantId.toString(),
    qrToken,
    settings.eventCode,
    participant.name,
    participant.rollNumber
  );

  return {
    payment,
    participant,
    cardPayload: {
      qrToken,
      qrCodeData: qrPayload,
      eventCode: settings.eventCode,
      eventTitle: settings.eventTitle,
      eventSubtitle: settings.eventSubtitle,
      eventDate: settings.eventDate,
      eventTime: settings.eventTime,
      venue: settings.venue,
      expiresAt: settings.expiresAt,
      instructions: settings.instructions,
      contactInfo: settings.contactInfo,
      cardGeneratedAt: new Date(),
    },
  };
}

export const adminRouter = router({
  getEventSettings: publicProcedure.query(async () => {
    try {
      return {
        success: true,
        settings: await getActiveEventSettings(),
      };
    } catch (error) {
      console.error("Get event settings error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to load event settings",
      });
    }
  }),

  updateEventSettings: publicProcedure
    .input(eventSettingsSchema)
    .mutation(async ({ input }) => {
      try {
        const settings = await upsertActiveEventSettings({
          eventCode: input.eventCode,
          eventTitle: input.eventTitle,
          eventSubtitle: input.eventSubtitle || undefined,
          eventDate: input.eventDate,
          eventTime: input.eventTime,
          venue: input.venue,
          expiresAt: input.expiresAt,
          instructions: input.instructions || undefined,
          contactInfo: input.contactInfo || undefined,
          mapLocation: input.mapLocation,
        });

        return {
          success: true,
          settings,
        };
      } catch (error) {
        console.error("Update event settings error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to save event settings",
        });
      }
    }),

  listPayments: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).default(50),
        skip: z.number().min(0).default(0),
        status: z.enum(["pending", "approved", "rejected"]).optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        let payments;

        if (input.status) {
          payments = await getPaymentSubmissionsByStatus(input.status);
          payments = payments.slice(input.skip, input.skip + input.limit);
        } else {
          payments = await getAllPaymentSubmissions(input.limit, input.skip);
        }

        const enrichedPayments = await Promise.all(
          payments.map(async (payment) => {
            const participant = await getParticipantById(payment.participantId);
            const user = participant ? await getUserById(participant.userId) : null;
            const reviewState =
              participant && participant._id
                ? await getRollNumberReviewState(participant._id)
                : { hasActiveConflict: false, activeConflicts: [] };

            return {
              ...payment,
              participantId: payment.participantId.toString(),
              verifiedBy: payment.verifiedBy?.toString(),
              participant: {
                _id: participant?._id?.toString(),
                name: participant?.name,
                email: participant?.email,
                rollNumber: participant?.rollNumber,
                semester: participant?.semester,
                shift: participant?.shift,
                phone: participant?.phone,
                isBlocked: participant?.isBlocked,
              },
              user: {
                name: user?.name ?? participant?.name,
                email: user?.email ?? participant?.email,
                phone: user?.phone ?? participant?.phone,
              },
              duplicateReview: {
                hasConflict: reviewState.hasActiveConflict,
                conflictCount: reviewState.activeConflicts.length,
                conflicts: reviewState.activeConflicts,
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

  getPaymentDetails: publicProcedure
    .input(z.object({ paymentId: z.string() }))
    .query(async ({ input }) => {
      try {
        const payment = await getPaymentSubmissionById(new ObjectId(input.paymentId));

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        const participant = await getParticipantById(payment.participantId);
        const user = participant ? await getUserById(participant.userId) : null;
        const reviewState =
          participant && participant._id
            ? await getRollNumberReviewState(participant._id)
            : { hasActiveConflict: false, activeConflicts: [] };

        return {
          success: true,
          payment: {
            ...payment,
            participantId: payment.participantId.toString(),
            verifiedBy: payment.verifiedBy?.toString(),
          },
          participant,
          user,
          duplicateReview: {
            hasConflict: reviewState.hasActiveConflict,
            conflictCount: reviewState.activeConflicts.length,
            conflicts: reviewState.activeConflicts,
          },
        };
      } catch (error) {
        console.error("Get payment details error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to get payment details",
        });
      }
    }),

  approvePayment: publicProcedure
    .input(
      z.object({
        paymentId: z.string(),
        adminNotes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const paymentId = new ObjectId(input.paymentId);
        const payment = await getPaymentSubmissionById(paymentId);

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        // Generate QR card for ALL payments (both digital and cash)
        const { participant, cardPayload } = await buildInvitationCardForPayment(paymentId);

        const updatedPayment = await updatePaymentSubmission(paymentId, {
          status: "approved",
          verifiedAt: new Date(),
          adminNotes: input.adminNotes,
        });

        if (!updatedPayment) {
          throw new Error("Failed to update payment");
        }

        let card = await getInvitationCardByParticipantId(payment.participantId);
        if (!card) {
          card = await createInvitationCard({
            participantId: payment.participantId,
            paymentSubmissionId: paymentId,
            ...cardPayload,
          });
        } else {
          const updatedCard = await updateInvitationCard(card._id!, cardPayload);
          if (!updatedCard) {
            throw new Error("Failed to refresh invitation card");
          }
          card = updatedCard;
        }

        const user = participant ? await getUserById(participant.userId) : null;
        const recipientEmail = user?.email ?? participant?.email;
        const recipientName = user?.name ?? participant?.name ?? "Participant";

        if (recipientEmail) {
          const downloadLink = `${process.env.FRONTEND_URL || "https://event.example.com"}/dashboard?participantId=${payment.participantId.toString()}&card=${card._id}`;

          try {
            await sendPaymentApprovalEmail(recipientEmail, recipientName, downloadLink);
          } catch (emailError) {
            console.error("Failed to send approval email:", emailError);
          }
        }

        return {
          success: true,
          payment: updatedPayment,
          card,
          message: payment.paymentMethod === "Cash" 
            ? "Cash payment approved and QR card generated" 
            : "Payment approved and invitation card generated",
        };
      } catch (error) {
        console.error("Approve payment error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to approve payment",
        });
      }
    }),

  refreshCard: publicProcedure
    .input(
      z.object({
        paymentId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const paymentId = new ObjectId(input.paymentId);
        const { payment, cardPayload } = await buildInvitationCardForPayment(paymentId);

        if (payment.status !== "approved") {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Only approved participants can receive an updated card",
          });
        }

        let card = await getInvitationCardByParticipantId(payment.participantId);
        if (!card || !card._id) {
          card = await createInvitationCard({
            participantId: payment.participantId,
            paymentSubmissionId: paymentId,
            ...cardPayload,
          });
        } else {
          const updatedCard = await updateInvitationCard(card._id, cardPayload);
          if (!updatedCard) {
            throw new Error("Failed to update card");
          }
          card = updatedCard;
        }

        return {
          success: true,
          card,
          message: "Invitation card updated from current event settings",
        };
      } catch (error) {
        console.error("Refresh card error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to refresh card",
        });
      }
    }),

  refreshAllApprovedCards: publicProcedure
    .mutation(async () => {
      try {
        const approvedPayments = await getPaymentSubmissionsByStatus("approved");

        if (approvedPayments.length === 0) {
          return {
            success: true,
            message: "No approved payments found to refresh",
            total: 0,
            updated: 0,
            failed: 0,
          };
        }

        let updated = 0;
        let failed = 0;
        const errors: string[] = [];

        for (const payment of approvedPayments) {
          try {
            if (!payment._id) continue;

            const { cardPayload } = await buildInvitationCardForPayment(payment._id);

            let card = await getInvitationCardByParticipantId(payment.participantId);
            if (!card || !card._id) {
              card = await createInvitationCard({
                participantId: payment.participantId,
                paymentSubmissionId: payment._id,
                ...cardPayload,
              });
            } else {
              const updatedCard = await updateInvitationCard(card._id, cardPayload);
              if (!updatedCard) {
                throw new Error("Failed to update card");
              }
            }
            updated++;
          } catch (err: any) {
            failed++;
            const participant = await getParticipantById(payment.participantId);
            errors.push(`${participant?.name || payment.participantId.toString()}: ${err?.message || "Unknown error"}`);
            console.error(`Failed to refresh card for payment ${payment._id}:`, err);
          }
        }

        return {
          success: true,
          message: `Updated ${updated} of ${approvedPayments.length} cards${failed > 0 ? ` (${failed} failed)` : ""}`,
          total: approvedPayments.length,
          updated,
          failed,
          errors: errors.length > 0 ? errors.slice(0, 10) : undefined,
        };
      } catch (error) {
        console.error("Refresh all cards error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to refresh cards",
        });
      }
    }),

  rejectPayment: publicProcedure
    .input(
      z.object({
        paymentId: z.string(),
        reason: z.string().min(1, "Rejection reason is required"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const paymentId = new ObjectId(input.paymentId);
        const payment = await getPaymentSubmissionById(paymentId);

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        const updatedPayment = await updatePaymentSubmission(paymentId, {
          status: "rejected",
          verifiedAt: new Date(),
          adminNotes: input.reason,
        });

        if (!updatedPayment) {
          throw new Error("Failed to update payment");
        }

        // Only delete screenshot for digital payments
        if (payment.paymentMethod !== "Cash" && payment.screenshotCloudinaryKey) {
          try {
            await deleteFile(payment.screenshotCloudinaryKey);
          } catch (deleteError) {
            console.error("Failed to delete screenshot:", deleteError);
          }
        }

        const participant = await getParticipantById(payment.participantId);
        const user = participant ? await getUserById(participant.userId) : null;
        const recipientEmail = user?.email ?? participant?.email;
        const recipientName = user?.name ?? participant?.name ?? "Participant";

        if (recipientEmail) {
          try {
            await sendPaymentRejectionEmail(recipientEmail, recipientName, input.reason);
          } catch (emailError) {
            console.error("Failed to send rejection email:", emailError);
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

  listAdmins: publicProcedure.query(async () => {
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

  promoteToAdmin: publicProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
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

  getStats: publicProcedure.query(async () => {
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

  blockParticipant: publicProcedure
    .input(
      z.object({
        participantId: z.string(),
        isBlocked: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const participant = await blockParticipant(new ObjectId(input.participantId), input.isBlocked);

        if (!participant) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Participant not found",
          });
        }

        return {
          success: true,
          participant,
          message: `Participant ${input.isBlocked ? "blocked" : "unblocked"} successfully`,
        };
      } catch (error) {
        console.error("Block participant error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update participant block status",
        });
      }
    }),

  listParticipants: publicProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(500).default(100),
        skip: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      try {
        const participants = await getAllParticipants(input.limit, input.skip);

        const enrichedParticipants = await Promise.all(
          participants.map(async (participant) => {
            const user = await getUserById(participant.userId);
            // Get latest payment submission for this participant
            const latestPayment = participant._id
              ? await getPaymentSubmissionByParticipantId(participant._id)
              : null;
            // Get invitation card if exists
            const card = participant._id
              ? await getInvitationCardByParticipantId(participant._id)
              : null;

            return {
              _id: participant._id?.toString(),
              name: participant.name,
              email: participant.email,
              phone: participant.phone,
              rollNumber: participant.rollNumber,
              semester: participant.semester,
              shift: participant.shift,
              isBlocked: participant.isBlocked,
              deviceTracking: participant.deviceTracking,
              lastActiveAt: participant.lastActiveAt,
              createdAt: participant.createdAt,
              user: {
                name: user?.name,
                email: user?.email,
                lastSignedIn: user?.lastSignedIn,
              },
              payment: latestPayment
                ? {
                    _id: latestPayment._id?.toString(),
                    status: latestPayment.status,
                    paymentMethod: latestPayment.paymentMethod,
                    adminNotes: latestPayment.adminNotes,
                    createdAt: latestPayment.createdAt,
                    verifiedAt: latestPayment.verifiedAt,
                  }
                : null,
              card: card
                ? {
                    _id: card._id?.toString(),
                    eventTitle: card.eventTitle,
                    eventCode: card.eventCode,
                    venue: card.venue,
                    cardGeneratedAt: card.cardGeneratedAt,
                    downloadedAt: card.downloadedAt,
                  }
                : null,
            };
          })
        );

        return {
          success: true,
          participants: enrichedParticipants,
          total: enrichedParticipants.length,
        };
      } catch (error) {
        console.error("List participants error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to list participants",
        });
      }
    }),

  deleteParticipant: publicProcedure
    .input(
      z.object({
        participantId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const participant = await getParticipantById(new ObjectId(input.participantId));

        if (!participant) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Participant not found",
          });
        }

        const success = await deleteParticipant(new ObjectId(input.participantId));

        if (!success) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to delete participant",
          });
        }

        return {
          success: true,
          message: `Participant ${participant.name} has been removed along with their records`,
        };
      } catch (error) {
        console.error("Delete participant error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete participant",
        });
      }
    }),

  editParticipant: publicProcedure
    .input(
      z.object({
        participantId: z.string(),
        name: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        rollNumber: z.string().optional(),
        semester: z.enum(["2", "4", "6", "8", "ADP"]).optional(),
        shift: z.enum(["morning", "evening"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const participant = await getParticipantById(new ObjectId(input.participantId));

        if (!participant) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Participant not found",
          });
        }

        const updates: Partial<Omit<any, "_id" | "userId" | "createdAt" | "updatedAt">> = {};
        if (input.name !== undefined) updates.name = input.name;
        if (input.email !== undefined) updates.email = input.email;
        if (input.phone !== undefined) updates.phone = input.phone;
        if (input.rollNumber !== undefined) updates.rollNumber = input.rollNumber;
        if (input.semester !== undefined) updates.semester = input.semester;
        if (input.shift !== undefined) updates.shift = input.shift;

        const updated = await updateParticipant(new ObjectId(input.participantId), updates);

        if (!updated) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to update participant",
          });
        }

        return {
          success: true,
          participant: {
            _id: updated._id?.toString(),
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            rollNumber: updated.rollNumber,
            semester: updated.semester,
            shift: updated.shift,
            isBlocked: updated.isBlocked,
          },
          message: "Participant updated successfully",
        };
      } catch (error) {
        console.error("Edit participant error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to update participant",
        });
      }
    }),

  deletePayment: publicProcedure
    .input(
      z.object({
        paymentId: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const payment = await deletePaymentSubmission(new ObjectId(input.paymentId));

        if (!payment) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Payment not found",
          });
        }

        // Delete screenshot from cloudinary if it exists and is digital payment
        if (payment.screenshotCloudinaryKey) {
          try {
            await deleteFile(payment.screenshotCloudinaryKey);
          } catch (deleteError) {
            console.error("Failed to delete screenshot from cloudinary:", deleteError);
            // Don't throw - continue with the deletion
          }
        }

        return {
          success: true,
          message: "Payment submission deleted successfully",
        };
      } catch (error) {
        console.error("Delete payment error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to delete payment submission",
        });
      }
    }),

  getCardTemplates: publicProcedure.query(async () => {
    const templates = getTemplateList();
    return {
      success: true,
      templates: templates.map(t => ({
        name: t.name,
        template: t.template,
      })),
    };
  }),

  updateCardCustomization: publicProcedure
    .input(
      z.object({
        template: z.enum(["emerald", "royal-blue", "crimson", "monochrome", "purple"]),
      })
    )
    .mutation(async ({ input }) => {
      const settings = await getActiveEventSettings();
      if (!settings) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No event settings found. Save event settings first.",
        });
      }

      const templateData = getTemplate(input.template);

      const { _id, key, createdAt, updatedAt, ...rest } = settings;

      const updated = await upsertActiveEventSettings({
        ...rest,
        customization: templateData,
      });

      return {
        success: true,
        message: "Card customization updated successfully",
        settings: updated,
      };
    }),

  sendPersonalizedMessage: publicProcedure
    .input(
      z.object({
        participantId: z.string(),
        subject: z.string().min(1, "Subject is required"),
        message: z.string().min(1, "Message is required"),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const participant = await getParticipantById(new ObjectId(input.participantId));
        if (!participant) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Participant not found",
          });
        }

        const user = await getUserById(participant.userId);
        const recipientEmail = user?.email ?? participant.email;
        const recipientName = user?.name ?? participant.name;

        if (!recipientEmail) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Participant has no email address",
          });
        }

        await sendPersonalizedEmail(recipientEmail, recipientName, input.subject, input.message);

        // Store message in database so participant can see it on their dashboard
        await createAdminMessage({
          participantId: participant._id!,
          subject: input.subject,
          message: input.message,
        });

        return {
          success: true,
          message: `Message sent and saved for ${recipientName} (${recipientEmail})`,
        };
      } catch (error) {
        console.error("Send personalized message error:", error);
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to send message",
        });
      }
    }),

  sendQuickNote: publicProcedure
    .input(
      z.object({
        participantId: z.string().optional(),
        subject: z.string().min(1),
        message: z.string().min(1),
        type: z.enum(["info", "warning", "success", "alert"]).default("info"),
        mentionedName: z.string().optional(),
        mentionedRollNo: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        if (input.participantId) {
          const participant = await getParticipantById(new ObjectId(input.participantId));
          if (!participant) throw new TRPCError({ code: "NOT_FOUND", message: "Participant not found" });
          await createAdminMessage({
            participantId: participant._id!,
            subject: `[${input.type.toUpperCase()}] ${input.subject}`,
            message: input.message,
            mentionedName: input.mentionedName,
            mentionedRollNo: input.mentionedRollNo,
          } as any);
          return { success: true, sent: 1, message: `Quick note sent to ${participant.name}` };
        } else {
          const participants = await getAllParticipants(1000, 0);
          let sent = 0;
          for (const p of participants) {
            if (p._id) {
              await createAdminMessage({
                participantId: p._id,
                subject: `📢 ${input.subject}`,
                message: input.message,
              });
              sent++;
            }
          }
          return { success: true, sent, message: `Quick note broadcast to ${sent} participants` };
        }
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to send quick note" });
      }
    }),

  // Message center — all messages with read receipts + replies
  getAllMessages: publicProcedure
    .input(z.object({ limit: z.number().optional().default(200) }))
    .query(async ({ input }) => {
      try {
        const messages = await getAllAdminMessages(input.limit);
        // Fetch participant info for each unique participantId
        const participantIdSet = new Set<string>();
        messages.forEach((m) => participantIdSet.add(m.participantId.toString()));
        const participantMap = new Map<string, { name: string; rollNumber: string }>();
        for (const pid of Array.from(participantIdSet)) {
          try {
            const p = await getParticipantById(new ObjectId(pid));
            if (p) participantMap.set(pid, { name: p.name, rollNumber: p.rollNumber });
          } catch {}
        }
        return messages.map((m) => {
          const pid = m.participantId.toString();
          const pInfo = participantMap.get(pid);
          return {
            _id: m._id?.toString(),
            participantId: pid,
            participantName: pInfo?.name || m.mentionedName || "Unknown",
            participantRollNo: pInfo?.rollNumber || m.mentionedRollNo || "",
            subject: m.subject,
            message: m.message,
            isRead: m.isRead,
            readAt: m.readAt?.toISOString() || null,
            replies: (m.replies || []).map((r) => ({
              _id: r._id?.toString(),
              text: r.text,
              sentAt: r.sentAt.toISOString(),
              from: r.from,
              senderName: r.senderName,
            })),
            createdAt: m.createdAt.toISOString(),
          };
        });
      } catch (error) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to fetch messages" });
      }
    }),

  // Admin replies to a participant message
  replyToMessageAsAdmin: publicProcedure
    .input(z.object({
      messageId: z.string().min(1),
      text: z.string().min(1),
      adminName: z.string().optional().default("Admin"),
    }))
    .mutation(async ({ input }) => {
      try {
        const ok = await addReplyToMessage(new ObjectId(input.messageId), {
          text: input.text,
          sentAt: new Date(),
          from: "admin",
          senderName: input.adminName,
        });
        if (!ok) throw new TRPCError({ code: "NOT_FOUND", message: "Message not found" });
        return { success: true };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to send reply" });
      }
    }),

  resetCardCustomization: publicProcedure
    .input(
      z.object({
        template: z.enum(["emerald", "royal-blue", "crimson", "monochrome", "purple"]).default("emerald"),
      })
    )
    .mutation(async ({ input }) => {
      const settings = await getActiveEventSettings();
      if (!settings) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No event settings found. Save event settings first.",
        });
      }

      const templateData = getTemplate(input.template);
      const { _id, key, createdAt, updatedAt, ...rest } = settings;

      const updated = await upsertActiveEventSettings({
        ...rest,
        customization: templateData,
      });

      return {
        success: true,
        message: "Card customization reset to default template",
        settings: updated,
      };
    }),

  getVisitors: publicProcedure
    .input(z.object({ limit: z.number().optional().default(200) }))
    .query(async ({ input }) => {
      try {
        const visitors = await getAllVisitors(input.limit);
        return visitors.map((v) => ({
          ...v,
          _id: v._id?.toString(),
          firstSeenAt: v.firstSeenAt.toISOString(),
          lastSeenAt: v.lastSeenAt.toISOString(),
        }));
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to fetch visitors",
        });
      }
    }),
  
  getNoticesAdmin: publicProcedure
    .query(async () => {
      const notices = await getAllNotices(true);
      return notices.map(n => ({
        ...n,
        _id: n._id?.toString(),
        createdAt: n.createdAt.toISOString(),
        updatedAt: n.updatedAt.toISOString(),
      }));
    }),

  createNotice: publicProcedure
    .input(z.object({
      title: z.string().min(1),
      content: z.string().min(1),
      type: z.enum(["info", "warning", "alert", "event"]),
      isActive: z.boolean().default(true),
      priority: z.number().default(0),
    }))
    .mutation(async ({ input }) => {
      const notice = await createNotice(input);
      return {
        ...notice,
        _id: notice._id?.toString(),
        createdAt: notice.createdAt.toISOString(),
        updatedAt: notice.updatedAt.toISOString(),
      };
    }),

  updateNotice: publicProcedure
    .input(z.object({
      id: z.string(),
      updates: z.object({
        title: z.string().optional(),
        content: z.string().optional(),
        type: z.enum(["info", "warning", "alert", "event"]).optional(),
        isActive: z.boolean().optional(),
        priority: z.number().optional(),
      })
    }))
    .mutation(async ({ input }) => {
      const notice = await updateNotice(new ObjectId(input.id), input.updates);
      if (!notice) return null;
      return {
        ...notice,
        _id: notice._id?.toString(),
        createdAt: notice.createdAt.toISOString(),
        updatedAt: notice.updatedAt.toISOString(),
      };
    }),

  deleteNotice: publicProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input }) => {
      return deleteNotice(new ObjectId(input.id));
    }),
});

import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  createPaymentSubmission,
  getInvitationCardByParticipantId,
  getInvitationCardByQrCodeData,
  getInvitationCardByQrToken,
  getMessagesByParticipantId,
  getParticipantById,
  getParticipantsByRollNumber,
  getLatestPaymentSubmissionsByParticipantIds,
  getPaymentSubmissionByParticipantId,
  markAllMessagesAsRead,
  getActiveEventSettings,
  updateParticipant,
  Participant,
} from "../mongodb";
import { uploadFile, validateFile } from "../cloudinary";
import { ObjectId } from "mongodb";
import { parseQRCodePayload } from "../qrcode";

const PAYMENT_METHODS = z.enum(["JazzCash", "EasyPaisa", "Allied Bank", "Other", "Cash"]);

function parseParticipantId(participantId: string): ObjectId {
  try {
    return new ObjectId(participantId);
  } catch {
    throw new Error("Invalid participant ID");
  }
}

async function requireParticipant(participantId: string): Promise<Participant> {
  const participant = await getParticipantById(parseParticipantId(participantId));
  if (!participant || !participant._id) {
    throw new Error("Participant not found");
  }

  return participant;
}

async function getDuplicateRollNumberReview(participant: Participant) {
  if (!participant._id) {
    return { hasConflict: false, conflictCount: 0 };
  }

  const matchingParticipants = await getParticipantsByRollNumber(participant.rollNumber);
  const latestPaymentsByParticipantId = await getLatestPaymentSubmissionsByParticipantIds(
    matchingParticipants.flatMap((entry) => (entry._id ? [entry._id] : []))
  );

  const activeConflicts = matchingParticipants.filter((entry) => {
    if (!entry._id || entry._id.toString() === participant._id!.toString()) {
      return false;
    }

    const latestPayment = latestPaymentsByParticipantId.get(entry._id.toString());
    return Boolean(latestPayment && latestPayment.status !== "rejected");
  });

  return {
    hasConflict: activeConflicts.length > 0,
    conflictCount: activeConflicts.length,
  };
}

export const participantRouter = router({
  pingActivity: publicProcedure
    .input(z.object({ participantId: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        await updateParticipant(new ObjectId(input.participantId), {
          lastActiveAt: new Date(),
        });
        return { success: true };
      } catch (error) {
        console.error("Ping activity error:", error);
        return { success: false };
      }
    }),

  logDeviceData: publicProcedure
    .input(z.object({
      participantId: z.string().min(1),
      platform: z.string().optional(),
      os: z.string().optional(),
      browser: z.string().optional(),
      network: z.string().optional(),
      ip: z.string().optional(),
      city: z.string().optional(),
      locationAccuracy: z.number().optional(),
      exactLocation: z.object({
        lat: z.number(),
        lng: z.number(),
        source: z.enum(["gps", "ip", "timezone"])
      }).optional(),
      timezone: z.string().optional(),
      memoryGB: z.number().optional(),
      hardwareCores: z.number().optional(),
      maxTouchPoints: z.number().optional(),
      devicePixelRatio: z.number().optional(),
      permissionsReason: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      try {
        // Fetch existing participant first to merge tracking if we only get partial data this time
        const participant = await getParticipantById(parseParticipantId(input.participantId));
        if (!participant) return { success: false };
        
        await updateParticipant(new ObjectId(input.participantId), {
          deviceTracking: {
            ...(participant.deviceTracking || {}),
            ...(input.platform ? { platform: input.platform } : {}),
            ...(input.os ? { os: input.os } : {}),
            ...(input.browser ? { browser: input.browser } : {}),
            ...(input.network ? { network: input.network } : {}),
            ...(input.ip ? { ip: input.ip } : {}),
            ...(input.city ? { city: input.city } : {}),
            ...(input.locationAccuracy ? { locationAccuracy: input.locationAccuracy } : {}),
            ...(input.exactLocation ? { exactLocation: input.exactLocation } : {}),
            ...(input.timezone ? { timezone: input.timezone } : {}),
            ...(input.memoryGB !== undefined ? { memoryGB: input.memoryGB } : {}),
            ...(input.hardwareCores !== undefined ? { hardwareCores: input.hardwareCores } : {}),
            ...(input.maxTouchPoints !== undefined ? { maxTouchPoints: input.maxTouchPoints } : {}),
            ...(input.devicePixelRatio !== undefined ? { devicePixelRatio: input.devicePixelRatio } : {}),
            ...(input.permissionsReason ? { permissionsReason: input.permissionsReason } : {}),
            lastUpdated: new Date()
          }
        });
        return { success: true };
      } catch (error) {
        console.error("Device tracking error:", error);
        return { success: false };
      }
    }),

  getProfile: publicProcedure
    .input(z.object({ participantId: z.string().min(1, "Participant ID is required") }))
    .query(async ({ input }) => {
      try {
        return await requireParticipant(input.participantId);
      } catch (error) {
        console.error("Get participant profile error:", error);
        throw new Error("Failed to get participant profile");
      }
    }),

  submitPayment: publicProcedure
    .input(
      z.object({
        participantId: z.string().min(1, "Participant ID is required"),
        accountName: z.string().min(1, "Name is required"),
        accountNumber: z.string().min(1, "Number is required"),
        paymentMethod: PAYMENT_METHODS,
        screenshotBase64: z.string().default(""),
        screenshotFileName: z.string().default(""),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const participant = await requireParticipant(input.participantId);
        const participantId = participant._id!;

        // Check if participant is blocked
        if (participant.isBlocked) {
          return {
            success: false,
            error: "Your account has been blocked from submitting payments. Please contact admin.",
          };
        }

        const existingPayment = await getPaymentSubmissionByParticipantId(participantId);
        if (
          existingPayment &&
          (existingPayment.status === "pending" || existingPayment.status === "approved")
        ) {
          return {
            success: false,
            error: `You already have a ${existingPayment.status} payment submission`,
          };
        }

        // Handle digital payments (require screenshot)
        if (input.paymentMethod !== "Cash") {
          if (!input.screenshotBase64 || !input.screenshotFileName) {
            return {
              success: false,
              error: "Screenshot is required for digital payments",
            };
          }

          const buffer = Buffer.from(input.screenshotBase64, "base64");
          const file = {
            name: input.screenshotFileName,
            size: buffer.length,
            type: "image/jpeg",
          };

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

          const uploadResult = await uploadFile(
            buffer,
            input.screenshotFileName,
            `event-payments/${participant.rollNumber}`
          );

          const payment = await createPaymentSubmission({
            participantId,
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
        } else {
          // Handle cash payments (no screenshot)
          const payment = await createPaymentSubmission({
            participantId,
            screenshotUrl: "", // No screenshot for cash
            screenshotCloudinaryKey: "",
            accountName: input.accountName, // Recipient name
            accountNumber: input.accountNumber, // CR/GR level
            paymentMethod: "Cash",
            status: "pending",
          });

          return {
            success: true,
            payment,
            message: "Cash payment submitted. Awaiting admin approval.",
          };
        }
      } catch (error) {
        console.error("Payment submission error:", error);
        throw new Error("Failed to submit payment");
      }
    }),

  getPaymentStatus: publicProcedure
    .input(z.object({ participantId: z.string().min(1, "Participant ID is required") }))
    .query(async ({ input }) => {
      try {
        const participant = await requireParticipant(input.participantId);
        const payment = await getPaymentSubmissionByParticipantId(participant._id!);

        if (!payment) {
          return null;
        }

        const duplicateReview = await getDuplicateRollNumberReview(participant);

        return {
          ...payment,
          participantId: payment.participantId.toString(),
          verifiedBy: payment.verifiedBy?.toString(),
          duplicateReview,
        };
      } catch (error) {
        console.error("Get payment status error:", error);
        throw new Error("Failed to get payment status");
      }
    }),

  getInvitationCard: publicProcedure
    .input(z.object({ participantId: z.string().min(1, "Participant ID is required") }))
    .query(async ({ input }) => {
      try {
        const participant = await requireParticipant(input.participantId);
        const card = await getInvitationCardByParticipantId(participant._id!);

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

  verifyInvitationCard: publicProcedure
    .input(
      z.object({
        token: z.string().optional(),
        rawValue: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      try {
        const rawValue = input.rawValue?.trim();
        const token = input.token?.trim();

        let card =
          (token ? await getInvitationCardByQrToken(token) : null) ||
          (rawValue ? await getInvitationCardByQrCodeData(rawValue) : null);

        let parsedPayload:
          | {
              participantId: string;
              qrCodeData: string;
              eventCode: string;
              participantName?: string;
              rollNumber?: string;
              verifiedAt: string;
            }
          | null = null;

        if (!card && rawValue) {
          try {
            parsedPayload = parseQRCodePayload(rawValue);
            if (parsedPayload.qrCodeData) {
              card = await getInvitationCardByQrToken(parsedPayload.qrCodeData);
            }
          } catch {
            parsedPayload = null;
          }
        }

        if (!card) {
          return {
            success: true,
            valid: false,
            reason: "No approved invitation card matches this QR code.",
          };
        }

        const participant = await getParticipantById(card.participantId);
        const payment = await getPaymentSubmissionByParticipantId(card.participantId);
        const now = new Date();
        const expiresAt = new Date(card.expiresAt);
        const isExpired = Number.isNaN(expiresAt.getTime()) ? false : expiresAt.getTime() < now.getTime();
        const isApproved = payment?.status === "approved";

        let valid = Boolean(isApproved && !isExpired);
        let reason = !isApproved
          ? "This QR code belongs to a participant who is no longer approved."
          : isExpired
            ? "This QR code exists but the card has expired."
            : "Approved invitation card verified successfully.";

        // Check if event settings have changed
        const activeEvent = await getActiveEventSettings();
        if (activeEvent && valid) {
          const hasSettingsChanged =
            card.eventTitle !== activeEvent.eventTitle ||
            card.eventSubtitle !== activeEvent.eventSubtitle ||
            card.eventDate !== activeEvent.eventDate ||
            card.eventTime !== activeEvent.eventTime ||
            card.venue !== activeEvent.venue;

          if (hasSettingsChanged) {
            valid = false;
            reason = "Update your card. The event settings have been updated.";
          }
        }

        // Check if personal info matches
        if (parsedPayload && participant && valid) {
          const isNameMatch = !parsedPayload.participantName || parsedPayload.participantName === participant.name;
          const isRollMatch = !parsedPayload.rollNumber || parsedPayload.rollNumber === participant.rollNumber;
          if (!isNameMatch || !isRollMatch) {
            valid = false;
            reason = "Invalid card. Personal information does not match.";
          }
        }

        return {
          success: true,
          valid,
          reason,
          details: {
            participantName: participant?.name || parsedPayload?.participantName || "Unknown",
            rollNumber: participant?.rollNumber || parsedPayload?.rollNumber || "Unknown",
            email: participant?.email || "",
            phone: participant?.phone || "",
            semester: participant?.semester || "",
            shift: participant?.shift || "",
            eventCode: card.eventCode,
            eventTitle: card.eventTitle,
            eventSubtitle: card.eventSubtitle,
            eventDate: card.eventDate,
            eventTime: card.eventTime,
            venue: card.venue,
            expiresAt: card.expiresAt,
            cardGeneratedAt: card.cardGeneratedAt,
            status: payment?.status || "unknown",
            qrToken: card.qrToken || token || parsedPayload?.qrCodeData || "",
            rawValue: rawValue || card.qrCodeData,
          },
        };
      } catch (error) {
        console.error("Verify invitation card error:", error);
        throw new Error("Failed to verify invitation card");
      }
    }),

  downloadCard: publicProcedure
    .input(
      z.object({
        participantId: z.string().min(1, "Participant ID is required"),
        format: z.enum(["pdf", "image"]),
      })
    )
    .query(async ({ input }) => {
      try {
        const participant = await requireParticipant(input.participantId);
        const card = await getInvitationCardByParticipantId(participant._id!);

        if (!card) {
          throw new Error("Invitation card not found");
        }

        const payment = await getPaymentSubmissionByParticipantId(participant._id!);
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

  getMessages: publicProcedure
    .input(z.object({ participantId: z.string().min(1, "Participant ID is required") }))
    .query(async ({ input }) => {
      try {
        const participant = await requireParticipant(input.participantId);
        const messages = await getMessagesByParticipantId(participant._id!);

        return messages.map((msg) => ({
          _id: msg._id?.toString(),
          subject: msg.subject,
          message: msg.message,
          isRead: msg.isRead,
          createdAt: msg.createdAt,
        }));
      } catch (error) {
        console.error("Get messages error:", error);
        throw new Error("Failed to get messages");
      }
    }),

  markMessagesRead: publicProcedure
    .input(z.object({ participantId: z.string().min(1, "Participant ID is required") }))
    .mutation(async ({ input }) => {
      try {
        const participant = await requireParticipant(input.participantId);
        const count = await markAllMessagesAsRead(participant._id!);
        return { success: true, markedCount: count };
      } catch (error) {
        console.error("Mark messages read error:", error);
        throw new Error("Failed to mark messages as read");
      }
    }),
});

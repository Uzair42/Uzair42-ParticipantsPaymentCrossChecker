import { publicProcedure } from "@/_core/trpc";
import { z } from "zod";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";

const cardDataSchema = z.object({
  participantName: z.string(),
  participantEmail: z.string(),
  rollNumber: z.string(),
  semester: z.string(),
  shift: z.string(),
  qrCodeValue: z.string(),
  eventCode: z.string(),
  eventTitle: z.string(),
  eventSubtitle: z.string().optional(),
  eventDate: z.string(),
  eventTime: z.string(),
  venue: z.string(),
  expiresAt: z.string(),
  instructions: z.string().optional(),
  contactInfo: z.string().optional(),
});

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDateOnly(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
  }).format(date);
}

async function generateQRCodeImage(qrValue: string): Promise<Buffer> {
  return QRCode.toDataURL(qrValue, {
    errorCorrectionLevel: "H",
    type: "image/png",
    width: 120,
    margin: 1,
    color: {
      dark: "#179406",
      light: "#ffffff",
    },
  }).then(url => Buffer.from(url.split(",")[1], "base64"));
}

export const exportRouter = {
  cardPDF: publicProcedure
    .input(cardDataSchema)
    .mutation(async ({ input }) => {
      try {
        const qrImageUrl = await generateQRCodeImage(input.qrCodeValue);

        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a4",
          compress: true,
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        // Add gradient background (dark)
        pdf.setFillColor(26, 26, 26);
        pdf.rect(0, 0, pageWidth, pageHeight, "F");

        // Add overlay gradient effect (green/brown)
        pdf.setFillColor(18, 55, 42);
        pdf.rect(0, 0, pageWidth * 0.45, pageHeight, "F");

        // Header
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(10);
        pdf.text("INVITATION", pageWidth / 2, 20, { align: "center" });

        pdf.setFontSize(24);
        pdf.setFont(undefined, "bold");
        pdf.text(input.eventTitle, pageWidth / 2, 35, { align: "center" });

        if (input.eventSubtitle) {
          pdf.setFontSize(9);
          pdf.setFont(undefined, "normal");
          pdf.text(input.eventSubtitle, pageWidth / 2, 43, { align: "center" });
        }

        // Left column - Participant Info
        const leftCol = 20;
        let yPos = 60;

        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("PARTICIPANT", leftCol, yPos);

        pdf.setFontSize(16);
        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        yPos += 8;
        pdf.text(input.participantName, leftCol, yPos);

        pdf.setFontSize(8);
        pdf.setFont(undefined, "normal");
        pdf.setTextColor(200, 200, 200);
        yPos += 8;
        pdf.text(input.participantEmail, leftCol, yPos);

        yPos += 12;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("ROLL NO.", leftCol, yPos);

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        yPos += 6;
        pdf.text(input.rollNumber, leftCol, yPos);

        yPos += 8;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("SEMESTER", leftCol + 50, yPos - 6);

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        pdf.text(input.semester, leftCol + 50, yPos);

        yPos += 8;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("SHIFT", leftCol, yPos);

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        yPos += 6;
        pdf.text(input.shift, leftCol, yPos);

        // Right column - QR Code
        const rightCol = pageWidth - 60;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("SCAN CODE", rightCol, 60, { align: "center" });

        // Add QR code image
        const qrBase64 = qrImageUrl.toString("base64");
        pdf.addImage(
          `data:image/png;base64,${qrBase64}`,
          "PNG",
          rightCol - 20,
          68,
          40,
          40
        );

        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("EVENT CODE", rightCol, 118, { align: "center" });

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(250, 204, 21);
        pdf.text(input.eventCode, rightCol, 125, { align: "center" });

        // Footer
        pdf.setFontSize(7);
        pdf.setTextColor(255, 255, 255);
        const footerY = pageHeight - 15;

        pdf.text(`${formatDateOnly(input.eventDate)}`, 20, footerY);
        pdf.text(`${formatDateTime(input.eventTime)}`, 20, footerY + 5);
        pdf.text(input.venue, 20, footerY + 10);

        pdf.setTextColor(250, 204, 21);
        pdf.text(`Valid: ${formatDateTime(input.expiresAt)}`, pageWidth - 20, footerY, { align: "right" });

        return pdf.output("arraybuffer");
      } catch (error) {
        console.error("PDF generation failed:", error);
        throw new Error("Failed to generate PDF");
      }
    }),

  cardImage: publicProcedure
    .input(cardDataSchema)
    .mutation(async ({ input }) => {
      try {
        const qrImageUrl = await generateQRCodeImage(input.qrCodeValue);

        const pdf = new jsPDF({
          orientation: "landscape",
          unit: "mm",
          format: "a4",
          compress: true,
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        // Add gradient background
        pdf.setFillColor(26, 26, 26);
        pdf.rect(0, 0, pageWidth, pageHeight, "F");

        // Add overlay gradient
        pdf.setFillColor(18, 55, 42);
        pdf.rect(0, 0, pageWidth * 0.45, pageHeight, "F");

        // Header
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(10);
        pdf.text("INVITATION", pageWidth / 2, 20, { align: "center" });

        pdf.setFontSize(24);
        pdf.setFont(undefined, "bold");
        pdf.text(input.eventTitle, pageWidth / 2, 35, { align: "center" });

        if (input.eventSubtitle) {
          pdf.setFontSize(9);
          pdf.setFont(undefined, "normal");
          pdf.text(input.eventSubtitle, pageWidth / 2, 43, { align: "center" });
        }

        // Left column
        const leftCol = 20;
        let yPos = 60;

        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("PARTICIPANT", leftCol, yPos);

        pdf.setFontSize(16);
        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        yPos += 8;
        pdf.text(input.participantName, leftCol, yPos);

        pdf.setFontSize(8);
        pdf.setFont(undefined, "normal");
        pdf.setTextColor(200, 200, 200);
        yPos += 8;
        pdf.text(input.participantEmail, leftCol, yPos);

        yPos += 12;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("ROLL NO.", leftCol, yPos);

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        yPos += 6;
        pdf.text(input.rollNumber, leftCol, yPos);

        yPos += 8;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("SEMESTER", leftCol + 50, yPos - 6);

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        pdf.text(input.semester, leftCol + 50, yPos);

        yPos += 8;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("SHIFT", leftCol, yPos);

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(255, 255, 255);
        yPos += 6;
        pdf.text(input.shift, leftCol, yPos);

        // Right column - QR
        const rightCol = pageWidth - 60;
        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("SCAN CODE", rightCol, 60, { align: "center" });

        const qrBase64 = qrImageUrl.toString("base64");
        pdf.addImage(
          `data:image/png;base64,${qrBase64}`,
          "PNG",
          rightCol - 20,
          68,
          40,
          40
        );

        pdf.setFontSize(8);
        pdf.setTextColor(250, 204, 21);
        pdf.text("EVENT CODE", rightCol, 118, { align: "center" });

        pdf.setFont(undefined, "bold");
        pdf.setTextColor(250, 204, 21);
        pdf.text(input.eventCode, rightCol, 125, { align: "center" });

        // Footer
        pdf.setFontSize(7);
        pdf.setTextColor(255, 255, 255);
        const footerY = pageHeight - 15;

        pdf.text(`${formatDateOnly(input.eventDate)}`, 20, footerY);
        pdf.text(`${formatDateTime(input.eventTime)}`, 20, footerY + 5);
        pdf.text(input.venue, 20, footerY + 10);

        pdf.setTextColor(250, 204, 21);
        pdf.text(`Valid: ${formatDateTime(input.expiresAt)}`, pageWidth - 20, footerY, { align: "right" });

        // Convert to PNG by rendering as image
        const imgData = pdf.output("datauristring");
        return Buffer.from(imgData);
      } catch (error) {
        console.error("Image generation failed:", error);
        throw new Error("Failed to generate image");
      }
    }),
};

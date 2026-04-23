import { jsPDF } from "jspdf";
import QRCode from "qrcode";

type TemplateName = "emerald" | "royal-blue" | "crimson" | "monochrome" | "purple";

interface TemplateColors {
  bgDark: [number, number, number];
  bgMid: [number, number, number];
  accent: [number, number, number];
  accentLight: [number, number, number];
  text: [number, number, number];
  qrDark: string;
}

const TEMPLATE_COLORS: Record<TemplateName, TemplateColors> = {
  emerald: {
    bgDark: [26, 26, 26],
    bgMid: [18, 55, 42],
    accent: [251, 191, 36],
    accentLight: [217, 151, 76],
    text: [255, 255, 255],
    qrDark: "#179406"
  },
  "royal-blue": {
    bgDark: [15, 23, 42],
    bgMid: [30, 64, 175],
    accent: [96, 165, 250],
    accentLight: [147, 197, 253],
    text: [255, 255, 255],
    qrDark: "#1e40af"
  },
  crimson: {
    bgDark: [31, 16, 23],
    bgMid: [124, 45, 18],
    accent: [248, 113, 113],
    accentLight: [252, 165, 165],
    text: [255, 255, 255],
    qrDark: "#991b1b"
  },
  monochrome: {
    bgDark: [10, 10, 10],
    bgMid: [31, 31, 31],
    accent: [212, 212, 212],
    accentLight: [229, 229, 229],
    text: [255, 255, 255],
    qrDark: "#1f1f1f"
  },
  purple: {
    bgDark: [30, 27, 75],
    bgMid: [108, 40, 217],
    accent: [216, 180, 254],
    accentLight: [233, 213, 255],
    text: [255, 255, 255],
    qrDark: "#6d28d9"
  }
};

interface DesignPreferences {
  layout: string;
  colorScheme: string;
  borderStyle: string;
  exportFormat: "pdf" | "png" | "jpeg";
}

interface CardData {
  participantName: string;
  participantEmail: string;
  rollNumber: string;
  semester: string;
  shift: string;
  qrCodeValue: string;
  eventCode: string;
  eventTitle: string;
  eventSubtitle?: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  expiresAt: string;
  instructions?: string;
  contactInfo?: string;
  template?: TemplateName;
  preferences?: DesignPreferences;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDateOnly(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
  }).format(date);
}

async function generateQRCodeDataURL(qrValue: string, darkColor: string = "#179406"): Promise<string> {
  return QRCode.toDataURL(qrValue, {
    errorCorrectionLevel: "H",
    type: "image/png",
    width: 120,
    margin: 1,
    color: {
      dark: darkColor,
      light: "#ffffff",
    },
  });
}

export async function generateCardPDF(data: CardData): Promise<Buffer> {
  // Use new preferences system if available, otherwise fall back to template
  const template = data.preferences?.colorScheme || data.template || "emerald";
  const colors = TEMPLATE_COLORS[template as TemplateName] || TEMPLATE_COLORS.emerald;
  const qrImageUrl = await generateQRCodeDataURL(data.qrCodeValue, colors.qrDark);

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Background - dark base
  pdf.setFillColor(...colors.bgDark);
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  // Overlay gradient - mid tone on left side
  pdf.setFillColor(...colors.bgMid);
  pdf.rect(0, 0, pageWidth * 0.45, pageHeight, "F");

  // Header - INVITATION
  pdf.setTextColor(...colors.text);
  pdf.setFontSize(10);
  pdf.text("INVITATION", pageWidth / 2, 20, { align: "center" });

  // Title
  pdf.setFontSize(24);
  pdf.setFont(undefined, "bold");
  pdf.text(data.eventTitle, pageWidth / 2, 35, { align: "center" });

  // Subtitle
  if (data.eventSubtitle) {
    pdf.setFontSize(9);
    pdf.setFont(undefined, "normal");
    pdf.text(data.eventSubtitle, pageWidth / 2, 43, { align: "center" });
  }

  // Left column - Participant Info
  const leftCol = 20;
  let yPos = 60;

  // Participant label
  pdf.setFontSize(8);
  pdf.setTextColor(...colors.accent);
  pdf.text("PARTICIPANT", leftCol, yPos);

  // Participant name
  pdf.setFontSize(16);
  pdf.setFont(undefined, "bold");
  pdf.setTextColor(...colors.text);
  yPos += 8;
  pdf.text(data.participantName, leftCol, yPos);

  // Email
  pdf.setFontSize(8);
  pdf.setFont(undefined, "normal");
  pdf.setTextColor(200, 200, 200);
  yPos += 8;
  pdf.text(data.participantEmail, leftCol, yPos);

  // Roll Number and Semester
  yPos += 12;
  pdf.setFontSize(8);
  pdf.setTextColor(...colors.accent);
  pdf.text("ROLL NO.", leftCol, yPos);
  pdf.text("SEMESTER", leftCol + 50, yPos);

  pdf.setFont(undefined, "bold");
  pdf.setTextColor(...colors.text);
  yPos += 6;
  pdf.text(data.rollNumber, leftCol, yPos);
  pdf.text(data.semester, leftCol + 50, yPos);

  // Shift
  yPos += 8;
  pdf.setFontSize(8);
  pdf.setTextColor(...colors.accent);
  pdf.text("SHIFT", leftCol, yPos);

  pdf.setFont(undefined, "bold");
  pdf.setTextColor(...colors.text);
  yPos += 6;
  pdf.text(data.shift.toUpperCase(), leftCol, yPos);

  // Right column - QR Code
  const rightCol = pageWidth - 60;

  pdf.setFontSize(8);
  pdf.setTextColor(...colors.accent);
  pdf.text("SCAN CODE", rightCol, 60, { align: "center" });

  // Add QR Code Image
  const qrBase64 = qrImageUrl.split(",")[1];
  pdf.addImage(
    `data:image/png;base64,${qrBase64}`,
    "PNG",
    rightCol - 20,
    68,
    40,
    40
  );

  // Event Code
  pdf.setFontSize(8);
  pdf.setTextColor(...colors.accent);
  pdf.text("EVENT CODE", rightCol, 118, { align: "center" });

  pdf.setFont(undefined, "bold");
  pdf.setTextColor(...colors.accent);
  pdf.text(data.eventCode, rightCol, 125, { align: "center" });

  // Footer
  pdf.setFontSize(7);
  pdf.setTextColor(...colors.text);
  const footerY = pageHeight - 15;

  pdf.text(`${formatDateOnly(data.eventDate)}`, 20, footerY);
  pdf.text(`${formatDateTime(data.eventTime)}`, 20, footerY + 5);
  pdf.text(data.venue, 20, footerY + 10);

  pdf.setTextColor(...colors.accent);
  pdf.text(
    `Valid: ${formatDateTime(data.expiresAt)}`,
    pageWidth - 20,
    footerY,
    { align: "right" }
  );

  return Buffer.from(pdf.output("arraybuffer"));
}

// For PNG, we'll generate as PDF and rely on the client to handle conversion
// Or we can return the PNG from the QR code process
export async function generateCardImage(data: CardData): Promise<Buffer> {
  // For now, generate same as PDF
  // In production, you could use a tool like pdf2pic to convert PDF to image
  return generateCardPDF(data);
}

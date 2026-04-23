import { jsPDF } from "jspdf";
import QRCode from "qrcode";

let createCanvas: any;
try {
  createCanvas = require("canvas").createCanvas;
} catch {
  // Canvas not installed - image export will not be available
  console.warn("canvas package not installed - image export will use PDF instead");
}

type CardLayout = "modern-gradient" | "elegant-split" | "minimal-center" | "luxury-frame" | "contemporary";
type BorderStyle = "none" | "thin-line" | "thick-frame" | "double-line" | "ornamental";
type ExportFormat = "pdf" | "png" | "jpeg";

interface GradientStop {
  color: string;
  position: number;
}

interface DesignPreferences {
  layout: CardLayout;
  colorScheme: string;
  borderStyle: BorderStyle;
  exportFormat: ExportFormat;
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
}

interface ColorScheme {
  primaryGradient: GradientStop[];
  secondaryGradient?: GradientStop[];
  accentColor: string;
  textPrimary: string;
  textSecondary: string;
}

const COLOR_SCHEMES: Record<string, ColorScheme> = {
  emerald: {
    primaryGradient: [
      { color: "#0f3b2e", position: 0 },
      { color: "#1e5b44", position: 50 },
      { color: "#12a84a", position: 100 }
    ],
    secondaryGradient: [
      { color: "#fbbf24", position: 0 },
      { color: "#d97706", position: 100 }
    ],
    accentColor: "#fbbf24",
    textPrimary: "#ffffff",
    textSecondary: "#e5e7eb"
  },
  sapphire: {
    primaryGradient: [
      { color: "#0c2d60", position: 0 },
      { color: "#1e40af", position: 50 },
      { color: "#3b82f6", position: 100 }
    ],
    secondaryGradient: [
      { color: "#60a5fa", position: 0 },
      { color: "#93c5fd", position: 100 }
    ],
    accentColor: "#60a5fa",
    textPrimary: "#ffffff",
    textSecondary: "#dbeafe"
  },
  crimson: {
    primaryGradient: [
      { color: "#5f1017", position: 0 },
      { color: "#991b1b", position: 50 },
      { color: "#dc2626", position: 100 }
    ],
    secondaryGradient: [
      { color: "#f97316", position: 0 },
      { color: "#fb923c", position: 100 }
    ],
    accentColor: "#f87171",
    textPrimary: "#ffffff",
    textSecondary: "#fee2e2"
  },
  purple: {
    primaryGradient: [
      { color: "#2e1065", position: 0 },
      { color: "#6d28d9", position: 50 },
      { color: "#a855f7", position: 100 }
    ],
    secondaryGradient: [
      { color: "#d8b4fe", position: 0 },
      { color: "#f9a8d4", position: 100 }
    ],
    accentColor: "#d8b4fe",
    textPrimary: "#ffffff",
    textSecondary: "#f3e8ff"
  },
  charcoal: {
    primaryGradient: [
      { color: "#0a0a0a", position: 0 },
      { color: "#1f1f1f", position: 50 },
      { color: "#2d2d2d", position: 100 }
    ],
    secondaryGradient: [
      { color: "#71717a", position: 0 },
      { color: "#a1a1a1", position: 100 }
    ],
    accentColor: "#d4d4d8",
    textPrimary: "#ffffff",
    textSecondary: "#f4f4f5"
  },
  sunset: {
    primaryGradient: [
      { color: "#7c2d12", position: 0 },
      { color: "#ea580c", position: 50 },
      { color: "#fb923c", position: 100 }
    ],
    secondaryGradient: [
      { color: "#fdba74", position: 0 },
      { color: "#fcd34d", position: 100 }
    ],
    accentColor: "#fbbf24",
    textPrimary: "#ffffff",
    textSecondary: "#fef3c7"
  }
};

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

function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16)
  ] : [255, 255, 255];
}

async function generateQRCodeDataURL(qrValue: string, darkColor: string): Promise<string> {
  return QRCode.toDataURL(qrValue, {
    errorCorrectionLevel: "H",
    type: "image/png",
    width: 150,
    margin: 2,
    color: {
      dark: darkColor,
      light: "#ffffff",
    },
  });
}

async function generateModernGradientLayout(
  pdf: jsPDF,
  data: CardData,
  colors: ColorScheme,
  borderStyle: BorderStyle
): Promise<void> {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  // Full-page gradient background
  const gradient = pdf.setFillColor(...hexToRgb(colors.primaryGradient[0].color));
  pdf.rect(0, 0, pageWidth, pageHeight, "F");

  // Add gradient overlay with secondary gradient
  if (colors.secondaryGradient) {
    pdf.setFillColor(...hexToRgb(colors.secondaryGradient[0].color));
    pdf.rect(pageWidth * 0.6, 0, pageWidth * 0.4, pageHeight, "F");
  }

  // Border
  if (borderStyle !== "none") {
    const borderWidth = borderStyle === "thick-frame" ? 3 : borderStyle === "ornamental" ? 2 : 1;
    pdf.setDrawColor(...hexToRgb(colors.accentColor));
    pdf.setLineWidth(borderWidth);
    pdf.rect(10, 10, pageWidth - 20, pageHeight - 20);
  }

  // Header
  pdf.setTextColor(...hexToRgb(colors.textPrimary));
  pdf.setFontSize(10);
  pdf.setFont(undefined, "bold");
  pdf.text("OFFICIAL INVITATION", pageWidth / 2, 25, { align: "center" });

  // Title
  pdf.setFontSize(26);
  pdf.text(data.eventTitle, pageWidth / 2, 40, { align: "center" });

  // Subtitle
  if (data.eventSubtitle) {
    pdf.setFontSize(10);
    pdf.setFont(undefined, "normal");
    pdf.setTextColor(...hexToRgb(colors.textSecondary));
    pdf.text(data.eventSubtitle, pageWidth / 2, 50, { align: "center" });
  }

  // Left column - Participant info
  const leftCol = 20;
  let yPos = 65;

  pdf.setTextColor(...hexToRgb(colors.accentColor));
  pdf.setFontSize(9);
  pdf.setFont(undefined, "bold");
  pdf.text("PARTICIPANT", leftCol, yPos);

  pdf.setTextColor(...hexToRgb(colors.textPrimary));
  pdf.setFontSize(18);
  pdf.setFont(undefined, "bold");
  yPos += 10;
  pdf.text(data.participantName, leftCol, yPos);

  pdf.setFontSize(8);
  pdf.setFont(undefined, "normal");
  pdf.setTextColor(...hexToRgb(colors.textSecondary));
  yPos += 8;
  pdf.text(data.participantEmail, leftCol, yPos);

  // Details grid
  yPos += 15;
  pdf.setTextColor(...hexToRgb(colors.accentColor));
  pdf.setFontSize(8);
  pdf.setFont(undefined, "bold");
  pdf.text("ROLL NO.", leftCol, yPos);
  pdf.text("SEM.", leftCol + 50, yPos);

  pdf.setTextColor(...hexToRgb(colors.textPrimary));
  pdf.setFont(undefined, "bold");
  yPos += 7;
  pdf.text(data.rollNumber, leftCol, yPos);
  pdf.text(data.semester, leftCol + 50, yPos);

  yPos += 12;
  pdf.setTextColor(...hexToRgb(colors.accentColor));
  pdf.setFontSize(8);
  pdf.text("SHIFT", leftCol, yPos);
  pdf.setTextColor(...hexToRgb(colors.textPrimary));
  pdf.setFont(undefined, "bold");
  yPos += 7;
  pdf.text(data.shift.toUpperCase(), leftCol, yPos);

  // Right column - QR Code
  const qrImageUrl = await generateQRCodeDataURL(data.qrCodeValue, colors.accentColor);
  const qrBase64 = qrImageUrl.split(",")[1];

  const rightCol = pageWidth - 50;
  pdf.setTextColor(...hexToRgb(colors.accentColor));
  pdf.setFontSize(9);
  pdf.setFont(undefined, "bold");
  pdf.text("SCAN TO VERIFY", rightCol, 65, { align: "center" });

  pdf.addImage(
    `data:image/png;base64,${qrBase64}`,
    "PNG",
    rightCol - 25,
    75,
    50,
    50
  );

  // Event Code
  yPos = 135;
  pdf.setTextColor(...hexToRgb(colors.accentColor));
  pdf.setFontSize(8);
  pdf.text("EVENT CODE", rightCol, yPos, { align: "center" });

  pdf.setTextColor(...hexToRgb(colors.textPrimary));
  pdf.setFontSize(14);
  pdf.setFont(undefined, "bold");
  yPos += 8;
  pdf.text(data.eventCode, rightCol, yPos, { align: "center" });

  // Footer
  yPos = pageHeight - 15;
  pdf.setTextColor(...hexToRgb(colors.textSecondary));
  pdf.setFontSize(7);
  pdf.setFont(undefined, "normal");
  pdf.text(`Date: ${formatDateOnly(data.eventDate)}`, leftCol, yPos);
  pdf.text(`Venue: ${data.venue}`, leftCol, yPos + 5);

  pdf.setTextColor(...hexToRgb(colors.accentColor));
  pdf.text(`Valid Until: ${formatDateTime(data.expiresAt)}`, rightCol, yPos, { align: "right" });
}

export async function generateCardPDF(
  data: CardData,
  preferences: DesignPreferences
): Promise<Buffer> {
  const colorScheme = COLOR_SCHEMES[preferences.colorScheme] || COLOR_SCHEMES.emerald;

  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  // Generate based on layout type
  if (preferences.layout === "modern-gradient") {
    await generateModernGradientLayout(pdf, data, colorScheme, preferences.borderStyle);
  } else {
    // Default to modern gradient for other layouts (can be expanded)
    await generateModernGradientLayout(pdf, data, colorScheme, preferences.borderStyle);
  }

  return Buffer.from(pdf.output("arraybuffer"));
}

export async function generateCardImage(
  data: CardData,
  preferences: DesignPreferences,
  format: "png" | "jpeg"
): Promise<Buffer> {
  if (!createCanvas) {
    console.warn("Canvas not available, falling back to PDF format");
    return generateCardPDF(data, preferences);
  }

  const canvas = createCanvas(1200, 675);
  const ctx = canvas.getContext("2d");

  const colorScheme = COLOR_SCHEMES[preferences.colorScheme] || COLOR_SCHEMES.emerald;

  // Draw gradient background
  const gradient = ctx.createLinearGradient(0, 0, 1200, 675);
  colorScheme.primaryGradient.forEach(stop => {
    gradient.addColorStop(stop.position / 100, stop.color);
  });
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1200, 675);

  // Draw border
  if (preferences.borderStyle !== "none") {
    const borderWidth = preferences.borderStyle === "thick-frame" ? 6 : preferences.borderStyle === "ornamental" ? 4 : 2;
    ctx.strokeStyle = colorScheme.accentColor;
    ctx.lineWidth = borderWidth;
    ctx.strokeRect(10, 10, 1180, 655);
  }

  // Add text and content
  ctx.fillStyle = colorScheme.textPrimary;
  ctx.font = "bold 24px Arial";
  ctx.textAlign = "center";
  ctx.fillText(data.eventTitle, 600, 80);

  ctx.font = "16px Arial";
  ctx.fillStyle = colorScheme.accentColor;
  ctx.fillText(data.participantName, 300, 200);

  ctx.font = "12px Arial";
  ctx.fillStyle = colorScheme.textSecondary;
  ctx.fillText(data.rollNumber, 300, 250);

  // Generate QR code
  const qrImageUrl = await generateQRCodeDataURL(data.qrCodeValue, colorScheme.accentColor);
  const qrImage = await new Promise<any>((resolve, reject) => {
    const img = new (require("canvas").Image)();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrImageUrl;
  });

  ctx.drawImage(qrImage, 900, 350, 150, 150);

  // Convert to requested format
  if (format === "jpeg") {
    return canvas.toBuffer("image/jpeg", { quality: 0.95 });
  }
  return canvas.toBuffer("image/png");
}

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CalendarDays, Clock3, Download, Image as ImageIcon, Loader2, MapPin, ShieldCheck, Ticket } from "lucide-react";
import { jsPDF } from "jspdf";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

interface InvitationCardProps {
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

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDateOnly(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
  }).format(date);
}

function sanitizeFileName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

async function ensureCardAssetsReady(node: HTMLElement) {
  if ("fonts" in document) {
    await document.fonts.ready;
  }

  const images = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    images.map(image => {
      if (image.complete) return Promise.resolve();

      return new Promise<void>(resolve => {
        image.addEventListener("load", () => resolve(), { once: true });
        image.addEventListener("error", () => resolve(), { once: true });
      });
    })
  );
}

async function downloadDataUrl(dataUrl: string, fileName: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function InvitationCard({
  participantName,
  participantEmail,
  rollNumber,
  semester,
  shift,
  qrCodeValue,
  eventCode,
  eventTitle,
  eventSubtitle,
  eventDate,
  eventTime,
  venue,
  expiresAt,
  instructions,
  contactInfo,
}: InvitationCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<"pdf" | "image" | null>(null);

  const fileBaseName = useMemo(() => {
    const namePart = sanitizeFileName(participantName || rollNumber || "participant");
    const eventPart = sanitizeFileName(eventTitle || "event");
    return `${eventPart}-${namePart || "ticket"}`;
  }, [eventTitle, participantName, rollNumber]);

  const buildCardImage = async () => {
    if (!cardRef.current) {
      throw new Error("Invitation card is not ready yet.");
    }

    await ensureCardAssetsReady(cardRef.current);

    // Capture card with its actual rendered dimensions
    const cardWidth = cardRef.current.offsetWidth;
    const cardHeight = cardRef.current.offsetHeight;

    // Use consistent pixel ratio for better quality
    const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, 2), 4);

    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio,
      backgroundColor: "#1a1a1a",
      skipFonts: false,
      width: cardWidth,
      height: cardHeight,
    });
  };

  const downloadPDF = async () => {
    try {
      setExporting("pdf");
      const imageDataUrl = await buildCardImage();

      // Use A4 landscape for better 16:9 aspect ratio compatibility
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageProps = pdf.getImageProperties(imageDataUrl);
      
      // Calculate ratio to maintain 16:9 aspect ratio
      const ratio = Math.min(pageWidth / imageProps.width, pageHeight / imageProps.height);
      const renderWidth = imageProps.width * ratio;
      const renderHeight = imageProps.height * ratio;
      const offsetX = (pageWidth - renderWidth) / 2;
      const offsetY = (pageHeight - renderHeight) / 2;

      pdf.addImage(imageDataUrl, "PNG", offsetX, offsetY, renderWidth, renderHeight, undefined, "FAST");
      pdf.save(`${fileBaseName}.pdf`);
      toast.success("PDF downloaded successfully.");
    } catch (error) {
      console.error("[InvitationCard] PDF export failed", error);
      toast.error("Unable to download PDF right now. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  const downloadImage = async () => {
    try {
      setExporting("image");
      const imageDataUrl = await buildCardImage();
      await downloadDataUrl(imageDataUrl, `${fileBaseName}.png`);
      toast.success("Image downloaded successfully.");
    } catch (error) {
      console.error("[InvitationCard] Image export failed", error);
      toast.error("Unable to download image right now. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Mobile: Horizontal scrollable, Desktop: Centered with max-width */}
      <div className="flex justify-center overflow-x-auto md:overflow-x-visible md:px-0">
        <div
          className="w-screen md:w-full md:max-w-5xl aspect-video flex-shrink-0 md:flex-shrink"
        >
          <div
            ref={cardRef}
            className="w-full h-full overflow-hidden rounded-3xl border-2 border-yellow-500 shadow-2xl relative"
            style={{
              background: "linear-gradient(135deg, #1a1a1a 0%, #0f0f0f 50%, #1a1a1a 100%)",
            }}
          >
          {/* Gradient Overlay - Green & Brown */}
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
            background: "linear-gradient(135deg, #12372a 0%, #1e5b44 45%, #d97706 100%)"
          }}></div>

          {/* Decorative Corner Elements */}
          <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-yellow-500 rounded-br-2xl z-10"></div>
          <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-yellow-500 rounded-bl-2xl z-10"></div>
          <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-yellow-500 rounded-tr-2xl z-10"></div>
          <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-yellow-500 rounded-tl-2xl z-10"></div>

          {/* Elegant Gold Line Decorations */}
          <div className="absolute top-8 left-8 w-16 h-0.5 bg-gradient-to-r from-yellow-500 to-transparent z-10"></div>
          <div className="absolute top-8 right-8 w-16 h-0.5 bg-gradient-to-l from-yellow-500 to-transparent z-10"></div>
          <div className="absolute bottom-8 left-8 w-16 h-0.5 bg-gradient-to-r from-yellow-500 to-transparent z-10"></div>
          <div className="absolute bottom-8 right-8 w-16 h-0.5 bg-gradient-to-l from-yellow-500 to-transparent z-10"></div>

          {/* Desktop Layout - Only Desktop View */}
          <div className="h-full flex flex-col relative z-20">
            {/* Header with Event Title */}
            <div className="flex-shrink-0 pt-3 md:pt-6 px-4 md:px-8 text-center text-white border-b border-yellow-500/30">
              <p className="text-[9px] md:text-xs uppercase tracking-widest text-yellow-400 mb-1 md:mb-2">Invitation</p>
              <h1 className="text-lg md:text-2xl font-black uppercase tracking-wide mb-1 line-clamp-2">{eventTitle}</h1>
              {eventSubtitle && <p className="text-[8px] md:text-xs text-gray-300 mb-2 md:mb-3 line-clamp-1">{eventSubtitle}</p>}
            </div>

            {/* Main Content - 2 Column */}
            <div className="flex-1 flex overflow-hidden">
              {/* Left Section - Participant Info */}
              <div className="flex-1 px-3 md:px-8 py-3 md:py-6 flex flex-col justify-center border-r border-yellow-500/20">
                <div className="space-y-2 md:space-y-4">
                  {/* Participant Name */}
                  <div>
                    <p className="text-[8px] md:text-xs uppercase tracking-widest text-yellow-400">Participant</p>
                    <h2 className="text-xl md:text-3xl font-black uppercase text-white mt-0.5 md:mt-1 truncate">{participantName}</h2>
                    <p className="text-[7px] md:text-xs text-gray-300 mt-0.5 md:mt-1 truncate">{participantEmail}</p>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-2 gap-2 md:gap-4 pt-1 md:pt-2 border-t border-yellow-500/20">
                    <div>
                      <p className="text-[7px] md:text-[10px] uppercase tracking-widest text-yellow-400">Roll No.</p>
                      <p className="text-xs md:text-sm font-bold text-white mt-0.5 md:mt-1">{rollNumber}</p>
                    </div>
                    <div>
                      <p className="text-[7px] md:text-[10px] uppercase tracking-widest text-yellow-400">Semester</p>
                      <p className="text-xs md:text-sm font-bold text-white mt-0.5 md:mt-1">{semester}</p>
                    </div>
                  </div>

                  {/* Shift */}
                  <div>
                    <p className="text-[7px] md:text-[10px] uppercase tracking-widest text-yellow-400">Shift</p>
                    <p className="text-xs md:text-sm font-bold text-white mt-0.5 md:mt-1 capitalize">{shift}</p>
                  </div>
                </div>
              </div>

              {/* Right Section - QR Code */}
              <div className="w-40 md:w-56 px-3 md:px-6 py-3 md:py-6 flex flex-col items-center justify-center border-l border-yellow-500/20">
                {/* Scan Label */}
                <div className="text-center mb-2 md:mb-4">
                  <ShieldCheck className="h-4 md:h-6 w-4 md:w-6 text-yellow-500 mx-auto mb-1 md:mb-2" />
                  <p className="text-[7px] md:text-xs uppercase tracking-widest text-yellow-400">Scan Code</p>
                </div>

                {/* QR Code */}
                <div className="bg-white p-2 md:p-3 rounded border border-yellow-500/50">
                  <QRCodeSVG
                    value={qrCodeValue}
                    size={80}
                    level="H"
                    includeMargin
                    fgColor="#45796"
                    bgColor="#ffffff"
                    className="md:hidden"
                  />
                  <QRCodeSVG
                    value={qrCodeValue}
                    size={120}
                    level="H"
                    includeMargin
                    fgColor="#178406"
                    bgColor="#ffffff"
                    className="hidden md:block"
                  />
                </div>

                {/* Event Code */}
                <div className="text-center mt-2 md:mt-4 pt-2 md:pt-4 border-t border-yellow-500/20 w-full">
                  <p className="text-[7px] md:text-[10px] uppercase tracking-widest text-yellow-400 mb-0.5 md:mb-1">Event Code</p>
                  <p className="text-xs md:text-sm font-black text-yellow-400 line-clamp-1">{eventCode}</p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex-shrink-0 px-8 py-3 border-t border-yellow-500/30 text-white flex justify-between items-center text-xs">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-3.5 w-3.5 text-yellow-500" />
                  <span>{formatDateOnly(eventDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock3 className="h-3.5 w-3.5 text-yellow-500" />
                  <span>{formatDateTime(eventTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-yellow-500" />
                  <span>{venue}</span>
                </div>
              </div>
              <div className="text-yellow-400 font-semibold">
                Valid: {formatDateTime(expiresAt)}
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4">
        <Button
          onClick={downloadPDF}
          disabled={exporting !== null}
          className="bg-[#173f31] px-6 py-2 text-white hover:bg-[#0f2b21]"
        >
          {exporting === "pdf" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Download PDF
        </Button>
        <Button onClick={downloadImage} disabled={exporting !== null} variant="outline" className="px-6 py-2">
          {exporting === "image" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
          Download Image
        </Button>
      </div>
    </div>
  );
}

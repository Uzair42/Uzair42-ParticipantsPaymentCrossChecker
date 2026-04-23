import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CalendarDays, Clock3, Loader2, MapPin, ShieldCheck, Download, Image as ImageIcon, Palette } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { CardDesignPreferences, COLOR_SCHEMES, BORDER_STYLES } from "@/types/cardDesigns";
import { CardDesignSelector } from "./CardDesignSelector";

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

const hexToRgba = (hex: string, alpha: number) => {
  const r = parseInt(hex.slice(1, 3), 16) || 0;
  const g = parseInt(hex.slice(3, 5), 16) || 0;
  const b = parseInt(hex.slice(5, 7), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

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
  const [exportingImage, setExportingImage] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);

  const [preferences, setPreferences] = useState<CardDesignPreferences>({
    layout: "modern-gradient",
    colorScheme: "purple",
    borderStyle: "ornamental",
    exportFormat: "pdf",
    instructionText: instructions || "",
    contactInfo: contactInfo || "",
  });
  const [showDesignSelector, setShowDesignSelector] = useState(false);

  const fileBaseName = useMemo(() => {
    const namePart = sanitizeFileName(participantName || rollNumber || "participant");
    const eventPart = sanitizeFileName(eventTitle || "event");
    return `${eventPart}-${namePart || "ticket"}`;
  }, [eventTitle, participantName, rollNumber]);

  const downloadImage = async () => {
    if (!cardRef.current) return;
    try {
      setExportingImage(true);
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, quality: 1, pixelRatio: 2 });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `${fileBaseName}.png`;
      link.click();
      toast.success("Image downloaded successfully.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to download image.");
    } finally {
      setExportingImage(false);
      setShowDesignSelector(false);
    }
  };

  const downloadPDF = async () => {
    if (!cardRef.current) return;
    try {
      setExportingPDF(true);
      const dataUrl = await toPng(cardRef.current, { cacheBust: true, quality: 1, pixelRatio: 2 });
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1000, 562.5]
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, 1000, 562.5);
      pdf.save(`${fileBaseName}.pdf`);
      toast.success("PDF downloaded successfully.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to download PDF.");
    } finally {
      setExportingPDF(false);
      setShowDesignSelector(false);
    }
  };

  const handleDesignReady = () => {
    if (preferences.exportFormat === "pdf") {
      downloadPDF();
    } else {
      downloadImage();
    }
  };

  const theme = COLOR_SCHEMES[preferences.colorScheme] || COLOR_SCHEMES["purple"];
  const border = BORDER_STYLES[preferences.borderStyle] || BORDER_STYLES["none"];
  const bgColors = theme.primaryGradient.map(s => s.color);
  const secondaryColors = theme.secondaryGradient?.map(s => s.color) || bgColors;

  const dynamicBackground = `
    radial-gradient(circle at 10% 20%, ${hexToRgba(secondaryColors[0], 0.35)} 0%, transparent 60%),
    radial-gradient(circle at 90% 80%, ${hexToRgba(secondaryColors[1] || secondaryColors[0], 0.35)} 0%, transparent 60%),
    linear-gradient(135deg, ${bgColors.join(", ")})
  `;

  // Adjusted text colors based on the theme to ensure high contrast
  const accent = theme.accentColor;
  const isMinimal = preferences.layout === "minimal-center";
  const isContemporary = preferences.layout === "contemporary";
  const isLuxury = preferences.layout === "luxury-frame";
  const isDualPanel = preferences.layout === "dual-panel";
  const isTriSection = preferences.layout === "tri-section";
  
  const finalInstructions = preferences.instructionText || instructions;
  const finalContactInfo = preferences.contactInfo || contactInfo;

  /* ── Shared styled instructions/contact block ── */
  const InfoBlock = ({ small }: { small?: boolean }) => (
    (finalInstructions || finalContactInfo) ? (
      <div className={`flex gap-3 ${small ? 'mt-2' : 'mt-4 pt-3 border-t border-white/10'} overflow-hidden`}>
        {finalInstructions && (
          <div
            className="flex-1 px-3 py-2 rounded-lg"
            style={{
              border: `1px solid ${hexToRgba(accent, 0.3)}`,
              background: hexToRgba(accent, 0.06),
              boxShadow: `inset 0 0 12px ${hexToRgba(accent, 0.05)}`,
            }}
          >
            <p className="text-[8px] uppercase tracking-[0.2em] font-bold mb-0.5" style={{ color: hexToRgba(accent, 0.7) }}>Instructions</p>
            <p className={`${small ? 'text-[8px]' : 'text-[9px]'} leading-tight text-white/75 line-clamp-2`}>{finalInstructions}</p>
          </div>
        )}
        {finalContactInfo && (
          <div
            className="flex-1 px-3 py-2 rounded-lg"
            style={{
              border: `1px solid ${hexToRgba(accent, 0.3)}`,
              background: hexToRgba(accent, 0.06),
              boxShadow: `inset 0 0 12px ${hexToRgba(accent, 0.05)}`,
            }}
          >
            <p className="text-[8px] uppercase tracking-[0.2em] font-bold mb-0.5" style={{ color: hexToRgba(accent, 0.7) }}>Contact</p>
            <p className={`${small ? 'text-[8px]' : 'text-[9px]'} leading-tight text-white/75 line-clamp-2`}>{finalContactInfo}</p>
          </div>
        )}
      </div>
    ) : null
  );

  return (
    <div className="w-full space-y-8 flex flex-col items-center max-w-[100vw] overflow-hidden">
      {/* Scrollable Container for Mobile */}
      <div className="w-full overflow-x-auto pb-4 max-w-full scrollbar-thin scrollbar-thumb-indigo-500 scrollbar-track-transparent">
        <div 
          ref={cardRef}
          className="mx-auto overflow-hidden relative shadow-2xl rounded-2xl flex-shrink-0"
          style={{
            width: '1000px',
            height: '562.5px',
            background: dynamicBackground,
            boxShadow: `0 0 60px ${hexToRgba(accent, 0.4)}, inset 0 0 100px ${hexToRgba(theme.primaryGradient[0].color, 0.5)}, 0 30px 60px rgba(0, 0, 0, 0.9)`
          }}
        >
          {/* Animated Matrix/Glow overlay */}
          <div className="absolute inset-0 pointer-events-none opacity-40" style={{ background: `radial-gradient(circle at 50% 50%, ${hexToRgba(accent, 0.2)} 0%, transparent 70%)` }} />
          <div className={`absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[${accent}] to-transparent opacity-50`} />
          <div className={`absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[${accent}] to-transparent opacity-50`} />

          {/* User-selected Border */}
          <div 
            className="absolute inset-[16px] z-10 bg-white/5 backdrop-blur-[2px] pointer-events-none flex flex-col"
            style={{
              borderWidth: `${border.width}px`,
              borderStyle: border.pattern,
              borderColor: border.color === "transparent" ? "transparent" : (preferences.borderColorOverride || hexToRgba(accent, 0.4)),
              borderRadius: `${border.radius}px`
            }}
          ></div>

          {/* Premium Inner Container */}
          <div className="absolute inset-4 rounded-[12px] flex flex-col z-10 pt-1 border-transparent">
            {/* Header */}
            <div className={`flex-shrink-0 h-24 border-b border-white/10 flex flex-col justify-center items-center relative overflow-hidden ${isLuxury ? "bg-white/5" : ""}`}>
               <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
               <div className="flex items-center justify-center gap-4 mb-1 z-10 w-full px-8">
                 <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-white/40" />
                 <p className="text-xs uppercase tracking-[0.3em] font-bold text-white/80">✦ VIP DAWWAT NAMMA ✦</p>
                 <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-white/40" />
               </div>
               <h1 className="text-3xl font-black uppercase tracking-widest z-10 text-white drop-shadow-md">
                 {eventTitle}
               </h1>
               {eventSubtitle && (
                 <p className="text-[10px] uppercase tracking-widest text-white/80 mt-1 z-10 font-medium">{eventSubtitle}</p>
               )}
            </div>

            {/* Main Content conditionally split based on 'minimal-center' */}
            {isMinimal ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-6 relative">
                  <div className="text-center space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/80">Issued To</p>
                    <h2 className="text-4xl font-black text-white capitalize drop-shadow-md tracking-wide">{participantName}</h2>
                    <p className="text-sm font-medium text-white/80">{participantEmail}</p>
                  </div>
                  <div className="h-[1px] w-64 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                  <div className="flex gap-8 items-center justify-center">
                    <div className="flex gap-6  text-white/90">
                      <div><p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Roll No</p><p className="text-xl font-bold">{rollNumber}</p></div>
                      <div><p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Sem</p><p className="text-xl font-bold">{semester}</p></div>
                      <div><p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Shift</p><p className="text-xl font-bold capitalize">{shift}</p></div>
                    </div>
                    <div className="h-20 w-[1px] bg-gradient-to-b from-transparent via-white/30 to-transparent" />
                    <div className="p-3 bg-white/95 rounded-xl shadow-lg border border-white/20">
                      <QRCodeSVG value={qrCodeValue} size={100} level="H" includeMargin={true} fgColor="#000000" bgColor="#ffffff" />
                    </div>
                  </div>
                  
                  <InfoBlock small />
                </div>
            ) : isDualPanel ? (
              /* ──────── DUAL-PANEL LAYOUT (2-part) ──────── */
              <div className="flex flex-1 overflow-hidden relative">
                {/* Left Panel — Dark identity panel */}
                <div className="w-[45%] bg-black/30 backdrop-blur-sm p-8 flex flex-col justify-center relative">
                  <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-transparent pointer-events-none" />
                  <div className="space-y-5 relative z-10">
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70">Issued To</p>
                      <h2 className="text-3xl font-black text-white capitalize drop-shadow-md tracking-wide leading-tight">{participantName}</h2>
                      <p className="text-xs font-medium text-white/70">{participantEmail}</p>
                    </div>

                    <div className="h-[1px] w-full" style={{ background: `linear-gradient(to right, ${hexToRgba(accent, 0.5)}, transparent)` }} />

                    <div className="grid grid-cols-3 gap-4">
                      <div className="px-3 py-2 rounded-lg text-center" style={{ border: `1px solid ${hexToRgba(accent, 0.2)}`, background: 'rgba(255,255,255,0.05)' }}>
                        <p className="text-[8px] uppercase tracking-[0.15em] font-bold text-white/50 mb-0.5">Roll No</p>
                        <p className="text-lg font-bold text-white">{rollNumber}</p>
                      </div>
                      <div className="px-3 py-2 rounded-lg text-center" style={{ border: `1px solid ${hexToRgba(accent, 0.2)}`, background: 'rgba(255,255,255,0.05)' }}>
                        <p className="text-[8px] uppercase tracking-[0.15em] font-bold text-white/50 mb-0.5">Sem</p>
                        <p className="text-lg font-bold text-white">{semester}</p>
                      </div>
                      <div className="px-3 py-2 rounded-lg text-center" style={{ border: `1px solid ${hexToRgba(accent, 0.2)}`, background: 'rgba(255,255,255,0.05)' }}>
                        <p className="text-[8px] uppercase tracking-[0.15em] font-bold text-white/50 mb-0.5">Shift</p>
                        <p className="text-lg font-bold text-white capitalize">{shift}</p>
                      </div>
                    </div>

                    <InfoBlock small />
                  </div>
                </div>

                {/* Right Panel — QR + branding */}
                <div className="flex-1 flex flex-col items-center justify-center relative" style={{ background: `linear-gradient(160deg, ${hexToRgba(accent, 0.1)}, transparent)` }}>
                  <div className="absolute inset-y-0 left-0 w-[3px]" style={{ background: `linear-gradient(to bottom, transparent, ${hexToRgba(accent, 0.6)}, transparent)` }} />
                  <ShieldCheck className="h-8 w-8 text-white/70 mb-2 drop-shadow-md" />
                  <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/70 mb-4">Scan for Entry</p>
                  <div className="p-4 bg-white/95 rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.15)] border border-white/20">
                    <QRCodeSVG value={qrCodeValue} size={145} level="H" includeMargin fgColor="#000000" bgColor="#ffffff" />
                  </div>
                  <div className="mt-5 text-center">
                    <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/60 mb-1">Access Token</p>
                    <p className="text-lg font-mono font-bold tracking-[0.15em] text-white drop-shadow-md">{eventCode}</p>
                  </div>
                </div>
              </div>
            ) : isTriSection ? (
              /* ──────── TRI-SECTION LAYOUT (3-part columns) ──────── */
              <div className="flex flex-1 overflow-hidden relative">
                {/* Column 1 — Identity */}
                <div className="w-[35%] p-6 flex flex-col justify-center relative bg-black/25 backdrop-blur-sm">
                  <div className="absolute inset-0 bg-gradient-to-br from-black/20 to-transparent pointer-events-none" />
                  <div className="space-y-4 relative z-10">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/70">Participant</p>
                      <h2 className="text-2xl font-black text-white capitalize drop-shadow-md mt-1 leading-tight">{participantName}</h2>
                      <p className="text-[10px] font-medium text-white/60 mt-1">{participantEmail}</p>
                    </div>
                    <div className="h-[1px] w-full" style={{ background: `linear-gradient(to right, ${hexToRgba(accent, 0.4)}, transparent)` }} />
                    <div className="space-y-3">
                      <div className="flex justify-between items-center px-2 py-1.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${hexToRgba(accent, 0.15)}` }}>
                        <span className="text-[8px] uppercase tracking-wider font-bold text-white/50">Roll No</span>
                        <span className="text-sm font-bold text-white">{rollNumber}</span>
                      </div>
                      <div className="flex justify-between items-center px-2 py-1.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${hexToRgba(accent, 0.15)}` }}>
                        <span className="text-[8px] uppercase tracking-wider font-bold text-white/50">Semester</span>
                        <span className="text-sm font-bold text-white">{semester}</span>
                      </div>
                      <div className="flex justify-between items-center px-2 py-1.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${hexToRgba(accent, 0.15)}` }}>
                        <span className="text-[8px] uppercase tracking-wider font-bold text-white/50">Shift</span>
                        <span className="text-sm font-bold text-white capitalize">{shift}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Column 2 — QR Code (central focus) */}
                <div className="w-[30%] flex flex-col items-center justify-center relative" style={{ background: `linear-gradient(180deg, ${hexToRgba(accent, 0.08)}, transparent)` }}>
                  <div className="absolute inset-y-0 left-0 w-[1px]" style={{ background: `linear-gradient(to bottom, transparent, ${hexToRgba(accent, 0.4)}, transparent)` }} />
                  <div className="absolute inset-y-0 right-0 w-[1px]" style={{ background: `linear-gradient(to bottom, transparent, ${hexToRgba(accent, 0.4)}, transparent)` }} />
                  <ShieldCheck className="h-7 w-7 text-white/70 mb-2" />
                  <p className="text-[8px] uppercase tracking-[0.2em] font-bold text-white/70 mb-3">Scan for Entry</p>
                  <div className="p-3 bg-white/95 rounded-lg shadow-lg border border-white/20">
                    <QRCodeSVG value={qrCodeValue} size={120} level="H" includeMargin fgColor="#000000" bgColor="#ffffff" />
                  </div>
                  <p className="text-[9px] uppercase tracking-[0.15em] font-bold text-white/60 mt-3">Token</p>
                  <p className="text-base font-mono font-bold tracking-[0.15em] text-white">{eventCode}</p>
                </div>

                {/* Column 3 — Event info + instructions */}
                <div className="w-[35%] p-6 flex flex-col justify-center relative bg-black/15">
                  <div className="space-y-4 relative z-10">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-white/70">Event Details</p>
                      <div className="mt-2 space-y-2">
                        <div className="flex items-center gap-2 text-white/90">
                          <CalendarDays className="h-3.5 w-3.5 flex-shrink-0" style={{ color: accent }} />
                          <span className="text-[10px] font-semibold">{formatDateOnly(eventDate)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-white/90">
                          <Clock3 className="h-3.5 w-3.5 flex-shrink-0" style={{ color: accent }} />
                          <span className="text-[10px] font-semibold">{formatDateTime(eventTime)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-white/90">
                          <MapPin className="h-3.5 w-3.5 flex-shrink-0" style={{ color: accent }} />
                          <span className="text-[10px] font-semibold truncate">{venue}</span>
                        </div>
                      </div>
                    </div>
                    <div className="h-[1px] w-full" style={{ background: `linear-gradient(to right, ${hexToRgba(accent, 0.4)}, transparent)` }} />
                    <InfoBlock small />
                  </div>
                </div>
              </div>
            ) : (
              /* ──────── DEFAULT LAYOUTS (modern-gradient, elegant-split, contemporary, luxury-frame) ──────── */
              <div className={`flex flex-1 overflow-hidden relative ${isContemporary ? "flex-row-reverse" : ""} ${isLuxury ? "p-4 gap-4" : ""}`}>
                {/* Left Column: Details */}
                <div className={`flex-1 p-8 flex flex-col justify-center relative ${isLuxury ? "rounded-xl border border-white/10 shadow-lg bg-black/20" : isContemporary ? "border-l border-white/10 pr-10" : "border-r border-white/10"}`}>
                  <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent pointer-events-none" />
                  
                  <div className="space-y-6 relative z-10 w-full">
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/80">Issued To</p>
                      <h2 className="text-4xl font-black text-white capitalize drop-shadow-md tracking-wide">{participantName}</h2>
                      <p className="text-sm font-medium text-white/80">{participantEmail}</p>
                    </div>

                    <div className="h-[1px] w-3/4 bg-gradient-to-r from-white/40 to-transparent" />

                    <div className="grid grid-cols-2 gap-x-12 gap-y-6">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Roll Number</p>
                        <p className="text-xl font-bold text-white">{rollNumber}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Semester</p>
                        <p className="text-xl font-bold text-white">{semester}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Shift</p>
                        <p className="text-xl font-bold text-white capitalize">{shift}</p>
                      </div>
                    </div>

                    {/* Instructions / Contact Area */}
                    <InfoBlock />
                  </div>
                </div>

                {/* Right Column: QR Code */}
                <div className={`w-[320px] p-8 flex flex-col items-center justify-center relative ${isLuxury ? "rounded-xl border border-white/10 shadow-lg bg-black/40" : "bg-black/10"}`}>
                  <ShieldCheck className="h-10 w-10 text-white/80 mb-3 drop-shadow-md" />
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/80 mb-6">Scan for Entry</p>

                  <div className="p-4 bg-white/95 rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.2)] border border-white/20 relative group overflow-visible">
                    <div className="absolute inset-0 border-2 border-transparent group-hover:border-[currentColor] transition-colors pointer-events-none rounded-xl" style={{ borderColor: hexToRgba(accent, 0.5) }} />
                    <QRCodeSVG
                      value={qrCodeValue}
                      size={160}
                      level="H"
                      includeMargin={true}
                      fgColor="#000000"
                      bgColor="#ffffff"
                    />
                  </div>

                  <div className="mt-8 text-center w-full">
                    <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/70 mb-1">Access Token</p>
                    <p className="text-xl font-mono font-bold tracking-[0.15em] text-white drop-shadow-md">{eventCode}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="flex-shrink-0 h-16 border-t border-white/10 flex items-center justify-between px-8 bg-black/20 relative">
              <div className="flex items-center gap-8 text-xs font-semibold text-white/90">
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4" style={{ color: accent }} />
                  <span>{formatDateOnly(eventDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock3 className="h-4 w-4" style={{ color: accent }} />
                  <span>{formatDateTime(eventTime)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" style={{ color: accent }} />
                  <span className="truncate max-w-[200px]">{venue}</span>
                </div>
              </div>
              <div className="text-[10px] uppercase tracking-widest font-bold text-white/90">
                Valid Thru: {formatDateTime(expiresAt)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customize & Download */}
      <div className="flex flex-wrap justify-center gap-6 mt-4 w-full">
        <Button
          onClick={() => setShowDesignSelector(true)}
          disabled={exportingImage || exportingPDF}
          className="px-8 py-6 font-semibold shadow-lg text-white rounded-xl transition-all"
          style={{ background: `linear-gradient(135deg, ${theme.primaryGradient[0].color}, ${theme.primaryGradient[1].color})` }}
        >
          {(exportingImage || exportingPDF) ? <Loader2 className="mr-3 h-5 w-5 animate-spin" /> : <Palette className="mr-3 h-5 w-5" />}
          Customize & Download
        </Button>
      </div>

      {/* Design Selector Dialog */}
      <CardDesignSelector
        open={showDesignSelector}
        onOpenChange={setShowDesignSelector}
        onConfirm={handleDesignReady}
        onChange={setPreferences}
        loading={exportingImage || exportingPDF}
      />
    </div>
  );
}

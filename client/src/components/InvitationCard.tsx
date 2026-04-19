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

    const pixelRatio = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);

    return toPng(cardRef.current, {
      cacheBust: true,
      pixelRatio,
      backgroundColor: "#efe9da",
      skipFonts: false,
    });
  };

  const downloadPDF = async () => {
    try {
      setExporting("pdf");
      const imageDataUrl = await buildCardImage();

      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imageProps = pdf.getImageProperties(imageDataUrl);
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
      <div className="flex justify-center">
        <div
          ref={cardRef}
          className="w-full max-w-4xl overflow-hidden rounded-[28px] border border-amber-950/10 bg-[#efe9da] shadow-[0_30px_80px_rgba(32,24,8,0.18)]"
        >
          <div className="grid lg:grid-cols-[1.55fr_0.95fr]">
            <section className="relative overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.28),_transparent_28%),linear-gradient(135deg,#12372a_0%,#1e5b44_45%,#d97706_100%)] p-8 text-white sm:p-10">
              <div className="absolute inset-0 bg-[linear-gradient(120deg,transparent_0%,rgba(255,255,255,0.08)_50%,transparent_100%)]" />
              <div className="relative">
                <div className="mb-8 flex items-start justify-between gap-6">
                  <div>
                    <p className="mb-3 inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em]">
                      Verified Entry Pass
                    </p>
                    <h1 className="max-w-xl text-4xl font-black uppercase tracking-[0.08em] sm:text-5xl">
                      {eventTitle}
                    </h1>
                    {eventSubtitle ? (
                      <p className="mt-3 max-w-xl text-sm text-emerald-50/85 sm:text-base">{eventSubtitle}</p>
                    ) : null}
                  </div>
                  <div className="rounded-2xl border border-white/20 bg-black/15 px-4 py-3 text-right backdrop-blur">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100/80">Event Code</p>
                    <p className="mt-1 text-lg font-black tracking-[0.18em]">{eventCode}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                    <div className="mb-2 flex items-center gap-2 text-amber-100">
                      <CalendarDays className="h-4 w-4" />
                      <span className="text-xs uppercase tracking-[0.18em]">Date</span>
                    </div>
                    <p className="text-sm font-semibold leading-6">{formatDateOnly(eventDate)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                    <div className="mb-2 flex items-center gap-2 text-amber-100">
                      <Clock3 className="h-4 w-4" />
                      <span className="text-xs uppercase tracking-[0.18em]">Time</span>
                    </div>
                    <p className="text-sm font-semibold leading-6">{formatDateTime(eventTime)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                    <div className="mb-2 flex items-center gap-2 text-amber-100">
                      <MapPin className="h-4 w-4" />
                      <span className="text-xs uppercase tracking-[0.18em]">Venue</span>
                    </div>
                    <p className="text-sm font-semibold leading-6">{venue}</p>
                  </div>
                </div>

                <div className="mt-8 rounded-[24px] border border-white/15 bg-[#f7f1e3] p-6 text-slate-900 shadow-inner">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300 pb-5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-800">Participant</p>
                      <h2 className="mt-2 text-3xl font-black uppercase tracking-[0.06em] text-slate-950">
                        {participantName}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600">{participantEmail}</p>
                    </div>
                    <div className="rounded-2xl border border-dashed border-amber-600 bg-amber-50 px-4 py-3">
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-700">Ticket Id</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-slate-900">{rollNumber}</p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Roll Number</p>
                      <p className="mt-1 text-base font-semibold">{rollNumber}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Semester</p>
                      <p className="mt-1 text-base font-semibold">{semester}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Shift</p>
                      <p className="mt-1 text-base font-semibold capitalize">{shift}</p>
                    </div>
                  </div>
                </div>
                
              </div>
              
            </section>

            <aside className="flex flex-col justify-between bg-[#fcfaf4] p-8 text-slate-900 sm:p-10">
              <div>
                <div className="rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-slate-500">Gate QR</p>
                      <p className="mt-1 text-sm text-slate-600">Scan for verification</p>
                    </div>
                    <ShieldCheck className="h-6 w-6 text-emerald-700" />
                  </div>
                  <div className="mt-5 flex justify-center rounded-2xl border border-slate-200 bg-[#faf7ef] p-5">
                    <div className="rounded-[22px] border border-slate-200 bg-white p-4 shadow-sm">
                      <QRCodeSVG
                        value={qrCodeValue}
                        size={220}
                        level="H"
                        includeMargin
                        fgColor="#179406"
                        bgColor="#efeee2d7"
                      />
                    </div>
                  </div>
                  <p className="mt-3 text-center text-xs leading-5 text-slate-500">
                    Keep the QR unobstructed and at full brightness when showing this pass.
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-2 flex items-center gap-2 text-emerald-800">
                      <Ticket className="h-4 w-4" />
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Valid Until</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{formatDateTime(expiresAt)}</p>
                  </div>

                  {instructions ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Instructions</p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{instructions}</p>
                    </div>
                  ) : null}

                  {contactInfo ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Contact</p>
                      <p className="mt-2 text-sm leading-6 text-slate-700">{contactInfo}</p>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-6 rounded-2xl bg-slate-950 px-4 py-4 text-sm text-slate-100">
                Present this pass at entry before the expiry time. Screenshots and PDF copies are both accepted if the QR remains clear.
              </div>
            </aside>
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

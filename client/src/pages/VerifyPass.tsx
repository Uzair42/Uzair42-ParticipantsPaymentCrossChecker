import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { AlertCircle, BadgeCheck, Camera, CheckCircle2, User, Phone, BookOpen, Loader2, QrCode, ShieldAlert, VideoOff, Maximize } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

type DetectResult = {
  rawValue?: string;
};

type BarcodeDetectorLike = {
  detect: (input: ImageBitmapSource) => Promise<DetectResult[]>;
};

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorLike;

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorCtor;
  }
}

function extractLookup(input: string) {
  const trimmed = input.trim();
  if (!trimmed) {
    return { token: "", rawValue: "" };
  }

  try {
    const url = new URL(trimmed);
    const token = url.searchParams.get("token") || "";
    return { token, rawValue: trimmed };
  } catch {
    return { token: "", rawValue: trimmed };
  }
}

function formatDateTime(value?: string) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function VerifyPass() {
  const [location] = useLocation();
  const url = useMemo(() => {
    if (typeof window !== "undefined") {
      try {
        return new URL(window.location.href);
      } catch {}
    }
    return new URL(location, "https://eventpaymentverification-production.up.railway.app/");
  }, [location]);

  const queryToken = (() => {
    try {
      if (typeof window !== "undefined") {
        const w = new URL(window.location.href);
        const t = w.searchParams.get("token");
        if (t) return t;
      }
    } catch {}
    return url.searchParams.get("token") || "";
  })();

  const initialRawValue = (() => {
    try {
      if (typeof window !== "undefined") {
        const w = new URL(window.location.href);
        const r = w.searchParams.get("raw");
        if (r) return r;
      }
    } catch {}
    return url.searchParams.get("raw") || "";
  })();

  const [lookupValue, setLookupValue] = useState(() => {
    if (typeof window !== "undefined" && window.location.search && window.location.search.length > 1) {
      return window.location.href;
    }
    return initialRawValue || "";
  });

  const [scannerMessage, setScannerMessage] = useState("");
  const [scannerError, setScannerError] = useState("");
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [isReadingImage, setIsReadingImage] = useState(false);
  const [scannerSupported, setScannerSupported] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const lookup = useMemo(
    () => extractLookup(lookupValue),
    [lookupValue]
  );

  const verifyQuery = trpc.participant.verifyInvitationCard.useQuery(
    {
      token: lookup.token || undefined,
      rawValue: lookup.rawValue || undefined,
    },
    {
      enabled: Boolean(lookup.token || lookup.rawValue),
    }
  );

  const isActiveLookup = Boolean(lookup.token || lookup.rawValue);
  const result = isActiveLookup ? verifyQuery.data : undefined;
  const details = result?.details;

  // If lookup (from pasted text, camera, or direct URL) contains a token/raw value, explicitly trigger a refetch to ensure verification runs
  useEffect(() => {
    if (lookup.token || lookup.rawValue) {
      // avoid calling while already fetching
      if (!verifyQuery.isFetching && !verifyQuery.isLoading) {
        void verifyQuery.refetch();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookup.token, lookup.rawValue]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const Detector = window.BarcodeDetector;
    if (!Detector) {
      setScannerSupported(false);
      return;
    }

    detectorRef.current = new Detector({ formats: ["qr_code"] });
    setScannerSupported(true);
  }, []);

  useEffect(() => {
    return () => {
      if (scanIntervalRef.current) {
        window.clearInterval(scanIntervalRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  async function detectFromSource(source: ImageBitmapSource) {
    const detector = detectorRef.current;
    if (!detector) {
      throw new Error("QR scanner is not supported in this browser.");
    }

    const results = await detector.detect(source);
    const nextValue = results[0]?.rawValue?.trim();

    if (!nextValue) {
      throw new Error("No QR code detected. Try a clearer image or better lighting.");
    }

    setLookupValue(nextValue);
    setScannerMessage("QR code detected successfully.");
    setScannerError("");
    return nextValue;
  }

  function stopCamera() {
    if (scanIntervalRef.current) {
      window.clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsCameraActive(false);
  }

  async function startCamera() {
    if (!scannerSupported || !navigator.mediaDevices?.getUserMedia) {
      setScannerError("Camera scanning is not supported in this browser.");
      return;
    }

    setIsStartingCamera(true);
    setScannerError("");
    setScannerMessage("");

    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        throw new Error("Camera preview is not available.");
      }

      video.srcObject = stream;
      await video.play();
      setIsCameraActive(true);
      setScannerMessage("Camera started. Point it at the QR code.");

      scanIntervalRef.current = window.setInterval(async () => {
        const currentVideo = videoRef.current;
        if (!currentVideo || currentVideo.readyState < 2) {
          return;
        }

        try {
          const detectedValue = await detectFromSource(currentVideo);
          if (detectedValue) {
            stopCamera();
          }
        } catch {
          // Keep polling until a QR code is found.
        }
      }, 900);
    } catch (error: any) {
      stopCamera();
      setScannerError(error?.message || "Unable to start camera scanning.");
    } finally {
      setIsStartingCamera(false);
    }
  }

  async function handleImageUpload(file: File | null) {
    if (!file) {
      return;
    }

    if (!scannerSupported) {
      setScannerError("Image scanning is not supported in this browser.");
      return;
    }

    setIsReadingImage(true);
    setScannerError("");
    setScannerMessage("");

    try {
      const bitmap = await createImageBitmap(file);
      try {
        await detectFromSource(bitmap);
      } finally {
        bitmap.close();
      }
    } catch (error: any) {
      setScannerError(error?.message || "Unable to read QR from image.");
    } finally {
      setIsReadingImage(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#d1fae5_0%,transparent_22%),linear-gradient(180deg,#f8fafc_0%,#f5efe2_100%)] px-3 py-6 sm:px-4 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
        <Card className="border-0 bg-transparent shadow-none">
          <CardContent className="p-0 text-center flex flex-col items-center">
            <div className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 sm:px-4 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.24em] text-emerald-800 backdrop-blur-md mb-4 sm:mb-6 shadow-sm">
              <ShieldAlert className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" /> Security Scan Portal
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-[0.08em] text-slate-800 drop-shadow-sm">
              Verify Pass
            </h1>
            <p className="mt-3 sm:mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600 px-2">
              Aim your camera at the participant's QR pass to automatically verify ticket authenticity and unlock access.
            </p>
          </CardContent>
        </Card>

        <div className="w-full flex justify-center">
           <Card className="border-0 bg-white/90 shadow-2xl overflow-hidden max-w-2xl w-full rounded-2xl sm:rounded-3xl">
            <CardHeader className="bg-slate-900 text-white rounded-t-2xl sm:rounded-t-3xl p-4 sm:p-6 pb-4 sm:pb-6">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <CardTitle className="flex items-center gap-2 sm:gap-3 text-base sm:text-lg font-bold tracking-wide w-full sm:w-auto justify-center sm:justify-start">
                  <Maximize className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-400" />
                  Live Camera Scanner
                </CardTitle>
                <div className="flex w-full sm:w-auto gap-2">
                  <Button
                    onClick={startCamera}
                    disabled={!scannerSupported || isStartingCamera}
                    className="flex-1 sm:flex-none bg-emerald-500 text-white hover:bg-emerald-600 rounded-full h-10 sm:h-9 px-3 sm:px-4 text-[11px] sm:text-xs tracking-wider uppercase font-bold"
                  >
                    {isStartingCamera ? <Loader2 className="mr-1.5 sm:mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-1.5 sm:mr-2 h-4 w-4" />}
                    Start
                  </Button>
                  <Button
                    variant="outline"
                    onClick={stopCamera}
                    disabled={!isCameraActive}
                    className="flex-1 sm:flex-none border-white/20 bg-white/10 text-white hover:bg-white/20 rounded-full h-10 sm:h-9 px-3 sm:px-4 text-[11px] sm:text-xs tracking-wider uppercase font-bold"
                  >
                    <VideoOff className="mr-1.5 sm:mr-2 h-4 w-4" /> Stop
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="bg-slate-900 p-0">
               <div className="relative w-full aspect-square md:aspect-[4/3] bg-black overflow-hidden flex items-center justify-center border-t border-b border-slate-800">
                  {!isCameraActive && !isStartingCamera && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-4">
                      <Camera className="w-16 h-16 opacity-30 animate-pulse" />
                      <p className="text-sm font-semibold uppercase tracking-widest text-white/50">Camera is off</p>
                    </div>
                  )}
                  {isStartingCamera && (
                     <div className="absolute inset-0 flex flex-col items-center justify-center text-emerald-500 gap-4">
                      <Loader2 className="w-12 h-12 animate-spin" />
                      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400/80">Accessing Camera...</p>
                    </div>
                  )}
                  <video 
                    ref={videoRef} 
                    className={`w-full h-full object-cover transition-opacity duration-500 ${isCameraActive ? 'opacity-100' : 'opacity-0'}`} 
                    playsInline 
                    muted 
                    autoPlay 
                  />
                  
                  {isCameraActive && (
                    <div className="absolute inset-0 pointer-events-none">
                       {/* Scanner Overlay Box */}
                       <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-emerald-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.6)] rounded-xl" />
                       <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-white/20 rounded-xl" />
                    </div>
                  )}
               </div>

                <div className="p-4 bg-slate-100">
                  {scannerMessage ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 flex items-center gap-2">
                       <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {scannerMessage}
                    </div>
                  ) : scannerError ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900 flex items-center gap-2">
                       <AlertCircle className="w-4 h-4 text-red-600" /> {scannerError}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 text-center">
                     {scannerSupported ? "Point camera strictly at the QR bounding box." : "Please use manual fallback text entry."}
                    </p>
                  )}
               </div>
            </CardContent>
          </Card>
        </div>

        <div className="w-full flex justify-center mt-8">
           <details className="group max-w-2xl w-full bg-white rounded-2xl border border-slate-200 shadow-sm">
             <summary className="flex cursor-pointer items-center justify-between p-4 font-semibold text-slate-700 marker:content-none hover:bg-slate-50 rounded-2xl transition">
               <span className="flex items-center gap-2">
                 <QrCode className="h-5 w-5 text-slate-400" />
                 Manual QR Token Lookup (Advanced)
               </span>
               <span className="transition group-open:rotate-180">
                  <svg fill="none" height="24" shapeRendering="geometricPrecision" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="24"><path d="M6 9l6 6 6-6"></path></svg>
                </span>
             </summary>
             <div className="px-4 pb-4 bg-slate-50 rounded-b-2xl border-t border-slate-100 pt-4">
                <Textarea
                  value={lookupValue}
                  onChange={(e) => setLookupValue(e.target.value)}
                  onPaste={(e: React.ClipboardEvent<HTMLTextAreaElement>) => {
                    const pasted = e.clipboardData?.getData("text") || "";
                    if (pasted) {
                      e.preventDefault();
                      setLookupValue(pasted);
                    }
                  }}
                  placeholder="Paste scanned QR content or URL here..."
                  className="min-h-24 bg-white"
                />
                <div className="pt-4 flex flex-wrap gap-3">
                  <Button
                    onClick={() => verifyQuery.refetch()}
                    disabled={!lookup.token && !lookup.rawValue}
                    className="bg-[#173f31] text-white hover:bg-[#0f2b21]"
                  >
                    {verifyQuery.isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <QrCode className="mr-2 h-4 w-4" />}
                    Manual Verify
                  </Button>
                </div>
             </div>
           </details>
        </div>

        {verifyQuery.isLoading || verifyQuery.isFetching ? (
          <Card className="border-0 bg-white/90 shadow-xl">
            <CardContent className="flex items-center justify-center gap-3 p-10 text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
              Checking invitation card...
            </CardContent>
          </Card>
        ) : null}

        <Dialog open={!!result && isActiveLookup} onOpenChange={(open) => {
          if (!open) {
            setLookupValue("");
            // Clear the URL to prevent refresh scans
            if (typeof window !== "undefined") {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
          }
        }}>
          <DialogContent className={`max-w-xl transition-all duration-300 border-none sm:rounded-3xl shadow-2xl overflow-hidden p-0 ${result?.valid ? 'bg-gradient-to-br from-white to-emerald-50/50' : 'bg-gradient-to-br from-white to-red-50/50'}`}>
            <div className={`h-3 w-full ${result?.valid ? 'bg-emerald-500' : 'bg-red-500'}`} />
            
            <div className="p-5 sm:p-8 pt-6">
              <div className="flex flex-col items-center text-center">
                 <div className={`p-3 sm:p-4 rounded-full mb-3 sm:mb-4 shadow-lg ${result?.valid ? 'bg-emerald-100 text-emerald-600 shadow-emerald-500/20' : 'bg-red-100 text-red-600 shadow-red-500/20 animate-pulse'}`}>
                    {result?.valid ? (
                      <BadgeCheck className="h-10 w-10 sm:h-12 sm:w-12" />
                    ) : (
                      <ShieldAlert className="h-10 w-10 sm:h-12 sm:w-12" />
                    )}
                 </div>
                 
                 <DialogTitle className={`text-2xl sm:text-3xl font-black uppercase tracking-wider ${result?.valid ? 'text-emerald-950' : 'text-red-950'}`}>
                    {result?.valid ? "Access Granted" : "Invalid Pass"}
                 </DialogTitle>
                 <DialogDescription className="mt-2 sm:mt-3 text-base sm:text-lg font-medium text-slate-600 max-w-sm mb-4 sm:mb-6">
                    {result?.reason}
                 </DialogDescription>
              </div>

               {details && result?.valid && (
                 <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-[0_10px_40px_rgba(0,0,0,0.05)] border border-slate-100 sm:mt-2 space-y-4 sm:space-y-6">
                    <div className="text-center pb-4 sm:pb-6 border-b border-slate-100">
                      <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-emerald-500 mb-1 sm:mb-2">Welcome</p>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-800">{details.participantName}</h2>
                      <p className="text-slate-500 text-xs sm:text-sm mt-1 font-medium">{details.rollNumber} • Semester {details.semester || "Unknown"}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-y-4 sm:gap-y-6 gap-x-3 sm:gap-x-4">
                       <div className="flex flex-col gap-1 items-start">
                         <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400">
                            <BookOpen className="w-3 h-3" /> Event Target
                         </div>
                         <p className="text-sm sm:text-base font-semibold text-slate-800 break-words line-clamp-2">{details.eventTitle}</p>
                       </div>
                       
                       <div className="flex flex-col gap-1 items-start">
                         <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400">
                            <Phone className="w-3 h-3" /> Phone
                         </div>
                         <p className="text-sm sm:text-base font-semibold text-slate-800">{details.phone || "N/A"}</p>
                       </div>

                       <div className="flex flex-col gap-1 items-start">
                         <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400">
                            <User className="w-3 h-3" /> Shift
                         </div>
                         <p className="text-sm sm:text-base font-semibold text-slate-800 capitalize">{details.shift || "N/A"}</p>
                       </div>

                       <div className="flex flex-col gap-1 items-start">
                         <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400">
                            <CheckCircle2 className="w-3 h-3" /> Payment Status
                         </div>
                         <Badge className="bg-emerald-500 hover:bg-emerald-600 text-[10px] sm:text-xs uppercase px-2">{details.status}</Badge>
                       </div>
                    </div>
                 </div>
               )}

               {details && !result?.valid && (
                 <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm border border-red-100 mt-4">
                    <p className="text-xs sm:text-sm text-red-800 text-center">
                      This QR tag resolved to the system, but the pass properties failed validation rules. Do not allow entry.
                    </p>
                    <div className="mt-4 p-2 sm:p-3 bg-red-50 rounded-lg sm:rounded-xl text-[10px] sm:text-xs text-red-950 truncate font-mono text-center">
                      Target: {details.participantName || 'Unknown'} / {details.rollNumber || 'Unknown'}
                    </div>
                 </div>
               )}
            </div>
            
            <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100 flex justify-center">
               <Button onClick={() => setLookupValue("")} className="w-full max-w-sm rounded-lg sm:rounded-xl py-5 sm:py-6 text-sm sm:text-base font-bold uppercase tracking-widest bg-slate-900 hover:bg-slate-800">
                 Done · Scan Next
               </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

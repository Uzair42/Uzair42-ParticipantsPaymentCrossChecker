import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { AlertCircle, BadgeCheck, Camera, ImageUp, Loader2, QrCode, ShieldAlert, VideoOff } from "lucide-react";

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
    () => extractLookup(
      queryToken ? (typeof window !== "undefined" ? window.location.href : url.toString()) : lookupValue
    ),
    [lookupValue, queryToken, url]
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

  const result = verifyQuery.data;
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
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#d1fae5_0%,transparent_22%),linear-gradient(180deg,#f8fafc_0%,#f5efe2_100%)] px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <Card className="border-0 bg-[linear-gradient(135deg,#12372a_0%,#1e5b44_52%,#d97706_100%)] text-white shadow-[0_24px_80px_rgba(18,55,42,0.25)]">
          <CardContent className="p-8">
            <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em]">
              Public QR verification
            </div>
            <h1 className="mt-5 text-4xl font-black uppercase tracking-[0.08em]">Verify invitation pass</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-emerald-50/90">
              Scan the QR code or paste the scanned text below to confirm whether this participant currently has a valid approved invitation card.
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 bg-white/90 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <QrCode className="h-5 w-5 text-emerald-700" />
              QR lookup
            </CardTitle>
            <CardDescription>
              Paste the scanned QR link, token, or raw QR data here if your scanner does not open this page automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-200">Live scanner</p>
                      <p className="mt-1 text-sm text-slate-200">Use your camera to read the pass directly.</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={startCamera}
                        disabled={!scannerSupported || isStartingCamera}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {isStartingCamera ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Camera className="mr-2 h-4 w-4" />}
                        Start camera
                      </Button>
                      <Button
                        variant="outline"
                        onClick={stopCamera}
                        disabled={!isCameraActive}
                        className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                      >
                        <VideoOff className="mr-2 h-4 w-4" />
                        Stop
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
                    <video ref={videoRef} className="aspect-video w-full object-cover" playsInline muted autoPlay />
                  </div>
                </div>

                {/* <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Image scan</p>
                  <p className="mt-1 text-sm text-slate-600">Upload a screenshot or photo of the QR code.</p>
                  <label className="mt-4 inline-flex cursor-pointer items-center rounded-md bg-[#173f31] px-4 py-2 text-sm font-medium text-white hover:bg-[#0f2b21]">
                    {isReadingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageUp className="mr-2 h-4 w-4" />}
                    Upload QR image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        void handleImageUpload(file);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div> */}
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Scanner status</p>
                <p className="text-sm text-slate-700">
                  {scannerSupported
                    ? "Browser QR detection is available. You can scan by camera, image, or pasted text."
                    : "This browser does not support built-in QR detection. Use pasted scanner text as fallback."}
                </p>
                {scannerMessage ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    {scannerMessage}
                  </div>
                ) : null}
                {scannerError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                    {scannerError}
                  </div>
                ) : null}
              </div>
            </div>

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
              placeholder="Paste scanned QR content here..."
              className="min-h-28"
            />
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => verifyQuery.refetch()}
                disabled={!lookup.token && !lookup.rawValue}
                className="bg-[#173f31] text-white hover:bg-[#0f2b21]"
              >
                {verifyQuery.isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <QrCode className="mr-2 h-4 w-4" />}
                Verify QR
              </Button>
              <Input value={lookup.token} readOnly placeholder="Detected token will appear here" />
            </div>
          </CardContent>
        </Card>

        {verifyQuery.isLoading || verifyQuery.isFetching ? (
          <Card className="border-0 bg-white/90 shadow-xl">
            <CardContent className="flex items-center justify-center gap-3 p-10 text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
              Checking invitation card...
            </CardContent>
          </Card>
        ) : null}

        {result ? (
          <Card className="bg-emerald-200 border-0 shadow-xl">
            <CardHeader>
              <CardTitle className="animate-bounce flex text-4xl text items-center gap-3 text-slate-900">
                {result.valid ? (
                  <BadgeCheck className="animate-pulse h-6 w-6 text-emerald-600" />
                ) : (
                  <ShieldAlert className="h-6 w-6 text-red-600" />
                )}
                {result.valid ? "Valid approved pass" : "Pass is not valid"}
              </CardTitle>
              <CardDescription>{result.reason}</CardDescription>
            </CardHeader>
            {details ? (
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Participant</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">{details.participantName}</p>
                  <p className="mt-1 text-sm text-slate-600">{details.email || "Email not available"}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Roll Number</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">{details.rollNumber}</p>
                  <p className="mt-1 text-sm text-slate-600">Status: {details.status}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Event</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">{details.eventTitle}</p>
                  <p className="mt-1 text-sm text-slate-600">{details.eventSubtitle || details.eventCode}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Schedule</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{formatDateTime(details.eventDate)}</p>
                  <p className="mt-1 text-sm text-slate-600">{details.venue}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Card Expiry</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{formatDateTime(details.expiresAt)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">QR Token</p>
                  <p className="mt-2 break-all font-mono text-xs text-slate-700">{details.qrToken}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4 sm:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">QR Data</p>
                  <p className="mt-2 break-all font-mono text-xs leading-6 text-slate-700">{details.rawValue}</p>
                </div>
              </CardContent>
            ) : (
              <CardContent className="flex items-center gap-3 p-6 text-sm text-slate-600">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                No stored invitation card matches this QR code.
              </CardContent>
            )}
          </Card>
        ) : null}
      </div>
    </div>
  );
}

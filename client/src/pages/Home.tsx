import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getParticipantSession } from "@/lib/participant-session";
import { trpc } from "@/lib/trpc";
import BuildingIcon from "@/components/ui/BuildingIcon";
import { InvitationCard } from "@/components/InvitationCard";
import { COLOR_SCHEMES, LAYOUT_OPTIONS, CardLayout } from "@/types/cardDesigns";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Palette,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Zap,
  Map as MapIcon,
  Route as RouteIcon
} from "lucide-react";
import { useLocation } from "wouter";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default leaflet icons safely
if (typeof window !== "undefined" && typeof L !== "undefined") {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
}

const control = "https://eventpaymentverification-production.up.railway.app/llooggiinn"
function formatDateTime(value?: string) {
  if (!value) return "To be announced";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

const teamCode = "MK20:MA21:HA34:HH37:MU42:AR45:MD49";

export default function Home() {
  const [, navigate] = useLocation();
  const participantSession = getParticipantSession();
  const eventSettingsQuery = trpc.admin.getEventSettings.useQuery();
  const settings = eventSettingsQuery.data?.settings;

  // Activity tracking for logged in users on the landing page
  const pingActivityMutation = trpc.participant.pingActivity.useMutation();

  useEffect(() => {
    if (!participantSession?.participantId) return;

    pingActivityMutation.mutate({ participantId: participantSession.participantId });

    const interval = setInterval(() => {
      pingActivityMutation.mutate({ participantId: participantSession.participantId });
    }, 30000);

    return () => clearInterval(interval);
  }, [participantSession?.participantId]);

  // Showcase animation states
  const [activeColorIndex, setActiveColorIndex] = useState(0);
  const [activeLayoutIndex, setActiveLayoutIndex] = useState(0);

  const colors = Object.keys(COLOR_SCHEMES);
  const layouts = Object.keys(LAYOUT_OPTIONS) as CardLayout[];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveColorIndex((prev) => (prev + 1) % colors.length);
      setActiveLayoutIndex((prev) => (prev + Math.floor(Math.random() * 2)) % layouts.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [colors.length, layouts.length]);

  return (
    <div className="landing-shell min-h-screen text-slate-900">
      <div className="landing-grid absolute inset-0 opacity-60" />
      <div className="landing-orb animate-float-soft left-[-4rem] top-20 h-36 w-36 bg-amber-300/60 sm:h-52 sm:w-52" />
      <div className="landing-orb animate-float-delayed right-[-3rem] top-32 h-40 w-40 bg-emerald-300/60 sm:h-56 sm:w-56" />
      <div className="landing-orb animate-float-soft bottom-20 left-1/2 h-32 w-32 -translate-x-1/2 bg-sky-200/60 sm:h-44 sm:w-44" />

      <header className="sticky  top-0 z-50 border-b border-white/50 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="flex items-center gap-3">
            <div className="animate-pulse  flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#018790] text-white shadow-2xl shadow-purple-200">
              <BuildingIcon className="h-300 w-330 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-32 lg:h-32" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-800 sm:text-xs">Bicho Gang 7.0</p>
              <p className="font-display text-base font-black uppercase leading-tight tracking-[0.08em] sm:text-lg">
                Murray College Pass Desk
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end">

            <div className=" animate-pulse  stroke-blue-900 flex gap-2">
              <Button
                onClick={() => navigate("/verify-pass")}
                variant="outline"
                className="h-10 text-amber-700 flex-1 stroke-blue-900 rounded-full border-emerald-200 bg-amber-700 px-4 text-xs  font-bold uppercase tracking-[0.14em] text-white sm:flex-none hover:bg-[#5C6F2B] hover:text-white"
              >
                Verify QR Code
              </Button>

            </div>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <section className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div className="animate-rise-in">

            <div className="glass-panel inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-950 sm:text-xs">
              <Zap className="h-4 w-4 shrink-0 text-amber-600" />
              Fast registration • QR cards • downloadable passes
            </div>

            <h1 className="font-display mt-5 max-w-4xl text-4xl font-black uppercase leading-[0.92] text-balance text-slate-950 sm:text-5xl lg:text-7xl">
              Register once.
              <span className="block text-emerald-900">Submit proof.</span>
              <span className="block text-amber-700">Carry your verified pass.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Students can register in seconds, return to their dashboard later, and download a polished invitation card in image
              or PDF format after approval.
            </p>
            <div className="animate-bounce glass-panel inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-950 sm:text-xs">
              {teamCode}
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                onClick={() => navigate("/register")}
                className="h-13 rounded-2xl bg-[#173f31] px-7 text-sm font-semibold text-white shadow-lg shadow-emerald-950/15 hover:bg-[#5C6F2B] sm:h-14 sm:text-base"
              >
                Start registration
                <ArrowRight className="h-5 w-5" />
              </Button>
              <Button
                onClick={() => navigate(participantSession ? "/dashboard" : "/participant-login")}
                variant="outline"
                className="h-13 rounded-2xl border-2 border-slate-300 bg-[#593f31] px-7 text-sm font-semibold sm:h-14 text-white sm:text-base hover:bg-[#5C6F2B] sm:h-14 sm:text-base"
              >
                {participantSession ? "Continue your dashboard" : "Open existing dashboard"}
              </Button>

            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="glass-panel rounded-3xl p-5">
                <Users className="h-7 w-7 text-sky-600" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em]">Student profile</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Collect participant details in a clean flow that stays easy to read on mobile.</p>
              </div>
              <div className="glass-panel rounded-3xl p-5">
                <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em]">Payment review</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Admins verify submitted proof before access is unlocked and the pass becomes active.</p>
              </div>
              <div className="glass-panel rounded-3xl p-5">
                <ShieldCheck className="h-7 w-7 text-amber-600" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em]">QR invitation</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">Approved participants download branded passes in PNG or PDF for quick entry checks.</p>
              </div>
            </div>
          </div>

          <div className="animate-out space-y-6 [animation-delay:140ms]">
            <Card className="hero-glow glow-border overflow-hidden rounded-[2rem] border-0 bg-[linear-gradient(140deg,#0d1d16_0%,#174735_52%,#b9811a_100%)] text-white">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="flex items-center gap-2 text-lg font-black uppercase tracking-[0.12em] sm:text-xl">
                    <Sparkles className="h-5 w-5 text-amber-200" />
                    Live event
                  </CardTitle>
                  <div className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-50">
                    Ready for mobile
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-100/80 sm:text-xs">Title</p>
                  <h2 className=" animate-pulse font-display mt-2 text-3xl font-black uppercase leading-tight tracking-[0.05em] sm:text-4xl">
                    {settings?.eventTitle || "Awaiting admin setup"}
                  </h2>
                  {settings?.eventSubtitle ? <p className="mt-3 max-w-xl text-sm text-emerald-50/85">{settings.eventSubtitle}</p> : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-amber-100">
                      <CalendarDays className="h-4 w-4" />
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] sm:text-xs">Schedule</span>
                    </div>
                    <p className="mt-3 text-sm font-semibold sm:text-base">{formatDateTime(settings?.eventDate)}</p>
                    <p className="mt-1 text-xs text-white/70">{formatDateTime(settings?.eventTime)}</p>
                  </div>

                  <div className="rounded-3xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                    <div className="flex items-center gap-2 text-amber-100">
                      <MapPin className="h-4 w-4" />
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] sm:text-xs">Venue</span>
                    </div>
                    <p className="mt-3 text-sm font-semibold sm:text-base">{settings?.venue || "To be announced"}</p>
                  </div>
                </div>

                <div className="rounded-3xl bg-black/15 p-4 text-sm leading-6 text-emerald-50/90 backdrop-blur-sm">
                  {settings?.instructions || "Register now, submit your proof, and return after approval to download your final QR invitation card."}
                </div>
              </CardContent>
            </Card>

            {/* ──── Interactive Route Map ──── */}
            <Card className="glass-panel p-4 overflow-hidden rounded-[2rem] border-0 mb-6 w-full">
              <CardHeader className="p-5 bg-slate-900 text-white rounded-t-[2rem]">
                <CardTitle className="flex items-center gap-2 text-lg font-black uppercase tracking-[0.12em]">
                  <MapIcon className="h-5 w-5 text-emerald-400 animate-pulse" />
                  Event Location Route &amp; Directions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 relative h-[360px]">
                {(() => {
                  const mapLoc = settings?.mapLocation;
                  const destLat = mapLoc?.lat ?? 32.4975;
                  const destLng = mapLoc?.lng ?? 74.5361;
                  const startLat = mapLoc?.startLat ?? 32.4850;
                  const startLng = mapLoc?.startLng ?? 74.5300;
                  const zoom = mapLoc?.zoom ?? 14;
                  const venueName = mapLoc?.venueName ?? "Murray College Sialkot";
                  const startName = mapLoc?.startName ?? "Starting Point";
                  return (
                    <MapContainer
                      center={[destLat, destLng]}
                      zoom={zoom}
                      scrollWheelZoom={true}
                      className="w-full h-full z-0 font-mono"
                    >
                      <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a>'
                      />
                      <Marker position={[destLat, destLng]}>
                        <Popup className="font-bold text-emerald-900 font-sans">
                          <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> {venueName}</span>
                        </Popup>
                      </Marker>
                      <Marker position={[startLat, startLng]}>
                        <Popup className="font-sans text-blue-800">
                          📍 {startName}
                        </Popup>
                      </Marker>
                      <Polyline
                        positions={[[startLat, startLng], [destLat, destLng]]}
                        color="#10b981"
                        dashArray="6, 10"
                        weight={5}
                      />
                    </MapContainer>
                  );
                })()}
                <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-emerald-900 z-[400] shadow-md border border-emerald-100 flex items-center gap-1.5">
                  <RouteIcon className="h-3 w-3" />
                  {settings?.mapLocation?.venueName ?? "Sialkot Route Path"}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-panel rounded-[2rem] border-0">
              <CardHeader className="pb-1">
                <CardTitle className="text-lg font-black uppercase tracking-[0.12em] text-slate-900">How it works</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-800 sm:text-xs">1. Register</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Enter your details once and create your participant record without any confusing steps.</p>
                </div>
                <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-800 sm:text-xs">2. Submit payment</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Upload your payment proof when ready and let the admin team review it securely.</p>
                </div>
                <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-800 sm:text-xs">3. Download pass</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Once approved, your invitation card becomes available in image and PDF format.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      {/* Animated VIP Pass Showcase */}
      <section className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-16 lg:px-8">
        <div className="text-center mb-10 w-full animate-rise-in">
          <Badge className="bg-emerald-100/50 text-emerald-800 mb-4 px-4 py-1.5 border border-emerald-200">
            Premium Design Collections
          </Badge>
          <h2 className="text-3xl font-black uppercase text-slate-900 sm:text-4xl lg:text-5xl">
            Design Your <span className="text-emerald-700 block mt-2 sm:inline sm:mt-0">Perfect Pass</span>
          </h2>
          <p className="mt-4 text-slate-600 sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Stand out. Once approved, you can securely customize your QR pass before saving. Dozens of stunning colors and layout variations available.
          </p>
        </div>

        <div className="flex justify-center w-full max-w-[1200px] mx-auto overflow-hidden rounded-3xl backdrop-blur-sm bg-white/30 border border-white/40 p-4 sm:p-8 shadow-[0_20px_50px_rgba(8,112,184,0.07)]">
          <div className="w-full relative group transform transition-transform duration-700">
            <div className="pointer-events-none scale-[0.55] sm:scale-75 lg:scale-100 origin-top flex justify-center pb-[250px] sm:pb-[150px] lg:pb-0 transition-all duration-500 ease-in-out">
              <InvitationCard
                participantName="Alex Morgan"
                participantEmail="alex@example.com"
                rollNumber="REG-2026-X9Y"
                semester="8"
                shift="morning"
                qrCodeValue="demo-qr-token"
                eventCode={settings?.eventCode || "DEV-MODE"}
                eventTitle={settings?.eventTitle || "Bicho Gang 7.0"}
                eventSubtitle={settings?.eventSubtitle || "Official Pass"}
                eventDate={settings?.eventDate || new Date().toISOString()}
                eventTime={settings?.eventTime || "18:00"}
                venue={settings?.venue || "Murray College Auditorium"}
                expiresAt={settings?.expiresAt || new Date(Date.now() + 86400000).toISOString()}
                instructions="Valid for one immediate entry only."
                contactInfo="bicho@example.com"
                hideDesignSelector={true}
                forcePreferences={{
                  layout: layouts[activeLayoutIndex],
                  colorScheme: colors[activeColorIndex],
                  borderStyle: "none",
                  exportFormat: "pdf"
                }}
              />
            </div>

            {/* Dynamic Layout & Color Information Overlay */}
            <div className="absolute -bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md shadow-xl text-white px-6 py-3 rounded-full font-bold uppercase tracking-[0.2em] text-[10px] sm:text-xs flex flex-col sm:flex-row items-center gap-2 sm:gap-4 transition-all duration-300 transform group-hover:-translate-y-2">
              <span className="text-emerald-300 flex items-center gap-2">
                <Palette className="w-3 h-3" /> {COLOR_SCHEMES[colors[activeColorIndex]]?.label || "Color"}
              </span>
              <span className="hidden sm:inline opacity-30">•</span>
              <span className="text-amber-300 flex items-center gap-2">
                <Ticket className="w-3 h-3" /> {LAYOUT_OPTIONS[layouts[activeLayoutIndex]]?.label || "Layout"}
              </span>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/40 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className=" animate-bounce flex h-10 w-10 items-center justify-center rounded-2xl bg-[#173f31] text-white shadow-md shadow-emerald-950/15">
                <BuildingIcon className="w-10 h-10 md:w-24 md:h-24 lg:w-32 lg:h-32" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-800">Bicho Gang 7.0</p>
                <p className="font-display text-sm font-black uppercase tracking-[0.08em] text-slate-900">Murray Colleg<a href={`${control}`}>e</a> Pass Desk</p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-600">© 2026 Bicho Gang. All rights reserved.</p>
              <p className="text-xs text-slate-600"> Developed <a href={`${control}`} className="text-emerald-600 hover:text-emerald-800">
                By
              </a> : Department of Informaiton Technology (8th Evening) </p>
              <p className="mt-1 text-xs text-slate-500">{teamCode}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

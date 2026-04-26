import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getParticipantSession } from "@/lib/participant-session";
import { trpc } from "@/lib/trpc";
import { gatherDeviceData, getVisitorSessionId } from "@/lib/device-utils";
import BuildingIcon from "@/components/ui/BuildingIcon";
import { InvitationCard } from "@/components/InvitationCard";
import { COLOR_SCHEMES, LAYOUT_OPTIONS, CardLayout } from "@/types/cardDesigns";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Palette,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Zap,
  Map as MapIcon,
  Route as RouteIcon,
  Megaphone,
  AlertTriangle,
  BellRing,
  Info,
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
  const trackVisitorMutation = trpc.participant.trackVisitor.useMutation();

  const noticesQuery = trpc.participant.getActiveNotices.useQuery(undefined, {
    refetchInterval: 15000,
  });

  useEffect(() => {
    const track = async () => {
      try {
        const sessionId = getVisitorSessionId();
        const data = await gatherDeviceData();
        trackVisitorMutation.mutate({
          sessionId,
          pageType: "landing",
          ...data,
        });
      } catch (e) {
        console.error("Visitor tracking failed", e);
      }
    };
    // Track after a short delay to prioritize initial render
    setTimeout(track, 1500);
  }, []);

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

  // ─── Route data from OSRM + Nominatim ───
  const [routeData, setRouteData] = useState<{
    distanceKm: string;
    durationMin: string;
    routePoints: [number, number][];
    startAddress: string;
    destAddress: string;
  } | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    const mapLoc = settings?.mapLocation;
    if (!mapLoc) return;

    const { lat, lng, startLat, startLng } = mapLoc;
    if (!lat || !lng || !startLat || !startLng) return;

    setRouteLoading(true);

    Promise.all([
      // OSRM road route
      fetch(
        `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${lng},${lat}?overview=full&geometries=geojson`
      ).then((r) => r.json()),
      // Nominatim reverse geocode - destination
      fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { "Accept-Language": "en" } }
      ).then((r) => r.json()),
      // Nominatim reverse geocode - start
      fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${startLat}&lon=${startLng}&format=json`,
        { headers: { "Accept-Language": "en" } }
      ).then((r) => r.json()),
    ])
      .then(([osrm, destGeo, startGeo]) => {
        const route = osrm?.routes?.[0];
        if (!route) return;

        const distanceKm = (route.distance / 1000).toFixed(1);
        const durationMin = Math.round(route.duration / 60).toString();
        const coords: [number, number][] = route.geometry.coordinates.map(
          ([lng, lat]: [number, number]) => [lat, lng] as [number, number]
        );

        const fmtAddress = (geo: any) => {
          const a = geo?.address;
          if (!a) return "Unknown location";
          return [
            a.road || a.pedestrian || a.footway,
            a.neighbourhood || a.suburb,
            a.city || a.town || a.village,
          ]
            .filter(Boolean)
            .join(", ");
        };

        setRouteData({
          distanceKm,
          durationMin,
          routePoints: coords,
          destAddress: fmtAddress(destGeo),
          startAddress: fmtAddress(startGeo),
        });
      })
      .catch(() => { })
      .finally(() => setRouteLoading(false));
  }, [settings?.mapLocation?.lat, settings?.mapLocation?.lng, settings?.mapLocation?.startLat, settings?.mapLocation?.startLng]);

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

          <div className="flex flex-col gap-6">
            {/* NOTICE BOARD SECTION */}
            {noticesQuery.data && noticesQuery.data.length > 0 && (
              <div className="animate-rise-in [animation-delay:100ms] space-y-4">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-emerald-600 animate-bounce" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-800">Operational Notices</span>
                  </div>
                  <Badge variant="outline" className="text-[9px] border-emerald-200 text-emerald-800 bg-emerald-50/50">Live Matrix</Badge>
                </div>

                <div className="grid gap-3">
                  {noticesQuery.data.map((notice) => (
                    <Card key={notice._id?.toString()} className={`overflow-hidden border-0 shadow-lg shadow-slate-200/50 transition-all hover:scale-[1.01] ${notice.type === 'alert' ? 'bg-red-50' :
                      notice.type === 'warning' ? 'bg-amber-50' :
                        notice.type === 'event' ? 'bg-indigo-50' : 'bg-white/80 backdrop-blur'
                      }`}>
                      <div className={`h-1 w-full ${notice.type === 'alert' ? 'bg-red-500' :
                        notice.type === 'warning' ? 'bg-amber-500' :
                          notice.type === 'event' ? 'bg-indigo-500' : 'bg-emerald-500'
                        }`} />
                      <CardContent className="p-3 flex gap-3">
                        <div className={`shrink-0 h-8 w-8 rounded-xl flex items-center justify-center ${notice.type === 'alert' ? 'bg-red-100 text-red-600' :
                          notice.type === 'warning' ? 'bg-amber-100 text-amber-600' :
                            notice.type === 'event' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'
                          }`}>
                          {notice.type === 'alert' ? <AlertTriangle className="h-4 w-4" /> :
                            notice.type === 'warning' ? <BellRing className="h-4 w-4" /> :
                              <Info className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-[11px] font-black uppercase tracking-wider text-slate-900 truncate">{notice.title}</h4>
                          <p className="text-[10px] text-slate-600 mt-0.5 leading-relaxed line-clamp-2 font-medium">{notice.content}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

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

              {/* ──── Animated Glowing Event Map ──── */}
              <div className="relative mb-6 w-full">
                {/* Outer glow halo */}
                <div className="absolute -inset-1 rounded-[2.25rem] bg-gradient-to-r from-emerald-500/30 via-teal-400/20 to-emerald-600/30 blur-xl opacity-70 animate-pulse pointer-events-none z-0" />
                <div className="absolute -inset-2 rounded-[2.5rem] bg-gradient-to-br from-emerald-400/10 to-teal-500/10 blur-2xl opacity-50 pointer-events-none z-0" />

                <Card className="relative z-10 overflow-hidden rounded-[2rem] border-0 shadow-2xl shadow-emerald-900/30 bg-slate-900">
                  <CardHeader className="pb-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-emerald-900/40">
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-3 text-lg font-black uppercase tracking-[0.12em] text-emerald-300">
                        <div className="relative">
                          <MapIcon className="h-6 w-6 text-emerald-400" />
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                        </div>
                        Event Location &amp; Route
                      </CardTitle>
                      <div className="flex items-center gap-2 text-xs text-emerald-400 font-mono bg-emerald-900/40 border border-emerald-700/40 px-3 py-1 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                        Live Event Map
                      </div>
                    </div>

                    {/* Route stats row */}
                    {routeData && (
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="col-span-2 rounded-xl bg-blue-900/30 border border-blue-700/30 px-3 py-2 flex items-start gap-2">
                          <Navigation className="h-4 w-4 text-blue-400 flex-shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">From</p>
                            <p className="text-xs text-slate-200 font-semibold leading-tight truncate" title={routeData.startAddress}>{routeData.startAddress || settings?.mapLocation?.startName}</p>
                          </div>
                        </div>
                        <div className="col-span-2 rounded-xl bg-red-900/30 border border-red-700/30 px-3 py-2 flex items-start gap-2">
                          <MapPin className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider">To</p>
                            <p className="text-xs text-slate-200 font-semibold leading-tight truncate" title={routeData.destAddress}>{routeData.destAddress || settings?.mapLocation?.venueName}</p>
                          </div>
                        </div>
                        <div className="rounded-xl bg-emerald-900/30 border border-emerald-700/30 px-3 py-2 flex items-center gap-2">
                          <RouteIcon className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                          <div>
                            <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Distance</p>
                            <p className="text-sm text-white font-black">{routeData.distanceKm} km</p>
                          </div>
                        </div>
                        <div className="rounded-xl bg-amber-900/30 border border-amber-700/30 px-3 py-2 flex items-center gap-2">
                          <Clock className="h-4 w-4 text-amber-400 flex-shrink-0" />
                          <div>
                            <p className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Est. Drive</p>
                            <p className="text-sm text-white font-black">{routeData.durationMin} min</p>
                          </div>
                        </div>
                      </div>
                    )}
                    {routeLoading && (
                      <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 animate-pulse">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                        Calculating road route and addresses...
                      </div>
                    )}
                  </CardHeader>

                  <CardContent className="p-0 relative">
                    <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-slate-900/50 to-transparent z-[300] pointer-events-none" />
                    <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-slate-900/50 to-transparent z-[300] pointer-events-none" />

                    <div className="h-[380px] relative" style={{ filter: "drop-shadow(0 0 16px rgba(16,185,129,0.2))" }}>
                      {(() => {
                        const mapLoc = settings?.mapLocation;
                        const destLat = mapLoc?.lat ?? 32.4975;
                        const destLng = mapLoc?.lng ?? 74.5361;
                        const startLat = mapLoc?.startLat ?? 32.4850;
                        const startLng = mapLoc?.startLng ?? 74.5300;
                        const zoom = mapLoc?.zoom ?? 14;
                        const venueName = mapLoc?.venueName ?? "Murray College Sialkot";
                        const startName = mapLoc?.startName ?? "Starting Point";
                        // Use real road route if available, else straight line
                        const routeLine: [number, number][] = routeData?.routePoints?.length
                          ? routeData.routePoints
                          : [[startLat, startLng], [destLat, destLng]];
                        return (
                          <MapContainer
                            center={[destLat, destLng]}
                            zoom={zoom}
                            scrollWheelZoom={true}
                            className="w-full h-full z-0"
                          >
                            <TileLayer
                              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                              attribution='&copy; <a href="https://carto.com/">Carto</a>'
                            />
                            {/* Destination marker */}
                            <Marker position={[destLat, destLng]}>
                              <Popup className="font-bold text-emerald-900 font-sans">
                                <div className="space-y-1 text-sm">
                                  <p className="font-black text-emerald-800">{venueName}</p>
                                  {routeData?.destAddress && <p className="text-xs text-slate-500">{routeData.destAddress}</p>}
                                </div>
                              </Popup>
                            </Marker>
                            {/* Starting point marker */}
                            <Marker position={[startLat, startLng]}>
                              <Popup className="font-sans">
                                <div className="space-y-1 text-sm">
                                  <p className="font-black text-blue-800">📍 {startName}</p>
                                  {routeData?.startAddress && <p className="text-xs text-slate-500">{routeData.startAddress}</p>}
                                  {routeData && (
                                    <p className="text-xs font-semibold text-emerald-700">{routeData.distanceKm} km · ~{routeData.durationMin} min drive</p>
                                  )}
                                </div>
                              </Popup>
                            </Marker>
                            {/* Actual road polyline */}
                            <Polyline
                              positions={routeLine}
                              color="#10b981"
                              weight={5}
                              dashArray={routeData ? undefined : "8, 12"}
                              opacity={0.9}
                            />
                          </MapContainer>
                        );
                      })()}
                    </div>

                    {/* Floating info badge */}
                    <div className="absolute top-4 right-4 bg-slate-900/95 backdrop-blur-md border border-emerald-500/40 px-3 py-2 rounded-xl text-xs font-bold text-emerald-300 z-[400] shadow-lg space-y-0.5">
                      {routeData ? (
                        <>
                          <p className="flex items-center gap-1.5"><RouteIcon className="h-3 w-3" /> {routeData.distanceKm} km</p>
                          <p className="flex items-center gap-1.5"><Clock className="h-3 w-3 text-amber-400" /><span className="text-amber-300">{routeData.durationMin} min</span></p>
                        </>
                      ) : (
                        <p className="flex items-center gap-1.5 animate-pulse"><RouteIcon className="h-3 w-3" /> Loading route...</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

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
          <div className="w-full overflow-x-auto overflow-y-hidden relative group transform transition-transform duration-700 scrollbar-thin scrollbar-thumb-emerald-500/20">
            <div className="pointer-events-none scale-[0.45] sm:scale-75 lg:scale-100 origin-top flex justify-center pb-[320px] sm:pb-[150px] lg:pb-0 transition-all duration-500 ease-in-out min-w-[320px]">
              <InvitationCard
                participantName="Husnain Haider"
                participantEmail="husnainhaider@example.com"
                rollNumber="22024156-037"
                semester="8"
                shift="Evening"
                qrCodeValue="GMC_IT_2026"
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
            <div className="absolute bottom-4 sm:bottom-4 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md shadow-xl text-white px-6 py-3 rounded-full font-bold uppercase tracking-[0.2em] text-[10px] sm:text-xs flex flex-col sm:flex-row items-center gap-2 sm:gap-4 transition-all duration-300 transform group-hover:-translate-y-2 z-50">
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

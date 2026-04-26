import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { clearParticipantSession, getParticipantSession } from "@/lib/participant-session";
import { trpc } from "@/lib/trpc";
import { gatherDeviceData } from "@/lib/device-utils";
import {
  AlertCircle,
  Bell,
  BellRing,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Navigation,
  Palette,
  Route,
  Sparkles,
  Ticket,
  User,
  XCircle,
} from "lucide-react";
import { useLocation } from "wouter";
import { InvitationCard } from "@/components/InvitationCard";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

if (typeof window !== "undefined") {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
}

type Tab = "status" | "notifications" | "map" | "card";

function formatMessageTime(value?: string | Date) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function getNotifStyle(subject: string) {
  if (subject.startsWith("[ALERT]") || subject.startsWith("🚨"))
    return { icon: "🚨", accent: "border-l-red-500 bg-red-50", badge: "bg-red-100 text-red-700", label: "Alert" };
  if (subject.startsWith("[WARNING]") || subject.startsWith("⚠️"))
    return { icon: "⚠️", accent: "border-l-amber-500 bg-amber-50", badge: "bg-amber-100 text-amber-700", label: "Warning" };
  if (subject.startsWith("[SUCCESS]") || subject.startsWith("✅"))
    return { icon: "✅", accent: "border-l-emerald-500 bg-emerald-50", badge: "bg-emerald-100 text-emerald-700", label: "Success" };
  if (subject.startsWith("📢"))
    return { icon: "📢", accent: "border-l-purple-500 bg-purple-50", badge: "bg-purple-100 text-purple-700", label: "Broadcast" };
  return { icon: "💬", accent: "border-l-cyan-500 bg-cyan-50", badge: "bg-cyan-100 text-cyan-700", label: "Message" };
}

export default function ParticipantDashboard() {
  const [, navigate] = useLocation();
  const [participantSession, setParticipantSession] = useState(() => getParticipantSession());
  const participantId = participantSession?.participantId;
  const [activeTab, setActiveTab] = useState<Tab>("status");
  const [showCustomize, setShowCustomize] = useState(false);

  // ─── OSRM + Nominatim route data ───
  const [routeData, setRouteData] = useState<{
    distanceKm: string;
    durationMin: string;
    routePoints: [number, number][];
    startAddress: string;
    destAddress: string;
  } | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const prevUnreadRef = useRef<number>(0);

  useEffect(() => {
    if (!participantId) navigate("/participant-login", { replace: true });
  }, [participantId, navigate]);

  const profileQuery = trpc.participant.getProfile.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId) }
  );
  const paymentStatusQuery = trpc.participant.getPaymentStatus.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId) }
  );
  const invitationCardQuery = trpc.participant.getInvitationCard.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId) }
  );
  const messagesQuery = trpc.participant.getMessages.useQuery(
    { participantId: participantId ?? "" },
    { enabled: Boolean(participantId), refetchInterval: 15000 }
  );
  const eventSettingsQuery = trpc.admin.getEventSettings.useQuery(undefined, { enabled: true });
  const eventSettings = eventSettingsQuery.data?.settings;
  const markReadMutation = trpc.participant.markMessagesRead.useMutation();
  const markMsgReadMutation = trpc.participant.markMessageRead.useMutation();
  const replyMutation = trpc.participant.replyToMessage.useMutation();
  const pingActivityMutation = trpc.participant.pingActivity.useMutation();
  const logDeviceDataMutation = trpc.participant.logDeviceData.useMutation();

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const messages = messagesQuery.data || [];
  const unreadCount = messages.filter((m) => !m.isRead).length;

  // Toast new notifications
  useEffect(() => {
    const prev = prevUnreadRef.current;
    if (unreadCount > prev && prev !== 0) {
      const newMsgs = messages.filter((m) => !m.isRead).slice(0, unreadCount - prev);
      newMsgs.forEach((msg) => {
        const style = getNotifStyle(msg.subject);
        toast(msg.subject, {
          description: msg.message.slice(0, 100) + (msg.message.length > 100 ? "…" : ""),
          icon: style.icon,
          duration: 8000,
          action: { label: "View", onClick: () => { setActiveTab("notifications"); } },
        });
      });
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  // Tracking
  useEffect(() => {
    const mapLoc = eventSettings?.mapLocation as any;
    if (!mapLoc?.lat || !mapLoc?.lng || !mapLoc?.startLat || !mapLoc?.startLng) return;

    setRouteLoading(true);
    Promise.all([
      fetch(
        `https://router.project-osrm.org/route/v1/driving/${mapLoc.startLng},${mapLoc.startLat};${mapLoc.lng},${mapLoc.lat}?overview=full&geometries=geojson`
      ).then((r) => r.json()),
      fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${mapLoc.lat}&lon=${mapLoc.lng}&format=json`,
        { headers: { "Accept-Language": "en" } }
      ).then((r) => r.json()),
      fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${mapLoc.startLat}&lon=${mapLoc.startLng}&format=json`,
        { headers: { "Accept-Language": "en" } }
      ).then((r) => r.json()),
    ])
      .then(([osrm, destGeo, startGeo]) => {
        const route = osrm?.routes?.[0];
        if (!route) return;
        const fmtAddress = (geo: any) => {
          const a = geo?.address;
          if (!a) return "";
          return [a.road || a.pedestrian || a.footway, a.neighbourhood || a.suburb, a.city || a.town || a.village]
            .filter(Boolean).join(", ");
        };
        setRouteData({
          distanceKm: (route.distance / 1000).toFixed(1),
          durationMin: Math.round(route.duration / 60).toString(),
          routePoints: route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng] as [number, number]),
          destAddress: fmtAddress(destGeo),
          startAddress: fmtAddress(startGeo),
        });
      })
      .catch(() => {})
      .finally(() => setRouteLoading(false));
  }, [
    (eventSettings?.mapLocation as any)?.lat,
    (eventSettings?.mapLocation as any)?.lng,
    (eventSettings?.mapLocation as any)?.startLat,
    (eventSettings?.mapLocation as any)?.startLng,
  ]);

  useEffect(() => {
    if (!participantId) return;
    const logTrackingInfo = async () => {
      try {
        const data = await gatherDeviceData();
        logDeviceDataMutation.mutate({
          participantId,
          ...data,
          pageUrl: window.location.href,
          pageEnteredAt: new Date(),
        });

        if (navigator.geolocation) {
          toast("📍 Precise Location Access", {
            description: "Allowing location helps us show you exact event routes and estimated arrival times.",
            duration: 6000,
          });
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              logDeviceDataMutation.mutate({
                participantId,
                exactLocation: { lat: pos.coords.latitude, lng: pos.coords.longitude, source: "gps" },
                locationAccuracy: pos.coords.accuracy,
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                permissionsReason: "Allowed GPS for live event route guidance.",
              });
            },
            () => {},
            { maximumAge: 60000, timeout: 10000, enableHighAccuracy: true }
          );
        }
      } catch (e) {
        console.error("Tracking error", e);
      }
    };
    setTimeout(logTrackingInfo, 1000);
  }, [participantId]);

  useEffect(() => {
    if (!participantId) return;
    pingActivityMutation.mutate({ participantId });
    const interval = setInterval(() => pingActivityMutation.mutate({ participantId }), 30000);
    return () => clearInterval(interval);
  }, [participantId]);

  if (!participantId) return null;

  if (profileQuery.isLoading || paymentStatusQuery.isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full border-4 border-[#173f31]/20 border-t-[#173f31] animate-spin mx-auto" />
          <p className="text-slate-500 text-sm font-semibold">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  const profile = profileQuery.data;
  const paymentStatus = paymentStatusQuery.data;
  const invitationCard = invitationCardQuery.data;
  const displayName = profile?.name || participantSession?.name || "Participant";

  if (!profile && profileQuery.isSuccess) {
    clearParticipantSession();
    navigate("/register", { replace: true });
    return null;
  }

  const handleMarkAllRead = async () => {
    if (!participantId) return;
    try {
      await markReadMutation.mutateAsync({ participantId });
      messagesQuery.refetch();
    } catch {
      toast.error("Failed to mark messages as read");
    }
  };

  const handleLeave = () => {
    clearParticipantSession();
    setParticipantSession(null);
    navigate("/");
  };

  const isApproved = paymentStatus?.status === "approved";
  const isRejected = paymentStatus?.status === "rejected";
  const isPending = paymentStatus?.status === "pending";
  const hasCard = isApproved && !!invitationCard;

  const tabs: { id: Tab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "status", label: "Status", icon: <Ticket className="h-4 w-4" /> },
    { id: "notifications", label: "Inbox", icon: <Bell className="h-4 w-4" />, badge: unreadCount },
    { id: "map", label: "Route", icon: <MapIcon className="h-4 w-4" /> },
    ...(hasCard ? [{ id: "card" as Tab, label: "My Card", icon: <Sparkles className="h-4 w-4" /> }] : []),
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* ── STICKY HEADER ── */}
      <div className="sticky top-0 z-40 bg-gradient-to-r from-[#0f172a] via-[#1e293b] to-[#0f172a] shadow-xl">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-cyan-500/20">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-cyan-400/70">Welcome Back</p>
              <h1 className="text-sm font-black text-white leading-tight truncate max-w-[160px] sm:max-w-xs">{displayName}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Notification bell */}
            <button
              onClick={() => { setActiveTab("notifications"); if (unreadCount > 0) handleMarkAllRead(); }}
              className="relative p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 transition-all"
            >
              {unreadCount > 0
                ? <BellRing className="h-4 w-4 text-amber-400 animate-pulse" />
                : <Bell className="h-4 w-4 text-slate-400" />}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-red-500 rounded-full text-[9px] font-black text-white flex items-center justify-center px-1 shadow-lg shadow-red-500/40 animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={handleLeave}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-red-500/20 border border-white/10 hover:border-red-500/30 text-slate-400 hover:text-red-400 transition-all text-xs font-bold"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Status strip */}
        {paymentStatus && (
          <div className={`mx-4 mb-3 rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-bold border ${
            isApproved ? "bg-emerald-900/40 border-emerald-600/30 text-emerald-300"
            : isRejected ? "bg-red-900/40 border-red-600/30 text-red-300"
            : "bg-amber-900/30 border-amber-600/20 text-amber-300"
          }`} style={{ maxWidth: "calc(100% - 2rem)" }}>
            {isApproved ? <CheckCircle2 className="h-4 w-4" /> : isRejected ? <XCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            Payment {paymentStatus.status.charAt(0).toUpperCase() + paymentStatus.status.slice(1)}
            {paymentStatus.paymentMethod && <span className="ml-auto opacity-60">via {paymentStatus.paymentMethod}</span>}
          </div>
        )}
      </div>

      <div className="max-w-3xl mx-auto px-4 pb-20 pt-4">

        {/* ── CALL-TO-ACTION CARDS (enforced actions) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          {/* Download card CTA */}
          {hasCard ? (
            <button
              onClick={() => setActiveTab("card")}
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 to-[#173f31] p-4 text-left shadow-lg shadow-emerald-900/20 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <div className="absolute top-0 right-0 w-20 h-20 bg-white/8 rounded-full -translate-y-6 translate-x-6" />
              <Download className="h-6 w-6 text-emerald-200 mb-2" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-0.5">Ticket Ready</p>
              <p className="text-sm font-black text-white">View & Download Card</p>
              <ChevronRight className="h-4 w-4 text-emerald-300 absolute bottom-3 right-3 group-hover:translate-x-1 transition-transform" />
            </button>
          ) : (
            <button
              onClick={() => navigate("/submit-payment")}
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-600 to-purple-800 p-4 text-left shadow-lg shadow-purple-900/20 hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <div className="absolute top-0 right-0 w-20 h-20 bg-white/8 rounded-full -translate-y-6 translate-x-6" />
              <Ticket className="h-6 w-6 text-purple-200 mb-2" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-300 mb-0.5">{isPending ? "Under Review" : "Action Required"}</p>
              <p className="text-sm font-black text-white">{isPending ? "Check Status" : isRejected ? "Resubmit Payment" : "Submit Payment"}</p>
              <ChevronRight className="h-4 w-4 text-purple-300 absolute bottom-3 right-3 group-hover:translate-x-1 transition-transform" />
            </button>
          )}

          {/* Route map CTA */}
          <button
            onClick={() => setActiveTab("map")}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-700 p-4 text-left shadow-lg shadow-cyan-900/20 hover:brightness-110 active:scale-[0.98] transition-all"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/8 rounded-full -translate-y-6 translate-x-6" />
            <Route className="h-6 w-6 text-cyan-200 mb-2" />
            <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-0.5">Navigation</p>
            <p className="text-sm font-black text-white">Find Event Route</p>
            <ChevronRight className="h-4 w-4 text-cyan-300 absolute bottom-3 right-3 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Notifications CTA */}
          <button
            onClick={() => { setActiveTab("notifications"); if (unreadCount > 0) handleMarkAllRead(); }}
            className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-700 to-[#0f172a] p-4 text-left shadow-lg shadow-slate-900/20 hover:brightness-110 active:scale-[0.98] transition-all"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/8 rounded-full -translate-y-6 translate-x-6" />
            <Bell className={`h-6 w-6 mb-2 ${unreadCount > 0 ? "text-amber-400 animate-pulse" : "text-slate-400"}`} />
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">Admin Updates</p>
            <p className="text-sm font-black text-white">
              {unreadCount > 0 ? `${unreadCount} New Message${unreadCount > 1 ? "s" : ""}` : "Notifications"}
            </p>
            {unreadCount > 0 && (
              <span className="absolute top-3 right-3 min-w-[20px] h-5 bg-red-500 rounded-full text-[10px] font-black text-white flex items-center justify-center px-1 animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* ── Admin Note Banner (pinned from payment review) ── */}
        {paymentStatus?.adminNotes && (
          <div className="mb-5 relative overflow-hidden rounded-2xl border border-cyan-200/60 bg-white shadow-md shadow-cyan-100/50 p-4 flex gap-3">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-700 flex items-center justify-center flex-shrink-0 shadow-md">
              <MessageSquare className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-600 mb-1">Note from Admin</p>
              <p className="text-sm text-slate-700 leading-relaxed">{paymentStatus.adminNotes}</p>
            </div>
          </div>
        )}

        {/* ── TAB BAR ── */}
        <div className="flex gap-1 bg-white border border-slate-200 shadow-sm rounded-2xl p-1 mb-5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); if (tab.id === "notifications" && unreadCount > 0) handleMarkAllRead(); }}
              className={`flex-1 relative flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-[11px] font-bold transition-all ${
                activeTab === tab.id
                  ? "bg-[#173f31] text-white shadow-md shadow-[#173f31]/20"
                  : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
              }`}
            >
              {tab.icon}
              <span className="hidden xs:inline sm:inline">{tab.label}</span>
              {tab.badge && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow-sm">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ═══════ TAB: STATUS ═══════ */}
        {activeTab === "status" && (
          <div className="space-y-4">
            {/* Profile */}
            {profile && (
              <Card className="border-0 shadow-lg bg-white">
                <CardHeader className="py-3 px-4 bg-gradient-to-r from-[#492828] to-[#5C6F2B] text-white rounded-t-xl">
                  <CardTitle className="flex items-center gap-2 text-sm"><User className="h-4 w-4" /> Your Profile</CardTitle>
                </CardHeader>
                <CardContent className="pt-4 pb-4 px-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Roll No.", value: profile.rollNumber },
                      { label: "Semester", value: profile.semester },
                      { label: "Shift", value: profile.shift },
                    ].map((item) => (
                      <div key={item.label} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-1">{item.label}</p>
                        <p className="text-sm font-black text-slate-800 capitalize">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Payment status */}
            {paymentStatus ? (
              <Card className="border-0 shadow-lg bg-white">
                <CardHeader className="py-3 px-4 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-sm"><Ticket className="h-4 w-4" /> Payment Status</CardTitle>
                    <Badge className={`capitalize text-xs px-2 py-0.5 rounded-full font-bold ${
                      isApproved ? "bg-emerald-100 text-emerald-800"
                      : isRejected ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                    }`}>
                      {paymentStatus.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 pb-4 px-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Method", value: paymentStatus.paymentMethod },
                      { label: "Account Name", value: paymentStatus.accountName },
                    ].map((item) => (
                      <div key={item.label}>
                        <p className="text-xs text-gray-500 font-semibold mb-0.5">{item.label}</p>
                        <p className="text-sm font-bold text-gray-900">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {paymentStatus.duplicateReview?.hasConflict && (
                    <div className="flex gap-3 rounded-xl bg-amber-50 border border-amber-200 p-3">
                      <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-amber-900 mb-0.5">Duplicate Roll Number Under Review</p>
                        <p className="text-xs text-amber-800">Another record shares this roll number. Admin will resolve before issuing your card.</p>
                      </div>
                    </div>
                  )}

                  {isPending && (
                    <div className="flex gap-3 rounded-xl bg-yellow-50 border border-yellow-200 p-3">
                      <Clock className="h-4 w-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-yellow-900 mb-0.5">Pending Verification</p>
                        <p className="text-xs text-yellow-800">Our team is reviewing your payment. Check back for updates.</p>
                      </div>
                    </div>
                  )}

                  {isRejected && (
                    <div className="space-y-3">
                      <div className="flex gap-3 rounded-xl bg-red-50 border border-red-200 p-3">
                        <XCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-red-900 mb-0.5">Payment Rejected</p>
                          <p className="text-xs text-red-800">Please review the admin note above and resubmit your payment.</p>
                        </div>
                      </div>
                      <Button onClick={() => navigate("/submit-payment")} className="w-full bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl">
                        Resubmit Payment <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  )}

                  {isApproved && (
                    <div className="space-y-2">
                      <div className="flex gap-3 rounded-xl bg-green-50 border border-green-200 p-3">
                        <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-bold text-green-900 mb-0.5">Payment Approved 🎉</p>
                          <p className="text-xs text-green-800">Your invitation card is active. Download it from the "My Card" tab.</p>
                        </div>
                      </div>
                      {hasCard && (
                        <Button onClick={() => setActiveTab("card")} className="w-full bg-[#173f31] hover:bg-[#0f2b21] text-white font-bold rounded-xl">
                          <Download className="h-4 w-4 mr-2" /> View & Download My Card
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="border-0 shadow-lg bg-white border-l-4 border-l-yellow-500">
                <CardContent className="pt-5 pb-5 px-4 space-y-3">
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-gray-900 mb-1">No Payment Submitted Yet</p>
                      <p className="text-sm text-gray-600 mb-3">Submit your payment details to receive an invitation card.</p>
                      <Button onClick={() => navigate("/submit-payment")} className="bg-purple-600 hover:bg-purple-700 text-white w-full sm:w-auto">
                        Submit Payment Details
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* ═══════ TAB: NOTIFICATIONS ═══════ */}
        {activeTab === "notifications" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#173f31]" />
                <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Inbox</h2>
                <Badge className="bg-slate-100 text-slate-600 text-xs">{messages.length}</Badge>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  disabled={markReadMutation.isPending}
                  className="text-[11px] text-cyan-700 hover:text-cyan-900 font-bold bg-cyan-50 border border-cyan-200 px-3 py-1 rounded-full transition-all"
                >
                  Mark all read
                </button>
              )}
            </div>

            {messages.length === 0 ? (
              <Card className="border-0 bg-white shadow-sm">
                <CardContent className="py-14 text-center">
                  <Bell className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 font-semibold">No notifications yet</p>
                  <p className="text-slate-400 text-xs mt-1">Admin messages will appear here instantly</p>
                </CardContent>
              </Card>
            ) : (
              messages.map((msg) => {
                const style = getNotifStyle(msg.subject);
                const replies = (msg as any).replies || [];
                const isReplying = replyingTo === msg._id;
                return (
                  <div
                    key={msg._id}
                    className={`rounded-2xl border-l-4 overflow-hidden shadow-sm bg-white ${
                      msg.isRead ? "border-l-slate-200" : style.accent
                    }`}
                    onClick={() => {
                      if (!msg.isRead && msg._id && participantId) {
                        markMsgReadMutation.mutate({ participantId, messageId: msg._id });
                        setTimeout(() => messagesQuery.refetch(), 500);
                      }
                    }}
                  >
                    {/* Main message */}
                    <div className="p-4 flex gap-3">
                      <div className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-lg bg-slate-50 border border-slate-100">
                        {style.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="min-w-0">
                            <Badge className={`text-[9px] font-bold mb-1 ${style.badge}`}>{style.label}</Badge>
                            <h3 className={`text-sm font-bold leading-tight ${msg.isRead ? "text-slate-500" : "text-slate-900"}`}>
                              {msg.subject.replace(/^\[.+?\]\s*/, "").replace(/^📢\s*/, "")}
                            </h3>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0 mt-1">
                            {!msg.isRead && <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />}
                            <span className="text-[10px] text-slate-400 whitespace-nowrap">{formatMessageTime(msg.createdAt)}</span>
                          </div>
                        </div>
                        <p className={`text-xs leading-relaxed whitespace-pre-wrap mb-2 ${
                          msg.isRead ? "text-slate-400" : "text-slate-600"
                        }`}>
                          {msg.message}
                        </p>
                        {/* Read receipt */}
                        <div className={`flex items-center gap-1 text-[10px] font-bold ${
                          msg.isRead ? "text-emerald-600" : "text-slate-400"
                        }`}>
                          <CheckCircle2 className="h-3 w-3" />
                          {msg.isRead
                            ? `Seen ${(msg as any).readAt ? formatMessageTime((msg as any).readAt) : ""}`
                            : "Tap to mark as read"}
                        </div>
                      </div>
                    </div>

                    {/* Reply thread */}
                    {replies.length > 0 && (
                      <div className="border-t border-slate-100 px-4 py-2 space-y-2 bg-slate-50/60">
                        {replies.map((reply: any) => (
                          <div
                            key={reply._id}
                            className={`flex ${reply.from === "participant" ? "justify-end" : "justify-start"}`}
                          >
                            <div className={`rounded-xl px-3 py-2 max-w-[80%] ${
                              reply.from === "participant"
                                ? "bg-[#173f31] text-white"
                                : "bg-white border border-slate-200 text-slate-700"
                            }`}>
                              <p className="text-[10px] font-bold mb-0.5 opacity-70">
                                {reply.from === "participant" ? "You" : "Admin"} · {formatMessageTime(reply.sentAt)}
                              </p>
                              <p className="text-xs leading-relaxed">{reply.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply input */}
                    <div className="border-t border-slate-100 px-4 py-2">
                      {isReplying ? (
                        <div className="flex items-end gap-2">
                          <textarea
                            className="flex-1 text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-[#173f31] text-slate-700 min-h-[56px]"
                            placeholder="Write your reply..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.ctrlKey && replyText.trim() && msg._id && participantId) {
                                replyMutation.mutate(
                                  { participantId, messageId: msg._id, text: replyText.trim() },
                                  { onSuccess: () => { setReplyText(""); setReplyingTo(null); messagesQuery.refetch(); } }
                                );
                              }
                            }}
                          />
                          <div className="flex flex-col gap-1">
                            <button
                              onClick={() => {
                                if (!replyText.trim() || !msg._id || !participantId) return;
                                replyMutation.mutate(
                                  { participantId, messageId: msg._id, text: replyText.trim() },
                                  {
                                    onSuccess: () => { setReplyText(""); setReplyingTo(null); messagesQuery.refetch(); toast.success("Reply sent!"); },
                                    onError: () => toast.error("Failed to send reply"),
                                  }
                                );
                              }}
                              disabled={!replyText.trim() || replyMutation.isPending}
                              className="p-2 bg-[#173f31] hover:bg-[#0f2b21] rounded-xl text-white disabled:opacity-40 transition-colors"
                            >
                              <MessageSquare className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => { setReplyingTo(null); setReplyText(""); }}
                              className="p-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-500 transition-colors"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => { e.stopPropagation(); setReplyingTo(msg._id!); setReplyText(""); }}
                          className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-[#173f31] font-bold transition-colors py-1"
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> Reply to Admin
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ═══════ TAB: MAP ═══════ */}
        {activeTab === "map" && (
          <div className="space-y-4">
            <Card className="border-0 shadow-lg overflow-hidden">
              {/* Header with live route stats */}
              <CardHeader className="py-3 px-4 bg-gradient-to-r from-[#173f31] to-[#2a7a5f] text-white">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <MapIcon className="h-4 w-4 animate-pulse text-emerald-200" />
                  Event Route &amp; Directions
                  <span className="ml-auto flex items-center gap-1 text-[10px] font-bold">
                    {routeLoading
                      ? <><span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping" /><span className="text-amber-300">Calculating…</span></>
                      : <><span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" /><span className="text-emerald-300">Live</span></>}
                  </span>
                </CardTitle>

                {/* Stat grid — From / To / Distance / Time */}
                {routeData && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="col-span-2 rounded-xl bg-blue-900/30 border border-blue-700/30 px-3 py-2 flex items-start gap-2">
                      <Navigation className="h-4 w-4 text-blue-300 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-blue-300 font-bold uppercase tracking-wider">From</p>
                        <p className="text-xs text-slate-200 font-semibold leading-tight truncate">
                          {routeData.startAddress || (eventSettings?.mapLocation as any)?.startName}
                        </p>
                      </div>
                    </div>
                    <div className="col-span-2 rounded-xl bg-emerald-900/30 border border-emerald-700/30 px-3 py-2 flex items-start gap-2">
                      <MapIcon className="h-4 w-4 text-emerald-300 flex-shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider">To</p>
                        <p className="text-xs text-slate-200 font-semibold leading-tight truncate">
                          {routeData.destAddress || (eventSettings?.mapLocation as any)?.venueName}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 flex items-center gap-2">
                      <Route className="h-4 w-4 text-cyan-300 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">Distance</p>
                        <p className="text-sm text-white font-black">{routeData.distanceKm} km</p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-300 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">Est. Drive</p>
                        <p className="text-sm text-white font-black">{routeData.durationMin} min</p>
                      </div>
                    </div>
                  </div>
                )}
                {routeLoading && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-emerald-300/70 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                    Fetching real road route and addresses…
                  </div>
                )}
              </CardHeader>

              <CardContent className="p-0 relative h-80">
                {(() => {
                  const mapLoc = eventSettings?.mapLocation as any;
                  const destLat = mapLoc?.lat ?? 32.4975;
                  const destLng = mapLoc?.lng ?? 74.5361;
                  const startLat = mapLoc?.startLat ?? 32.4850;
                  const startLng = mapLoc?.startLng ?? 74.5300;
                  const zoom = mapLoc?.zoom ?? 14;
                  const venueName = mapLoc?.venueName ?? "Murray College Sialkot";
                  const startName = mapLoc?.startName ?? "Starting Point";
                  const routeLine: [number, number][] = routeData?.routePoints?.length
                    ? routeData.routePoints
                    : [[startLat, startLng], [destLat, destLng]];
                  return (
                    <MapContainer center={[destLat, destLng]} zoom={zoom} scrollWheelZoom className="w-full h-full z-0">
                      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
                      <Marker position={[destLat, destLng]}>
                        <Popup>
                          <div className="space-y-1 text-sm">
                            <p className="font-black text-emerald-800">{venueName}</p>
                            {routeData?.destAddress && <p className="text-xs text-slate-500">{routeData.destAddress}</p>}
                          </div>
                        </Popup>
                      </Marker>
                      <Marker position={[startLat, startLng]}>
                        <Popup>
                          <div className="space-y-1 text-sm">
                            <p className="font-black text-blue-800">📍 {startName}</p>
                            {routeData?.startAddress && <p className="text-xs text-slate-500">{routeData.startAddress}</p>}
                            {routeData && (
                              <p className="text-xs font-semibold text-emerald-700">
                                {routeData.distanceKm} km · ~{routeData.durationMin} min drive
                              </p>
                            )}
                          </div>
                        </Popup>
                      </Marker>
                      <Polyline
                        positions={routeLine}
                        color="#173f31"
                        weight={5}
                        dashArray={routeData ? undefined : "8, 12"}
                        opacity={0.9}
                      />
                    </MapContainer>
                  );
                })()}

                {/* Floating distance/time badge */}
                <div className="absolute top-2 right-2 bg-white/95 backdrop-blur-sm border border-emerald-200 px-2.5 py-1.5 rounded-xl text-[10px] font-bold text-emerald-800 z-[400] shadow-md space-y-0.5">
                  {routeData ? (
                    <>
                      <p className="flex items-center gap-1"><Route className="h-3 w-3" /> {routeData.distanceKm} km</p>
                      <p className="flex items-center gap-1 text-amber-700"><Clock className="h-3 w-3" /> ~{routeData.durationMin} min</p>
                    </>
                  ) : (
                    <p className="flex items-center gap-1 text-slate-600"><Route className="h-3 w-3" /> Scroll to zoom</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* From / To resolved address cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white border border-blue-100 shadow-sm p-4">
                <p className="text-[9px] font-black uppercase tracking-widest text-blue-500 mb-1">🔵 Starting Point</p>
                <p className="text-sm font-bold text-slate-800">
                  {routeData?.startAddress || (eventSettings?.mapLocation as any)?.startName || "Starting Point"}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-emerald-100 shadow-sm p-4">
                <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 mb-1">📍 Destination</p>
                <p className="text-sm font-bold text-slate-800">
                  {routeData?.destAddress || (eventSettings?.mapLocation as any)?.venueName || "Event Venue"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ═══════ TAB: MY CARD ═══════ */}
        {activeTab === "card" && hasCard && (
          <div className="space-y-4">
            <Card className="border-0 shadow-lg bg-white border-l-4 border-l-green-500">
              <CardContent className="pt-4 pb-4 px-4">
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-xl bg-green-100 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-green-900 mb-0.5">Your official ticket is active</p>
                    <p className="text-xs text-green-700">Present this card at the event entrance. You can also customize its design.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-2">
              <Button
                onClick={() => setShowCustomize((v) => !v)}
                className={`flex-1 font-bold rounded-xl transition-all ${
                  showCustomize
                    ? "bg-purple-600 hover:bg-purple-700 text-white"
                    : "border border-purple-200 text-purple-700 bg-white hover:bg-purple-50"
                }`}
              >
                <Palette className="h-4 w-4 mr-2" />
                {showCustomize ? "Close Customizer" : "Customize Design"}
              </Button>
            </div>

            {showCustomize && (
              <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-500 mb-2 flex items-center gap-1.5">
                  <Palette className="h-3 w-3" /> Live Card Customizer — choose a style then download
                </p>
              </div>
            )}

            <div className="flex justify-center w-full overflow-x-auto pb-2">
              <InvitationCard
                participantName={displayName}
                participantEmail={profile?.email || ""}
                rollNumber={profile?.rollNumber || ""}
                semester={profile?.semester || ""}
                shift={profile?.shift || ""}
                qrCodeValue={invitationCard.qrCodeData}
                eventCode={invitationCard.eventCode}
                eventTitle={invitationCard.eventTitle}
                eventSubtitle={invitationCard.eventSubtitle}
                eventDate={invitationCard.eventDate}
                eventTime={invitationCard.eventTime}
                venue={invitationCard.venue}
                expiresAt={invitationCard.expiresAt}
                instructions={invitationCard.instructions}
                contactInfo={invitationCard.contactInfo}
                hideDesignSelector={!showCustomize}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

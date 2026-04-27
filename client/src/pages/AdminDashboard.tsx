import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { clearAdminSession } from "@/lib/admin-session";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ParticipantsPanel } from "@/components/ParticipantsPanel";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

if (typeof window !== "undefined" && typeof L !== "undefined") {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
}

// Create colored pin icons
function makeColorIcon(color: string, label: string) {
  return L.divIcon({
    className: "",
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="background:${color};width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 8px ${color}99;"></div>
        <div style="width:2px;height:10px;background:${color};opacity:0.8;"></div>
        <div style="font-size:9px;font-weight:700;color:${color};white-space:nowrap;margin-top:2px;text-shadow:0 0 4px white;">${label}</div>
      </div>`,
    iconSize: [60, 40],
    iconAnchor: [30, 14],
    popupAnchor: [0, -16],
  });
}

type PinMode = "none" | "destination" | "start";

function LocationClickHandler({
  mode,
  onPick,
}: {
  mode: PinMode;
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      if (mode !== "none") {
        onPick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

function MapLocationPicker({
  eventForm,
  setEventForm,
}: {
  eventForm: EventFormState;
  setEventForm: React.Dispatch<React.SetStateAction<EventFormState>>;
}) {
  const [pinMode, setPinMode] = React.useState<PinMode>("none");
  const destLat = parseFloat(eventForm.mapLat);
  const destLng = parseFloat(eventForm.mapLng);
  const startLat = parseFloat(eventForm.mapStartLat);
  const startLng = parseFloat(eventForm.mapStartLng);

  if (!eventForm.mapLat || !eventForm.mapLng || isNaN(destLat) || isNaN(destLng)) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-600">Map Preview — click pins to reposition</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPinMode(pinMode === "destination" ? "none" : "destination")}
            className={`text-[11px] px-3 py-1.5 rounded-full font-bold border transition-all ${
              pinMode === "destination"
                ? "bg-red-500 text-white border-red-400 shadow-lg shadow-red-200"
                : "bg-white text-red-600 border-red-200 hover:bg-red-50"
            }`}
          >
            📍 {pinMode === "destination" ? "Click map →" : "Place Destination"}
          </button>
          <button
            type="button"
            onClick={() => setPinMode(pinMode === "start" ? "none" : "start")}
            className={`text-[11px] px-3 py-1.5 rounded-full font-bold border transition-all ${
              pinMode === "start"
                ? "bg-blue-500 text-white border-blue-400 shadow-lg shadow-blue-200"
                : "bg-white text-blue-600 border-blue-200 hover:bg-blue-50"
            }`}
          >
            🔵 {pinMode === "start" ? "Click map →" : "Place Start Point"}
          </button>
        </div>
      </div>
      <div className={`rounded-xl overflow-hidden border h-80 relative transition-all ${
        pinMode !== "none" ? "border-emerald-400 ring-2 ring-emerald-300" : "border-emerald-300"
      }`}>
        {pinMode !== "none" && (
          <div className="absolute top-0 left-0 right-0 bg-emerald-600/90 text-white text-[11px] font-bold py-1.5 text-center z-[500] animate-pulse">
            {pinMode === "destination" ? "📍 Click to drop destination pin" : "🔵 Click to drop start pin"}
          </div>
        )}
        <MapContainer
          key={`${eventForm.mapLat}-${eventForm.mapLng}-${eventForm.mapZoom}`}
          center={[destLat, destLng]}
          zoom={parseInt(eventForm.mapZoom) || 15}
          scrollWheelZoom={true}
          className={`w-full h-full z-0 ${pinMode !== "none" ? "[&_.leaflet-container]:cursor-crosshair" : ""}`}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <LocationClickHandler
            mode={pinMode}
            onPick={(lat, lng) => {
              if (pinMode === "destination") {
                setEventForm((prev) => ({ ...prev, mapLat: lat.toFixed(6), mapLng: lng.toFixed(6) }));
              } else {
                setEventForm((prev) => ({ ...prev, mapStartLat: lat.toFixed(6), mapStartLng: lng.toFixed(6) }));
              }
              setPinMode("none");
            }}
          />
          <Marker position={[destLat, destLng]} icon={makeColorIcon("#ef4444", eventForm.mapVenueName || "Destination")}>
            <Popup>{eventForm.mapVenueName || "Destination"}</Popup>
          </Marker>
          {!isNaN(startLat) && !isNaN(startLng) && (
            <>
              <Marker position={[startLat, startLng]} icon={makeColorIcon("#3b82f6", eventForm.mapStartName || "Start")}>
                <Popup>{eventForm.mapStartName || "Starting Point"}</Popup>
              </Marker>
              <Polyline positions={[[startLat, startLng], [destLat, destLng]]} color="#10b981" dashArray="6,10" weight={4} />
            </>
          )}
        </MapContainer>
        <div className="absolute bottom-2 right-2 bg-white/90 backdrop-blur-sm text-[10px] font-bold text-slate-700 px-2 py-1 rounded-full z-[500] border border-slate-200 flex items-center gap-1.5">
          🔴 Destination &nbsp;|&nbsp; 🔵 Start
        </div>
      </div>
    </div>
  );
}

function QuickNotePanel({ onSend }: { onSend: (args: { subject: string; message: string; type: "info"|"warning"|"success"|"alert"; participantId?: string }) => Promise<{ message: string }> }) {
  const [qnSubject, setQnSubject] = React.useState("");
  const [qnMessage, setQnMessage] = React.useState("");
  const [qnType, setQnType] = React.useState<"info" | "warning" | "success" | "alert">("info");
  const [isPending, setIsPending] = React.useState(false);

  const typeColors: Record<string, string> = {
    info: "bg-cyan-50 border-cyan-200 text-cyan-700",
    warning: "bg-amber-50 border-amber-200 text-amber-700",
    success: "bg-emerald-50 border-emerald-200 text-emerald-700",
    alert: "bg-red-50 border-red-200 text-red-700",
  };
  const typeIcons: Record<string, string> = { info: "💬", warning: "⚠️", success: "✅", alert: "🚨" };

  return (
    <Card className="border-0 bg-white/88 shadow-xl backdrop-blur">
      <CardHeader className="pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-purple-600" />
          <CardTitle className="text-slate-900">Quick In-App Notification</CardTitle>
        </div>
        <CardDescription>Send an instant notification — no email. Appears immediately on participant dashboards.</CardDescription>
      </CardHeader>
      <CardContent className="pt-5 space-y-4">
        {/* Type pills */}
        <div className="flex flex-wrap gap-2">
          {(["info", "warning", "success", "alert"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setQnType(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border capitalize transition-all ${
                qnType === t
                  ? typeColors[t] + " ring-2 ring-offset-1 ring-current shadow-sm"
                  : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
            >
              {typeIcons[t]} {t}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">📢 Broadcast to All</span>
          </div>
        </div>

        <Input
          placeholder="Notification title / subject..."
          value={qnSubject}
          onChange={(e) => setQnSubject(e.target.value)}
        />
        <Textarea
          placeholder="Write the notification message... (appears instantly on participant dashboard)"
          value={qnMessage}
          onChange={(e) => setQnMessage(e.target.value)}
          className="min-h-[80px]"
        />

        {/* Live preview */}
        {qnSubject && qnMessage && (
          <div className={`rounded-xl border p-4 text-sm flex items-start gap-3 ${typeColors[qnType]}`}>
            <span className="text-lg leading-none flex-shrink-0">{typeIcons[qnType]}</span>
            <div>
              <p className="font-bold">{qnSubject}</p>
              <p className="mt-0.5 opacity-90 text-xs leading-relaxed">{qnMessage}</p>
            </div>
          </div>
        )}

        <Button
          onClick={async () => {
            if (!qnSubject.trim() || !qnMessage.trim()) {
              toast.error("Subject and message are both required");
              return;
            }
            setIsPending(true);
            try {
              const res = await onSend({ subject: qnSubject.trim(), message: qnMessage.trim(), type: qnType });
              toast.success(res.message);
              setQnSubject("");
              setQnMessage("");
            } catch (e: any) {
              toast.error(e?.message || "Failed to send notification");
            } finally {
              setIsPending(false);
            }
          }}
          disabled={isPending}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white"
        >
          {isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending...</> : <><Bell className="mr-2 h-4 w-4" />Send Notification</>}
        </Button>
      </CardContent>
    </Card>
  );
}

type EventFormState = {
  eventCode: string;
  eventTitle: string;
  eventSubtitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  expiresAt: string;
  instructions: string;
  contactInfo: string;
  mapLat: string;
  mapLng: string;
  mapZoom: string;
  mapVenueName: string;
  mapStartLat: string;
  mapStartLng: string;
  mapStartName: string;
};

const EMPTY_FORM: EventFormState = {
  eventCode: "",
  eventTitle: "",
  eventSubtitle: "",
  eventDate: "",
  eventTime: "",
  venue: "",
  expiresAt: "",
  instructions: "",
  contactInfo: "",
  mapLat: "32.4975",
  mapLng: "74.5361",
  mapZoom: "15",
  mapVenueName: "Murray College Sialkot",
  mapStartLat: "32.4850",
  mapStartLng: "74.5300",
  mapStartName: "Sialkot City Centre",
};

function toDateTimeLocal(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function toIsoOrRaw(value: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString();
}

function formatDateTime(value?: string | Date) {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function AdminDashboard() {
  const utils = trpc.useUtils();
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<"pending" | "approved" | "rejected" | undefined>();
  const [filterPaymentType, setFilterPaymentType] = useState<"all" | "digital" | "cash">("all");
  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_FORM);
  const [showParticipantsPanel, setShowParticipantsPanel] = useState(false);
  // Accordion toggles
  const [showSettings, setShowSettings] = useState(true);
  const [showMapSettings, setShowMapSettings] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const paymentsQuery = trpc.admin.listPayments.useQuery(
    {
      limit: 50,
      skip: 0,
      status: filterStatus,
    },
    { enabled: true }
  );
  const participantsQuery = trpc.admin.listParticipants.useQuery(
    {
      limit: 200,
      skip: 0,
    },
    { enabled: true }
  );
  const refreshAllCardsMutation = trpc.admin.refreshAllApprovedCards.useMutation();
  const statsQuery = trpc.admin.getStats.useQuery(undefined, {
    enabled: true,
  });
  const eventSettingsQuery = trpc.admin.getEventSettings.useQuery(undefined, {
    enabled: true,
  });
  const updateEventSettingsMutation = trpc.admin.updateEventSettings.useMutation();
  const approveMutation = trpc.admin.approvePayment.useMutation();
  const refreshCardMutation = trpc.admin.refreshCard.useMutation();
  const rejectMutation = trpc.admin.rejectPayment.useMutation();
  const blockParticipantMutation = trpc.admin.blockParticipant.useMutation();
  const deleteParticipantMutation = trpc.admin.deleteParticipant.useMutation();
  const editParticipantMutation = trpc.admin.editParticipant.useMutation();
  const deletePaymentMutation = trpc.admin.deletePayment.useMutation();
  const sendMessageMutation = trpc.admin.sendPersonalizedMessage.useMutation();
  const sendQuickNoteMutation = trpc.admin.sendQuickNote.useMutation();

  useEffect(() => {
    const settings = eventSettingsQuery.data?.settings;
    if (!settings) return;

    setEventForm({
      eventCode: settings.eventCode ?? "",
      eventTitle: settings.eventTitle ?? "",
      eventSubtitle: settings.eventSubtitle ?? "",
      eventDate: toDateTimeLocal(settings.eventDate),
      eventTime: toDateTimeLocal(settings.eventTime),
      venue: settings.venue ?? "",
      expiresAt: toDateTimeLocal(settings.expiresAt),
      instructions: settings.instructions ?? "",
      contactInfo: settings.contactInfo ?? "",
      mapLat: String(settings.mapLocation?.lat ?? 32.4975),
      mapLng: String(settings.mapLocation?.lng ?? 74.5361),
      mapZoom: String(settings.mapLocation?.zoom ?? 15),
      mapVenueName: settings.mapLocation?.venueName ?? "Murray College Sialkot",
      mapStartLat: String(settings.mapLocation?.startLat ?? 32.4850),
      mapStartLng: String(settings.mapLocation?.startLng ?? 74.5300),
      mapStartName: settings.mapLocation?.startName ?? "Sialkot City Centre",
    });
  }, [eventSettingsQuery.data?.settings]);

  const selectedPayment = paymentsQuery.data?.payments.find(
    (p) => p._id?.toString() === selectedPaymentId
  );

  useEffect(() => {
    setRejectionReason("");
  }, [selectedPaymentId]);

  async function handleAdminLogout() {
    try {
      clearAdminSession();
      setSelectedPaymentId(null);
      setRejectionReason("");
      utils.admin.invalidate();
      toast.success("Admin logged out.");
      window.location.replace("/llooggiinn");
    } catch (error: any) {
      toast.error(error?.message || "Failed to logout");
    }
  }

  if (paymentsQuery.isLoading || statsQuery.isLoading || eventSettingsQuery.isLoading) {
    return (
      <div className="min-h-screen bg-[linear-gradient(180deg,#f5efe2_0%,#f8fafc_40%,#ecfdf5_100%)] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-700 mx-auto mb-4" />
          <p className="text-slate-600">Loading control room...</p>
        </div>
      </div>
    );
  }

  const stats = statsQuery.data?.stats;
  const allPayments = paymentsQuery.data?.payments || [];
  const payments = allPayments.filter((payment) => {
    if (filterPaymentType === "digital") {
      return !!payment.screenshotUrl;
    } else if (filterPaymentType === "cash") {
      return !payment.screenshotUrl;
    }
    return true;
  });
  const currentSettings = eventSettingsQuery.data?.settings;
  const eventReady = Boolean(currentSettings);

  async function handleSaveEventSettings() {
    if (
      !eventForm.eventCode ||
      !eventForm.eventTitle ||
      !eventForm.eventDate ||
      !eventForm.eventTime ||
      !eventForm.venue ||
      !eventForm.expiresAt
    ) {
      toast.error("Please complete the required event fields first.");
      return;
    }

    try {
      await updateEventSettingsMutation.mutateAsync({
        eventCode: eventForm.eventCode.trim(),
        eventTitle: eventForm.eventTitle.trim(),
        eventSubtitle: eventForm.eventSubtitle.trim() || undefined,
        eventDate: toIsoOrRaw(eventForm.eventDate),
        eventTime: toIsoOrRaw(eventForm.eventTime),
        venue: eventForm.venue.trim(),
        expiresAt: toIsoOrRaw(eventForm.expiresAt),
        instructions: eventForm.instructions.trim() || undefined,
        contactInfo: eventForm.contactInfo.trim() || undefined,
        mapLocation: (eventForm.mapLat && eventForm.mapLng) ? {
          lat: parseFloat(eventForm.mapLat),
          lng: parseFloat(eventForm.mapLng),
          zoom: parseInt(eventForm.mapZoom) || 15,
          venueName: eventForm.mapVenueName.trim() || "Venue",
          startLat: parseFloat(eventForm.mapStartLat),
          startLng: parseFloat(eventForm.mapStartLng),
          startName: eventForm.mapStartName.trim() || "Starting Point",
        } : undefined,
      });

      await eventSettingsQuery.refetch();
      toast.success("Event settings saved.");
    } catch (error: any) {
      toast.error(error?.message || "Failed to save event settings");
    }
  }

  async function handleApprove(paymentId: string) {
    setProcessingIds((prev) => new Set(prev).add(paymentId));
    try {
      await approveMutation.mutateAsync({
        paymentId,
        adminNotes: "Payment verified by admin",
      });

      toast.success("Payment approved. Card will be generated shortly.");
      await Promise.all([paymentsQuery.refetch(), statsQuery.refetch()]);
      
      // Defer card generation - don't block the UI
      setTimeout(async () => {
        try {
          await refreshCardMutation.mutateAsync({ paymentId });
          await paymentsQuery.refetch();
        } catch (error) {
          console.error("Card generation failed:", error);
        }
      }, 500);
    } catch (error: any) {
      toast.error(error?.message || "Failed to approve payment");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(paymentId);
        return next;
      });
    }
  }

  async function handleReject(paymentId: string) {
    if (!rejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    setProcessingIds((prev) => new Set(prev).add(paymentId));
    try {
      await rejectMutation.mutateAsync({
        paymentId,
        reason: rejectionReason,
      });

      toast.success("Payment rejected.");
      setSelectedPaymentId(null);
      setRejectionReason("");
      await Promise.all([paymentsQuery.refetch(), statsQuery.refetch()]);
    } catch (error: any) {
      toast.error(error?.message || "Failed to reject payment");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(paymentId);
        return next;
      });
    }
  }

  async function handleRefreshCard(paymentId: string) {
    setProcessingIds((prev) => new Set(prev).add(paymentId));
    try {
      await refreshCardMutation.mutateAsync({ paymentId });
      toast.success("Invitation card updated.");
      await Promise.all([paymentsQuery.refetch(), statsQuery.refetch()]);
    } catch (error: any) {
      toast.error(error?.message || "Failed to update card");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(paymentId);
        return next;
      });
    }
  }

  async function handleBlockParticipant(participantId: string, isBlocked: boolean) {
    setProcessingIds((prev) => new Set(prev).add(participantId));
    try {
      await blockParticipantMutation.mutateAsync({ participantId, isBlocked });
      toast.success(isBlocked ? "Participant blocked." : "Participant unblocked.");
      await paymentsQuery.refetch();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update participant status");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(participantId);
        return next;
      });
    }
  }

  async function handleDeleteParticipant(participantId: string) {
    setProcessingIds((prev) => new Set(prev).add(participantId));
    try {
      await deleteParticipantMutation.mutateAsync({ participantId });
      toast.success("Participant removed successfully.");
      await participantsQuery.refetch();
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete participant");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(participantId);
        return next;
      });
    }
  }

  async function handleEditParticipant(participantId: string, updates: any) {
    setProcessingIds((prev) => new Set(prev).add(participantId));
    try {
      await editParticipantMutation.mutateAsync({
        participantId,
        ...updates,
      });
      await participantsQuery.refetch();
    } catch (error: any) {
      throw error;
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(participantId);
        return next;
      });
    }
  }

  async function handleDeletePayment(paymentId: string) {
    setProcessingIds((prev) => new Set(prev).add(paymentId));
    try {
      await deletePaymentMutation.mutateAsync({ paymentId });
      toast.success("Payment submission deleted successfully.");
      setSelectedPaymentId(null);
      setRejectionReason("");
      await Promise.all([paymentsQuery.refetch(), statsQuery.refetch()]);
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete payment");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(paymentId);
        return next;
      });
    }
  }

  async function handleRefreshCardFromPanel(paymentId: string) {
    setProcessingIds((prev) => new Set(prev).add(paymentId));
    try {
      await refreshCardMutation.mutateAsync({ paymentId });
      toast.success("Invitation card updated.");
      await Promise.all([paymentsQuery.refetch(), participantsQuery.refetch(), statsQuery.refetch()]);
    } catch (error: any) {
      toast.error(error?.message || "Failed to update card");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(paymentId);
        return next;
      });
    }
  }

  async function handleSendMessage(participantId: string, subject: string, message: string) {
    setProcessingIds((prev) => new Set(prev).add(participantId));
    try {
      await sendMessageMutation.mutateAsync({ participantId, subject, message });
      toast.success("Message sent successfully!");
    } catch (error: any) {
      toast.error(error?.message || "Failed to send message");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(participantId);
        return next;
      });
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case "rejected":
        return <XCircle className="h-5 w-5 text-red-600" />;
      case "pending":
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  /* ═══════════════════════════════════════════════════════════════════════
     FULL-SCREEN PARTICIPANTS VIEW
     ═══════════════════════════════════════════════════════════════════════ */
  if (showParticipantsPanel) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,#ecfdf5_0%,transparent_30%),linear-gradient(180deg,#f0fdf4_0%,#f8fafc_40%,#f5efe2_100%)]">
        {/* Sticky Header */}
        <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl shadow-sm">
          <div className="mx-auto max-w-7xl flex items-center justify-between px-4 sm:px-6 py-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => setShowParticipantsPanel(false)}
                className="h-10 w-10 p-0 rounded-xl hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Users className="h-5 w-5 text-emerald-600" />
                  Participants
                </h1>
                <p className="text-sm text-slate-500">
                  {participantsQuery.data?.total ?? 0} registered participants
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => participantsQuery.refetch()}
                disabled={participantsQuery.isRefetching}
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                <RefreshCw className={`h-4 w-4 mr-1.5 ${participantsQuery.isRefetching ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowParticipantsPanel(false)}
                className="text-slate-600 hover:text-slate-800"
              >
                Back to Dashboard
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
          <ParticipantsPanel
            participants={participantsQuery.data?.participants || []}
            isLoading={participantsQuery.isLoading}
            onDelete={handleDeleteParticipant}
            onEdit={handleEditParticipant}
            onRefreshCard={handleRefreshCardFromPanel}
            onSendMessage={handleSendMessage}
            processingIds={processingIds}
          />
        </main>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     MAIN ADMIN DASHBOARD
     ═══════════════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#fef3c7_0%,transparent_26%),linear-gradient(180deg,#f5efe2_0%,#f8fafc_38%,#ecfdf5_100%)] px-4 py-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <Card className="overflow-hidden border-0 bg-[linear-gradient(135deg,#0f3b2e_0%,#1d5c45_42%,#d97706_100%)] text-white shadow-[0_24px_80px_rgba(15,59,46,0.28)]">
            <CardContent className="p-8 sm:p-10">
              <div className="mb-6 inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em]">
                Admin console route is now private by obscurity
              </div>
              <h1 className="max-w-2xl text-4xl font-black uppercase tracking-[0.08em] sm:text-5xl">
                Event pass command deck
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-emerald-50/90">
                Set the live event details first, then approve payments to mint branded QR invitation cards with downloadable image and PDF output.
              </p>
              <div className="mt-6 flex gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  onClick={() => setShowParticipantsPanel(true)}
                  className="border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <Users className="mr-2 h-4 w-4" />
                  Participants
                </Button>

                <Button
                  variant="secondary"
                  onClick={async () => {
                    try {
                      const result = await refreshAllCardsMutation.mutateAsync();
                      if (result.failed > 0) {
                        toast.warning(result.message);
                      } else {
                        toast.success(result.message);
                      }
                    } catch {
                      toast.error("Failed to refresh cards");
                    }
                  }}
                  disabled={refreshAllCardsMutation.isPending}
                  className="border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  {refreshAllCardsMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-2 h-4 w-4" />
                  )}
                  {refreshAllCardsMutation.isPending ? "Updating..." : "Refresh All Cards"}
                </Button>

                <Button
                  variant="secondary"
                  onClick={handleAdminLogout}
                  className="border border-white/15 bg-white/10 text-white hover:bg-white/20"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </Button>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100">Approvals</p>
                  <p className="mt-2 text-3xl font-black">{stats?.totalApproved ?? 0}</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100">Pending</p>
                  <p className="mt-2 text-3xl font-black">{stats?.totalPending ?? 0}</p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-amber-100">Event Ready</p>
                  <p className="mt-2 text-xl font-black">{eventReady ? "Configured" : "Missing"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-white/85 shadow-xl backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900">
                <Sparkles className="h-5 w-5 text-amber-600" />
                 AR45,HA34,HH37,MD49
              </CardTitle>
              <CardDescription>Every new approved card will use these details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-700">Current route</p>
                <p className="mt-2 font-mono text-sm text-slate-800">/admin</p>
              </div>
              <div className="grid gap-3">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">Event</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">{currentSettings?.eventTitle || "No event configured yet"}</p>
                  {currentSettings?.eventSubtitle ? <p className="mt-1 text-sm text-slate-600">{currentSettings.eventSubtitle}</p> : null}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2 text-slate-700">
                      <CalendarDays className="h-4 w-4 text-emerald-700" />
                      <span className="text-xs font-bold uppercase tracking-[0.18em]">Date</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{formatDateTime(currentSettings?.eventDate)}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Clock className="h-4 w-4 text-emerald-700" />
                      <span className="text-xs font-bold uppercase tracking-[0.18em]">Expiry</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">{formatDateTime(currentSettings?.expiresAt)}</p>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex items-center gap-2 text-slate-700">
                    <MapPin className="h-4 w-4 text-emerald-700" />
                    <span className="text-xs font-bold uppercase tracking-[0.18em]">Venue</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{currentSettings?.venue || "Not set"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          {/* ─── ACCORDION: Event Settings ─── */}
          <Card className="border-0 bg-white/88 shadow-xl backdrop-blur overflow-hidden">
            {/* Toggle Header */}
            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
                <div className="text-left">
                  <h3 className="font-bold text-slate-900">Event Settings</h3>
                  <p className="text-xs text-slate-500">Configure event details that appear on every invitation card</p>
                </div>
              </div>
              <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${showSettings ? "rotate-180" : ""}`} />
            </button>
            {showSettings && (
            <CardContent className="space-y-4 border-t border-slate-100">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Event code</label>
                  <Input value={eventForm.eventCode} onChange={(e) => setEventForm((prev) => ({ ...prev, eventCode: e.target.value }))} placeholder="MCN-2026" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Event title</label>
                  <Input value={eventForm.eventTitle} onChange={(e) => setEventForm((prev) => ({ ...prev, eventTitle: e.target.value }))} placeholder="Annual Networking Gala" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Subtitle</label>
                <Input value={eventForm.eventSubtitle} onChange={(e) => setEventForm((prev) => ({ ...prev, eventSubtitle: e.target.value }))} placeholder="Department of Computer Science" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Event date</label>
                  <Input type="datetime-local" value={eventForm.eventDate} onChange={(e) => setEventForm((prev) => ({ ...prev, eventDate: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Event time</label>
                  <Input type="datetime-local" value={eventForm.eventTime} onChange={(e) => setEventForm((prev) => ({ ...prev, eventTime: e.target.value }))} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Venue</label>
                  <Input value={eventForm.venue} onChange={(e) => setEventForm((prev) => ({ ...prev, venue: e.target.value }))} placeholder="Murray College Main Hall" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700">Card expiry</label>
                  <Input type="datetime-local" value={eventForm.expiresAt} onChange={(e) => setEventForm((prev) => ({ ...prev, expiresAt: e.target.value }))} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Instructions</label>
                <Textarea value={eventForm.instructions} onChange={(e) => setEventForm((prev) => ({ ...prev, instructions: e.target.value }))} placeholder="Bring your student ID, arrive 30 minutes early, and present this QR pass at entry." />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Contact / support info</label>
                <Textarea value={eventForm.contactInfo} onChange={(e) => setEventForm((prev) => ({ ...prev, contactInfo: e.target.value }))} placeholder="Event desk: 0300-1234567 | support@murraycollege.edu" />
              </div>

              {/* ──── Map Location Settings (sub-accordion) ──── */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowMapSettings((v) => !v)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-emerald-100/60 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-emerald-700" />
                    <span className="font-bold text-emerald-900 text-sm uppercase tracking-wider">Map Location Settings</span>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-emerald-600 transition-transform duration-200 ${showMapSettings ? "rotate-180" : ""}`} />
                </button>
                {showMapSettings && (
                <div className="p-4 space-y-4 border-t border-emerald-200">
                  <p className="text-xs text-slate-500">Set the destination and starting point that appear on the landing page and participant dashboard map.</p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5"><MapPin className="h-3 w-3 text-red-600" /> Destination Latitude</label>
                    <Input
                      type="number" step="0.0001"
                      value={eventForm.mapLat}
                      onChange={(e) => setEventForm((prev) => ({ ...prev, mapLat: e.target.value }))}
                      placeholder="32.4975"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5"><MapPin className="h-3 w-3 text-red-600" /> Destination Longitude</label>
                    <Input
                      type="number" step="0.0001"
                      value={eventForm.mapLng}
                      onChange={(e) => setEventForm((prev) => ({ ...prev, mapLng: e.target.value }))}
                      placeholder="74.5361"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-600">Venue / Destination Label</label>
                    <Input
                      value={eventForm.mapVenueName}
                      onChange={(e) => setEventForm((prev) => ({ ...prev, mapVenueName: e.target.value }))}
                      placeholder="Murray College Sialkot"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5"><Navigation className="h-3 w-3 text-blue-600" /> Start Latitude</label>
                    <Input
                      type="number" step="0.0001"
                      value={eventForm.mapStartLat}
                      onChange={(e) => setEventForm((prev) => ({ ...prev, mapStartLat: e.target.value }))}
                      placeholder="32.4850"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5"><Navigation className="h-3 w-3 text-blue-600" /> Start Longitude</label>
                    <Input
                      type="number" step="0.0001"
                      value={eventForm.mapStartLng}
                      onChange={(e) => setEventForm((prev) => ({ ...prev, mapStartLng: e.target.value }))}
                      placeholder="74.5300"
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-600">Starting Point Label</label>
                    <Input
                      value={eventForm.mapStartName}
                      onChange={(e) => setEventForm((prev) => ({ ...prev, mapStartName: e.target.value }))}
                      placeholder="Sialkot City Centre"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-600">Default Zoom Level: <span className="text-emerald-700 font-bold">{eventForm.mapZoom}</span></label>
                  <Slider
                    min={8} max={19} step={1}
                    value={[parseInt(eventForm.mapZoom) || 15]}
                    onValueChange={([v]) => setEventForm((prev) => ({ ...prev, mapZoom: String(v) }))}
                    className="w-full"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Zoomed Out (City)</span>
                    <span>⬅ Drag ➡</span>
                    <span>Zoomed In (Street)</span>
                  </div>
                </div>

                  <MapLocationPicker eventForm={eventForm} setEventForm={setEventForm} />
                </div>
                )}
              </div>

              <Button
                onClick={handleSaveEventSettings}
                disabled={updateEventSettingsMutation.isPending}
                className="w-full bg-[#173f31] hover:bg-[#0f2b21] text-white"
              >
                {updateEventSettingsMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save event settings
              </Button>
            </CardContent>
            )}
          </Card>

          {/* ─── ACCORDION: Quick In-App Notification ─── */}
          <Card className="border-0 bg-white/88 shadow-xl backdrop-blur overflow-hidden">
            <button
              type="button"
              onClick={() => setShowNotification((v) => !v)}
              className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-purple-600" />
                <div className="text-left">
                  <h3 className="font-bold text-slate-900">Quick In-App Notification</h3>
                  <p className="text-xs text-slate-500">Send a broadcast or targeted message — no email</p>
                </div>
              </div>
              <ChevronDown className={`h-5 w-5 text-slate-400 transition-transform duration-200 ${showNotification ? "rotate-180" : ""}`} />
            </button>
            {showNotification && (
              <div className="border-t border-slate-100">
                <QuickNotePanel onSend={(args) => sendQuickNoteMutation.mutateAsync(args)} />
              </div>
            )}
          </Card>


          {/* ─── PAYMENTS FULL WIDTH ─── */}
          <Card className="border-0 bg-white/88 shadow-xl backdrop-blur">
            <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <CardTitle className="text-slate-900">Payment submissions</CardTitle>
                <CardDescription>
                  Approve only after the active event details above are correct.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs font-semibold text-slate-600 self-center mr-2">Status:</span>
                  <Button variant={filterStatus === undefined ? "default" : "outline"} onClick={() => setFilterStatus(undefined)} className={filterStatus === undefined ? "bg-[#173f31] hover:bg-[#0f2b21]" : ""}>All</Button>
                  <Button variant={filterStatus === "pending" ? "default" : "outline"} onClick={() => setFilterStatus("pending")} className={filterStatus === "pending" ? "bg-yellow-600 hover:bg-yellow-700" : ""}>Pending</Button>
                  <Button variant={filterStatus === "approved" ? "default" : "outline"} onClick={() => setFilterStatus("approved")} className={filterStatus === "approved" ? "bg-green-600 hover:bg-green-700" : ""}>Approved</Button>
                  <Button variant={filterStatus === "rejected" ? "default" : "outline"} onClick={() => setFilterStatus("rejected")} className={filterStatus === "rejected" ? "bg-red-600 hover:bg-red-700" : ""}>Rejected</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="text-xs font-semibold text-slate-600 self-center mr-2">Type:</span>
                  <Button variant={filterPaymentType === "all" ? "default" : "outline"} onClick={() => setFilterPaymentType("all")} className={filterPaymentType === "all" ? "bg-[#173f31] hover:bg-[#0f2b21]" : ""}>All Types</Button>
                  <Button variant={filterPaymentType === "digital" ? "default" : "outline"} onClick={() => setFilterPaymentType("digital")} className={filterPaymentType === "digital" ? "bg-emerald-600 hover:bg-emerald-700" : ""}>Digital</Button>
                  <Button variant={filterPaymentType === "cash" ? "default" : "outline"} onClick={() => setFilterPaymentType("cash")} className={filterPaymentType === "cash" ? "bg-blue-600 hover:bg-blue-700" : ""}>Cash</Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {!eventReady ? (
                <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                  Set the active event details first. Approval is blocked until the card content is configured.
                </div>
              ) : null}

              {payments.length === 0 ? (
                <div className="py-16 text-center text-slate-500">No payments found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-left">
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Participant</th>
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Roll</th>
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Payment Type</th>
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Details</th>
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Review</th>
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Status</th>
                        <th className="px-4 py-3 text-sm font-semibold text-slate-600">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((payment) => {
                        const isProcessing = processingIds.has(payment._id?.toString() || "");
                        const isCashPayment = !payment.screenshotUrl;
                        
                        return (
                          <tr key={payment._id?.toString()} className="border-b border-slate-100 hover:bg-slate-50/70">
                            <td className="px-4 py-4">
                              <p className="font-semibold text-slate-900">{payment.user?.name || "N/A"}</p>
                              <p className="text-sm text-slate-500">{payment.user?.email || "No email"}</p>
                            </td>
                            <td className="px-4 py-4 text-sm font-semibold text-slate-800">{payment.participant?.rollNumber}</td>
                            <td className="px-4 py-4">
                              <Badge className={isCashPayment ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"}>
                                {isCashPayment ? "Cash" : "Digital"}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 text-sm text-slate-700">
                              {isCashPayment ? (
                                <div>
                                  <p className="font-semibold">{payment.paymentMethod}</p>
                                  <p className="text-xs text-slate-500">{payment.accountName || "N/A"}</p>
                                </div>
                              ) : (
                                <p>{payment.paymentMethod}</p>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              {payment.duplicateReview?.hasConflict ? (
                                <Badge className="bg-amber-100 text-amber-800">
                                  Manual review ({payment.duplicateReview.conflictCount})
                                </Badge>
                              ) : (
                                <Badge className="bg-emerald-100 text-emerald-800">Clear</Badge>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-2">
                                {getStatusIcon(payment.status)}
                                <Badge className={getStatusColor(payment.status)}>{payment.status}</Badge>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => payment._id && setSelectedPaymentId(payment._id.toString())}
                                disabled={isProcessing}
                                className="text-blue-700"
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                {isProcessing ? "Processing..." : "Review"}
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      <Dialog open={!!selectedPaymentId} onOpenChange={(open) => !open && setSelectedPaymentId(null)}>
        <DialogContent className="max-h-[92vh] overflow-hidden p-0 sm:max-w-5xl">
          {selectedPayment && (
            <div className="max-h-[92vh] overflow-y-auto p-6 sm:p-8">
              <DialogHeader>
                <DialogTitle>Payment review</DialogTitle>
                <DialogDescription>
                  {selectedPayment.screenshotUrl 
                    ? "Confirm the digital payment, then generate a QR invitation card using the active event settings."
                    : "Confirm the cash payment details for approval or rejection."}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-6 space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-500">Name</p>
                      <p className="font-semibold text-slate-900">{selectedPayment.user?.name}</p>
                    </div>
                    {selectedPayment.participant?.isBlocked && (
                      <Badge className="bg-red-100 text-red-800">🚫 Blocked</Badge>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Email</p>
                    <p className="font-semibold text-slate-900">{selectedPayment.user?.email}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Roll number</p>
                    <p className="font-semibold text-slate-900">{selectedPayment.participant?.rollNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Phone / WhatsApp</p>
                    <p className="font-semibold text-slate-900">{selectedPayment.participant?.phone || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Semester</p>
                    <p className="font-semibold text-slate-900">{selectedPayment.participant?.semester}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-500">Shift</p>
                    <p className="font-semibold capitalize text-slate-900">{selectedPayment.participant?.shift}</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">Card will use</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">{currentSettings?.eventTitle || "No event configured"}</p>
                  <p className="mt-1 text-sm text-slate-600">{formatDateTime(currentSettings?.eventDate)} at {currentSettings?.venue || "Venue missing"}</p>
                  <p className="mt-1 text-sm text-slate-600">Expiry: {formatDateTime(currentSettings?.expiresAt)}</p>
                </div>

                {/* Cash Payment Details */}
                {!selectedPayment.screenshotUrl && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-700">Cash Payment Details</p>
                    <div className="mt-4 space-y-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold text-blue-600">Payment Type</p>
                          <p className="mt-1 font-semibold text-slate-900">Cash Hand Over</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-blue-600">Class/Grade Level</p>
                          <p className="mt-1 font-semibold text-slate-900">{selectedPayment.paymentMethod}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-blue-600">Recipient Name</p>
                        <p className="mt-1 font-semibold text-slate-900">{selectedPayment.accountName}</p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedPayment.duplicateReview?.hasConflict && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-700">Manual review required</p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      This roll number is also attached to {selectedPayment.duplicateReview.conflictCount} other active participant record(s). Reject the fake submission before approving any card.
                    </p>
                    <div className="mt-4 space-y-3">
                      {selectedPayment.duplicateReview.conflicts.map((conflict) => (
                        <div key={`${conflict.participantId}-${conflict.paymentId || "no-payment"}`} className="rounded-xl border border-amber-200 bg-white/70 p-3">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <p className="font-semibold text-slate-900">{conflict.name}</p>
                              <p className="text-sm text-slate-600">{conflict.email}</p>
                              <p className="text-sm text-slate-600">{conflict.phone || "No phone provided"}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Badge className={getStatusColor(conflict.paymentStatus)}>
                                {conflict.paymentStatus}
                              </Badge>
                              <Badge className="bg-slate-100 text-slate-800">
                                {conflict.semester} / {conflict.shift}
                              </Badge>
                            </div>
                          </div>
                          <p className="mt-2 text-xs text-slate-500">
                            Latest payment submitted: {formatDateTime(conflict.submittedAt)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Digital Payment Proof */}
                {selectedPayment.screenshotUrl && (
                  <div className="border-t pt-4">
                    <p className="mb-3 font-semibold text-slate-900">Payment proof</p>
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <img
                        src={selectedPayment.screenshotUrl}
                        alt="Transaction screenshot"
                        className="max-h-[65vh] w-full object-contain"
                      />
                    </div>
                  </div>
                )}

                {(selectedPayment.status === "pending" || selectedPayment.status === "approved" || selectedPayment.status === "rejected") && (
                  <div className="space-y-3 border-t pt-4">
                    {(selectedPayment.status === "pending" || selectedPayment.status === "rejected") ? (
                      <Button
                        onClick={() => selectedPayment._id && handleApprove(selectedPayment._id.toString())}
                        disabled={processingIds.has(selectedPayment._id?.toString() || "") || !eventReady || selectedPayment.duplicateReview?.hasConflict}
                        className="w-full bg-green-600 text-white hover:bg-green-700"
                      >
                        {processingIds.has(selectedPayment._id?.toString() || "") ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Approving...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            {selectedPayment.status === "rejected" ? "Re-Approve Payment" : "Approve Payment"}
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={() => selectedPayment._id && handleRefreshCard(selectedPayment._id.toString())}
                        disabled={processingIds.has(selectedPayment._id?.toString() || "") || !eventReady || selectedPayment.duplicateReview?.hasConflict}
                        className="w-full bg-[#173f31] text-white hover:bg-[#0f2b21]"
                      >
                        {processingIds.has(selectedPayment._id?.toString() || "") ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            Update Card
                          </>
                        )}
                      </Button>
                    )}

                    {selectedPayment.duplicateReview?.hasConflict && (
                      <p className="text-sm text-amber-700">
                        Approval is blocked until the conflicting roll-number record is reviewed and rejected.
                      </p>
                    )}

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">Rejection reason</label>
                      <Textarea
                        placeholder={
                          selectedPayment.status === "approved"
                            ? "Explain why this approved participant is being rejected..."
                            : "Explain why this payment is being rejected..."
                        }
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="mb-2"
                      />
                      <Button
                        onClick={() => selectedPayment._id && handleReject(selectedPayment._id.toString())}
                        disabled={processingIds.has(selectedPayment._id?.toString() || "")}
                        className="w-full bg-red-600 text-white hover:bg-red-700"
                      >
                        {processingIds.has(selectedPayment._id?.toString() || "") ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Rejecting...
                          </>
                        ) : (
                          <>
                            <XCircle className="mr-2 h-4 w-4" />
                            {selectedPayment.status === "approved" ? "Reject Participant & Invalidate Card" : "Reject Payment"}
                          </>
                        )}
                      </Button>

                      <Button
                        onClick={() => selectedPayment._id && handleDeletePayment(selectedPayment._id.toString())}
                        disabled={processingIds.has(selectedPayment._id?.toString() || "")}
                        className="w-full bg-slate-700 text-white hover:bg-slate-800"
                      >
                        {processingIds.has(selectedPayment._id?.toString() || "") ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          <>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Payment Submission
                          </>
                        )}
                      </Button>
                    </div>

                    <Button
                      onClick={() => selectedPayment.participant?._id && handleBlockParticipant(selectedPayment.participant._id.toString(), !selectedPayment.participant?.isBlocked)}
                      disabled={processingIds.has(selectedPayment.participant?._id?.toString() || "")}
                      className={selectedPayment.participant?.isBlocked ? "w-full bg-slate-600 text-white hover:bg-slate-700" : "w-full bg-amber-600 text-white hover:bg-amber-700"}
                      variant="outline"
                    >
                      {processingIds.has(selectedPayment.participant?._id?.toString() || "") ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {selectedPayment.participant?.isBlocked ? "Unblocking..." : "Blocking..."}
                        </>
                      ) : (
                        <>
                          {selectedPayment.participant?.isBlocked ? "🔓 Unblock Participant" : "🔒 Block Participant"}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

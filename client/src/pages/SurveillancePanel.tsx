import { trpc } from "@/lib/trpc";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Activity, Bell, CheckCircle2, ChevronLeft, ChevronRight,
  Globe, Loader2, MapPin, MessageSquare, RefreshCw,
  Signal, Smartphone, Users, X, Info, Send, Megaphone, Trash2, Plus, Save,
} from "lucide-react";
import { toast } from "sonner";
import { getAdminSession } from "@/lib/admin-session";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

if (typeof L !== "undefined") {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
}

function createPulseIcon(color: string) {
  return L.divIcon({
    className: "",
    html: `<div style="position:relative;width:24px;height:24px;">
      <div style="position:absolute;inset:0;border-radius:50%;background:${color};opacity:0.35;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;transform:scale(1.8);"></div>
      <div style="position:absolute;inset:3px;border-radius:50%;background:${color};border:2px solid white;box-shadow:0 0 10px ${color}88;"></div>
    </div><style>@keyframes ping{75%,100%{transform:scale(2);opacity:0}}</style>`,
    iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -14],
  });
}

function FitBounds({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      // Increased maxZoom to allow much closer view as requested
      map.fitBounds(L.latLngBounds(positions.map(([lat, lng]) => L.latLng(lat, lng))).pad(0.3), { maxZoom: 18 });
    }
  }, [positions.length]);
  return null;
}

function stringToColor(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xFF;
    color += ('00' + value.toString(16)).substr(-2);
  }
  return color;
}

function fmtTime(v?: string | null | Date) {
  if (!v) return "—";
  try {
    const d = new Date(v);
    return isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("en-US", { dateStyle: "short", timeStyle: "short" }).format(d);
  } catch { return "—"; }
}

function safeFormatDistance(v?: string | null | Date) {
  if (!v) return "—";
  try {
    const d = new Date(v);
    if (isNaN(d.getTime())) return "—";
    return formatDistanceToNow(d, { addSuffix: true });
  } catch { return "—"; }
}

type PanelTab = "surveillance" | "messages" | "visitors" | "notices";

export default function SurveillancePanel() {
  const sessionToken = getAdminSession();
  const [focusedParticipant, setFocusedParticipant] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>("surveillance");
  const [search, setSearch] = useState("");
  const [selectedPid, setSelectedPid] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [composeMode, setComposeMode] = useState(false);
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeType, setComposeType] = useState<"info" | "warning" | "success" | "alert">("info");
  const [replyText, setReplyText] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = trpc.admin.listParticipants.useQuery(
    { limit: 500 },
    { enabled: !!sessionToken, refetchInterval: 8000 }
  );

  const messagesQuery = trpc.admin.getAllMessages.useQuery(
    { limit: 500 },
    { enabled: !!sessionToken, refetchInterval: 8000 }
  );

  const visitorsQuery = trpc.admin.getVisitors.useQuery(
    { limit: 500 },
    { enabled: !!sessionToken, refetchInterval: 10000 }
  );

  const noticesQuery = trpc.admin.getNoticesAdmin.useQuery(
    undefined,
    { enabled: !!sessionToken }
  );

  const createNoticeMutation = trpc.admin.createNotice.useMutation();
  const updateNoticeMutation = trpc.admin.updateNotice.useMutation();
  const deleteNoticeMutation = trpc.admin.deleteNotice.useMutation();

  const [editingNotice, setEditingNotice] = useState<any>(null);
  const [newNotice, setNewNotice] = useState({ title: "", content: "", type: "info" as const, priority: 0, isActive: true });
  const [isAdding, setIsAdding] = useState(false);

  const sendNoteMutation = trpc.admin.sendQuickNote.useMutation();
  const replyMutation = trpc.admin.replyToMessageAsAdmin.useMutation();

  const [expandedRaw, setExpandedRaw] = useState<string | null>(null);
  const [selectedVisitorId, setSelectedVisitorId] = useState<string | null>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [selectedPid, messagesQuery.data]);

  if (isLoading || !sessionToken) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <div className="text-center space-y-3">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-500 mx-auto" />
          <p className="text-slate-400 text-sm animate-pulse">Initialising surveillance relay...</p>
        </div>
      </div>
    );
  }

  const allParticipants = data?.participants || [];
  const allMessages = messagesQuery.data || [];
  const trackedParticipants = allParticipants
    .filter(p => p.deviceTracking != null)
    .sort((a, b) => new Date(b.deviceTracking?.lastUpdated || 0).getTime() - new Date(a.deviceTracking?.lastUpdated || 0).getTime());

  const participantPositions: [number, number][] = trackedParticipants
    .filter(p => p.deviceTracking?.exactLocation)
    .map(p => [p.deviceTracking!.exactLocation!.lat, p.deviceTracking!.exactLocation!.lng]);

  const visitorPositions: [number, number][] = (visitorsQuery.data || [])
    .filter(v => v.latitude != null && v.longitude != null)
    .map(v => [v.latitude!, v.longitude!]);

  const allPositions: [number, number][] = [...participantPositions, ...visitorPositions];

  const unreadTotal = allMessages.filter(m => !m.isRead).length;
  const filteredParticipants = search.trim()
    ? allParticipants.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.rollNumber.toLowerCase().includes(search.toLowerCase()) ||
      p.email?.toLowerCase().includes(search.toLowerCase())
    )
    : allParticipants;

  const selectedParticipant = allParticipants.find(p => p._id === selectedPid);
  const selectedMessages = selectedPid
    ? allMessages.filter(m => m.participantId === selectedPid).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    : [];

  const typeColors: Record<string, string> = {
    info: "border-cyan-500 bg-cyan-500/10 text-cyan-400",
    warning: "border-amber-500 bg-amber-500/10 text-amber-400",
    success: "border-emerald-500 bg-emerald-500/10 text-emerald-400",
    alert: "border-red-500 bg-red-500/10 text-red-400",
  };
  const typeIcons: Record<string, string> = { info: "💬", warning: "⚠️", success: "✅", alert: "🚨" };

  async function handleSend() {
    if (!composeSubject.trim() || !composeBody.trim()) { toast.error("Subject and message required"); return; }
    try {
      const p = allParticipants.find(x => x._id === selectedPid);
      const res = await sendNoteMutation.mutateAsync({
        participantId: selectedPid || undefined,
        subject: composeSubject.trim(),
        message: composeBody.trim(),
        type: composeType,
        mentionedName: p?.name,
        mentionedRollNo: p?.rollNumber,
      });
      toast.success(res.message);
      setComposeSubject(""); setComposeBody(""); setComposeMode(false);
      messagesQuery.refetch();
    } catch { toast.error("Failed to send"); }
  }

  async function handleReply(messageId: string) {
    if (!replyText.trim()) return;
    try {
      await replyMutation.mutateAsync({ messageId, text: replyText.trim(), adminName: "Admin" });
      setReplyText(""); setReplyingTo(null); messagesQuery.refetch(); toast.success("Reply sent");
    } catch { toast.error("Reply failed"); }
  }

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-200 overflow-hidden" style={{ fontFamily: "'JetBrains Mono', monospace" }}>

      {/* ── Header ── */}
      <div className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm px-4 py-3 flex-shrink-0">
        <div className="flex items-center justify-between max-w-screen-2xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Activity className="h-6 w-6 text-emerald-400" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            </div>
            <div>
              <h1 className="text-base font-black uppercase tracking-[0.2em] text-emerald-400">Global Surveillance Grid</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider hidden sm:block">Satellite tracking · IP resolution · Device telemetry</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs">{allParticipants.length} total</Badge>
            {unreadTotal > 0 && <Badge className="bg-red-500/10 border border-red-500/30 text-red-400 font-mono text-xs">{unreadTotal} unread</Badge>}
          </div>
        </div>

        <div className="flex gap-1 mt-3 max-w-screen-2xl mx-auto">
          {([
            { id: "surveillance" as PanelTab, label: "Surveillance", icon: <Globe className="h-3.5 w-3.5" /> },
            { id: "messages" as PanelTab, label: "Message Center", icon: <MessageSquare className="h-3.5 w-3.5" />, badge: unreadTotal },
            { id: "visitors" as PanelTab, label: "Visitors", icon: <Users className="h-3.5 w-3.5" /> },
            { id: "notices" as PanelTab, label: "Notice Board", icon: <Megaphone className="h-3.5 w-3.5" /> },
          ]).map(tab => (
            <button key={tab.id} onClick={() => setPanelTab(tab.id)}
              className={`relative flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${panelTab === tab.id ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "text-slate-500 hover:text-slate-300 hover:bg-slate-800 border border-transparent"
                }`}>
              {tab.icon}{tab.label}
              {tab.badge && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] font-black text-white flex items-center justify-center">{tab.badge}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* MAIN AREA */}
        <div className="flex-1 overflow-y-auto bg-slate-950">

          {panelTab === "surveillance" && (
            <div className="p-4 sm:p-6 space-y-6">
              {trackedParticipants.length === 0 ? (
                <div className="p-20 text-center border-2 border-dashed border-slate-800 rounded-3xl">
                  <Signal className="h-12 w-12 text-slate-700 mx-auto mb-4" />
                  <p className="text-slate-500 text-sm">No telemetry signals received yet.</p>
                </div>
              ) : (
                <>
                  <Card className="border-slate-800 bg-slate-900 overflow-hidden rounded-2xl">
                    <CardHeader className="pb-3 border-b border-slate-800/60 flex flex-row items-center justify-between">
                      <CardTitle className="text-base font-bold text-slate-100 flex items-center gap-2">
                        <Globe className="h-5 w-5 text-emerald-400 animate-pulse" /> Live Satellite Feed
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                      <div className="h-[480px]">
                        <MapContainer center={[30, 70]} zoom={3} scrollWheelZoom className="w-full h-full z-0">
                          <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" attribution="Tiles © Esri" />
                          <TileLayer url="https://stamen-tiles.a.ssl.fastly.net/toner-labels/{z}/{x}/{y}.png" opacity={0.6} />
                          {allPositions.length > 0 && <FitBounds positions={allPositions} />}
                          
                          {/* Participant Markers */}
                          {trackedParticipants.map(p => {
                            if (!p.deviceTracking?.exactLocation) return null;
                            const loc = p.deviceTracking.exactLocation;
                            const isGps = loc.source === "gps";
                            const uniqueColor = stringToColor(p._id || "p");
                            const isVeryRecent = (Date.now() - new Date(p.deviceTracking.lastUpdated || 0).getTime()) < 15000;

                            return (
                              <Marker key={p._id} position={[loc.lat, loc.lng]} 
                                icon={createPulseIcon(isVeryRecent ? "#ef4444" : (isGps ? "#10b981" : uniqueColor))}
                                eventHandlers={{ click: () => { setSelectedPid(p._id!); setShowDetail(true); setSelectedVisitorId(null); } }}>
                                <Popup>
                                  <div className="p-1">
                                    <p className="font-black text-sm">{p.name}</p>
                                    <p className="text-xs text-slate-500">{p.rollNumber}</p>
                                    <p className="text-[10px] text-emerald-400 font-bold uppercase mt-1">Participant</p>
                                    {isVeryRecent && <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse ml-1" />}
                                  </div>
                                </Popup>
                              </Marker>
                            );
                          })}

                          {/* Visitor Markers */}
                          {visitorsQuery.data?.map(v => {
                            if (v.latitude == null || v.longitude == null) return null;
                            const uniqueColor = stringToColor(v._id || "v");
                            const isVeryRecent = (Date.now() - new Date(v.lastSeenAt || 0).getTime()) < 15000;

                            return (
                              <Marker key={v._id} position={[v.latitude, v.longitude]} 
                                icon={createPulseIcon(isVeryRecent ? "#f59e0b" : uniqueColor)}
                                eventHandlers={{ click: () => { setSelectedVisitorId(v._id!); setShowDetail(true); setSelectedPid(null); } }}>
                                <Popup>
                                  <div className="p-1">
                                    <p className="font-black text-sm">Visitor {v.sessionId.substring(0, 8)}</p>
                                    <p className="text-xs text-slate-500">{v.city}, {v.countryCode}</p>
                                    <p className="text-[10px] text-blue-400 font-bold uppercase mt-1">Visitor ({v.pageType})</p>
                                  </div>
                                </Popup>
                              </Marker>
                            );
                          })}
                        </MapContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {trackedParticipants.map(p => {
                      const t = p.deviceTracking!;
                      const isSelected = selectedPid === p._id;
                      return (
                        <Card key={p._id} onClick={() => { setSelectedPid(p._id!); setShowDetail(true); setSelectedVisitorId(null); }}
                          className={`border bg-slate-900 cursor-pointer transition-all ${isSelected ? "border-emerald-500" : "border-slate-800 hover:border-slate-700"}`}>
                          <CardHeader className="pb-2 border-b border-slate-800">
                            <div className="flex justify-between items-start">
                              <p className="text-sm font-bold truncate pr-4 text-slate-100">{p.name}</p>
                              <Badge className="text-[9px] font-mono bg-slate-800">{safeFormatDistance(t.lastUpdated)}</Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-3 space-y-2">
                            <div className="flex items-center gap-2 text-[10px] text-amber-500 font-mono"><Globe className="h-3 w-3" /> {t.ip}</div>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 capitalize"><Smartphone className="h-3 w-3" /> {t.os} · {t.browser}</div>
                            <div className="text-[10px] text-slate-500 bg-black/40 rounded p-2 border border-slate-800">
                              📍 {t.city || "Unknown City"} · {t.exactLocation?.source?.toUpperCase() || "IP"}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {panelTab === "visitors" && (
            <div className="p-4 sm:p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-400 uppercase tracking-widest">Active Visitors</h2>
                <Button variant="outline" size="sm" onClick={() => visitorsQuery.refetch()} className="h-7 text-[10px] border-slate-800">
                  <RefreshCw className={`h-3 w-3 mr-1 ${visitorsQuery.isFetching ? "animate-spin" : ""}`} /> Sync
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {visitorsQuery.data?.map(v => (
                  <Card key={v._id} onClick={() => { setSelectedVisitorId(v._id!); setShowDetail(true); setSelectedPid(null); }}
                    className={`border transition-all cursor-pointer bg-slate-900 ${selectedVisitorId === v._id ? "border-blue-500" : "border-slate-800 hover:border-slate-700"}`}>
                    <CardHeader className="p-3 border-b border-slate-800 flex flex-row items-center justify-between">
                      <Badge className="bg-blue-500/10 text-blue-400 border-none text-[8px] uppercase">{v.pageType}</Badge>
                      <span className="text-[9px] text-slate-600 font-mono">{safeFormatDistance(v.lastSeenAt)}</span>
                    </CardHeader>
                    <CardContent className="p-3 space-y-2">
                      <div className="text-[10px] font-bold text-slate-200">Session: {v.sessionId.split('-').pop()}</div>
                      <div className="flex items-center gap-2 text-[10px] text-amber-500 font-mono"><Globe className="h-3 w-3" /> {v.ip}</div>
                      <div className="text-[10px] text-slate-500">📍 {v.city}, {v.countryCode}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {panelTab === "messages" && (
            <div className="flex h-full">
              {/* Messages List */}
              <div className={`${selectedPid ? "hidden lg:flex" : "flex"} flex-col w-full lg:w-72 xl:w-80 border-r border-slate-800`}>
                <div className="p-3 border-b border-slate-800 space-y-2">
                  <Button onClick={() => { setComposeMode(true); setSelectedPid(null); }} className="w-full bg-emerald-600 hover:bg-emerald-700 h-8 text-xs font-bold">
                    <Bell className="h-3.5 w-3.5 mr-2" /> Broadcast
                  </Button>
                  <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="bg-slate-800 border-slate-700 h-8 text-xs" />
                </div>
                <div className="flex-1 overflow-y-auto">
                  {filteredParticipants.map(p => (
                    <button key={p._id} onClick={() => { setSelectedPid(p._id!); setComposeMode(false); }}
                      className={`w-full text-left p-3 border-b border-slate-800/60 hover:bg-slate-800 transition-colors ${selectedPid === p._id ? "bg-slate-800" : ""}`}>
                      <p className="text-xs font-bold text-slate-100 truncate">{p.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{p.rollNumber}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat Panel */}
              <div className="flex-1 flex flex-col bg-slate-950">
                {composeMode ? (
                  <div className="p-6 space-y-4">
                    <h2 className="text-sm font-bold text-emerald-400 uppercase tracking-widest">New Broadcast</h2>
                    <Input placeholder="Subject..." value={composeSubject} onChange={e => setComposeSubject(e.target.value)} className="bg-slate-900 border-slate-800" />
                    <Textarea placeholder="Message..." value={composeBody} onChange={e => setComposeBody(e.target.value)} className="bg-slate-900 border-slate-800 min-h-[150px]" />
                    <Button onClick={handleSend} disabled={sendNoteMutation.isPending} className="bg-emerald-600 w-full font-bold uppercase tracking-widest">
                      {sendNoteMutation.isPending ? "Sending..." : "Deploy Signals"}
                    </Button>
                  </div>
                ) : selectedPid ? (
                  <>
                    <div className="p-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-xs">{selectedParticipant?.name?.charAt(0)}</div>
                        <div><p className="text-xs font-black">{selectedParticipant?.name}</p><p className="text-[9px] text-slate-500">{selectedParticipant?.rollNumber}</p></div>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => setShowDetail(!showDetail)} className="h-7 text-xs border border-slate-800">
                        <Info className="h-3.5 w-3.5 mr-1" /> Intelligence
                      </Button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-6">
                      {selectedMessages.map(msg => (
                        <div key={msg._id} className="space-y-4">
                          {/* The Original Message */}
                          <div className="flex justify-end">
                            <div className="max-w-[85%] bg-emerald-600/10 border border-emerald-500/20 rounded-2xl rounded-tr-none p-3 shadow-xl">
                              <div className="flex items-center justify-between gap-4 mb-1">
                                <p className="text-[10px] font-black uppercase text-emerald-400">{msg.subject}</p>
                                <p className="text-[8px] text-slate-500 font-mono">{fmtTime(msg.createdAt)}</p>
                              </div>
                              <p className="text-xs text-slate-200 leading-relaxed">{msg.message}</p>
                              <div className="mt-2 text-[9px] font-black uppercase text-slate-600 flex items-center gap-1">
                                <CheckCircle2 className={`h-2.5 w-2.5 ${msg.isRead ? "text-emerald-500" : ""}`} />
                                {msg.isRead ? `Seen ${msg.readAt ? safeFormatDistance(msg.readAt) : ""}` : "Unread by participant"}
                              </div>
                            </div>
                          </div>

                          {/* The Replies */}
                          {msg.replies?.map((reply, ridx) => (
                            <div key={ridx} className={`flex ${reply.from === 'admin' ? 'justify-end' : 'justify-start'}`}>
                              <div className={`max-w-[85%] p-3 rounded-2xl shadow-lg border ${reply.from === 'admin'
                                ? 'bg-slate-900 border-slate-800 rounded-tr-none'
                                : 'bg-blue-600/10 border-blue-500/20 rounded-tl-none'
                                }`}>
                                <div className="flex items-center justify-between gap-4 mb-1">
                                  <p className={`text-[10px] font-black uppercase ${reply.from === 'admin' ? 'text-slate-500' : 'text-blue-400'}`}>
                                    {reply.from === 'admin' ? 'You' : 'Participant'}
                                  </p>
                                  <p className="text-[8px] text-slate-600 font-mono">{fmtTime(reply.sentAt)}</p>
                                </div>
                                <p className="text-xs text-slate-300 leading-relaxed">{reply.text}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                      <div ref={chatEndRef} />
                    </div>
                    <div className="p-3 border-t border-slate-800 bg-slate-900 flex gap-2">
                      <Textarea value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Quick reply..." className="bg-black/40 border-slate-800 text-xs min-h-[40px] h-10 py-2" />
                      <Button
                        disabled={!selectedMessages.length}
                        onClick={() => handleReply(selectedMessages[selectedMessages.length - 1]?._id || "")}
                        className="bg-emerald-600 h-10 px-4"
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-slate-700">
                    <p className="text-sm font-bold flex items-center gap-2 animate-pulse"><MessageSquare className="h-4 w-4" /> Synchronizing with signal matrix...</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {panelTab === "notices" && (
            <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto h-full overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-100 uppercase tracking-widest flex items-center gap-2">
                    <Megaphone className="h-5 w-5 text-emerald-400" /> Event Notice Board
                  </h2>
                  <p className="text-[10px] text-slate-500 font-mono uppercase mt-1">Updates for all visitors & participants</p>
                </div>
                <Button onClick={() => setIsAdding(true)} disabled={isAdding} className="bg-emerald-600 hover:bg-emerald-700 h-8 text-xs font-bold gap-2">
                  <Plus className="h-3.5 w-3.5" /> Add Notice
                </Button>
              </div>

              {isAdding && (
                <Card className="border-emerald-500/30 bg-emerald-500/5 animate-in fade-in slide-in-from-top-4 duration-300">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs uppercase font-black text-emerald-400">New Broadcast Intelligence</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-2">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input placeholder="Notice Title..." value={newNotice.title} onChange={e => setNewNotice({ ...newNotice, title: e.target.value })} className="bg-slate-900  text-white border-slate-800 text-xs" />
                      <div className="flex gap-2">
                        <select value={newNotice.type} onChange={e => setNewNotice({ ...newNotice, type: e.target.value as any })} className="flex-1 bg-slate-900 border border-slate-800 rounded-md px-3 py-1 text-xs text-slate-300">
                          <option value="info">Info</option>
                          <option value="event">Event</option>
                          <option value="warning">Warning</option>
                          <option value="alert">Alert</option>
                        </select>
                        <Input type="number" placeholder="Pri" value={newNotice.priority} onChange={e => setNewNotice({ ...newNotice, priority: parseInt(e.target.value) || 0 })} className="w-16 bg-slate-900 text-white border-slate-800 text-xs" />
                      </div>
                    </div>
                    <Textarea placeholder="Content..." value={newNotice.content} onChange={e => setNewNotice({ ...newNotice, content: e.target.value })} className="bg-slate-900 border-slate-800 text-white text-xs min-h-[80px]" />
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setIsAdding(false)} className="h-8 text-xs">Cancel</Button>
                      <Button size="sm" onClick={async () => {
                        try {
                          await createNoticeMutation.mutateAsync(newNotice);
                          toast.success("Notice deployed");
                          setIsAdding(false);
                          setNewNotice({ title: "", content: "", type: "info", priority: 0, isActive: true });
                          noticesQuery.refetch();
                        } catch { toast.error("Deployment failed"); }
                      }} className="bg-emerald-600 hover:bg-emerald-700 h-8 text-xs font-bold">Deploy Signal</Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-4 pb-12">
                {noticesQuery.data?.map(notice => (
                  <Card key={notice._id?.toString()} className={`border-slate-800 bg-slate-900/50 transition-all ${!notice.isActive ? "opacity-50 grayscale" : ""}`}>
                    <CardContent className="p-4">
                      {editingNotice?._id === (notice._id as any)?.toString() ? (
                        <div className="space-y-3">
                          <Input value={editingNotice.title} onChange={e => setEditingNotice({ ...editingNotice, title: e.target.value })} className="bg-slate-800 border-slate-700 h-8 text-xs font-bold" />
                          <Textarea value={editingNotice.content} onChange={e => setEditingNotice({ ...editingNotice, content: e.target.value })} className="bg-slate-800 border-slate-700 text-xs py-2" />
                          <div className="flex items-center justify-between">
                            <div className="flex gap-2">
                              <select value={editingNotice.type} onChange={e => setEditingNotice({ ...editingNotice, type: e.target.value as any })} className="bg-slate-800 border border-slate-700 rounded px-2 h-7 text-[10px]">
                                <option value="info">Info</option>
                                <option value="event">Event</option>
                                <option value="warning">Warning</option>
                                <option value="alert">Alert</option>
                              </select>
                              <label className="flex items-center gap-2 cursor-pointer bg-slate-800 border border-slate-700 px-2 h-7 rounded text-[10px]">
                                <input type="checkbox" checked={editingNotice.isActive} onChange={e => setEditingNotice({ ...editingNotice, isActive: e.target.checked })} />
                                Active
                              </label>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="sm" onClick={() => setEditingNotice(null)} className="h-7 text-[10px]">Cancel</Button>
                              <Button size="sm" onClick={async () => {
                                try {
                                  await updateNoticeMutation.mutateAsync({ id: (notice._id as any).toString(), updates: { ...editingNotice, _id: undefined } });
                                  toast.success("Notice updated");
                                  setEditingNotice(null);
                                  noticesQuery.refetch();
                                } catch { toast.error("Update failed"); }
                              }} className="bg-emerald-600 h-7 text-[10px]">Save Changes</Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <Badge className={`text-[8px] uppercase tracking-widest ${notice.type === 'alert' ? 'bg-red-500/20 text-red-400' :
                                notice.type === 'warning' ? 'bg-amber-500/20 text-amber-400' :
                                  notice.type === 'event' ? 'bg-cyan-500/20 text-cyan-400' :
                                    'bg-slate-800 text-slate-400'
                                }`}>{notice.type}</Badge>
                              <h3 className="text-xs font-black text-slate-100 uppercase tracking-wider">{notice.title}</h3>
                              {!notice.isActive && <Badge variant="outline" className="text-[8px] uppercase border-slate-700 text-slate-500">Inactive</Badge>}
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed font-mono">{notice.content}</p>
                            <p className="text-[8px] text-slate-600 uppercase font-bold tracking-tighter">Updated {safeFormatDistance((notice as any).updatedAt || notice.createdAt)}</p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Button variant="ghost" size="icon" onClick={() => setEditingNotice({ ...notice })} className="h-8 w-8 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10">
                              <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={async () => {
                              if (confirm("Atomise this notice?")) {
                                try {
                                  await deleteNoticeMutation.mutateAsync({ id: (notice._id as any).toString() });
                                  toast.success("Notice deleted");
                                  noticesQuery.refetch();
                                } catch { toast.error("Delete failed"); }
                              }
                            }} className="h-8 w-8 text-slate-400 hover:text-red-400 hover:bg-red-500/10">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* INTELLIGENCE PANEL (Right) */}
        {(selectedPid || selectedVisitorId) && showDetail && (
          <div className="w-80 xl:w-96 border-l border-slate-800 bg-slate-900 flex-shrink-0 overflow-y-auto intelligence-panel relative z-20 shadow-2xl">
            <div className="sticky top-0 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 px-4 py-3 flex items-center justify-between z-30">
              <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em]">Intelligence Data</p>
              <button onClick={() => setShowDetail(false)} className="text-slate-600 hover:text-slate-300"><X className="h-4 w-4" /></button>
            </div>

            <div className="p-4 space-y-6 text-xs">
              {(() => {
                const visitor = selectedVisitorId ? visitorsQuery.data?.find(v => v._id === selectedVisitorId) : null;
                const p = selectedPid ? allParticipants.find(x => x._id === selectedPid) : null;
                const tracking = p?.deviceTracking || visitor;

                if (!tracking) return <div className="p-10 text-center text-slate-600 italic">Partial intelligence only. Waiting for full telemetry handshake...</div>;

                return (
                  <>
                    <div className="flex items-center gap-3 mb-6">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg ${p ? "bg-emerald-600" : "bg-blue-600"}`}>
                        {(p?.name || "V").charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-100 truncate">{p?.name || `Visitor ${visitor?.sessionId.substring(0, 8)}`}</h3>
                        <p className="text-[10px] text-slate-500 font-mono truncate">{p?.rollNumber || "Anonymous Session"}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest border-l-2 border-emerald-500 pl-2">System Specs</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">OS</p>
                            <p className="text-slate-200 font-bold truncate">{tracking.os}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Browser</p>
                            <p className="text-slate-200 font-bold truncate">{tracking.browser}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Nodes</p>
                            <p className="text-slate-200 font-bold">{tracking.hardwareCores || "Unknown"} vCPU</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Display</p>
                            <p className="text-slate-200 font-bold">{tracking.screenWidth}x{tracking.screenHeight}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Platform</p>
                            <p className="text-slate-200 font-bold truncate">{tracking.platform || "N/A"}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">DPR</p>
                            <p className="text-slate-200 font-bold">{(tracking.devicePixelRatio || 1).toFixed(2)}x</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800 overflow-hidden">
                            <p className="text-slate-500 text-[8px] uppercase">Language</p>
                            <p className="text-slate-200 font-bold truncate text-[10px]">{tracking.language || (tracking.languages?.[0]) || "N/A"}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800 overflow-hidden">
                            <p className="text-slate-500 text-[8px] uppercase">Memory</p>
                            <p className="text-slate-200 font-bold">{tracking.memoryGB ? `${tracking.memoryGB} GB RAM` : "Unknown"}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Max Touch</p>
                            <p className="text-slate-200 font-bold">{tracking.maxTouchPoints || 0} pts</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest border-l-2 border-cyan-500 pl-2">Network & Signal</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Conn Type</p>
                            <p className="text-cyan-400 font-bold uppercase text-[10px]">{tracking.connectionType || "Cellular/Ethernet"}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Effective</p>
                            <p className="text-cyan-400 font-bold uppercase text-[10px]">{tracking.connectionEffectiveType || "High Speed"}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Latency</p>
                            <p className="text-cyan-400 font-bold">{tracking.connectionRtt ? `${tracking.connectionRtt}ms` : "Low Lat"}</p>
                          </div>
                          <div className="bg-black/30 p-2 rounded-lg border border-slate-800">
                            <p className="text-slate-500 text-[8px] uppercase">Bandwidth</p>
                            <p className="text-cyan-400 font-bold">{tracking.connectionDownlink ? `${tracking.connectionDownlink}Mbps` : "Unmetered"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest border-l-2 border-amber-500 pl-2">Geo Resolution</p>
                        <div className="bg-black/30 p-3 rounded-lg border border-slate-800 space-y-2">
                          <div className="flex justify-between"><span className="text-slate-500">IP Axis:</span><span className="text-amber-400 font-mono">{tracking.ip}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">City:</span><span className="text-slate-300 font-bold">{tracking.city || "—"}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">ISP:</span><span className="text-slate-400 text-[10px] truncate max-w-[120px]">{tracking.isp || tracking.org || tracking.network || "—"}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Timezone:</span><span className="text-slate-400 text-[10px]">{tracking.timezone || "—"}</span></div>
                          {(tracking as any).exactLocation && (
                            <div className="pt-2 border-t border-slate-800 mt-2">
                              <p className="text-[8px] text-slate-500 uppercase mb-1">Precise Lat/Long ({(tracking as any).exactLocation.source})</p>
                              <p className="text-emerald-400 font-mono">{(tracking as any).exactLocation.lat.toFixed(6)}, {(tracking as any).exactLocation.lng.toFixed(6)}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-800">
                        <button onClick={() => setExpandedRaw(expandedRaw === tracking.ip ? null : tracking.ip || null)}
                          className="w-full flex items-center justify-between text-[9px] font-black text-slate-600 hover:text-emerald-400 transition-colors">
                          <span>RAW TELEMETRY HANDSHAKE</span>
                          <ChevronRight className={`h-3 w-3 transition-transform ${expandedRaw ? "rotate-90" : ""}`} />
                        </button>
                        {expandedRaw === tracking.ip && (
                          <div className="mt-3 bg-black/80 rounded-lg p-3 border border-emerald-900/20">
                            <pre className="font-mono text-[9px] text-emerald-500/80 whitespace-pre-wrap overflow-x-auto max-h-96">
                              {JSON.stringify(tracking, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { trpc } from "@/lib/trpc";
import { formatDistanceToNow } from "date-fns";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Globe, Laptop, Smartphone, MapPin, Network, Activity, CheckCircle2 } from "lucide-react";
import { getAdminSession } from "@/lib/admin-session";
import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default leaflet icons safely
if (typeof L !== "undefined") {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  });
}

export default function SurveillancePanel() {
  const sessionToken = getAdminSession();


  const { data, isLoading } = trpc.admin.listParticipants.useQuery({}, {
    enabled: !!sessionToken,
    refetchInterval: 10000,
  });

  if (isLoading || !sessionToken) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  // Filter out those who don't have tracking data yet, and sort by most recently bumped
  const trackedParticipants = (data?.participants || [])
    .filter((p) => p.deviceTracking != null)
    .sort((a, b) => {
      const timeA = new Date(a.deviceTracking?.lastUpdated || 0).getTime();
      const timeB = new Date(b.deviceTracking?.lastUpdated || 0).getTime();
      return timeB - timeA;
    });

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-slate-200">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-widest text-emerald-400 flex items-center gap-3">
            <Activity className="h-8 w-8 animate-pulse text-emerald-500" />
            Global Participant Surveillance
          </h1>
          <p className="mt-2 text-slate-400">
            Real-time geospatial logic, IP resolution, and system properties aggregated from dashboards.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-slate-900 px-4 py-2 rounded-xl border border-slate-800">
           <Badge className="bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30">Active Relays: {trackedParticipants.length}</Badge>
        </div>
      </div>

      {trackedParticipants.length === 0 ? (
        <Card className="border-slate-800 bg-slate-900/50">
          <CardContent className="p-12 text-center text-slate-500">
            No telemetry data received from participants yet. Wait for active connections.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tactical Global Map */}
          <Card className="border-slate-800 bg-slate-900 shadow-xl mb-8 overflow-hidden rounded-2xl">
            <CardHeader className="pb-3 border-b border-slate-800 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Globe className="h-5 w-5 text-emerald-400" />
                Live Feed Mapping
              </CardTitle>
              <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20">{trackedParticipants.length} Linked Nodes</Badge>
            </CardHeader>
            <CardContent className="p-0 relative h-96">
              <MapContainer
                center={[32.4975, 74.5361]} // Default to Sialkot tracking center
                zoom={2}
                className="w-full h-full z-0 font-mono"
              >
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://carto.com/">Carto</a>'
                />
                
                {trackedParticipants.map((p) => {
                  if (!p.deviceTracking?.exactLocation) return null;
                  const loc = p.deviceTracking.exactLocation;
                  const acc = p.deviceTracking.locationAccuracy || 0;
                  
                  return (
                    <div key={p._id}>
                      <Marker position={[loc.lat, loc.lng]}>
                        <Popup className="font-sans">
                          <strong className="text-emerald-700">{p.name}</strong><br />
                          {p.rollNumber}<br />
                          <span className="text-xs text-slate-500">{p.deviceTracking.city} ({loc.source})</span>
                        </Popup>
                      </Marker>
                      {acc > 0 && acc <= 10000 && (
                        <Circle 
                          center={[loc.lat, loc.lng]} 
                          radius={acc} 
                          color={loc.source === 'gps' ? '#10b981' : '#3b82f6'} 
                          weight={1}
                          fillOpacity={0.1}
                        />
                      )}
                    </div>
                  );
                })}
              </MapContainer>
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {trackedParticipants.map((p) => {
            const tracking = p.deviceTracking!;
            const updatedAgo = tracking.lastUpdated ? formatDistanceToNow(new Date(tracking.lastUpdated), { addSuffix: true }) : "Unknown";
            
            return (
              <Card key={p._id} className="border-slate-800 bg-slate-900 shadow-xl">
                <CardHeader className="pb-3 border-b border-slate-800">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg font-bold text-slate-100">{p.name}</CardTitle>
                      <p className="text-sm font-mono text-slate-400">{p.rollNumber}</p>
                    </div>
                    <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 font-mono text-xs">
                      {updatedAgo}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                   <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                           <Globe className="h-3 w-3" /> Network/IP
                        </div>
                        <p className="font-mono text-sm text-amber-400 break-all">{tracking.ip || "Unknown IP"}</p>
                        <p className="text-xs text-slate-400">{tracking.network || "Unknown Connection"}</p>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                           <Smartphone className="h-3 w-3" /> System
                        </div>
                        <p className="text-sm text-slate-300 truncate" title={tracking.platform}>{tracking.platform || "Unknown OS"}</p>
                        <p className="text-xs text-slate-400 truncate" title={tracking.browser}>{tracking.browser?.substring(0, 30) || "Unknown Browser"}</p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          {tracking.memoryGB ? `${tracking.memoryGB}GB RAM • ` : ""}
                          {tracking.hardwareCores ? `${tracking.hardwareCores} Cores • ` : ""}
                          {tracking.maxTouchPoints !== undefined ? `Touch: ${tracking.maxTouchPoints}` : ""}
                        </p>
                      </div>

                      <div className="space-y-1 col-span-2 bg-black/30 p-3 rounded-lg border border-slate-800/50">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500 tracking-wider mb-2">
                           <MapPin className="h-3 w-3" /> Geo-Location
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {tracking.exactLocation ? (
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-emerald-400 font-mono">
                                {tracking.exactLocation.lat.toFixed(6)}, {tracking.exactLocation.lng.toFixed(6)}
                              </span>
                              <Badge className="bg-slate-800 text-[10px] uppercase border-none text-emerald-500 tracking-widest">{tracking.exactLocation.source}</Badge>
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500 font-mono">No Exact Coordinates Resolvable</p>
                          )}
                          <p className="text-xs text-slate-400">City Estimate: <span className="text-slate-300">{tracking.city || "Unknown"}</span></p>
                          <p className="text-xs text-slate-400">Timezone: <span className="text-slate-300">{tracking.timezone || "Unknown"}</span></p>
                          
                          {tracking.locationAccuracy && (
                            <p className="text-[10px] text-slate-500 mt-1">Radius Boundary: ±{Math.round(tracking.locationAccuracy)} Meters</p>
                          )}
                          
                          {tracking.permissionsReason && (
                            <div className="mt-2 pt-2 border-t border-slate-800 flex items-start gap-1">
                               <CheckCircle2 className="h-3 w-3 text-emerald-500 flex-shrink-0 mt-0.5" />
                               <span className="text-[10px] text-emerald-500/90 leading-tight">Interaction Reason:<br/><span className="text-slate-300 italic">"{tracking.permissionsReason}"</span></span>
                            </div>
                          )}
                        </div>
                      </div>
                   </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        </>
      )}
    </div>
  );
}

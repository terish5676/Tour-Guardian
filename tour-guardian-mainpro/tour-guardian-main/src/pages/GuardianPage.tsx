import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { alertsApi } from "@/lib/api";
import {
  Shield, Eye, MapPin, ArrowLeft, Search, CheckCircle2, Clock, User, Navigation, Activity, Wifi,
  AlertOctagon, BatteryLow, CloudLightning, AlertTriangle
} from "lucide-react";

export default function GuardianPage() {
  const [guardianCode, setGuardianCode] = useState("");
  const [tracking, setTracking] = useState(false);
  const [travelerData, setTravelerData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [wsStatus, setWsStatus] = useState<"connecting"|"connected"|"disconnected">("disconnected");
  const [scrubIndex, setScrubIndex] = useState<number>(-1);

  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const shadowCircleRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardianCode.trim()) {
      toast.error("Please enter a guardian code");
      return;
    }

    setLoading(true);

    try {
      const data = await alertsApi.getLiveSos(guardianCode);
      setTravelerData(data);
      setTracking(true);
      setScrubIndex(-1);
      toast.success("Traveler located!", {
        description: "Live WebSockets tracking active.",
      });
    } catch (err: any) {
      toast.error("Locating failed", { description: err.message || "Invalid code or no active tracking." });
    } finally {
      setLoading(false);
    }
  };

  // Map Init & Update
  useEffect(() => {
    if (!mapRef.current || !travelerData) return;

    let targetLoc = travelerData.location;
    let targetTime = travelerData.lastSeen;

    if (scrubIndex >= 0 && travelerData.route_history && travelerData.route_history[scrubIndex]) {
       targetLoc = { lat: travelerData.route_history[scrubIndex].lat, lng: travelerData.route_history[scrubIndex].lng };
       targetTime = travelerData.route_history[scrubIndex].time;
    }

    const initMap = async () => {
      const L = await import("leaflet");

      const customIcon = L.divIcon({
        className: "custom-marker",
        html: `
          <div style="position:relative; width:28px; height:28px;">
            <div style="position:absolute; inset:-10px; background:rgba(59,130,246,0.2); border-radius:50%; animation: marker-pulse 2s ease-in-out infinite;"></div>
            <div style="width:28px; height:28px; background:linear-gradient(135deg, #3b82f6, #2563eb); border-radius:50%; border:3px solid #fff; box-shadow:0 0 12px rgba(59,130,246,0.5); display:flex; align-items:center; justify-content:center;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      if (!leafletMapRef.current) {
        const map = L.map(mapRef.current!, {
          center: [targetLoc.lat, targetLoc.lng],
          zoom: 15,
          zoomControl: false,
        });

        L.control.zoom({ position: "bottomright" }).addTo(map);

        L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
          attribution: '&copy; OSM',
          maxZoom: 20,
        }).addTo(map);

        markerRef.current = L.marker([targetLoc.lat, targetLoc.lng], { icon: customIcon })
          .addTo(map)
          .bindPopup(`<b>${travelerData.email}</b><br/>Time: ${targetTime}`)
          .openPopup();

        shadowCircleRef.current = L.circle([targetLoc.lat, targetLoc.lng], {
          radius: 200,
          color: "#3b82f6",
          fillColor: "#3b82f6",
          fillOpacity: 0.06,
          weight: 1,
        }).addTo(map);

        leafletMapRef.current = map;
      } else {
         const map = leafletMapRef.current;
         map.setView([targetLoc.lat, targetLoc.lng]);
         markerRef.current.setLatLng([targetLoc.lat, targetLoc.lng]).setPopupContent(`<b>${travelerData.email}</b><br/>Time: ${targetTime}`);
         shadowCircleRef.current.setLatLng([targetLoc.lat, targetLoc.lng]);
      }

      // Draw route Polyline
      if (travelerData.route_history && travelerData.route_history.length > 0) {
         const coords = travelerData.route_history.map((pt: any) => [pt.lat, pt.lng]);
         if (routePolylineRef.current) {
            routePolylineRef.current.setLatLngs(coords);
         } else {
            routePolylineRef.current = L.polyline(coords, { color: '#3b82f6', weight: 4, dashArray: '5, 10' }).addTo(leafletMapRef.current);
         }
      }
    };

    initMap();
  }, [travelerData, scrubIndex]);

  // Real live updates (WebSockets)
  useEffect(() => {
    if (!tracking || !guardianCode) return;
    
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWs = () => {
       setWsStatus("connecting");
       const wsUrl = alertsApi.getWebSocketUrl(guardianCode);
       ws = new WebSocket(wsUrl);
       
       ws.onopen = () => setWsStatus("connected");
       ws.onmessage = (event) => {
         try {
           const data = JSON.parse(event.data);
           if (data) setTravelerData(prev => {
              if (scrubIndex !== -1 && prev && data.route_history?.length > prev.route_history?.length) {
                 // Leave scrub index alone, they are reviewing history
              } else {
                 setScrubIndex(-1); // Snaps back to live if they get a fresh update
              }
              return data;
           });
         } catch(e) {}
       };
       ws.onclose = () => {
         setWsStatus("disconnected");
         if (tracking) {
           reconnectTimeout = setTimeout(connectWs, 3000);
         }
       };
       ws.onerror = () => ws?.close();
    };

    connectWs();
    
    return () => {
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [tracking, guardianCode]);

  // Derived scrub info
  const renderTime = scrubIndex >= 0 && travelerData?.route_history ? travelerData.route_history[scrubIndex].time : travelerData?.lastSeen;

  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-50 border-b border-slate-800">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-emerald-400" />
            <span className="font-display font-bold text-lg">
              Tour<span className="text-emerald-400">Guardian</span>
            </span>
            <Badge variant="secondary" className="ml-2">Guardian View</Badge>
          </div>
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              <ArrowLeft className="h-4 w-4 mr-1" />Home
            </Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {!tracking ? (
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <div className="w-20 h-20 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-6">
                <Eye className="h-10 w-10 text-blue-400" />
              </div>
              <h1 className="font-display text-3xl font-bold mb-3">Guardian Tracker</h1>
              <p className="text-muted-foreground">
                Enter the guardian code shared by your traveler to monitor their journey seamlessly over WebSockets.
              </p>
            </div>

            <Card className="glass border-slate-800">
              <CardContent className="p-6">
                <form onSubmit={handleTrack} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="code" className="text-sm text-muted-foreground">
                      <Search className="inline h-3.5 w-3.5 mr-1.5 mb-0.5" />
                      Guardian Access Code
                    </Label>
                    <Input
                      id="code"
                      type="text"
                      placeholder="ENTER CODE"
                      value={guardianCode}
                      onChange={(e) => setGuardianCode(e.target.value.toUpperCase())}
                      className="bg-slate-900/50 border-slate-700 focus:border-blue-500 h-12 text-center text-xl tracking-[0.3em] font-mono uppercase"
                      maxLength={8}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full h-11 bg-blue-500 hover:bg-blue-600 text-white shadow-lg">
                    {loading ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2" /> : <Navigation className="h-4 w-4 mr-2" />}
                    {loading ? "Locating Traveler..." : "Start Reserving"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold">Live Feed</h1>
                <p className="text-sm text-muted-foreground text-blue-400">Monitoring {travelerData?.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={wsStatus === "connected" ? "success" : "destructive"} className="gap-1.5 transition-all">
                  <Wifi className={`h-3 w-3 ${wsStatus === "connected" ? "animate-pulse" : ""}`} />
                  {wsStatus === "connected" ? "Connected (Live)" : wsStatus === "connecting" ? "Reconnecting..." : "Offline"}
                </Badge>
                <Button variant="outline" size="sm" className="border-slate-700" onClick={() => { setTracking(false); setTravelerData(null); setGuardianCode(""); }}>Stop Tracking</Button>
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <Card className="glass border-slate-800 overflow-hidden relative">
                  {scrubIndex !== -1 && (
                     <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[400] bg-black/80 text-amber-400 px-4 py-2 rounded-full border border-amber-500 backdrop-blur font-bold tracking-wide pointer-events-none uppercase text-xs flex items-center shadow-2xl">
                       <Clock className="w-4 h-4 mr-2"/>
                       Historical Replay
                     </div>
                  )}
                  <CardContent className="p-0">
                    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
                    <div ref={mapRef} className="w-full h-[400px] lg:h-[500px]" style={{ background: "hsl(222 47% 8%)" }} />
                  </CardContent>
                </Card>

                {travelerData?.route_history && travelerData.route_history.length > 1 && (
                   <Card className="glass border-slate-800">
                     <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                           <Clock className="h-5 w-5 text-muted-foreground" />
                           <div className="flex-1">
                              <p className="text-xs mb-2 text-muted-foreground font-medium uppercase tracking-wider flex justify-between">
                                 <span>Journey Timeline</span>
                                 {scrubIndex !== -1 && <span className="text-blue-400 cursor-pointer hover:underline" onClick={() => setScrubIndex(-1)}>Snap to Live</span>}
                              </p>
                              <input 
                                 type="range" 
                                 className="w-full h-2 bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-500" 
                                 min="0" 
                                 max={travelerData.route_history.length - 1} 
                                 value={scrubIndex === -1 ? travelerData.route_history.length - 1 : scrubIndex} 
                                 onChange={(e) => setScrubIndex(parseInt(e.target.value, 10))}
                              />
                           </div>
                        </div>
                     </CardContent>
                   </Card>
                )}
              </div>

              <div className="space-y-4">
                <Card className="glass border-slate-800">
                  <CardHeader className="pb-2 text-blue-400"><CardTitle className="text-lg flex items-center gap-2"><User className="h-5 w-5" />Traveler Details</CardTitle></CardHeader>
                  <CardContent className="space-y-4 mt-2">
                    <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Status</span><Badge variant={travelerData?.status?.includes('SOS') ? 'destructive' : 'success'} className="px-3 py-1 font-bold">{travelerData?.status?.toUpperCase()}</Badge></div>
                    <Separator className="bg-slate-800" />
                    <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Safety Score</span><span className="text-2xl font-bold text-emerald-400 font-display">{travelerData?.safetyScore}</span></div>
                    <Separator className="bg-slate-800" />
                    <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Battery Status</span><div className="flex items-center gap-2"><div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden"><div className="h-full rounded-full bg-emerald-400 transition-all duration-1000" style={{ width: `${travelerData?.battery ?? 0}%` }} /></div><span className="text-sm font-mono">{Math.round(travelerData?.battery ?? 0)}%</span></div></div>
                    <Separator className="bg-slate-800" />
                    <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Scrub Timestamp</span><span className="text-sm font-mono flex items-center gap-1.5"><Clock className="h-3 w-3" />{renderTime}</span></div>
                  </CardContent>
                </Card>
                {travelerData?.status?.includes('SOS') && (
                  <Card className="glass border-red-500/50 bg-red-500/5">
                    <CardContent className="p-4"><p className="text-xs text-red-400 font-medium">⚠️ User has triggered an SOS! Try contacting them or the local authorities immediately!</p></CardContent>
                  </Card>
                )}

                {travelerData?.alerts_history && travelerData.alerts_history.length > 0 && (
                <Card className="glass border-slate-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                        <AlertOctagon className="h-4 w-4 text-orange-400" /> Alerts History
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 pt-0">
                    {travelerData.alerts_history.slice().reverse().map((alert: any, i: number) => (
                        <div key={i} className={`p-3 rounded-lg border bg-opacity-10 flex flex-col gap-1 ${
                          alert.type === 'battery' ? 'bg-amber-500/10 border-amber-500/20' :
                          alert.type === 'violent' ? 'bg-purple-500/10 border-purple-500/20' :
                          alert.type === 'weather' ? 'bg-cyan-500/10 border-cyan-500/20' :
                          'bg-red-500/10 border-red-500/20'
                        }`}>
                          <div className="flex items-center justify-between">
                              <span className={`text-xs font-bold uppercase ${
                                alert.type === 'battery' ? 'text-amber-400' :
                                alert.type === 'violent' ? 'text-purple-400' :
                                alert.type === 'weather' ? 'text-cyan-400' :
                                'text-red-400'
                              }`}>
                                {alert.type === 'battery' && <BatteryLow className="inline h-3 w-3 mr-1 mb-0.5"/>}
                                {alert.type === 'violent' && <Activity className="inline h-3 w-3 mr-1 mb-0.5"/>}
                                {alert.type === 'weather' && <CloudLightning className="inline h-3 w-3 mr-1 mb-0.5"/>}
                                {alert.type === 'manual' && <AlertTriangle className="inline h-3 w-3 mr-1 mb-0.5"/>}
                                {alert.type}
                              </span>
                              <span className="text-[10px] text-muted-foreground">{alert.time}</span>
                          </div>
                          <p className="text-xs text-slate-300 font-semibold">{alert.title}</p>
                          {alert.data?.condition && <p className="text-xs text-slate-400">{alert.data.condition}</p>}
                        </div>
                    ))}
                  </CardContent>
                </Card>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

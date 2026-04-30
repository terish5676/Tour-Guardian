import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { alertsApi } from "@/lib/api";
import { saveOfflineLocation, getOfflineLocations, clearOfflineLocations } from "@/lib/offlineSync";
import { toast } from "sonner";
import {
  Shield, MapPin, Bell, Battery, BatteryFull, BatteryLow, BatteryMedium, Wifi,
  Copy, LogOut, AlertTriangle, CheckCircle2, Navigation, Clock, Phone, Mic, Volume2, Timer, Search, CloudLightning, Activity, AlertOctagon, CloudSun
} from "lucide-react";

interface LocationData { lat: number; lng: number; accuracy: number; timestamp: number; }
type AlertType = "manual" | "battery" | "violent" | "weather";
interface RecentAlertItem { type: AlertType; time: string; desc: string; }

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const routePolylineRef = useRef<any>(null);
  const destinationMarkerRef = useRef<any>(null);

  const [location, setLocation] = useState<LocationData | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [battery, setBattery] = useState(85);
  const [sosTriggered, setSosTriggered] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [recentAlerts, setRecentAlerts] = useState<RecentAlertItem[]>([]);
  const [currentWeather, setCurrentWeather] = useState<any>(null);

  useEffect(() => {
     // Start background audio on first interaction
     const playBgAudio = () => {
       const audio = document.getElementById('bg-audio') as HTMLAudioElement;
       if (audio) {
         audio.volume = 0.01;
         audio.play().catch(()=>{});
       }
     };
     document.addEventListener('click', playBgAudio, { once: true });
     document.addEventListener('touchstart', playBgAudio, { once: true });
     return () => {
       document.removeEventListener('click', playBgAudio);
       document.removeEventListener('touchstart', playBgAudio);
     };
  }, []);

  const [etaInput, setEtaInput] = useState("");
  const [etaTarget, setEtaTarget] = useState<number | null>(null);
  const [destination, setDestination] = useState<{lat: number, lng: number} | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");

  const wakeLockRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  
  // Refs for callbacks
  const locationRef = useRef(location);
  useEffect(() => { locationRef.current = location }, [location]);
  const batteryRef = useRef(battery);
  useEffect(() => { batteryRef.current = battery }, [battery]);
  const sosTriggeredRef = useRef(sosTriggered);
  useEffect(() => { sosTriggeredRef.current = sosTriggered }, [sosTriggered]);
  const destinationRef = useRef(destination);
  useEffect(() => { destinationRef.current = destination }, [destination]);
  const etaTargetRef = useRef(etaTarget);
  useEffect(() => { etaTargetRef.current = etaTarget }, [etaTarget]);
  const lastTriggerTime = useRef(0);

  // Haversine Distance
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; 
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; 
  };

  const triggerSafeSOS = useCallback(async (type: AlertType = "manual", data: any = {}) => {
    if (!user || !locationRef.current || sosLoading) return;
    
    // Throttle triggers to once every 5 seconds to prevent backend spam, but allow unlimited triggers
    const now = Date.now();
    if (now - lastTriggerTime.current < 5000) return;
    lastTriggerTime.current = now;

    setSosLoading(true);
    try {
      await alertsApi.triggerSos({
        userEmail: user.email,
        ecEmail: user.ecEmail,
        location: { lat: locationRef.current.lat, lng: locationRef.current.lng },
        batteryScore: Math.round(batteryRef.current),
        alertType: type,
        alertData: data
      });
      setSosTriggered(true);
      
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      let desc = "Manual distress signal activated.";
      if (type === "battery") desc = "Critical battery auto-alert.";
      if (type === "violent") desc = "Crash/Impact detected.";
      if (type === "weather") desc = `Severe weather: ${data.condition || 'Unknown'}`;
      
      setRecentAlerts(prev => [{type, time: timeStr, desc}, ...prev].slice(0, 5));

      toast.error(`${type.toUpperCase()} alert sent`, {
        description: `Emergency alert sent to ${user.ecEmail}.`,
        duration: 10000,
      });

      // Auto-reset UI after 10 seconds for unlimited testing
      setTimeout(() => setSosTriggered(false), 10000);
    } catch (err: any) {
      toast.error("Failed to send SOS", { description: err.message });
    } finally {
      setSosLoading(false);
    }
  }, [user]);

  const handleSOS = async () => {
    // Request motion permission for iOS
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
      try {
        await (DeviceMotionEvent as any).requestPermission();
      } catch (e) {
        console.error("Motion permission error", e);
      }
    }
    triggerSafeSOS("manual");
  };

  const routeToDestination = async (lat: number, lng: number) => {
      if (!locationRef.current || !leafletMapRef.current) return;
      const map = leafletMapRef.current;
      const loadToast = toast.loading("Routing destination...");
      try {
         const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${locationRef.current.lng},${locationRef.current.lat};${lng},${lat}?overview=full&geometries=geojson`);
         const data = await res.json();
         
         if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const expectedMins = Math.ceil(route.duration / 60);

            if (routePolylineRef.current) map.removeLayer(routePolylineRef.current);
            const L = await import("leaflet");
            const coords = route.geometry.coordinates.map((c: any) => [c[1], c[0]]);
            routePolylineRef.current = L.polyline(coords, { color: '#eab308', weight: 4 }).addTo(map); 
            
            if (destinationMarkerRef.current) map.removeLayer(destinationMarkerRef.current);
            const destIcon = L.divIcon({ className: "custom-dest", html: `<div style="background:#eab308;width:16px;height:16px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 10px rgba(234, 179, 8, 0.8);"></div>`, iconSize: [16,16]});
            destinationMarkerRef.current = L.marker([lat, lng], {icon: destIcon}).addTo(map);
            
            map.fitBounds(routePolylineRef.current.getBounds(), { padding: [50, 50] });

            setDestination({lat, lng});
            const buffer = 15; // 15 mins
            setEtaTarget(Date.now() + (expectedMins + buffer) * 60000);
            setEtaInput(expectedMins + " mins (+15m buffer)");
            toast.success(`Tracking started! Expected: ${expectedMins}m + ${buffer}m buffer. Auto-SOS armed.`, { id: loadToast });
         } else {
            toast.error("No driving route found.", { id: loadToast });
         }
      } catch(err) {
         toast.error("Failed to map route", { id: loadToast });
      }
  };

  const handleSearchDestination = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!searchInput.trim()) return;

     // Request motion permission for iOS
     if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
       try {
         await (DeviceMotionEvent as any).requestPermission();
       } catch (e) {}
     }

     setIsSearching(true);
     try {
       const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchInput)}`);
       const data = await res.json();
       if (data && data.length > 0) {
           const lat = parseFloat(data[0].lat);
           const lon = parseFloat(data[0].lon);
           await routeToDestination(lat, lon);
           setSearchInput("");
       } else {
           toast.error("Destination not found. Try a different search term.");
       }
     } catch (err) {
       toast.error("Failed to search destination.");
     } finally {
       setIsSearching(false);
     }
  };

  // Keep screen awake
  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        setWakeLockActive(true);
        wakeLockRef.current.addEventListener('release', () => setWakeLockActive(false));
      }
    } catch (err) { console.error("Wake Lock error", err); }
  };

  useEffect(() => {
    requestWakeLock();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !wakeLockActive) requestWakeLock();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLockRef.current) wakeLockRef.current.release();
    };
  }, [wakeLockActive]);

  // Read Battery natively
  useEffect(() => {
    let batteryObj: any = null;
    const updateBattery = () => {
      if (batteryObj) {
         setBattery(batteryObj.level * 100);
         // If battery critically low + not charging => trigger SOS
         if (batteryObj.level <= 0.10 && !batteryObj.charging) {
             triggerSafeSOS("battery");
             toast.error("Battery critically low! Automatic SOS triggered.");
         }
      }
    };
    if ('getBattery' in navigator) {
       (navigator as any).getBattery().then((b: any) => {
          batteryObj = b;
          updateBattery();
          b.addEventListener('levelchange', updateBattery);
          b.addEventListener('chargingchange', updateBattery);
       });
    } else {
       const interval = setInterval(() => setBattery((prev) => Math.max(5, prev - Math.random() * 0.5)), 60000);
       return () => clearInterval(interval);
    }
    return () => {
       if (batteryObj) {
          batteryObj.removeEventListener('levelchange', updateBattery);
          batteryObj.removeEventListener('chargingchange', updateBattery);
       }
    };
  }, [triggerSafeSOS]);

  // Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.lang = 'en-US';
      recognition.onstart = () => setMicActive(true);
      recognition.onend = () => {
        setMicActive(false);
        if (user) { 
           setTimeout(() => { try { recognition.start(); } catch(e) {} }, 1000); 
        }
      };
      recognition.onerror = (e: any) => {
        console.warn("Speech error", e.error);
        try { recognition.stop(); } catch(err) {} 
      };
      recognition.onresult = (event: any) => {
        let fullTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          fullTranscript += event.results[i][0].transcript;
        }
        const cleaned = fullTranscript.trim().toLowerCase();
        if (cleaned) {
           setLastTranscript(cleaned);
           if (cleaned.includes("help") || cleaned.includes("emergency")) triggerSafeSOS("manual");
        }
      };
      
      // Request explicit permissions first to unblock Mobile Browsers
      navigator.mediaDevices.getUserMedia({ audio: true }).then(() => {
        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch (e) { console.error("Speech Rec Start Error", e); }
      }).catch(err => {
         console.warn("Microphone denied", err);
         toast.error("Mic permission denied. Voice SOS disabled.");
      });

      return () => {
        recognition.onend = null;
        recognition.onerror = null;
        try { recognition.stop(); } catch(e) {}
      };
    }
  }, [user, triggerSafeSOS]);

  // Periodic ETA checks
  useEffect(() => {
    const interval = setInterval(() => {
      if (etaTargetRef.current) {
        if (Date.now() > etaTargetRef.current) {
          triggerSafeSOS("manual", { reason: "ETA Exceeded" });
          toast.error("ETA Exceeded – Auto SOS Triggered!");
        }
      }
    }, 10000);

    const voiceInterval = setInterval(() => {
       if ('speechSynthesis' in window && etaTargetRef.current) {
          window.speechSynthesis.speak(new SpeechSynthesisUtterance("Tour Guardian safety check. Are you driving safely? Please confirm if you need help."));
       }
    }, 120000);

    return () => {
      clearInterval(interval);
      clearInterval(voiceInterval);
    };
  }, [triggerSafeSOS]);

  // Live Location sync (24/7 continuous monitoring) & Offline Sync
  useEffect(() => {
    const syncInterval = setInterval(async () => {
      if (locationRef.current && user && !sosTriggeredRef.current) {
        if (navigator.onLine) {
          try {
            await alertsApi.updateLocation({
              userEmail: user.email,
              location: { lat: locationRef.current.lat, lng: locationRef.current.lng },
              batteryScore: Math.round(batteryRef.current)
            });
            
            // Sync offline locations if any
            const offlineLocs = await getOfflineLocations();
            if (offlineLocs.length > 0) {
              await alertsApi.updateLocationBulk({
                userEmail: user.email,
                locations: offlineLocs,
                batteryScore: Math.round(batteryRef.current)
              });
              await clearOfflineLocations(offlineLocs.map(l => l.id));
              toast.success(`Synced ${offlineLocs.length} offline location points.`);
            }
          } catch(e) {}
        } else {
           // Queue offline locations
           const now = new Date();
           let hours = now.getHours();
           const ampm = hours >= 12 ? 'PM' : 'AM';
           hours = hours % 12;
           hours = hours ? hours : 12; 
           const mins = now.getMinutes().toString().padStart(2, '0');
           const secs = now.getSeconds().toString().padStart(2, '0');
           const current_time = `${hours.toString().padStart(2, '0')}:${mins}:${secs} ${ampm}`;
           await saveOfflineLocation({ lat: locationRef.current.lat, lng: locationRef.current.lng }, current_time);
        }
      }
    }, 10000);
    return () => clearInterval(syncInterval);
  }, [user]);

  // Crash / Fall Detection
  useEffect(() => {
    let crashTimeout: NodeJS.Timeout | null = null;
    const handleDeviceMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      
      const gForce = Math.sqrt(
        (acc.x || 0) ** 2 + 
        (acc.y || 0) ** 2 + 
        (acc.z || 0) ** 2
      ) / 9.81;

      // Detect massive G-force spike (e.g., > 3 Gs for a fall/crash)
      if (gForce > 3.0) {
        if (crashTimeout) return; // already counting down
        
        toast.warning("Violent impact detected! SOS auto-triggering in 10s.", {
           duration: 10000,
           action: {
              label: "Cancel SOS",
              onClick: () => {
                 if (crashTimeout) clearTimeout(crashTimeout);
                 crashTimeout = null;
                 toast.success("SOS cancelled.");
              }
           }
        });

        crashTimeout = setTimeout(() => {
           triggerSafeSOS("violent");
           toast.error("Crash SOS auto-triggered!");
           crashTimeout = null;
        }, 10000);
      }
    };
    
    window.addEventListener('devicemotion', handleDeviceMotion);
    return () => {
      window.removeEventListener('devicemotion', handleDeviceMotion);
      if (crashTimeout) clearTimeout(crashTimeout);
    };
  }, [triggerSafeSOS]);

  // Weather API Polling (OpenWeather API)
  useEffect(() => {
    if (!user) return;
    const checkWeather = async () => {
      if (!locationRef.current) return;
      try {
        const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY;
        const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${locationRef.current.lat}&lon=${locationRef.current.lng}&appid=${apiKey}&units=metric`);
        const data = await res.json();
        
        if (data.main) {
          const weatherData = {
            temp_c: data.main.temp,
            condition: { text: data.weather[0].main },
            humidity: data.main.humidity,
            wind_kph: data.wind.speed * 3.6
          };
          setCurrentWeather(weatherData);

          const condition = data.weather[0].main.toLowerCase();
          const temp = data.main.temp;
          const windSpeedKph = data.wind.speed * 3.6;

          // Rain/Storm -> Travel Alert
          if (["rain", "thunderstorm", "drizzle", "snow"].some(c => condition.includes(c))) {
            triggerSafeSOS("weather", { condition: data.weather[0].main, type: "Travel Alert" });
            toast.error(`Weather Alert: ${data.weather[0].main}. Stay cautious!`);
          }
          // Temp > 40°C -> Heat Alert
          else if (temp > 40) {
            triggerSafeSOS("weather", { condition: `Extreme Heat: ${temp}°C`, type: "Heat Alert" });
            toast.error(`Heat Alert: Temperature is ${temp}°C. Stay hydrated!`);
          }
          // Wind > 50 km/h -> Risk Alert
          else if (windSpeedKph > 50) {
            triggerSafeSOS("weather", { condition: `High Winds: ${windSpeedKph.toFixed(1)} km/h`, type: "Risk Alert" });
            toast.error(`Risk Alert: High winds detected (${windSpeedKph.toFixed(1)} km/h).`);
          }
        }
      } catch (e) {
        console.error("Weather fetch error:", e);
      }
    };
    const weatherInterval = setInterval(checkWeather, 15 * 60 * 1000); // 15 mins
    const initialTimeout = setTimeout(checkWeather, 5000); 
    return () => { clearInterval(weatherInterval); clearTimeout(initialTimeout); };
  }, [user, triggerSafeSOS]);

  // GPS Tracking Loop
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLocation({ lat, lng, accuracy: position.coords.accuracy, timestamp: position.timestamp });
        setLocationError(null);
        setLastUpdated(new Date());

        // Continuous Distance Validation
        if (destinationRef.current && etaTargetRef.current) {
            const dist = getDistance(lat, lng, destinationRef.current.lat, destinationRef.current.lng);
            if (dist <= 100) {  // Within 100 meters
               toast.success("You've safely reached your destination! ETA tracking successfully stopped.", { duration: 10000 });
               setEtaTarget(null);
               setDestination(null);
               if (routePolylineRef.current && leafletMapRef.current) {
                  leafletMapRef.current.removeLayer(routePolylineRef.current);
                  routePolylineRef.current = null;
               }
               if (destinationMarkerRef.current && leafletMapRef.current) {
                  leafletMapRef.current.removeLayer(destinationMarkerRef.current);
                  destinationMarkerRef.current = null;
               }
            }
        }
      },
      (error) => {
        setLocation({ lat: 17.385, lng: 78.4867, accuracy: 100, timestamp: Date.now() });
        setLocationError("Using approximate location (GPS permission denied)");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Map Init
  useEffect(() => {
    if (!mapRef.current || !location) return;
    if (leafletMapRef.current) {
      leafletMapRef.current.setView([location.lat, location.lng], 15);
      if (markerRef.current) markerRef.current.setLatLng([location.lat, location.lng]);
      return;
    }

    const initMap = async () => {
      const L = await import("leaflet");
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current!, { center: [location.lat, location.lng], zoom: 15, zoomControl: false });
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", { maxZoom: 20 }).addTo(map);

      // Map Click Binding -> Draw Route & Calculate ETA
      map.on('click', async (e: any) => {
         const { lat, lng } = e.latlng;
         await routeToDestination(lat, lng);
      });

      const customIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="position:relative; width:24px; height:24px;">
                 <div style="position:absolute; inset:-8px; background:rgba(16,185,129,0.2); border-radius:50%; animation: marker-pulse 2s ease-in-out infinite;"></div>
                 <div style="width:24px; height:24px; background:linear-gradient(135deg, #10b981, #059669); border-radius:50%; border:3px solid #fff; box-shadow:0 0 12px rgba(16,185,129,0.5);"></div>
               </div>`,
        iconSize: [24, 24], iconAnchor: [12, 12],
      });
      const marker = L.marker([location.lat, location.lng], { icon: customIcon }).addTo(map);
      L.circle([location.lat, location.lng], { radius: location.accuracy, color: "#10b981", fillColor: "#10b981", fillOpacity: 0.08, weight: 1 }).addTo(map);

      leafletMapRef.current = map;
      markerRef.current = marker;
    };
    initMap();
  }, [location, setDestination, setEtaTarget, setEtaInput]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => { window.removeEventListener("online", handleOnline); window.removeEventListener("offline", handleOffline); };
  }, []);

  const copyGuardianCode = () => {
    if (user?.guardianCode) {
      navigator.clipboard.writeText(user.guardianCode);
      toast.success("Guardian code copied!");
    }
  };

  const handleLogout = () => { logout(); navigate("/"); };

  if (!user) { navigate("/login"); return null; }

  const safetyScore = Math.min(100, Math.round((battery * 0.4) + (location ? 40 : 0) + (isOnline ? 20 : 0)));
  const getSafetyColor = () => safetyScore >= 80 ? "text-emerald-400" : safetyScore >= 50 ? "text-amber-400" : "text-red-400";
  const getSafetyLabel = () => safetyScore >= 80 ? "Safe" : safetyScore >= 50 ? "Moderate" : "At Risk";
  const getBatteryIcon = () => battery >= 70 ? <BatteryFull className="h-5 w-5 text-emerald-400" /> : battery >= 30 ? <BatteryMedium className="h-5 w-5 text-amber-400" /> : <BatteryLow className="h-5 w-5 text-red-400" />;

  const clearEta = () => {
     setEtaTarget(null);
     setDestination(null);
     setEtaInput("");
     if (routePolylineRef.current && leafletMapRef.current) {
        leafletMapRef.current.removeLayer(routePolylineRef.current);
        routePolylineRef.current = null;
     }
     if (destinationMarkerRef.current && leafletMapRef.current) {
        leafletMapRef.current.removeLayer(destinationMarkerRef.current);
        destinationMarkerRef.current = null;
     }
     toast.success("Safe Arrival confirmed! Tracking stopped.");
  };

  const renderAlertCard = (alert: RecentAlertItem, index: number) => {
    if (alert.type === "battery") {
      return (
        <div key={index} className="rounded-xl border border-amber-500/30 bg-slate-950 overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-amber-500/10 border-b border-amber-500/20">
            <span className="text-[11px] font-bold uppercase tracking-wide text-amber-300 flex items-center">
              <BatteryLow className="h-3.5 w-3.5 mr-1.5" /> Battery Alert
            </span>
            <span className="text-[10px] text-amber-100/80">{alert.time}</span>
          </div>
          <div className="p-3">
            <p className="text-xs text-slate-300">{alert.desc}</p>
          </div>
        </div>
      );
    }

    if (alert.type === "violent") {
      return (
        <div key={index} className="rounded-xl border border-violet-500/30 bg-gradient-to-br from-violet-950/30 to-slate-950 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-violet-300 flex items-center">
              <Activity className="h-3.5 w-3.5 mr-1.5" /> Violent Trigger
            </span>
            <span className="text-[10px] text-violet-100/80">{alert.time}</span>
          </div>
          <div className="rounded-lg border border-violet-400/20 bg-violet-500/10 px-2.5 py-2">
            <p className="text-xs text-violet-100">{alert.desc}</p>
          </div>
        </div>
      );
    }

    if (alert.type === "weather") {
      return (
        <div key={index} className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wide text-cyan-300 flex items-center">
              <CloudLightning className="h-3.5 w-3.5 mr-1.5" /> Weather Alert
            </span>
            <span className="text-[10px] text-cyan-100/80">{alert.time}</span>
          </div>
          <Separator className="my-2 bg-cyan-500/20" />
          <p className="text-xs text-cyan-50">{alert.desc}</p>
        </div>
      );
    }

    return (
      <div key={index} className="rounded-xl border border-red-500/35 bg-red-500/10 p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wide text-red-300 flex items-center">
            <AlertTriangle className="h-3.5 w-3.5 mr-1.5" /> Manual SOS
          </span>
          <span className="text-[10px] text-red-100/80">{alert.time}</span>
        </div>
        <p className="text-xs text-red-100">{alert.desc}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-50 border-b border-slate-800">
        <div className="w-full max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <Shield className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-400" />
            <span className="font-display font-bold text-base sm:text-lg">Tour<span className="text-emerald-400">Guardian</span></span>
            {wakeLockActive && <Badge variant="outline" className="hidden md:inline-flex border-slate-700 bg-slate-800/50"><Shield className="h-3 w-3 mr-1 text-slate-400" /><span className="text-xs text-slate-400">Awake</span></Badge>}
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {micActive && (
               <div className="flex items-center bg-slate-800/50 px-2 sm:px-3 py-1 rounded-full border border-slate-700" title="Voice monitoring active">
                  <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse mr-1.5 sm:mr-2" />
                  <Mic className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 mr-1.5 sm:mr-2" />
                  <span className="text-[10px] sm:text-xs text-slate-400 max-w-[40px] sm:max-w-[100px] truncate">{lastTranscript || "..."}</span>
               </div>
            )}
            <Badge variant={isOnline ? "success" : "destructive"} className="gap-1.5 hidden sm:inline-flex text-[10px] sm:text-xs px-2 py-0 h-5 sm:h-6"><Wifi className="h-3 w-3" />{isOnline ? "Online" : "Offline"}</Badge>
            <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-10 sm:w-10" onClick={handleLogout} title="Logout"><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-col md:flex-row gap-6">
          <Card className="flex-1 glass border-slate-800">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Welcome back</p>
                  <h1 className="text-lg sm:text-xl font-bold font-display truncate max-w-[150px] sm:max-w-none">{user.email}</h1>
                  <p className="text-xs text-muted-foreground mt-1">Emergency Contact: {user.ecEmail}</p>
                </div>
                <div className="text-right">
                  <div className={`text-4xl font-bold font-display ${getSafetyColor()}`}>{safetyScore}</div>
                  <Badge variant={safetyScore >= 80 ? "success" : safetyScore >= 50 ? "warning" : "destructive"}>{getSafetyLabel()}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="md:w-72 glass border-slate-800">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground mb-2">Your Guardian Code</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-slate-900 px-4 py-2.5 rounded-lg text-lg font-mono font-bold text-emerald-400 tracking-wider text-center">{user.guardianCode}</code>
                <Button size="icon" variant="outline" className="border-slate-700 hover:border-emerald-500" onClick={copyGuardianCode} title="Copy"><Copy className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="glass border-slate-800">
             <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-center gap-4 justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                      <Timer className="h-5 w-5 text-orange-400" />
                   </div>
                   <div>
                      <p className="text-sm font-medium">Smart Journey Tracking</p>
                      <p className="text-xs text-muted-foreground">
                         {etaTarget 
                            ? `Destination locked! Automatic SOS arms tracking ${etaInput}.` 
                            : "Click anywhere on the map below to select a destination routing."}
                      </p>
                   </div>
                </div>
                {etaTarget ? (
                   <Button onClick={clearEta} variant="outline" className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 shrink-0">
                      <CheckCircle2 className="h-4 w-4 mr-2" /> Arrived Safely
                   </Button>
                ) : (
                   <form onSubmit={handleSearchDestination} className="flex gap-2 w-full sm:w-auto">
                      <Input
                         type="text"
                         placeholder="Search destination..."
                         className="w-full sm:w-56 bg-slate-900/50"
                         value={searchInput}
                         onChange={(e) => setSearchInput(e.target.value)}
                         disabled={isSearching}
                      />
                      <Button type="submit" variant="secondary" disabled={isSearching}>
                         {isSearching ? <div className="animate-spin h-4 w-4 border-2 border-slate-400 border-t-transparent rounded-full" /> : <Search className="h-4 w-4" />}
                      </Button>
                   </form>
                )}
             </CardContent>
        </Card>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="glass border-slate-800 overflow-hidden relative">
              <div className="absolute top-4 left-4 z-[400] bg-black/60 backdrop-blur text-xs px-3 py-1.5 rounded-full border border-slate-700 text-white shadow-xl pointer-events-none">
                 Current GPS Activity Tracker
              </div>
              <CardContent className="p-0 border-0">
                <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
                <div ref={mapRef} className="w-full h-[400px] lg:h-[500px]" style={{ background: "hsl(222 47% 8%)", cursor: 'crosshair' }} />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className={`glass border-slate-800 ${sosTriggered ? "border-red-500/50" : ""}`}>
              <CardContent className="p-6 text-center">
                <h3 className="text-sm font-medium text-muted-foreground mb-4">Emergency SOS</h3>
                <div className="relative inline-flex">
                  {sosTriggered && (<><div className="absolute inset-0 rounded-full bg-red-500/20 pulse-ring" /><div className="absolute inset-0 rounded-full bg-red-500/10 pulse-ring" style={{ animationDelay: "0.5s" }} /></>)}
                  <Button onClick={handleSOS} disabled={sosLoading || sosTriggered} className={`w-28 h-28 rounded-full text-xl font-bold transition-all duration-300 ${sosTriggered ? "bg-red-600 text-white glow-red" : "bg-red-500 hover:bg-red-600 text-white shadow-xl shadow-red-500/30 hover:scale-105"}`}>
                    {sosLoading ? <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full" /> : sosTriggered ? <div className="flex flex-col items-center"><CheckCircle2 className="h-8 w-8 mb-1" /><span className="text-xs text-center mt-1">SENT &<br/>SYNCING</span></div> : <div className="flex flex-col items-center"><AlertTriangle className="h-8 w-8 mb-1" /><span>SOS</span></div>}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-4">{sosTriggered ? `Live tracking sent to ${user.ecEmail}` : "Instantly trigger alerts manually."}</p>
                {sosTriggered && (
                   <Button variant="outline" size="sm" className="mt-4 border-slate-700 hover:border-emerald-500 w-full text-emerald-400" onClick={() => setSosTriggered(false)}>
                      Reset & Re-arm SOS
                   </Button>
                )}
              </CardContent>
            </Card>

            <Card className="glass border-slate-800">
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center"><MapPin className="h-5 w-5 text-emerald-400" /></div>
                    <div><p className="text-sm font-medium">Location</p><p className="text-xs text-muted-foreground">{location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : "Acquiring..."}</p></div>
                  </div>
                  <Badge variant={location ? "success" : "warning"}>{location ? "Active" : "Pending"}</Badge>
                </div>
                <Separator className="bg-slate-800" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">{getBatteryIcon()}</div>
                    <div><p className="text-sm font-medium">Battery Level</p><p className="text-xs text-muted-foreground">{Math.round(battery)}%</p></div>
                  </div>
                  <div className="w-20 h-2 bg-slate-800 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all duration-1000 ${battery >= 70 ? "bg-emerald-400" : battery >= 30 ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${battery}%` }} /></div>
                </div>
                <Separator className="bg-slate-800" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center"><CloudSun className="h-5 w-5 text-cyan-400" /></div>
                     <div>
                       <p className="text-sm font-medium">Weather</p>
                       <p className="text-xs text-muted-foreground truncate">
                         {currentWeather ? `${currentWeather.condition?.text}` : "Acquiring..."}
                       </p>
                       {currentWeather && (
                         <p className="text-[10px] text-muted-foreground opacity-70 whitespace-nowrap">
                           {Math.round(currentWeather.temp_c)}°C | H: {currentWeather.humidity}% | W: {Math.round(currentWeather.wind_kph)}k
                         </p>
                       )}
                     </div>
                  </div>
                  <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/5">
                    {currentWeather ? `${Math.round(currentWeather.temp_c)}°C` : "--"}
                  </Badge>
                </div>
                <Separator className="bg-slate-800" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center"><Phone className="h-5 w-5 text-violet-400" /></div>
                     <div><p className="text-sm font-medium">Guardian</p><p className="text-xs text-muted-foreground truncate max-w-[120px]">{user.ecEmail}</p></div>
                  </div>
                  <Badge variant="success">Linked</Badge>
                </div>
              </CardContent>
            </Card>

            {recentAlerts.length > 0 && (
            <Card className="glass border-slate-800">
               <CardHeader className="pb-2">
                 <CardTitle className="text-sm flex items-center gap-2">
                    <AlertOctagon className="h-4 w-4 text-orange-400" /> Recent Alerts
                 </CardTitle>
               </CardHeader>
               <CardContent className="space-y-3 pt-0">
                 {recentAlerts.map((alert, i) => renderAlertCard(alert, i))}
               </CardContent>
            </Card>
            )}
          </div>
        </div>
      </main>

      {/* Silent audio trick to force background execution without sleep */}
      <audio id="bg-audio" src="data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA" loop playsInline style={{ display: 'none' }} />
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, Bus, Clock, StopCircle, RefreshCw, User, Users, Map as MapIcon, Database, Zap, PlayCircle, AlertTriangle, Info } from 'lucide-react';
import { supabase } from '../../services/supabaseService';
import { TransportRoute } from '../../types';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default Leaflet marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Bus Icon (Premium Animated SVG)
const busIcon = L.divIcon({
    html: `<div class="bg-blue-600 p-2 rounded-full border-2 border-white shadow-xl animate-bounce-slow">
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2" /><path d="M16 22H8c-1.1 0-2-.9-2-2V7c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2v13c0 1.1-.9 2-2 2Z" /><path d="M12 18h.01" /><path d="M12 11h.01" /><path d="M12 14h.01" /><path d="M12 14h.01" /><path d="M12 17h.01" /><path d="M8 10h8" /><path d="M8 13h8" /></svg>
           </div>`,
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
});

// GPS Signal Quality Levels
type SignalQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'searching';

const getSignalInfo = (accuracy: number | null): { quality: SignalQuality; color: string; bars: number; label: string } => {
    if (accuracy === null) return { quality: 'searching', color: 'text-slate-400', bars: 0, label: 'Searching...' };
    if (accuracy < 20) return { quality: 'excellent', color: 'text-green-500', bars: 4, label: 'Excellent' };
    if (accuracy < 50) return { quality: 'good', color: 'text-green-400', bars: 3, label: 'Good' };
    if (accuracy < 100) return { quality: 'fair', color: 'text-yellow-500', bars: 2, label: 'Fair' };
    return { quality: 'poor', color: 'text-red-500', bars: 1, label: 'Poor' };
};

// Signal Strength Bars Component
const SignalBars = ({ bars, color }: { bars: number; color: string }) => (
    <div className="flex items-end gap-0.5 h-4">
        {[1, 2, 3, 4].map((level) => (
            <div
                key={level}
                className={`w-1.5 rounded-sm transition-all ${level <= bars ? color.replace('text-', 'bg-') : 'bg-slate-300'
                    }`}
                style={{ height: `${level * 4}px` }}
            />
        ))}
    </div>
);

// Component to smoothly recenter map on driver position
const FollowDriver = ({ lat, lng, accuracy }: { lat: number; lng: number; accuracy: number }) => {
    const map = useMap();
    useEffect(() => {
        if (lat && lng) {
            map.setView([lat, lng], map.getZoom(), { animate: true });
        }
    }, [lat, lng, map]);
    return null;
};

export const DriverDashboard = () => {
    const [routes, setRoutes] = useState<TransportRoute[]>([]);
    const [selectedRouteId, setSelectedRouteId] = useState('');
    const [isDriving, setIsDriving] = useState(false);
    const [location, setLocation] = useState<{ lat: number, lng: number, speed: number, accuracy: number } | null>(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [warningMsg, setWarningMsg] = useState('');
    const [signalQuality, setSignalQuality] = useState<SignalQuality>('searching');
    const [isAcquiring, setIsAcquiring] = useState(false);
    const [acquireTime, setAcquireTime] = useState(0);
    const [showMap, setShowMap] = useState(true);
    const [passengers, setPassengers] = useState<any[]>([]);

    const watchId = useRef<number | null>(null);
    const positionHistory = useRef<{ lat: number; lng: number; accuracy: number; timestamp: number }[]>([]);
    const acquireTimer = useRef<NodeJS.Timeout | null>(null);
    const broadcastTimer = useRef<NodeJS.Timeout | null>(null);
    const latestLocRef = useRef<{ lat: number; lng: number; speed: number; heading: number; accuracy: number } | null>(null);

    // Accuracy thresholds (in meters)
    const ACCURACY_THRESHOLDS = {
        EXCELLENT: 20,
        GOOD: 50,
        FAIR: 100,
        REJECT: 1000
    };

    useEffect(() => {
        fetchRoutes();
        return () => {
            stopTracking();
            if (acquireTimer.current) clearInterval(acquireTimer.current);
            if (broadcastTimer.current) clearInterval(broadcastTimer.current);
        };
    }, []);

    const fetchRoutes = async () => {
        const { data } = await supabase.from('transport_routes').select('*');
        if (data) setRoutes(data);
    };

    const fetchPassengers = async (routeId: string) => {
        if (!routeId) {
            setPassengers([]);
            return;
        }
        const { data, error } = await supabase
            .from('profiles')
            .select('id, name, role, email')
            .eq('transport_route_id', routeId);

        if (!error && data) {
            setPassengers(data);
        }
    };

    useEffect(() => {
        fetchPassengers(selectedRouteId);
    }, [selectedRouteId]);

    const [lastBroadcast, setLastBroadcast] = useState<Date | null>(null);
    const [isRefreshingRoutes, setIsRefreshingRoutes] = useState(false);
    const [persistentDbId, setPersistentDbId] = useState<string | null>(null);

    // Broadcast location to Supabase (Throttled call)
    const broadcastLocation = async () => {
        if (!selectedRouteId || !latestLocRef.current) return;

        try {
            const { lat, lng, speed, heading, accuracy } = latestLocRef.current;

            // Determine physical status based on speed (threshold: 0.5 m/s ≈ 1.8 km/h)
            let currentStatus = (speed && speed > 0.5) ? 'MOVING' : 'STOPPED';

            // Override with APPROXIMATE if accuracy is poor
            if (accuracy > ACCURACY_THRESHOLDS.FAIR) {
                currentStatus = 'APPROXIMATE';
            }

            const updateData = {
                route_id: selectedRouteId,
                latitude: lat,
                longitude: lng,
                speed: speed || 0,
                heading: heading || 0,
                status: currentStatus as any,
                last_updated: new Date().toISOString()
            };

            const { data, error } = await supabase.from('bus_locations').upsert(updateData, { onConflict: 'route_id' }).select('id');

            if (!error) {
                setLastBroadcast(new Date());
                if (data && data[0]) setPersistentDbId(data[0].id);
            } else {
                console.error('❌ Heartbeat error:', error);
            }
        } catch (err) {
            console.error('❌ Heartbeat exception:', err);
        }
    };

    const handleRefreshRoutes = async () => {
        setIsRefreshingRoutes(true);
        await fetchRoutes();
        setIsRefreshingRoutes(false);
    };

    // Smooth position using weighted average of recent readings
    const smoothPosition = (newPos: { lat: number; lng: number; accuracy: number }) => {
        const now = Date.now();
        positionHistory.current.push({ ...newPos, timestamp: now });
        positionHistory.current = positionHistory.current.filter(
            p => now - p.timestamp < 10000
        ).slice(-5);

        if (positionHistory.current.length === 1) {
            return newPos;
        }

        let totalWeight = 0;
        let weightedLat = 0;
        let weightedLng = 0;

        positionHistory.current.forEach((pos, index) => {
            const recencyWeight = (index + 1) / positionHistory.current.length;
            const accuracyWeight = 1 / Math.max(pos.accuracy, 1);
            const weight = recencyWeight * accuracyWeight;

            weightedLat += pos.lat * weight;
            weightedLng += pos.lng * weight;
            totalWeight += weight;
        });

        return {
            lat: weightedLat / totalWeight,
            lng: weightedLng / totalWeight,
            accuracy: newPos.accuracy // Keep current accuracy for thresholding
        };
    };

    const startTrip = () => {
        if (!selectedRouteId) {
            alert('Please select a route first.');
            return;
        }

        if (!navigator.geolocation) {
            setErrorMsg('Geolocation is not supported by your browser.');
            return;
        }
        startTracking();
    };

    const startTracking = async () => {
        if (!selectedRouteId) return;

        setErrorMsg('');
        setIsDriving(true);
        setIsAcquiring(true);
        setAcquireTime(0);
        setWarningMsg('');
        setSignalQuality('searching');
        positionHistory.current = [];
        latestLocRef.current = null; // Reset latest location on start

        // Timer for the broadcast (Save every 10 seconds)
        if (broadcastTimer.current) clearInterval(broadcastTimer.current);
        broadcastTimer.current = setInterval(() => {
            broadcastLocation();
        }, 10000);

        acquireTimer.current = setInterval(() => {
            setAcquireTime(prev => prev + 1);
        }, 1000);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                updateLocation(position);
            },
            (err) => {
                console.log('Initial position failed, watching...');
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
        );

        watchId.current = navigator.geolocation.watchPosition(
            async (position) => {
                updateLocation(position);
            },
            (err) => {
                let message = 'GPS Error: ';
                switch (err.code) {
                    case err.PERMISSION_DENIED:
                        message += 'Location permission denied. Please allow location access.';
                        setIsDriving(false);
                        break;
                    case err.POSITION_UNAVAILABLE:
                        message += 'Location unavailable. Enable GPS on your device.';
                        break;
                    case err.TIMEOUT:
                        message += 'Waiting for GPS signal...';
                        break;
                    default:
                        message += err.message;
                }
                setErrorMsg(message);
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 5000
            }
        );
    };

    const updateLocation = async (position: GeolocationPosition) => {
        const { latitude, longitude, speed, heading, accuracy } = position.coords;

        if (acquireTimer.current && isAcquiring) {
            clearInterval(acquireTimer.current);
            acquireTimer.current = null;
            setIsAcquiring(false);
        }

        const signalInfo = getSignalInfo(accuracy);
        setSignalQuality(signalInfo.quality);

        if (accuracy > ACCURACY_THRESHOLDS.REJECT * 3) {
            const formattedAccuracy = accuracy > 1000
                ? `${(accuracy / 1000).toFixed(1)} km`
                : `${accuracy.toFixed(0)} m`;
            setErrorMsg(`GPS signal invalid(accuracy: ${formattedAccuracy}). Please move outdoors.`);
            setWarningMsg('');
            return;
        }

        const smoothedPos = smoothPosition({ lat: latitude, lng: longitude, accuracy });

        if (accuracy > ACCURACY_THRESHOLDS.FAIR) {
            const formattedAccuracy = accuracy > 1000 ? `${(accuracy / 1000).toFixed(1)} km` : `${accuracy.toFixed(0)} m`;
            setWarningMsg(`Low GPS accuracy: ${formattedAccuracy}. Location is approximate.`);
        } else {
            setWarningMsg('');
        }

        setErrorMsg('');
        const newLoc = { lat: smoothedPos.lat, lng: smoothedPos.lng, speed: speed || 0, accuracy: smoothedPos.accuracy };
        setLocation(newLoc);

        // Update the reference for the 10s heartbeat timer
        const currentLatestLocRef = latestLocRef.current; // Store current value before updating
        latestLocRef.current = { ...newLoc, heading: heading || 0 };

        // Also broadcast immediately the FIRST time we get a valid location
        if (!currentLatestLocRef) { // Check if it was null before this update
            broadcastLocation();
        }
    };

    const stopTracking = async () => {
        if (watchId.current !== null) {
            navigator.geolocation.clearWatch(watchId.current);
            watchId.current = null;
        }
        if (acquireTimer.current) {
            clearInterval(acquireTimer.current);
            acquireTimer.current = null;
        }
        if (broadcastTimer.current) {
            clearInterval(broadcastTimer.current);
            broadcastTimer.current = null;
        }
        setIsDriving(false);
        setIsAcquiring(false);
        setSignalQuality('searching');
        setLocation(null);
        latestLocRef.current = null;
        positionHistory.current = [];

        if (selectedRouteId) {
            await supabase.from('bus_locations').upsert({
                route_id: selectedRouteId,
                status: 'STOPPED',
                last_updated: new Date().toISOString()
            } as any, { onConflict: 'route_id' });
        }
    };

    const signalInfo = getSignalInfo(location?.accuracy ?? null);
    const selectedRoute = routes.find(r => r.id === selectedRouteId);

    return (
        <div className="max-w-4xl mx-auto p-4 space-y-6 pb-20">
            {/* Premium Header - Glassmorphic */}
            <div className="relative overflow-hidden bg-slate-900 rounded-3xl shadow-2xl p-8 text-white">
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />

                <div className="relative z-10 flex flex-col md:flex-row items-center gap-6">
                    <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-4 rounded-2xl shadow-lg shadow-orange-500/20">
                        <Bus size={40} className="text-white" />
                    </div>
                    <div className="text-center md:text-left">
                        <h2 className="text-3xl font-black tracking-tight mb-1">Driver Mission Control</h2>
                        <p className="text-slate-400 font-medium">Safe transit, real-time tracking, live updates</p>
                    </div>

                    {isDriving && (
                        <div className="md:ml-auto flex items-center gap-4 bg-white/5 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10">
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">GPS Signal</span>
                                <div className="flex items-center gap-2">
                                    <SignalBars bars={signalInfo.bars} color={signalInfo.color} />
                                    <span className={`text-xs font-bold uppercase tracking-tighter ${signalInfo.color}`}>{signalInfo.label}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {isDriving ? (
                /* Active Trip View - Modern Grid */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in zoom-in-95 duration-500">

                    {/* Lateral Control Panel */}
                    <div className="lg:col-span-4 space-y-6">
                        {/* Live Status Card */}
                        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden transform transition-all hover:shadow-2xl">
                            <div className="bg-emerald-500 px-6 py-2 text-center">
                                <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">Live Mission Ongoing</span>
                            </div>
                            <div className="p-6 space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Route & ID</p>
                                        <p className="text-xl font-black text-slate-800">{selectedRoute?.bus_number}</p>
                                        <p className="text-sm font-medium text-slate-500">{selectedRoute?.route_name}</p>
                                    </div>
                                    <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                                        <Navigation size={28} className="animate-pulse" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Speed</p>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-2xl font-black text-slate-800">{((location?.speed || 0) * 3.6).toFixed(0)}</span>
                                            <span className="text-xs font-bold text-slate-400">km/h</span>
                                        </div>
                                    </div>
                                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                        <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Passengers</p>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-2xl font-black text-slate-800">{passengers.length}</span>
                                            <span className="text-xs font-bold text-slate-400">active</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <button
                                        onClick={stopTracking}
                                        className="w-full py-4 bg-red-500 hover:bg-red-600 text-white rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-200 transition-all active:scale-[0.98] group"
                                    >
                                        <StopCircle size={20} className="group-hover:rotate-90 transition-transform" />
                                        TERMINATE MISSION
                                    </button>

                                    {lastBroadcast && (
                                        <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400">
                                            <RefreshCw size={12} className="animate-spin-slow" />
                                            LAST SYNCED: {lastBroadcast.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Passenger Intel Card */}
                        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest">Passenger manifest</h4>
                                <Users size={18} className="text-slate-300" />
                            </div>
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {passengers.map(p => (
                                    <div key={p.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 hover:border-orange-200 transition-colors group">
                                        <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xs font-black shadow-sm group-hover:bg-orange-500 group-hover:text-white transition-all">
                                            {p.name.charAt(0)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-bold text-slate-800 truncate">{p.name}</p>
                                            <p className="text-[10px] text-slate-400 font-black uppercase">{p.role}</p>
                                        </div>
                                    </div>
                                ))}
                                {passengers.length === 0 && (
                                    <div className="text-center py-10 opacity-40">
                                        <Users size={40} className="mx-auto mb-2" />
                                        <p className="text-xs font-medium italic">Empty manifest</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Main Visualizer (Map) */}
                    <div className="lg:col-span-8 flex flex-col gap-6">
                        <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-[500px] lg:flex-1 relative group">
                            {/* Map Overlay Stats */}
                            <div className="absolute top-4 left-4 right-4 z-[500] pointer-events-none flex justify-between items-start">
                                <div className="bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 shadow-xl pointer-events-auto">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Live Visualizer</span>
                                    </div>
                                </div>
                                <div className="bg-white/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-slate-200 shadow-xl pointer-events-auto flex gap-4">
                                    <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-600">
                                        <MapIcon size={14} className="text-orange-500" /> INTERACTIVE
                                    </div>
                                </div>
                            </div>

                            <div className="flex-1 relative">
                                {location ? (
                                    <MapContainer
                                        center={[location.lat, location.lng]}
                                        zoom={17}
                                        style={{ height: "100%", width: "100%" }}
                                        zoomControl={false}
                                    >
                                        <TileLayer
                                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />
                                        <Marker position={[location.lat, location.lng]} icon={busIcon}>
                                            <Popup>
                                                <div className="text-center p-3">
                                                    <p className="font-black text-orange-600 text-lg flex items-center justify-center gap-2 mb-2">
                                                        <Bus size={18} /> LIVE UNIT
                                                    </p>
                                                    <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                                                        <div className="bg-slate-50 p-2 rounded-lg">
                                                            <p className="text-slate-400 uppercase">Latitude</p>
                                                            <p className="text-slate-800">{location.lat.toFixed(5)}</p>
                                                        </div>
                                                        <div className="bg-slate-50 p-2 rounded-lg">
                                                            <p className="text-slate-400 uppercase">Longitude</p>
                                                            <p className="text-slate-800">{location.lng.toFixed(5)}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </Popup>
                                        </Marker>
                                        <Circle
                                            center={[location.lat, location.lng]}
                                            radius={Math.min(location.accuracy, 100)}
                                            pathOptions={{
                                                color: '#f97316',
                                                fillColor: '#f97316',
                                                fillOpacity: 0.1,
                                                weight: 1,
                                                dashArray: '4, 4'
                                            }}
                                        />
                                        <FollowDriver lat={location.lat} lng={location.lng} accuracy={location.accuracy} />
                                    </MapContainer>
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center bg-slate-50 flex-col gap-6">
                                        <div className="relative">
                                            <div className="absolute -inset-10 bg-orange-500/10 rounded-full animate-ping" />
                                            <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center shadow-2xl border border-slate-100">
                                                <RefreshCw size={48} className="text-orange-500 animate-spin" />
                                            </div>
                                        </div>
                                        <div className="text-center space-y-2">
                                            <p className="text-xl font-black text-slate-800 tracking-tight">Acquiring Lock</p>
                                            <p className="text-sm font-medium text-slate-500 max-w-[200px] leading-snug">Stabilizing GPS handshake. Stand by...</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Map Footer Info */}
                            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Database size={16} className="text-orange-500" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Node Cluster: Global-Live</span>
                                </div>
                                {location && (
                                    <div className="flex items-center gap-4 text-[10px] font-black font-mono text-emerald-400">
                                        <span className="px-2 py-1 bg-white/5 rounded-lg border border-white/10 uppercase">POS_LOCK: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Notifications / Intel */}
                        <div className="space-y-4">
                            {warningMsg && (
                                <div className="bg-orange-50 text-orange-700 p-4 rounded-2xl flex items-center gap-4 border border-orange-100 shadow-sm animate-in slide-in-from-right-4 duration-300">
                                    <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center shrink-0">
                                        <AlertTriangle size={20} className="text-orange-600" />
                                    </div>
                                    <p className="text-xs font-bold leading-relaxed">{warningMsg}</p>
                                </div>
                            )}
                            {errorMsg && (
                                <div className="bg-red-50 text-red-700 p-4 rounded-2xl flex items-center gap-4 border border-red-100 shadow-sm animate-in slide-in-from-right-4 duration-300">
                                    <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
                                        <AlertTriangle size={20} className="text-red-600" />
                                    </div>
                                    <p className="text-xs font-bold leading-relaxed">{errorMsg}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* Pre-Trip Configuration View */
                <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 p-10 max-w-xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700">
                    <div className="text-center mb-10">
                        <div className="w-20 h-20 bg-orange-100 rounded-3xl flex items-center justify-center text-orange-600 mx-auto mb-6 shadow-orange-100 shadow-xl">
                            <Zap size={40} />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2">Mission Configuration</h3>
                        <p className="text-slate-500 font-medium">Synchronize local hardware with fleet network</p>
                    </div>

                    <div className="space-y-8">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Deployment Sector</label>
                            <div className="flex gap-3">
                                <div className="relative flex-1 group">
                                    <select
                                        className="w-full pl-5 pr-10 py-5 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] font-black text-slate-800 text-lg outline-none focus:ring-4 focus:ring-orange-500/5 focus:border-orange-500 transition-all appearance-none shadow-sm"
                                        value={selectedRouteId}
                                        onChange={e => setSelectedRouteId(e.target.value)}
                                    >
                                        <option value="">Select Target Route</option>
                                        {routes.map(r => (
                                            <option key={r.id} value={r.id}>
                                                {r.bus_number} - {r.route_name}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                        <Navigation size={20} />
                                    </div>
                                </div>
                                <button
                                    onClick={handleRefreshRoutes}
                                    disabled={isRefreshingRoutes}
                                    className="p-5 bg-slate-900 text-white rounded-[1.5rem] hover:bg-slate-800 transition-all active:scale-90 shadow-xl disabled:opacity-50"
                                >
                                    <RefreshCw size={24} className={isRefreshingRoutes ? 'animate-spin' : ''} />
                                </button>
                            </div>
                        </div>

                        <button
                            onClick={startTrip}
                            disabled={!selectedRouteId}
                            className="group relative w-full py-6 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-[1.5rem] font-black text-xl flex items-center justify-center gap-4 shadow-2xl shadow-orange-200 transition-all disabled:opacity-50 disabled:grayscale disabled:shadow-none active:scale-[0.98] overflow-hidden"
                        >
                            <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
                            <PlayCircle size={32} />
                            EXECUTE MISSION
                        </button>

                        <div className="flex items-start gap-4 p-5 bg-blue-50/50 rounded-2xl border border-blue-100 border-dashed">
                            <Info className="text-blue-500 shrink-0 mt-0.5" size={18} />
                            <p className="text-[11px] text-blue-800 font-semibold leading-relaxed">
                                System check: Ensure GPS hardware and cellular uplink are operational. Mission logging begins immediately upon execution.
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../services/supabaseService';
import { TransportRoute, BusLocation } from '../../types';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Bus, Navigation, RefreshCw, MapPin, Clock, Target, Wifi, WifiOff, Activity, Database, Zap, Terminal, Shield } from 'lucide-react';

// Fix for default Leaflet marker icons not showing up
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Bus Icon (Premium Animated SVG)
const busIcon = L.divIcon({
    html: `<div class="bg-orange-500 p-2 rounded-full border-2 border-white shadow-xl animate-bounce-slow">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2"/><path d="M16 22H8c-1.1 0-2-.9-2-2V7c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2v13c0 1.1-.9 2-2 2Z"/><path d="M12 18h.01"/><path d="M12 11h.01"/><path d="M12 14h.01"/><path d="M12 17h.01"/><path d="M8 10h8"/><path d="M8 13h8"/></svg>
           </div>`,
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
});

// Component to recenter map smoothly
const RecenterMap = ({ lat, lng }: { lat: number; lng: number }) => {
    const map = useMap();
    useEffect(() => {
        if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng)) {
            map.setView([lat, lng], map.getZoom(), { animate: true });
        }
    }, [lat, lng, map]);
    return null;
};

// Signal quality helper - determines Online/Offline status
const getSignalQuality = (lastUpdated: string | null): { status: string; color: string; isLive: boolean; bgColor: string; relativeTime: string } => {
    if (!lastUpdated) return { status: 'No Signal', color: 'text-slate-400', isLive: false, bgColor: 'bg-slate-100', relativeTime: 'Never' };

    const updateTime = new Date(lastUpdated).getTime();
    const now = Date.now();
    const secondsAgo = Math.max(0, (now - updateTime) / 1000);

    // Relative time string
    let relativeTime = 'Just now';
    if (secondsAgo >= 60) {
        relativeTime = `${Math.floor(secondsAgo / 60)}m ago`;
    } else if (secondsAgo >= 5) {
        relativeTime = `${Math.floor(secondsAgo)}s ago`;
    }

    // ONLINE: Within 45s (Generous for slow networks/clock skew)
    if (secondsAgo < 45) return { status: '🟢 Online', color: 'text-green-600', isLive: true, bgColor: 'bg-green-100', relativeTime };

    // SYNCING: Within 2 minutes
    if (secondsAgo < 120) return { status: '🟡 Syncing', color: 'text-yellow-600', isLive: true, bgColor: 'bg-yellow-100', relativeTime };

    // DISCONNECTED: Within 10 minutes
    if (secondsAgo < 600) return { status: '🟠 Delayed', color: 'text-orange-600', isLive: false, bgColor: 'bg-orange-50', relativeTime };

    // OFFLINE: More than 10 minutes
    return { status: '⚫ Offline', color: 'text-red-600', isLive: false, bgColor: 'bg-red-50', relativeTime };
};

interface SyncLog {
    timestamp: number;
    latency: number;
    event: string;
    data: any;
}

export const StudentTransportModule = ({ user }: { user?: any }) => {
    const [routes, setRoutes] = useState<TransportRoute[]>([]);
    const [selectedRouteId, setSelectedRouteId] = useState('');
    const [currentRoute, setCurrentRoute] = useState<TransportRoute | null>(null);
    const [busLocation, setBusLocation] = useState<BusLocation | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const pollingInterval = useRef<any>(null);
    const [currentTime, setCurrentTime] = useState(Date.now());

    // Database Focus States
    const [showLog, setShowLog] = useState(false);
    const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
    const [syncHealth, setSyncHealth] = useState({
        avgLatency: 0,
        jitter: 0,
        updatesCount: 0,
        lastEvent: 'READY'
    });

    const addSyncLog = (event: string, data: any, startTime: number) => {
        const latency = Date.now() - startTime;
        const newLog = { timestamp: Date.now(), latency, event, data };
        setSyncLogs(prev => [newLog, ...prev].slice(0, 50));
        setSyncHealth(prev => {
            const newCount = prev.updatesCount + 1;
            const newAvg = (prev.avgLatency * prev.updatesCount + latency) / newCount;
            const newJitter = Math.abs(latency - prev.avgLatency);
            return {
                avgLatency: Math.round(newAvg),
                jitter: Math.round(newJitter),
                updatesCount: newCount,
                lastEvent: event
            };
        });
    };

    // Update current time every second for reactive relative time displays
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        fetchRoutes();
        if (user?.transport_route_id) {
            setSelectedRouteId(user.transport_route_id);
        }
        return () => {
            if (pollingInterval.current) clearInterval(pollingInterval.current);
        };
    }, []);

    const fetchRoutes = async () => {
        const { data } = await supabase.from('transport_routes').select('*');
        if (data) setRoutes(data);
    };

    // Fetch bus location
    const fetchBusLocation = async (routeId: string) => {
        const startTime = Date.now();
        setIsLoading(true);
        try {
            const { data, error } = await supabase
                .from('bus_locations')
                .select('*')
                .eq('route_id', routeId)
                .order('last_updated', { ascending: false })
                .limit(1);

            if (data && data.length > 0) {
                setBusLocation(data[0]);
                setLastFetchTime(new Date());
                addSyncLog('HTTP_POLL', data[0], startTime);
            } else {
                setBusLocation(null);
                addSyncLog('HTTP_POLL_EMPTY', null, startTime);
            }

            if (error && error.code !== 'PGRST116') {
                console.error('❌ Error fetching location:', error);
            }
        } catch (err) {
            console.error('❌ Fetch error:', err);
        }
        setIsLoading(false);
    };

    // Handle Route Selection with polling + realtime
    useEffect(() => {
        // Clear old location data when route changes
        setBusLocation(null);

        if (!selectedRouteId) {
            setBusLocation(null);
            if (pollingInterval.current) {
                clearInterval(pollingInterval.current);
                pollingInterval.current = null;
            }
            return;
        }

        const route = routes.find(r => r.id === selectedRouteId) || null;
        setCurrentRoute(route);

        // Fetch initial location
        fetchBusLocation(selectedRouteId);

        // Setup polling every 10 seconds for better responsiveness
        if (autoRefresh) {
            pollingInterval.current = setInterval(() => {
                fetchBusLocation(selectedRouteId);
            }, 10000);
        }

        // Also subscribe to Realtime Updates (instantly updates React state)
        const channel = supabase
            .channel(`bus_tracking_${selectedRouteId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'bus_locations',
                    filter: `route_id=eq.${selectedRouteId}`
                },
                (payload) => {
                    const startTime = Date.now();
                    if (payload.new && (payload.new as BusLocation).id) {
                        setBusLocation(payload.new as BusLocation);
                        setLastFetchTime(new Date());
                        addSyncLog('REALTIME_PUSH', payload.new, startTime);
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
            if (pollingInterval.current) {
                clearInterval(pollingInterval.current);
                pollingInterval.current = null;
            }
        };
    }, [selectedRouteId, routes, autoRefresh]);

    // Manual refresh
    const handleManualRefresh = () => {
        if (selectedRouteId) {
            fetchBusLocation(selectedRouteId);
        }
    };

    const signalInfo = getSignalQuality(busLocation?.last_updated || null);

    return (
        <div className="h-full flex flex-col min-h-0 bg-slate-50/50 rounded-[2rem] overflow-hidden border border-slate-100 shadow-inner p-2 md:p-6 space-y-4 md:space-y-6">
            {/* Premium Header - Dynamic Height */}
            <div className="relative overflow-hidden bg-slate-900 rounded-[1.5rem] md:rounded-[2rem] shadow-2xl p-4 md:p-8 text-white shrink-0">
                <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />

                <div className="relative z-10 flex flex-col md:flex-row items-center gap-4 md:gap-6">
                    <div className="bg-gradient-to-br from-orange-400 to-orange-600 p-2 md:p-4 rounded-xl md:rounded-2xl shadow-lg shadow-orange-500/20">
                        <MapPin size={24} className="text-white md:w-8 md:h-8" />
                    </div>
                    <div className="text-center md:text-left flex-1">
                        <h2 className="text-lg md:text-3xl font-black tracking-tight mb-0.5 md:mb-1">Fleet Surveillance</h2>
                        <p className="text-slate-400 font-medium text-[10px] md:text-sm">Real-time campus transit telemetry</p>
                    </div>

                    <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
                        {user?.role === 'STAFF' && (
                            <div className="flex items-center gap-2 px-4 py-2 bg-orange-500/10 text-orange-400 rounded-xl border border-orange-500/20 font-black text-[10px] uppercase tracking-widest whitespace-nowrap">
                                <Shield size={12} /> Management Mode
                            </div>
                        )}
                        <div className="relative group w-full md:w-64">
                            <select
                                className="w-full pl-5 pr-10 py-3 bg-white/5 backdrop-blur-md border border-white/10 rounded-xl font-bold text-white outline-none focus:ring-4 focus:ring-orange-500/20 focus:border-orange-500 transition-all appearance-none text-sm"
                                value={selectedRouteId}
                                onChange={(e) => setSelectedRouteId(e.target.value)}
                            >
                                <option value="" className="bg-slate-900">-- All Active Fleet --</option>
                                {routes.map(r => (
                                    <option key={r.id} value={r.id} className="bg-slate-900">
                                        {(r.bus_number || 'N/A')} - {(r.route_name || 'Unnamed').split(' ')[0]}
                                    </option>
                                ))}
                            </select>
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                                <Navigation size={16} />
                            </div>
                        </div>
                        {selectedRouteId && (
                            <button
                                onClick={handleManualRefresh}
                                disabled={isLoading}
                                className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl transition-all active:scale-95 disabled:opacity-50"
                            >
                                <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Main Content Area - Scrollable on mobile, Split on Desktop */}
            <div className="flex-1 flex flex-col min-h-0 min-w-0 md:flex-row gap-4 md:gap-6 overflow-y-auto md:overflow-hidden">
                {/* Left Side: Metrics & Controls (Full width on mobile, Fixed width on desktop) */}
                <div className="w-full md:w-80 lg:w-96 flex flex-col gap-4 md:gap-6 shrink-0 h-fit md:h-full overflow-y-auto no-scrollbar pb-2">

                    {/* Database Telemetry Stats */}
                    {selectedRouteId && (
                        <div className="grid grid-cols-2 gap-2 p-3 bg-slate-900 rounded-2xl border border-white/10 shadow-lg">
                            <div className="p-2 bg-white/5 rounded-xl">
                                <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Packet Latency</p>
                                <p className={`text-xs font-mono font-bold ${syncHealth.avgLatency > 500 ? 'text-red-400' : 'text-emerald-400'}`}>{syncHealth.avgLatency}ms</p>
                            </div>
                            <div className="p-2 bg-white/5 rounded-xl">
                                <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Sync Drift</p>
                                <p className="text-xs font-mono font-bold text-orange-400">{syncHealth.jitter}ms</p>
                            </div>
                            <div className="col-span-2 p-2 bg-white/5 rounded-xl flex justify-between items-center">
                                <div>
                                    <p className="text-[8px] font-black text-slate-500 uppercase">Stream Count</p>
                                    <p className="text-xs font-mono font-bold text-yellow-400">{syncHealth.updatesCount}</p>
                                </div>
                                <button onClick={() => setShowLog(!showLog)} className="px-2 py-1 bg-white/10 rounded-lg text-[9px] font-bold text-cyan-400 hover:bg-white/20 transition-all uppercase tracking-tighter">
                                    {showLog ? 'Hide Debug' : 'Show Debug'}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Debug Stream Log Overlay */}
                    {showLog && selectedRouteId && (
                        <div className="bg-slate-800 rounded-2xl p-3 font-mono text-[9px] text-cyan-300 border border-white/5 max-h-32 overflow-y-auto shadow-inner animate-in fade-in slide-in-from-top-2">
                            <div className="flex items-center justify-between sticky top-0 bg-slate-800 pb-1 mb-1 border-b border-white/5">
                                <span className="font-black uppercase tracking-tighter text-[8px]">Live Uplink Stream</span>
                                <button onClick={() => setSyncLogs([])} className="text-[8px] text-white/40 hover:text-white uppercase">Clear</button>
                            </div>
                            {syncLogs.length === 0 && <p className="opacity-40 italic">Listening for events...</p>}
                            {syncLogs.slice(0, 10).map((log, i) => (
                                <div key={i} className="mb-0.5 whitespace-nowrap overflow-hidden text-ellipsis">
                                    <span className="text-white/20">[{new Date(log.timestamp).toLocaleTimeString([], { hour12: false, second: '2-digit' })}]</span> <span className="text-indigo-400">{log.event}</span> <span className="text-green-500">{log.latency}ms</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Active Unit Panel */}
                    {selectedRouteId && (
                        <div className={`p-5 rounded-3xl shadow-xl transition-all border-2 ${busLocation ? 'bg-white border-slate-100' : 'bg-slate-50 border-dashed border-slate-200'}`}>
                            {busLocation ? (
                                <div className="space-y-5">
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-orange-500 text-white rounded-2xl shadow-lg shadow-orange-100">
                                            <Bus size={24} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Vector Identity</p>
                                            <h3 className="text-xl font-black text-slate-800 leading-tight truncate">{currentRoute?.bus_number}</h3>
                                            <p className="text-xs font-medium text-slate-500 truncate">{currentRoute?.route_name}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Signal Mode</p>
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${signalInfo.isLive ? 'bg-green-500 animate-ping' : 'bg-red-500'}`} />
                                                <span className={`text-[10px] font-black uppercase ${signalInfo.color}`}>{signalInfo.status.split(' ')[1] || signalInfo.status}</span>
                                            </div>
                                        </div>
                                        <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                                            <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Velocity</p>
                                            <div className="flex items-baseline gap-1">
                                                <span className="text-base font-black text-slate-800">{Math.round((busLocation.speed || 0) * 3.6)}</span>
                                                <span className="text-[9px] font-bold text-slate-400 uppercase">km/h</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-4 border-t border-slate-100 flex flex-col gap-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Auto-surveillance</span>
                                            <label className="relative inline-flex items-center cursor-pointer">
                                                <input type="checkbox" className="sr-only peer" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
                                                <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500"></div>
                                            </label>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Last Payload</span>
                                            <span className="text-[10px] font-bold text-slate-600">{signalInfo.relativeTime}</span>
                                        </div>
                                        <div className={`w-full py-2 rounded-xl text-center text-[10px] font-black uppercase tracking-widest border transition-all ${busLocation.status === 'MOVING' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                            busLocation.status === 'STOPPED' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                'bg-slate-50 text-slate-600 border-slate-200'
                                            }`}>
                                            {busLocation.status || 'STANDBY'}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center py-6">
                                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-md mx-auto mb-4 border border-slate-100">
                                        <RefreshCw size={24} className={`text-slate-200 ${isLoading ? 'animate-spin text-orange-500' : ''}`} />
                                    </div>
                                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight mb-1">Awaiting Signal</h4>
                                    <p className="text-[10px] font-medium text-slate-400 max-w-[150px] mx-auto">Establishing handshake with unit {currentRoute?.bus_number}...</p>
                                </div>
                            )}
                        </div>
                    )}

                    {!selectedRouteId && (
                        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-white/50 rounded-3xl border border-dashed border-slate-200">
                            <Target size={40} className="text-slate-200 mb-4" />
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Target Selection Offline</p>
                        </div>
                    )}
                </div>

                {/* Right Side: Primary Map ViewPORT (Always occupies remaining space) */}
                <div className="h-[400px] md:flex-1 bg-white rounded-[2rem] overflow-hidden border border-slate-100 shadow-2xl relative">
                    {!selectedRouteId ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-50 flex-col gap-6">
                            <div className="relative">
                                <div className="absolute -inset-10 bg-orange-500/10 rounded-full animate-ping" />
                                <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center shadow-2xl border border-slate-100">
                                    <Navigation size={48} className="text-orange-500 opacity-40" />
                                </div>
                            </div>
                            <div className="text-center space-y-2">
                                <p className="text-xl font-black text-slate-800 tracking-tight">Awaiting Vector</p>
                                <p className="text-sm font-medium text-slate-500 max-w-[200px] leading-snug">Select a deployment sector to begin surveillance.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="w-full h-full relative group">
                            {/* Map Overlay Stats */}
                            <div className="absolute top-4 left-4 right-4 z-[500] pointer-events-none flex justify-between items-start">
                                <div className="bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 shadow-xl pointer-events-auto">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Post-Lock Visualizer</span>
                                    </div>
                                </div>
                            </div>

                            <MapContainer
                                center={busLocation ? [busLocation.latitude, busLocation.longitude] : [11.5976, 78.4302]}
                                zoom={15}
                                style={{ height: "100%", width: "100%" }}
                                zoomControl={false}
                            >
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />

                                {busLocation && (
                                    <>
                                        {/* Bus Marker */}
                                        <Marker position={[busLocation.latitude, busLocation.longitude]} icon={busIcon}>
                                            <Popup>
                                                <div className="p-3 min-w-[150px]">
                                                    <div className="flex justify-between items-start mb-2 border-b border-slate-100 pb-2">
                                                        <div>
                                                            <p className="font-black text-orange-600 tracking-tight uppercase text-[10px]">Unit Identity</p>
                                                            <p className="font-black text-slate-800 text-base leading-tight">{currentRoute?.bus_number}</p>
                                                        </div>
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-2 text-[9px] font-bold">
                                                        <div className="bg-slate-50 p-2 rounded-lg">
                                                            <p className="text-slate-400 uppercase">Velocity</p>
                                                            <p className="text-slate-800">{Math.round((busLocation.speed || 0) * 3.6)} km/h</p>
                                                        </div>
                                                        <div className="bg-slate-50 p-2 rounded-lg">
                                                            <p className="text-slate-400 uppercase">Telemetry</p>
                                                            <p className="text-slate-800">{busLocation.last_updated ? new Date(busLocation.last_updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </Popup>
                                        </Marker>

                                        {/* Accuracy Circle */}
                                        <Circle
                                            center={[busLocation.latitude, busLocation.longitude]}
                                            radius={100}
                                            pathOptions={{
                                                color: '#f97316',
                                                fillColor: '#f97316',
                                                fillOpacity: 0.1,
                                                weight: 1,
                                                dashArray: '4, 4'
                                            }}
                                        />

                                        <RecenterMap lat={busLocation.latitude} lng={busLocation.longitude} />
                                    </>
                                )}

                                {currentRoute?.stops?.map((stop, i) => (
                                    <Marker key={i} position={[stop.lat, stop.lng]}>
                                        <Popup>
                                            <div className="p-2">
                                                <p className="font-black text-slate-800 text-sm">{stop.name}</p>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase">{stop.time}</p>
                                            </div>
                                        </Popup>
                                    </Marker>
                                ))}
                            </MapContainer>

                            {/* Map Footer Info */}
                            <div className="absolute bottom-0 left-0 right-0 z-[500] px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Database size={16} className="text-orange-500" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Node Cluster: Global-Live</span>
                                </div>
                                {busLocation && (
                                    <div className="flex items-center gap-4 text-[10px] font-black font-mono text-emerald-400">
                                        <span className="px-2 py-1 bg-white/5 rounded-lg border border-white/10 uppercase">REMOTE_LOCK: {busLocation.latitude.toFixed(4)}, {busLocation.longitude.toFixed(4)}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

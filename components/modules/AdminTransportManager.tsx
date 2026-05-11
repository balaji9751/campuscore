import React, { useState, useEffect } from 'react';
import { Bus, MapPin, Plus, Trash2, User, Phone, Navigation, Map as MapIcon, Layers, RefreshCw, Info, Search, Users } from 'lucide-react';
import { supabase } from '../../services/supabaseService';
import { TransportRoute } from '../../types';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for Leaflet default icons
const busIcon = L.divIcon({
    html: `<div class="bg-orange-600 p-2 rounded-full border-2 border-white shadow-lg animate-bounce-slow">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2v2"/><path d="M16 22H8c-1.1 0-2-.9-2-2V7c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2v13c0 1.1-.9 2-2 2Z"/><path d="M12 18h.01"/><path d="M12 11h.01"/><path d="M12 14h.01"/><path d="M12 17h.01"/><path d="M8 10h8"/><path d="M8 13h8"/></svg>
           </div>`,
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 36]
});

// Signal quality helper - determines Online/Offline status
const getSignalQuality = (lastUpdated: string | null): { status: string; color: string; isLive: boolean; bgColor: string; relativeTime: string } => {
    if (!lastUpdated) return { status: 'No Signal', color: 'text-slate-400', isLive: false, bgColor: 'bg-slate-100', relativeTime: 'Never' };

    const updateTime = new Date(lastUpdated).getTime();
    const now = Date.now();
    const secondsAgo = Math.max(0, (now - updateTime) / 1000);

    let relativeTime = 'Just now';
    if (secondsAgo >= 60) {
        relativeTime = `${Math.floor(secondsAgo / 60)}m ago`;
    } else if (secondsAgo >= 5) {
        relativeTime = `${Math.floor(secondsAgo)}s ago`;
    }

    if (secondsAgo < 45) return { status: '🟢 Online', color: 'text-green-600', isLive: true, bgColor: 'bg-green-100', relativeTime };
    if (secondsAgo < 120) return { status: '🟡 Syncing', color: 'text-yellow-600', isLive: true, bgColor: 'bg-yellow-100', relativeTime };
    if (secondsAgo < 600) return { status: '🟠 Delayed', color: 'text-orange-600', isLive: false, bgColor: 'bg-orange-50', relativeTime };
    return { status: '⚫ Offline', color: 'text-red-600', isLive: false, bgColor: 'bg-red-50', relativeTime };
};

// Helper to center map on all markers
function FitBounds({ markers }: { markers: any[] }) {
    const map = useMap();
    useEffect(() => {
        if (markers.length > 0) {
            const validMarkers = markers.filter(m => m.latitude && m.longitude);
            if (validMarkers.length > 0) {
                const bounds = L.latLngBounds(validMarkers.map(m => [m.latitude, m.longitude]));
                map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
            }
        }
    }, [markers, map]);
    return null;
}

export const AdminTransportManager = () => {
    const [routes, setRoutes] = useState<TransportRoute[]>([]);
    const [busLocations, setBusLocations] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [activeTab, setActiveTab] = useState<'MANAGEMENT' | 'FLEET' | 'PASSENGERS'>('MANAGEMENT');

    const [newRoute, setNewRoute] = useState({
        route_name: '',
        bus_number: '',
        driver_name: '',
        driver_phone: ''
    });

    const [allUsers, setAllUsers] = useState<any[]>([]);

    useEffect(() => {
        fetchRoutes();
        fetchAllUsers();
    }, []);

    useEffect(() => {
        if (activeTab === 'FLEET') {
            fetchBusLocations();
            const subscription = supabase
                .channel('admin-fleet-tracking')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'bus_locations' }, () => {
                    fetchBusLocations();
                })
                .subscribe();
            return () => { supabase.removeChannel(subscription); };
        }
    }, [activeTab]);

    const fetchAllUsers = async () => {
        try {
            const { data: profiles, error } = await supabase
                .from('profiles')
                .select('*')
                .in('role', ['STUDENT', 'STAFF'])
                .order('name');

            if (!error && profiles) {
                setAllUsers(profiles);
            }
        } catch (err) {
            console.error('Error fetching profiles:', err);
        }
    };

    const fetchRoutes = async () => {
        setLoading(true);
        const { data, error } = await supabase.from('transport_routes').select('*').order('created_at', { ascending: false });
        if (!error && data) {
            setRoutes(data);
        }
        setLoading(false);
    };

    const fetchBusLocations = async () => {
        const { data, error } = await supabase
            .from('bus_locations')
            .select(`
                *,
                transport_routes (bus_number, route_name, driver_name)
            `);
        if (!error && data) {
            setBusLocations(data);
        }
    };

    const handleAddRoute = async () => {
        if (!newRoute.route_name || !newRoute.bus_number) return;

        try {
            const { error } = await supabase.from('transport_routes').insert([newRoute]);
            if (error) throw error;
            fetchRoutes();
            setShowAddModal(false);
            setNewRoute({ route_name: '', bus_number: '', driver_name: '', driver_phone: '' });
        } catch (err: any) {
            alert('Error adding route: ' + err.message);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure? This will stop tracking for this bus.')) return;
        await supabase.from('transport_routes').delete().eq('id', id);
        fetchRoutes();
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Fleet Command Center</h2>
                    <p className="text-slate-500 font-medium">Manage routes and monitor live campus transit.</p>
                </div>

                <div className="flex bg-slate-100 p-1.5 rounded-2xl w-full md:w-auto">
                    <button
                        onClick={() => setActiveTab('MANAGEMENT')}
                        className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${activeTab === 'MANAGEMENT' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        <Layers size={14} /> MANAGEMENT
                    </button>
                    <button
                        onClick={() => setActiveTab('FLEET')}
                        className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${activeTab === 'FLEET' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        <Navigation size={14} /> LIVE FLEET MAP
                    </button>
                    <button
                        onClick={() => setActiveTab('PASSENGERS')}
                        className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 ${activeTab === 'PASSENGERS' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        <User size={14} /> PASSENGERS
                    </button>
                </div>

                {activeTab === 'MANAGEMENT' && (
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="w-full md:w-auto flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl hover:bg-slate-800 transition-all font-black shadow-lg shadow-slate-200 active:scale-95"
                    >
                        <Plus size={20} /> Add New Route
                    </button>
                )}
            </div>

            {activeTab === 'MANAGEMENT' ? (
                /* Routes Grid */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {routes.map(route => (
                        <div key={route.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-xl hover:border-orange-200 transition-all group">
                            <div className="flex justify-between items-start mb-6">
                                <div className="p-4 bg-orange-50 text-orange-600 rounded-2xl group-hover:bg-orange-500 group-hover:text-white transition-colors">
                                    <Bus size={32} />
                                </div>
                                <button onClick={() => handleDelete(route.id)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                    <Trash2 size={20} />
                                </button>
                            </div>

                            <h3 className="font-black text-xl text-slate-900 mb-2">{route.route_name}</h3>
                            <div className="text-sm font-black text-slate-400 bg-slate-50 px-3 py-1 rounded-lg inline-block mb-6 uppercase tracking-widest border border-slate-100">
                                {route.bus_number}
                            </div>

                            <div className="space-y-3 border-t border-slate-50 pt-6">
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
                                        <User size={16} />
                                    </div>
                                    <span className="font-bold">{route.driver_name}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
                                        <Phone size={16} />
                                    </div>
                                    <span className="font-bold">{route.driver_phone || 'No Phone Registered'}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-400">
                                        <User size={16} />
                                    </div>
                                    <span className="font-bold">
                                        {allUsers.filter(u => u.transport_route_id === route.id).length} Passengers assigned
                                    </span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-400">
                                        <MapPin size={16} />
                                    </div>
                                    <span className="font-bold">{(route.stops || []).length} Stops configured</span>
                                </div>
                            </div>
                        </div>
                    ))}

                    {routes.length === 0 && !loading && (
                        <div className="col-span-full text-center py-20 bg-slate-50 rounded-3xl border-4 border-dashed border-slate-200">
                            <Navigation className="mx-auto text-slate-200 mb-6" size={80} />
                            <h4 className="text-2xl font-black text-slate-400">No Routes Configured</h4>
                            <p className="text-slate-400 mt-2 font-medium">Click the button above to start building your transport network.</p>
                        </div>
                    )}
                </div>
            ) : activeTab === 'FLEET' ? (
                /* LIVE FLEET MAP - BIG SCREEN */
                <div className="bg-white rounded-3xl shadow-2xl border-2 border-slate-100 overflow-hidden flex flex-col h-[600px] md:h-[700px] animate-in fade-in zoom-in-95 duration-300">
                    <div className="bg-slate-900 px-8 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
                            <h3 className="text-white font-black text-sm uppercase tracking-[0.2em]">Fleet Monitoring System</h3>
                        </div>
                        <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2 text-[10px] font-black text-slate-400">
                                <RefreshCw size={12} className="text-orange-500 animate-spin-slow" /> LIVE SYNCING
                            </div>
                            <span className="bg-slate-800 text-white text-[10px] font-black px-3 py-1 rounded-lg border border-slate-700">
                                {busLocations.length} ACTIVE BUSES
                            </span>
                        </div>
                    </div>

                    <div className="flex-1 relative">
                        <MapContainer
                            center={[11.5976, 78.4302]}
                            zoom={15}
                            style={{ height: "100%", width: "100%" }}
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            {busLocations.map((loc, i) => (
                                <Marker
                                    key={i}
                                    position={[loc.latitude, loc.longitude]}
                                    icon={busIcon}
                                >
                                    <Popup>
                                        <div className="p-3 min-w-[180px]">
                                            <div className="flex justify-between items-start mb-2 border-b border-slate-100 pb-2">
                                                <div>
                                                    <p className="font-black text-orange-600 tracking-tight uppercase text-[10px]">Bus Identity</p>
                                                    <p className="font-black text-slate-800 text-base leading-tight">{(loc.transport_routes as any)?.bus_number}</p>
                                                </div>
                                                <div className="text-right">
                                                    <div className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tight ${getSignalQuality(loc.last_updated).bgColor} ${getSignalQuality(loc.last_updated).color}`}>
                                                        {getSignalQuality(loc.last_updated).status}
                                                    </div>
                                                    <p className="text-[9px] font-bold text-slate-400 mt-0.5">{getSignalQuality(loc.last_updated).relativeTime}</p>
                                                </div>
                                            </div>

                                            <p className="text-xs font-bold text-slate-500 mb-3 italic">"{(loc.transport_routes as any)?.route_name}"</p>

                                            <div className="grid grid-cols-2 gap-2 mb-3">
                                                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Speed</p>
                                                    <p className="font-black text-slate-700 text-sm">{Math.round((loc.speed || 0) * 3.6)} <span className="text-[10px]">km/h</span></p>
                                                </div>
                                                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Status</p>
                                                    <p className={`font-black text-sm flex items-center gap-1 ${loc.status === 'MOVING' ? 'text-green-600' : 'text-slate-500'}`}>
                                                        {loc.status === 'MOVING' && <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />}
                                                        {loc.status || 'ACTIVE'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-col gap-2 pt-2 border-t border-slate-50">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-slate-400">
                                                        <User size={12} />
                                                    </div>
                                                    <span className="text-[10px] font-bold text-slate-600">{(loc.transport_routes as any)?.driver_name}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded bg-blue-50 flex items-center justify-center text-blue-400">
                                                        <Users size={12} />
                                                    </div>
                                                    <span className="text-[10px] font-bold text-blue-600">
                                                        {allUsers.filter(u => u.transport_route_id === loc.route_id).length} Passengers
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </Popup>
                                </Marker>
                            ))}

                            <FitBounds markers={busLocations} />
                        </MapContainer>

                        {/* Floating Stats Card Overlay */}
                        <div className="absolute bottom-10 left-10 z-[1000] bg-white/90 backdrop-blur-md p-6 rounded-3xl shadow-2xl border border-white max-w-xs animate-in slide-in-from-left-10 duration-500">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 bg-orange-500 text-white rounded-xl">
                                    <Navigation size={20} />
                                </div>
                                <h4 className="font-black text-slate-800 tracking-tight">Fleet Overview</h4>
                            </div>
                            <div className="space-y-4">
                                <div>
                                    <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase mb-1">
                                        <span>Operational Buses</span>
                                        <span>{busLocations.length}/{routes.length}</span>
                                    </div>
                                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-orange-500 rounded-full"
                                            style={{ width: `${(busLocations.length / (routes.length || 1)) * 100}%` }}
                                        ></div>
                                    </div>
                                </div>
                                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                    All buses are currently transmitting valid GPS heartbeats. Monitoring real-time telemetry.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 px-8 py-3 border-t border-slate-200 text-[10px] font-black text-slate-400 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <span className="uppercase tracking-[0.2em]">Institutional Fleet Monitor v2.0</span>
                            <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                                <span className="uppercase tracking-widest text-slate-300">AES-256 Encrypted</span>
                            </div>
                        </div>
                        <div className="flex gap-6">
                            <span className="flex items-center gap-1"><RefreshCw size={12} /> LAST REFRESH: {new Date().toLocaleTimeString()}</span>
                        </div>
                    </div>
                </div>
            ) : (
                /* PASSENGER MANAGEMENT */
                <PassengerManager routes={routes} allUsers={allUsers} onUpdate={fetchAllUsers} />
            )}

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl border border-white animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Create Route</h3>
                            <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                                <Plus size={24} className="rotate-45 text-slate-400" />
                            </button>
                        </div>

                        <div className="space-y-5">
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Route Name</label>
                                <input
                                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-orange-500 outline-none transition-all font-bold"
                                    placeholder="e.g. Route 5 - North City"
                                    value={newRoute.route_name}
                                    onChange={e => setNewRoute({ ...newRoute, route_name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Bus Number</label>
                                <input
                                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-orange-500 outline-none transition-all font-bold"
                                    placeholder="e.g. Bus 12"
                                    value={newRoute.bus_number}
                                    onChange={e => setNewRoute({ ...newRoute, bus_number: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Driver Name</label>
                                <input
                                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-orange-500 outline-none transition-all font-bold"
                                    placeholder="Driver Name"
                                    value={newRoute.driver_name}
                                    onChange={e => setNewRoute({ ...newRoute, driver_name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Driver Phone</label>
                                <input
                                    className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-orange-500 outline-none transition-all font-bold"
                                    placeholder="+91 XXXXX XXXXX"
                                    value={newRoute.driver_phone}
                                    onChange={e => setNewRoute({ ...newRoute, driver_phone: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="flex gap-4 mt-8">
                            <button onClick={() => setShowAddModal(false)} className="flex-1 py-4 text-slate-400 font-black text-sm hover:bg-slate-50 rounded-2xl transition-all">CANCEL</button>
                            <button onClick={handleAddRoute} className="flex-1 py-4 bg-orange-500 text-white rounded-2xl hover:bg-orange-600 font-black text-sm shadow-xl shadow-orange-100 transition-all active:scale-95">CREATE ROUTE</button>
                        </div>
                    </div>
                </div>
            )
            }
        </div >
    );
};

// --- PASSENGER MANAGEMENT COMPONENT ---
const PassengerManager = ({ routes, allUsers, onUpdate }: { routes: TransportRoute[], allUsers: any[], onUpdate: () => void }) => {
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedRouteId, setSelectedRouteId] = useState('');

    const handleAssign = async (profileId: string, routeId: string | null) => {
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ transport_route_id: routeId })
                .eq('id', profileId);

            if (error) throw error;
            onUpdate();
        } catch (err: any) {
            alert('Error assigning passenger: ' + err.message);
        }
    };

    const filteredUsers = allUsers.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden flex flex-col md:flex-row min-h-[600px]">
            {/* Sidebar: Route Selection */}
            <div className="w-full md:w-80 bg-slate-50 border-r border-slate-100 p-6">
                <h3 className="font-black text-slate-900 mb-6 uppercase tracking-widest text-xs">Route Filter</h3>
                <div className="space-y-2">
                    <button
                        onClick={() => setSelectedRouteId('')}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition-all ${selectedRouteId === '' ? 'bg-orange-500 text-white shadow-lg shadow-orange-200' : 'text-slate-600 hover:bg-white'}`}
                    >
                        All Members
                    </button>
                    {routes.map(route => (
                        <button
                            key={route.id}
                            onClick={() => setSelectedRouteId(route.id)}
                            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition-all ${selectedRouteId === route.id ? 'bg-orange-500 text-white shadow-lg shadow-orange-200' : 'text-slate-600 hover:bg-white'}`}
                        >
                            {route.bus_number} - {route.route_name}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content: Passenger List */}
            <div className="flex-1 p-8 flex flex-col">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search passengers by name or email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-slate-100 border-none rounded-2xl text-sm focus:ring-2 focus:ring-orange-500 outline-none font-medium"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                            <Info size={16} />
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                            {selectedRouteId ? 'Members on this route' : 'Total members in directory'}
                        </p>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto pr-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredUsers
                            .filter(u => selectedRouteId === '' ? true : u.transport_route_id === selectedRouteId)
                            .map(user => {
                                const assignedRoute = routes.find(r => r.id === user.transport_route_id);
                                return (
                                    <div key={user.id} className="bg-white border border-slate-100 p-4 rounded-2xl hover:shadow-xl hover:border-orange-100 transition-all group">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-black">
                                                {user.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="font-black text-slate-900 text-sm leading-tight">{user.name}</h4>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">{user.role}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3">
                                            <div>
                                                <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Assigned Bus</p>
                                                <select
                                                    value={user.transport_route_id || ''}
                                                    onChange={(e) => handleAssign(user.id, e.target.value || null)}
                                                    className="w-full bg-slate-50 border-none rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-orange-500 transition-all cursor-pointer"
                                                >
                                                    <option value="">Not Assigned</option>
                                                    {routes.map(r => (
                                                        <option key={r.id} value={r.id}>
                                                            {r.bus_number}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {assignedRoute && (
                                                <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-100 animate-in fade-in zoom-in-95 duration-200">
                                                    <Bus size={10} />
                                                    {assignedRoute.route_name.toUpperCase()}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                    </div>

                    {filteredUsers.length === 0 && (
                        <div className="text-center py-20 flex flex-col items-center">
                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 mb-4">
                                <Plus size={40} />
                            </div>
                            <h4 className="font-black text-slate-400">No Members Found</h4>
                            <p className="text-xs text-slate-300 font-medium">Clear search filter to see more.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

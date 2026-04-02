import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { 
    FiDownload, FiBox, FiActivity, 
    FiMapPin, FiUsers, FiArrowUpRight, FiArrowDownRight 
} from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
    ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

const InventoryReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [filters, setFilters] = useState({ itemId: '', locationId: '' });
    const [items, setItems] = useState<any[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    
    const [activityData, setActivityData] = useState<any[]>([]);
    const [fastMoving, setFastMoving] = useState<any[]>([]);
    const [slowMoving, setSlowMoving] = useState<any[]>([]);
    const [customerData, setCustomerData] = useState<any[]>([]);
    const [locationData, setLocationData] = useState<any[]>([]);

    const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

    useEffect(() => {
        fetchMetadata();
        fetchReports();
    }, []);

    const fetchMetadata = async () => {
        try {
            const [itemsRes, locsRes] = await Promise.all([
                authenticatedFetch('/api/master/stock-item'),
                authenticatedFetch('/api/master/location')
            ]);
            if (itemsRes.ok) setItems(await itemsRes.json());
            if (locsRes.ok) setLocations(await locsRes.json());
        } catch (err) {
            console.error("Failed to fetch metadata", err);
        }
    };

    const fetchReports = async () => {
        try {
            const query = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                itemId: filters.itemId,
                locationId: filters.locationId
            }).toString();

            const [activity, fast, slow, customers, locs] = await Promise.all([
                authenticatedFetch(`/api/reports/inventory/activity_history?${query}`),
                authenticatedFetch(`/api/reports/inventory/fast_moving?${query}`),
                authenticatedFetch(`/api/reports/inventory/slow_moving?${query}`),
                authenticatedFetch(`/api/reports/inventory/customer_issuance?${query}`),
                authenticatedFetch(`/api/reports/inventory/location_issuance?${query}`)
            ]);

            if (activity.ok) setActivityData(await activity.json());
            if (fast.ok) setFastMoving(await fast.json());
            if (slow.ok) setSlowMoving(await slow.json());
            if (customers.ok) setCustomerData(await customers.json());
            if (locs.ok) setLocationData(await locs.json());
        } catch (err) {
            toast.error("Failed to load report data");
        }
    };

    const handleExport = (format: 'excel' | 'pdf') => {
        const queryParams = new URLSearchParams({
            startDate: dateRange.start,
            endDate: dateRange.end,
            itemId: filters.itemId,
            locationId: filters.locationId,
            format
        }).toString();
        window.open(`http://localhost:8000/api/reports/inventory/activity_history?${queryParams}`, '_blank');
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto pb-10">
            {/* Filter & Export Controls */}
            <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-xl shadow-black/5`}>
                <div className="flex flex-col lg:flex-row gap-6 items-end justify-between">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold uppercase ml-1 opacity-50">From Date</label>
                            <input
                                type="date"
                                className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                value={dateRange.start}
                                onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold uppercase ml-1 opacity-50">To Date</label>
                            <input
                                type="date"
                                className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                value={dateRange.end}
                                onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold uppercase ml-1 opacity-50">Stock Item</label>
                            <select
                                className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                value={filters.itemId}
                                onChange={e => setFilters({ ...filters, itemId: e.target.value })}
                            >
                                <option value="">All Items</option>
                                {items.map(i => <option key={i.id} value={i.id}>{i.description}</option>)}
                            </select>
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-bold uppercase ml-1 opacity-50">Location</label>
                            <select
                                className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                value={filters.locationId}
                                onChange={e => setFilters({ ...filters, locationId: e.target.value })}
                            >
                                <option value="">All Locations</option>
                                {locations.map(l => <option key={l.id} value={l.id}>{l.location_code}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="flex gap-2 w-full lg:w-auto">
                        <button
                            onClick={fetchReports}
                            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/25 transition-all active:scale-95"
                        >
                            <FiActivity /> Update
                        </button>
                        <button
                            onClick={() => handleExport('excel')}
                            className={`p-2.5 rounded-xl border transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}`}
                            title="Export Excel"
                        >
                            <FiDownload size={20} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Moving Items Visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Fast Moving */}
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><FiArrowUpRight size={20} /></div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Fast Moving Items</h3>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={fastMoving} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={0.1} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="item_name" type="category" width={100} fontSize={10} stroke={isDark ? '#94a3b8' : '#64748b'} strokeOpacity={0.5} />
                                <Tooltip 
                                    cursor={{fill: 'transparent'}}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="total_issued" fill="#10b981" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Slow Moving */}
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-fuchsia-500/10 text-fuchsia-500 rounded-lg"><FiArrowDownRight size={20} /></div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Slow Moving Items</h3>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={slowMoving} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={0.1} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="item_name" type="category" width={100} fontSize={10} stroke={isDark ? '#94a3b8' : '#64748b'} strokeOpacity={0.5} />
                                <Tooltip 
                                    cursor={{fill: 'transparent'}}
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="total_issued" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Distribution Visualizations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Customer Issuance */}
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg"><FiUsers size={20} /></div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Customer-wise Issuance</h3>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={customerData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {customerData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Location Issuance */}
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-indigo-500/10 text-indigo-500 rounded-lg"><FiMapPin size={20} /></div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Location-wise Issuance</h3>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={locationData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {locationData.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[(index + 2) % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Activity History Table */}
            <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-2 bg-slate-500/10 text-slate-500 rounded-lg"><FiBox size={20} /></div>
                    <div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Stock Item Activity History</h3>
                        <p className={`text-xs ${theme.textSecondary} opacity-60 uppercase tracking-widest font-bold`}>Transaction Audit Log</p>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                            <tr>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Doc No</th>
                                <th className="px-6 py-4">Item</th>
                                <th className="px-6 py-4">Type</th>
                                <th className="px-6 py-4 text-right">Qty</th>
                                <th className="px-6 py-4">Location</th>
                                <th className="px-6 py-4">Lot/Serial</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {activityData.length > 0 ? activityData.map((row, i) => (
                                <tr key={i} className="hover:bg-blue-500/5 transition-colors">
                                    <td className={`px-6 py-4 font-bold ${theme.textPrimary}`}>{new Date(row.date).toLocaleDateString()}</td>
                                    <td className={`px-6 py-4 font-medium text-blue-500`}>{row.doc_no}</td>
                                    <td className={`px-6 py-4 ${theme.textPrimary}`}>{row.item_name}</td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all
                                            ${row.transaction_type === 'GRN' ? 'bg-emerald-500/10 text-emerald-500' : 
                                              row.transaction_type === 'ISSUE' ? 'bg-blue-500/10 text-blue-500' : 
                                              'bg-amber-500/10 text-amber-500'}`}
                                        >
                                            {row.transaction_type}
                                        </span>
                                    </td>
                                    <td className={`px-6 py-4 text-right font-extrabold ${row.quantity > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                        {row.quantity > 0 ? `+${row.quantity}` : row.quantity}
                                    </td>
                                    <td className={`px-6 py-4 ${theme.textSecondary}`}>{row.location_code || 'N/A'}</td>
                                    <td className={`px-6 py-4 text-[10px] ${theme.textSecondary}`}>
                                        {row.lot_number && <div className="font-bold">Lot: {row.lot_number}</div>}
                                        {row.serial_number && <div className="opacity-70">S/N: {row.serial_number}</div>}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-500 italic">No activity recorded for this criteria.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default InventoryReports;

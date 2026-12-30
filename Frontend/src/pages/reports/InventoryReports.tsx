import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useNavigate } from 'react-router-dom';
import { 
    FiDownload, FiBox, FiActivity, FiFileText,
    FiMapPin, FiUsers, FiArrowUpRight, FiArrowDownRight, FiDollarSign, FiPrinter, FiMail, FiClock, FiRefreshCw
} from 'react-icons/fi';
import EmailReportModal from '../../components/EmailReportModal';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
    ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { authenticatedFetch, buildApiUrl } from '../../utils/api';
import toast from 'react-hot-toast';

const InventoryReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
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
    const [valuationData, setValuationData] = useState<any[]>([]);
    const [productionData, setProductionData] = useState<any[]>([]);
    const [dispatchStatusData, setDispatchStatusData] = useState<any[]>([]);
    const [conversionData, setConversionData] = useState<any[]>([]);
    const [productionPeriod, setProductionPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
    const [productionLoading, setProductionLoading] = useState(false);
    const [dispatchLoading, setDispatchLoading] = useState(false);
    const [conversionLoading, setConversionLoading] = useState(false);
    const [loading, setLoading] = useState(false);
    const [emailModalOpen, setEmailModalOpen] = useState(false);
    const navigate = useNavigate();

    // Activity Pagination State
    const [activityPage, setActivityPage] = useState(1);
    const [activityTotal, setActivityTotal] = useState(0);
    const activityLimit = 10;

    const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

    useEffect(() => {
        fetchMetadata();
        fetchReports();
    }, []);

    useEffect(() => {
        fetchProductionReport();
    }, [productionPeriod]);

    const fetchMetadata = async () => {
        try {
            const [itemsRes, locsRes] = await Promise.all([
                authenticatedFetch('/api/master/stock-items'),
                authenticatedFetch('/api/master/locations')
            ]);
            if (itemsRes.ok) {
                const data = await itemsRes.json();
                setItems(Array.isArray(data) ? data : data.data || []);
            }
            if (locsRes.ok) {
                const data = await locsRes.json();
                setLocations(Array.isArray(data) ? data : data.data || []);
            }
        } catch (err) {
            console.error("Failed to fetch metadata", err);
        }
    };

    const fetchProductionReport = async () => {
        setProductionLoading(true);
        try {
            const query = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                period: productionPeriod
            }).toString();
            const res = await authenticatedFetch(`/api/reports/production/summary?${query}`);
            if (res.ok) {
                const json = await res.json();
                const trend = Array.isArray(json.data?.trend)
                    ? json.data.trend
                    : Array.isArray(json.data)
                        ? json.data
                        : [];
                setProductionData(trend);
            } else {
                setProductionData([]);
            }
        } catch (err) {
            console.error(err);
            setProductionData([]);
        } finally {
            setProductionLoading(false);
        }
    };

    const fetchDispatchStatus = async () => {
        setDispatchLoading(true);
        try {
            const query = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end
            }).toString();
            const res = await authenticatedFetch(`/api/reports/inventory/finished_goods_dispatch_status?${query}`);
            if (res.ok) {
                const json = await res.json();
                setDispatchStatusData(Array.isArray(json.data) ? json.data : []);
            } else {
                setDispatchStatusData([]);
            }
        } catch (err) {
            console.error(err);
            setDispatchStatusData([]);
        } finally {
            setDispatchLoading(false);
        }
    };

    const fetchStockConversionReport = async () => {
        setConversionLoading(true);
        try {
            const query = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end
            }).toString();
            const res = await authenticatedFetch(`/api/reports/inventory/stock_conversion?${query}`);
            if (res.ok) {
                const json = await res.json();
                setConversionData(json.data || []);
            } else {
                setConversionData([]);
            }
        } catch (err) {
            console.error(err);
            setConversionData([]);
        } finally {
            setConversionLoading(false);
        }
    };

    const fetchReports = async () => {
        setLoading(true);
        // Reset page to 1 on full refresh
        setActivityPage(1);
        try {
            const query = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                itemId: filters.itemId,
                locationId: filters.locationId,
                page: '1',
                limit: activityLimit.toString()
            }).toString();

            const productionQuery = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                period: productionPeriod
            }).toString();

            const summaryQuery = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end
            }).toString();

            const [activity, fast, slow, customers, locs, valuation, production, dispatch, conversion] = await Promise.all([
                authenticatedFetch(`/api/reports/inventory/activity_history?${query}`),
                authenticatedFetch(`/api/reports/inventory/fast_moving?${query}`),
                authenticatedFetch(`/api/reports/inventory/slow_moving?${query}`),
                authenticatedFetch(`/api/reports/inventory/customer_issuance?${query}`),
                authenticatedFetch(`/api/reports/inventory/location_issuance?${query}`),
                authenticatedFetch(`/api/reports/inventory/valuation?${summaryQuery}`),
                authenticatedFetch(`/api/reports/production/summary?${productionQuery}`),
                authenticatedFetch(`/api/reports/inventory/finished_goods_dispatch_status?${summaryQuery}`),
                authenticatedFetch(`/api/reports/inventory/stock_conversion?${summaryQuery}`)
            ]);

            if (activity.ok) {
                const res = await activity.json();
                setActivityData(Array.isArray(res.data) ? res.data : []);
                setActivityTotal(res.meta?.total || 0);
            }
            if (fast.ok) {
                const res = await fast.json();
                setFastMoving(Array.isArray(res.data) ? res.data : []);
            }
            if (slow.ok) {
                const res = await slow.json();
                setSlowMoving(Array.isArray(res.data) ? res.data : []);
            }
            if (customers.ok) {
                const res = await customers.json();
                setCustomerData(Array.isArray(res.data) ? res.data : []);
            }
            if (locs.ok) {
                const res = await locs.json();
                setLocationData(Array.isArray(res.data) ? res.data : []);
            }
            if (valuation.ok) {
                const res = await valuation.json();
                setValuationData(Array.isArray(res.data) ? res.data : []);
            }
            if (production.ok) {
                const res = await production.json();
                const trend = Array.isArray(res.data?.trend)
                    ? res.data.trend
                    : Array.isArray(res.data)
                        ? res.data
                        : [];
                setProductionData(trend);
            }
            if (dispatch.ok) {
                const res = await dispatch.json();
                setDispatchStatusData(Array.isArray(res.data) ? res.data : []);
            }
            if (conversion.ok) {
                const res = await conversion.json();
                setConversionData(Array.isArray(res.data) ? res.data : []);
            }
        } catch (err) {
            toast.error("Failed to load report data");
        } finally {
            setLoading(false);
        }
    };

    const fetchActivityOnly = async (page: number) => {
        setLoading(true);
        try {
            const query = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                itemId: filters.itemId,
                locationId: filters.locationId,
                page: page.toString(),
                limit: activityLimit.toString()
            }).toString();

            const res = await authenticatedFetch(`/api/reports/inventory/activity_history?${query}`);
            if (res.ok) {
                const result = await res.json();
                setActivityData(Array.isArray(result.data) ? result.data : []);
                setActivityTotal(result.meta?.total || 0);
            }
        } catch (err) {
            toast.error("Failed to update activity list");
        } finally {
            setLoading(false);
        }
    };

    const handlePageChange = (newPage: number) => {
        setActivityPage(newPage);
        fetchActivityOnly(newPage);
    };

    const handleExport = (format: 'excel' | 'pdf') => {
        const queryParams = new URLSearchParams({
            startDate: dateRange.start,
            endDate: dateRange.end,
            itemId: filters.itemId,
            locationId: filters.locationId,
            format
        }).toString();
        window.open(buildApiUrl(`/api/reports/inventory/activity_history?${queryParams}`), '_blank');
    };

    // Helper for Valuation by Warehouse
    const getValuationByWarehouse = () => {
        if (!Array.isArray(valuationData)) return [];
        const grouped: any = {};
        valuationData.forEach(item => {
            if (!item || !item.warehouse_name) return;
            if (!grouped[item.warehouse_name]) grouped[item.warehouse_name] = 0;
            grouped[item.warehouse_name] += Number(item.total_value) || 0;
        });
        return Object.entries(grouped).map(([name, value]) => ({ name, value }));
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

                    <div className="flex flex-wrap gap-2 w-full lg:w-auto no-print">
                        <button
                            onClick={fetchReports}
                            disabled={loading}
                            className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/25 transition-all active:scale-95 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <FiActivity className={loading ? 'animate-spin' : ''} /> {loading ? 'Updating...' : 'Update'}
                        </button>
                        <button
                            onClick={() => handleExport('excel')}
                            className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                            title="Export Excel"
                        >
                            <FiDownload /> Excel
                        </button>
                        <button
                            onClick={() => handleExport('pdf')}
                            className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                            title="Export PDF"
                        >
                            <FiDownload /> PDF
                        </button>
                        <button
                            onClick={() => window.print()}
                            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700 shadow-lg shadow-amber-500/25 transition-all active:scale-95"
                            title="Print Report"
                        >
                            <FiPrinter /> Print
                        </button>
                        <button
                            onClick={() => setEmailModalOpen(true)}
                            className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-500/25 transition-all active:scale-95"
                            title="Email Report"
                        >
                            <FiMail /> Email
                        </button>
                    </div>
                </div>
            </div>

            <div className={`grid grid-cols-1 md:grid-cols-2 gap-4`}> 
                <button
                    type="button"
                    onClick={() => navigate('/inventory/reports/transactions')}
                    className={`group rounded-3xl p-6 border ${theme.borderColor} ${theme.cardBg} shadow-xl shadow-black/5 transition hover:-translate-y-1 hover:shadow-2xl`}
                >
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-11 h-11 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                            <FiActivity size={20} />
                        </div>
                        <div>
                            <p className={`text-xs uppercase tracking-[0.2em] font-semibold ${theme.textSecondary}`}>Stock Management</p>
                            <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Item-wise Transaction History</h3>
                        </div>
                    </div>
                    <p className={`text-sm ${theme.textSecondary} opacity-80`}>Detailed item transaction log with running balance for stock on hand.</p>
                </button>
                <button
                    type="button"
                    onClick={() => navigate('/inventory/reports/mrs')}
                    className={`group rounded-3xl p-6 border ${theme.borderColor} ${theme.cardBg} shadow-xl shadow-black/5 transition hover:-translate-y-1 hover:shadow-2xl`}
                >
                    <div className="flex items-center gap-3 mb-3">
                        <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                            <FiFileText size={20} />
                        </div>
                        <div>
                            <p className={`text-xs uppercase tracking-[0.2em] font-semibold ${theme.textSecondary}`}>Stock Management</p>
                            <h3 className={`text-lg font-bold ${theme.textPrimary}`}>MRS Date-wise Report</h3>
                        </div>
                    </div>
                    <p className={`text-sm ${theme.textSecondary} opacity-80`}>Material return summary by date, customer and location for stock reconciliation.</p>
                </button>
            </div>

            {/* Stock Valuation Analytics */}
            <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-2xl shadow-blue-500/5`}>
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg"><FiDollarSign size={20} /></div>
                        <div>
                            <h3 className={`text-xl font-black ${theme.textPrimary}`}>Stock Valuation Analysis</h3>
                            <p className={`text-xs ${theme.textSecondary} opacity-60 uppercase tracking-widest font-bold`}>Financial Inventory Auditing</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className={`text-[10px] font-bold uppercase ${theme.textSecondary}`}>Total Valuation</p>
                        <p className="text-2xl font-black text-blue-500">
                            {formatMoney(valuationData.reduce((acc, curr) => acc + Number(curr.total_value), 0))}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div className="h-[350px]">
                        <p className={`text-sm font-bold mb-4 opacity-70 ${theme.textPrimary}`}>Valuation by Warehouse</p>
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={getValuationByWarehouse()}>
                                <defs>
                                    <linearGradient id="valGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.2}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.05} />
                                <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} stroke={isDark ? '#94a3b8' : '#64748b'} />
                                <YAxis fontSize={10} axisLine={false} tickLine={false} stroke={isDark ? '#94a3b8' : '#64748b'} tickFormatter={(val) => formatMoney(val)} />
                                <Tooltip 
                                    cursor={{fill: 'rgba(59, 130, 246, 0.05)'}}
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="value" fill="url(#valGrad)" radius={[6, 6, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div>
                        <p className={`text-sm font-bold mb-4 opacity-70 ${theme.textPrimary}`}>Highest Value Items</p>
                        <div className="space-y-4">
                            {valuationData.sort((a,b) => b.total_value - a.total_value).slice(0, 5).map((item, i) => (
                                <div key={i} className={`p-4 rounded-2xl border ${isDark ? 'bg-slate-800/20 border-slate-700/50' : 'bg-slate-50 border-slate-100'} flex items-center justify-between group hover:border-blue-500/50 transition-all`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${isDark ? 'bg-slate-800 text-blue-500' : 'bg-white text-blue-600 shadow-sm'}`}>
                                            {i + 1}
                                        </div>
                                        <div>
                                            <p className={`text-sm font-bold ${theme.textPrimary}`}>{item.item_name}</p>
                                            <p className={`text-[10px] ${theme.textSecondary} opacity-60 font-mono`}>{item.item_code} | {item.quantity} units</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-black text-blue-500">{formatMoney(item.total_value)}</p>
                                        <p className={`text-[10px] ${theme.textSecondary} opacity-50`}>{formatMoney(item.price)} / unit</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Production and Conversion Insights */}
            <div className="space-y-8">
                <div className="grid grid-cols-1 gap-8">
                    <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                        <div className="flex items-start justify-between gap-4 mb-8">
                            <div>
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="p-2 rounded-2xl bg-cyan-500/10 text-cyan-500"><FiClock size={20} /></div>
                                    <div>
                                        <p className={`text-xs uppercase tracking-[0.2em] font-semibold ${theme.textSecondary}`}>Production Report</p>
                                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Finished Goods Production Trend</h3>
                                    </div>
                                </div>
                                <p className={`text-sm ${theme.textSecondary} opacity-80`}>Daily, weekly or monthly production quantities from job orders.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                {(['daily', 'weekly', 'monthly'] as const).map(period => (
                                    <button
                                        key={period}
                                        type="button"
                                        onClick={() => setProductionPeriod(period)}
                                        className={`px-3 py-2 rounded-full text-xs font-semibold transition ${productionPeriod === period ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'} ${isDark ? 'dark:bg-slate-700 dark:text-white' : ''}`}
                                    >
                                        {period.charAt(0).toUpperCase() + period.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="h-[320px]">
                            {productionLoading ? (
                                <div className="flex items-center justify-center h-full text-sm text-slate-500">
                                    Loading production summary...
                                </div>
                            ) : !Array.isArray(productionData) || productionData.length === 0 ? (
                                <div className="flex items-center justify-center h-full text-sm text-slate-500">
                                    No production summary data for the selected range.
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                    <BarChart data={Array.isArray(productionData) ? productionData : []} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.08} />
                                        <XAxis dataKey="period" fontSize={10} stroke={isDark ? '#94a3b8' : '#64748b'} tickLine={false} axisLine={false} angle={-35} textAnchor="end" interval={0} />
                                        <YAxis fontSize={10} stroke={isDark ? '#94a3b8' : '#64748b'} tickLine={false} axisLine={false} />
                                        <Tooltip cursor={{ fill: 'rgba(59, 130, 246, 0.05)' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                                        <Bar dataKey="total_quantity" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={32} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 rounded-2xl bg-indigo-500/10 text-indigo-500"><FiActivity size={20} /></div>
                            <div>
                                <p className={`text-xs uppercase tracking-[0.2em] font-semibold ${theme.textSecondary}`}>Dispatch Status</p>
                                <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Finished Goods Dispatched</h3>
                            </div>
                        </div>
                        <div className="h-[320px]">
                            {dispatchLoading ? (
                                <div className="flex items-center justify-center h-full text-sm text-slate-500">
                                    Loading dispatch status...
                                </div>
                            ) : !Array.isArray(dispatchStatusData) || dispatchStatusData.length === 0 ? (
                                <div className="flex items-center justify-center h-full text-sm text-slate-500">
                                    No finished goods dispatch records found.
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                    <BarChart data={(Array.isArray(dispatchStatusData) ? dispatchStatusData : []).slice(0, 8)} margin={{ top: 10, right: 10, left: 0, bottom: 45 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.08} />
                                        <XAxis dataKey="item_name" fontSize={10} stroke={isDark ? '#94a3b8' : '#64748b'} tickLine={false} axisLine={false} interval={0} angle={-35} textAnchor="end" />
                                        <YAxis fontSize={10} stroke={isDark ? '#94a3b8' : '#64748b'} tickLine={false} axisLine={false} />
                                        <Tooltip cursor={{ fill: 'rgba(79, 70, 229, 0.05)' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                                        <Bar dataKey="dispatched_qty" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={28} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </div>
                </div>

                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 rounded-2xl bg-amber-500/10 text-amber-500"><FiRefreshCw size={20} /></div>
                        <div>
                            <p className={`text-xs uppercase tracking-[0.2em] font-semibold ${theme.textSecondary}`}>Stock Conversion</p>
                            <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Material to Finished Goods Ratio</h3>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                                <tr>
                                    <th className="px-6 py-4">Job Order</th>
                                    <th className="px-6 py-4">Item</th>
                                    <th className="px-6 py-4 text-right">Produced Qty</th>
                                    <th className="px-6 py-4 text-right">Raw Material Qty</th>
                                    <th className="px-6 py-4 text-right">Conversion Ratio</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                                {conversionLoading ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">Loading conversion report...</td>
                                    </tr>
                               ) : conversionData.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">No stock conversion records available.</td>
                                    </tr>
                                ) : conversionData.map((row, i) => (
                                    <tr key={i} className="hover:bg-blue-500/5 transition-colors">
                                        <td className={`px-6 py-4 font-medium ${theme.textPrimary}`}>{row.job_order || 'N/A'}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{row.item_name}</td>
                                        <td className="px-6 py-4 text-right">{Number(row.produced_qty).toLocaleString()}</td>
                                        <td className="px-6 py-4 text-right">{Number(row.raw_material_qty).toLocaleString()}</td>
                                        <td className="px-6 py-4 text-right">{row.conversion_ratio !== null ? Number(row.conversion_ratio).toFixed(4) : 'N/A'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Moving Items Visualizations */}
            <div className="grid grid-cols-1 gap-8">
                {/* Fast Moving */}
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg"><FiArrowUpRight size={20} /></div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Fast Moving Items</h3>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={Array.isArray(fastMoving) ? fastMoving : []} layout="vertical">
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
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={Array.isArray(slowMoving) ? slowMoving : []} layout="vertical">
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
            <div className="grid grid-cols-1 gap-8">
                {/* Customer Issuance */}
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg"><FiUsers size={20} /></div>
                        <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Customer-wise Issuance</h3>
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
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
                                    nameKey="label"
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
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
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
                                    nameKey="label"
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
                                            ${row.transaction_type === 'GRN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-500 dark:border-emerald-500/20' : 
                                              row.transaction_type === 'ISSUE' ? 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-500 dark:border-blue-500/20' : 
                                              'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-500 dark:border-amber-500/20'}`}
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

                {/* Pagination Controls */}
                {!loading && activityTotal > activityLimit && (
                    <div className={`px-6 py-4 border-t ${isDark ? 'border-slate-800' : 'border-slate-100'} flex items-center justify-between`}>
                        <div className={`text-xs font-bold uppercase ${theme.textSecondary} opacity-50`}>
                            Showing {(activityPage - 1) * activityLimit + 1} to {Math.min(activityPage * activityLimit, activityTotal)} of {activityTotal}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handlePageChange(activityPage - 1)}
                                disabled={activityPage === 1}
                                className={`px-4 py-1.5 rounded-xl border text-[11px] font-bold uppercase transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 disabled:opacity-20' : 'border-gray-200 hover:bg-gray-50 disabled:opacity-50'} disabled:cursor-not-allowed`}
                            >
                                Previous
                            </button>
                            <div className={`flex items-center px-4 rounded-xl text-[11px] font-black ${isDark ? 'bg-slate-800 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                                Page {activityPage} of {Math.ceil(activityTotal / activityLimit)}
                            </div>
                            <button
                                onClick={() => handlePageChange(activityPage + 1)}
                                disabled={activityPage >= Math.ceil(activityTotal / activityLimit)}
                                className={`px-4 py-1.5 rounded-xl border text-[11px] font-bold uppercase transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 disabled:opacity-20' : 'border-gray-200 hover:bg-gray-50 disabled:opacity-50'} disabled:cursor-not-allowed`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <EmailReportModal
                isOpen={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                domain="inventory"
                reportType="activity_history"
                filters={{
                    startDate: dateRange.start,
                    endDate: dateRange.end,
                    itemId: filters.itemId,
                    locationId: filters.locationId
                }}
            />
        </div>
    );
};

export default InventoryReports;



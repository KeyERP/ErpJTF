import React, { useState, useEffect, useMemo } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiFilter, FiTrendingUp, FiDollarSign, FiPieChart, FiArrowUpRight, FiLoader, FiInbox, FiPrinter, FiMail, FiUsers, FiClock } from 'react-icons/fi';
import {
    ComposedChart, Area, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart
} from 'recharts';
import { authenticatedFetch } from '../../utils/api';
import EmailReportModal from '../../components/EmailReportModal';

interface SalesRow {
    date: string;
    total_invoices: number;
    total_revenue: number;
    total_vat: number;
    total_net: number;
}

const SalesReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [data, setData] = useState<SalesRow[]>([]);
    const [staffData, setStaffData] = useState<any[]>([]);
    const [productionData, setProductionData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [staffLoading, setStaffLoading] = useState(false);
    const [productionLoading, setProductionLoading] = useState(false);
    const [periodType, setPeriodType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
    const [error, setError] = useState<string | null>(null);
    const [emailModalOpen, setEmailModalOpen] = useState(false);

    const fetchSalesData = async () => {
        try {
            setLoading(true);
            setError(null);
            const query = new URLSearchParams();
            if (dateRange.start) query.set('startDate', dateRange.start);
            if (dateRange.end) query.set('endDate', dateRange.end);

            const res = await authenticatedFetch(`/api/reports/sales/summary?${query.toString()}`);
            if (res.ok) {
                const json = await res.json();
                if (json.success && Array.isArray(json.data)) {
                    const normalized: SalesRow[] = json.data.map((row: any) => ({
                        date: row.date || '',
                        total_invoices: Number(row.total_invoices) || 0,
                        total_revenue: Number(row.total_revenue) || 0,
                        total_vat: Number(row.total_vat) || 0,
                        total_net: Number(row.total_net) || 0,
                    }));
                    setData(normalized);
                } else {
                    setData([]);
                }
            } else {
                setError('Failed to fetch sales data');
                setData([]);
            }
        } catch (err) {
            console.error(err);
            setError('Network error while fetching sales data');
            setData([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchSalesStaffStatus = async () => {
        try {
            setStaffLoading(true);
            const query = new URLSearchParams();
            if (dateRange.start) query.set('startDate', dateRange.start);
            if (dateRange.end) query.set('endDate', dateRange.end);

            const res = await authenticatedFetch(`/api/reports/sales/staff_status?${query.toString()}`);
            if (res.ok) {
                const json = await res.json();
                setStaffData(json.success && Array.isArray(json.data) ? json.data : []);
            } else {
                setStaffData([]);
            }
        } catch (err) {
            console.error(err);
            setStaffData([]);
        } finally {
            setStaffLoading(false);
        }
    };

    const fetchProductionReport = async () => {
        try {
            setProductionLoading(true);
            const query = new URLSearchParams();
            if (dateRange.start) query.set('startDate', dateRange.start);
            if (dateRange.end) query.set('endDate', dateRange.end);
            query.set('period', periodType);

            const res = await authenticatedFetch(`/api/reports/production/summary?${query.toString()}`);
            if (res.ok) {
                const json = await res.json();
                setProductionData(json.success && Array.isArray(json.data) ? json.data : []);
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

    useEffect(() => {
        fetchSalesData();
    }, [dateRange]);

    useEffect(() => {
        fetchSalesStaffStatus();
        fetchProductionReport();
    }, [dateRange, periodType]);

    // Chart data: reverse so oldest date is on the left
    const chartData = useMemo(() => [...data].reverse(), [data]);

    // Dynamic stats computed from fetched data
    const stats = useMemo(() => {
        const totalRevenue = data.reduce((sum, r) => sum + r.total_revenue, 0);
        const totalVat = data.reduce((sum, r) => sum + r.total_vat, 0);
        const totalNet = data.reduce((sum, r) => sum + r.total_net, 0);

        const fmt = (v: number) =>
            v >= 1000
                ? `Rs ${(v / 1000).toFixed(1)}k`
                : `Rs ${v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

        return [
            { label: 'Total Revenue', value: fmt(totalRevenue), icon: FiDollarSign, color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { label: 'Total VAT', value: fmt(totalVat), icon: FiPieChart, color: 'text-purple-500', bg: 'bg-purple-500/10' },
            { label: 'Net Sales', value: fmt(totalNet), icon: FiTrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
        ];
    }, [data]);

    const handleExport = (format: 'excel' | 'pdf') => {
        const queryParams = new URLSearchParams({ format });
        if (dateRange.start) queryParams.set('startDate', dateRange.start);
        if (dateRange.end) queryParams.set('endDate', dateRange.end);
        window.open(`http://localhost:8000/api/reports/sales/summary?${queryParams.toString()}`, '_blank');
    };

    const handleExportStaff = (format: 'excel' | 'pdf') => {
        const queryParams = new URLSearchParams({ format });
        if (dateRange.start) queryParams.set('startDate', dateRange.start);
        if (dateRange.end) queryParams.set('endDate', dateRange.end);
        window.open(`http://localhost:8000/api/reports/sales/staff_status?${queryParams.toString()}`, '_blank');
    };

    const handleExportProduction = (format: 'excel' | 'pdf') => {
        const queryParams = new URLSearchParams({ format, period: periodType });
        if (dateRange.start) queryParams.set('startDate', dateRange.start);
        if (dateRange.end) queryParams.set('endDate', dateRange.end);
        window.open(`http://localhost:8000/api/reports/production/summary?${queryParams.toString()}`, '_blank');
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '—';
        try {
            const d = new Date(dateStr + 'T00:00:00');
            return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto">
            {/* Filter & Export Controls */}
            <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between shadow-xl shadow-black/5`}>
                <div className="flex flex-wrap items-center gap-6 w-full lg:w-auto">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-gray-100'} ${theme.textSecondary}`}>
                            <FiFilter size={18} />
                        </div>
                        <span className={`text-sm font-bold uppercase tracking-wider ${theme.textSecondary}`}>Date Filters</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase ml-1 opacity-50">From</span>
                            <input
                                type="date"
                                className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                value={dateRange.start}
                                onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-bold uppercase ml-1 opacity-50">To</span>
                            <input
                                type="date"
                                className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                value={dateRange.end}
                                onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3 w-full lg:w-auto mt-4 lg:mt-0 no-print">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> PDF
                    </button>
                    <button
                        onClick={() => window.print()}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700 shadow-lg shadow-amber-500/25 transition-all active:scale-95"
                    >
                        <FiPrinter /> Print
                    </button>
                    <button
                        onClick={() => setEmailModalOpen(true)}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-500/25 transition-all active:scale-95"
                    >
                        <FiMail /> Email
                    </button>
                </div>
            </div>

            {/* Error Banner */}
            {error && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-medium">
                    {error}
                </div>
            )}

            {/* Premium Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {stats.map((stat, idx) => (
                    <div key={idx} className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300`}>
                        <div className={`absolute top-0 right-0 p-6 opacity-10 group-hover:scale-125 transition-transform duration-500 ${stat.color}`}>
                            <stat.icon size={80} />
                        </div>
                        <div className="relative z-10">
                            <div className={`${stat.bg} ${stat.color} p-3 rounded-2xl w-fit mb-4`}>
                                <stat.icon size={24} />
                            </div>
                            <p className={`text-sm font-bold tracking-tight uppercase opacity-60 ${theme.textSecondary}`}>{stat.label}</p>
                            <div className="flex items-end gap-3 mt-1">
                                <h3 className={`text-3xl font-extrabold ${theme.textPrimary}`}>
                                    {loading ? '...' : stat.value}
                                </h3>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Chart Section */}
            <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Sales Transaction Performance</h3>
                        <p className={`text-sm ${theme.textSecondary} opacity-60`}>Daily overview of invoices issued and net value generated</p>
                    </div>
                </div>
                <div className="h-[400px]">
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <FiLoader className="animate-spin text-blue-500 text-3xl" />
                        </div>
                    ) : chartData.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full opacity-50">
                            <FiInbox className="text-4xl mb-3" />
                            <p className={`text-sm font-medium ${theme.textSecondary}`}>No sales data available for the selected period</p>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis
                                    dataKey="date"
                                    stroke={isDark ? '#475569' : '#94a3b8'}
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    dy={10}
                                    tickFormatter={(val) => {
                                        try {
                                            const d = new Date(val + 'T00:00:00');
                                            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                        } catch { return val; }
                                    }}
                                />
                                <YAxis
                                    yAxisId="left"
                                    stroke={isDark ? '#475569' : '#94a3b8'}
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(val) => {
                                        const num = Number(val);
                                        if (isNaN(num)) return 'Rs 0';
                                        return num >= 1000 ? `Rs ${(num / 1000).toFixed(1)}k` : `Rs ${num}`;
                                    }}
                                    dx={-10}
                                />
                                <YAxis
                                    yAxisId="right"
                                    orientation="right"
                                    stroke={isDark ? '#a855f7' : '#8b5cf6'}
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    tickFormatter={(val) => String(val)}
                                    dx={10}
                                />
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: isDark ? '#1e293b' : '#fff',
                                        borderColor: isDark ? '#334155' : '#e2e8f0',
                                        borderRadius: '16px',
                                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                        padding: '12px'
                                    }}
                                    itemStyle={{ fontWeight: 'bold' }}
                                />
                                <Legend />
                                <Bar yAxisId="right" dataKey="total_invoices" name="Invoices Count" fill="#a855f7" radius={[4, 4, 0, 0]} barSize={20} />
                                <Area
                                    yAxisId="left"
                                    type="monotone"
                                    dataKey="total_revenue"
                                    name="Gross Revenue"
                                    stroke="#3b82f6"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorRev)"
                                    animationDuration={1500}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>

            {/* Sales Staff Wise Status */}
            <div className="grid grid-cols-1 gap-8">
                <div className={`rounded-3xl border ${theme.borderColor} ${theme.cardBg} shadow-xl shadow-black/5`}> 
                    <div className="p-6 border-b border-inherit bg-slate-500/5 flex items-center justify-between gap-4">
                        <div>
                            <h3 className={`text-lg font-bold tracking-tight ${theme.textPrimary}`}>Sales Staff Wise Status</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Performance summary by salesperson for the selected period</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => handleExportStaff('excel')}
                                className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-50'} transition-all`}
                            >
                                Excel
                            </button>
                            <button
                                onClick={() => handleExportStaff('pdf')}
                                className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-50'} transition-all`}
                            >
                                PDF
                            </button>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                                <tr>
                                    <th className="px-6 py-4">Sales Staff</th>
                                    <th className="px-6 py-4 text-center">Invoices</th>
                                    <th className="px-6 py-4 text-right">Revenue</th>
                                    <th className="px-6 py-4 text-right">Draft</th>
                                    <th className="px-6 py-4 text-right">Posted</th>
                                    <th className="px-6 py-4 text-right">Closed</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                                {staffLoading ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center">
                                            <FiLoader className="animate-spin text-blue-500 text-2xl mx-auto" />
                                        </td>
                                    </tr>
                                ) : staffData.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className={`px-6 py-12 text-center ${theme.textSecondary} opacity-50`}>
                                            No staff sales data for the selected dates
                                        </td>
                                    </tr>
                                ) : (
                                    staffData.map((row, index) => (
                                        <tr key={index} className={`group hover:bg-blue-500/5 transition-colors cursor-default`}>
                                            <td className={`px-6 py-5 font-bold ${theme.textPrimary}`}>{row.staff_name || 'Unassigned'}</td>
                                            <td className="px-6 py-5 text-center font-medium text-slate-500">{row.invoice_count || 0}</td>
                                            <td className={`px-6 py-5 text-right font-extrabold ${theme.textPrimary}`}>
                                                LKR {Number(row.total_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </td>
                                            <td className="px-6 py-5 text-right font-medium text-slate-500">{row.draft_invoices || 0}</td>
                                            <td className="px-6 py-5 text-right font-medium text-slate-500">{row.posted_invoices || 0}</td>
                                            <td className="px-6 py-5 text-right font-medium text-slate-500">{row.closed_invoices || 0}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className={`rounded-3xl border ${theme.borderColor} ${theme.cardBg} shadow-xl shadow-black/5`}> 
                    <div className="p-6 border-b border-inherit bg-slate-500/5 flex flex-col sm:flex-row sm:items-center xl:flex-col xl:items-start 2xl:flex-row 2xl:items-center justify-between gap-4">
                        <div>
                            <h3 className={`text-lg font-bold tracking-tight ${theme.textPrimary}`}>Production Report</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Daily, weekly, and monthly production insight</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {['daily', 'weekly', 'monthly'].map((type) => (
                                <button
                                    key={type}
                                    onClick={() => setPeriodType(type as 'daily' | 'weekly' | 'monthly')}
                                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${periodType === type ? 'bg-blue-600 text-white' : isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-50'}`}
                                >
                                    {type.charAt(0).toUpperCase() + type.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center xl:flex-col xl:items-start 2xl:flex-row 2xl:items-center justify-between gap-3 mb-5">
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <FiClock size={18} />
                                <span>{periodType.charAt(0).toUpperCase() + periodType.slice(1)} view over selected range</span>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    onClick={() => handleExportProduction('excel')}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-50'} transition-all`}
                                >
                                    Excel
                                </button>
                                <button
                                    onClick={() => handleExportProduction('pdf')}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold ${isDark ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-50'} transition-all`}
                                >
                                    PDF
                                </button>
                            </div>
                        </div>
                        {productionLoading ? (
                            <div className="flex items-center justify-center h-48">
                                <FiLoader className="animate-spin text-blue-500 text-3xl" />
                            </div>
                        ) : productionData.length === 0 ? (
                            <div className={`rounded-3xl border ${theme.borderColor} ${theme.cardBg} p-12 text-center ${theme.textSecondary} opacity-60`}>
                                No production records were found for this period.
                            </div>
                        ) : (
                            <div className="space-y-5">
                                <div className="h-[260px] w-full">
                                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                                        <BarChart data={[...productionData].reverse()} margin={{ top: 10, right: 0, left: -10, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                            <XAxis dataKey="period" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
                                            <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: isDark ? '#1e293b' : '#fff',
                                                    borderColor: isDark ? '#334155' : '#e2e8f0',
                                                    borderRadius: '16px',
                                                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                                    padding: '12px'
                                                }}
                                                itemStyle={{ fontWeight: 'bold' }}
                                            />
                                            <Legend />
                                            <Bar dataKey="order_count" name="Job Orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="total_quantity" name="Quantity" fill="#a855f7" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                                            <tr>
                                                <th className="px-6 py-4">Period</th>
                                                <th className="px-6 py-4 text-center">Job Orders</th>
                                                <th className="px-6 py-4 text-right">Quantity</th>
                                                <th className="px-6 py-4 text-right">Completed</th>
                                                <th className="px-6 py-4 text-right">In Progress</th>
                                            </tr>
                                        </thead>
                                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                                            {productionData.map((row, index) => (
                                                <tr key={index} className={`group hover:bg-blue-500/5 transition-colors cursor-default`}>
                                                    <td className={`px-6 py-5 font-bold ${theme.textPrimary}`}>{row.period}</td>
                                                    <td className="px-6 py-5 text-center font-medium text-slate-500">{row.order_count || 0}</td>
                                                    <td className={`px-6 py-5 text-right font-extrabold ${theme.textPrimary}`}>{row.total_quantity || 0}</td>
                                                    <td className="px-6 py-5 text-right font-medium text-emerald-500">{row.completed_orders || 0}</td>
                                                    <td className="px-6 py-5 text-right font-medium text-amber-500">{row.in_progress || 0}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modern Table */}
            <div className={`rounded-3xl border ${theme.borderColor} overflow-hidden shadow-xl shadow-black/5 ${theme.cardBg}`}>
                <div className="p-6 border-b border-inherit bg-slate-500/5">
                    <h3 className={`text-lg font-bold tracking-tight ${theme.textPrimary}`}>Transaction History</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                            <tr>
                                <th className="px-8 py-5">Accounting Date</th>
                                <th className="px-8 py-5 text-center">Invoices</th>
                                <th className="px-8 py-5 text-right">Gross Revenue</th>
                                <th className="px-8 py-5 text-right">Tax (VAT)</th>
                                <th className="px-8 py-5 text-right">Net Liquidity</th>
                                <th className="px-8 py-5 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-8 py-12 text-center">
                                        <FiLoader className="animate-spin text-blue-500 text-2xl mx-auto" />
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className={`px-8 py-12 text-center ${theme.textSecondary} opacity-50`}>
                                        No transactions found
                                    </td>
                                </tr>
                            ) : (
                                data.map((row, i) => (
                                    <tr key={i} className={`group hover:bg-blue-500/5 transition-colors cursor-default`}>
                                        <td className={`px-8 py-5 font-bold ${theme.textPrimary}`}>{formatDate(row.date)}</td>
                                        <td className={`px-8 py-5 text-center font-medium ${theme.textSecondary}`}>{row.total_invoices}</td>
                                        <td className={`px-8 py-5 text-right font-extrabold ${theme.textPrimary}`}>
                                            Rs {row.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className={`px-8 py-5 text-right font-medium text-purple-500`}>
                                            Rs {row.total_vat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className={`px-8 py-5 text-right font-medium text-emerald-500`}>
                                            Rs {row.total_net.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-8 py-5 text-center">
                                            <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 uppercase tracking-widest">
                                                Processed
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <EmailReportModal
                isOpen={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                domain="sales"
                reportType="summary"
                filters={{
                    startDate: dateRange.start,
                    endDate: dateRange.end
                }}
            />
        </div>
    );
};

export default SalesReports;



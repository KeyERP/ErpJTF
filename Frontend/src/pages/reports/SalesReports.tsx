import React, { useState, useEffect, useMemo } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiFilter, FiTrendingUp, FiDollarSign, FiPieChart, FiArrowUpRight, FiLoader, FiInbox } from 'react-icons/fi';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { authenticatedFetch } from '../../utils/api';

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
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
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
                        // Normalize: ensure numeric fields are actual numbers, not strings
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
        fetchSalesData();
    }, [dateRange]);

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

                <div className="flex gap-3 w-full lg:w-auto mt-4 lg:mt-0">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/25 transition-all active:scale-95"
                    >
                        <FiDownload /> PDF Report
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
                        <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Revenue Dynamics</h3>
                        <p className={`text-sm ${theme.textSecondary} opacity-60`}>Daily overview of sales performance</p>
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
                            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
                                <Tooltip
                                    contentStyle={{
                                        backgroundColor: isDark ? '#1e293b' : '#fff',
                                        borderColor: isDark ? '#334155' : '#e2e8f0',
                                        borderRadius: '16px',
                                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                        padding: '12px'
                                    }}
                                    itemStyle={{ fontWeight: 'bold' }}
                                    formatter={(value: number) => [`Rs ${value.toLocaleString()}`, 'Revenue']}
                                    labelFormatter={(label) => {
                                        try {
                                            const d = new Date(label + 'T00:00:00');
                                            return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
                                        } catch { return label; }
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="total_revenue"
                                    stroke="#3b82f6"
                                    strokeWidth={4}
                                    fillOpacity={1}
                                    fill="url(#colorRev)"
                                    animationDuration={1500}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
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
        </div>
    );
};

export default SalesReports;

import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { FiDownload, FiUsers, FiBox, FiTruck, FiTrendingUp, FiPrinter, FiMail } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { authenticatedFetch, buildApiUrl } from '../../utils/api';
import EmailReportModal from '../../components/EmailReportModal';

const SupplyReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';

    const [data, setData] = useState<any[]>([]);
    const [emailModalOpen, setEmailModalOpen] = useState(false);

    useEffect(() => {
        const fetchSupplyData = async () => {
            try {
                const res = await authenticatedFetch('/api/reports/supply/activity');
                if (res.ok) {
                    const json = await res.json();
                    setData(json.success && Array.isArray(json.data) ? json.data : []);
                }
            } catch (err) {
                console.error(err);
            }
        };
        fetchSupplyData();
    }, []);

    const handleExport = (format: 'excel' | 'pdf') => {
        window.open(buildApiUrl(`/api/reports/supply/activity?format=${format}`), '_blank');
    };

    const totalVolume = data.reduce((acc, curr) => acc + (curr.total_purchased || 0), 0);
    const avgVolume = Math.round(totalVolume / (data.length || 1));

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Header & Controls */}
            <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} flex flex-wrap gap-4 items-center justify-between shadow-xl shadow-black/5`}>
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl ${isDark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                        <FiTruck size={24} />
                    </div>
                    <div>
                        <h2 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Supply Chain Insights</h2>
                        <p className={`text-xs ${theme.textSecondary} opacity-60`}>Procurement and supplier performance metrics</p>
                    </div>
                </div>

                <div className="flex flex-wrap gap-3 no-print">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> PDF
                    </button>
                    <button
                        onClick={() => window.print()}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700 shadow-lg shadow-amber-500/25 transition-all active:scale-95"
                    >
                        <FiPrinter /> Print
                    </button>
                    <button
                        onClick={() => setEmailModalOpen(true)}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-500/25 transition-all active:scale-95"
                    >
                        <FiMail /> Email
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300`}>
                    <div className="absolute -right-4 -top-4 p-8 opacity-5 text-blue-500 group-hover:scale-110 transition-transform duration-500">
                        <FiUsers size={100} />
                    </div>
                    <div className="relative z-10">
                        <div className={`bg-blue-500/10 text-blue-500 p-3 rounded-2xl w-fit mb-4`}>
                            <FiUsers size={24} />
                        </div>
                        <p className={`text-sm font-bold tracking-tight uppercase opacity-60 ${theme.textSecondary}`}>Active Suppliers</p>
                        <h3 className={`text-3xl font-extrabold mt-1 ${theme.textPrimary}`}>{data.length}</h3>
                    </div>
                </div>

                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300`}>
                    <div className="absolute -right-4 -top-4 p-8 opacity-5 text-indigo-500 group-hover:scale-110 transition-transform duration-500">
                        <FiBox size={100} />
                    </div>
                    <div className="relative z-10">
                        <div className={`bg-indigo-500/10 text-indigo-500 p-3 rounded-2xl w-fit mb-4`}>
                            <FiBox size={24} />
                        </div>
                        <p className={`text-sm font-bold tracking-tight uppercase opacity-60 ${theme.textSecondary}`}>Total Supply Volume</p>
                        <h3 className={`text-3xl font-extrabold mt-1 ${theme.textPrimary}`}>{formatMoney(totalVolume)}</h3>
                    </div>
                </div>

                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5 relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300`}>
                    <div className="absolute -right-4 -top-4 p-8 opacity-5 text-emerald-500 group-hover:scale-110 transition-transform duration-500">
                        <FiTrendingUp size={100} />
                    </div>
                    <div className="relative z-10">
                        <div className={`bg-emerald-500/10 text-emerald-500 p-3 rounded-2xl w-fit mb-4`}>
                            <FiTrendingUp size={24} />
                        </div>
                        <p className={`text-sm font-bold tracking-tight uppercase opacity-60 ${theme.textSecondary}`}>Avg Purchase</p>
                        <h3 className={`text-3xl font-extrabold mt-1 ${theme.textPrimary}`}>{formatMoney(avgVolume)}</h3>
                    </div>
                </div>
            </div>

            {/* Charts Section */}
            <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Supplier Supply Volume</h3>
                        <p className={`text-sm ${theme.textSecondary} opacity-60`}>Top suppliers by total procurement value</p>
                    </div>
                </div>
                <div className="h-[400px]">
                    {data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full opacity-50">
                            <p className={`text-sm font-medium ${theme.textSecondary}`}>No supplier data available</p>
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={[...(Array.isArray(data) ? data : [])].sort((a, b) => (b.total_purchased || 0) - (a.total_purchased || 0)).slice(0, 10)} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 20 }}>
                                <defs>
                                    <linearGradient id="supplierGrad" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.2} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis type="number" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => formatMoney(val)} />
                                <YAxis dataKey="supplier_name" type="category" width={140} stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
                                <Tooltip
                                    cursor={{ fill: isDark ? '#334155' : '#f8fafc', opacity: 0.4 }}
                                    contentStyle={{
                                        backgroundColor: isDark ? '#1e293b' : '#fff',
                                        borderColor: isDark ? '#334155' : '#e2e8f0',
                                        borderRadius: '16px',
                                        boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                        padding: '12px'
                                    }}
                                    formatter={(value: any) => [formatMoney(value), 'Total Purchased']}
                                />
                                <Bar dataKey="total_purchased" fill="url(#supplierGrad)" radius={[0, 8, 8, 0]} barSize={24} animationDuration={1500} name="Total Supply" />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className={`rounded-3xl border ${theme.borderColor} overflow-hidden shadow-xl shadow-black/5 ${theme.cardBg}`}>
                <div className="p-6 border-b border-inherit bg-slate-500/5 flex items-center justify-between">
                    <h3 className={`text-lg font-bold tracking-tight ${theme.textPrimary}`}>Supplier Distribution</h3>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full bg-slate-500/10 ${theme.textSecondary}`}>
                        {data.length} Records
                    </span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                            <tr>
                                <th className="px-8 py-5">Supplier Name</th>
                                <th className="px-8 py-5">Supplier ID</th>
                                <th className="px-8 py-5">Contact</th>
                                <th className="px-8 py-5 text-right">Total Supply</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {data.map((row, i) => (
                                <tr key={i} className={`group hover:bg-indigo-500/5 transition-colors`}>
                                    <td className="px-8 py-5">
                                        <div className={`font-bold ${theme.textPrimary}`}>{row.supplier_name}</div>
                                        <div className="text-[10px] opacity-40 uppercase tracking-widest mt-0.5">Primary Vendor</div>
                                    </td>
                                    <td className={`px-8 py-5 font-mono text-xs ${theme.textSecondary}`}>{row.supplier_code}</td>
                                    <td className="px-8 py-5">
                                        <div className={`font-medium ${theme.textPrimary}`}>{row.contact_person}</div>
                                        <div className="text-xs opacity-60">{row.phone}</div>
                                    </td>
                                    <td className={`px-8 py-5 text-right font-extrabold ${theme.textPrimary}`}>
                                        Rs {(row.total_purchased || 0).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <EmailReportModal
                isOpen={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                domain="supply"
                reportType="activity"
                filters={{}}
            />
        </div>
    );
};

export default SupplyReports;


import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiUsers, FiBox, FiTruck, FiTrendingUp } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const SupplyReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [data, setData] = useState<any[]>([]);

    useEffect(() => {
        // Fetch Supply Data
        fetch('http://localhost:8000/api/reports/supply/activity')
            .then(res => res.json())
            .then(data => setData(data.data || []))
            .catch(err => console.error(err));
    }, []);

    const handleExport = (format: 'excel' | 'pdf') => {
        window.open(`http://localhost:8000/api/reports/supply/activity?format=${format}`, '_blank');
    };

    const totalVolume = data.reduce((acc, curr) => acc + (curr.total_purchased || 0), 0);
    const avgVolume = Math.round(totalVolume / (data.length || 1));

    const applyDateFilter = (type: 'daily' | 'weekly' | 'monthly' | 'annually') => {
        const end = new Date();
        const start = new Date();
        if (type === 'daily') {
            start.setDate(end.getDate() - 1);
        } else if (type === 'weekly') {
            start.setDate(end.getDate() - 7);
        } else if (type === 'monthly') {
            start.setMonth(end.getMonth() - 1);
        } else if (type === 'annually') {
            start.setFullYear(end.getFullYear() - 1);
        }
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(end.toISOString().split('T')[0]);
    };

    const renderDynamicTable = () => {
        if (data.length === 0) {
            return (
                <div className={`p-8 text-center rounded-xl border ${theme.borderColor} ${theme.textSecondary}`}>
                    No data available for the selected filters.
                </div>
            );
        }

        const keys = Object.keys(data[0]);

        return (
            <div className={`rounded-xl border ${theme.borderColor} overflow-x-auto shadow-sm`}>
                <table className="w-full text-sm text-left">
                    <thead className={`${isDark ? 'bg-slate-800/50' : 'bg-gray-50'} ${theme.textSecondary} font-medium`}>
                        <tr>
                            {keys.map(k => (
                                <th key={k} className="px-6 py-4 whitespace-nowrap capitalize">
                                    {k.replace(/_/g, ' ')}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                        {data.map((row, i) => (
                            <tr key={i} className={`group hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors`}>
                                {keys.map(k => {
                                    const value = row[k];
                                    const displayValue = value === null ? '-' : 
                                        (typeof value === 'number' && (k.includes('amount') || k.includes('revenue') || k.includes('price'))) 
                                        ? `$${Number(value).toLocaleString()}` : 
                                        (typeof value === 'string' && (k.includes('date') || (value.includes('T') && value.includes('Z'))))
                                        ? value.split('T')[0] : value;
                                    
                                    return (
                                        <td key={k} className={`px-6 py-4 whitespace-nowrap ${theme.textPrimary}`}>
                                            {displayValue}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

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

                <div className="flex gap-3">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/25 transition-all active:scale-95"
                    >
                        <FiDownload /> PDF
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
                        <p className={`text-sm font-bold tracking-tight uppercase opacity-60 ${theme.textSecondary}`}>Total Purchase Volume</p>
                        <h3 className={`text-3xl font-extrabold mt-1 ${theme.textPrimary}`}>${totalVolume.toLocaleString()}</h3>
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
                        <h3 className={`text-3xl font-extrabold mt-1 ${theme.textPrimary}`}>${avgVolume.toLocaleString()}</h3>
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Top Suppliers by Volume</h3>
                        <p className={`text-sm ${theme.textSecondary} opacity-60`}>Leading partners by procurement value</p>
                    </div>
                </div>
                <div className="h-96">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <XAxis dataKey="supplier_name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} dy={10} />
                            <YAxis 
                                stroke={isDark ? '#475569' : '#94a3b8'} 
                                fontSize={11} 
                                tickLine={false} 
                                axisLine={false} 
                                tickFormatter={(val) => `$${val/1000}k`}
                                dx={-10}
                            />
                            <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                            <Tooltip
                                cursor={{ fill: isDark ? '#334155' : '#f8fafc', opacity: 0.4 }}
                                contentStyle={{ 
                                    backgroundColor: isDark ? '#1e293b' : '#fff', 
                                    borderColor: isDark ? '#334155' : '#e2e8f0', 
                                    borderRadius: '16px',
                                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                    padding: '12px'
                                }}
                            />
                            <Bar dataKey="total_purchased" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={48} animationDuration={1500} />
                        </BarChart>
                    </ResponsiveContainer>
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
                                <th className="px-8 py-5">Supplier Entity</th>
                                <th className="px-8 py-5">Partner ID</th>
                                <th className="px-8 py-5">Communication</th>
                                <th className="px-8 py-5 text-right">Total Volume</th>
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
                                        ${(row.total_purchased || 0).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default SupplyReports;

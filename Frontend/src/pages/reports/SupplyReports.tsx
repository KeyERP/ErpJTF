
import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload } from 'react-icons/fi';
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

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header / Controls */}
            <div className={`p-4 rounded-2xl border ${theme.cardBg} ${theme.borderColor} flex flex-wrap gap-4 items-center justify-between shadow-sm`}>
                <div className="flex items-center gap-4">
                    <h2 className={`text-lg font-semibold ${theme.textPrimary}`}>Supply Activity</h2>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}`}
                    >
                        <FiDownload /> PDF
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor} shadow-sm hover:shadow-md transition-shadow`}>
                    <p className={`text-sm ${theme.textSecondary}`}>Active Suppliers</p>
                    <h3 className={`text-2xl font-bold mt-1 ${theme.textPrimary}`}>{data.length}</h3>
                </div>
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor} shadow-sm hover:shadow-md transition-shadow`}>
                    <p className={`text-sm ${theme.textSecondary}`}>Total Purchase Volume</p>
                    <h3 className={`text-2xl font-bold mt-1 ${theme.textPrimary}`}>
                        ${data.reduce((acc, curr) => acc + (curr.total_purchased || 0), 0).toLocaleString()}
                    </h3>
                </div>
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor} shadow-sm hover:shadow-md transition-shadow`}>
                    <p className={`text-sm ${theme.textSecondary}`}>Avg Purchase</p>
                    <h3 className={`text-2xl font-bold mt-1 ${theme.textPrimary}`}>
                        ${Math.round(data.reduce((acc, curr) => acc + (curr.total_purchased || 0), 0) / (data.length || 1)).toLocaleString()}
                    </h3>
                </div>
            </div>

            {/* Chart */}
            <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor} shadow-sm`}>
                <h3 className={`text-lg font-bold mb-6 ${theme.textPrimary}`}>Top Suppliers by Volume</h3>
                <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <XAxis dataKey="supplier_name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                            <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.1} />
                            <Tooltip
                                cursor={{ fill: isDark ? '#334155' : '#f1f5f9', opacity: 0.4 }}
                                contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            />
                            <Bar dataKey="total_purchased" fill="#8b5cf6" radius={[4, 4, 0, 0]} barSize={40} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Table */}
            <div className={`rounded-xl border ${theme.borderColor} overflow-hidden shadow-sm`}>
                <table className="w-full text-sm text-left">
                    <thead className={`${isDark ? 'bg-slate-800/50' : 'bg-gray-50'} ${theme.textSecondary} font-medium`}>
                        <tr>
                            <th className="px-6 py-4">Supplier</th>
                            <th className="px-6 py-4">Code</th>
                            <th className="px-6 py-4">Contact</th>
                            <th className="px-6 py-4 text-right">Volume</th>
                        </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                        {data.map((row, i) => (
                            <tr key={i} className={`group hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors`}>
                                <td className={`px-6 py-4 font-medium ${theme.textPrimary}`}>{row.supplier_name}</td>
                                <td className={`px-6 py-4 ${theme.textSecondary}`}>{row.supplier_code}</td>
                                <td className={`px-6 py-4 ${theme.textSecondary}`}>
                                    <div className="flex flex-col">
                                        <span>{row.contact_person}</span>
                                        <span className="text-xs opacity-70">{row.phone}</span>
                                    </div>
                                </td>
                                <td className={`px-6 py-4 text-right ${theme.textPrimary}`}>${row.total_purchased?.toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </div>
    );
};

export default SupplyReports;

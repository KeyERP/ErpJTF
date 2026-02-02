import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiFilter } from 'react-icons/fi';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const SalesReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [dateRange, setDateRange] = useState({ start: '', end: '' });

    const [data, setData] = useState<any[]>([]);

    // Mock Data for initial view (replace with API fetch later)
    useEffect(() => {
        // fetchReport();
        // Mocking data for now
        setData([
            { date: '2024-01-01', total_revenue: 4000, total_net: 3200, total_vat: 800 },
            { date: '2024-01-02', total_revenue: 3000, total_net: 2400, total_vat: 600 },
            { date: '2024-01-03', total_revenue: 5500, total_net: 4400, total_vat: 1100 },
            { date: '2024-01-04', total_revenue: 4500, total_net: 3600, total_vat: 900 },
            { date: '2024-01-05', total_revenue: 6000, total_net: 4800, total_vat: 1200 },
        ]);
    }, []);

    const handleExport = (format: 'excel' | 'pdf') => {
        const queryParams = new URLSearchParams({
            startDate: dateRange.start,
            endDate: dateRange.end,
            format
        }).toString();

        window.open(`http://localhost:8000/api/reports/sales/summary?${queryParams}`, '_blank');
    };

    return (
        <div className="space-y-6">
            {/* Header / Controls */}
            <div className={`p-4 rounded-2xl border ${theme.cardBg} ${theme.borderColor} flex flex-wrap gap-4 items-center justify-between`}>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${theme.textSecondary}`}>From:</span>
                        <input
                            type="date"
                            className={`px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-blue-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
                            value={dateRange.start}
                            onChange={e => setDateRange({ ...dateRange, start: e.target.value })}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${theme.textSecondary}`}>To:</span>
                        <input
                            type="date"
                            className={`px-3 py-2 rounded-lg border text-sm focus:ring-2 focus:ring-blue-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
                            value={dateRange.end}
                            onChange={e => setDateRange({ ...dateRange, end: e.target.value })}
                        />
                    </div>
                    <button className="p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors">
                        <FiFilter />
                    </button>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700'}`}
                    >
                        <FiDownload /> PDF
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor}`}>
                    <p className={`text-sm ${theme.textSecondary}`}>Total Revenue</p>
                    <h3 className={`text-2xl font-bold mt-1 ${theme.textPrimary}`}>$23,000</h3>
                </div>
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor}`}>
                    <p className={`text-sm ${theme.textSecondary}`}>Total VAT</p>
                    <h3 className={`text-2xl font-bold mt-1 ${theme.textPrimary}`}>$3,600</h3>
                </div>
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor}`}>
                    <p className={`text-sm ${theme.textSecondary}`}>Net Sales</p>
                    <h3 className={`text-2xl font-bold mt-1 ${theme.textPrimary}`}>$19,400</h3>
                </div>
            </div>

            {/* Chart */}
            <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor}`}>
                <h3 className={`text-lg font-bold mb-6 ${theme.textPrimary}`}>Revenue Trend</h3>
                <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="date" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                            <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                            <Tooltip
                                contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '8px' }}
                            />
                            <Area type="monotone" dataKey="total_revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Table */}
            <div className={`rounded-xl border ${theme.borderColor} overflow-hidden`}>
                <table className="w-full text-sm text-left">
                    <thead className={`${isDark ? 'bg-slate-800/50' : 'bg-gray-50'} ${theme.textSecondary} font-medium`}>
                        <tr>
                            <th className="px-6 py-4">Date</th>
                            <th className="px-6 py-4 text-right">Revenue</th>
                            <th className="px-6 py-4 text-right">VAT</th>
                            <th className="px-6 py-4 text-right">Net</th>
                        </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                        {data.map((row, i) => (
                            <tr key={i} className={`group hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors`}>
                                <td className={`px-6 py-4 ${theme.textPrimary}`}>{row.date}</td>
                                <td className={`px-6 py-4 text-right font-medium ${theme.textPrimary}`}>${row.total_revenue}</td>
                                <td className={`px-6 py-4 text-right ${theme.textSecondary}`}>${row.total_vat}</td>
                                <td className={`px-6 py-4 text-right ${theme.textSecondary}`}>${row.total_net}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </div>
    );
};

export default SalesReports;

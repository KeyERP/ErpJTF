import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiFilter, FiTrendingUp, FiDollarSign, FiPieChart, FiArrowUpRight } from 'react-icons/fi';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addStandardHeader } from '@/utils/pdfHeader';

const SalesReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const [data, setData] = useState<any[]>([]);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    useEffect(() => {
        setData([
            { date: '2024-01-01', total_revenue: 4000, total_net: 3200, total_vat: 800 },
            { date: '2024-01-02', total_revenue: 3000, total_net: 2400, total_vat: 600 },
            { date: '2024-01-03', total_revenue: 5500, total_net: 4400, total_vat: 1100 },
            { date: '2024-01-04', total_revenue: 4500, total_net: 3600, total_vat: 900 },
            { date: '2024-01-05', total_revenue: 6000, total_net: 4800, total_vat: 1200 },
        ]);
    }, []);

    const handleExport = async (format: 'excel' | 'pdf') => {
        if (format === 'excel') {
            const queryParams = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                format: 'excel'
            }).toString();
            window.open(`http://localhost:8000/api/reports/sales/summary?${queryParams}`, '_blank');
            return;
        }

        // PDF Generation on Frontend
        const doc = new jsPDF({
            orientation: 'portrait'
        });

        const now = new Date();
        const startY = await addStandardHeader(doc, {
            docType: 'Sales Performance Report',
            docNumber: `SLS-${now.getTime()}`,
            date: now.toLocaleDateString() + ' ' + now.toLocaleTimeString(),
            itemsCount: data.length
        }, false); // Force light mode for PDF branding

        if (data.length > 0) {
            const headers = ['ACCOUNTING DATE', 'GROSS REVENUE', 'TAX (VAT)', 'NET LIQUIDITY', 'STATUS'];
            const body = data.map(row => [
                row.date,
                `$${row.total_revenue.toLocaleString()}`,
                `$${row.total_vat.toLocaleString()}`,
                `$${row.total_net.toLocaleString()}`,
                'Processed'
            ]);

            autoTable(doc, {
                head: [headers],
                body: body,
                startY: startY,
                theme: 'grid',
                headStyles: {
                    fillColor: [59, 130, 246], // blue-500
                    textColor: [255, 255, 255],
                    fontSize: 9,
                    fontStyle: 'bold'
                },
                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                    textColor: [30, 41, 59], // Dark text
                    valign: 'middle'
                },
                columnStyles: {
                    1: { halign: 'right' },
                    2: { halign: 'right' },
                    3: { halign: 'right' },
                    4: { halign: 'center' }
                },
                alternateRowStyles: {
                    fillColor: [249, 250, 251]
                }
            });
        }

        doc.save(`sales_report_${now.getTime()}.pdf`);
    };

    const stats = [
        { label: 'Total Revenue', value: '$23,000', icon: FiDollarSign, color: 'text-blue-500', bg: 'bg-blue-500/10', trend: '+12.5%' },
        { label: 'Total VAT', value: '$3,600', icon: FiPieChart, color: 'text-purple-500', bg: 'bg-purple-500/10', trend: '+5.2%' },
        { label: 'Net Sales', value: '$19,400', icon: FiTrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10', trend: '+14.8%' },
    ];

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
                                <h3 className={`text-3xl font-extrabold ${theme.textPrimary}`}>{stat.value}</h3>
                                <div className="flex items-center text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-lg mb-1">
                                    <FiArrowUpRight className="mr-0.5" /> {stat.trend}
                                </div>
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
                    <div className="hidden sm:flex gap-2">
                        {['Day', 'Week', 'Month'].map(t => (
                            <button key={t} className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${t === 'Day' ? 'bg-blue-500 text-white' : (isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-gray-100 text-gray-500')}`}>
                                {t}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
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
                            />
                            <YAxis 
                                stroke={isDark ? '#475569' : '#94a3b8'} 
                                fontSize={11} 
                                tickLine={false} 
                                axisLine={false} 
                                tickFormatter={(val) => `$${val/1000}k`} 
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
                </div>
            </div>

            {/* Modern Table */}
            <div className={`rounded-3xl border ${theme.borderColor} overflow-hidden shadow-xl shadow-black/5 ${theme.cardBg}`}>
                <div className="p-6 border-b border-inherit bg-slate-500/5 flex items-center justify-between">
                    <h3 className={`text-xl font-black tracking-tight ${theme.textPrimary}`}>Transaction History</h3>
                    <div className="flex items-center gap-4">
                        <span className={`text-[10px] font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 uppercase tracking-widest`}>
                            {data.length} Results
                        </span>
                        {Math.ceil(data.length / itemsPerPage) > 1 && (
                            <div className="flex items-center gap-1">
                                <button 
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className={`p-1 rounded-md transition-colors ${currentPage === 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-blue-500/10 text-blue-500'}`}
                                >
                                    ‹
                                </button>
                                <span className={`text-[10px] font-extrabold ${theme.textSecondary}`}>
                                    {currentPage} / {Math.ceil(data.length / itemsPerPage)}
                                </span>
                                <button 
                                    onClick={() => setCurrentPage(p => Math.min(Math.ceil(data.length / itemsPerPage), p + 1))}
                                    disabled={currentPage === Math.ceil(data.length / itemsPerPage)}
                                    className={`p-1 rounded-md transition-colors ${currentPage === Math.ceil(data.length / itemsPerPage) ? 'opacity-30 cursor-not-allowed' : 'hover:bg-blue-500/10 text-blue-500'}`}
                                >
                                    ›
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-black text-[12px] uppercase tracking-widest border-b border-inherit`}>
                            <tr>
                                <th className="px-8 py-6">Accounting Date</th>
                                <th className="px-8 py-6 text-right">Gross Revenue</th>
                                <th className="px-8 py-6 text-right">Tax (VAT)</th>
                                <th className="px-8 py-6 text-right">Net Liquidity</th>
                                <th className="px-8 py-6 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((row, i) => (
                                <tr key={i} className={`group hover:bg-blue-500/5 transition-all duration-200 cursor-default`}>
                                    <td className={`px-8 py-5 font-bold ${theme.textPrimary}`}>{row.date}</td>
                                    <td className={`px-8 py-5 text-right font-black ${theme.textPrimary}`}>${row.total_revenue.toLocaleString()}</td>
                                    <td className={`px-8 py-5 text-right font-black text-purple-500`}>${row.total_vat.toLocaleString()}</td>
                                    <td className={`px-8 py-5 text-right font-black text-emerald-500`}>${row.total_net.toLocaleString()}</td>
                                    <td className="px-8 py-5 text-center">
                                        <span className="px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 uppercase tracking-widest">
                                            Processed
                                        </span>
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

export default SalesReports;

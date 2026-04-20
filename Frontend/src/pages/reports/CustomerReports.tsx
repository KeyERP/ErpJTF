
import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiCalendar, FiUser, FiRefreshCw } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addStandardHeader } from '@/utils/pdfHeader';

const TABS = [
    { id: 'activity', label: 'Activity Report' },
    { id: 'credit_limit', label: 'Credit Limit' },
    { id: 'cash_credit_process', label: 'Cash/Credit Process' },
    { id: 'payment_information', label: 'Payment Information' },
    { id: 'outstanding_details', label: 'Outstanding Details' },
    { id: 'pending_delivery', label: 'Pending Delivery' },
];

const CustomerReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [activeTab, setActiveTab] = useState<string>('activity');
    const [data, setData] = useState<any[]>([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const fetchData = useCallback(() => {
        setIsLoading(true);
        let url = `http://localhost:8000/api/reports/customer/${activeTab}?`;
        if (startDate) url += `startDate=${startDate}&`;
        if (endDate) url += `endDate=${endDate}`;

        fetch(url)
            .then(res => res.json())
            .then(result => {
                setData(result.data || []);
                setIsLoading(false);
            })
            .catch(err => {
                console.error(err);
                setIsLoading(false);
            });
    }, [activeTab, startDate, endDate]);

    useEffect(() => {
        fetchData();
    }, [activeTab, startDate, endDate]);

    const handleExport = async (format: 'excel' | 'pdf') => {
        if (format === 'excel') {
            let url = `http://localhost:8000/api/reports/customer/${activeTab}?format=excel`;
            if (startDate) url += `&startDate=${startDate}`;
            if (endDate) url += `&endDate=${endDate}`;
            window.open(url, '_blank');
            return;
        }

        // PDF Generation on Frontend
        const doc = new jsPDF({
            orientation: Object.keys(data[0] || {}).length > 6 ? 'landscape' : 'portrait'
        });

        const now = new Date();
        const startY = await addStandardHeader(doc, {
            docType: `Customer ${TABS.find(t => t.id === activeTab)?.label}`,
            docNumber: `REP-${now.getTime()}`,
            date: now.toLocaleDateString() + ' ' + now.toLocaleTimeString(),
            itemsCount: data.length
        }, false); // Force light mode for PDF branding

        if (data.length > 0) {
            const keys = Object.keys(data[0]);
            const headers = keys.map(k => k.replace(/_/g, ' ').toUpperCase());
            const body = data.map(row => keys.map(k => {
                const val = row[k];
                const isCurrency = k.toLowerCase().includes('amount') || k.toLowerCase().includes('revenue') || k.toLowerCase().includes('spent') || k.toLowerCase().includes('bal');
                if (typeof val === 'number' && isCurrency) return `$${val.toLocaleString()}`;
                if (k.toLowerCase().includes('date') && typeof val === 'string') return val.split('T')[0];
                return val === null ? '-' : String(val);
            }));

            autoTable(doc, {
                head: [headers],
                body: body,
                startY: startY,
                theme: 'grid',
                headStyles: {
                    fillColor: [16, 185, 129], // emerald-600
                    textColor: [255, 255, 255],
                    fontSize: keys.length > 8 ? 7 : 9,
                    fontStyle: 'bold'
                },
                styles: {
                    fontSize: keys.length > 8 ? 7 : 8,
                    cellPadding: 2,
                    textColor: [30, 41, 59], // Always dark text for PDF readability
                    valign: 'middle'
                },
                alternateRowStyles: {
                    fillColor: [249, 250, 251]
                }
            });
        }

        doc.save(`${activeTab}_report_${now.getTime()}.pdf`);
    };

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
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center p-20 space-y-4">
                    <FiRefreshCw className="animate-spin text-blue-500" size={40} />
                    <p className={`text-sm font-medium ${theme.textSecondary}`}>Processing your data...</p>
                </div>
            );
        }

        if (data.length === 0) {
            return (
                <div className={`p-12 text-center rounded-3xl border ${theme.borderColor} ${theme.cardBg} ${theme.textSecondary} shadow-xl shadow-black/5`}>
                    <p className="text-lg font-bold opacity-60">No data records found</p>
                    <p className="text-sm mt-1 opacity-40">Try adjusting your filters or selecting a different report</p>
                </div>
            );
        }

        const keys = Object.keys(data[0]);
        const totalPages = Math.ceil(data.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedData = data.slice(startIndex, startIndex + itemsPerPage);

        const formatHeader = (key: string) => {
            if (key === 'total_revenue') return 'Sales Value';
            return key.replace(/_/g, ' ').toUpperCase();
        };

        return (


            <div className={`rounded-3xl border ${theme.borderColor} overflow-hidden shadow-xl shadow-black/5 ${theme.cardBg}`}>
                <div className="p-6 border-b border-inherit bg-slate-500/5 flex items-center justify-between">
                    <h3 className={`text-xl font-black tracking-tight ${theme.textPrimary}`}>{TABS.find(t => t.id === activeTab)?.label}</h3>
                    <div className="flex items-center gap-4">
                        <span className={`text-[10px] font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 uppercase tracking-widest`}>
                            {data.length} Results
                        </span>
                        {totalPages > 1 && (
                            <div className="flex items-center gap-1">
                                <button 
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className={`p-1 rounded-md transition-colors ${currentPage === 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-blue-500/10 text-blue-500'}`}
                                >
                                    ‹
                                </button>
                                <span className={`text-[10px] font-extrabold ${theme.textSecondary}`}>
                                    {currentPage} / {totalPages}
                                </span>
                                <button 
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className={`p-1 rounded-md transition-colors ${currentPage === totalPages ? 'opacity-30 cursor-not-allowed' : 'hover:bg-blue-500/10 text-blue-500'}`}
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
                                {keys.map(k => (
                                    <th key={k} className={`px-8 py-6 whitespace-nowrap ${k.includes('count') || k.includes('amount') || k.includes('revenue') ? 'text-right' : 'text-left'}`}>
                                        {formatHeader(k)}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {paginatedData.map((row, i) => (
                                <tr key={i} className={`group hover:bg-blue-500/5 transition-all duration-200 cursor-default`}>
                                    {keys.map(k => {
                                        const value = row[k];
                                        const isCurrency = k.toLowerCase().includes('amount') || k.toLowerCase().includes('revenue') || k.toLowerCase().includes('spent') || k.toLowerCase().includes('bal') || k.toLowerCase().includes('limit');
                                        const isDate = k.toLowerCase().includes('date') || (typeof value === 'string' && value.includes('T') && value.includes('Z'));
                                        
                                        const displayValue = value === null ? '-' : 
                                            (typeof value === 'number' && isCurrency) ? `$${Number(value).toLocaleString()}` : 
                                            (isDate && typeof value === 'string') ? value.split('T')[0] : value;
                                        
                                        const isNumeric = typeof value === 'number' || k.includes('count');

                                        return (
                                            <td key={k} className={`px-8 py-5 whitespace-nowrap ${theme.textPrimary} text-sm ${isNumeric ? 'font-black text-right' : 'font-medium'}`}>
                                                {displayValue}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

            </div>
        );
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto">
            {/* Header & Export Controls */}
            <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between shadow-xl shadow-black/5`}>
                <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                        <FiUser size={24} />
                    </div>
                    <div>
                        <h2 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Customer intelligence</h2>
                        <p className={`text-xs ${theme.textSecondary} opacity-60`}>Engagement and financial standing analytics</p>
                    </div>
                </div>
                <div className="flex gap-3 w-full lg:w-auto">
                    <button
                        onClick={() => handleExport('excel')}
                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold border transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm'}`}
                    >
                        <FiDownload /> Excel
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-500/25 transition-all active:scale-95"
                    >
                        <FiDownload /> PDF
                    </button>
                </div>
            </div>

            {/* Premium Navigation Tabs */}
            <div className={`flex flex-wrap lg:flex-nowrap gap-1 p-1 rounded-2xl border ${theme.borderColor} ${theme.cardBg} shadow-sm overflow-x-auto no-scrollbar`}>
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 min-w-[150px] lg:min-w-0 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeTab === tab.id ? (isDark ? 'bg-blue-600 text-white shadow-lg' : 'bg-blue-500 text-white shadow-md') : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-gray-500 hover:bg-gray-50')}`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Enhanced Filters Section */}
            <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-xl shadow-black/5`}>
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                    <div className="flex flex-wrap items-center gap-6">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-gray-100'} ${theme.textSecondary}`}>
                                <FiCalendar size={18} />
                            </div>
                            <span className={`text-sm font-bold uppercase tracking-wider ${theme.textSecondary}`}>Duration</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] font-bold uppercase ml-1 opacity-50">Start</span>
                                <input 
                                    type="date" 
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-200' : 'bg-white border-gray-200 text-gray-800 shadow-sm'}`}
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] font-bold uppercase ml-1 opacity-50">End</span>
                                <input 
                                    type="date" 
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-blue-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-200' : 'bg-white border-gray-200 text-gray-800 shadow-sm'}`}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:bg-slate-500/5 lg:p-1 lg:rounded-2xl">
                        {['Daily', 'Weekly', 'Monthly', 'Annually'].map(type => (
                            <button
                                key={type}
                                onClick={() => applyDateFilter(type.toLowerCase() as any)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-white text-gray-500 hover:shadow-sm'}`}
                            >
                                {type}
                            </button>
                        ))}
                        <button
                            onClick={() => { setStartDate(''); setEndDate(''); }}
                            className={`px-4 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition-all`}
                        >
                            Reset
                        </button>
                    </div>
                </div>
            </div>

            {/* Conditional Activity Dashboard Chart */}
            {activeTab === 'activity' && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-2xl font-black tracking-tight ${theme.textPrimary}`}>Customer Wise Sales Value</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Top clientele ranked by total lifetime value</p>
                        </div>
                    </div>
                    <div className="h-[450px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data} margin={{ top: 10, right: 30, left: 20, bottom: 20 }} layout="vertical">
                                <XAxis type="number" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val/1000}k`} />
                                <YAxis dataKey="customer_name" type="category" width={140} stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} />
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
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

                                <Bar dataKey="total_revenue" radius={[0, 8, 8, 0]} barSize={24} animationDuration={1500}>

                                    {data.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#34d399'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Dynamic Table Render */}
            <div className="animate-in slide-in-from-bottom-5 duration-700">
                {renderDynamicTable()}
            </div>

            {/* Custom Styles */}
            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};

export default CustomerReports;

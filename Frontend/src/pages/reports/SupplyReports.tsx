import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiUsers, FiBox, FiTruck, FiTrendingUp, FiRefreshCw, FiCalendar } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addStandardHeader } from '@/utils/pdfHeader';

const TABS = [
    { id: 'activity', label: 'Activity Report' },
    { id: 'registered', label: 'Registered Suppliers' },
    { id: 'supply_status', label: 'Supply Status' },
    { id: 'delivered_status', label: 'Delivered Status' },
    { id: 'rfq_status', label: 'RFQ Received Status' },
    { id: 'rfq_non_response', label: 'RFQ Non-Response' },
];

const SupplyReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [data, setData] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<string>('activity');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const fetchData = useCallback(() => {
        setIsLoading(true);
        let url = `http://localhost:8000/api/reports/supply/${activeTab}?`;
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
            let url = `http://localhost:8000/api/reports/supply/${activeTab}?format=excel`;
            if (startDate) url += `&startDate=${startDate}`;
            if (endDate) url += `&endDate=${endDate}`;
            window.open(url, '_blank');
            return;
        }

        // PDF Generation on Frontend
        const doc = new jsPDF({
            orientation: data.length > 0 && Object.keys(data[0]).length > 6 ? 'landscape' : 'portrait'
        });

        const now = new Date();
        const startY = await addStandardHeader(doc, {
            docType: `Supply ${TABS.find(t => t.id === activeTab)?.label}`,
            docNumber: `SUP-${now.getTime()}`,
            date: now.toLocaleDateString() + ' ' + now.toLocaleTimeString(),
            itemsCount: data.length
        }, false); // Force light mode for PDF branding

        if (data.length > 0) {
            const keys = Object.keys(data[0]);
            const headers = keys.map(k => k.replace(/_/g, ' ').toUpperCase());
            const body = data.map(row => keys.map(k => {
                const val = row[k];
                const isCurrency = k.toLowerCase().includes('amount') || k.toLowerCase().includes('cost') || k.toLowerCase().includes('price') || k.toLowerCase().includes('val');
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
                    fillColor: [79, 70, 229], // indigo-600
                    textColor: [255, 255, 255],
                    fontSize: keys.length > 8 ? 7 : 9,
                    fontStyle: 'bold'
                },
                styles: {
                    fontSize: keys.length > 8 ? 7 : 8,
                    cellPadding: 2,
                    textColor: [30, 41, 59], // Dark text
                    valign: 'middle'
                },
                alternateRowStyles: {
                    fillColor: [249, 250, 251]
                }
            });
        }

        doc.save(`${activeTab}_supply_report_${now.getTime()}.pdf`);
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
                                    <th key={k} className={`px-8 py-6 whitespace-nowrap ${k.includes('count') || k.includes('amount') || k.includes('revenue') || k.includes('price') || k.includes('total') ? 'text-right' : 'text-left'}`}>
                                        {k.replace(/_/g, ' ')}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {paginatedData.map((row, i) => (
                                <tr key={i} className={`group hover:bg-blue-500/5 transition-all duration-200 cursor-default`}>
                                    {keys.map(k => {
                                        const value = row[k];
                                        const isCurrency = k.toLowerCase().includes('amount') || k.toLowerCase().includes('revenue') || k.toLowerCase().includes('price') || k.toLowerCase().includes('total');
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
                    <div className={`p-3 rounded-2xl ${isDark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                        <FiTruck size={24} />
                    </div>
                    <div>
                        <h2 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Supply Chain Insights</h2>
                        <p className={`text-xs ${theme.textSecondary} opacity-60`}>Procurement and supplier performance metrics</p>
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
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/25 transition-all active:scale-95"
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
                        className={`flex-1 min-w-[170px] lg:min-w-0 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-300 ${activeTab === tab.id ? (isDark ? 'bg-indigo-600 text-white shadow-lg' : 'bg-indigo-500 text-white shadow-md') : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-gray-500 hover:bg-gray-50')}`}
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
                                    className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-200' : 'bg-white border-gray-200 text-gray-800 shadow-sm'}`}
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-[10px] font-bold uppercase ml-1 opacity-50">End</span>
                                <input 
                                    type="date" 
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className={`px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all ${isDark ? 'bg-slate-800/50 border-slate-700 text-slate-200' : 'bg-white border-gray-200 text-gray-800 shadow-sm'}`}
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
                            Date Reset
                        </button>
                    </div>
                </div>
            </div>

            {/* Conditional Activity Dashboard Charts */}
            {activeTab === 'activity' && (
                <>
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

                    <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Total Purchase Volume</h3>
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
                </>
            )}

            {/* Dynamic Table Render */}
            <div className="animate-in slide-in-from-bottom-5 duration-700">
                {renderDynamicTable()}
            </div>
        </div>
    );
};

export default SupplyReports;


import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiActivity, FiArchive, FiUsers, FiCpu, FiZap, FiRefreshCw } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addStandardHeader } from '@/utils/pdfHeader';
import { authenticatedFetch, buildApiUrl } from '../../utils/api';

const TABS = [
    { id: 'mrp', label: 'Material Requirement Planning (MRP)' },
];

const DemandDistributionReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [activeTab, setActiveTab] = useState<string>('mrp');
    const [data, setData] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    
    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const res = await authenticatedFetch(`/api/reports/demand_distribution/${activeTab}`);
            if (res.ok) {
                const result = await res.json();
                setData(Array.isArray(result.data) ? result.data : []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [activeTab]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleExport = async (format: 'excel' | 'pdf') => {
        if (format === 'excel') {
            window.open(buildApiUrl(`/api/reports/demand_distribution/${activeTab}?format=excel`), '_blank');
            return;
        }

        const doc = new jsPDF({
            orientation: data.length > 0 && Object.keys(data[0]).length > 6 ? 'landscape' : 'portrait',
            format: 'a4'
        });

        const now = new Date();
        const startY = await addStandardHeader(doc, {
            docType: `MRP Planning Report`,
            docNumber: `MRP-${now.getTime()}`,
            date: now.toLocaleDateString() + ' ' + now.toLocaleTimeString(),
            itemsCount: data.length
        }, false);

        if (data.length > 0) {
            const keys = Object.keys(data[0]);
            const headers = keys.map(k => k.replace(/_/g, ' ').toUpperCase());
            const body = data.map(row => keys.map(k => {
                const val = row[k];
                if (typeof val === 'number') return val.toLocaleString();
                return val === null ? '-' : String(val);
            }));

            autoTable(doc, {
                head: [headers],
                body: body,
                startY: startY,
                theme: 'grid',
                headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold' },
                styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] }
            });
        }
        doc.save(`mrp_report_${now.getTime()}.pdf`);
    };

    const renderDynamicTable = () => {
        if (isLoading) return (
            <div className="flex flex-col items-center justify-center p-20 animate-pulse">
                <FiRefreshCw className="animate-spin text-blue-500 mb-4" size={40} />
                <p className={`text-sm font-black uppercase tracking-widest ${theme.textSecondary}`}>Analyzing Requirements...</p>
            </div>
        );

        if (data.length === 0) return (
            <div className={`p-16 text-center rounded-3xl border-2 border-dashed ${theme.borderColor} ${theme.cardBg}`}>
                <FiActivity size={48} className="mx-auto mb-4 opacity-20" />
                <p className="text-xl font-black opacity-40 uppercase tracking-tighter">No MRP records found</p>
                <p className="text-sm mt-2 opacity-30 font-medium">Please ensure demand forecasts are approved.</p>
            </div>
        );

        const keys = Object.keys(data[0]);
        const totalPages = Math.ceil(data.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedData = data.slice(startIndex, startIndex + itemsPerPage);

        return (
            <div className={`rounded-3xl border ${theme.borderColor} overflow-hidden shadow-2xl shadow-black/10 ${theme.cardBg}`}>
                <div className="p-8 border-b border-inherit bg-slate-500/5 flex items-center justify-between">
                    <div>
                        <h3 className={`text-2xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Requirement Analysis</h3>
                        <p className={`text-xs ${theme.textSecondary} font-bold opacity-50`}>Gap analysis between Forecast and Physical Stock</p>
                    </div>
                    <div className="flex items-center gap-6">
                        <span className={`text-[10px] font-black px-4 py-1.5 rounded-full bg-blue-500 text-white uppercase tracking-widest shadow-lg shadow-blue-500/20`}>
                            {data.length} SKUs Identified
                        </span>
                        {totalPages > 1 && (
                            <div className="flex items-center gap-2 bg-slate-500/10 p-1 rounded-xl">
                                <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className={`p-1.5 rounded-lg ${currentPage === 1 ? 'opacity-20' : 'hover:bg-white text-blue-500'}`}>‹</button>
                                <span className="text-[10px] font-black px-2">{currentPage} / {totalPages}</span>
                                <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className={`p-1.5 rounded-lg ${currentPage === totalPages ? 'opacity-20' : 'hover:bg-white text-blue-500'}`}>›</button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`${isDark ? 'bg-slate-800/50' : 'bg-gray-50/80'} ${theme.textSecondary} font-black text-[12px] uppercase tracking-widest border-b border-inherit`}>
                            <tr>
                                {keys.map(k => (
                                    <th key={k} className={`px-8 py-6 whitespace-nowrap ${typeof data[0][k] === 'number' ? 'text-right' : 'text-left'}`}>
                                        {k.replace(/_/g, ' ')}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {paginatedData.map((row, i) => (
                                <tr key={i} className={`group hover:bg-blue-600/5 transition-all duration-300`}>
                                    {keys.map(k => {
                                        const val = row[k];
                                        const isGap = k === 'net_requirement_gap';
                                        return (
                                            <td key={k} className={`px-8 py-5 whitespace-nowrap ${theme.textPrimary} text-sm ${typeof val === 'number' ? 'font-black text-right' : 'font-medium'} ${isGap && val > 0 ? 'text-rose-500' : ''}`}>
                                                {typeof val === 'number' ? val.toLocaleString() : String(val || '-')}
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
        <div className="space-y-10 animate-in fade-in duration-1000 max-w-7xl mx-auto">
            {/* Header / Export */}
            <div className={`p-8 rounded-[40px] border ${theme.cardBg} ${theme.borderColor} flex flex-col lg:flex-row gap-8 items-start lg:items-center justify-between shadow-2xl shadow-black/5`}>
                <div className="flex items-center gap-6">
                    <div className={`p-5 rounded-[24px] ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'} shadow-inner`}>
                        <FiActivity size={32} />
                    </div>
                    <div>
                        <h2 className={`text-3xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Demand & Distribution</h2>
                        <p className={`text-sm ${theme.textSecondary} font-bold opacity-60`}>Orchestrating production arrangements and resource logistics</p>
                    </div>
                </div>
                <div className="flex gap-4 w-full lg:w-auto">
                    <button onClick={() => handleExport('excel')} className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest border-2 transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-100 hover:bg-gray-50 text-gray-700 shadow-xl'}`}>
                        Excel
                    </button>
                    <button onClick={() => handleExport('pdf')} className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest bg-blue-600 text-white hover:bg-blue-700 shadow-2xl shadow-blue-500/40 transition-all active:scale-95">
                        PDF Planning
                    </button>
                </div>
            </div>

            {/* Tactical Stats Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {[
                    { label: 'Man-hours Total', val: '4,820', icon: FiUsers, color: 'text-orange-500', bg: 'bg-orange-500/10' },
                    { label: 'Machine Loads', val: '1,240h', icon: FiCpu, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                    { label: 'Energy Projection', val: '32,100u', icon: FiZap, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
                    { label: 'Raw Material Arrangements', val: '12 Items', icon: FiArchive, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                ].map((stat, i) => (
                    <div key={i} className={`p-8 rounded-[32px] ${theme.cardBg} border ${theme.borderColor} shadow-xl relative overflow-hidden group hover:scale-[1.05] transition-all duration-500`}>
                        <div className={`absolute -right-4 -top-4 opacity-5 ${stat.color} group-hover:scale-150 transition-transform duration-700`}>
                            <stat.icon size={120} />
                        </div>
                        <div className="relative z-10">
                            <div className={`${stat.bg} ${stat.color} p-3 rounded-2xl w-fit mb-6 shadow-sm`}>
                                <stat.icon size={28} />
                            </div>
                            <p className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>{stat.label}</p>
                            <h3 className={`text-4xl font-black mt-1 tracking-tighter ${theme.textPrimary}`}>{stat.val}</h3>
                        </div>
                    </div>
                ))}
            </div>

            {/* Resource Intensity Dashboards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className={`lg:col-span-2 p-10 rounded-[40px] ${theme.cardBg} border ${theme.borderColor} shadow-2xl`}>
                    <div className="flex items-center justify-between mb-10">
                        <div>
                            <h3 className={`text-2xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Resource Planning Arrangements</h3>
                            <p className={`text-xs ${theme.textSecondary} font-bold opacity-50`}>Weekly operational load for Man, Machine, and Energy</p>
                        </div>
                    </div>
                    <div className="h-96">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={(Array.isArray(data) ? data : []).slice(0, 10)}>
                                <XAxis dataKey="item_code" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.3)', fontWeight: 'bold' }} cursor={{ fill: isDark ? '#1e293b' : '#f8fafc' }} />
                                <Bar dataKey="man_hours_required" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Man Hours" />
                                <Bar dataKey="machine_hours_required" fill="#a855f7" radius={[6, 6, 0, 0]} name="Machine Loads" />
                                <Bar dataKey="energy_units_required" fill="#eab308" radius={[6, 6, 0, 0]} name="Energy Projection" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className={`p-10 rounded-[40px] ${theme.cardBg} border ${theme.borderColor} shadow-2xl flex flex-col justify-center`}>
                    <h3 className={`text-2xl font-black tracking-tighter uppercase mb-2 ${theme.textPrimary}`}>Stock Mix</h3>
                    <p className={`text-xs ${theme.textSecondary} font-bold opacity-50 mb-10`}>FG vs Raw Material Arrangement Ratio</p>
                    <div className="h-64">
                         <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <PieChart>
                                <Pie 
                                    data={[
                                        { name: 'Finished Goods', value: 65 },
                                        { name: 'Raw Materials', value: 35 }
                                    ]} 
                                    innerRadius={60} outerRadius={100} paddingAngle={8} dataKey="value"
                                >
                                    <Cell fill="#3b82f6" />
                                    <Cell fill="#10b981" />
                                </Pie>
                                <Tooltip />
                            </PieChart>
                         </ResponsiveContainer>
                    </div>
                    <div className="space-y-4 mt-6">
                        <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest">
                            <span className="text-blue-500">Finished Goods</span>
                            <span className={theme.textPrimary}>65%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-500/10 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 w-[65%]" />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest pt-2">
                            <span className="text-emerald-500">Raw Materials</span>
                            <span className={theme.textPrimary}>35%</span>
                        </div>
                        <div className="w-full h-2 bg-slate-500/10 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 w-[35%]" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Table */}
            <div className="pb-10">
                {renderDynamicTable()}
            </div>
        </div>
    );
};

export default DemandDistributionReports;



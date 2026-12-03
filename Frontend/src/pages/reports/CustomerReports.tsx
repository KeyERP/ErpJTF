import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { FiDownload, FiCalendar, FiUser, FiRefreshCw, FiPrinter, FiMail } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { authenticatedFetch } from '../../utils/api';
import EmailReportModal from '../../components/EmailReportModal';

const TABS = [
    { id: 'activity', label: 'Activity Report' },
    { id: 'credit_limit', label: 'Credit Limit' },
    { id: 'cash_credit_process', label: 'Cash/Credit Process' },
    { id: 'payment_information', label: 'Payment Information' },
    { id: 'outstanding_details', label: 'Outstanding Details' },
    { id: 'outstanding_invoice_breakdown', label: 'Invoice Breakdown' },
    { id: 'outstanding_aging', label: 'Aging Report' },
    { id: 'successful_payment_customers', label: 'Successful Payments' },
    { id: 'pending_delivery', label: 'Pending Delivery' },
];

const CustomerReports: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';

    const [activeTab, setActiveTab] = useState<string>('activity');
    const [data, setData] = useState<any[]>([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [emailModalOpen, setEmailModalOpen] = useState(false);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const query = new URLSearchParams();
            if (startDate) query.append('startDate', startDate);
            if (endDate) query.append('endDate', endDate);
            
            const res = await authenticatedFetch(`/api/reports/customer/${activeTab}?${query.toString()}`);
            if (res.ok) {
                const json = await res.json();
                setData(json.success && Array.isArray(json.data) ? json.data : []);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [activeTab, startDate, endDate]);

    const handleExport = (format: 'excel' | 'pdf') => {
        let url = `http://localhost:8000/api/reports/customer/${activeTab}?format=${format}`;
        if (startDate) url += `&startDate=${startDate}`;
        if (endDate) url += `&endDate=${endDate}`;
        window.open(url, '_blank');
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

        return (
            <div className={`rounded-3xl border ${theme.borderColor} overflow-hidden shadow-xl shadow-black/5 ${theme.cardBg}`}>
                <div className="p-6 border-b border-inherit bg-slate-500/5 flex items-center justify-between">
                    <h3 className={`text-lg font-bold tracking-tight ${theme.textPrimary}`}>Dataset: {TABS.find(t => t.id === activeTab)?.label}</h3>
                    <span className={`text-[10px] font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 uppercase tracking-widest`}>
                        {data.length} Results
                    </span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className={`${isDark ? 'bg-slate-800/30' : 'bg-gray-50/50'} ${theme.textSecondary} font-bold text-[11px] uppercase tracking-wider`}>
                            <tr>
                                {keys.map(k => (
                                    <th key={k} className="px-8 py-5 whitespace-nowrap">
                                        {(k === 'total_revenue' ? 'Total Purchase' : k.replace(/_/g, ' '))}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {data.map((row, i) => (
                                <tr key={i} className={`group hover:bg-blue-500/5 transition-colors cursor-default`}>
                                    {keys.map(k => {
                                        const value = row[k];
                                        const isCurrency = (k.toLowerCase().includes('amount') || 
                                            k.toLowerCase().includes('revenue') || 
                                            k.toLowerCase().includes('spent') || 
                                            k.toLowerCase().includes('bal') ||
                                            k.toLowerCase().includes('total') ||
                                            k.toLowerCase().includes('paid') ||
                                            (k.toLowerCase().includes('days') && !k.toLowerCase().includes('overdue'))) &&
                                            !k.toLowerCase().includes('invoice');
                                        const displayValue = value === null ? '-' : 
                                            (typeof value === 'number' && isCurrency) 
                                            ? formatMoney(value) : value;
                                        
                                        return (
                                            <td key={k} className={`px-8 py-4 whitespace-nowrap ${theme.textPrimary} ${typeof value === 'number' ? 'font-mono text-right' : 'font-medium'}`}>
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
                <div className="flex flex-wrap gap-3 w-full lg:w-auto no-print">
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

            {/* Premium Navigation Tabs */}
            <div className={`flex flex-nowrap gap-1 p-1 rounded-2xl border ${theme.borderColor} ${theme.cardBg} shadow-sm overflow-x-auto no-scrollbar`}>
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all duration-300 flex-shrink-0 ${activeTab === tab.id ? (isDark ? 'bg-blue-600 text-white shadow-lg' : 'bg-blue-500 text-white shadow-md') : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-gray-500 hover:bg-gray-50')}`}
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
            {activeTab === 'activity' && Array.isArray(data) && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>High-Value Customers</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Top clientele ranked by total purchase</p>
                        </div>
                    </div>
                    <div className="h-[450px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={Array.isArray(data) ? data : []} margin={{ top: 10, right: 30, left: 20, bottom: 20 }} layout="vertical">
                                <XAxis type="number" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => formatMoney(val)} />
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
                                <Bar dataKey="total_revenue" radius={[0, 8, 8, 0]} barSize={24} animationDuration={1500} name="Total Purchase">
                                    {(Array.isArray(data) ? data : []).map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#10b981' : '#34d399'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Credit Limit Visualization */}
            {activeTab === 'credit_limit' && Array.isArray(data) && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Credit Limits by Customer</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Configured customer credit limitations</p>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={(Array.isArray(data) ? data : []).slice(0, 15)} margin={{ top: 10, right: 30, left: 20, bottom: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis dataKey="customer_name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                                <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => formatMoney(val)} />
                                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '16px' }} />
                                <Bar dataKey="customer_credit_limit" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Credit Limit" barSize={30} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Cash Credit Process Visualization */}
            {activeTab === 'cash_credit_process' && Array.isArray(data) && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Payment Terms Breakdown</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Invoiced amounts categorized by credit terms</p>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={(Array.isArray(data) ? data : []).slice(0, 15)} margin={{ top: 10, right: 30, left: 20, bottom: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis dataKey="customer_name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                                <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => formatMoney(val)} />
                                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '16px' }} />
                                <Bar dataKey="total_amount" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="Total Invoiced" barSize={30} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Payment Information Visualization */}
            {activeTab === 'payment_information' && Array.isArray(data) && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Payments Received</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Recent transaction payments by customer</p>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={(Array.isArray(data) ? data : []).slice(0, 15)} margin={{ top: 10, right: 30, left: 20, bottom: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis dataKey="customer_name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                                <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => formatMoney(val)} />
                                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '16px' }} />
                                <Bar dataKey="received_amount" fill="#10b981" radius={[6, 6, 0, 0]} name="Received Amount" barSize={30} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Outstanding Details Visualization */}
            {activeTab === 'outstanding_details' && Array.isArray(data) && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Outstanding Accounts Analysis</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Comparison between Invoiced, Paid, and Outstanding balances</p>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={(Array.isArray(data) ? data : []).slice(0, 15)} margin={{ top: 10, right: 30, left: 20, bottom: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis dataKey="customer_name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                                <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => formatMoney(val)} />
                                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '16px' }} />
                                <Bar dataKey="total_invoiced" fill="#3b82f6" name="Total Invoiced" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="total_paid" fill="#10b981" name="Total Paid" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="outstanding_amount" fill="#ef4444" name="Outstanding Balance" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Pending Delivery Visualization */}
            {activeTab === 'pending_delivery' && Array.isArray(data) && data.length > 0 && (
                <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className={`text-xl font-extrabold tracking-tight ${theme.textPrimary}`}>Pending Order Deliveries</h3>
                            <p className={`text-sm ${theme.textSecondary} opacity-60`}>Quantities ordered vs pending delivery</p>
                        </div>
                    </div>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                            <BarChart data={(Array.isArray(data) ? data : []).slice(0, 15)} margin={{ top: 10, right: 30, left: 20, bottom: 10 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={isDark ? 0.05 : 0.1} />
                                <XAxis dataKey="customer_name" stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                                <YAxis stroke={isDark ? '#475569' : '#94a3b8'} fontSize={10} tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '16px' }} />
                                <Bar dataKey="order_quantity" fill="#6366f1" name="Ordered Qty" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="delivered_quantity" fill="#10b981" name="Delivered Qty" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="pending_quantity" fill="#f59e0b" name="Pending Qty" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {/* Dynamic Table Render */}
            <div className="animate-in slide-in-from-bottom-5 duration-700">
                {renderDynamicTable()}
            </div>

            <EmailReportModal
                isOpen={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                domain="customer"
                reportType={activeTab}
                filters={{
                    startDate,
                    endDate
                }}
            />

            {/* Custom Styles */}
            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};

export default CustomerReports;



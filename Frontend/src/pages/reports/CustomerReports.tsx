
import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload } from 'react-icons/fi';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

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

    const fetchData = () => {
        let url = `http://localhost:8000/api/reports/customer/${activeTab}?`;
        if (startDate) url += `startDate=${startDate}&`;
        if (endDate) url += `endDate=${endDate}`;

        fetch(url)
            .then(res => res.json())
            .then(result => setData(result.data || []))
            .catch(err => console.error(err));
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
                                        (typeof value === 'number' && (k.includes('amount') || k.includes('revenue') || k.includes('spent'))) 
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
        <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
            {/* Header & Export Controls */}
            <div className={`p-4 rounded-2xl border ${theme.cardBg} ${theme.borderColor} flex flex-wrap gap-4 items-center justify-between shadow-sm`}>
                <div className="flex items-center gap-4">
                    <h2 className={`text-xl font-bold ${theme.textPrimary}`}>Customer Reports</h2>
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

            {/* Reports Navigation Tabs */}
            <div className={`flex overflow-x-auto gap-2 p-1 rounded-xl border ${theme.borderColor} ${theme.cardBg} shadow-sm`}>
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${activeTab === tab.id ? (isDark ? 'bg-indigo-500 text-white' : 'bg-indigo-600 text-white shadow-md') : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-gray-600 hover:bg-gray-100')}`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Filters Section */}
            <div className={`p-4 rounded-xl border ${theme.cardBg} ${theme.borderColor} shadow-sm flex flex-wrap items-center gap-4`}>
                <div className="flex items-center gap-2">
                    <label className={`text-sm font-medium ${theme.textSecondary}`}>Start Date:</label>
                    <input 
                        type="date" 
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className={`px-3 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <label className={`text-sm font-medium ${theme.textSecondary}`}>End Date:</label>
                    <input 
                        type="date" 
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={`px-3 py-1.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-gray-300 text-gray-800'}`}
                    />
                </div>
                <div className="w-px h-6 bg-gray-300 dark:bg-slate-700 mx-2 hidden sm:block"></div>
                <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium mr-1 ${theme.textSecondary}`}>Presets:</span>
                    {['daily', 'weekly', 'monthly', 'annually'].map(type => (
                        <button
                            key={type}
                            onClick={() => applyDateFilter(type as any)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-200 hover:bg-gray-100 text-gray-700'}`}
                        >
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </button>
                    ))}
                    <button
                        onClick={() => { setStartDate(''); setEndDate(''); }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border border-transparent text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20`}
                    >
                        Clear
                    </button>
                </div>
            </div>

            {/* Conditional Activity Dashboard Chart */}
            {activeTab === 'activity' && data.length > 0 && (
                <div className={`p-6 rounded-2xl ${theme.cardBg} border ${theme.borderColor} shadow-sm`}>
                    <h3 className={`text-lg font-bold mb-6 ${theme.textPrimary}`}>Top Customers by Revenue</h3>
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }} layout="vertical">
                                <XAxis type="number" stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                                <YAxis dataKey="customer_name" type="category" width={120} stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={true} strokeOpacity={0.1} />
                                <Tooltip
                                    cursor={{ fill: isDark ? '#334155' : '#f1f5f9', opacity: 0.4 }}
                                    contentStyle={{ backgroundColor: isDark ? '#1e293b' : '#fff', borderColor: isDark ? '#334155' : '#e2e8f0', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Bar dataKey="total_revenue" radius={[0, 4, 4, 0]} barSize={20}>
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
            {renderDynamicTable()}

        </div>
    );
};

export default CustomerReports;

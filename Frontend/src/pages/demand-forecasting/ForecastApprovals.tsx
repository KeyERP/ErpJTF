import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { FiCheckCircle, FiXCircle, FiAlertCircle, FiCalendar, FiHome } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

interface ForecastData {
    id: number;
    item_name: string;
    warehouse_name: string;
    forecast_period: string;
    final_adjusted_qty: number;
    status: string;
    remarks: string;
}

const ForecastApprovals: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [forecastType, setForecastType] = useState<'monthly' | 'yearly'>('monthly');
    const [period, setPeriod] = useState<string>(new Date().toISOString().slice(0, 7));
    const [forecasts, setForecasts] = useState<ForecastData[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [isLoading, setIsLoading] = useState(false);
    const [approvalRemarks, setApprovalRemarks] = useState('');

    // Initial period update when type switches
    useEffect(() => {
        if (forecastType === 'yearly') {
            setPeriod(new Date().getFullYear().toString());
        } else {
            setPeriod(new Date().toISOString().slice(0, 7));
        }
    }, [forecastType]);

    const fetchForecasts = async () => {
        setIsLoading(true);
        try {
            const res = await authenticatedFetch(`/api/demand-forecasts?period=${period}&status=Pending Approval`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to fetch forecasts");
            
            setForecasts(data);
            setSelectedIds(new Set()); // Reset selections
            if (data.length === 0) {
                toast("No forecasts pending approval.", { icon: 'ℹ️' });
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to fetch forecasts");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchForecasts();
    }, [period]);

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedIds(new Set(forecasts.map(f => f.id)));
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleSelect = (id: number) => {
        const newSet = new Set(selectedIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedIds(newSet);
    };

    const handleAction = async (action: 'Approved' | 'Rejected') => {
        if (selectedIds.size === 0) {
            toast.error("Please select at least one forecast.");
            return;
        }

        setIsLoading(true);
        try {
            const res = await authenticatedFetch('/api/demand-forecasts/approve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    forecastIds: Array.from(selectedIds),
                    action,
                    remarks: approvalRemarks
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `Failed to process ${action.toLowerCase()} action`);
            
            toast.success(`Forecasts ${action.toLowerCase()} successfully!`);
            setApprovalRemarks('');
            fetchForecasts();
        } catch (error: any) {
            toast.error(error.message || `Failed to process ${action.toLowerCase()} action`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={`p-6 min-h-screen ${theme.mainBg} ${theme.textPrimary}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Forecast Approvals</h1>
                    <p className="text-sm opacity-70">Approve or reject forecasts to be converted into procurement/production plans.</p>
                </div>
                <div className="flex items-center gap-4">
                    {/* Toggle Switch */}
                    <div className={`flex p-1 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                        <button
                            onClick={() => setForecastType('monthly')}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                forecastType === 'monthly'
                                    ? (isDark ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-blue-600 shadow-sm')
                                    : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                            }`}
                        >
                            Monthly
                        </button>
                        <button
                            onClick={() => setForecastType('yearly')}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                forecastType === 'yearly'
                                    ? (isDark ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-blue-600 shadow-sm')
                                    : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                            }`}
                        >
                            Yearly
                        </button>
                    </div>

                    <div className="relative group">
                        <FiCalendar className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                            isDark ? 'text-gray-400 group-hover:text-blue-400' : 'text-gray-500 group-hover:text-blue-500'
                        }`} />
                        {forecastType === 'monthly' ? (
                            <input 
                                type="month"
                                value={period}
                                onChange={(e) => setPeriod(e.target.value)}
                                style={{ colorScheme: isDark ? 'dark' : 'light' }}
                                className={`pl-10 pr-4 py-2 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-shadow ${
                                    isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900 shadow-sm border border-gray-200'
                                }`}
                            />
                        ) : (
                            <input 
                                type="number"
                                min="2020"
                                max="2100"
                                value={period}
                                onChange={(e) => setPeriod(e.target.value)}
                                className={`pl-10 pr-4 py-2 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-shadow w-32 ${
                                    isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900 shadow-sm border border-gray-200'
                                }`}
                            />
                        )}
                    </div>
                    <Link to="/dashboard" className="ml-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 hover:text-blue-500" title="Back to Dashboard">
                        <FiHome className="w-6 h-6" />
                    </Link>
                </div>
            </div>

            {forecasts.length > 0 && (
                <div className={`mb-6 p-4 rounded-xl border shadow-sm flex items-center gap-4 ${
                    isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}>
                    <input 
                        type="text" 
                        placeholder="Remarks for approval/rejection (Optional)"
                        value={approvalRemarks}
                        onChange={(e) => setApprovalRemarks(e.target.value)}
                        className={`flex-1 px-4 py-2 rounded-lg outline-none border transition-colors
                            ${isDark 
                                ? 'bg-gray-900 border-gray-700 focus:border-blue-500 text-white' 
                                : 'bg-gray-50 border-gray-300 focus:border-blue-500 text-gray-900'
                            }`}
                    />
                    <button
                        onClick={() => handleAction('Rejected')}
                        disabled={isLoading || selectedIds.size === 0}
                        className="px-6 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-lg shadow flex items-center gap-2 transition-colors"
                    >
                        <FiXCircle />
                        Reject Selected
                    </button>
                    <button
                        onClick={() => handleAction('Approved')}
                        disabled={isLoading || selectedIds.size === 0}
                        className="px-6 py-2 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg shadow flex items-center gap-2 transition-colors"
                    >
                        <FiCheckCircle />
                        Approve Selected
                    </button>
                </div>
            )}

            <div className={`rounded-xl shadow-lg border overflow-hidden ${
                 isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
            }`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className={`text-xs uppercase ${
                            isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-50 text-gray-600 border-b border-gray-200'
                        }`}>
                            <tr>
                                <th className="px-6 py-4 font-semibold w-12 text-center">
                                    <input 
                                        type="checkbox" 
                                        onChange={handleSelectAll}
                                        checked={forecasts.length > 0 && selectedIds.size === forecasts.length}
                                        className="w-4 h-4 rounded cursor-pointer"
                                    />
                                </th>
                                <th className="px-6 py-4 font-semibold">Item & Warehouse</th>
                                <th className="px-6 py-4 font-semibold text-right">Final Adjusted Qty</th>
                                <th className="px-6 py-4 font-semibold">Planner Remarks</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                            {forecasts.map((forecast) => (
                                <tr key={forecast.id} className={`hover:${isDark ? 'bg-gray-700/50' : 'bg-gray-50'} transition-colors`}>
                                    <td className="px-6 py-4 text-center">
                                        <input 
                                            type="checkbox" 
                                            checked={selectedIds.has(forecast.id)}
                                            onChange={() => handleSelect(forecast.id)}
                                            className="w-4 h-4 rounded cursor-pointer"
                                        />
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="font-bold">{forecast.item_name}</div>
                                        <div className="text-xs opacity-70">Warehouse: {forecast.warehouse_name}</div>
                                    </td>
                                    <td className="px-6 py-4 text-right font-bold text-lg text-indigo-500">{forecast.final_adjusted_qty}</td>
                                    <td className="px-6 py-4">
                                        {forecast.remarks ? (
                                             <div className="max-w-xs truncate text-gray-500 italic">
                                                 "{forecast.remarks}"
                                             </div>
                                        ) : (
                                            <span className="text-gray-400 text-xs italic">No remarks</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {forecasts.length === 0 && !isLoading && (
                                <tr>
                                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center gap-2">
                                            <FiAlertCircle className="text-3xl opacity-50" />
                                            <p>No forecasts pending approval.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ForecastApprovals;

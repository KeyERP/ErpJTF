import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { FiSave, FiRefreshCw, FiAlertCircle, FiCalendar, FiHome } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

interface ForecastData {
    item_id: number;
    warehouse_id: number;
    item_name: string;
    warehouse_name: string;
    forecast_period: string;
    past_consumption_qty: number;
    reorder_level_qty: number;
    customer_demand_qty: number;
    planner_manual_qty: number;
    system_suggested_qty: number;
    final_adjusted_qty?: number;
    current_stock: number;
    status: string;
    remarks: string;
}

const ForecastEntry: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [forecastType, setForecastType] = useState<'monthly' | 'yearly'>('monthly');
    const [period, setPeriod] = useState<string>(
        new Date().toISOString().slice(0, 7) // e.g. "2026-04"
    );
    const [forecasts, setForecasts] = useState<ForecastData[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Initial period update when type switches
    useEffect(() => {
        if (forecastType === 'yearly') {
            setPeriod(new Date().getFullYear().toString());
        } else {
            setPeriod(new Date().toISOString().slice(0, 7));
        }
    }, [forecastType]);

    const fetchSuggestions = async () => {
        setIsLoading(true);
        try {
            const res = await authenticatedFetch(`/api/demand-forecasts/suggestions?period=${period}`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to fetch suggestions");
            
            setForecasts(data);
            if (data.length === 0) {
                toast("No items found to forecast.", { icon: 'ℹ️' });
            }
        } catch (error: any) {
            toast.error(error.message || "Failed to fetch suggestions");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchSuggestions();
    }, [period]);

    const handleManualQtyChange = (index: number, val: number) => {
        const updated = [...forecasts];
        updated[index].planner_manual_qty = val;
        setForecasts(updated);
    };

    const handleRemarksChange = (index: number, val: string) => {
         const updated = [...forecasts];
         updated[index].remarks = val;
         setForecasts(updated);
    }

    const handleSave = async () => {
        setIsLoading(true);
        try {
            const res = await authenticatedFetch('/api/demand-forecasts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ period, forecasts })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save drafts");
            
            toast.success("Draft saved successfully!");
            fetchSuggestions();
        } catch (error: any) {
             toast.error(error.message || "Failed to save drafts");
        } finally {
             setIsLoading(false);
        }
    };

    return (
        <div className={`p-6 min-h-screen ${theme.mainBg} ${theme.textPrimary}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Forecast Entry</h1>
                    <p className="text-sm opacity-70">Review system suggestions and enter manual offsets required.</p>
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
                    <button
                        onClick={fetchSuggestions}
                        disabled={isLoading}
                        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl shadow transition-colors flex items-center gap-2"
                    >
                        <FiRefreshCw className={isLoading ? 'animate-spin' : ''} />
                        Reload
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={isLoading || forecasts.length === 0}
                        className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-xl shadow transition-colors flex items-center gap-2"
                    >
                        <FiSave />
                        Save Draft
                    </button>

                    <Link to="/dashboard" className="ml-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-500 hover:text-blue-500" title="Back to Dashboard">
                        <FiHome className="w-6 h-6" />
                    </Link>
                </div>
            </div>

            <div className={`rounded-xl shadow-lg border overflow-hidden ${
                 isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
            }`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className={`text-xs uppercase ${
                            isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-50 text-gray-600 border-b border-gray-200'
                        }`}>
                            <tr>
                                <th className="px-6 py-4 font-semibold">Item Details</th>
                                <th className="px-6 py-4 font-semibold text-right">Current Stock</th>
                                <th className="px-6 py-4 font-semibold text-right">Reorder Level</th>
                                <th className="px-6 py-4 font-semibold text-right">Past Consump.</th>
                                <th className="px-6 py-4 font-semibold text-right">Sys Suggested</th>
                                <th className="px-6 py-4 font-semibold bg-blue-500/10 text-blue-500 text-center w-32 border-l border-r border-blue-500/20">Manual Qty</th>
                                <th className="px-6 py-4 font-semibold w-48 text-center">Remarks</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                            {forecasts.map((forecast, i) => (
                                <tr key={`${forecast.item_id}-${forecast.warehouse_id}`} className={`hover:${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-blue-500">{forecast.item_name}</div>
                                        <div className="text-xs opacity-70">Warehouse: {forecast.warehouse_name}</div>
                                    </td>
                                    <td className="px-6 py-4 text-right">{forecast.current_stock || 0}</td>
                                    <td className="px-6 py-4 text-right text-orange-500">{forecast.reorder_level_qty || 0}</td>
                                    <td className="px-6 py-4 text-right">{forecast.past_consumption_qty}</td>
                                    <td className="px-6 py-4 text-right font-bold text-lg">{forecast.system_suggested_qty}</td>
                                    
                                    <td className="px-6 py-4 bg-blue-500/5 border-l border-r border-blue-500/10">
                                        <input 
                                            type="number" 
                                            min="-99999" max="99999"
                                            value={forecast.planner_manual_qty}
                                            onChange={(e) => handleManualQtyChange(i, Number(e.target.value))}
                                            className={`w-full px-2 py-1 text-right rounded outline-none border transition-colors
                                                ${isDark 
                                                    ? 'bg-gray-900 border-gray-600 focus:border-blue-500 text-white' 
                                                    : 'bg-white border-gray-300 focus:border-blue-500 text-gray-900'
                                                }`} 
                                        />
                                    </td>
                                    <td className="px-6 py-4">
                                        <input 
                                            type="text" 
                                            placeholder="Notes..."
                                            value={forecast.remarks || ''}
                                            onChange={(e) => handleRemarksChange(i, e.target.value)}
                                            className={`w-full px-2 py-1 rounded outline-none border transition-colors
                                                ${isDark 
                                                    ? 'bg-gray-900 border-gray-600 focus:border-blue-500 text-white' 
                                                    : 'bg-white border-gray-300 focus:border-blue-500 text-gray-900'
                                                }`} 
                                        />
                                    </td>
                                </tr>
                            ))}
                            {forecasts.length === 0 && !isLoading && (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center gap-2">
                                            <FiAlertCircle className="text-3xl" />
                                            <p>No item records found to generate suggestions.</p>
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

export default ForecastEntry;

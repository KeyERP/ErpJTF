import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { FiCheckSquare, FiAlertCircle, FiCalendar, FiHome } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

interface ForecastData {
    id: number;
    item_name: string;
    uom: string;
    warehouse_name: string;
    forecast_period: string;
    system_suggested_qty: number;
    planner_manual_qty: number;
    final_adjusted_qty: number;
    status: string;
}

const ForecastReview: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [forecastType, setForecastType] = useState<'monthly' | 'yearly'>('monthly');
    const [period, setPeriod] = useState<string>(new Date().toISOString().slice(0, 7));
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

    const fetchForecasts = async () => {
        setIsLoading(true);
        try {
            const res = await authenticatedFetch(`/api/demand-forecasts?period=${period}&status=Draft`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to fetch forecasts");
            
            setForecasts(data);
            if (data.length === 0) {
                toast("No draft forecasts available for review in this period.", { icon: 'ℹ️' });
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

    const handleFinalQtyChange = (index: number, val: number) => {
        const updated = [...forecasts];
        updated[index].final_adjusted_qty = val;
        setForecasts(updated);
    };

    const handleSubmitReview = async () => {
        setIsLoading(true);
        try {
            const updates = forecasts.map(f => ({ id: f.id, final_adjusted_qty: f.final_adjusted_qty }));
            const res = await authenticatedFetch('/api/demand-forecasts/review', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ period, updates })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to submit review");
            
            toast.success("Forecasts submitted for approval!");
            fetchForecasts();
        } catch (error: any) {
            toast.error(error.message || "Failed to submit review");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={`p-6 min-h-screen ${theme.mainBg} ${theme.textPrimary}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold">Review & Adjust Forecasts</h1>
                    <p className="text-sm opacity-70">Verify and adjust the final quantities before sending for approval.</p>
                </div>
                <div className="flex items-center gap-4">
                    {/* Toggle Switch */}
                    <div className={`flex p-1 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}>
                        <button
                            onClick={() => setForecastType('monthly')}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                forecastType === 'monthly'
                                    ? (isDark ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-indigo-600 shadow-sm')
                                    : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                            }`}
                        >
                            Monthly
                        </button>
                        <button
                            onClick={() => setForecastType('yearly')}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                                forecastType === 'yearly'
                                    ? (isDark ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-indigo-600 shadow-sm')
                                    : (isDark ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700')
                            }`}
                        >
                            Yearly
                        </button>
                    </div>

                    <div className="relative group">
                        <FiCalendar className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                            isDark ? 'text-gray-400 group-hover:text-indigo-400' : 'text-gray-500 group-hover:text-indigo-500'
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
                        onClick={handleSubmitReview}
                        disabled={isLoading || forecasts.length === 0}
                        className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl shadow transition-colors flex items-center gap-2"
                    >
                        <FiCheckSquare />
                        Submit for Approval
                    </button>

                    <Link to="/dashboard" className="ml-2 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-gray-400 hover:text-indigo-500" title="Back to Dashboard">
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
                                <th className="px-6 py-4 font-semibold">Item & Warehouse</th>
                                <th className="px-6 py-4 font-semibold">UOM</th>
                                <th className="px-6 py-4 font-semibold text-right text-blue-500">Sys Suggested Qty</th>
                                <th className="px-6 py-4 font-semibold text-right text-orange-500">Planner Manual Qty</th>
                                <th className="px-6 py-4 font-semibold text-right">Sum Total</th>
                                <th className="px-6 py-4 font-semibold bg-indigo-500/10 text-indigo-500 text-center w-32 border-l border-indigo-500/20">Final Adjusted Qty</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-gray-100'}`}>
                            {forecasts.map((forecast, i) => (
                                <tr key={forecast.id} className={`hover:${isDark ? 'bg-gray-700/50' : 'bg-gray-50'}`}>
                                    <td className="px-6 py-4">
                                        <div className="font-bold">{forecast.item_name}</div>
                                        <div className="text-xs opacity-70">Warehouse: {forecast.warehouse_name}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-1 rounded text-xs font-medium ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
                                            {forecast.uom || 'N/A'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right font-medium text-blue-500/80">{forecast.system_suggested_qty}</td>
                                    <td className="px-6 py-4 text-right font-medium text-orange-500/80">{forecast.planner_manual_qty}</td>
                                    <td className="px-6 py-4 text-right font-bold text-lg opacity-90">{Number(forecast.system_suggested_qty) + Number(forecast.planner_manual_qty)}</td>
                                    
                                    <td className="px-6 py-4 bg-indigo-500/5 border-l border-indigo-500/10">
                                        <input 
                                            type="number" 
                                            min="0" max="999999"
                                            value={forecast.final_adjusted_qty}
                                            onChange={(e) => handleFinalQtyChange(i, Number(e.target.value))}
                                            className={`w-full px-2 py-1 text-right rounded outline-none border transition-colors font-bold
                                                ${isDark 
                                                    ? 'bg-gray-900 border-gray-600 focus:border-indigo-500 text-indigo-400' 
                                                    : 'bg-white border-gray-300 focus:border-indigo-500 text-indigo-600'
                                                }`} 
                                        />
                                    </td>
                                </tr>
                            ))}
                            {forecasts.length === 0 && !isLoading && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                        <div className="flex flex-col items-center gap-2">
                                            <FiAlertCircle className="text-3xl" />
                                            <p>No draft forecasts available. Please save some drafts in Forecast Entry first.</p>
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

export default ForecastReview;


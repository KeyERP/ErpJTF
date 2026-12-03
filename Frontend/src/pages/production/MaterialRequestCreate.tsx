import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiPlus, FiTrash2, FiCheck } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapStockItemsToOptions } from '../../utils/selectHelpers';

interface MRItem {
    stock_item_id: number | '';
    description: string;
    uom: string;
    quantity: number;
    weight: number | '';
}

const MaterialRequestCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const preselectedForecastId = searchParams.get('forecast_id') || searchParams.get('forecast_request_id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [forecastList, setForecastList] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [forecastRequest, setForecastRequest] = useState<any>(null);

    const [formData, setFormData] = useState({
        forecast_request_id: (preselectedForecastId || '') as string | number,
        remarks: ''
    });

    const [items, setItems] = useState<MRItem[]>([
        { stock_item_id: '', description: '', uom: '', quantity: 1, weight: '' }
    ]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [fcListRes, stockRes] = await Promise.all([
                    authenticatedFetch('/api/demand-forecasts/requests'),
                    authenticatedFetch('/api/master/stock-items')
                ]);
                if (fcListRes.ok) {
                    const fcListData = await fcListRes.json();
                    if (fcListData.success && Array.isArray(fcListData.data)) {
                        setForecastList(fcListData.data);
                    }
                }
                if (stockRes.ok) {
                    const data = await stockRes.json();
                    setStockItems(Array.isArray(data) ? data : data.data || []);
                }

                if (preselectedForecastId) {
                    handleForecastChange(preselectedForecastId);
                }
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedForecastId]);

    const handleForecastChange = async (forecastId: string | number) => {
        setFormData(prev => ({ ...prev, forecast_request_id: forecastId }));
        if (!forecastId) {
            setForecastRequest(null);
            return;
        }
        try {
            const fcRes = await authenticatedFetch(`/api/demand-forecasts/requests/${forecastId}`);
            if (fcRes.ok) {
                const fcData = await fcRes.json();
                if (fcData.success && fcData.data) {
                    setForecastRequest(fcData.data);
                    setFormData(prev => ({
                        ...prev,
                        forecast_request_id: forecastId,
                        remarks: `Material Request for Demand Forecast: ${fcData.data.request_number || ''}`
                    }));
                }
            }
        } catch (err) {
            toast.error("Failed to load forecast request details");
        }
    };

    const handleItemChange = (index: number, field: keyof MRItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'stock_item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.stock_item_id = stockItem.id;
                item.description = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { stock_item_id: '', description: '', uom: '', quantity: 1, weight: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async () => {
        if (items.some(i => !i.stock_item_id)) {
            toast.error("Please select all raw material items");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: items.filter(i => i.stock_item_id)
            };

            const res = await authenticatedFetch('/api/production/material-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to create Material Request");

            toast.success("Material Request Created Successfully!");
            navigate('/production/material-requests');
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const mapForecastsToOptions = (list: any[]) => {
        return list.map(f => ({
            value: f.id,
            label: `${f.request_number} - ${f.user_name || 'User'} (${f.status || 'Pending'})`
        }));
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/production/material-requests')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Material Request</h1>
                        {forecastRequest && (
                            <p className="text-xs text-indigo-500 font-semibold mt-0.5">
                                Select raw materials required to produce demanded finished goods for Request #{forecastRequest.request_number}
                            </p>
                        )}
                    </div>
                </div>
                <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 bg-orange-600 text-white px-6 py-2 rounded-xl hover:bg-orange-700 disabled:opacity-50 shadow-lg shadow-orange-500/20 font-semibold transition-all"
                >
                    <FiCheck /> CREATE MR
                </button>
            </div>

            {/* Reference Document Header Section */}
            <div className={`p-8 rounded-2xl shadow-xl flex flex-col gap-6 border mb-6 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1">
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            Reference Demand Forecast Document
                        </label>
                        <SearchableSelect
                            options={mapForecastsToOptions(forecastList)}
                            value={formData.forecast_request_id}
                            onChange={(val) => handleForecastChange(val)}
                            isDark={isDark}
                            placeholder="Select Demand Forecast Document..."
                        />
                    </div>
                    <div className="md:col-span-2">
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Remarks</label>
                        <input
                            type="text"
                            value={formData.remarks}
                            onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            placeholder="Add remarks or internal notes..."
                        />
                    </div>
                </div>
            </div>

            {/* Target Demand Finished Goods Callout */}
            {forecastRequest && (
                <div className={`p-6 rounded-2xl shadow-lg border mb-6 transition-all ${
                    isDark ? 'bg-indigo-950/40 border-indigo-900/60 text-white' : 'bg-indigo-50/80 border-indigo-150 text-slate-900'
                }`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-indigo-500/20">
                        <div>
                            <div className="text-[10px] font-black uppercase tracking-widest text-indigo-500">Demanded Finished Good Target</div>
                            <h3 className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                                Forecast Request: {forecastRequest.request_number}
                            </h3>
                            <p className="text-xs opacity-70 mt-1">
                                Requested by <span className="font-semibold">{forecastRequest.user_name || 'N/A'}</span> on {new Date(forecastRequest.created_at).toLocaleDateString()}
                            </p>
                        </div>
                        <span className="self-start sm:self-auto px-3.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 uppercase tracking-wider">
                            Demand Forecast Document
                        </span>
                    </div>

                    {forecastRequest.justification && (
                        <div className="text-xs mb-4 p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-indigo-500/10">
                            <span className="font-bold uppercase text-[10px] text-indigo-400 block mb-0.5">Justification:</span>
                            {forecastRequest.justification}
                        </div>
                    )}

                    <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Demanded Finished Goods To Produce:
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {(forecastRequest.items || []).map((item: any, idx: number) => (
                                <div key={idx} className={`p-3.5 rounded-xl border flex items-center justify-between text-xs ${
                                    isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                                }`}>
                                    <div>
                                        <div className="font-mono font-bold text-indigo-500">{item.stock_number}</div>
                                        <div className="font-semibold text-sm mt-0.5">{item.description || item.item_name}</div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-xs text-slate-400 block uppercase font-bold">Qty Demanded</span>
                                        <span className="font-black text-base text-indigo-600 dark:text-indigo-400">
                                            {item.quantity} {item.unit || item.uom || 'PCS'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-indigo-500/20 text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                        Instructions: Select the required Raw Materials in the table below that are needed to manufacture the above finished good(s).
                    </div>
                </div>
            )}

            {/* Raw Material Items Table */}
            <div className={`p-6 rounded-2xl shadow-xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-gray-900'}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className={`border-b text-sm font-bold uppercase tracking-wider ${isDark ? 'border-slate-700 text-slate-400' : 'border-gray-200 text-gray-500'}`}>
                                <th className="py-4 px-2">Raw Material</th>
                                <th className="py-4 px-2 w-32">UOM</th>
                                <th className="py-4 px-2 w-36">Quantity</th>
                                <th className="py-4 px-2 w-36">Weight (kg)</th>
                                <th className="py-4 px-2 w-12"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/10">
                            {items.map((item, index) => (
                                <tr key={index}>
                                    <td className="py-4 px-2 min-w-[280px]">
                                        <SearchableSelect
                                            options={mapStockItemsToOptions(stockItems)}
                                            value={item.stock_item_id}
                                            onChange={(val) => handleItemChange(index, 'stock_item_id', val)}
                                            isDark={isDark}
                                            small={true}
                                            placeholder="Type or select Item..."
                                        />
                                    </td>
                                    <td className="py-4 px-2">
                                        <input type="text" value={item.uom} readOnly className={`w-full p-2 border rounded-lg bg-opacity-50 cursor-not-allowed ${isDark ? 'bg-slate-800 border-slate-700 text-slate-500' : 'bg-gray-100 border-gray-200 text-gray-500'}`} />
                                    </td>
                                    <td className="py-4 px-2">
                                        <input type="number" min="1" value={item.quantity} onFocus={e => e.target.select()} onChange={e => handleItemChange(index, 'quantity', e.target.value === '' ? '' : parseFloat(e.target.value))} className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} />
                                    </td>
                                    <td className="py-4 px-2">
                                        <input 
                                            type="number" 
                                            placeholder="Optional"
                                            value={item.weight} 
                                            onFocus={e => e.target.select()}
                                            onChange={e => handleItemChange(index, 'weight', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                            className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                        />
                                    </td>
                                    <td className="py-4 px-2 text-center text-red-500">
                                        <button onClick={() => removeItem(index)} className="hover:scale-110 transition-transform" title="Remove Item"><FiTrash2 size={18} /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <button 
                   onClick={addItem} 
                   className="mt-6 flex items-center gap-2 text-orange-600 font-bold hover:text-orange-700 transition-colors bg-orange-500/5 px-4 py-2 rounded-xl"
                >
                    <FiPlus /> ADD RAW MATERIAL
                </button>
            </div>
        </div>
    );
};

export default MaterialRequestCreate;


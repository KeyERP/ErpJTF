import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiPlus, FiTrash2, FiCheck } from 'react-icons/fi';

interface MRItem {
    stock_item_id: number | '';
    description: string;
    uom: string;
    quantity: number;
    weight: number | '';
    serial_no: string;
    lot_no: string;
}

const MaterialRequestCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const preselectedJOId = searchParams.get('jo_id') || searchParams.get('job_order_id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [jobOrders, setJobOrders] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [availableSerials, setAvailableSerials] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        job_order_id: (preselectedJOId || '') as string | number,
        remarks: ''
    });

    const [items, setItems] = useState<MRItem[]>([
        { stock_item_id: '', description: '', uom: '', quantity: 1, weight: '', serial_no: '', lot_no: '' }
    ]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [joRes, stockRes, serialRes] = await Promise.all([
                    authenticatedFetch('/api/production/job-orders'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/inventory/serials')
                ]);
                if (joRes.ok) {
                    const joData = await joRes.json();
                    setJobOrders(joData);
                    if (preselectedJOId) {
                        const jo = joData.find((j: any) => j.id == preselectedJOId);
                        if (jo) {
                            setFormData(prev => ({
                                ...prev,
                                job_order_id: jo.id,
                                remarks: `Material Request for Job Order: ${jo.jo_number}`
                            }));
                        }
                    }
                }
                if (stockRes.ok) {
                    const data = await stockRes.json();
                    setStockItems(Array.isArray(data) ? data : data.data || []);
                }
                if (serialRes.ok) {
                    const data = await serialRes.json();
                    setAvailableSerials(data.data || []);
                }
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedJOId]);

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
        } else if (field === 'serial_no') {
            item.serial_no = value;
            // Optionally auto-fill lot_no if linked
            const serial = availableSerials.find(s => s.serial_number === value);
            if (serial && serial.lot_number) {
                item.lot_no = serial.lot_number;
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { stock_item_id: '', description: '', uom: '', quantity: 1, weight: '', serial_no: '', lot_no: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async () => {
        if (items.some(i => !i.stock_item_id)) {
            toast.error("Please select all items");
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

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/production/material-requests')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Material Request</h1>
                </div>
                <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 bg-orange-600 text-white px-6 py-2 rounded-xl hover:bg-orange-700 disabled:opacity-50 shadow-lg shadow-orange-500/20 font-semibold transition-all"
                >
                    <FiCheck /> CREATE MR
                </button>
            </div>

            <div className={`p-8 rounded-2xl shadow-xl flex flex-col gap-6 border mb-8 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-1">
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Job Order</label>
                        <select
                            value={formData.job_order_id}
                            onChange={e => setFormData({ ...formData, job_order_id: e.target.value })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        >
                            <option value="">Select Job Order</option>
                            {jobOrders.map(jo => <option key={jo.id} value={jo.id}>{jo.jo_number} - {jo.item_name}</option>)}
                        </select>
                    </div>
                    <div className="md:col-span-2">
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Remarks</label>
                        <input
                            type="text"
                            value={formData.remarks}
                            onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-orange-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        />
                    </div>
                </div>
            </div>

            <div className={`p-6 rounded-2xl shadow-xl border overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-gray-900'}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className={`border-b text-sm font-bold uppercase tracking-wider ${isDark ? 'border-slate-700 text-slate-400' : 'border-gray-200 text-gray-500'}`}>
                                <th className="py-4 px-2">Raw Material</th>
                                <th className="py-4 px-2 w-24">UOM</th>
                                <th className="py-4 px-2 w-24">Qty</th>
                                <th className="py-4 px-2 w-24">Weight</th>
                                <th className="py-4 px-2">Lot No</th>
                                <th className="py-4 px-2">Serial No</th>
                                <th className="py-4 px-2 w-12"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/10">
                            {items.map((item, index) => (
                                <tr key={index}>
                                    <td className="py-4 px-2">
                                        <select
                                            value={item.stock_item_id}
                                            onChange={(e) => handleItemChange(index, 'stock_item_id', e.target.value)}
                                            className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
                                        >
                                            <option value="">Select Item</option>
                                            {stockItems.map(s => <option key={s.id} value={s.id}>{s.description}</option>)}
                                        </select>
                                    </td>
                                    <td className="py-4 px-2">
                                        <input type="text" value={item.uom} readOnly className={`w-full p-2 border rounded-lg bg-opacity-50 cursor-not-allowed ${isDark ? 'bg-slate-800 border-slate-700 text-slate-500' : 'bg-gray-100 border-gray-200 text-gray-500'}`} />
                                    </td>
                                    <td className="py-4 px-2">
                                        <input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value))} className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} />
                                    </td>
                                    <td className="py-4 px-2">
                                        <input 
                                            type="number" 
                                            placeholder="Optional"
                                            value={item.weight} 
                                            onChange={e => handleItemChange(index, 'weight', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                            className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                        />
                                    </td>
                                    <td className="py-4 px-2">
                                        <input type="text" value={item.lot_no} onChange={e => handleItemChange(index, 'lot_no', e.target.value)} className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} />
                                    </td>
                                    <td className="py-4 px-2">
                                        <select
                                            value={item.serial_no}
                                            onChange={(e) => handleItemChange(index, 'serial_no', e.target.value)}
                                            className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-orange-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`}
                                        >
                                            <option value="">Select Serial</option>
                                            {availableSerials
                                                .filter(s => s.item_id == item.stock_item_id)
                                                .map(s => <option key={s.serial_number} value={s.serial_number}>{s.serial_number}</option>)}
                                        </select>
                                    </td>
                                    <td className="py-4 px-2 text-center text-red-500">
                                        <button onClick={() => removeItem(index)} className="hover:scale-110 transition-transform"><FiTrash2 size={18} /></button>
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
                    <FiPlus /> ADD ITEM
                </button>
            </div>
        </div>
    );
};

export default MaterialRequestCreate;


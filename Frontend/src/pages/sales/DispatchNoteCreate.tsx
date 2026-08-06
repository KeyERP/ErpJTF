import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPlus, FiTrash2, FiArrowLeft } from 'react-icons/fi';

interface DispatchItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
}

const DispatchNoteCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        dn_date: new Date().toISOString().split('T')[0],
        warehouse_id: '',
        employee_id: '',
        remarks: ''
    });

    const [items, setItems] = useState<DispatchItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '' }
    ]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [stockRes, whRes, empRes] = await Promise.all([
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/master/employees')
                ]);

                if (stockRes.ok) setStockItems((await stockRes.json()).data || []);
                if (whRes.ok) setWarehouses((await whRes.json()).data || []);
                if (empRes.ok) setEmployees((await empRes.json()).data || []);
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    const handleItemChange = (index: number, field: keyof DispatchItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || 'Pcs';
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const handleSave = async () => {
        if (!formData.warehouse_id) {
            toast.error("Please select a warehouse");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: items.filter(i => i.item_id)
            };

            const res = await authenticatedFetch('/api/sales/dispatch-notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to save dispatch note");

            toast.success("Dispatch Note Created Successfully!");
            const newId = resData.id || resData.data?.id;
            navigate(`/sales/dispatch-notes${newId ? `?highlight=${newId}` : ''}`);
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
                    <button onClick={() => navigate('/sales/dispatch-notes')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <FiArrowLeft className={theme.textPrimary} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>Create Dispatch Note</h1>
                </div>
                <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-500/20">
                    <FiSave /> {loading ? 'Saving...' : 'Save Dispatch Note'}
                </button>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Dispatch Date</label>
                    <input
                        type="date"
                        value={formData.dn_date}
                        onChange={e => setFormData({ ...formData, dn_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Warehouse</label>
                    <select
                        value={formData.warehouse_id}
                        onChange={e => setFormData({ ...formData, warehouse_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Warehouse</option>
                        {warehouses.map(w => (
                            <option key={w.id} value={w.id}>{w.warehouse_name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Sales Person / Employee</label>
                    <select
                        value={formData.employee_id}
                        onChange={e => setFormData({ ...formData, employee_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Employee</option>
                        {employees.map(e => (
                            <option key={e.id} value={e.id}>{e.employee_fullname}</option>
                        ))}
                    </select>
                </div>
                <div className="md:col-span-3">
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Remarks</label>
                    <textarea
                        value={formData.remarks}
                        onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        rows={2}
                    />
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Dispatch Items</h3>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2">Item</th>
                            <th className="py-2 w-32 text-center">Qty</th>
                            <th className="py-2 w-32">UOM</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <td className="py-2">
                                    <select
                                        value={item.item_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    >
                                        <option value="">Select Item</option>
                                        {stockItems.map(s => (
                                            <option key={s.id} value={s.id}>{s.description}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={item.quantity}
                                        onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value))}
                                        className={`w-28 mx-auto p-2 border rounded text-center ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className="py-2">
                                    <span className={`px-3 py-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{item.uom}</span>
                                </td>
                                <td className="py-2 text-center">
                                    <button onClick={() => setItems(items.filter((_, i) => i !== index))} className="text-red-500 hover:text-red-700">
                                        <FiTrash2 />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <button
                    onClick={() => setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '' }])}
                    className="mt-4 flex items-center gap-2 text-blue-600 font-medium hover:underline"
                >
                    <FiPlus /> Add Item
                </button>
            </div>
        </div>
    );
};

export default DispatchNoteCreate;


import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiSave, FiSend, FiPlus, FiTrash2 } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapStockItemsToOptions } from '../../utils/selectHelpers';

interface TransferItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
}

const TransferCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        from_warehouse_id: '' as string | number,
        to_warehouse_id: '' as string | number,
        transfer_date: new Date().toISOString().split('T')[0],
        remarks: '',
    });

    const [items, setItems] = useState<TransferItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '' }
    ]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [whRes, stockRes] = await Promise.all([
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/master/stock-items'),
                ]);

                if (whRes.ok) setWarehouses(await whRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => Array.isArray(d) ? d : d.data || []));
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    const handleItemChange = (index: number, field: keyof TransferItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async (isSend = false) => {
        // Validation
        if (!formData.from_warehouse_id || !formData.to_warehouse_id) {
            toast.error("Please select both source and destination warehouses");
            return;
        }

        if (formData.from_warehouse_id === formData.to_warehouse_id) {
            toast.error("Source and Destination warehouses cannot be the same");
            return;
        }

        const validItems = items.filter(i => i.item_id);
        if (validItems.length === 0) {
            toast.error("Please add at least one stock item to transfer");
            return;
        }

        const invalidQty = validItems.some(i => i.quantity <= 0);
        if (invalidQty) {
            toast.error("Transfer quantity must be greater than zero");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: validItems,
            };

            const res = await authenticatedFetch('/api/inventory/transfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || data.error || "Failed to save Transfer");

            if (isSend && data.transferId) {
                const sendRes = await authenticatedFetch(`/api/inventory/transfer/${data.transferId}/send`, {
                    method: 'POST'
                });
                if (!sendRes.ok) throw new Error("Saved as draft, but failed to send");
                toast.success("Transfer Sent Successfully!");
            } else {
                toast.success("Transfer Saved as Draft");
            }
            navigate('/inventory/transfers');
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
                    <button onClick={() => navigate('/inventory/transfers')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Stock Transfer</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => handleSave(false)} disabled={loading} className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50">
                        <FiSave /> Save Draft
                    </button>
                    <button onClick={() => handleSave(true)} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                        <FiSend /> SEND TRANSFER
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-4 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>From Warehouse <span className="text-red-500">*</span></label>
                    <select
                        value={formData.from_warehouse_id}
                        onChange={e => setFormData({ ...formData, from_warehouse_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Source</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>To Warehouse <span className="text-red-500">*</span></label>
                    <select
                        value={formData.to_warehouse_id}
                        onChange={e => setFormData({ ...formData, to_warehouse_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Destination</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Transfer Date <span className="text-red-500">*</span></label>
                    <input
                        type="date"
                        value={formData.transfer_date}
                        onChange={e => setFormData({ ...formData, transfer_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Remarks</label>
                    <input
                        type="text"
                        value={formData.remarks}
                        onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                        placeholder="Optional remarks"
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <table className="w-full text-left">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2">Item</th>
                            <th className="py-2 w-32">Qty</th>
                            <th className="py-2 w-24">Unit</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className="border-b border-gray-100 dark:border-gray-800">
                                <td className="py-2 min-w-[220px]">
                                    <SearchableSelect
                                        options={mapStockItemsToOptions(stockItems)}
                                        value={item.item_id}
                                        onChange={(val) => handleItemChange(index, 'item_id', val)}
                                        isDark={isDark}
                                        small={true}
                                        placeholder="Type or select Item..."
                                    />
                                </td>
                                <td className="py-2">
                                    <input 
                                        type="number" 
                                        min="1"
                                        value={item.quantity} 
                                        onChange={e => handleItemChange(index, 'quantity', e.target.value)} 
                                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                    />
                                </td>
                                <td className="py-2">
                                    <input type="text" value={item.uom} readOnly className={`w-full p-2 bg-gray-50 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-300 text-gray-500'}`} />
                                </td>
                                <td className="py-2 text-center text-red-500">
                                    <button onClick={() => removeItem(index)}><FiTrash2 /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <button onClick={addItem} className="mt-4 flex items-center gap-2 text-blue-600 font-medium">
                    <FiPlus /> Add Item
                </button>
            </div>
        </div>
    );
};

export default TransferCreate;


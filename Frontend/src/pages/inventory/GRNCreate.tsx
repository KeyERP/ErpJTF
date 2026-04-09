import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPlus, FiTrash2, FiArrowLeft } from 'react-icons/fi';

interface GRNItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
    unit_price: number;
    total_price: number;
    lot_number: string;
    serial_number: string;
    expiry_date: string;
}

const GRNCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        supplier_id: '' as string | number,
        warehouse_id: '' as string | number,
        grn_date: new Date().toISOString().split('T')[0],
        po_number: '',
        status: 1, // 1: Draft, 2: Posted
    });

    const [items, setItems] = useState<GRNItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', unit_price: 0, total_price: 0, lot_number: '', serial_number: '', expiry_date: '' }
    ]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [suppRes, whRes, stockRes] = await Promise.all([
                    authenticatedFetch('/api/master/suppliers'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/master/stock-items'),
                ]);

                if (suppRes.ok) setSuppliers(await suppRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (whRes.ok) setWarehouses(await whRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => Array.isArray(d) ? d : d.data || []));
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    const handleItemChange = (index: number, field: keyof GRNItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
                item.unit_price = Number(stockItem.cost_price) || 0;
            }
        } else {
            (item as any)[field] = value;
        }

        item.total_price = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '', unit_price: 0, total_price: 0, lot_number: '', serial_number: '', expiry_date: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async () => {
        // Validation
        if (!formData.supplier_id || !formData.warehouse_id) {
            toast.error("Please select both supplier and warehouse");
            return;
        }

        const validItems = items.filter(i => i.item_id);
        if (validItems.length === 0) {
            toast.error("Please add at least one stock item");
            return;
        }

        const invalidQty = validItems.some(i => i.quantity <= 0);
        if (invalidQty) {
            toast.error("All items must have a quantity greater than zero");
            return;
        }

        const invalidPrice = validItems.some(i => i.unit_price < 0);
        if (invalidPrice) {
            toast.error("Unit price cannot be negative");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: validItems,
                status: Number(formData.status)
            };

            const res = await authenticatedFetch('/api/inventory/grn', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.message || "Failed to save GRN");
            }

            toast.success("GRN Saved Successfully!");
            navigate('/inventory/grn');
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
                    <button onClick={() => navigate('/inventory/grn')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Goods Received Note</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg">
                        <FiSave /> Save GRN
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-5 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Supplier <span className="text-red-500">*</span></label>
                    <select
                        value={formData.supplier_id}
                        onChange={e => setFormData({ ...formData, supplier_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Supplier</option>
                        {suppliers.map(s => <option key={s.id} value={s.id}>{s.supplier_name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Warehouse <span className="text-red-500">*</span></label>
                    <select
                        value={formData.warehouse_id}
                        onChange={e => setFormData({ ...formData, warehouse_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Warehouse</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>GRN Date <span className="text-red-500">*</span></label>
                    <input
                        type="date"
                        value={formData.grn_date}
                        onChange={e => setFormData({ ...formData, grn_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>PO Number</label>
                    <input
                        type="text"
                        value={formData.po_number}
                        onChange={e => setFormData({ ...formData, po_number: e.target.value })}
                        placeholder="Optional PO#"
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Status <span className="text-red-500">*</span></label>
                    <select
                        value={formData.status}
                        onChange={e => setFormData({ ...formData, status: Number(e.target.value) })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value={1}>Pending</option>
                        <option value={2}>Partial Delivered</option>
                        <option value={3}>Delivered</option>
                    </select>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <table className="w-full text-left">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2">Item</th>
                            <th className="py-2 w-24">Qty</th>
                            <th className="py-2 w-32">Lot/Batch</th>
                            <th className="py-2 w-32">Serial No</th>
                            <th className="py-2 w-32">Expiry</th>
                            <th className="py-2 w-32">Price</th>
                            <th className="py-2 w-32 text-right">Total</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className="border-b border-gray-100 dark:border-gray-800">
                                <td className="py-2">
                                    <select
                                        value={item.item_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    >
                                        <option value="">Select Item</option>
                                        {stockItems.map(s => <option key={s.id} value={s.id}>{s.description}</option>)}
                                    </select>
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
                                    <input type="text" value={item.lot_number} onChange={e => handleItemChange(index, 'lot_number', e.target.value)} placeholder="Lot#" className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                                </td>
                                <td className="py-2">
                                    <input type="text" value={item.serial_number} onChange={e => handleItemChange(index, 'serial_number', e.target.value)} placeholder="Serial#" className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                                </td>
                                <td className="py-2">
                                    <input type="date" value={item.expiry_date} onChange={e => handleItemChange(index, 'expiry_date', e.target.value)} className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                                </td>
                                <td className="py-2">
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        min="0"
                                        value={item.unit_price} 
                                        onChange={e => handleItemChange(index, 'unit_price', e.target.value)} 
                                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                    />
                                </td>
                                <td className="py-2 text-right font-medium">
                                    {item.total_price.toFixed(2)}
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

export default GRNCreate;

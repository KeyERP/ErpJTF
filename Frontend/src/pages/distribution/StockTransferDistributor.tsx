import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiArrowLeft, FiTruck } from 'react-icons/fi';

interface TransferItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
}

const StockTransferDistributor: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [distributors, setDistributors] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    
    const [formData, setFormData] = useState({
        from_warehouse_id: '',
        distributor_id: '',
        transfer_date: new Date().toISOString().split('T')[0],
        remarks: ''
    });

    const [items, setItems] = useState<TransferItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '' }
    ]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [whRes, distRes, stockRes] = await Promise.all([
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/distribution/distributors'),
                    authenticatedFetch('/api/master/stock-items')
                ]);

                if (whRes.ok) setWarehouses(await whRes.json().then(d => d.data || []));
                if (distRes.ok) setDistributors(await distRes.json().then(d => d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => d.data || []));
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, []);

    const handleItemChange = (index: number, field: keyof TransferItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || 'PCS';
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '' }]);
    const removeItem = (index: number) => items.length > 1 && setItems(items.filter((_, i) => i !== index));

    const handleSubmit = async () => {
        if (!formData.from_warehouse_id) return toast.error("Select source warehouse");
        if (!formData.distributor_id) return toast.error("Select target distributor");
        const validItems = items.filter(i => i.item_id);
        if (validItems.length === 0) return toast.error("Add at least one item");

        setLoading(true);
        try {
            const distributor = distributors.find(d => d.id == formData.distributor_id);
            if (!distributor || !distributor.virtual_warehouse_id) throw new Error("Distributor has no virtual warehouse");

            const payload = {
                from_warehouse_id: formData.from_warehouse_id,
                to_warehouse_id: distributor.virtual_warehouse_id,
                transfer_date: formData.transfer_date,
                remarks: `Distribution Push: ${distributor.customer_name}. ${formData.remarks}`,
                items: validItems.map(i => ({ ...i, lot_number: 'AUTO' })), // Simplified for distribution
                status: 2 // Auto-approve for distribution push
            };

            const res = await authenticatedFetch('/api/inventory/transfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                toast.success("Stock pushed to distributor successfully!");
                navigate('/distribution');
            } else {
                const data = await res.json();
                throw new Error(data.message || "Transfer failed");
            }
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-4 space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="flex justify-between items-center border-b border-white/10 pb-6">
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/distribution')} className={`p-4 rounded-2xl hover:bg-white/10 transition-all ${theme.textPrimary}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <div>
                        <h2 className={`text-3xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Stock Push to Distributor</h2>
                        <p className={`text-xs font-bold opacity-50 ${theme.textSecondary}`}>Feeding the supply chain network</p>
                    </div>
                </div>
                <button 
                    onClick={handleSubmit} 
                    disabled={loading}
                    className="flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-2xl shadow-blue-500/30 disabled:opacity-50"
                >
                    <FiTruck /> Dispatch Stock
                </button>
            </div>

            <div className={`grid grid-cols-1 md:grid-cols-3 gap-8 p-10 rounded-[40px] border ${theme.cardBg} ${theme.borderColor} shadow-2xl relative overflow-hidden`}>
                <div className="space-y-2">
                    <label className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>Source Warehouse</label>
                    <select
                        value={formData.from_warehouse_id}
                        onChange={e => setFormData({ ...formData, from_warehouse_id: e.target.value })}
                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-gray-100 text-gray-900 focus:border-blue-500'}`}
                    >
                        <option value="">Select Main Warehouse</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                    </select>
                </div>
                <div className="space-y-2">
                    <label className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>Target Distributor</label>
                    <select
                        value={formData.distributor_id}
                        onChange={e => setFormData({ ...formData, distributor_id: e.target.value })}
                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-gray-100 text-gray-900 focus:border-blue-500'}`}
                    >
                        <option value="">Select Distributor</option>
                        {distributors.map(d => <option key={d.id} value={d.id}>{d.customer_name}</option>)}
                    </select>
                </div>
                <div className="space-y-2">
                    <label className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>Transfer Date</label>
                    <input
                        type="date"
                        value={formData.transfer_date}
                        onChange={e => setFormData({ ...formData, transfer_date: e.target.value })}
                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-gray-100 text-gray-900 focus:border-blue-500'}`}
                    />
                </div>
            </div>

            <div className={`rounded-[40px] border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-2xl`}>
                <table className="w-full text-left">
                    <thead className={`${isDark ? 'bg-slate-900' : 'bg-gray-50'} border-b ${theme.borderColor}`}>
                        <tr>
                            <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Item</th>
                            <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60 w-48 text-center">Quantity to Push</th>
                            <th className="p-6 w-20"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-inherit">
                        {items.map((item, index) => (
                            <tr key={index} className="group hover:bg-white/5 transition-all">
                                <td className="p-4">
                                    <select
                                        value={item.item_id}
                                        onChange={e => handleItemChange(index, 'item_id', e.target.value)}
                                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-transparent border-transparent focus:border-blue-500 text-white' : 'bg-transparent border-transparent focus:border-blue-500 text-gray-900'}`}
                                    >
                                        <option value="">Select Product</option>
                                        {stockItems.map(s => <option key={s.id} value={s.id}>{s.description}</option>)}
                                    </select>
                                </td>
                                <td className="p-4 text-center">
                                    <input
                                        type="number"
                                        value={item.quantity}
                                        onChange={e => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-32 p-4 rounded-2xl border-2 outline-none transition-all font-bold text-center ${isDark ? 'bg-slate-500/10 border-transparent focus:border-blue-500 text-white' : 'bg-gray-50 border-transparent focus:border-blue-500 text-gray-900'}`}
                                    />
                                </td>
                                <td className="p-4 text-center">
                                    <button onClick={() => removeItem(index)} className="p-3 rounded-xl bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-white">
                                        <FiTrash2 />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="p-8 border-t border-inherit bg-slate-500/5">
                    <button onClick={addItem} className="flex items-center gap-3 text-blue-500 font-extrabold uppercase tracking-widest text-[10px] hover:text-blue-400 transition-all">
                        <FiPlus size={20} /> Add Another Product
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StockTransferDistributor;


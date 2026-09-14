import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { srmService } from '../../services/srmService';
import { authenticatedFetch } from '../../utils/api';
import { 
    FiArrowLeft, 
    FiSave, 
    FiPlus, 
    FiTrash2, 
    FiTruck, 
    FiPackage, 
    FiCalendar,
    FiInfo
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const PurchaseOrderCreate: React.FC = () => {
    const { currentTheme } = useTheme();
    const { currency, formatMoney } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        supplier_id: '',
        order_date: new Date().toISOString().split('T')[0],
        expected_date: '',
        notes: ''
    });

    const [items, setItems] = useState<any[]>([
        { item_id: '', quantity: 1, unit_price: 0, description: '', stock_number: '', total: 0 }
    ]);

    useEffect(() => {
        fetchMasters();
    }, []);

    const fetchMasters = async () => {
        try {
            const [suppRes, stockRes] = await Promise.all([
                authenticatedFetch('/api/master/suppliers'),
                authenticatedFetch('/api/master/stock-items')
            ]);
            
            if (suppRes.ok) setSuppliers(await suppRes.json().then(d => d.data || d));
            if (stockRes.ok) setStockItems(await stockRes.json().then(d => d.data || d));
        } catch (err) {
            toast.error("Failed to load master data");
        }
    };

    const addItem = () => {
        setItems([...items, { item_id: '', quantity: 1, unit_price: 0, description: '', stock_number: '', total: 0 }]);
    };

    const removeItem = (idx: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== idx));
        }
    };

    const handleItemChange = (idx: number, field: string, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[idx] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = value;
                item.description = stockItem.description;
                item.stock_number = stockItem.stock_number;
                item.unit_price = Number(stockItem.cost_price) || 0;
            }
        } else {
            (item as any)[field] = value;
        }

        item.total = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
        newItems[idx] = item;
        setItems(newItems);
    };

    const handleSubmit = async () => {
        if (!formData.supplier_id) return toast.error("Please select a supplier");
        if (items.some(i => !i.item_id || i.quantity <= 0)) return toast.error("Please ensure all items are valid");

        setLoading(true);
        try {
            await srmService.createPurchaseOrder({
                ...formData,
                items
            });
            toast.success("Purchase Order created successfully!");
            navigate('/srm/pos');
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const totalOrderAmount = items.reduce((sum, i) => sum + i.total, 0);

    return (
        <div className={`min-h-screen p-8 ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="max-w-6xl mx-auto">
                <header className="flex justify-between items-center mb-10">
                    <div className="flex items-center gap-6">
                        <button 
                            onClick={() => navigate('/srm/pos')}
                            className={`p-4 rounded-2xl transition-all ${isDark ? 'bg-slate-900 text-slate-400 hover:text-white' : 'bg-white text-slate-400 hover:shadow-md'}`}
                        >
                            <FiArrowLeft size={24} />
                        </button>
                        <div>
                            <h1 className="text-3xl font-black tracking-tight uppercase">Create Purchase Order</h1>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">SRM Procurement Workflow</p>
                        </div>
                    </div>

                    <button 
                        onClick={handleSubmit}
                        disabled={loading}
                        className="flex items-center gap-3 px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-[0.15em] shadow-xl shadow-indigo-500/30 hover:bg-indigo-700 transition-all disabled:opacity-50"
                    >
                        {loading ? 'Creating...' : <><FiSave /> Save Order</>}
                    </button>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Header Info */}
                    <div className={`lg:col-span-2 p-8 rounded-[2.5rem] border ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Supplier</label>
                                <div className="relative">
                                    <FiTruck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <select 
                                        value={formData.supplier_id}
                                        onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                                        className={`w-full pl-12 pr-4 py-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                                    >
                                        <option value="">Select Supplier</option>
                                        {suppliers.map(s => (
                                            <option key={s.id} value={s.id}>
                                                {s.supplier_name} {s.supplier_address_line1 ? `- ${s.supplier_address_line1}` : ''} ({s.supplier_code})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Order Date</label>
                                    <input 
                                        type="date"
                                        value={formData.order_date}
                                        onChange={(e) => setFormData({ ...formData, order_date: e.target.value })}
                                        className={`w-full p-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Expected Date</label>
                                    <input 
                                        type="date"
                                        value={formData.expected_date}
                                        onChange={(e) => setFormData({ ...formData, expected_date: e.target.value })}
                                        className={`w-full p-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-8">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Internal Notes</label>
                            <textarea 
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="Enter any specific instructions or terms..."
                                rows={3}
                                className={`w-full p-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                            />
                        </div>
                    </div>

                    {/* Summary */}
                    <div className={`p-8 rounded-[2.5rem] border ${isDark ? 'bg-indigo-600/10 border-indigo-500/20' : 'bg-indigo-50 border-indigo-100'}`}>
                        <h2 className="text-xl font-black uppercase tracking-tight mb-6">Order Summary</h2>
                        <div className="space-y-4">
                            <div className="flex justify-between font-bold opacity-60">
                                <span>Total Items</span>
                                <span>{items.length}</span>
                            </div>
                            <div className="flex justify-between font-bold opacity-60">
                                <span>Tax (0%)</span>
                                <span>{formatMoney(0)}</span>
                            </div>
                            <div className="pt-6 border-t border-dashed border-indigo-500/20 flex justify-between items-end">
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">Total Valuation</span>
                                <span className="text-3xl font-black text-indigo-600">{formatMoney(totalOrderAmount)}</span>
                            </div>
                        </div>

                        <div className={`mt-8 p-4 rounded-2xl flex items-start gap-4 ${isDark ? 'bg-slate-900/50' : 'bg-white'}`}>
                            <FiInfo className="text-indigo-500 mt-1" />
                            <p className="text-[10px] font-bold text-slate-500 uppercase leading-relaxed">
                                This PO will be sent to the supplier dashboard upon creation.
                            </p>
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className={`lg:col-span-3 p-8 rounded-[2.5rem] border ${isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <table className="w-full text-left">
                            <thead>
                                <tr className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                                    <th className="pb-6 pl-4">Product / Item</th>
                                    <th className="pb-6 w-32">Quantity</th>
                                    <th className="pb-6 w-48">Unit Price ({currency.code})</th>
                                    <th className="pb-6 w-48 text-right pr-4">Total</th>
                                    <th className="pb-6 w-16"></th>
                                </tr>
                            </thead>
                            <tbody className="space-y-4">
                                {items.map((item, idx) => (
                                    <tr key={idx} className="group">
                                        <td className="py-2 pl-4">
                                            <div className="relative">
                                                <FiPackage className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                                                <select 
                                                    value={item.item_id}
                                                    onChange={(e) => handleItemChange(idx, 'item_id', e.target.value)}
                                                    className={`w-full pl-12 pr-4 py-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                                                >
                                                    <option value="">Select Item</option>
                                                    {stockItems.map(s => <option key={s.id} value={s.id}>{s.description}</option>)}
                                                </select>
                                            </div>
                                        </td>
                                        <td className="py-2 px-2">
                                            <input 
                                                type="number"
                                                min="1"
                                                value={item.quantity}
                                                onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                                                className={`w-full p-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                                            />
                                        </td>
                                        <td className="py-2 px-2">
                                            <input 
                                                type="number"
                                                value={item.unit_price}
                                                onChange={(e) => handleItemChange(idx, 'unit_price', e.target.value)}
                                                className={`w-full p-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-950 border-slate-800 focus:border-indigo-500' : 'bg-slate-50 border-slate-100 focus:border-indigo-500'}`}
                                            />
                                        </td>
                                        <td className="py-2 pr-4 text-right">
                                            <span className="text-sm font-black text-indigo-500">{formatMoney(item.total)}</span>
                                        </td>
                                        <td className="py-2 pr-4">
                                            <button 
                                                onClick={() => removeItem(idx)}
                                                className="p-3 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-all opacity-0 group-hover:opacity-100"
                                            >
                                                <FiTrash2 />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <button 
                            onClick={addItem}
                            className="mt-8 flex items-center gap-2 text-xs font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-400 transition-colors"
                        >
                            <FiPlus size={16} /> Add Another Item
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PurchaseOrderCreate;


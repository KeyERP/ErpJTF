import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPlus, FiTrash2, FiArrowLeft, FiFileText, FiCheckCircle } from 'react-icons/fi';

interface IssueItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    unit_price: number;
    uom: string;
}

const DistributorIssueForm: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [distributors, setDistributors] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    
    const [formData, setFormData] = useState({
        distributor_id: '',
        customer_id: '',
        issue_date: new Date().toISOString().split('T')[0],
        remarks: ''
    });

    const [items, setItems] = useState<IssueItem[]>([
        { item_id: '', item_name: '', quantity: 1, unit_price: 0, uom: '' }
    ]);

    const [createdIssueId, setCreatedIssueId] = useState<number | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [distRes, custRes, stockRes] = await Promise.all([
                    authenticatedFetch('/api/distribution/distributors'),
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/stock-items')
                ]);

                if (distRes.ok) setDistributors(await distRes.json().then(d => d.data || []));
                if (custRes.ok) setCustomers(await custRes.json().then(d => d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => d.data || []));
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, []);

    const handleItemChange = (index: number, field: keyof IssueItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || 'PCS';
                item.unit_price = stockItem.standard_price || 0;
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => setItems([...items, { item_id: '', item_name: '', quantity: 1, unit_price: 0, uom: '' }]);
    const removeItem = (index: number) => items.length > 1 && setItems(items.filter((_, i) => i !== index));

    const handleSubmit = async () => {
        if (!formData.distributor_id) return toast.error("Please select a distributor");
        const validItems = items.filter(i => i.item_id);
        if (validItems.length === 0) return toast.error("Add at least one item");

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/distribution/issue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, items: validItems })
            });

            const data = await res.json();
            if (res.ok) {
                toast.success("Distributor issuance recorded!");
                setCreatedIssueId(data.id);
            } else {
                throw new Error(data.message || "Failed to save");
            }
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateInvoice = async () => {
        if (!createdIssueId) return;
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/distribution/generate-invoice/${createdIssueId}`, {
                method: 'POST'
            });
            const data = await res.json();
            if (res.ok) {
                toast.success(`Invoice Generated: ${data.invoiceNumber}`);
                navigate('/sales/invoices');
            } else {
                throw new Error(data.message);
            }
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-4 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex justify-between items-center bg-transparent border-b border-white/10 pb-6">
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/distribution')} className={`p-4 rounded-2xl hover:bg-white/10 transition-all ${theme.textPrimary}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <div>
                        <h2 className={`text-3xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>New Distributor Issuance</h2>
                        <p className={`text-xs font-bold opacity-50 ${theme.textSecondary}`}>Secondary sales ledger entry</p>
                    </div>
                </div>
                {!createdIssueId ? (
                    <button 
                        onClick={handleSubmit} 
                        disabled={loading}
                        className="flex items-center gap-3 bg-blue-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-2xl shadow-blue-500/30 disabled:opacity-50"
                    >
                        <FiSave /> Record Issue
                    </button>
                ) : (
                    <button 
                        onClick={handleGenerateInvoice} 
                        disabled={loading}
                        className="flex items-center gap-3 bg-emerald-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-2xl shadow-emerald-500/30 disabled:opacity-50"
                    >
                        <FiFileText /> Generate Invoice
                    </button>
                )}
            </div>

            <div className={`grid grid-cols-1 md:grid-cols-3 gap-8 p-10 rounded-[40px] border ${theme.cardBg} ${theme.borderColor} shadow-2xl`}>
                <div className="space-y-2">
                    <label className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>Distributor</label>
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
                    <label className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>End Customer (Optional)</label>
                    <select
                        value={formData.customer_id}
                        onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-gray-100 text-gray-900 focus:border-blue-500'}`}
                    >
                        <option value="">Select End Customer</option>
                        {customers.map(c => (
                            <option key={c.id} value={c.id}>
                                {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                            </option>
                        ))}
                    </select>
                </div>
                <div className="space-y-2">
                    <label className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>Date</label>
                    <input
                        type="date"
                        value={formData.issue_date}
                        onChange={e => setFormData({ ...formData, issue_date: e.target.value })}
                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-slate-900 border-slate-700 text-white focus:border-blue-500' : 'bg-white border-gray-100 text-gray-900 focus:border-blue-500'}`}
                    />
                </div>
            </div>

            <div className={`rounded-[40px] border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-2xl`}>
                <table className="w-full text-left border-collapse">
                    <thead className={`${isDark ? 'bg-slate-900' : 'bg-gray-50'} border-b ${theme.borderColor}`}>
                        <tr>
                            <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Item</th>
                            <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60 w-32">Qty</th>
                            <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60 w-48">Unit Price</th>
                            <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60 w-48 text-right">Line Total</th>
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
                                <td className="p-4">
                                    <input
                                        type="number"
                                        value={item.quantity}
                                        onChange={e => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold text-center ${isDark ? 'bg-transparent border-transparent focus:border-blue-500 text-white' : 'bg-transparent border-transparent focus:border-blue-500 text-gray-900'}`}
                                    />
                                </td>
                                <td className="p-4">
                                    <input
                                        type="number"
                                        value={item.unit_price}
                                        onChange={e => handleItemChange(index, 'unit_price', e.target.value)}
                                        className={`w-full p-4 rounded-2xl border-2 outline-none transition-all font-bold ${isDark ? 'bg-transparent border-transparent focus:border-blue-500 text-white' : 'bg-transparent border-transparent focus:border-blue-500 text-gray-900'}`}
                                    />
                                </td>
                                <td className="p-4 text-right font-black text-xl tracking-tighter">
                                    LKR {(item.quantity * item.unit_price).toLocaleString()}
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
                <div className="p-8 border-t border-inherit flex justify-between items-center bg-slate-500/5">
                    <button onClick={addItem} className="flex items-center gap-3 text-blue-500 font-extrabold uppercase tracking-widest text-[10px] hover:text-blue-400 transition-all">
                        <FiPlus size={20} /> Add Product
                    </button>
                    <div className="text-right">
                        <p className={`text-[10px] font-black uppercase tracking-widest opacity-40 ${theme.textSecondary}`}>Total Grand Exposure</p>
                        <h4 className={`text-4xl font-extrabold tracking-tighter ${theme.textPrimary}`}>
                            LKR {items.reduce((sum, i) => sum + (i.quantity * i.unit_price), 0).toLocaleString()}
                        </h4>
                    </div>
                </div>
            </div>

            {createdIssueId && (
                <div className="p-8 rounded-[32px] bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-6 animate-in zoom-in-95 duration-500">
                    <div className="p-4 rounded-2xl bg-emerald-500 text-white shadow-xl shadow-emerald-500/40">
                        <FiCheckCircle size={32} />
                    </div>
                    <div className="flex-1">
                        <h4 className="text-xl font-black tracking-tight text-emerald-500">Inventory Reserved Successfully!</h4>
                        <p className="text-sm font-medium text-emerald-500/70">Issue #{createdIssueId} has been created and stock has been deducted from the distributor's virtual warehouse. You can now generate the official tax invoice.</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DistributorIssueForm;


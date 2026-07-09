import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPlus, FiTrash2, FiArrowLeft, FiCpu, FiAlertTriangle } from 'react-icons/fi';

interface IssueItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
    lot_number: string;
    serial_number: string;
    location_id: string | number;
    allocation_status: string; // 'MANUAL' or 'AUTO'
}

const IssueCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);
    const [pickingStrategy, setPickingStrategy] = useState('FIFO');


    const [formData, setFormData] = useState({
        warehouse_id: '' as string | number,
        issue_date: new Date().toISOString().split('T')[0],
        issue_type: 'INTERNAL',
        to_department_id: '',
        to_customer_id: '',
        status: 1, // 1: Draft
        request_number: '',
    });

    const [items, setItems] = useState<IssueItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', lot_number: '', serial_number: '', location_id: '', allocation_status: 'MANUAL' }
    ]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [whRes, stockRes, custRes] = await Promise.all([
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/master/customers'),
                ]);

                if (whRes.ok) setWarehouses(await whRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (custRes.ok) setCustomers(await custRes.json().then(d => Array.isArray(d) ? d : d.data || []));
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    const handleItemChange = (index: number, field: keyof IssueItem, value: any) => {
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
        setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '', lot_number: '', serial_number: '', location_id: '', allocation_status: 'MANUAL' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const runAutoPicking = async () => {
        if (!formData.warehouse_id) {
            toast.error("Please select a warehouse first");
            return;
        }

        toast.loading("Running Picking AI Strategy...", { id: 'auto-picking' });
        const newItems: IssueItem[] = [];

        try {
            for (const item of items) {
                if (!item.item_id || !item.quantity) {
                    newItems.push(item);
                    continue;
                }

                const res = await authenticatedFetch(`/api/inventory/suggest-picks?item_id=${item.item_id}&warehouse_id=${formData.warehouse_id}&qty=${item.quantity}&strategy=${pickingStrategy}`);
                const { success, data } = await res.json();

                if (success && data.picks && data.picks.length > 0) {
                    data.picks.forEach((pick: any) => {
                        newItems.push({
                            ...item,
                            quantity: pick.qty_to_pick,
                            lot_number: pick.lot_number || '',
                            serial_number: pick.serial_number || '',
                            location_id: pick.location_id || '',
                            allocation_status: 'AUTO'
                        });
                    });
                } else {
                    newItems.push(item);
                    toast.error(`Out of stock for ${item.item_name}`);
                }
            }
            setItems(newItems);
            toast.success(`Success: Lots allocated via ${pickingStrategy}`, { id: 'auto-picking' });
        } catch (err) {
            toast.error("AI Allocation Failed", { id: 'auto-picking' });
        }
    };

    const handleSave = async (isApprove = false) => {
        // Validation
        if (!formData.warehouse_id) {
            toast.error("Please select a source warehouse");
            return;
        }

        const validItems = items.filter(i => i.item_id);
        if (validItems.length === 0) {
            toast.error("Please add at least one item to issue");
            return;
        }

        const invalidQty = validItems.some(i => i.quantity <= 0);
        if (invalidQty) {
            toast.error("All items must have a quantity greater than zero");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: validItems,
            };

            const res = await authenticatedFetch('/api/inventory/issue', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || "Failed to save Issue");

            if (isApprove && data.issueId) {
                const approveRes = await authenticatedFetch(`/api/inventory/issue/${data.issueId}/approve`, {
                    method: 'POST'
                });
                if (!approveRes.ok) {
                    const errData = await approveRes.json().catch(() => ({}));
                    throw new Error(errData.error || "Saved as draft, but failed to approve stock movement");
                }
                toast.success("Material Issue Approved Successfully!");
            } else {
                toast.success("Issue Saved as Draft");
            }
            navigate('/inventory/issues');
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
                    <button onClick={() => navigate('/inventory/issues')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Material Issue</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => handleSave(false)} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all font-bold shadow-lg shadow-blue-900/20">
                        <FiSave size={18} /> Save as Draft
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
               <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Source Warehouse <span className="text-red-500">*</span></label>
                    <select
                        value={formData.warehouse_id}
                        onChange={e => setFormData({ ...formData, warehouse_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg active:ring-2 active:ring-blue-500 outline-none transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Warehouse</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Issue Date <span className="text-red-500">*</span></label>
                    <input
                        type="date"
                        value={formData.issue_date}
                        onChange={e => setFormData({ ...formData, issue_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Issue Type <span className="text-red-500">*</span></label>
                    <select
                        value={formData.issue_type}
                        onChange={e => setFormData({ ...formData, issue_type: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none transition-all focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="INTERNAL">Internal Use</option>
                        <option value="SALES">Sales Dispatch</option>
                        <option value="DAMAGE">Damage / Scrap</option>
                        <option value="MISC">Miscellaneous</option>
                    </select>
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Request Number</label>
                    <input
                        type="text"
                        placeholder="Manual unique ID"
                        value={formData.request_number}
                        onChange={e => setFormData({ ...formData, request_number: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none transition-all focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`}
                    />
                </div>
                {formData.issue_type === 'SALES' && (
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Customer <span className="text-red-500">*</span></label>
                        <select
                            value={formData.to_customer_id}
                            onChange={e => setFormData({ ...formData, to_customer_id: e.target.value })}
                            className={`w-full p-2 border rounded-lg outline-none transition-all focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Customer</option>
                            {customers.map(c => (
                                <option key={c.id} value={c.id}>
                                    {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <div>
                    <label className={`block text-xs font-semibold uppercase mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Advanced Picking Strategy</label>
                    <div className="flex gap-2">
                        <select
                            value={pickingStrategy}
                            onChange={e => setPickingStrategy(e.target.value)}
                            className={`flex-1 p-2 border rounded-lg outline-none ${isDark ? 'bg-blue-900/20 border-blue-800 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-700'}`}
                        >
                            <option value="FIFO">FIFO (First In First Out)</option>
                            <option value="LIFO">LIFO (Last In First Out)</option>
                            <option value="FEFO">FEFO (First Expiry First Out)</option>
                        </select>
                        <button 
                            type="button"
                            onClick={runAutoPicking}
                            className={`p-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-all flex items-center gap-1 text-sm font-bold shadow-md shadow-blue-900/30 ring-2 ring-blue-400 ring-offset-2 ring-offset-gray-900`}
                            title="Auto-Allocate Lots using AI Strategy"
                        >
                            <FiCpu /> RUN
                        </button>
                    </div>
                </div>
               </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <table className="w-full text-left">
                    <thead className={`${isDark ? 'text-gray-400' : 'text-gray-500'} text-xs uppercase font-bold border-b border-gray-800`}>
                        <tr>
                            <th className="py-2 pr-4">Item</th>
                            <th className="py-2 w-24 px-2">Qty</th>
                            <th className="py-2 w-48 px-2">Lot / Batch</th>
                            <th className="py-2 w-48 px-2">Serial No</th>
                            <th className="py-2 w-24 text-center">Status</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b group transition-colors ${isDark ? 'border-gray-800 hover:bg-gray-800/50' : 'border-gray-50 hover:bg-gray-50'}`}>
                                <td className="py-4 pr-4">
                                    <select
                                        value={item.item_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        className={`w-full p-2 border rounded-lg focus:border-blue-500 outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    >
                                        <option value="">Select Item</option>
                                        {stockItems.map(s => <option key={s.id} value={s.id}>{s.description}</option>)}
                                    </select>
                                </td>
                                <td className="py-2 px-2">
                                    <input 
                                        type="number" 
                                        min="1"
                                        value={item.quantity} 
                                        onChange={e => handleItemChange(index, 'quantity', e.target.value)} 
                                        className={`w-full p-2 border rounded-lg outline-none transition-all focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                    />
                                </td>
                                <td className="py-2 px-2">
                                    <input type="text" value={item.lot_number} onChange={e => handleItemChange(index, 'lot_number', e.target.value)} placeholder="Auto-Allocated or Manual" className={`w-full p-2 border rounded-lg outline-none font-mono text-sm ${item.allocation_status === 'AUTO' ? 'bg-blue-900/10 border-blue-800/50 text-blue-400' : isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                                </td>
                                <td className="py-2 px-2">
                                    <input type="text" value={item.serial_number} onChange={e => handleItemChange(index, 'serial_number', e.target.value)} placeholder="Optional Serial#" className={`w-full p-2 border rounded-lg outline-none font-mono text-sm ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                                </td>
                                <td className="py-2 text-center">
                                    {item.allocation_status === 'AUTO' ? 
                                        <FiCpu className="text-blue-500 inline-block animate-pulse" title="Allocated via AI Strategy" /> : 
                                        <FiAlertTriangle className="text-yellow-500/50 inline-block" title="Manual entry" />
                                    }
                                </td>
                                <td className="py-2 text-center text-red-500">
                                    <button onClick={() => removeItem(index)} className="p-2 hover:bg-red-500/10 rounded-full transition-all opacity-0 group-hover:opacity-100"><FiTrash2 /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <button onClick={addItem} className="mt-4 flex items-center gap-2 text-blue-500 font-bold hover:text-blue-400 transition-all text-sm uppercase tracking-wider">
                    <FiPlus /> Add Another Item
                </button>
            </div>
        </div>
    );
};

export default IssueCreate;


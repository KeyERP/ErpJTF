import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiArrowLeft } from 'react-icons/fi';
import DocumentViewerModal from '@/components/DocumentViewerModal';

interface ReturnItem {
    id?: number;
    item_id: number | '';
    item_name: string;
    quantity: number;
    invoiced_qty?: number;
    returned_qty?: number;
    max_quantity?: number;
    uom: string;
    reason?: string;
}

const MaterialReturn: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [savedId, setSavedId] = useState<number | string | null>(null);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    const [allInvoiceItems, setAllInvoiceItems] = useState<ReturnItem[]>([]);
    const [deliveryOrders, setDeliveryOrders] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        customer_id: '' as string | number,
        invoice_id: '' as string | number,
        do_id: '' as string | number,
        return_date: new Date().toISOString().split('T')[0],
        return_number: '',
        warehouse_id: '' as string | number,
        remarks: ''
    });

    const [items, setItems] = useState<ReturnItem[]>([]);

    useEffect(() => {
        authenticatedFetch('/api/master/customers').then(res => res.json()).then(data => {
            setCustomers(Array.isArray(data) ? data : data.data || []);
        });
        authenticatedFetch('/api/master/warehouses').then(res => res.json()).then(data => {
            setWarehouses(data.data || []);
        });
    }, []);

    const loadDOItems = (doId: string | number, invItemsBase = allInvoiceItems) => {
        if (!doId) {
            setItems(invItemsBase);
            return;
        }
        authenticatedFetch(`/api/sales/delivery-orders/${doId}`).then(res => res.json()).then(data => {
            if (data && data.items && Array.isArray(data.items) && data.items.length > 0) {
                const doItemsList = data.items;
                const filtered = doItemsList.map((doIt: any) => {
                    const deliveredQty = Number(doIt.quantity || doIt.ordered_qty) || 0;
                    const invMatch = invItemsBase.find(invIt => String(invIt.item_id) === String(doIt.item_id));
                    const maxReturnable = invMatch?.max_quantity !== undefined ? Math.min(deliveredQty, invMatch.max_quantity) : deliveredQty;

                    return {
                        item_id: doIt.item_id,
                        item_name: doIt.item_name || invMatch?.item_name || ('Item #' + doIt.item_id),
                        invoiced_qty: deliveredQty,
                        returned_qty: invMatch?.returned_qty || 0,
                        max_quantity: maxReturnable,
                        quantity: 0,
                        uom: doIt.uom || invMatch?.uom || 'Each',
                        reason: 'Defective / Excess'
                    };
                });
                setItems(filtered);
                toast.success(`Loaded items from D/O #${data.do_number || doId}`);
            }
        }).catch(err => {
            console.error("Failed to load DO items:", err);
        });
    };

    // Load from Invoice/DO if provided
    useEffect(() => {
        const invoiceId = searchParams.get('invoice_id');
        if (invoiceId) {
            authenticatedFetch(`/api/sales/invoices/${invoiceId}`).then(res => res.json()).then(data => {
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id,
                    invoice_id: data.id,
                }));
                const mapped = (data.items || []).map((it: any) => {
                    const invoicedQty = Number(it.quantity) || 0;
                    const previouslyReturned = Number(it.returned_qty) || 0;
                    const maxReturnable = Math.max(0, invoicedQty - previouslyReturned);
                    return {
                        item_id: it.item_id,
                        item_name: it.item_name,
                        invoiced_qty: invoicedQty,
                        returned_qty: previouslyReturned,
                        max_quantity: maxReturnable,
                        quantity: 0,
                        uom: it.uom,
                        reason: 'Defective / Excess'
                    };
                });
                setAllInvoiceItems(mapped);
                setItems(mapped);
                toast.success("Loaded items from Invoice #" + data.invoice_number);

                // Fetch Delivery Orders generated against this Invoice
                authenticatedFetch(`/api/sales/delivery-orders?invoice_id=${invoiceId}`).then(res => res.json()).then(doRes => {
                    const list = doRes.data || doRes || [];
                    setDeliveryOrders(list);
                    if (list.length > 0) {
                        setFormData(prev => ({
                            ...prev,
                            do_id: list[0].id
                        }));
                        loadDOItems(list[0].id, mapped);
                    }
                });
            });
        }
    }, [searchParams]);

    const handleSave = async () => {
        if (!formData.customer_id) {
            toast.error("Customer is required");
            return;
        }
        const returnItems = items.filter(it => it.quantity > 0);
        if (returnItems.length === 0) {
            toast.error("Please add at least one item with quantity > 0");
            return;
        }

        // Validate that return quantity does not exceed returnable quantity
        for (const item of returnItems) {
            if (item.max_quantity !== undefined && item.quantity > item.max_quantity) {
                toast.error(`Return quantity for "${item.item_name}" (${item.quantity}) cannot exceed returnable quantity (${item.max_quantity})`);
                return;
            }
            if (item.quantity <= 0) {
                toast.error(`Return quantity for "${item.item_name}" must be greater than 0`);
                return;
            }
        }

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/material-returns', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, items: returnItems })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to save");

            toast.success("Material Return Saved!");
            setSavedId(data.id);
            setViewerOpen(true);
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
                    <button onClick={() => navigate('/sales/material-returns')} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}>
                        <FiArrowLeft size={24} className={isDark ? 'text-white' : 'text-gray-900'} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>Material Return</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700">
                        <FiSave /> {loading ? 'Saving...' : 'Save Return'}
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border mb-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                    <select 
                        value={String(formData.customer_id)} 
                        disabled 
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800/60 border-gray-700 text-gray-300' : 'bg-gray-50 border-gray-300 text-gray-700'} cursor-not-allowed`}
                    >
                        <option value="">Select Customer</option>
                        {customers.map(c => (
                            <option key={c.id} value={c.id}>
                                {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Delivery Order (D/O No)</label>
                    <select 
                        value={String(formData.do_id)} 
                        onChange={e => {
                            const selectedDoId = e.target.value;
                            setFormData(prev => ({ ...prev, do_id: selectedDoId }));
                            loadDOItems(selectedDoId);
                        }} 
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Delivery Order</option>
                        {deliveryOrders.map(d => (
                            <option key={d.id} value={d.id}>
                                {d.do_number} {d.warehouse_code ? `(${d.warehouse_code})` : ''} {d.do_date ? `- ${d.do_date}` : ''}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Return Date</label>
                    <input 
                        type="date" 
                        value={formData.return_date} 
                        onChange={e => setFormData({ ...formData, return_date: e.target.value })} 
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Return To Location (Warehouse)</label>
                    <select 
                        value={String(formData.warehouse_id)} 
                        onChange={e => setFormData({ ...formData, warehouse_id: e.target.value })} 
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Receiving Warehouse</option>
                        {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name} ({w.warehouse_code})</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Remarks</label>
                    <input 
                        type="text" 
                        value={formData.remarks} 
                        onChange={e => setFormData({ ...formData, remarks: e.target.value })} 
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`} 
                        placeholder="Reason for return..." 
                    />
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Return Items</h3>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2.5">Item</th>
                            <th className="py-2.5 w-28 text-center">Invoiced Qty</th>
                            <th className="py-2.5 w-28 text-center">Returnable Qty</th>
                            <th className="py-2.5 w-32 text-center">Return Qty</th>
                            <th className="py-2.5">Reason</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((it, idx) => (
                            <tr key={idx} className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <td className={`py-2.5 ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>{it.item_name}</td>
                                <td className={`py-2.5 text-center font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                    {it.invoiced_qty !== undefined ? it.invoiced_qty : '-'} {it.uom}
                                </td>
                                <td className={`py-2.5 text-center font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                                    {it.max_quantity !== undefined ? it.max_quantity : '-'} {it.uom}
                                </td>
                                <td className="py-2.5 text-center">
                                     <input 
                                         type="number" 
                                         min="0" 
                                         max={it.max_quantity}
                                         onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                                         value={it.quantity} 
                                         onFocus={(e) => e.target.select()}
                                         onChange={e => {
                                             const newItems = [...items];
                                             if (e.target.value === '') {
                                                 newItems[idx].quantity = '' as any;
                                             } else {
                                                 const val = Math.max(0, Number(e.target.value));
                                                 const maxAllowed = it.max_quantity !== undefined ? it.max_quantity : val;
                                                 if (val > maxAllowed) {
                                                     toast.error(`Return quantity cannot exceed returnable quantity (${maxAllowed})`);
                                                     newItems[idx].quantity = maxAllowed;
                                                 } else {
                                                     newItems[idx].quantity = val;
                                                 }
                                             }
                                             setItems(newItems);
                                         }} 
                                         className={`w-24 p-1.5 border rounded text-center font-semibold ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                    />
                                </td>
                                <td className="py-2.5">
                                    <input 
                                        type="text" 
                                        value={it.reason} 
                                        onChange={e => {
                                            const newItems = [...items];
                                            newItems[idx].reason = e.target.value;
                                            setItems(newItems);
                                        }} 
                                        className={`w-full p-1.5 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`} 
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {viewerOpen && savedId && (
                <DocumentViewerModal isOpen={viewerOpen} onClose={() => { setViewerOpen(false); navigate('/sales/material-returns'); }} docType="Material Return" docId={savedId} />
            )}
        </div>
    );
};

export default MaterialReturn;


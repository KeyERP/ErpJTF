import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiArrowLeft } from 'react-icons/fi';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import { useAuth } from '@/contexts/AuthContext';

interface SOItem {
    item_id: number;
    item_name: string;
    quantity: number;
    uom: string;
}

const fmtDate = (value?: string): string => {
    if (!value) return 'N/A';
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('en-GB'); // DD/MM/YYYY
};

const SalesOrderCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const queryInvoiceId = searchParams.get('invoice_id') || searchParams.get('invoiceId');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [savedSoId, setSavedSoId] = useState<number | string | null>(null);

    const [formData, setFormData] = useState({
        invoice_id: '' as string | number,
        customer_id: '' as string | number,
        so_date: new Date().toISOString().split('T')[0],
        receiver_name: '',
        delivery_place: '',
        delivery_address: '',
        delivery_date: new Date().toISOString().split('T')[0],
        remarks: ''
    });

    const [customerInfo, setCustomerInfo] = useState({
        name: '',
        address: '',
        email: '',
        phone: '',
        tin: ''
    });

    const [items, setItems] = useState<SOItem[]>([]);

    useEffect(() => {
        const fetchInvoices = async () => {
            try {
                const res = await authenticatedFetch('/api/sales/invoices');
                if (res.ok) {
                    const data = await res.json();
                    setInvoices(data.data || data || []);
                }
            } catch (err) {
                toast.error("Failed to load invoices list");
            }
        };
        fetchInvoices();
    }, []);

    const loadInvoiceData = async (invoiceId: string | number) => {
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${invoiceId}`);
            if (res.ok) {
                const result = await res.json();
                const invData = result.data || result;
                
                setFormData(prev => ({
                    ...prev,
                    invoice_id: invData.id,
                    customer_id: invData.customer_id,
                    remarks: `Generated from Invoice #${invData.invoice_number}`
                }));

                const orderItems: SOItem[] = (invData.items || []).map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name || `Item #${it.item_id}`,
                    quantity: Number(it.quantity) || 0,
                    uom: it.uom || 'Pcs'
                }));
                setItems(orderItems);

                // Fetch customer details
                if (invData.customer_id) {
                    const custRes = await authenticatedFetch(`/api/master/customers/${invData.customer_id}`);
                    if (custRes.ok) {
                        const custPayload = await custRes.json();
                        const cust = custPayload.data || custPayload;
                        
                        const addressStr = [cust.customer_address_line1, cust.customer_address_line2]
                            .filter(Boolean)
                            .join(', ');
                        
                        setCustomerInfo({
                            name: cust.customer_name || 'N/A',
                            address: addressStr || 'N/A',
                            email: cust.customer_email || 'N/A',
                            phone: cust.customer_mobile_number || cust.customer_fixed_phone_number || 'N/A',
                            tin: cust.tin_number || 'N/A'
                        });

                        // Default delivery address to customer address
                        setFormData(prev => ({
                            ...prev,
                            delivery_address: addressStr || ''
                        }));
                    }
                }
                toast.success(`Loaded items from Invoice ${invData.invoice_number}`);
            }
        } catch (err) {
            toast.error("Failed to load invoice items");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (queryInvoiceId && invoices.length > 0) {
            const parsedId = Number(queryInvoiceId);
            if (!isNaN(parsedId)) {
                setFormData(prev => ({ ...prev, invoice_id: parsedId }));
                loadInvoiceData(parsedId);
            }
        }
    }, [queryInvoiceId, invoices]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.invoice_id) {
            toast.error("Please select a reference invoice");
            return;
        }
        if (items.length === 0) {
            toast.error("No items found to generate sales order");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items
            };

            const res = await authenticatedFetch('/api/sales/sales-orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await res.json();
            if (!res.ok) {
                throw new Error(result.message || "Failed to create sales order");
            }

            toast.success("Sales Order created successfully!");
            const savedId = result.data?.id || result.id || result.data?.insertId;
            setSavedSoId(savedId);
            setViewerOpen(true);
        } catch (err: any) {
            toast.error(err.message || "An error occurred");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate('/sales/sales-orders')} 
                        className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors`}
                        title="Back to Sales Orders"
                    >
                        <FiArrowLeft className={`w-6 h-6 ${theme.textSecondary}`} />
                    </button>
                    <div>
                        <h2 className={`text-2xl font-bold ${theme.headingText}`}>New Sales Order</h2>
                        <p className={`text-sm ${theme.textSecondary}`}>Generate a sales order based on an invoice reference.</p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Reference invoice selector */}
                <div className={`p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100'}`}>
                    <h3 className="text-lg font-bold mb-4">Invoice Reference</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Select Reference Invoice</label>
                            <select
                                value={String(formData.invoice_id)}
                                onChange={e => {
                                    if (e.target.value) {
                                        loadInvoiceData(e.target.value);
                                    } else {
                                        setFormData(prev => ({ ...prev, invoice_id: '', customer_id: '' }));
                                        setItems([]);
                                        setCustomerInfo({ name: '', address: '', email: '', phone: '', tin: '' });
                                    }
                                }}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                            >
                                <option value="">-- Choose Invoice --</option>
                                {invoices.map(inv => (
                                    <option key={inv.id} value={inv.id}>
                                        {inv.invoice_number} - {inv.customer_name} ({fmtDate(inv.invoice_date)})
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Sales Order Date</label>
                            <input
                                type="date"
                                value={formData.so_date}
                                onChange={e => setFormData({ ...formData, so_date: e.target.value })}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                            />
                        </div>
                    </div>
                </div>

                {/* Customer Details Display */}
                {formData.customer_id && (
                    <div className={`p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100'}`}>
                        <h3 className="text-lg font-bold mb-4 text-blue-500">Customer Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div>
                                <p className="text-xs uppercase font-bold text-gray-400">Name</p>
                                <p className="font-semibold">{customerInfo.name}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase font-bold text-gray-400">Address</p>
                                <p className="font-semibold text-sm">{customerInfo.address}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase font-bold text-gray-400">Email / Tel No</p>
                                <p className="font-semibold text-sm">{customerInfo.email} / {customerInfo.phone}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase font-bold text-gray-400">TIN Number</p>
                                <p className="font-semibold">{customerInfo.tin}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Delivery Information inputs */}
                <div className={`p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100'}`}>
                    <h3 className="text-lg font-bold mb-4">Delivery Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Receiver Name</label>
                            <input
                                type="text"
                                value={formData.receiver_name}
                                onChange={e => setFormData({ ...formData, receiver_name: e.target.value })}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                placeholder="Name of person receiving shipment"
                                required
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Place of Delivery</label>
                            <input
                                type="text"
                                value={formData.delivery_place}
                                onChange={e => setFormData({ ...formData, delivery_place: e.target.value })}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                placeholder="e.g. Colombo Warehouse"
                                required
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Address of Delivery</label>
                            <textarea
                                value={formData.delivery_address}
                                onChange={e => setFormData({ ...formData, delivery_address: e.target.value })}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                placeholder="Full street address for shipment delivery"
                                rows={2}
                                required
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Delivery Date</label>
                            <input
                                type="date"
                                value={formData.delivery_date}
                                onChange={e => setFormData({ ...formData, delivery_date: e.target.value })}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                required
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Remarks</label>
                            <input
                                type="text"
                                value={formData.remarks}
                                onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                                className={`w-full p-2.5 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                placeholder="Additional notes..."
                            />
                        </div>
                    </div>
                </div>

                {/* Line Items Table */}
                {items.length > 0 && (
                    <div className={`p-6 rounded-xl border shadow-sm ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                        <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Line Items</h3>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className={`border-b text-sm font-semibold ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                                        <th className="py-3 px-4 w-12">No.</th>
                                        <th className="py-3 px-4">Item Description</th>
                                        <th className="py-3 px-4 w-32">UOM</th>
                                        <th className="py-3 px-4 w-40 text-right">Order Quantity</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item, idx) => (
                                        <tr key={idx} className={`border-b ${isDark ? 'border-gray-800 hover:bg-gray-800/20' : 'border-gray-100 hover:bg-gray-50'}`}>
                                            <td className="py-3 px-4 text-sm font-medium">{idx + 1}</td>
                                            <td className="py-3 px-4 text-sm">{item.item_name}</td>
                                            <td className="py-3 px-4 text-sm">{item.uom}</td>
                                            <td className="py-3 px-4 text-sm text-right font-bold text-blue-600">{item.quantity.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => navigate('/sales/sales-orders')}
                        className={`px-6 py-3 rounded-xl font-bold text-sm border transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-750' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 active:scale-95"
                    >
                        <FiSave /> {loading ? 'Saving...' : 'Save Sales Order'}
                    </button>
                </div>
            </form>

            {/* Document Viewer Modal for Print */}
            {viewerOpen && savedSoId && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => {
                        setViewerOpen(false);
                        const targetId = savedSoId;
                        setSavedSoId(null);
                        navigate(`/sales/sales-orders?highlight=${targetId}`);
                    }}
                    docType="Sales Order"
                    docId={savedSoId}
                />
            )}
        </div>
    );
};

export default SalesOrderCreate;

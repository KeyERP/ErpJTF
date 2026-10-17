import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiSave, FiPlus, FiTrash2, FiLayers } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapCustomersToOptions, mapInvoicesToOptions } from '../../utils/selectHelpers';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import { formatDate } from '@/utils/dateUtils';

interface ReferenceDoc {
    id: number;
    doc_number: string;
    doc_type: string;
    doc_date: string;
}

interface ItemRow {
    item_id: number;
    item_name: string;
    doc_quantity: number;
    quantity: number; // returned/cancelled qty
    uom: string;
    price: number;
    sales_value: number;
    vat: number;
    total: number;
    selected: boolean;
}


const CreditNoteCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const { formatMoney } = useCurrency();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [otherInvoices, setOtherInvoices] = useState<any[]>([]);
    const [refDocs, setRefDocs] = useState<ReferenceDoc[]>([]);
    const [items, setItems] = useState<ItemRow[]>([]);

    const [selectedCustomerId, setSelectedCustomerId] = useState<string | number>('');
    const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | number>('');
    const [referenceType, setReferenceType] = useState<string>('Material Return');
    const [selectedRefDocId, setSelectedRefDocId] = useState<string | number>('');
    
    // Credit Note Meta
    const [creditNoteDate, setCreditNoteDate] = useState(new Date().toISOString().split('T')[0]);
    const [handChitDate, setHandChitDate] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'Refund' | 'Less Invoice'>('Refund');
    const [targetInvoiceNo, setTargetInvoiceNo] = useState<string>('');
    const [remarks, setRemarks] = useState('');
    const [approvedBy, setApprovedBy] = useState('');

    // Modal Viewer
    const [viewerOpen, setViewerOpen] = useState(false);
    const [savedId, setSavedId] = useState<number | string | null>(null);

    // Fetch initial masters
    useEffect(() => {
        authenticatedFetch('/api/master/customers')
            .then(res => res.json())
            .then(data => setCustomers(Array.isArray(data) ? data : data.data || []));
    }, []);

    // Load originating invoices when customer changes
    useEffect(() => {
        if (!selectedCustomerId) {
            setInvoices([]);
            return;
        }
        const invUrl = isAgent ? `/api/sales/invoices?agent_id=${user?.agent_id || user?.id}` : '/api/sales/invoices';
        authenticatedFetch(invUrl)
            .then(res => res.json())
            .then(data => {
                const list = data.data || [];
                // Filter invoices belonging to selected customer
                const filtered = list.filter((inv: any) => String(inv.customer_id) === String(selectedCustomerId));
                setInvoices(filtered);
            });
    }, [selectedCustomerId, isAgent, user]);

    // Load available reference documents when invoice changes
    useEffect(() => {
        if (!selectedInvoiceId) {
            setRefDocs([]);
            return;
        }
        authenticatedFetch(`/api/sales/credit-notes/reference-docs?invoice_id=${selectedInvoiceId}`)
            .then(res => res.json())
            .then(data => {
                if (data.ok) {
                    setRefDocs(data.data);
                } else {
                    toast.error(data.message || "Failed to load reference documents");
                }
            });
    }, [selectedInvoiceId]);

    // Load other outstanding invoices for "Less Invoice" feature
    useEffect(() => {
        if (!selectedCustomerId || paymentMethod !== 'Less Invoice') {
            setOtherInvoices([]);
            return;
        }
        const invUrl = isAgent ? `/api/sales/invoices?agent_id=${user?.agent_id || user?.id}` : '/api/sales/invoices';
        authenticatedFetch(invUrl)
            .then(res => res.json())
            .then(data => {
                const list = data.data || [];
                // Filter invoices that are not the originating invoice, belong to this customer, and have remaining balances
                const filtered = list.filter((inv: any) => 
                    String(inv.customer_id) === String(selectedCustomerId) && 
                    String(inv.id) !== String(selectedInvoiceId)
                );
                setOtherInvoices(filtered);
            });
    }, [selectedCustomerId, selectedInvoiceId, paymentMethod, isAgent, user]);

    // Load items when reference document changes
    const handleRefDocChange = (docId: string | number) => {
        setSelectedRefDocId(docId);
        if (!docId) {
            setItems([]);
            return;
        }
        const doc = refDocs.find(d => String(d.id) === String(docId));
        if (!doc) return;

        authenticatedFetch(`/api/sales/credit-notes/reference-items?type=${doc.doc_type}&id=${docId}`)
            .then(res => res.json())
            .then(data => {
                if (data.ok) {
                    const mapped: ItemRow[] = data.data.map((item: any) => {
                        const q = Math.round(Number(item.quantity) || 0);
                        const p = Number(item.price) || 0;
                        const sales_val = q * p;
                        const vat = sales_val * 0.18; // 18% VAT
                        return {
                            item_id: item.item_id,
                            item_name: item.item_name,
                            doc_quantity: q,
                            quantity: q,
                            uom: item.uom,
                            price: p,
                            sales_value: sales_val,
                            vat: vat,
                            total: sales_val + vat,
                            selected: true
                        };
                    });
                    setItems(mapped);
                } else {
                    toast.error(data.message || "Failed to load reference items");
                }
            });
    };

    const handleToggleSelect = (index: number) => {
        const updated = [...items];
        updated[index].selected = !updated[index].selected;
        setItems(updated);
    };

    const handleQuantityChange = (index: number, val: number) => {
        const updated = [...items];
        const row = updated[index];
        row.quantity = Math.min(row.doc_quantity, Math.max(0, Math.round(val)));
        row.sales_value = row.quantity * row.price;
        row.vat = row.sales_value * 0.18;
        row.total = row.sales_value + row.vat;
        setItems(updated);
    };

    // Calculations
    const selectedItems = items.filter(it => it.selected);
    const totalSalesValue = selectedItems.reduce((sum, item) => sum + item.sales_value, 0);
    const totalVat = selectedItems.reduce((sum, item) => sum + item.vat, 0);
    const grandTotal = selectedItems.reduce((sum, item) => sum + item.total, 0);


    const handleSave = async () => {
        if (!selectedCustomerId) return toast.error("Customer is required");
        if (!selectedInvoiceId) return toast.error("Originating invoice is required");
        if (!selectedRefDocId) return toast.error("Reference document is required");
        if (paymentMethod === 'Less Invoice' && !targetInvoiceNo) {
            return toast.error("Please select a target invoice for Less Invoice option");
        }

        const validItems = items.filter(it => it.selected && it.quantity > 0);
        if (validItems.length === 0) {
            return toast.error("Please select at least one item with quantity > 0 to credit");
        }

        const refDoc = refDocs.find(d => String(d.id) === String(selectedRefDocId));

        const payload = {
            customer_id: selectedCustomerId,
            linked_invoice_id: selectedInvoiceId,
            credit_note_type: paymentMethod === 'Refund' ? 'Refund' : 'Remaining Balance',
            reference_no: refDoc?.doc_number,
            reference_type: refDoc?.doc_type,
            return_id: refDoc?.doc_type === 'Material Return' ? selectedRefDocId : null,
            grand_total: grandTotal,
            hand_chit_date: handChitDate || null,
            less_invoice_no: paymentMethod === 'Less Invoice' ? targetInvoiceNo : null,
            remarks: remarks,
            credit_note_date: creditNoteDate,
            approved_by: approvedBy || null,
            items: validItems.map(it => ({
                ...it,
                quantity: Math.round(Number(it.quantity) || 0)
            }))
        };


        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/credit-notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to create Credit Note");

            toast.success("Credit Note Issued Successfully!");
            setSavedId(resData.id);
            setViewerOpen(true);
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Filter reference docs based on selected Reference Type
    const filteredRefDocs = refDocs.filter(d => d.doc_type === referenceType);

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg} ${theme.textPrimary}`}>
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/sales/credit-notes')} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}>
                        <FiArrowLeft size={24} className={isDark ? 'text-white' : 'text-gray-900'} />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className={`text-2xl font-bold ${theme.headingText}`}>
                                {isAgent ? `New Credit Note - ${user?.name || 'Agent'}` : 'New Credit Note'}
                            </h1>
                            {isAgent && (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                    Dedicated Agent View
                                </span>
                            )}
                        </div>
                        {isAgent && (
                            <p className={`text-xs ${theme.textSecondary} mt-0.5`}>
                                Create and link credit notes against your customer invoices and returned goods.
                            </p>
                        )}
                    </div>
                </div>
                <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow shadow-indigo-500/50">
                    <FiSave /> {loading ? 'Saving...' : 'Save Credit Note'}
                </button>
            </div>

            {/* Meta Section */}
            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-4 gap-6 border mb-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className="block text-sm font-medium mb-1">Customer</label>
                    <SearchableSelect
                        options={mapCustomersToOptions(customers)}
                        value={String(selectedCustomerId)}
                        onChange={(val) => {
                            setSelectedCustomerId(val);
                            setSelectedInvoiceId('');
                            setSelectedRefDocId('');
                            setItems([]);
                        }}
                        isDark={isDark}
                        placeholder="Select Customer..."
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Originating Invoice</label>
                    <SearchableSelect
                        options={mapInvoicesToOptions(invoices)}
                        value={String(selectedInvoiceId)}
                        onChange={(val) => {
                            setSelectedInvoiceId(val);
                            setSelectedRefDocId('');
                            setItems([]);
                        }}
                        disabled={!selectedCustomerId}
                        isDark={isDark}
                        placeholder="Select Invoice..."
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Reference Type</label>
                    <select 
                        value={referenceType} 
                        onChange={e => {
                            setReferenceType(e.target.value);
                            setSelectedRefDocId('');
                            setItems([]);
                        }}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="Material Return">Material Return (MRS)</option>
                        <option value="Delivery Order">Delivery Order (DO)</option>
                        <option value="Balance Order">Balance Order (BO)</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Reference Document</label>
                    <select 
                        value={String(selectedRefDocId)} 
                        onChange={e => handleRefDocChange(e.target.value)}
                        disabled={!selectedInvoiceId}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                    >
                        <option value="">Select Ref Doc</option>
                        {filteredRefDocs.map(doc => (
                            <option key={doc.id} value={doc.id}>
                                {doc.doc_number} ({formatDate(doc.doc_date)})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Details Section */}
            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-4 gap-6 border mb-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className="block text-sm font-medium mb-1">Credit Note Date</label>
                    <input type="date" value={creditNoteDate} onChange={e => setCreditNoteDate(e.target.value)} className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Hand Chit Date</label>
                    <input type="date" value={handChitDate} onChange={e => setHandChitDate(e.target.value)} className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                </div>

                <div>
                    <label className="block text-sm font-medium mb-1">Deduction Method</label>
                    <select 
                        value={paymentMethod} 
                        onChange={e => {
                            setPaymentMethod(e.target.value as any);
                            setTargetInvoiceNo('');
                        }} 
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="Refund">Refund (Cash/Cheque)</option>
                        <option value="Less Invoice">Less / Apply to Invoice</option>
                    </select>
                </div>
                {paymentMethod === 'Less Invoice' && (
                    <div>
                        <label className="block text-sm font-medium mb-1">Select Invoice</label>
                        <select 
                            value={targetInvoiceNo} 
                            onChange={e => setTargetInvoiceNo(e.target.value)} 
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Invoice</option>
                            {otherInvoices.map(inv => (
                                <option key={inv.id} value={inv.invoice_number}>
                                    {inv.invoice_number} (LKR {Number(inv.grand_total).toFixed(2)})
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Items Grid */}
            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mb-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className="text-lg font-semibold mb-4">Credited Items</h3>
                {items.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 flex flex-col items-center justify-center gap-2">
                        <FiLayers size={36} />
                        <span>Select a reference document to load items</span>
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b text-sm font-semibold">
                                <th className="py-3 px-2 w-10">Select</th>
                                <th className="py-3">No.</th>
                                <th className="py-3">Item</th>
                                <th className="py-3">Ref Qty</th>
                                <th className="py-3 w-32">Credit Qty</th>
                                <th className="py-3">UOM</th>
                                <th className="py-3 text-right">Unit Rate</th>
                                <th className="py-3 text-right">Sales Value</th>
                                <th className="py-3 text-right">VAT (18%)</th>
                                <th className="py-3 text-right">Total Sales</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((it, idx) => (
                                <tr key={idx} className={`border-b text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${!it.selected ? 'opacity-50' : ''}`}>
                                    <td className="py-3 px-2">
                                        <input 
                                            type="checkbox" 
                                            checked={it.selected} 
                                            onChange={() => handleToggleSelect(idx)}
                                            className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                                        />
                                    </td>
                                    <td className="py-3">{idx + 1}</td>
                                    <td className="py-3 font-medium">{it.item_name}</td>
                                    <td className="py-3">{it.doc_quantity}</td>
                                    <td className="py-3">
                                        <input 
                                            type="number" 
                                            min="0" 
                                            step="1"
                                            max={it.doc_quantity}
                                            value={it.quantity} 
                                            disabled={!it.selected}
                                            onChange={e => handleQuantityChange(idx, Number(e.target.value))} 
                                            className={`w-24 p-1 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`} 
                                        />
                                    </td>
                                    <td className="py-3">{it.uom}</td>
                                    <td className="py-3 text-right">{formatMoney(it.price)}</td>
                                    <td className="py-3 text-right">{formatMoney(it.sales_value)}</td>
                                    <td className="py-3 text-right">{formatMoney(it.vat)}</td>
                                    <td className="py-3 text-right font-semibold">{formatMoney(it.total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                )}

                {/* Summary Panel */}
                {items.length > 0 && (
                    <div className="mt-6 flex justify-end">
                        <div className="w-80 space-y-2 border-t pt-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Sub Total (Sales Value)</span>
                                <span>{formatMoney(totalSalesValue)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">VAT (18%)</span>
                                <span>{formatMoney(totalVat)}</span>
                            </div>
                            <div className="flex justify-between text-lg font-bold border-t pt-2">
                                <span>Grand Total</span>
                                <span className="text-indigo-600">{formatMoney(grandTotal)}</span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Workflow Approvals */}
            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-2 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className="block text-sm font-medium mb-1">Approved By</label>
                    <input type="text" value={approvedBy} onChange={e => setApprovedBy(e.target.value)} className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="Approving officer's name..." />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Remarks</label>
                    <textarea value={remarks} onChange={e => setRemarks(e.target.value)} rows={2} className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="Add additional comments..."></textarea>
                </div>

            </div>

            {viewerOpen && savedId && (
                <DocumentViewerModal isOpen={viewerOpen} onClose={() => { setViewerOpen(false); navigate(`/sales/credit-notes?highlight=${savedId}`); }} docType="Credit Note" docId={savedId} />
            )}
        </div>
    );
};

export default CreditNoteCreate;

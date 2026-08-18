import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiPlus, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import { addStandardHeader } from '@/utils/pdfHeader';
import { generatePrePrintedDeliveryOrder } from '@/utils/generatePrePrintedDeliveryOrder';
import { generateDotMatrixDeliveryOrder } from '@/utils/generateDotMatrixDeliveryOrder';
import { formatDate } from '@/utils/dateUtils';
import { useAuth } from '@/contexts/AuthContext';

interface DOItem {
    id?: number;
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
    invoice_item_id?: number; // linked invoice line
    balance_order_item_id?: number; // linked balance order line
    pending_qty?: number;     // for UI validation
}

const MEASURING_UNITS = ["Pcs", "Nos", "Kg", "Grams", "Box", "Packet", "Meter", "Feet", "Ltr", "Ml", "Each", "Set"];

const DeliveryOrder: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [savedDoId, setSavedDoId] = useState<number | string | null>(null);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [balanceOrders, setBalanceOrders] = useState<any[]>([]);
    const [demandRequests, setDemandRequests] = useState<any[]>([]);
    const [demandRequestItems, setDemandRequestItems] = useState<any[]>([]);
    const [boToPrint, setBoToPrint] = useState<{ id: string | number; number: string } | null>(null);
    const [warehouseStocks, setWarehouseStocks] = useState<Record<number, number>>({});


    const [printFormat, setPrintFormat] = useState<'design' | 'preprinted' | 'dotmatrix'>('design');

    const [formData, setFormData] = useState({
        customer_id: '' as string | number,
        warehouse_id: '' as string | number,
        invoice_id: '' as string | number,
        dispatch_note_id: '' as string | number,
        balance_order_id: '' as string | number,
        demand_request_id: '' as string | number,
        do_date: new Date().toISOString().split('T')[0],
        do_number: '',
        ref_number: '',
        remarks: '',
        status: 1,
        vehicle_number: '',
        receiver_name: '',
        nic_no: '',
        bo_number: ''
    });

    const [items, setItems] = useState<DOItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '' }
    ]);

    const [dispatchNotes, setDispatchNotes] = useState<any[]>([]);

    const fetchWarehouseStock = async (warehouseId: string | number) => {
        if (!warehouseId) {
            setWarehouseStocks({});
            return;
        }
        try {
            const res = await authenticatedFetch(`/api/inventory/balances?warehouse_id=${warehouseId}`);
            if (res.ok) {
                const data = await res.json();
                const stocks: Record<number, number> = {};
                if (data.success && Array.isArray(data.data)) {
                    data.data.forEach((row: any) => {
                        stocks[row.item_id] = parseFloat(row.qty_on_hand || 0);
                    });
                }
                setWarehouseStocks(stocks);
            }
        } catch (err) {
            console.error("Failed to load warehouse stock balances", err);
        }
    };

    useEffect(() => {
        fetchWarehouseStock(formData.warehouse_id);
    }, [formData.warehouse_id, items.length]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [custRes, stockRes, whRes, invRes, dnRes] = await Promise.all([
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/sales/invoices'),
                    authenticatedFetch('/api/sales/dispatch-notes')
                ]);

                if (custRes.ok) setCustomers((await custRes.json()).data || []);
                if (stockRes.ok) setStockItems((await stockRes.json()).data || []);
                if (whRes.ok) setWarehouses((await whRes.json()).data || []);
                if (invRes.ok) setInvoices((await invRes.json()).data || []);
                if (dnRes.ok) setDispatchNotes((await dnRes.json()).data || []);
                const boRes = await authenticatedFetch('/api/sales/balance-orders');
                if (boRes.ok) setBalanceOrders((await boRes.json()).data || []);
                const drRes = await authenticatedFetch('/api/demand-distribution/requests/approved');
                if (drRes.ok) setDemandRequests((await drRes.json()).data || []);
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    // Load from Invoice
    const loadInvoiceData = async (invoiceId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/pending/${invoiceId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id,
                    invoice_id: data.id,
                    dispatch_note_id: '',
                    ref_number: `INV: ${data.invoice_number}`
                }));

                const pendingItems: DOItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    quantity: Math.round(Number(it.pending_qty) || 0),
                    uom: it.uom,
                    invoice_item_id: it.id,
                    pending_qty: Math.round(Number(it.pending_qty) || 0)
                }));
                setItems(pendingItems);
                toast.success("Loaded pending items from Invoice");
            }
        } catch (err) {
            toast.error("Failed to load invoice items");
        }
    };

    // Load from Dispatch Note
    const loadDNData = async (dnId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/dispatch-notes/${dnId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    invoice_id: '',
                    dispatch_note_id: data.id,
                    warehouse_id: data.warehouse_id || prev.warehouse_id,
                    ref_number: `DN: ${data.dn_number}`
                }));

                const pendingItems: DOItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    quantity: Math.round(Number(it.pending_qty) || 0),
                    uom: it.uom,
                    dispatch_note_item_id: it.id,
                    pending_qty: Math.round(Number(it.pending_qty) || 0)
                }));
                setItems(pendingItems);
                toast.success("Loaded pending items from Dispatch Note");
            }
        } catch (err) {
            toast.error("Failed to load dispatch note items");
        }
    };

    // Load from Balance Order
    const loadBOData = async (boId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/balance-orders/pending/${boId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || '',
                    invoice_id: data.invoice_id || '',
                    dispatch_note_id: '',
                    balance_order_id: data.id,
                    ref_number: `BO: ${data.bo_number}`
                }));

                const pendingItems: DOItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    quantity: Math.round(Number(it.pending_qty) || 0),
                    uom: it.uom,
                    balance_order_item_id: it.id,
                    pending_qty: Math.round(Number(it.pending_qty) || 0)
                }));
                setItems(pendingItems);
                toast.success("Loaded pending items from Balance Order");
            }
        } catch (err) {
            toast.error("Failed to load balance order items");
        }
    };

    // Load from Demand Request
    const loadDemandRequestData = async (dreqId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/demand-distribution/requests/${dreqId}`);
            if (res.ok) {
                const resp = await res.json();
                const data = resp.data;
                const itemsList = data.items || [];
                setDemandRequestItems(itemsList);

                const firstWarehouseId = itemsList.length > 0 ? itemsList[0].warehouse_id : '';

                setFormData(prev => ({
                    ...prev,
                    invoice_id: '',
                    dispatch_note_id: '',
                    balance_order_id: '',
                    demand_request_id: data.id,
                    ref_number: `DREQ: ${data.request_number}`,
                    warehouse_id: firstWarehouseId || '',
                    receiver_name: data.agent_name || '',
                    nic_no: data.agent_nic || '',
                    vehicle_number: data.agent_vehicle || ''
                }));

                toast.success(`Loaded items from Demand Request ${data.request_number}`);
            }
        } catch (err) {
            toast.error("Failed to load demand request items");
        }
    };

    useEffect(() => {
        if (formData.demand_request_id && demandRequestItems.length > 0) {
            const whId = formData.warehouse_id;
            const filtered = demandRequestItems.filter(it => !whId || Number(it.warehouse_id) === Number(whId));
            const loaded = filtered.map((it: any) => ({
                item_id: it.item_id,
                item_name: it.item_name || it.item_description || it.stock_number,
                quantity: Math.round(parseFloat(it.quantity) || 0),
                uom: it.uom || '',
                pending_qty: Math.round(parseFloat(it.quantity) || 0)
            }));
            setItems(loaded.length ? loaded : [{ item_id: '', item_name: '', quantity: 1, uom: '' }]);
        }
    }, [formData.warehouse_id, demandRequestItems]);

    useEffect(() => {
        const invoiceId = searchParams.get('invoice_id');
        const dnId = searchParams.get('dn_id');
        const boId = searchParams.get('bo_id');
        const dreqId = searchParams.get('demand_request_id');
        if (dreqId) loadDemandRequestData(dreqId);
        else if (invoiceId) loadInvoiceData(invoiceId);
        else if (dnId) loadDNData(dnId);
        else if (boId) loadBOData(boId);
    }, [searchParams]);

    const handleItemChange = (index: number, field: keyof DOItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
            }
        } else if (field === 'quantity') {
            item.quantity = Math.max(0, Math.round(Number(value) || 0));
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

    const handleSave = async () => {
        if (!formData.customer_id) {
            toast.error("Please select a customer");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: items.filter(i => i.item_id).map(i => ({
                    ...i,
                    quantity: Math.round(Number(i.quantity) || 0)
                }))
            };

            const url = editId ? `/api/sales/delivery-orders/${editId}` : '/api/sales/delivery-orders';
            const method = editId ? 'PUT' : 'POST';

            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to save");

            toast.success("Delivery Order Saved Successfully");

            if (!editId && resData.id) {
                setSavedDoId(resData.id);
                // If BO was created, set it to print
                if (resData.bo_id) {
                    setBoToPrint({ id: resData.bo_id, number: resData.bo_number });
                }
                setViewerOpen(true);
                setFormData(prev => ({ ...prev, do_number: resData.do_number || 'SAVED' }));
            }

        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handlePrint = async () => {
        const cust = customers.find(c => c.id == formData.customer_id);
        const warehouse = warehouses.find(w => w.id == formData.warehouse_id);

        if (printFormat === 'preprinted' || printFormat === 'dotmatrix') {
            const doData = {
                customer_name: cust?.customer_name || "",
                invoice_number: formData.ref_number?.startsWith("INV:") ? formData.ref_number.replace("INV:", "").trim() : "",
                invoice_date: formData.do_date,
                do_number: formData.do_number || "Provisional",
                warehouse_code: warehouse?.warehouse_code || warehouse?.warehouse_name || formData.warehouse_id || "",
                items: items.filter(i => i.item_id).map(item => {
                    const q = Math.round(Number(item.quantity) || 0);
                    return {
                        stock_number: stockItems.find(s => s.id == item.item_id)?.stock_number || "",
                        item_name: item.item_name,
                        uom: item.uom,
                        quantity: q,
                        ordered_qty: q,
                        issued_qty: q,
                    };
                }),
                bo_number: formData.bo_number || "",
                receiver_name: formData.receiver_name || "",
                nic_no: formData.nic_no || "",
                vehicle_number: formData.vehicle_number || "",
                creator_name: user?.name || user?.email || "N/A",
                created_at: new Date().toISOString()
            };

            const doc = printFormat === 'preprinted'
                ? await generatePrePrintedDeliveryOrder(doData)
                : await generateDotMatrixDeliveryOrder(doData);
            doc.save(`DO_${formData.do_number || 'new'}.pdf`);
            return;
        }

        const doc = new jsPDF('p', 'mm', 'a4');

        // Standardized Header with QR
        const startY = await addStandardHeader(doc, {
            docType: 'Delivery Order',
            docNumber: formData.do_number || 'Provisional',
            date: formData.do_date,
            customerName: cust?.customer_name
        });

        doc.setFontSize(10);
        doc.text(`Customer: ${cust?.customer_name || 'N/A'}`, 14, startY);
        doc.text(`Date: ${formatDate(formData.do_date)}`, 14, startY + 5);
        doc.text(`DO #: ${formData.do_number}`, 14, startY + 10);
        doc.text(`Ref #: ${formData.ref_number}`, 14, startY + 15);

        const tableColumn = ["#", "Item Description", "Qty", "Unit"];
        const tableRows = items.filter(i => i.item_id).map((item, idx) => [
            idx + 1,
            item.item_name,
            Math.round(Number(item.quantity) || 0),
            item.uom
        ]);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: startY + 25,
            theme: 'grid',
            styles: { fontSize: 9 },
            headStyles: { fillColor: [29, 78, 216] }
        });

        const finalY = (doc as any).lastAutoTable.finalY || (startY + 25);
        doc.text(`Remarks: ${formData.remarks || '-'}`, 14, finalY + 10);

        doc.text("Received By", 14, finalY + 40);
        doc.line(14, finalY + 42, 60, finalY + 42);

        doc.text("Authorized Signatory", 140, finalY + 40);
        doc.line(140, finalY + 42, 190, finalY + 42);

        doc.save(`DO_${formData.do_number || 'new'}.pdf`);
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}>
                        <FiArrowLeft size={24} className={isDark ? 'text-white' : 'text-gray-900'} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>Delivery Order</h1>
                </div>
                <div className="flex gap-2 items-center">
                    <select
                        value={printFormat}
                        onChange={(e) => setPrintFormat(e.target.value as 'design' | 'preprinted' | 'dotmatrix')}
                        className={`p-2 border rounded-lg font-medium text-sm ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="design">Design DO (A4)</option>
                        <option value="preprinted">Pre-printed DO (Custom)</option>
                        <option value="dotmatrix">Dot-Matrix DO (Plain)</option>
                    </select>
                    <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                        <FiSave /> {loading ? 'Saving...' : 'Save DO'}
                    </button>
                    <button onClick={handlePrint} className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">
                        <FiPrinter /> Print DO
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border mb-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Source Document (Optional)</label>
                    <div className="flex flex-col gap-2">
                        {/* ── Demand Request (primary demand-distribution flow) ── */}
                        <select
                            value={String(formData.demand_request_id)}
                            onChange={e => e.target.value
                                ? loadDemandRequestData(e.target.value)
                                : setFormData({ ...formData, demand_request_id: '', ref_number: '' })}
                            className={`w-full p-2 border rounded-lg font-medium ${isDark ? 'bg-indigo-900/40 border-indigo-700 text-indigo-200' : 'bg-indigo-50 border-indigo-300 text-indigo-900'}`}
                        >
                            <option value="">⚡ Select Demand Request (DREQ)</option>
                            {demandRequests.map(dr => (
                                <option key={dr.id} value={dr.id}>{dr.request_number} — {dr.user_name}</option>
                            ))}
                        </select>
                        <div className={`text-xs text-center font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>— or link another source document —</div>
                        <select
                            value={String(formData.invoice_id)}
                            onChange={e => e.target.value ? loadInvoiceData(e.target.value) : setFormData({ ...formData, invoice_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Invoice</option>
                            {invoices.map(inv => (
                                <option key={inv.id} value={inv.id}>{inv.invoice_number} (Inv)</option>
                            ))}
                        </select>
                        <select
                            value={String(formData.dispatch_note_id)}
                            onChange={e => e.target.value ? loadDNData(e.target.value) : setFormData({ ...formData, dispatch_note_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Dispatch Note</option>
                            {dispatchNotes.map(dn => (
                                <option key={dn.id} value={dn.id}>{dn.dn_number} (DN)</option>
                            ))}
                        </select>
                        <select
                            value={String(formData.balance_order_id)}
                            onChange={e => e.target.value ? loadBOData(e.target.value) : setFormData({ ...formData, balance_order_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Balance Order</option>
                            {balanceOrders.map(bo => (
                                <option key={bo.id} value={bo.id}>{bo.bo_number} (BO)</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                    <select
                        value={String(formData.customer_id)}
                        onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
                        disabled={!!formData.invoice_id || !!formData.balance_order_id}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} ${formData.invoice_id || formData.balance_order_id ? 'opacity-70' : ''}`}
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
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>DO Date</label>
                    <input
                        type="date"
                        value={formData.do_date}
                        onChange={e => setFormData({ ...formData, do_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Dispatch From Warehouse</label>
                    <select
                        value={String(formData.warehouse_id)}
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
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Vehicle Number</label>
                    <input
                        type="text"
                        value={formData.vehicle_number || ''}
                        onChange={e => setFormData({ ...formData, vehicle_number: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        placeholder="e.g. WP-ABC-1234"
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Receiver Name</label>
                    <input
                        type="text"
                        value={formData.receiver_name || ''}
                        onChange={e => setFormData({ ...formData, receiver_name: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        placeholder="e.g. John Doe"
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Receiver NIC</label>
                    <input
                        type="text"
                        value={formData.nic_no || ''}
                        onChange={e => setFormData({ ...formData, nic_no: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        placeholder="e.g. 199012345678"
                    />
                </div>

                <div className="md:col-span-3">
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Remarks</label>
                    <textarea
                        value={formData.remarks}
                        onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        rows={2}
                        placeholder={formData.invoice_id ? "Issuing against Invoice..." : ""}
                    />
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Delivery Items</h3>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2 min-w-[300px]">Item</th>
                            <th className="py-2 w-32">Qty</th>
                            <th className="py-2 w-32">Unit</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <td className="py-2">
                                    <select
                                        value={item.item_id}
                                        disabled={!!formData.invoice_id || !!formData.balance_order_id || !!formData.demand_request_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} ${formData.invoice_id || formData.balance_order_id ? 'opacity-70' : ''}`}
                                    >

                                        <option value="">Select Item</option>
                                        {stockItems.map(s => (
                                            <option key={s.id} value={s.id}>{s.description} ({s.stock_number})</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        max={item.pending_qty}
                                        value={item.quantity}
                                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                    {item.pending_qty !== undefined && (
                                        <div className="text-xs text-blue-500 font-medium ml-1">Pending: {Math.round(Number(item.pending_qty) || 0)}</div>
                                    )}
                                    {item.item_id && (
                                        <div className={`text-xs font-semibold ml-1 mt-0.5 ${(warehouseStocks[item.item_id as number] || 0) > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                            Available: {Math.round(Number(warehouseStocks[item.item_id as number]) || 0)}
                                        </div>
                                    )}
                                  </td>
                                  <td className="py-2">
                                      <select
                                          value={item.uom}
                                          onChange={(e) => handleItemChange(index, 'uom', e.target.value)}
                                          className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                      >
                                          <option value="">Units</option>
                                          {MEASURING_UNITS.map(u => (
                                              <option key={u} value={u}>{u}</option>
                                          ))}
                                      </select>
                                  </td>
                                  <td className="py-2 text-center">
                                      <button type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">
                                          <FiTrash2 />
                                      </button>
                                  </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {(!formData.invoice_id && !formData.balance_order_id && !formData.demand_request_id) && (
                    <button onClick={addItem} className={`mt-4 flex items-center gap-2 font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}>
                        <FiPlus /> Add Item
                    </button>
                )}
            </div>
            {viewerOpen && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => {
                        setViewerOpen(false);
                        // After closing DO viewer, if there is a BO to print, open it!
                        if (boToPrint) {
                            // Give a small delay or use another state to trigger
                            toast.success("Opening Balance Order for printing...");
                        } else {
                            navigate(`/sales/delivery-orders/list?highlight=${savedDoId}`);
                        }
                    }}
                    docType="Delivery Order"
                    docId={savedDoId!}
                />
            )}

            {boToPrint && (
                <DocumentViewerModal
                    isOpen={!!boToPrint}
                    onClose={() => {
                        setBoToPrint(null);
                        navigate(`/sales/delivery-orders/list?highlight=${savedDoId}`);
                    }}
                    docType="Balance Order"
                    docId={boToPrint.id}
                />
            )}
        </div>
    );
};

export default DeliveryOrder;

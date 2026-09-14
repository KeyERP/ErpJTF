import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiPlus, FiTrash2, FiArrowLeft, FiX, FiCheck } from 'react-icons/fi';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import numberToWords from '@/utils/AmountInWords';
import { useAuth } from '@/contexts/AuthContext';
import { generateInvoicePDF, type InvoicePDFData } from '@/utils/generateInvoicePDF';
import { generatePrePrintedInvoice } from '@/utils/generatePrePrintedInvoice';
import { generateDotMatrixInvoice } from '@/utils/generateDotMatrixInvoice';
import { getNextSalesCode, getSalesmanCode } from '@/utils/salesCode';
import { formatDateTime } from '@/utils/dateUtils';
import ConfirmModal from '@/components/ConfirmModal';

import QRCode from 'qrcode';

interface InvoiceItem {
    id?: number; // local temp id or db id
    item_id: number | '';
    item_name: string;
    stock_number?: string;
    quantity: number;
    uom: string;
    price: number;
    original_price?: number;
    discount_percentage: number;
    discount_amount: number;
    total: number;
}

const MEASURING_UNITS = ["Pcs", "Nos", "Kg", "Grams", "Box", "Packet", "Meter", "Feet", "Ltr", "mL", "Each", "Set"];

const InvoiceCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const requestId = searchParams.get('requestId');
    const doIdParam = searchParams.get('do_id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [billTypes, setBillTypes] = useState<any[]>([]);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [savedInvoiceId, setSavedInvoiceId] = useState<number | string | null>(null);
    const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);

    const [availableTaxes, setAvailableTaxes] = useState<any[]>([]);
    const [showTypeModal, setShowTypeModal] = useState(!editId); // Show only for new invoices
    const [printFormat, setPrintFormat] = useState<'design' | 'preprinted' | 'dotmatrix'>('design');

    // Form State
    const [formData, setFormData] = useState({
        customer_id: '' as string | number,
        invoice_date: new Date().toISOString().split('T')[0],
        invoice_number: '', // Backend handles this
        do_id: '' as string | number,
        dispatch_note_id: '' as string | number,
        ref_number: '',
        po_number: '',
        payment_terms: '',
        bill_type_id: '',
        status: 1,
        invoice_type: '' as 'Tax Invoice' | 'Non-Tax Invoice' | 'Agent Invoice' | '',
        include_vat: true,
        discount_amount: 0,
        discount_percentage: 0,
        payment_mode: '',
        place_of_supply: '',
        date_of_delivery: '',
        purchaser_tin: '',
        supplier_tin: '174022291',
        amount_in_words: '',
        sales_code: '',      // auto-generated, see fetchMasters()
        salesman_code: '',   // auto-generated from the logged-in user
        user_id_time: '',   // Admin-editable USER ID & TIME
        // Fields populated from backend when loading an existing invoice
        customer_name: '',
        customer_tin: '',
        customer_address: '',
        customer_email: '',
        customer_tel: '',
        remarks: '',
        creator_name: '',
    });

    const [appliedTaxes, setAppliedTaxes] = useState<any[]>([]);

    const [items, setItems] = useState<InvoiceItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 }
    ]);

    const [dispatchNotes, setDispatchNotes] = useState<any[]>([]);
    const [deliveryOrders, setDeliveryOrders] = useState<any[]>([]);


    // Load Masters
    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [custRes, stockRes, billRes, taxRes, dnRes, doRes, invRes] = await Promise.all([
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/sales/bill-types'),
                    authenticatedFetch('/api/master/tax-creations'),
                    authenticatedFetch('/api/sales/dispatch-notes'),
                    authenticatedFetch('/api/sales/delivery-orders'),
                    authenticatedFetch('/api/sales/invoices')
                ]);


                if (custRes.ok) {
                    const data = await custRes.json();
                    const custList = Array.isArray(data) ? data : data.data || [];
                    setCustomers(custList);
                    setFormData(prev => {
                        if (prev.customer_id && prev.customer_id !== '0' && prev.customer_id !== 0) {
                            const found = custList.find((c: any) => String(c.id) === String(prev.customer_id));
                            if (found) {
                                return {
                                    ...prev,
                                    purchaser_tin: prev.purchaser_tin || found.tin_number || found.customer_vat_number || '',
                                    customer_name: prev.customer_name || found.customer_name || '',
                                    customer_address: prev.customer_address || found.customer_address_line1 || '',
                                    customer_email: prev.customer_email || found.customer_email || found.email || '',
                                    customer_tel: prev.customer_tel || found.customer_mobile_number || found.customer_fixed_phone_number || '',
                                };
                            }
                        }
                        return prev;
                    });
                }
                if (stockRes.ok) {
                    const data = await stockRes.json();
                    setStockItems(Array.isArray(data) ? data : data.data || []);
                }
                if (billRes.ok) {
                    const data = await billRes.json();
                    setBillTypes(Array.isArray(data) ? data : data.data || []);
                }
                if (taxRes.ok) {
                    const data = await taxRes.json();
                    setAvailableTaxes(Array.isArray(data) ? data : data.data || []);
                }
                if (dnRes.ok) {
                    const data = await dnRes.json();
                    setDispatchNotes(Array.isArray(data) ? data : data.data || []);
                }
                if (doRes.ok) {
                    const data = await doRes.json();
                    setDeliveryOrders(Array.isArray(data) ? data : data.data || []);
                }
                if (invRes.ok) {
                    const data = await invRes.json();
                    const invoiceList = Array.isArray(data) ? data : data.data || [];
                    if (!editId) {
                        setFormData(prev => ({
                            ...prev,
                            sales_code: getNextSalesCode(invoiceList),
                            salesman_code: user ? getSalesmanCode(user.id) : prev.salesman_code,
                        }));
                    }
                }
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, [editId, user]);

    // Calculations
    const subTotal = items.reduce((sum, item) => sum + (item.total || 0), 0);

    // VAT Logic (18%) - Excluded for Non-Tax Invoice
    const vatAmount = (formData.invoice_type !== 'Non-Tax Invoice') ? (Math.round(subTotal * 0.18 * 100) / 100) : 0;

    // Net Total = Subtotal + VAT
    const netTotal = subTotal + vatAmount;

    // Discount on Net Total
    const globalDiscount = formData.discount_amount > 0
        ? Number(formData.discount_amount)
        : Number((netTotal * (Number(formData.discount_percentage) || 0) / 100).toFixed(2));

    const discountedNetTotal = Math.max(0, netTotal - globalDiscount);

    // Custom Taxes Logic (calculated on Discounted Net Total)
    const totalCustomTaxes = appliedTaxes.reduce((sum, tax) => sum + Number((discountedNetTotal * (Number(tax.tax_rate) || 0) / 100).toFixed(2)), 0);

    const grandTotal = discountedNetTotal + totalCustomTaxes;

    // Load from Dispatch Note
    const loadDNData = async (dnId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/dispatch-notes/${dnId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    dispatch_note_id: data.id,
                    do_id: '',
                    ref_number: `DN: ${data.dn_number}`
                }));

                const newItems: InvoiceItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    stock_number: it.stock_number || '',
                    quantity: Math.round(Number(it.pending_qty || it.quantity) || 0),
                    uom: it.uom,
                    price: 0, // Need to fetch price or manual entry
                    discount_percentage: 0,
                    discount_amount: 0,
                    total: 0
                }));
                setItems(newItems);
                toast.success("Loaded items from Dispatch Note");
            }
        } catch (err) {
            toast.error("Failed to load dispatch note items");
        }
    };

    // Load from Delivery Order
    const loadDOData = async (doId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/delivery-orders/${doId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    do_id: data.id,
                    dispatch_note_id: '',
                    ref_number: `DO: ${data.do_number}`,
                    po_number: data.po_number || prev.po_number
                }));

                const newItems: InvoiceItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    stock_number: it.stock_number || '',
                    quantity: Math.round(Number(it.quantity) || 0),
                    uom: it.uom,
                    price: it.price || 0,
                    discount_percentage: it.discount_percentage || 0,
                    discount_amount: it.discount_amount || 0,
                    total: it.total || 0
                }));
                setItems(newItems);
                toast.success("Loaded items from Delivery Order");
            }
        } catch (err) {
            toast.error("Failed to load delivery order items");
        }
    };

    // Load from CRM Purchase Request
    const loadRequestData = async (reqId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/crm/requests/${reqId}`);
            if (res.ok) {
                const data = await res.json();
                const matchedCustId = (data.customer_id && data.customer_id !== 0 && data.customer_id !== '0')
                    ? String(data.customer_id)
                    : (data.customer?.id ? String(data.customer.id) : '');

                const cust = (customers.length > 0 ? customers.find(c => String(c.id) === String(matchedCustId)) : null) || data.customer;

                setFormData(prev => ({
                    ...prev,
                    customer_id: matchedCustId || prev.customer_id,
                    purchaser_tin: cust?.tin_number || cust?.customer_vat_number || prev.purchaser_tin,
                    customer_name: cust?.customer_name || prev.customer_name,
                    customer_address: cust?.customer_address_line1 || prev.customer_address,
                    customer_email: cust?.customer_email || cust?.email || prev.customer_email,
                    customer_tel: cust?.customer_mobile_number || cust?.customer_fixed_phone_number || prev.customer_tel,
                    ref_number: `PR: ${data.request_number || ('PR-' + String(reqId).padStart(6, '0'))}`,
                    po_number: data.po_number || prev.po_number
                }));

                const newItems: InvoiceItem[] = (data.items || []).map((it: any) => {
                    const q = Math.round(Number(it.quantity) || 0);
                    const p = Number(it.final_price ?? it.quoted_price ?? 0);
                    return {
                        item_id: it.item_id,
                        item_name: it.description || it.item_name || '',
                        stock_number: it.stock_number || '',
                        quantity: q,
                        uom: it.uom || 'Pcs',
                        price: p,
                        discount_percentage: 0,
                        discount_amount: 0,
                        total: q * p
                    };
                });
                setItems(newItems);
                toast.success("Loaded items from Purchase Request");
            }
        } catch (err) {
            toast.error("Failed to load request data");
        }
    };
    const handleVatToggle = (newIncludeVat: boolean) => {
        setFormData(prev => ({ ...prev, include_vat: newIncludeVat }));
        setItems(prevItems => prevItems.map(item => {
            if (!item.item_id) return item;
            const basePrice = item.original_price !== undefined
                ? item.original_price
                : (formData.include_vat ? item.price : Number((item.price * 1.18).toFixed(2)));

            const newPrice = newIncludeVat ? Number(basePrice.toFixed(2)) : Number((basePrice / 1.18).toFixed(2));
            const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
            const discPct = Math.max(0, Number(item.discount_percentage) || 0);
            const discAmt = (newPrice * qty * discPct) / 100;
            const total = (newPrice * qty) - discAmt;

            return {
                ...item,
                original_price: basePrice,
                price: newPrice,
                discount_amount: discAmt,
                total: total
            };
        }));
    };

    const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                const basePrice = Math.max(0, Number(stockItem.cost_price) || 0);
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.stock_number = stockItem.stock_number || '';
                item.uom = stockItem.unit || '';
                item.original_price = basePrice;
                item.price = formData.include_vat ? basePrice : Number((basePrice / 1.18).toFixed(2));
            }
        } else if (field === 'price') {
            const typedPrice = Math.max(0, Number(value) || 0);
            item.price = typedPrice;
            item.original_price = formData.include_vat ? typedPrice : Number((typedPrice * 1.18).toFixed(2));
        } else if (field === 'quantity') {
            item.quantity = Math.max(0, Math.round(Number(value) || 0));
        } else if (field === 'discount_percentage') {
            item.discount_percentage = Math.max(0, Number(value) || 0);
        } else {
            (item as any)[field] = value;
        }

        const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
        const price = Math.max(0, Number(item.price) || 0);
        const discPct = Math.max(0, Number(item.discount_percentage) || 0);

        item.discount_amount = (price * qty * discPct) / 100;
        item.total = (price * qty) - item.discount_amount;

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { item_id: '', item_name: '', stock_number: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async (isPost = false) => {
        if (!formData.customer_id) {
            toast.error("Please select a customer");
            return;
        }

        if (Number(formData.discount_percentage) < 0 || Number(formData.discount_amount) < 0) {
            toast.error("Discount value must be a positive value");
            return;
        }

        const hasNegativeItemDiscount = items.some(
            i => Number(i.discount_percentage) < 0 || Number(i.discount_amount) < 0
        );
        if (hasNegativeItemDiscount) {
            toast.error("Item discount value must be a positive value");
            return;
        }

        // IRD Validation
        if (formData.invoice_type === 'Tax Invoice') {
            if (!formData.place_of_supply) { toast.error("Place of Supply is mandatory"); return; }
            if (!formData.payment_mode) { toast.error("Payment Mode is mandatory"); return; }
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: items.filter(i => i.item_id),
                applied_taxes: appliedTaxes,
                sub_total: subTotal,
                vat_amount: vatAmount,
                net_total: discountedNetTotal,
                grand_total: grandTotal,
                discount: globalDiscount,
                amount_in_words: numberToWords(grandTotal), // Generate here too
                // Persisted once at creation so they never change afterwards,
                // and so the invoice viewer can read them back later.
                created_by: user?.name || user?.email || 'Unknown',
                sales_code: formData.sales_code,
                salesman_code: formData.salesman_code,
                category: 1,
                type: 1,
                crm_request_id: requestId
            };

            const url = editId ? `/api/sales/invoices/${editId}` : '/api/sales/invoices';
            const method = editId ? 'PUT' : 'POST';

            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to save");

            const savedId = editId || resData.id;

            if (isPost && savedId) {
                const posted = await handlePost(savedId, false);
                if (posted) {
                    navigate(`/sales/invoices?highlight=${savedId}`);
                }
            } else {
                toast.success("Invoice Saved Successfully!");
                navigate(`/sales/invoices?highlight=${savedId}`);
            }
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const [confirmPostModal, setConfirmPostModal] = useState<{
        isOpen: boolean;
        invoiceId: string | number | null;
        shouldNavigate: boolean;
        loading: boolean;
    }>({
        isOpen: false,
        invoiceId: null,
        shouldNavigate: true,
        loading: false,
    });

    const handlePost = async (id: string | number, shouldNavigate = true): Promise<boolean> => {
        setConfirmPostModal({
            isOpen: true,
            invoiceId: id,
            shouldNavigate,
            loading: false
        });
        return false;
    };

    const executePost = async () => {
        if (!confirmPostModal.invoiceId) return;
        const { invoiceId, shouldNavigate } = confirmPostModal;
        setConfirmPostModal(prev => ({ ...prev, loading: true }));
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${invoiceId}/post`, {
                method: 'POST'
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to post");

            toast.success("Invoice POSTED Successfully!");
            setConfirmPostModal({ isOpen: false, invoiceId: null, shouldNavigate: true, loading: false });
            if (shouldNavigate) {
                navigate(`/sales/invoices?highlight=${invoiceId}`);
            }
        } catch (err: any) {
            toast.error(err.message);
            setConfirmPostModal(prev => ({ ...prev, loading: false }));
        } finally {
            setLoading(false);
        }
    };

    const loadInvoice = async (id: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${id}`);
            if (res.ok) {
                const data = await res.json();
                setFormData({
                    ...data,
                    invoice_date: data.invoice_date?.slice(0, 10) || '',
                    date_of_delivery: data.date_of_delivery?.slice(0, 10) || '',
                    discount_percentage: Number(data.discount_percentage) || 0,
                    discount_amount: Number(data.discount_amount) || 0,
                });
                if (data.items) {
                    setItems(data.items.map((it: any) => ({
                        ...it,
                        quantity: Math.round(Number(it.quantity) || 0),
                        price: Number(it.price) || 0,
                        discount_percentage: Number(it.discount_percentage) || 0,
                        discount_amount: Number(it.discount_amount) || 0,
                        total: Number(it.total) || 0
                    })));
                }
                if (data.applied_taxes) setAppliedTaxes(data.applied_taxes);
            }
        } catch (err) {
            toast.error("Failed to load invoice");
        }
    };

    // Initial Load for Edit, Request, or DO
    useEffect(() => {
        if (editId) {
            loadInvoice(editId);
        } else if (requestId) {
            loadRequestData(requestId);
        } else if (doIdParam) {
            loadDOData(doIdParam);
        }
    }, [editId, requestId, doIdParam]);

    // Builds the canonical InvoicePDFData from the current form state and
    // hands it to the SAME generator DocumentViewerModal uses, so the PDF
    // printed here is pixel-for-pixel identical to the one downloaded later
    // from the invoice list.
    const buildInvoicePDFData = (): InvoicePDFData => {
        const cust = customers.find(c => c.id == formData.customer_id);
        return {
            invoice_number: formData.invoice_number || 'Provisional',
            invoice_date: formData.invoice_date,
            invoice_type: formData.invoice_type === 'Tax Invoice' ? 'Tax Invoice' : 'Non-Tax Invoice',
            date_of_delivery: formData.date_of_delivery,
            place_of_supply: formData.place_of_supply,
            customer: {
                name: formData.customer_name || cust?.customer_name || 'N/A',
                address: formData.customer_address || cust?.address || cust?.customer_address || 'N/A',
                email: formData.customer_email || cust?.email || cust?.customer_email || 'N/A',
                tel: formData.customer_tel || cust?.telephone || cust?.phone || cust?.customer_tel || 'N/A',
                tin: formData.purchaser_tin || formData.customer_tin || cust?.tin_number || '',
            },
            supplier: formData.supplier_tin ? { tin: formData.supplier_tin } : undefined,
            items: items.filter(i => i.item_id).map(item => ({
                item_name: item.item_name,
                stock_number: item.stock_number,
                uom: item.uom,
                quantity: Math.round(Number(item.quantity) || 0),
                unit_price: Number(item.price) || 0,
                discount_percentage: Number(item.discount_percentage) || 0,
                total: Number(item.total) || 0,
            })),
            subTotal,
            discountAmount: globalDiscount,
            includeVat: formData.invoice_type !== 'Non-Tax Invoice' && formData.include_vat,
            vatAmount,
            appliedTaxes: appliedTaxes.map(tax => ({
                tax_name: tax.tax_name,
                tax_rate: Number(tax.tax_rate) || 0,
                tax_amount: discountedNetTotal * (Number(tax.tax_rate) || 0) / 100,
            })),
            grandTotal,
            paymentMode: formData.payment_mode,
            salesCode: formData.sales_code || 'N/A',
            salesmanCode: formData.salesman_code || 'N/A',
            preparedBy: formData.creator_name || formData.user_id_time || user?.name || user?.email || 'Unknown',
            preparedAt: formatDateTime(new Date()),
        };
    };

    const handlePrint = async () => {
        const doc = printFormat === 'preprinted'
            ? await generatePrePrintedInvoice(buildInvoicePDFData())
            : printFormat === 'dotmatrix'
                ? await generateDotMatrixInvoice(buildInvoicePDFData())
                : await generateInvoicePDF(buildInvoicePDFData());
        doc.save(`Invoice_${formData.invoice_number || 'new'}.pdf`);

        if (editId) {
            const toastId = toast.loading("Sending invoice email with attachment...");
            try {
                const pdfBase64 = doc.output('datauristring');
                const mailRes = await authenticatedFetch(`/api/sales/invoices/${editId}/email`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ pdfBase64 })
                });
                if (mailRes.ok) toast.success("Email sent successfully", { id: toastId });
                else toast.error("Failed to send email", { id: toastId });
            } catch (error) {
                toast.error("Error sending email", { id: toastId });
            }
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>
                        {formData.invoice_type ? (formData.invoice_type.toLowerCase().includes('invoice') ? formData.invoice_type : `${formData.invoice_type} Invoice`) : 'Create Invoice'}
                        {formData.invoice_number && <span className="ml-2 opacity-50 font-black">#{formData.invoice_number}</span>}
                    </h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => navigate('/sales/invoices')} className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
                        <FiArrowLeft /> Back to Invoices
                    </button>
                    {formData.status === 1 && (
                        <>
                            <button onClick={() => handleSave(false)} disabled={loading} className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50">
                                <FiSave /> Save Draft
                            </button>
                            <button onClick={() => handleSave(true)} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-500/20">
                                <FiCheck /> POST INVOICE
                            </button>
                        </>
                    )}
                    {formData.status > 1 && (
                        <div className="flex items-center gap-2">
                            <select
                                value={printFormat}
                                onChange={(e) => setPrintFormat(e.target.value as 'design' | 'preprinted' | 'dotmatrix')}
                                className={`px-4 py-2 rounded-lg border text-sm font-medium outline-none transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-300 text-gray-700'}`}
                            >
                                <option value="design">Design Invoice</option>
                                <option value="preprinted">Pre-printed</option>
                                <option value="dotmatrix">Dot-Matrix</option>
                            </select>
                            <button onClick={handlePrint} className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 shadow-lg shadow-green-500/20">
                                <FiPrinter /> Print / PDF
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Source Document (Optional)</label>
                    <div className="flex flex-col gap-2">
                        <select
                            value={String(formData.do_id || '')}
                            onChange={e => e.target.value ? loadDOData(e.target.value) : setFormData({ ...formData, do_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Delivery Order</option>
                            {deliveryOrders.map(d => (
                                <option key={d.id} value={d.id}>{d.do_number} (DO)</option>
                            ))}
                        </select>
                        <select
                            value={String(formData.dispatch_note_id || '')}
                            onChange={e => e.target.value ? loadDNData(e.target.value) : setFormData({ ...formData, dispatch_note_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Dispatch Note</option>
                            {dispatchNotes.map(dn => (
                                <option key={dn.id} value={dn.id}>{dn.dn_number} (DN)</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                    <select
                        value={String(formData.customer_id || '')}
                        onChange={e => {
                            const custId = e.target.value;
                            const cust = customers.find(c => String(c.id) === String(custId));
                            setFormData({
                                ...formData,
                                customer_id: custId,
                                purchaser_tin: cust?.tin_number || cust?.customer_vat_number || '',
                                customer_name: cust?.customer_name || '',
                                customer_address: cust?.customer_address_line1 || '',
                                customer_email: cust?.customer_email || cust?.email || '',
                                customer_tel: cust?.customer_mobile_number || cust?.customer_fixed_phone_number || ''
                            });
                        }}
                        disabled={!!formData.do_id || (!!requestId && Boolean(formData.customer_id && formData.customer_id !== '0' && formData.customer_id !== 0))}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} ${(formData.do_id || (requestId && formData.customer_id && formData.customer_id !== '0' && formData.customer_id !== 0)) ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        <option value="">Select Customer</option>
                        {customers.map(c => (
                            <option key={c.id} value={c.id}>
                                {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                            </option>
                        ))}
                    </select>
                    {formData.invoice_type === 'Tax Invoice' && (
                        <div className="mt-2">
                            <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Purchaser TIN</label>
                            <input
                                type="text"
                                value={formData.purchaser_tin || ''}
                                onChange={e => setFormData({ ...formData, purchaser_tin: e.target.value })}
                                placeholder="Enter TIN"
                                className={`w-full p-1 text-xs border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                            />
                        </div>
                    )}
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Date</label>
                    <input
                        type="date"
                        value={formData.invoice_date}
                        disabled={formData.status > 1}
                        onChange={e => setFormData({ ...formData, invoice_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                    />
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bill Type</label>
                    <select
                        value={formData.bill_type_id}
                        disabled={formData.status > 1}
                        onChange={e => setFormData({ ...formData, bill_type_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                    >
                        <option value="">Select Bill Type</option>
                        {billTypes.map(b => (
                            <option key={b.id} value={b.id}>{b.billtype_description}</option>
                        ))}
                    </select>
                </div>

                {formData.invoice_type === 'Tax Invoice' && (
                    <>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}><span className="text-red-500">*</span> Place of Supply</label>
                            <input
                                type="text"
                                placeholder="e.g. Sri Lanka"
                                value={formData.place_of_supply || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, place_of_supply: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}><span className="text-red-500">*</span> Payment Mode</label>
                            <select
                                value={formData.payment_mode || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, payment_mode: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            >
                                <option value="">Select Mode</option>
                                <option value="Cash">Cash</option>
                                <option value="Cheque">Cheque</option>
                                <option value="Bank Transfer">Bank Transfer</option>
                                <option value="Credit Card">Credit Card</option>
                                <option value="Credit">Credit</option>
                            </select>
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Date of Delivery</label>
                            <input
                                type="date"
                                value={formData.date_of_delivery || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, date_of_delivery: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            />
                        </div>
                    </>
                )}

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Type</label>
                    <div className="flex gap-2">
                        <button
                            onClick={() => {
                                handleVatToggle(true);
                                setFormData(prev => ({ ...prev, invoice_type: 'Tax Invoice', include_vat: true }));
                            }}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Tax
                        </button>
                        <button
                            onClick={() => {
                                handleVatToggle(false);
                                setFormData(prev => ({ ...prev, invoice_type: 'Non-Tax Invoice', include_vat: false }));
                            }}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Non-Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Non-Tax
                        </button>
                        <button
                            onClick={() => setFormData(prev => ({ ...prev, invoice_type: 'Agent Invoice' }))}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Agent Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Agent
                        </button>
                    </div>
                </div>
                {formData.invoice_type !== 'Non-Tax Invoice' && (
                    <div>
                        <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>VAT (18%)</label>
                        <div className={`flex items-center justify-between p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-300'}`}>
                            <span className={`text-sm font-medium ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>
                                {formData.include_vat ? 'Included' : 'Excluded'}
                            </span>
                            <button
                                type="button"
                                onClick={() => handleVatToggle(!formData.include_vat)}
                                className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-1 ${formData.include_vat ? 'bg-blue-600' : 'bg-gray-400'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full transition-transform shadow-md ${formData.include_vat ? 'translate-x-5' : 'translate-x-0'}`} />
                            </button>
                        </div>
                    </div>
                )}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Supplier TIN</label>
                    <input
                        type="text"
                        value={formData.supplier_tin || ''}
                        onChange={e => setFormData({ ...formData, supplier_tin: e.target.value })}
                        placeholder="Company TIN"
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>PO Number</label>
                    <input
                        type="text"
                        value={formData.po_number || ''}
                        onChange={e => setFormData({ ...formData, po_number: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>

                {/* Auto-detected: PREPARED BY (real name from the logged-in session) */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Prepared By
                        <span className="ml-1 text-xs text-emerald-500 font-normal">(Auto-detected)</span>
                    </label>
                    <div className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800/50 border-gray-700 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                        {user?.name || user?.email || 'Unknown user'}
                    </div>
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Print time is auto-stamped on the PDF.</p>
                </div>

                {/* Auto-generated: SALES CODE / SALESMAN CODE */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Sales Code / Salesman Code
                        <span className="ml-1 text-xs text-emerald-500 font-normal">(Auto-generated)</span>
                    </label>
                    <div className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800/50 border-gray-700 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                        {formData.sales_code || '—'} / {formData.salesman_code || '—'}
                    </div>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Invoice Items</h3>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2 w-12">#</th>
                            <th className="py-2 min-w-[200px]">Item</th>
                            <th className="py-2 w-24">Qty</th>
                            <th className="py-2 w-24">Unit</th>
                            <th className="py-2 w-32">Price</th>
                            <th className="py-2 w-24">Disc %</th>
                            <th className="py-2 w-32 text-right">Total</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <td className={`py-2 text-sm font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                    {index + 1}
                                </td>
                                <td className="py-2">
                                    <select
                                        value={item.item_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        disabled={formData.status > 1}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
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
                                        min="1"
                                        step="1"
                                        value={item.quantity}
                                        disabled={formData.status > 1}
                                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className="py-2">
                                    <select
                                        value={item.uom}
                                        onChange={(e) => handleItemChange(index, 'uom', e.target.value)}
                                        disabled={formData.status > 1}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    >
                                        <option value="">Units</option>
                                        {[...new Set([...MEASURING_UNITS, item.uom])].filter(Boolean).map(u => (
                                            <option key={u} value={u}>{u}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        value={item.price}
                                        disabled={formData.status > 1}
                                        onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        min="0"
                                        onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                                        value={item.discount_percentage}
                                        disabled={formData.status > 1}
                                        onChange={(e) => handleItemChange(index, 'discount_percentage', Math.max(0, Number(e.target.value) || 0))}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className={`py-2 text-right font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {item.total.toFixed(2)}
                                </td>
                                <td className="py-2 text-center">
                                    {formData.status === 1 && (
                                        <button onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">
                                            <FiTrash2 />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {formData.status === 1 && (
                    <button onClick={addItem} className={`mt-4 flex items-center gap-2 font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}>
                        <FiPlus /> Add Item
                    </button>
                )}
            </div>

            <div className="flex justify-end mt-6">
                <div className={`p-6 rounded-xl shadow-md w-full md:w-1/3 space-y-3 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Subtotal (Excluding VAT):</span>
                        <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{subTotal.toFixed(2)}</span>
                    </div>

                    {formData.invoice_type !== 'Non-Tax Invoice' && (
                        <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            <span>VAT (18%):</span>
                            <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{vatAmount.toFixed(2)}</span>
                        </div>
                    )}

                    <div className={`flex justify-between pt-2 border-t font-bold ${isDark ? 'text-gray-200 border-gray-800' : 'text-gray-800 border-gray-100'}`}>
                        <span>Net Total:</span>
                        <span>{netTotal.toFixed(2)}</span>
                    </div>

                    <div className={`flex justify-between items-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Discount (%):</span>
                        <input
                            type="number"
                            min="0"
                            onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                            value={formData.discount_percentage}
                            disabled={formData.status > 1}
                            onChange={e => setFormData({ ...formData, discount_percentage: Math.max(0, Number(e.target.value) || 0) })}
                            className={`w-16 p-1 border rounded text-right ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                        />
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Discount Amt:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>{globalDiscount.toFixed(2)}</span>
                    </div>

                    {formData.invoice_type === 'Tax Invoice' && (
                        <div className="space-y-3 border-t pt-3 mt-2">
                            <div className="flex justify-between items-center">
                                <span className={`text-sm font-semibold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Applied Master Taxes:</span>
                                <button
                                    onClick={() => setIsTaxModalOpen(true)}
                                    className="text-xs bg-blue-600/10 text-blue-600 px-2 py-1 rounded hover:bg-blue-600 hover:text-white transition-all font-bold"
                                >
                                    Manage Taxes
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {appliedTaxes.length === 0 ? (
                                    <span className="text-xs text-gray-500 italic uppercase">No taxes applied</span>
                                ) : (
                                    appliedTaxes.map(tax => (
                                        <div key={tax.id} className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold transition-all ${isDark ? 'bg-blue-900/20 border-blue-500/30 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>
                                            <span>{tax.tax_name} ({tax.tax_rate}%)</span>
                                            <button onClick={() => setAppliedTaxes(appliedTaxes.filter(t => t.id !== tax.id))} className="hover:text-red-500">
                                                <FiX size={12} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            {appliedTaxes.length > 0 && (
                                <div className="space-y-1 pt-2">
                                    {appliedTaxes.map(tax => (
                                        <div key={tax.id} className="flex justify-between text-xs">
                                            <span className="text-gray-500">{tax.tax_name}:</span>
                                            <span className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {(discountedNetTotal * (Number(tax.tax_rate) / 100)).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className={`border-t pt-3 flex justify-end gap-10 text-xl font-bold ${isDark ? 'border-gray-700 text-blue-400' : 'border-gray-200 text-blue-600'}`}>
                        <span className="opacity-70">Grand Total:</span>
                        <span>{grandTotal.toFixed(2)}</span>
                    </div>

                    <div className="mt-2 text-right">
                        <span className="text-xs text-gray-500 block uppercase tracking-wide">Amount in Words</span>
                        <span className={`text-sm italic font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {numberToWords(grandTotal)}
                        </span>
                    </div>

                </div>
            </div>

            {/* Tax Selection Modal */}
            {isTaxModalOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`w-full max-w-lg p-0 rounded-2xl shadow-2xl overflow-hidden ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100'}`}>
                        <div className={`p-6 border-b flex justify-between items-center ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                            <div>
                                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Manage Applied Taxes</h3>
                                <p className="text-xs text-gray-400 mt-1 uppercase font-bold tracking-wider">Select taxes from master module</p>
                            </div>
                            <button onClick={() => setIsTaxModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                                <FiX size={20} className={isDark ? 'text-white' : 'text-gray-900'} />
                            </button>
                        </div>

                        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                            {availableTaxes.length === 0 ? (
                                <div className="text-center py-8 text-gray-500 italic">No taxes found in Master. Please create taxes in Master module first.</div>
                            ) : (
                                <div className="space-y-3">
                                    {availableTaxes.map(tax => {
                                        const isApplied = appliedTaxes.some(t => t.id === tax.id);
                                        return (
                                            <div
                                                key={tax.id}
                                                onClick={() => {
                                                    if (isApplied) setAppliedTaxes(appliedTaxes.filter(t => t.id !== tax.id));
                                                    else setAppliedTaxes([...appliedTaxes, tax]);
                                                }}
                                                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex justify-between items-center ${isApplied ? 'bg-blue-600/10 border-blue-600' : 'bg-transparent border-gray-100 dark:border-gray-800 hover:border-blue-600/50'}`}
                                            >
                                                <div>
                                                    <span className={`block font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{tax.tax_name}</span>
                                                    <span className="text-xs text-gray-500">{tax.tax_description || 'No description'}</span>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <span className="text-lg font-black text-blue-600">{tax.tax_rate}%</span>
                                                    <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${isApplied ? 'bg-blue-600 border-blue-600 text-white' : 'bg-transparent border-gray-300'}`}>
                                                        {isApplied && <FiCheck size={14} />}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className={`p-6 border-t ${isDark ? 'border-gray-800 bg-gray-900/50' : 'bg-gray-50'}`}>
                            <button
                                onClick={() => setIsTaxModalOpen(false)}
                                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Invoice Type Selection Modal */}
            {showTypeModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`w-full max-w-md p-8 rounded-2xl shadow-2xl transform transition-all ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100'}`}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Select Invoice Type</h2>
                            <button
                                onClick={() => navigate('/sales/invoices')}
                                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'}`}
                                title="Back to Invoices"
                            >
                                <FiX size={24} />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            <button
                                onClick={() => {
                                    setFormData({ ...formData, invoice_type: 'Tax Invoice', include_vat: true });
                                    setShowTypeModal(false);
                                }}
                                className={`group p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-3 active:scale-95 ${isDark
                                    ? 'bg-blue-900/20 border-blue-600/30 hover:border-blue-600 hover:bg-blue-600'
                                    : 'bg-blue-600/5 border-blue-600/20 hover:border-blue-600 hover:bg-blue-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors">
                                    <span className="text-2xl font-bold">%</span>
                                </div>
                                <div className="text-center">
                                    <span className={`block text-lg font-bold group-hover:text-white ${isDark ? 'text-white' : 'text-gray-900'}`}>Tax Invoice</span>
                                    <span className={`text-sm group-hover:text-blue-100 italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Apply custom taxes from master</span>
                                </div>
                            </button>

                            <button
                                onClick={() => {
                                    setFormData({ ...formData, invoice_type: 'Non-Tax Invoice', include_vat: false });
                                    setShowTypeModal(false);
                                }}
                                className={`group p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-3 active:scale-95 ${isDark
                                    ? 'bg-gray-800 border-gray-700 hover:border-blue-600 hover:bg-blue-600'
                                    : 'bg-gray-50 border-gray-200 hover:border-blue-600 hover:bg-blue-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-gray-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors">
                                    <span className="text-2xl font-bold">📄</span>
                                </div>
                                <div className="text-center">
                                    <span className={`block text-lg font-bold group-hover:text-white ${isDark ? 'text-white' : 'text-gray-900'}`}>Non-Tax Invoice</span>
                                    <span className={`text-sm group-hover:text-blue-100 italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Standard invoice without extra taxes & VAT</span>
                                </div>
                            </button>

                            <button
                                onClick={() => {
                                    setFormData({ ...formData, invoice_type: 'Agent Invoice' });
                                    setShowTypeModal(false);
                                }}
                                className={`group p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-3 active:scale-95 ${isDark
                                    ? 'bg-purple-900/20 border-purple-600/30 hover:border-purple-600 hover:bg-purple-600'
                                    : 'bg-purple-600/5 border-purple-600/20 hover:border-purple-600 hover:bg-purple-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-purple-600 transition-colors">
                                    <span className="text-2xl font-bold">👤</span>
                                </div>
                                <div className="text-center">
                                    <span className={`block text-lg font-bold group-hover:text-white ${isDark ? 'text-white' : 'text-gray-900'}`}>Agent Invoice</span>
                                    <span className={`text-sm group-hover:text-purple-100 italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Invoices created by/for agents</span>
                                </div>
                            </button>
                        </div>
                        <p className="mt-6 text-xs text-center text-gray-400">Note: Tax Invoices allow custom taxes & VAT configuration.</p>
                    </div>
                </div>
            )}

            {viewerOpen && savedInvoiceId && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => {
                        setViewerOpen(false);
                        navigate(`/sales/invoices?highlight=${savedInvoiceId}`);
                    }}
                    docType="Invoice"
                    docId={savedInvoiceId}
                />
            )}

            <ConfirmModal
                isOpen={confirmPostModal.isOpen}
                title="Confirm Post Invoice"
                message={"Are you sure you want to POST this invoice?\n\nThis action is IRREVERSIBLE. A Posted Tax Invoice is a legal document and cannot be edited or deleted."}
                confirmText="POST INVOICE"
                cancelText="Cancel"
                type="danger"
                loading={confirmPostModal.loading}
                onConfirm={executePost}
                onCancel={() => setConfirmPostModal({ isOpen: false, invoiceId: null, shouldNavigate: true, loading: false })}
            />
        </div>
    );
};

export default InvoiceCreate;

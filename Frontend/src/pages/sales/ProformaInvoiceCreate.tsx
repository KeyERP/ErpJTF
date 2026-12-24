import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiPlus, FiTrash2, FiArrowLeft, FiX, FiCheck, FiArrowRightCircle } from 'react-icons/fi';
import numberToWords from '@/utils/AmountInWords';
import { useAuth } from '@/contexts/AuthContext';
import { type InvoicePDFData } from '@/utils/generateInvoicePDF';
import { generateDotMatrixInvoice } from '@/utils/generateDotMatrixInvoice';
import { formatDateTime } from '@/utils/dateUtils';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapCustomersToOptions, mapStockItemsToOptions, mapEmployeesToOptions } from '../../utils/selectHelpers';

interface ProformaItem {
    id?: number;
    item_id: number | '';
    item_name: string;
    stock_number?: string;
    quantity: number | string;
    uom: string;
    price: number | string;
    low_selling_price?: number;
    original_price?: number;
    discount_percentage: number | string;
    discount_amount: number;
    total: number;
    warehouse_id?: number | string;
    warehouse_name?: string;
    location_code?: string;
}

const MEASURING_UNITS = ['Pcs', 'Nos', 'Kg', 'Grams', 'Box', 'Packet', 'Meter', 'Feet', 'Ltr', 'mL', 'Each', 'Set'];

const ProformaInvoiceCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockBalances, setStockBalances] = useState<any[]>([]);
    const [availableTaxes, setAvailableTaxes] = useState<any[]>([]);
    const [appliedTaxes, setAppliedTaxes] = useState<any[]>([]);
    const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);
    const [isManualCustomer, setIsManualCustomer] = useState(false);
    const [editingPrice, setEditingPrice] = useState<{ index: number; value: string } | null>(null);

    const todayStr = new Date().toISOString().split('T')[0];
    const defaultValidUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [formData, setFormData] = useState({
        customer_id: '' as string | number,
        proforma_date: todayStr,
        valid_until: defaultValidUntil,
        proforma_number: '',
        ref_number: '',
        po_number: '',
        status: 'Draft' as 'Draft' | 'Sent' | 'Converted' | 'Cancelled' | string,
        converted_invoice_id: null as number | null,
        converted_invoice_number: '' as string,
        invoice_type: 'Tax Invoice' as 'Tax Invoice' | 'Non-Tax Invoice',
        include_vat: true,
        discount_amount: 0,
        discount_percentage: 0,
        payment_mode: '',
        place_of_supply: '',
        date_of_delivery: '',
        purchaser_tin: '',
        supplier_tin: '174022291',
        employee_id: '' as string | number,
        sales_code: '',
        salesman_code: '',
        customer_name: '',
        customer_address: '',
        customer_email: '',
        customer_tel: '',
        remarks: '',
        additional_info: '',
        creator_name: '',
    });

    const [items, setItems] = useState<ProformaItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 },
    ]);

    const isLocked = formData.status === 'Converted';

    const getAvailableStock = (itemId: number | string, warehouseId?: number | string): number => {
        if (!itemId) return 0;
        const matching = stockBalances.filter((b: any) => {
            const itemMatch = String(b.item_id) === String(itemId);
            if (warehouseId !== undefined && warehouseId !== null && warehouseId !== '') {
                return itemMatch && String(b.warehouse_id) === String(warehouseId);
            }
            return itemMatch;
        });
        return matching.reduce((sum: number, b: any) => {
            const qtyOnHand = Number(b.qty_on_hand || 0);
            const qtyReserved = Number(b.qty_reserved || 0);
            return sum + Math.max(0, qtyOnHand - qtyReserved);
        }, 0);
    };

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [custRes, empRes, stockRes, taxRes, whRes, balRes] = await Promise.all([
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/employees'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/master/tax-creations'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/inventory/balances'),
                ]);
                if (custRes.ok) {
                    const data = await custRes.json();
                    setCustomers(Array.isArray(data) ? data : data.data || []);
                }
                if (empRes.ok) {
                    const data = await empRes.json();
                    const empList = Array.isArray(data) ? data : data.data || [];
                    setEmployees(empList);
                    setFormData((prev) => {
                        if (!prev.employee_id && prev.sales_code) {
                            const matched = empList.find((e: any) =>
                                String(e.employee_reg_no || '').trim().toLowerCase() === String(prev.sales_code).trim().toLowerCase()
                            );
                            if (matched) {
                                return {
                                    ...prev,
                                    employee_id: matched.id,
                                    sales_code: String(matched.employee_reg_no || '').trim() || `EMP-${matched.id}`,
                                    salesman_code: String(matched.employee_fullname || matched.employee_name_with_initial || '').trim() || prev.salesman_code,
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
                if (taxRes.ok) {
                    const data = await taxRes.json();
                    setAvailableTaxes(Array.isArray(data) ? data : data.data || []);
                }
                if (whRes.ok) {
                    const data = await whRes.json();
                    setWarehouses(Array.isArray(data) ? data : data.data || []);
                }
                if (balRes.ok) {
                    const data = await balRes.json();
                    setStockBalances(Array.isArray(data) ? data : data.data || []);
                }
            } catch {
                toast.error('Failed to load master data');
            }
        };
        fetchMasters();
    }, [editId, user]);

    useEffect(() => {
        if (!editId) return;
        const loadProforma = async () => {
            try {
                const res = await authenticatedFetch(`/api/sales/proforma-invoices/${editId}`);
                if (!res.ok) throw new Error('Failed to load proforma invoice');
                const data = await res.json();
                setFormData({
                    customer_id: data.customer_id || '',
                    proforma_date: data.proforma_date ? String(data.proforma_date).slice(0, 10) : todayStr,
                    valid_until: data.valid_until ? String(data.valid_until).slice(0, 10) : '',
                    proforma_number: data.proforma_number || '',
                    ref_number: data.ref_number || '',
                    po_number: data.po_number || '',
                    status: data.status || 'Draft',
                    converted_invoice_id: data.converted_invoice_id || null,
                    converted_invoice_number: data.converted_invoice_number || '',
                    invoice_type: data.invoice_type === 'Non-Tax Invoice' ? 'Non-Tax Invoice' : 'Tax Invoice',
                    include_vat: data.include_vat !== 0 && data.include_vat !== false,
                    discount_amount: Number(data.discount_amount) || 0,
                    discount_percentage: Number(data.discount_percentage) || 0,
                    payment_mode: data.payment_mode || '',
                    place_of_supply: data.place_of_supply || '',
                    date_of_delivery: data.date_of_delivery ? String(data.date_of_delivery).slice(0, 10) : '',
                    purchaser_tin: data.purchaser_tin || data.customer_tin || '',
                    supplier_tin: data.supplier_tin || '174022291',
                    employee_id: data.employee_id || '',
                    sales_code: data.sales_code || '',
                    salesman_code: data.salesman_code || '',
                    customer_name: data.customer_name || '',
                    customer_address: data.customer_address || '',
                    customer_email: data.customer_email || '',
                    customer_tel: data.customer_tel || '',
                    remarks: data.remarks || '',
                    additional_info: data.additional_info || '',
                    creator_name: data.creator_name || data.created_by_name || '',
                });
                if (!data.customer_id && data.customer_name) {
                    setIsManualCustomer(true);
                }
                if (Array.isArray(data.items) && data.items.length > 0) {
                    setItems(
                        data.items.map((it: any) => ({
                            ...it,
                            quantity: Number(it.quantity) || 0,
                            price: Number(it.price) || 0,
                            original_price: it.original_price !== null && it.original_price !== undefined ? Number(it.original_price) : undefined,
                            low_selling_price: Number(it.low_selling_price) || 0,
                            discount_percentage: Number(it.discount_percentage) || 0,
                            discount_amount: Number(it.discount_amount) || 0,
                            total: Number(it.total) || 0,
                        }))
                    );
                }
                if (Array.isArray(data.applied_taxes)) {
                    setAppliedTaxes(
                        data.applied_taxes.map((t: any) => ({
                            ...t,
                            id: t.tax_id || t.id,
                        }))
                    );
                }
            } catch (err: any) {
                toast.error(err.message || 'Failed to load proforma invoice');
            }
        };
        loadProforma();
    }, [editId]);

    // Calculations (matches InvoiceCreate VAT Include/Exclude & Tax Invoice logic)
    const subTotal = items.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    const vatAmount = formData.invoice_type !== 'Non-Tax Invoice' ? Math.round(subTotal * 0.18 * 100) / 100 : 0;
    const netTotal = subTotal + vatAmount;

    const globalDiscount =
        formData.discount_amount > 0
            ? Number(formData.discount_amount)
            : Number(((netTotal * (Number(formData.discount_percentage) || 0)) / 100).toFixed(2));
    const discountedNetTotal = Math.max(0, netTotal - globalDiscount);

    const totalCustomTaxes =
        formData.invoice_type !== 'Non-Tax Invoice'
            ? appliedTaxes.reduce(
                  (sum, tax) => sum + Number(((discountedNetTotal * (Number(tax.tax_rate) || 0)) / 100).toFixed(2)),
                  0
              )
            : 0;
    const grandTotal = discountedNetTotal + totalCustomTaxes;

    const handleVatToggle = (newIncludeVat: boolean) => {
        setEditingPrice(null);
        setFormData((prev) => ({ ...prev, include_vat: newIncludeVat }));
        if (formData.invoice_type === 'Non-Tax Invoice') return;

        setItems((prevItems) =>
            prevItems.map((item) => {
                if (!item.item_id) return item;
                const rawPrice = Number(item.price) || 0;
                const basePrice =
                    item.original_price !== undefined
                        ? Number(item.original_price)
                        : formData.include_vat
                        ? rawPrice
                        : Number((rawPrice * 1.18).toFixed(2));

                const newPrice = newIncludeVat ? Number(basePrice.toFixed(2)) : Number((basePrice / 1.18).toFixed(2));
                const qty = Math.max(0, Number(item.quantity) || 0);
                const discPct = Math.max(0, Number(item.discount_percentage) || 0);
                const discAmt = (newPrice * qty * discPct) / 100;
                const total = newPrice * qty - discAmt;

                return {
                    ...item,
                    original_price: basePrice,
                    price: newPrice,
                    discount_amount: discAmt,
                    total,
                };
            })
        );
    };

    const switchInvoiceType = (nextType: 'Tax Invoice' | 'Non-Tax Invoice') => {
        setEditingPrice(null);
        const nextIncludeVat = nextType === 'Tax Invoice';
        setFormData((prev) => ({ ...prev, invoice_type: nextType, include_vat: nextIncludeVat }));
        if (nextType === 'Non-Tax Invoice') {
            setAppliedTaxes([]);
        }
        setItems((prevItems) =>
            prevItems.map((item) => {
                if (!item.item_id) return item;
                const basePrice = Number(item.original_price ?? item.price) || 0;
                const qty = Math.max(0, Number(item.quantity) || 0);
                const discPct = Math.max(0, Number(item.discount_percentage) || 0);
                const discAmt = (basePrice * qty * discPct) / 100;
                const total = basePrice * qty - discAmt;
                return {
                    ...item,
                    original_price: basePrice,
                    price: basePrice,
                    discount_amount: discAmt,
                    total,
                };
            })
        );
    };

    const handleItemChange = (index: number, field: keyof ProformaItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            if (!value) {
                item.item_id = '';
                item.item_name = '';
                item.stock_number = '';
                item.price = 0;
                item.total = 0;
                newItems[index] = item;
                setItems(newItems);
                return;
            }
            const stockItem = stockItems.find((s) => String(s.id) === String(value));
            if (stockItem) {
                const basePrice = Math.max(0, Number(stockItem.cost_price) || 0);
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.stock_number = stockItem.stock_number || '';
                item.uom = stockItem.unit || item.uom || 'Pcs';
                item.low_selling_price = Number(stockItem.low_selling_price) || 0;
                item.original_price = basePrice;
                const isNonTax = formData.invoice_type === 'Non-Tax Invoice';
                item.price = isNonTax || formData.include_vat ? basePrice : Number((basePrice / 1.18).toFixed(2));
                item.quantity = Math.max(1, Number(item.quantity) || 1);
            }
        } else if (field === 'warehouse_id') {
            item.warehouse_id = value;
            const wh = warehouses.find((w) => String(w.id) === String(value));
            item.warehouse_name = wh ? wh.warehouse_name : '';
            item.location_code = wh ? wh.warehouse_code || 'MAIN' : '';
        } else if (field === 'price') {
            const typedPrice = Math.max(0, Number(value) || 0);
            const isNonTax = formData.invoice_type === 'Non-Tax Invoice';
            const isExcludeVat = !isNonTax && !formData.include_vat;

            if (isExcludeVat) {
                item.original_price = typedPrice;
                item.price = Number((typedPrice / 1.18).toFixed(2));
            } else {
                item.price = value;
                item.original_price = typedPrice;
                const lowPrice = Number(item.low_selling_price || 0);
                if (lowPrice > 0 && typedPrice < lowPrice) {
                    toast.error(
                        `Unit price (LKR ${typedPrice.toFixed(2)}) is below the low selling price (LKR ${lowPrice.toFixed(2)}) for "${item.item_name || 'this item'}".`
                    );
                }
            }
        } else if (field === 'quantity') {
            if (value === '') {
                item.quantity = '';
            } else {
                const parsed = Number(value);
                item.quantity = isNaN(parsed) ? 1 : Math.max(0, parsed);
            }
        } else if (field === 'discount_percentage') {
            if (value === '') {
                item.discount_percentage = '';
            } else {
                item.discount_percentage = Math.max(0, Math.min(100, Number(value) || 0));
            }
        } else {
            (item as any)[field] = value;
        }

        const qty = Math.max(0, Number(item.quantity) || 0);
        const price = Math.max(0, Number(item.price) || 0);
        const discPct = Math.max(0, Number(item.discount_percentage) || 0);
        item.discount_amount = (price * qty * discPct) / 100;
        item.total = price * qty - item.discount_amount;

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([
            ...items,
            {
                item_id: '',
                item_name: '',
                stock_number: '',
                quantity: 1,
                uom: '',
                price: 0,
                discount_percentage: 0,
                discount_amount: 0,
                total: 0,
                warehouse_id: '',
                warehouse_name: '',
                location_code: '',
            },
        ]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setEditingPrice(null);
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const buildPDFData = (): InvoicePDFData => {
        const cust = customers.find((c) => String(c.id) === String(formData.customer_id));
        return {
            invoice_number: formData.proforma_number || 'Provisional',
            invoice_date: formData.proforma_date,
            invoice_type: formData.invoice_type,
            isProforma: true,
            valid_until: formData.valid_until,
            date_of_delivery: formData.date_of_delivery,
            place_of_supply: formData.place_of_supply,
            additionalInfo: formData.additional_info || formData.remarks || '',
            customer: {
                name: formData.customer_name || cust?.customer_name || 'N/A',
                address: formData.customer_address || cust?.customer_address_line1 || 'N/A',
                email: formData.customer_email || cust?.customer_email || cust?.email || 'N/A',
                tel: formData.customer_tel || cust?.customer_mobile_number || cust?.customer_fixed_phone_number || 'N/A',
                tin: formData.purchaser_tin || cust?.tin_number || '',
            },
            supplier: formData.supplier_tin ? { tin: formData.supplier_tin } : undefined,
            items: items
                .filter((i) => i.item_id)
                .map((item) => ({
                    item_name: item.item_name,
                    stock_number: item.stock_number,
                    uom: item.uom,
                    quantity: Number(item.quantity) || 0,
                    unit_price: Number(item.price) || 0,
                    discount_percentage: Number(item.discount_percentage) || 0,
                    total: Number(item.total) || 0,
                })),
            subTotal,
            discountAmount: globalDiscount,
            includeVat: formData.invoice_type !== 'Non-Tax Invoice' && formData.include_vat,
            vatAmount,
            appliedTaxes: appliedTaxes.map((tax) => ({
                tax_name: tax.tax_name,
                tax_rate: Number(tax.tax_rate) || 0,
                tax_amount: (discountedNetTotal * (Number(tax.tax_rate) || 0)) / 100,
            })),
            grandTotal,
            paymentMode: formData.payment_mode,
            salesCode: formData.sales_code || '',
            salesmanCode: formData.salesman_code || '',
            preparedBy: formData.creator_name || user?.name || user?.email || 'Unknown',
            preparedAt: formatDateTime(new Date()),
        };
    };

    const handleDownloadPDF = async () => {
        const doc = await generateDotMatrixInvoice(buildPDFData());
        doc.save(`ProformaInvoice_${formData.proforma_number || 'draft'}.pdf`);
    };

    const handleSave = async (nextStatus?: string): Promise<number | string | null> => {
        if (!formData.customer_id && !formData.customer_name?.trim()) {
            toast.error('Please select or enter a customer');
            return null;
        }
        const validItems = items.filter((i) => i.item_id);
        if (validItems.length === 0) {
            toast.error('Please add at least one item');
            return null;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                status: nextStatus || formData.status,
                customer_id: formData.customer_id ? Number(formData.customer_id) : null,
                customer_name: formData.customer_name ? String(formData.customer_name).trim() : null,
                discount_percentage: Number(formData.discount_percentage) || 0,
                items: validItems.map((i) => ({
                    ...i,
                    quantity: Math.max(0, Number(i.quantity) || 0),
                    price: Math.max(0, Number(i.price) || 0),
                    original_price: i.original_price !== undefined ? Number(i.original_price) : null,
                    discount_percentage: Math.max(0, Number(i.discount_percentage) || 0),
                    discount_amount: Math.max(0, Number(i.discount_amount) || 0),
                    total: Math.max(0, Number(i.total) || 0),
                    warehouse_id: i.warehouse_id || null,
                    warehouse_name: i.warehouse_name || null,
                    location_code: i.location_code || null,
                })),
                applied_taxes: formData.invoice_type !== 'Non-Tax Invoice' ? appliedTaxes : [],
                sub_total: subTotal,
                vat_amount: vatAmount,
                net_total: discountedNetTotal,
                grand_total: grandTotal,
                discount: globalDiscount,
            };

            const url = editId ? `/api/sales/proforma-invoices/${editId}` : '/api/sales/proforma-invoices';
            const method = editId ? 'PUT' : 'POST';

            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || 'Failed to save proforma invoice');

            const savedId = editId || resData.id;
            toast.success('Proforma Invoice saved successfully!');
            navigate(`/sales/proforma-invoices?highlight=${savedId}`);
            return savedId;
        } catch (err: any) {
            toast.error(err.message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>
                        {editId ? 'Edit Proforma Invoice' : 'Create Proforma Invoice'}
                        {formData.proforma_number && <span className="ml-2 opacity-60 font-black">#{formData.proforma_number}</span>}
                    </h1>
                    <p className={`text-xs mt-0.5 ${theme.textSecondary}`}>
                        Quotation / Proforma — does not reserve stock or impact customer credit limit until converted to an invoice.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => navigate('/sales/proforma-invoices')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                            isDark ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                    >
                        <FiArrowLeft /> Back to Proforma List
                    </button>
                    <button
                        onClick={handleDownloadPDF}
                        type="button"
                        className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 shadow-lg shadow-emerald-500/20 text-sm font-medium"
                    >
                        <FiPrinter /> Print / PDF
                    </button>
                    {!isLocked && (
                        <button
                            onClick={() => handleSave()}
                            disabled={loading}
                            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-500/20 text-sm font-semibold"
                        >
                            <FiSave /> Save Proforma
                        </button>
                    )}
                    {editId && formData.status !== 'Converted' && formData.status !== 'Cancelled' && (
                        <button
                            onClick={() => navigate(`/sales/invoices/create?proforma_id=${editId}`)}
                            type="button"
                            className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 text-sm font-semibold"
                        >
                            <FiArrowRightCircle /> Convert to Invoice
                        </button>
                    )}
                </div>
            </div>

            {formData.status === 'Converted' && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                        This Proforma Invoice has been converted to Invoice{' '}
                        <strong className="font-mono">{formData.converted_invoice_number || `#${formData.converted_invoice_id}`}</strong> and is now read-only.
                    </span>
                    {formData.converted_invoice_id && (
                        <button
                            onClick={() => navigate(`/sales/invoices?highlight=${formData.converted_invoice_id}`)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                        >
                            View Invoice
                        </button>
                    )}
                </div>
            )}

            {/* Header Form */}
            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label className={`block text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                        {!isLocked && (
                            <button
                                type="button"
                                onClick={() => setIsManualCustomer(!isManualCustomer)}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                            >
                                {isManualCustomer ? 'Select from customer list' : 'Type customer name'}
                            </button>
                        )}
                    </div>
                    {isManualCustomer ? (
                        <input
                            type="text"
                            disabled={isLocked}
                            value={formData.customer_name}
                            onChange={(e) => setFormData((prev) => ({ ...prev, customer_id: '', customer_name: e.target.value }))}
                            placeholder="Enter Customer Name..."
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    ) : (
                        <SearchableSelect
                            options={mapCustomersToOptions(customers)}
                            value={String(formData.customer_id || formData.customer_name || '')}
                            customLabel={formData.customer_name}
                            allowCustom={true}
                            disabled={isLocked}
                            onChange={(custId, opt) => {
                                if (!custId) {
                                    setFormData((prev) => ({ ...prev, customer_id: '', customer_name: '', purchaser_tin: '' }));
                                    return;
                                }
                                const cust = customers.find((c) => String(c.id) === String(custId));
                                if (cust) {
                                    setFormData((prev) => ({
                                        ...prev,
                                        customer_id: cust.id,
                                        customer_name: cust.customer_name || '',
                                        purchaser_tin: cust.tin_number || cust.customer_vat_number || '',
                                        customer_address: cust.customer_address_line1 || '',
                                        customer_email: cust.customer_email || cust.email || '',
                                        customer_tel: cust.customer_mobile_number || cust.customer_fixed_phone_number || '',
                                    }));
                                } else {
                                    setFormData((prev) => ({
                                        ...prev,
                                        customer_id: '',
                                        customer_name: String(opt?.label || custId).trim(),
                                    }));
                                }
                            }}
                            isDark={isDark}
                            placeholder="Type or select Customer..."
                        />
                    )}
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Proforma Date</label>
                    <input
                        type="date"
                        disabled={isLocked}
                        value={formData.proforma_date}
                        onChange={(e) => setFormData({ ...formData, proforma_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Valid Until <span className="text-xs text-gray-400">(Optional)</span>
                    </label>
                    <input
                        type="date"
                        disabled={isLocked}
                        value={formData.valid_until}
                        onChange={(e) => setFormData({ ...formData, valid_until: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>VAT / Tax Mode</label>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => switchInvoiceType('Tax Invoice')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                formData.invoice_type === 'Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                            }`}
                        >
                            With VAT (Tax)
                        </button>
                        <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => switchInvoiceType('Non-Tax Invoice')}
                            className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                                formData.invoice_type === 'Non-Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                            }`}
                        >
                            Without VAT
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
                                disabled={isLocked}
                                onClick={() => handleVatToggle(!formData.include_vat)}
                                className={`w-11 h-6 rounded-full transition-colors relative flex items-center p-1 ${formData.include_vat ? 'bg-blue-600' : 'bg-gray-400'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full transition-transform shadow-md ${formData.include_vat ? 'translate-x-5' : 'translate-x-0'}`} />
                            </button>
                        </div>
                    </div>
                )}

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Status</label>
                    <select
                        disabled={isLocked}
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="Draft">Draft</option>
                        <option value="Sent">Sent</option>
                        <option value="Cancelled">Cancelled</option>
                        {formData.status === 'Converted' && <option value="Converted">Converted</option>}
                    </select>
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Payment Mode</label>
                    <select
                        disabled={isLocked}
                        value={formData.payment_mode}
                        onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Mode (Optional)</option>
                        <option value="Cash">Cash</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Credit Card">Credit Card</option>
                        <option value="Credit || 30 days">Credit (30 days)</option>
                        <option value="Credit || 60 days">Credit (60 days)</option>
                        <option value="Credit || 90 days">Credit (90 days)</option>
                    </select>
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Place of Supply</label>
                    <input
                        type="text"
                        disabled={isLocked}
                        placeholder="e.g. Sri Lanka"
                        value={formData.place_of_supply}
                        onChange={(e) => setFormData({ ...formData, place_of_supply: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>PO / Reference No</label>
                    <input
                        type="text"
                        disabled={isLocked}
                        value={formData.po_number}
                        onChange={(e) => setFormData({ ...formData, po_number: e.target.value })}
                        placeholder="Optional PO or Ref..."
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Emp No | Emp Name
                        <span className="ml-1 text-xs text-gray-400 font-normal">(Sales Person)</span>
                    </label>
                    <SearchableSelect
                        options={mapEmployeesToOptions(employees)}
                        value={formData.employee_id ? String(formData.employee_id) : ''}
                        disabled={isLocked}
                        onChange={(val, opt) => {
                            if (!val) {
                                setFormData((prev) => ({ ...prev, employee_id: '', sales_code: '', salesman_code: '' }));
                                return;
                            }
                            const empData = opt?.data || employees.find((e) => String(e.id) === String(val));
                            const empNo = empData?.empNo || String(empData?.employee_reg_no || '').trim() || `EMP-${val}`;
                            const empName = empData?.empName || String(empData?.employee_fullname || empData?.employee_name_with_initial || '').trim();
                            setFormData((prev) => ({ ...prev, employee_id: val, sales_code: empNo, salesman_code: empName }));
                        }}
                        placeholder="Select Sales Person..."
                        searchPlaceholder="Type Emp No or Name to search..."
                        isDark={isDark}
                        small={true}
                    />
                </div>

                <div className="md:col-span-3">
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Additional Information / Remarks</label>
                    <input
                        type="text"
                        disabled={isLocked}
                        value={formData.additional_info}
                        onChange={(e) => setFormData({ ...formData, additional_info: e.target.value })}
                        placeholder="Terms, validity notes, delivery lead time..."
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
            </div>

            {/* Line Items Table */}
            <div className={`p-6 rounded-xl shadow-md mt-6 border overflow-x-auto ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-xs uppercase ${isDark ? 'border-gray-800 text-gray-400' : 'border-gray-200 text-gray-500'}`}>
                            <th className="py-2 px-2">Item</th>
                            <th className="py-2 px-2">Warehouse (Opt.)</th>
                            <th className="py-2 px-2 text-center">Qty</th>
                            <th className="py-2 px-2">UOM</th>
                            <th className="py-2 px-2 text-right">Unit Price</th>
                            <th className="py-2 px-2 text-center">Disc %</th>
                            <th className="py-2 px-2 text-right">Total</th>
                            <th className="py-2 px-2"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                                <td className="py-2 px-1 min-w-[240px]">
                                    <SearchableSelect
                                        options={mapStockItemsToOptions(stockItems)}
                                        value={String(item.item_id || '')}
                                        disabled={isLocked}
                                        onChange={(val) => handleItemChange(index, 'item_id', val)}
                                        isDark={isDark}
                                        small={true}
                                        placeholder="Select Item..."
                                    />
                                </td>
                                <td className="py-2 px-1 min-w-[170px]">
                                    <SearchableSelect
                                        options={warehouses.map((w) => ({
                                            value: String(w.id),
                                            label: `${w.warehouse_name}${w.warehouse_code ? ` (${w.warehouse_code})` : ''}`,
                                        }))}
                                        value={String(item.warehouse_id || '')}
                                        disabled={isLocked}
                                        onChange={(val) => handleItemChange(index, 'warehouse_id', val)}
                                        isDark={isDark}
                                        small={true}
                                        placeholder="Optional WH..."
                                    />
                                    {item.item_id && (
                                        <div className="text-[10px] font-semibold mt-1 text-blue-600 dark:text-blue-400">
                                            Stock info: {getAvailableStock(item.item_id, item.warehouse_id)} {item.uom || ''}
                                        </div>
                                    )}
                                </td>
                                <td className="py-2 px-1 w-24">
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        disabled={isLocked}
                                        value={item.quantity}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-2 text-center border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className="py-2 px-1 w-28">
                                    <select
                                        disabled={isLocked}
                                        value={item.uom}
                                        onChange={(e) => handleItemChange(index, 'uom', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    >
                                        <option value="">Units</option>
                                        {[...new Set([...MEASURING_UNITS, item.uom])].filter(Boolean).map((u) => (
                                            <option key={u} value={u}>
                                                {u}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2 px-1 w-36">
                                    <input
                                        type="number"
                                        disabled={isLocked}
                                        value={editingPrice?.index === index ? editingPrice.value : item.price}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            const isExcludeVat = formData.invoice_type !== 'Non-Tax Invoice' && !formData.include_vat;
                                            if (isExcludeVat) setEditingPrice({ index, value: val });
                                            handleItemChange(index, 'price', val);
                                        }}
                                        onBlur={() => {
                                            if (editingPrice?.index === index) {
                                                setEditingPrice(null);
                                                const effectivePrice = Number(item.price) || 0;
                                                const lowPrice = Number(item.low_selling_price || 0);
                                                if (lowPrice > 0 && effectivePrice < lowPrice) {
                                                    toast.error(
                                                        `Unit price (LKR ${effectivePrice.toFixed(2)}) is below the low selling price (LKR ${lowPrice.toFixed(2)}) for "${item.item_name || 'this item'}".`
                                                    );
                                                }
                                            }
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                        }}
                                        className={`w-full p-2 text-right font-medium border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className="py-2 px-1 w-24">
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.1"
                                        disabled={isLocked}
                                        value={item.discount_percentage}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)}
                                        className={`w-full p-2 text-center border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className={`py-2 px-2 text-right font-medium w-32 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {Number(item.total || 0).toFixed(2)}
                                </td>
                                <td className="py-2 text-center">
                                    {!isLocked && (
                                        <button type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">
                                            <FiTrash2 />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!isLocked && (
                    <button
                        type="button"
                        onClick={addItem}
                        className={`mt-4 flex items-center gap-2 font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}
                    >
                        <FiPlus /> Add Item
                    </button>
                )}
            </div>

            {/* Totals Summary */}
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
                            max="100"
                            step="0.01"
                            disabled={isLocked}
                            value={formData.discount_percentage}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => setFormData({ ...formData, discount_percentage: Number(e.target.value) || 0 })}
                            className={`w-20 p-1 border rounded text-right ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    </div>

                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Discount Amt:</span>
                        <span>{globalDiscount.toFixed(2)}</span>
                    </div>

                    {formData.invoice_type === 'Tax Invoice' && (
                        <div className="space-y-3 border-t pt-3 mt-2">
                            <div className="flex justify-between items-center">
                                <span className={`text-sm font-semibold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Applied Master Taxes:</span>
                                {!isLocked && (
                                    <button
                                        type="button"
                                        onClick={() => setIsTaxModalOpen(true)}
                                        className="text-xs bg-blue-600/10 text-blue-600 px-2 py-1 rounded hover:bg-blue-600 hover:text-white transition-all font-bold"
                                    >
                                        Manage Taxes
                                    </button>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {appliedTaxes.length === 0 ? (
                                    <span className="text-xs text-gray-500 italic uppercase">No taxes applied</span>
                                ) : (
                                    appliedTaxes.map((tax) => (
                                        <div
                                            key={tax.id}
                                            className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold ${
                                                isDark ? 'bg-blue-900/20 border-blue-500/30 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'
                                            }`}
                                        >
                                            <span>
                                                {tax.tax_name} ({tax.tax_rate}%)
                                            </span>
                                            {!isLocked && (
                                                <button type="button" onClick={() => setAppliedTaxes(appliedTaxes.filter((t) => t.id !== tax.id))} className="hover:text-red-500">
                                                    <FiX size={12} />
                                                </button>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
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

            {isTaxModalOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100'}`}>
                        <div className={`p-6 border-b flex justify-between items-center ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                            <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Manage Applied Taxes</h3>
                            <button type="button" onClick={() => setIsTaxModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                                <FiX size={20} />
                            </button>
                        </div>
                        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
                            {availableTaxes.map((tax) => {
                                const isApplied = appliedTaxes.some((t) => t.id === tax.id);
                                return (
                                    <div
                                        key={tax.id}
                                        onClick={() =>
                                            isApplied
                                                ? setAppliedTaxes(appliedTaxes.filter((t) => t.id !== tax.id))
                                                : setAppliedTaxes([...appliedTaxes, tax])
                                        }
                                        className={`p-4 rounded-xl border-2 cursor-pointer flex justify-between items-center ${
                                            isApplied ? 'bg-blue-600/10 border-blue-600' : 'border-gray-200 dark:border-gray-800'
                                        }`}
                                    >
                                        <div>
                                            <span className={`block font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{tax.tax_name}</span>
                                            <span className="text-xs text-gray-500">{tax.tax_description || 'No description'}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-lg font-black text-blue-600">{tax.tax_rate}%</span>
                                            <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center ${isApplied ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300'}`}>
                                                {isApplied && <FiCheck size={14} />}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className={`p-6 border-t ${isDark ? 'border-gray-800' : 'bg-gray-50'}`}>
                            <button type="button" onClick={() => setIsTaxModalOpen(false)} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold">
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProformaInvoiceCreate;

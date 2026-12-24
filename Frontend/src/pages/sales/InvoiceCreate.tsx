import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiPlus, FiTrash2, FiArrowLeft, FiX, FiCheck, FiCheckCircle, FiTruck, FiMapPin } from 'react-icons/fi';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import numberToWords from '@/utils/AmountInWords';
import { useAuth } from '@/contexts/AuthContext';
import { generateInvoicePDF, type InvoicePDFData } from '@/utils/generateInvoicePDF';
import { generatePrePrintedInvoice } from '@/utils/generatePrePrintedInvoice';
import { generateDotMatrixInvoice } from '@/utils/generateDotMatrixInvoice';
import { formatDateTime } from '@/utils/dateUtils';
import ConfirmModal from '@/components/ConfirmModal';
import SearchableSelect from '../../components/common/SearchableSelect';
import ItemStockBalanceModal from '../../components/common/ItemStockBalanceModal';
import { mapCustomersToOptions, mapStockItemsToOptions, mapEmployeesToOptions } from '../../utils/selectHelpers';

import QRCode from 'qrcode';

interface InvoiceItem {
    id?: number; // local temp id or db id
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

const MEASURING_UNITS = ["Pcs", "Nos", "Kg", "Grams", "Box", "Packet", "Meter", "Feet", "Ltr", "mL", "Each", "Set"];

const SRI_LANKA_DISTRICTS = [
    "Colombo",
    "Ampara",
    "Anuradhapura",
    "Badulla",
    "Batticaloa",
    "Galle",
    "Gampaha",
    "Hambantota",
    "Jaffna",
    "Kalutara",
    "Kandy",
    "Kegalle",
    "Kilinochchi",
    "Kurunegala",
    "Mannar",
    "Matale",
    "Matara",
    "Monaragala",
    "Mullaitivu",
    "Nuwara Eliya",
    "Polonnaruwa",
    "Puttalam",
    "Ratnapura",
    "Trincomalee",
    "Vavuniya",
];

const cleanAddressString = (addr?: string | null): string =>
    addr ? String(addr).replace(/(?:,\s*)+$/, '').trim() : '';

const formatCustomerAddress = (cust?: any): string => {
    if (!cust) return '';
    const lineParts = [cust.customer_address_line1, cust.customer_address_line2]
        .map((part: any) => (part ? String(part).trim() : ''))
        .filter(Boolean);
    if (lineParts.length > 0) return lineParts.join(', ');
    return cleanAddressString(cust.customer_address || cust.address || '');
};

const InvoiceCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const requestId = searchParams.get('requestId');
    const doIdParam = searchParams.get('do_id');
    const proformaIdParam = searchParams.get('proforma_id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [billTypes, setBillTypes] = useState<any[]>([]);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [savedInvoiceId, setSavedInvoiceId] = useState<number | string | null>(null);
    const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);
    const [isManualCustomer, setIsManualCustomer] = useState(false);
    const [editingPrice, setEditingPrice] = useState<{ index: number; value: string } | null>(null);

    const [availableTaxes, setAvailableTaxes] = useState<any[]>([]);
    const [showTypeModal, setShowTypeModal] = useState(!editId && !proformaIdParam); // Show only for new invoices
    const [printFormat, setPrintFormat] = useState<'design' | 'preprinted' | 'dotmatrix'>('design');

    // Item Stock Balance Modal State
    const [selectedStockItemForModal, setSelectedStockItemForModal] = useState<any | null>(null);
    const [isStockBalanceModalOpen, setIsStockBalanceModalOpen] = useState<boolean>(false);
    const [activeItemIndexForModal, setActiveItemIndexForModal] = useState<number | null>(null);

    // Stock Balances State & Helper
    const [stockBalances, setStockBalances] = useState<any[]>([]);

    const getAvailableStock = (itemId: number | string, warehouseId?: number | string): number => {
        if (!itemId) return 0;
        const matching = stockBalances.filter((b: any) => {
            const itemMatch = String(b.item_id) === String(itemId);
            if (warehouseId !== undefined && warehouseId !== null && warehouseId !== '') {
                const whMatch = String(b.warehouse_id) === String(warehouseId);
                return itemMatch && whMatch;
            }
            return itemMatch;
        });

        return matching.reduce((sum: number, b: any) => {
            const qtyOnHand = Number(b.qty_on_hand || 0);
            const qtyReserved = Number(b.qty_reserved || 0);
            return sum + Math.max(0, qtyOnHand - qtyReserved);
        }, 0);
    };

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
        place_of_supply: 'Colombo',
        date_of_delivery: new Date().toISOString().split('T')[0],
        purchaser_tin: '',
        supplier_tin: '174022291',
        amount_in_words: '',
        employee_id: '' as string | number, // manually selected salesperson (employee)
        sales_code: '',      // salesperson Emp No (employee_reg_no)
        salesman_code: '',   // salesperson Emp Name (employee_fullname)
        user_id_time: '',   // Admin-editable USER ID & TIME
        // Fields populated from backend when loading an existing invoice
        customer_name: '',
        customer_tin: '',
        customer_address: '',
        customer_email: '',
        customer_tel: '',
        remarks: '',
        additional_info: '',
        creator_name: '',
    });

    const validateTaxInvoiceCustomer = (cust: any): { valid: boolean; error?: string } => {
        if (!cust) return { valid: false, error: "Invalid customer selected" };

        const tin = cust.tin_number || cust.customer_vat_number || cust.purchaser_tin || '';
        const mobile = cust.customer_mobile_number || cust.customer_tel || cust.customer_fixed_phone_number || cust.phone || cust.mobile || '';

        const hasTin = Boolean(tin && String(tin).trim());
        const hasMobile = Boolean(mobile && String(mobile).trim());

        const custName = cust.customer_name || 'Selected Customer';

        if (!hasTin && !hasMobile) {
            return {
                valid: false,
                error: `TIN number and Mobile number are mandatory for a customer to create Tax Invoice. Customer "${custName}" is missing both TIN number and Mobile number.`
            };
        }
        if (!hasTin) {
            return {
                valid: false,
                error: `TIN number is mandatory for a customer to create Tax Invoice. Customer "${custName}" is missing TIN number.`
            };
        }
        if (!hasMobile) {
            return {
                valid: false,
                error: `Mobile number is mandatory for a customer to create Tax Invoice. Customer "${custName}" is missing Mobile number.`
            };
        }

        return { valid: true };
    };

    const switchToTaxInvoice = () => {
        if (formData.customer_id && formData.customer_id !== '0' && formData.customer_id !== 0) {
            const cust = customers.find(c => String(c.id) === String(formData.customer_id)) || {
                customer_name: formData.customer_name,
                tin_number: formData.purchaser_tin,
                customer_mobile_number: formData.customer_tel
            };
            const val = validateTaxInvoiceCustomer(cust);
            if (!val.valid) {
                toast.error(val.error!);
                return false;
            }
        }
        setFormData(prev => ({ ...prev, invoice_type: 'Tax Invoice', include_vat: true }));
        setItems(prevItems => prevItems.map(item => {
            if (!item.item_id) return item;
            const basePrice = Number(item.original_price ?? item.price) || 0;
            const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
            const discPct = Math.max(0, Number(item.discount_percentage) || 0);
            const discAmt = (basePrice * qty * discPct) / 100;
            const total = (basePrice * qty) - discAmt;
            return {
                ...item,
                original_price: basePrice,
                price: basePrice,
                discount_amount: discAmt,
                total: total
            };
        }));
        return true;
    };

    const getBasePaymentMode = (pm?: string): string => {
        if (!pm) return '';
        if (pm.toLowerCase().startsWith('credit')) return 'Credit';
        return pm;
    };

    const getCreditPeriod = (pm?: string): string => {
        if (!pm) return '90 days';
        if (pm.includes('||')) {
            const parts = pm.split('||');
            return parts[1]?.trim() || '90 days';
        }
        return '90 days';
    };

    const [customerCreditInfo, setCustomerCreditInfo] = useState<{
        credit_limit: number;
        used_credit: number;
        available_credit_limit: number;
        loading: boolean;
    } | null>(null);

    const fetchCustomerCreditSummary = useCallback(async (custId: string | number) => {
        if (!custId || custId === '0' || custId === 0) {
            setCustomerCreditInfo(null);
            return;
        }
        try {
            const res = await authenticatedFetch(`/api/master/customers/${custId}/credit-summary`);
            if (res.ok) {
                const json = await res.json();
                if (json.ok && json.data) {
                    setCustomerCreditInfo({
                        credit_limit: Number(json.data.credit_limit) || 0,
                        used_credit: Number(json.data.used_credit) || 0,
                        available_credit_limit: Number(json.data.available_credit_limit) || 0,
                        loading: false,
                    });
                }
            }
        } catch (err) {
            console.error("Failed to fetch customer credit summary", err);
        }
    }, []);

    useEffect(() => {
        if (formData.customer_id && getBasePaymentMode(formData.payment_mode) === 'Credit') {
            fetchCustomerCreditSummary(formData.customer_id);
        } else {
            setCustomerCreditInfo(null);
        }
    }, [formData.customer_id, formData.payment_mode, fetchCustomerCreditSummary]);

    const [appliedTaxes, setAppliedTaxes] = useState<any[]>([]);

    const [items, setItems] = useState<InvoiceItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 }
    ]);

    const [dispatchNotes, setDispatchNotes] = useState<any[]>([]);
    const [deliveryOrders, setDeliveryOrders] = useState<any[]>([]);

    const [soDeliveryInfo, setSoDeliveryInfo] = useState({
        receiver_name: '',
        delivery_place: '',
        delivery_address: '',
        delivery_date: '',
        remarks: ''
    });

    const [doLogisticsMap, setDoLogisticsMap] = useState<Record<string | number, { vehicle_number: string; receiver_name: string; nic_no: string; remarks: string }>>({});

    const distinctWarehouses = React.useMemo(() => {
        const map = new Map<string | number, { id: string | number; name: string; code: string }>();
        items.forEach(item => {
            if (!item.item_id) return;
            const whId = item.warehouse_id || 'default';
            const whName = item.warehouse_name || 'Main Warehouse';
            const whCode = item.location_code || '';
            if (!map.has(whId)) {
                map.set(whId, { id: whId, name: whName, code: whCode });
            }
        });
        return Array.from(map.values());
    }, [items]);


    // Load Masters
    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [custRes, empRes, stockRes, billRes, taxRes, dnRes, doRes, whRes, balRes] = await Promise.all([
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/employees'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/sales/bill-types'),
                    authenticatedFetch('/api/master/tax-creations'),
                    authenticatedFetch('/api/sales/dispatch-notes'),
                    authenticatedFetch('/api/sales/delivery-orders'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/inventory/balances')
                ]);

                if (balRes && balRes.ok) {
                    const data = await balRes.json();
                    setStockBalances(Array.isArray(data) ? data : data.data || []);
                }

                if (empRes && empRes.ok) {
                    const data = await empRes.json();
                    const empList = Array.isArray(data) ? data : data.data || [];
                    setEmployees(empList);
                    setFormData(prev => {
                        if (prev.employee_id) {
                            const found = empList.find((e: any) => String(e.id) === String(prev.employee_id));
                            if (found) {
                                const empNo = String(found.employee_reg_no || '').trim() || `EMP-${found.id}`;
                                const empName = String(found.employee_fullname || found.employee_name_with_initial || '').trim();
                                return {
                                    ...prev,
                                    sales_code: prev.sales_code || empNo,
                                    salesman_code: prev.salesman_code || empName,
                                };
                            }
                        } else if (prev.sales_code) {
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
                                    customer_address: prev.customer_address || formatCustomerAddress(found),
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
                if (whRes && whRes.ok) {
                    const data = await whRes.json();
                    setWarehouses(Array.isArray(data) ? data : data.data || []);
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
                const matchedCust = customers.find(c => String(c.id) === String(data.customer_id));
                const matchedEmp = data.employee_id ? employees.find(e => String(e.id) === String(data.employee_id)) : null;
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    purchaser_tin: matchedCust?.tin_number || matchedCust?.customer_vat_number || prev.purchaser_tin,
                    customer_name: matchedCust?.customer_name || data.customer_name || prev.customer_name,
                    customer_address: formatCustomerAddress(matchedCust) || cleanAddressString(data.customer_address) || prev.customer_address,
                    customer_email: matchedCust?.customer_email || matchedCust?.email || prev.customer_email,
                    customer_tel: matchedCust?.customer_mobile_number || matchedCust?.customer_fixed_phone_number || prev.customer_tel,
                    dispatch_note_id: data.id,
                    do_id: '',
                    ref_number: `DN: ${data.dn_number}`,
                    employee_id: data.employee_id || prev.employee_id,
                    sales_code: matchedEmp ? (String(matchedEmp.employee_reg_no || '').trim() || `EMP-${matchedEmp.id}`) : prev.sales_code,
                    salesman_code: matchedEmp ? String(matchedEmp.employee_fullname || matchedEmp.employee_name_with_initial || '').trim() : (data.employee_name || prev.salesman_code),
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
                const matchedCust = customers.find(c => String(c.id) === String(data.customer_id));
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    purchaser_tin: matchedCust?.tin_number || matchedCust?.customer_vat_number || prev.purchaser_tin,
                    customer_name: matchedCust?.customer_name || data.customer_name || prev.customer_name,
                    customer_address: formatCustomerAddress(matchedCust) || cleanAddressString(data.customer_address) || prev.customer_address,
                    customer_email: matchedCust?.customer_email || matchedCust?.email || prev.customer_email,
                    customer_tel: matchedCust?.customer_mobile_number || matchedCust?.customer_fixed_phone_number || prev.customer_tel,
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
                    customer_address: formatCustomerAddress(cust) || prev.customer_address,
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
        setEditingPrice(null);
        setFormData(prev => ({ ...prev, include_vat: newIncludeVat }));
        if (formData.invoice_type === 'Non-Tax Invoice') return;
        setItems(prevItems => prevItems.map(item => {
            if (!item.item_id) return item;
            const rawPrice = Number(item.price) || 0;
            const basePrice = item.original_price !== undefined
                ? Number(item.original_price)
                : (formData.include_vat ? rawPrice : Number((rawPrice * 1.18).toFixed(2)));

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

            const stockItem = stockItems.find(s => String(s.id) === String(value));
            if (stockItem) {
                const targetWhId = item.warehouse_id;
                if (targetWhId) {
                    const wh = warehouses.find(w => String(w.id) === String(targetWhId));
                    const whName = wh ? wh.warehouse_name : 'Selected Warehouse';
                    const avail = getAvailableStock(value, targetWhId);

                    if (avail <= 0) {
                        toast.error(`"${stockItem.description || stockItem.stock_number}" is OUT OF STOCK in ${whName}! Cannot add this stock.`);
                        item.item_id = '';
                        item.item_name = '';
                        item.stock_number = '';
                        item.price = 0;
                        item.total = 0;
                        newItems[index] = item;
                        setItems(newItems);
                        return;
                    }

                    const basePrice = Math.max(0, Number(stockItem.cost_price) || 0);
                    item.item_id = stockItem.id;
                    item.item_name = stockItem.description || stockItem.stock_number;
                    item.stock_number = stockItem.stock_number || '';
                    item.uom = stockItem.unit || item.uom || 'Pcs';
                    item.low_selling_price = Number(stockItem.low_selling_price) || 0;
                    item.original_price = basePrice;
                    const isNonTax = formData.invoice_type === 'Non-Tax Invoice';
                    item.price = (isNonTax || formData.include_vat) ? basePrice : Number((basePrice / 1.18).toFixed(2));

                    if (item.low_selling_price > 0 && item.price < item.low_selling_price) {
                        toast.error(`Unit price (LKR ${item.price.toFixed(2)}) is below the low selling price (LKR ${item.low_selling_price.toFixed(2)}) for "${item.item_name}".`);
                    }

                    const reqQty = Math.max(1, Math.round(Number(item.quantity) || 1));
                    if (reqQty > avail) {
                        item.quantity = avail;
                        toast.error(`Stock is partially available (${avail} unit(s)) in ${whName}. Quantity restricted to ${avail}.`);
                    } else {
                        item.quantity = reqQty;
                    }
                } else {
                    const totalAvail = getAvailableStock(value);
                    if (totalAvail <= 0) {
                        toast.error(`"${stockItem.description || stockItem.stock_number}" is OUT OF STOCK across all warehouses! Cannot add to invoice.`);
                        item.item_id = '';
                        item.item_name = '';
                        item.stock_number = '';
                        item.price = 0;
                        item.total = 0;
                        newItems[index] = item;
                        setItems(newItems);
                        return;
                    }

                    const basePrice = Math.max(0, Number(stockItem.cost_price) || 0);
                    item.item_id = stockItem.id;
                    item.item_name = stockItem.description || stockItem.stock_number;
                    item.stock_number = stockItem.stock_number || '';
                    item.uom = stockItem.unit || item.uom || 'Pcs';
                    item.low_selling_price = Number(stockItem.low_selling_price) || 0;
                    item.original_price = basePrice;
                    const isNonTax = formData.invoice_type === 'Non-Tax Invoice';
                    item.price = (isNonTax || formData.include_vat) ? basePrice : Number((basePrice / 1.18).toFixed(2));

                    if (item.low_selling_price > 0 && item.price < item.low_selling_price) {
                        toast.error(`Unit price (LKR ${item.price.toFixed(2)}) is below the low selling price (LKR ${item.low_selling_price.toFixed(2)}) for "${item.item_name}".`);
                    }

                    const reqQty = Math.max(1, Math.round(Number(item.quantity) || 1));
                    if (reqQty > totalAvail) {
                        item.quantity = totalAvail;
                        toast.error(`Total stock is partially available (${totalAvail} unit(s)). Quantity restricted to ${totalAvail}.`);
                    } else {
                        item.quantity = reqQty;
                    }

                    // Open stock balance modal popup immediately for user visibility
                    setActiveItemIndexForModal(index);
                    setSelectedStockItemForModal(stockItem);
                    setIsStockBalanceModalOpen(true);
                }
            }
        } else if (field === 'warehouse_id') {
            if (!value) {
                item.warehouse_id = '';
                item.warehouse_name = '';
                item.location_code = '';
            } else if (item.item_id) {
                const wh = warehouses.find(w => String(w.id) === String(value));
                const whName = wh ? wh.warehouse_name : 'Selected Warehouse';
                const avail = getAvailableStock(item.item_id, value);

                if (avail <= 0) {
                    toast.error(`"${item.item_name || 'Selected Item'}" is OUT OF STOCK in ${whName}! Please select another warehouse.`);
                    item.warehouse_id = '';
                    item.warehouse_name = '';
                    item.location_code = '';
                    newItems[index] = item;
                    setItems(newItems);
                    return;
                } else {
                    item.warehouse_id = value;
                    item.warehouse_name = whName;
                    item.location_code = wh ? (wh.warehouse_code || 'MAIN') : 'MAIN';

                    const reqQty = Math.max(1, Math.round(Number(item.quantity) || 1));
                    if (reqQty > avail) {
                        item.quantity = avail;
                        toast.error(`Only ${avail} unit(s) available in ${whName}. Quantity restricted to ${avail}.`);
                    } else {
                        item.quantity = reqQty;
                    }
                }
            } else {
                item.warehouse_id = value;
                const wh = warehouses.find(w => String(w.id) === String(value));
                if (wh) {
                    item.warehouse_name = wh.warehouse_name;
                    item.location_code = wh.warehouse_code || 'MAIN';
                }
            }
        } else if (field === 'price') {
            const typedPrice = Math.max(0, Number(value) || 0);
            const isNonTax = formData.invoice_type === 'Non-Tax Invoice';
            const isExcludeVat = !isNonTax && !formData.include_vat;

            if (isExcludeVat) {
                // Treat manually typed price in Exclude VAT mode as VAT-inclusive
                item.original_price = typedPrice;
                item.price = Number((typedPrice / 1.18).toFixed(2));
            } else {
                item.price = value;
                item.original_price = typedPrice;
                const lowPrice = Number(item.low_selling_price || 0);
                if (lowPrice > 0 && typedPrice < lowPrice) {
                    toast.error(`Unit price (LKR ${typedPrice.toFixed(2)}) is below the low selling price (LKR ${lowPrice.toFixed(2)}) for "${item.item_name || 'this item'}".`);
                }
            }
        } else if (field === 'quantity') {
            if (value === '') {
                item.quantity = '';
            } else {
                const parsed = parseInt(value, 10);
                const inputQty = isNaN(parsed) ? 1 : Math.max(1, parsed);
                if (item.item_id && item.warehouse_id) {
                    const whName = item.warehouse_name || 'Selected Warehouse';
                    const avail = getAvailableStock(item.item_id, item.warehouse_id);

                    if (avail <= 0) {
                        toast.error(`"${item.item_name}" is OUT OF STOCK in ${whName}!`);
                        item.quantity = 0;
                    } else if (inputQty > avail) {
                        item.quantity = avail;
                        toast.error(`Cannot exceed available stock of ${avail} in ${whName}. Quantity restricted to ${avail}.`);
                    } else {
                        item.quantity = inputQty;
                    }
                } else if (item.item_id) {
                    const totalAvail = getAvailableStock(item.item_id);
                    if (totalAvail <= 0) {
                        toast.error(`"${item.item_name}" is OUT OF STOCK across warehouses!`);
                        item.quantity = 0;
                    } else if (inputQty > totalAvail) {
                        item.quantity = totalAvail;
                        toast.error(`Cannot exceed total available stock of ${totalAvail}. Quantity restricted to ${totalAvail}.`);
                    } else {
                        item.quantity = inputQty;
                    }
                } else {
                    item.quantity = inputQty;
                }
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

        const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
        const price = Math.max(0, Number(item.price) || 0);
        const discPct = Math.max(0, Number(item.discount_percentage) || 0);

        item.discount_amount = (price * qty * discPct) / 100;
        item.total = (price * qty) - item.discount_amount;

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { item_id: '', item_name: '', stock_number: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0, warehouse_id: '', warehouse_name: '', location_code: '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setEditingPrice(null);
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async (isPost = false) => {
        if (!formData.customer_id && !formData.customer_name?.trim()) {
            toast.error("Please select or enter a customer name");
            return;
        }

        if (formData.invoice_type === 'Tax Invoice' && !formData.customer_id) {
            toast.error("Please select a registered customer for Tax Invoice");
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

        // Low Selling Price Validation
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.item_id) {
                const itemPrice = Number(item.price) || 0;
                const lowPrice = Number(item.low_selling_price) || 0;
                if (lowPrice > 0 && itemPrice < lowPrice) {
                    toast.error(`Row #${i + 1} (${item.item_name || 'Item'}): Unit price (LKR ${itemPrice.toFixed(2)}) cannot be lower than the low selling price (LKR ${lowPrice.toFixed(2)}).`);
                    return;
                }
            }
        }

        // Stock Validation before creating/posting invoice
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            if (item.item_id) {
                if (!item.warehouse_id) {
                    toast.error(`Please select a warehouse for row #${i + 1} (${item.item_name || 'Item'})`);
                    return;
                }
                const avail = getAvailableStock(item.item_id, item.warehouse_id);
                const whName = item.warehouse_name || 'Selected Warehouse';
                if (avail <= 0) {
                    toast.error(`Row #${i + 1} (${item.item_name}): Item is OUT OF STOCK in ${whName}! Cannot generate invoice.`);
                    return;
                }
                if (Number(item.quantity) > avail) {
                    toast.error(`Row #${i + 1} (${item.item_name}): Quantity (${item.quantity}) exceeds available stock (${avail}) in ${whName}!`);
                    return;
                }
            }
        }

        // Credit Limit Validation
        if (getBasePaymentMode(formData.payment_mode) === 'Credit') {
            if (!formData.customer_id) {
                toast.error("Please select a customer for Credit invoice");
                return;
            }
            if (customerCreditInfo) {
                const availLimit = customerCreditInfo.available_credit_limit;
                if (grandTotal > availLimit) {
                    toast.error(
                        `Credit limit exceeded! Customer "${formData.customer_name || 'Selected Customer'}" has an available credit limit of LKR ${availLimit.toLocaleString('en-US', { minimumFractionDigits: 2 })}, but invoice total is LKR ${grandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}.`
                    );
                    return;
                }
            }
        }

        if (!formData.employee_id && !(editId && (formData.sales_code || formData.salesman_code))) {
            toast.error("Please select a Sales Person (Emp No | Emp Name)");
            return;
        }

        // IRD Validation
        if (formData.invoice_type === 'Tax Invoice') {
            if (!formData.customer_id) {
                toast.error("Please select a customer for Tax Invoice");
                return;
            }
            const cust = customers.find(c => String(c.id) === String(formData.customer_id)) || {
                customer_name: formData.customer_name,
                tin_number: formData.purchaser_tin,
                customer_mobile_number: formData.customer_tel
            };
            const val = validateTaxInvoiceCustomer(cust);
            if (!val.valid) {
                toast.error(val.error!);
                return;
            }
            if (!formData.place_of_supply) { toast.error("Place of Supply is mandatory"); return; }
            if (!formData.payment_mode) { toast.error("Payment Mode is mandatory"); return; }
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                customer_id: formData.customer_id ? Number(formData.customer_id) : null,
                customer_name: formData.customer_name ? String(formData.customer_name).trim() : null,
                discount_percentage: Number(formData.discount_percentage) || 0,
                items: items.filter(i => i.item_id).map(i => ({
                    ...i,
                    quantity: Math.max(0, Number(i.quantity) || 0),
                    price: Math.max(0, Number(i.price) || 0),
                    discount_percentage: Math.max(0, Number(i.discount_percentage) || 0),
                    discount_amount: Math.max(0, Number(i.discount_amount) || 0),
                    total: Math.max(0, Number(i.total) || 0),
                    warehouse_id: i.warehouse_id || null,
                    warehouse_name: i.warehouse_name || null,
                    location_code: i.location_code || null,
                })),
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
                employee_id: formData.employee_id ? Number(formData.employee_id) : null,
                sales_code: formData.sales_code || null,
                salesman_code: formData.salesman_code || null,
                category: 1,
                type: 1,
                crm_request_id: requestId,
                proforma_id: proformaIdParam,
                so_delivery_info: soDeliveryInfo,
                do_logistics: doLogisticsMap,
            };

            const activeEditId = editId || savedInvoiceId;
            const url = activeEditId ? `/api/sales/invoices/${activeEditId}` : '/api/sales/invoices';
            const method = activeEditId ? 'PUT' : 'POST';

            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to save");

            const savedId = activeEditId || resData.id;
            const savedInvoiceNumber = resData.invoice_number || formData.invoice_number || '';

            if (savedId) {
                setSavedInvoiceId(savedId);
            }
            if (savedInvoiceNumber && !formData.invoice_number) {
                setFormData(prev => ({ ...prev, invoice_number: savedInvoiceNumber }));
            }

            if (isPost && savedId) {
                await handlePost(savedId, true, savedInvoiceNumber);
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
        invoiceNumber: string;
        shouldNavigate: boolean;
        loading: boolean;
    }>({
        isOpen: false,
        invoiceId: null,
        invoiceNumber: '',
        shouldNavigate: true,
        loading: false,
    });

    const [postSuccessModal, setPostSuccessModal] = useState<{
        isOpen: boolean;
        invoiceId: string | number | null;
        invoiceNumber: string;
    }>({
        isOpen: false,
        invoiceId: null,
        invoiceNumber: '',
    });

    const handlePost = async (id: string | number, shouldNavigate = true, invoiceNumber = ''): Promise<boolean> => {
        setConfirmPostModal({
            isOpen: true,
            invoiceId: id,
            invoiceNumber: invoiceNumber || formData.invoice_number || '',
            shouldNavigate,
            loading: false
        });
        return false;
    };

    const executePost = async () => {
        if (!confirmPostModal.invoiceId) return;
        const { invoiceId, invoiceNumber } = confirmPostModal;
        setConfirmPostModal(prev => ({ ...prev, loading: true }));
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${invoiceId}/post`, {
                method: 'POST'
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to post");

            const confirmedInvoiceNumber = data.invoice_number || invoiceNumber || formData.invoice_number || '';
            setFormData(prev => ({
                ...prev,
                status: 2,
                invoice_number: confirmedInvoiceNumber || prev.invoice_number,
            }));
            setConfirmPostModal({ isOpen: false, invoiceId: null, invoiceNumber: '', shouldNavigate: true, loading: false });
            setPostSuccessModal({
                isOpen: true,
                invoiceId,
                invoiceNumber: confirmedInvoiceNumber,
            });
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
                    employee_id: data.employee_id || '',
                    sales_code: data.salesperson_emp_no || data.sales_code || '',
                    salesman_code: data.salesperson_name || data.salesman_code || '',
                    place_of_supply: data.place_of_supply || 'Colombo',
                    customer_address: cleanAddressString(data.customer_address),
                    invoice_date: data.invoice_date?.slice(0, 10) || '',
                    date_of_delivery: data.date_of_delivery?.slice(0, 10) || (data.status === 1 ? (data.invoice_date?.slice(0, 10) || new Date().toISOString().split('T')[0]) : ''),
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

    const loadProformaData = async (proformaId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/proforma-invoices/${proformaId}`);
            if (!res.ok) throw new Error("Failed to load proforma invoice");
            const data = await res.json();
            const invType = data.invoice_type === 'Non-Tax Invoice' ? 'Non-Tax Invoice' : 'Tax Invoice';
            setFormData(prev => ({
                ...prev,
                customer_id: data.customer_id || '',
                customer_name: data.customer_name || '',
                purchaser_tin: data.purchaser_tin || data.customer_tin || '',
                customer_address: cleanAddressString(data.customer_address),
                customer_email: data.customer_email || '',
                customer_tel: data.customer_tel || '',
                invoice_type: invType,
                include_vat: data.include_vat !== 0 && data.include_vat !== false,
                discount_percentage: Number(data.discount_percentage) || 0,
                discount_amount: Number(data.discount_amount) || 0,
                payment_mode: data.payment_mode || prev.payment_mode,
                place_of_supply: data.place_of_supply || prev.place_of_supply,
                date_of_delivery: data.date_of_delivery ? String(data.date_of_delivery).slice(0, 10) : prev.date_of_delivery,
                po_number: data.po_number || prev.po_number,
                ref_number: data.proforma_number ? `PI: ${data.proforma_number}` : prev.ref_number,
                additional_info: data.additional_info || '',
                remarks: data.remarks || '',
                sales_code: data.sales_code || prev.sales_code,
                salesman_code: data.salesman_code || prev.salesman_code,
            }));
            if (!data.customer_id && data.customer_name && invType !== 'Tax Invoice') {
                setIsManualCustomer(true);
            }
            if (Array.isArray(data.items) && data.items.length > 0) {
                setItems(data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    stock_number: it.stock_number || '',
                    quantity: Math.round(Number(it.quantity) || 0),
                    uom: it.uom || 'Pcs',
                    price: Number(it.price) || 0,
                    original_price: it.original_price !== null && it.original_price !== undefined ? Number(it.original_price) : undefined,
                    low_selling_price: Number(it.low_selling_price) || 0,
                    discount_percentage: Number(it.discount_percentage) || 0,
                    discount_amount: Number(it.discount_amount) || 0,
                    total: Number(it.total) || 0,
                    warehouse_id: it.warehouse_id || '',
                    warehouse_name: it.warehouse_name || '',
                    location_code: it.location_code || '',
                })));
            }
            if (Array.isArray(data.applied_taxes)) {
                setAppliedTaxes(data.applied_taxes.map((t: any) => ({ ...t, id: t.tax_id || t.id })));
            }
            toast.success(`Loaded Proforma Invoice ${data.proforma_number || ''}`);
        } catch (err: any) {
            toast.error(err.message || "Failed to load proforma invoice");
        }
    };

    // Initial Load for Edit, Request, DO, or Proforma Conversion
    useEffect(() => {
        if (editId) {
            loadInvoice(editId);
        } else if (proformaIdParam) {
            loadProformaData(proformaIdParam);
        } else if (requestId) {
            loadRequestData(requestId);
        } else if (doIdParam) {
            loadDOData(doIdParam);
        }
    }, [editId, proformaIdParam, requestId, doIdParam]);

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
            additionalInfo: formData.additional_info || formData.remarks || '',
            customer: {
                name: formData.customer_name || cust?.customer_name || 'N/A',
                address: cleanAddressString(formData.customer_address) || formatCustomerAddress(cust) || 'N/A',
                email: formData.customer_email || cust?.email || cust?.customer_email || 'N/A',
                tel: formData.customer_tel || cust?.telephone || cust?.phone || cust?.customer_tel || 'N/A',
                tin: formData.purchaser_tin || formData.customer_tin || cust?.tin_number || '',
            },
            supplier: formData.supplier_tin ? { tin: formData.supplier_tin } : undefined,
            items: items.filter(i => i.item_id).map(item => ({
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
            appliedTaxes: appliedTaxes.map(tax => ({
                tax_name: tax.tax_name,
                tax_rate: Number(tax.tax_rate) || 0,
                tax_amount: discountedNetTotal * (Number(tax.tax_rate) || 0) / 100,
            })),
            grandTotal,
            paymentMode: formData.payment_mode,
            salesCode: formData.sales_code || '',
            salesmanCode: formData.salesman_code || '',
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

    const selectedCustomer = formData.customer_id
        ? customers.find(c => String(c.id) === String(formData.customer_id))
        : null;
    const displayedCustomerName = formData.customer_name || selectedCustomer?.customer_name || '';
    const displayedCustomerAddress = cleanAddressString(formData.customer_address) || formatCustomerAddress(selectedCustomer);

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
                    <div className="flex items-center justify-between mb-1">
                        <label className={`block text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                        {formData.invoice_type !== 'Tax Invoice' && !formData.do_id && (
                            <button
                                type="button"
                                onClick={() => setIsManualCustomer(!isManualCustomer)}
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                            >
                                {isManualCustomer ? 'Select from customer list' : 'Type customer name directly'}
                            </button>
                        )}
                    </div>

                    {isManualCustomer && formData.invoice_type !== 'Tax Invoice' ? (
                        <div className="space-y-1.5">
                            <input
                                type="text"
                                value={formData.customer_name || ''}
                                onChange={e => setFormData(prev => ({
                                    ...prev,
                                    customer_id: '',
                                    customer_name: e.target.value
                                }))}
                                placeholder="Type Customer Name (e.g. Thivi)..."
                                className={`w-full p-2.5 text-base rounded-xl border outline-none font-medium transition-all ${
                                    isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400' : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                                } focus:ring-2 focus:ring-blue-500`}
                            />
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span>Ad-hoc / Walk-in Customer for Non-Tax Invoice</span>
                                <button
                                    type="button"
                                    onClick={() => setIsManualCustomer(false)}
                                    className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                                >
                                    Switch to search list
                                </button>
                            </div>
                        </div>
                    ) : (
                        <SearchableSelect
                            options={mapCustomersToOptions(customers)}
                            value={String(formData.customer_id || (formData.customer_name ? formData.customer_name : ''))}
                            customLabel={formData.customer_name}
                            allowCustom={formData.invoice_type !== 'Tax Invoice'}
                            onChange={(custId, opt) => {
                                if (!custId) {
                                    setFormData(prev => ({
                                        ...prev,
                                        customer_id: '',
                                        purchaser_tin: '',
                                        customer_name: '',
                                        customer_address: '',
                                        customer_email: '',
                                        customer_tel: ''
                                    }));
                                    return;
                                }
                                const cust = customers.find(c => String(c.id) === String(custId));
                                if (cust) {
                                    if (formData.invoice_type === 'Tax Invoice') {
                                        const val = validateTaxInvoiceCustomer(cust);
                                        if (!val.valid) {
                                            toast.error(val.error!);
                                            return;
                                        }
                                    }
                                    setFormData(prev => ({
                                        ...prev,
                                        customer_id: cust.id,
                                        purchaser_tin: cust?.tin_number || cust?.customer_vat_number || '',
                                        customer_name: cust?.customer_name || '',
                                        customer_address: formatCustomerAddress(cust),
                                        customer_email: cust?.customer_email || cust?.email || '',
                                        customer_tel: cust?.customer_mobile_number || cust?.customer_fixed_phone_number || ''
                                    }));
                                } else {
                                    // Custom typed customer name
                                    const customName = String(opt?.label || custId).trim();
                                    setFormData(prev => ({
                                        ...prev,
                                        customer_id: '',
                                        customer_name: customName,
                                        purchaser_tin: '',
                                        customer_address: '',
                                        customer_email: '',
                                        customer_tel: ''
                                    }));
                                }
                            }}
                            disabled={!!formData.do_id || (!!requestId && Boolean(formData.customer_id && formData.customer_id !== '0' && formData.customer_id !== 0))}
                            isDark={isDark}
                            placeholder="Type or select Customer..."
                        />
                    )}

                    {/* Indicator if custom customer name is selected via SearchableSelect */}
                    {formData.customer_name && !formData.customer_id && formData.invoice_type !== 'Tax Invoice' && !isManualCustomer && (
                        <div className="mt-1.5 flex items-center justify-between text-xs px-1">
                            <span className="text-blue-600 dark:text-blue-400 font-semibold flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-blue-500 inline-block animate-pulse"></span>
                                Custom Customer: <strong>{formData.customer_name}</strong>
                            </span>
                            <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, customer_name: '', customer_id: '' }))}
                                className="text-gray-400 hover:text-rose-500 underline text-[11px]"
                            >
                                Clear
                            </button>
                        </div>
                    )}

                    {(Boolean(formData.customer_id) || Boolean(displayedCustomerAddress)) && !isManualCustomer && (
                        <div
                            className={`mt-2 p-2.5 rounded-lg border text-xs ${
                                isDark
                                    ? 'bg-gray-800/70 border-gray-700 text-gray-200'
                                    : 'bg-gray-50 border-gray-200 text-gray-700'
                            }`}
                        >
                            <div className={`font-semibold text-xs leading-snug break-words ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                {displayedCustomerName || 'Selected Customer'}
                            </div>
                            <div className={`mt-1 flex items-start gap-1.5 leading-snug break-words ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                                <FiMapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-blue-500" />
                                <span className={!displayedCustomerAddress ? 'italic opacity-75' : ''}>
                                    {displayedCustomerAddress || 'No address available'}
                                </span>
                            </div>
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

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {formData.invoice_type === 'Tax Invoice' && <span className="text-red-500">* </span>}
                        Payment Mode
                    </label>
                    <div className="flex gap-2">
                        <select
                            value={getBasePaymentMode(formData.payment_mode)}
                            disabled={formData.status > 1}
                            onChange={e => {
                                const mode = e.target.value;
                                if (mode === 'Credit') {
                                    const period = getCreditPeriod(formData.payment_mode);
                                    setFormData({ ...formData, payment_mode: `Credit || ${period}` });
                                } else {
                                    setFormData({ ...formData, payment_mode: mode });
                                }
                            }}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                        >
                            <option value="">Select Mode</option>
                            <option value="Cash">Cash</option>
                            <option value="Cheque">Cheque</option>
                            <option value="Bank Transfer">Bank Transfer</option>
                            <option value="Credit Card">Credit Card</option>
                            <option value="Credit">Credit</option>
                        </select>

                        {getBasePaymentMode(formData.payment_mode) === 'Credit' && (
                            <select
                                value={getCreditPeriod(formData.payment_mode)}
                                disabled={formData.status > 1}
                                onChange={e => {
                                    const period = e.target.value;
                                    setFormData({ ...formData, payment_mode: `Credit || ${period}` });
                                }}
                                className={`w-36 p-2 border rounded-lg font-semibold ${isDark ? 'bg-blue-900/30 border-blue-600 text-blue-300' : 'bg-blue-50 border-blue-300 text-blue-700'} disabled:opacity-50`}
                            >
                                <option value="30 days">30 days</option>
                                <option value="60 days">60 days</option>
                                <option value="90 days">90 days</option>
                            </select>
                        )}
                    </div>
                </div>

                {formData.invoice_type === 'Tax Invoice' && (
                    <>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}><span className="text-red-500">*</span> Place of Supply</label>
                            <select
                                value={formData.place_of_supply || 'Colombo'}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, place_of_supply: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            >
                                {formData.place_of_supply && !SRI_LANKA_DISTRICTS.includes(formData.place_of_supply) && (
                                    <option value={formData.place_of_supply}>{formData.place_of_supply}</option>
                                )}
                                {SRI_LANKA_DISTRICTS.map(district => (
                                    <option key={district} value={district}>{district}</option>
                                ))}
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
                        <div className="md:col-span-3">
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Additional Information (if any)</label>
                            <input
                                type="text"
                                placeholder="Enter any additional information..."
                                value={formData.additional_info || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, additional_info: e.target.value })}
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
                                switchToTaxInvoice();
                            }}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Tax
                        </button>
                        <button
                            onClick={() => {
                                setFormData(prev => ({ ...prev, invoice_type: 'Non-Tax Invoice', include_vat: false }));
                                setItems(prevItems => prevItems.map(item => {
                                    if (!item.item_id) return item;
                                    const basePrice = Number(item.original_price ?? item.price) || 0;
                                    const qty = Math.max(0, Math.round(Number(item.quantity) || 0));
                                    const discPct = Math.max(0, Number(item.discount_percentage) || 0);
                                    const discAmt = (basePrice * qty * discPct) / 100;
                                    const total = (basePrice * qty) - discAmt;
                                    return {
                                        ...item,
                                        original_price: basePrice,
                                        price: basePrice,
                                        discount_amount: discAmt,
                                        total: total
                                    };
                                }));
                            }}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Non-Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Non-Tax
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

                {/* Manually Selected Sales Person: EMP NO | EMP NAME */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Emp No | Emp Name
                        <span className="text-red-500 ml-1">*</span>
                        <span className="ml-1 text-xs text-gray-400 font-normal">(Sales Person)</span>
                    </label>
                    <SearchableSelect
                        options={mapEmployeesToOptions(employees)}
                        value={formData.employee_id ? String(formData.employee_id) : ''}
                        onChange={(val, opt) => {
                            if (!val) {
                                setFormData(prev => ({
                                    ...prev,
                                    employee_id: '',
                                    sales_code: '',
                                    salesman_code: ''
                                }));
                                return;
                            }
                            const empData = opt?.data || employees.find(e => String(e.id) === String(val));
                            const empNo = empData?.empNo || String(empData?.employee_reg_no || '').trim() || `EMP-${val}`;
                            const empName = empData?.empName || String(empData?.employee_fullname || empData?.employee_name_with_initial || '').trim();
                            setFormData(prev => ({
                                ...prev,
                                employee_id: val,
                                sales_code: empNo,
                                salesman_code: empName
                            }));
                        }}
                        placeholder="Select Sales Person..."
                        searchPlaceholder="Type Emp No or Name to search..."
                        isDark={isDark}
                        small={true}
                        required={true}
                    />
                    {!formData.employee_id && (formData.sales_code || formData.salesman_code) && (
                        <p className={`text-xs mt-1 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                            Current: {[formData.sales_code, formData.salesman_code].filter(Boolean).join(' | ')}
                        </p>
                    )}
                </div>

                {/* Customer Credit Limit Summary Banner */}
                {getBasePaymentMode(formData.payment_mode) === 'Credit' && formData.customer_id && (
                    <div className={`col-span-1 md:col-span-3 p-4 rounded-xl border transition-all ${customerCreditInfo && customerCreditInfo.available_credit_limit < grandTotal
                        ? (isDark ? 'bg-red-950/40 border-red-500/50 text-red-300' : 'bg-red-50 border-red-200 text-red-800')
                        : (isDark ? 'bg-blue-950/30 border-blue-500/40 text-blue-300' : 'bg-blue-50/70 border-blue-200 text-blue-900')
                        }`}>
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className={`p-2.5 rounded-lg font-bold text-lg ${customerCreditInfo && customerCreditInfo.available_credit_limit < grandTotal
                                    ? 'bg-red-600 text-white'
                                    : 'bg-blue-600 text-white'
                                    }`}>
                                    💳
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm uppercase tracking-wide">
                                        Customer Credit Limit Summary ({formData.customer_name || 'Selected Customer'})
                                    </h4>
                                    <p className="text-xs opacity-80">
                                        Credit invoice amounts are validated against customer's available credit limit.
                                    </p>
                                </div>
                            </div>

                            {customerCreditInfo ? (
                                <div className="flex flex-wrap gap-3 text-xs font-medium">
                                    <div className="bg-white/40 dark:bg-black/40 px-3 py-1.5 rounded-lg border border-current/10">
                                        <span className="block opacity-70">Assigned Limit</span>
                                        <span className="text-sm font-bold">LKR {customerCreditInfo.credit_limit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="bg-white/40 dark:bg-black/40 px-3 py-1.5 rounded-lg border border-current/10">
                                        <span className="block opacity-70">Used / Outstanding</span>
                                        <span className="text-sm font-bold text-amber-600 dark:text-amber-400">LKR {customerCreditInfo.used_credit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="bg-white/40 dark:bg-black/40 px-3 py-1.5 rounded-lg border border-current/10">
                                        <span className="block opacity-70">Available Credit</span>
                                        <span className={`text-sm font-bold ${customerCreditInfo.available_credit_limit < grandTotal ? 'text-red-600 dark:text-red-400 font-extrabold' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                            LKR {customerCreditInfo.available_credit_limit.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <span className="text-xs italic opacity-70">Loading credit limit...</span>
                            )}
                        </div>

                        {customerCreditInfo && grandTotal > 0 && (
                            <div className="mt-3 pt-2 border-t border-current/10 text-xs flex justify-between items-center font-semibold">
                                {grandTotal > customerCreditInfo.available_credit_limit ? (
                                    <span className="text-red-600 dark:text-red-400 flex items-center gap-1 font-bold">
                                        ⚠️ EXCEEDS AVAILABLE CREDIT LIMIT BY LKR {(grandTotal - customerCreditInfo.available_credit_limit).toLocaleString('en-US', { minimumFractionDigits: 2 })}! Cannot generate invoice on Credit.
                                    </span>
                                ) : (
                                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                        ✓ Within Credit Limit (LKR {(customerCreditInfo.available_credit_limit - grandTotal).toLocaleString('en-US', { minimumFractionDigits: 2 })} remaining after this invoice)
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Logistics & Delivery Information Section */}
            <div className={`p-6 rounded-xl shadow-md border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div className="flex items-center space-x-2 mb-4">
                    <FiTruck className="text-blue-500 w-5 h-5" />
                    <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Logistics & Delivery Details <span className="text-xs text-blue-500 font-normal">(Optional)</span>
                    </h3>
                </div>

                {/* Sales Order Delivery Information */}
                <div className="mb-6 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
                        Sales Order Shipment Details
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-xs font-medium mb-1">Receiver Name</label>
                            <input
                                type="text"
                                value={soDeliveryInfo.receiver_name}
                                onChange={e => setSoDeliveryInfo({ ...soDeliveryInfo, receiver_name: e.target.value })}
                                placeholder="Name of recipient"
                                className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Place of Delivery</label>
                            <input
                                type="text"
                                value={soDeliveryInfo.delivery_place}
                                onChange={e => setSoDeliveryInfo({ ...soDeliveryInfo, delivery_place: e.target.value })}
                                placeholder="e.g. Colombo Warehouse"
                                className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Delivery Address</label>
                            <input
                                type="text"
                                value={soDeliveryInfo.delivery_address}
                                onChange={e => setSoDeliveryInfo({ ...soDeliveryInfo, delivery_address: e.target.value })}
                                placeholder="Full street address"
                                className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Delivery Date</label>
                            <input
                                type="date"
                                value={soDeliveryInfo.delivery_date}
                                onChange={e => setSoDeliveryInfo({ ...soDeliveryInfo, delivery_date: e.target.value })}
                                className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                            />
                        </div>
                    </div>
                </div>

                {/* Delivery Order Logistics Per Location */}
                <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
                        Location-Wise Delivery Order Details {distinctWarehouses.length > 1 && `(${distinctWarehouses.length} Locations)`}
                    </h4>
                    <div className="space-y-4">
                        {distinctWarehouses.length === 0 ? (
                            <p className="text-xs text-gray-400 italic">Select items and locations below to configure vehicle & delivery details.</p>
                        ) : (
                            distinctWarehouses.map(wh => {
                                const currentDo = doLogisticsMap[wh.id] || { vehicle_number: '', receiver_name: '', nic_no: '', remarks: '' };
                                const updateDoField = (field: string, val: string) => {
                                    setDoLogisticsMap(prev => ({
                                        ...prev,
                                        [wh.id]: {
                                            ...(prev[wh.id] || { vehicle_number: '', receiver_name: '', nic_no: '', remarks: '' }),
                                            [field]: val
                                        }
                                    }));
                                };

                                return (
                                    <div key={wh.id} className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/40 dark:bg-blue-950/20">
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-sm font-bold text-blue-700 dark:text-blue-400 flex items-center space-x-2">
                                                <FiTruck className="w-4 h-4" />
                                                <span>Delivery Order Details for: <strong>{wh.name}</strong> {wh.code ? `(${wh.code})` : ''}</span>
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Vehicle Number</label>
                                                <input
                                                    type="text"
                                                    value={currentDo.vehicle_number}
                                                    onChange={e => updateDoField('vehicle_number', e.target.value)}
                                                    placeholder="e.g. WP-CAB-1234"
                                                    className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Driver / Receiver NIC</label>
                                                <input
                                                    type="text"
                                                    value={currentDo.nic_no}
                                                    onChange={e => updateDoField('nic_no', e.target.value)}
                                                    placeholder="e.g. 199012345678"
                                                    className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Receiver Name</label>
                                                <input
                                                    type="text"
                                                    value={currentDo.receiver_name}
                                                    onChange={e => updateDoField('receiver_name', e.target.value)}
                                                    placeholder="Recipient name"
                                                    className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium mb-1">Remarks</label>
                                                <input
                                                    type="text"
                                                    value={currentDo.remarks}
                                                    onChange={e => updateDoField('remarks', e.target.value)}
                                                    placeholder="Special instructions..."
                                                    className={`w-full p-2 text-sm border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300'}`}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Invoice Items</h3>
                <table className="w-full min-w-[1100px] text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2.5 w-12 text-center">#</th>
                            <th className="py-2.5 min-w-[240px]">Item</th>
                            <th className="py-2.5 min-w-[200px]">Warehouse / Loc</th>
                            <th className="py-2.5 min-w-[100px] w-28 text-center">Qty</th>
                            <th className="py-2.5 min-w-[110px] w-28 text-center">Unit</th>
                            <th className="py-2.5 min-w-[140px] w-36 text-center">Unit Price</th>
                            <th className="py-2.5 min-w-[110px] w-28 text-center whitespace-nowrap">Disc %</th>
                            <th className="py-2.5 min-w-[130px] w-36 text-right">Total</th>
                            <th className="py-2.5 w-12"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <td className={`py-2 text-sm font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                    {index + 1}
                                </td>
                                <td className="py-2 min-w-[220px]">
                                    <SearchableSelect
                                        options={mapStockItemsToOptions(stockItems)}
                                        value={item.item_id}
                                        onChange={(val) => handleItemChange(index, 'item_id', val)}
                                        disabled={formData.status > 1}
                                        isDark={isDark}
                                        small={true}
                                        placeholder="Type or select Item..."
                                    />
                                </td>
                                <td className="py-2 min-w-[180px]">
                                    <SearchableSelect
                                        options={warehouses.map(w => ({ value: w.id, label: w.warehouse_name, subLabel: w.warehouse_code }))}
                                        value={item.warehouse_id}
                                        onChange={(val) => handleItemChange(index, 'warehouse_id', val)}
                                        disabled={formData.status > 1}
                                        isDark={isDark}
                                        small={true}
                                        placeholder="Select Warehouse..."
                                    />
                                    {item.item_id && (
                                        <div className="text-[10px] font-bold mt-1">
                                            {item.warehouse_id ? (
                                                (() => {
                                                    const avail = getAvailableStock(item.item_id, item.warehouse_id);
                                                    return avail > 0 ? (
                                                        <span className="text-emerald-600 dark:text-emerald-400">Available: {avail} {item.uom || ''}</span>
                                                    ) : (
                                                        <span className="text-red-600 dark:text-red-400 font-extrabold">OUT OF STOCK</span>
                                                    );
                                                })()
                                            ) : (
                                                (() => {
                                                    const totalAvail = getAvailableStock(item.item_id);
                                                    return totalAvail > 0 ? (
                                                        <span className="text-blue-600 dark:text-blue-400">Total Stock: {totalAvail} {item.uom || ''}</span>
                                                    ) : (
                                                        <span className="text-red-600 dark:text-red-400 font-extrabold">OUT OF STOCK</span>
                                                    );
                                                })()
                                            )}
                                        </div>
                                    )}
                                </td>
                                <td className="py-2 min-w-[100px] w-28 px-1">
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={item.quantity}
                                        disabled={formData.status > 1}
                                        onFocus={(e) => e.target.select()}
                                        onClick={(e) => (e.target as HTMLInputElement).select()}
                                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-2 text-center font-medium border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className="py-2 min-w-[110px] w-28 px-1">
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
                                <td className="py-2 min-w-[140px] w-36 px-1">
                                    <input
                                        type="number"
                                        value={editingPrice?.index === index ? editingPrice.value : item.price}
                                        disabled={formData.status > 1}
                                        onFocus={(e) => e.target.select()}
                                        onClick={(e) => (e.target as HTMLInputElement).select()}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            const isExcludeVat = formData.invoice_type !== 'Non-Tax Invoice' && !formData.include_vat;
                                            if (isExcludeVat) {
                                                setEditingPrice({ index, value: val });
                                            }
                                            handleItemChange(index, 'price', val);
                                        }}
                                        onBlur={() => {
                                            if (editingPrice?.index === index) {
                                                setEditingPrice(null);
                                                const effectivePrice = Number(item.price) || 0;
                                                const lowPrice = Number(item.low_selling_price || 0);
                                                if (lowPrice > 0 && effectivePrice < lowPrice) {
                                                    toast.error(`Unit price (LKR ${effectivePrice.toFixed(2)}) is below the low selling price (LKR ${lowPrice.toFixed(2)}) for "${item.item_name || 'this item'}".`);
                                                }
                                            }
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                (e.target as HTMLInputElement).blur();
                                            }
                                        }}
                                        className={`w-full p-2 text-right font-medium border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} ${item.item_id && item.low_selling_price && Number(item.price || 0) < Number(item.low_selling_price) ? 'border-red-500 text-red-600 font-bold bg-red-50 dark:bg-red-900/20' : ''} disabled:opacity-50`}
                                    />
                                    {item.item_id && Boolean(item.low_selling_price) && Number(item.low_selling_price) > 0 && (
                                        <div className={`text-[10px] mt-0.5 font-semibold text-right ${Number(item.price || 0) < Number(item.low_selling_price)
                                            ? 'text-red-600 dark:text-red-400 font-bold'
                                            : 'text-gray-400 dark:text-gray-500'
                                            }`}>
                                            Low price: LKR {Number(item.low_selling_price).toFixed(2)}
                                        </div>
                                    )}
                                </td>
                                <td className="py-2 min-w-[110px] w-28 px-1">
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.1"
                                        onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                                        value={item.discount_percentage}
                                        disabled={formData.status > 1}
                                        onFocus={(e) => e.target.select()}
                                        onClick={(e) => (e.target as HTMLInputElement).select()}
                                        onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)}
                                        className={`w-full p-2 text-center font-medium border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className={`py-2 min-w-[130px] w-36 px-2 text-right font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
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
                            max="100"
                            step="0.01"
                            onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                            value={formData.discount_percentage}
                            disabled={formData.status > 1}
                            onFocus={(e) => e.target.select()}
                            onChange={e => setFormData({ ...formData, discount_percentage: Number(e.target.value) || 0 })}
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
                                    if (switchToTaxInvoice()) {
                                        setShowTypeModal(false);
                                    }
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
                onCancel={() => setConfirmPostModal({ isOpen: false, invoiceId: null, invoiceNumber: '', shouldNavigate: true, loading: false })}
            />

            {/* Invoice Posted Success Confirmation Card */}
            {postSuccessModal.isOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                    <div
                        className={`w-full max-w-md rounded-2xl p-8 shadow-2xl border text-center transition-all ${
                            isDark
                                ? 'bg-gray-900 border-gray-800 text-gray-100'
                                : 'bg-white border-gray-100 text-gray-900'
                        }`}
                    >
                        <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
                            isDark ? 'bg-emerald-900/40 text-emerald-400' : 'bg-emerald-100 text-emerald-600'
                        }`}>
                            <FiCheckCircle className="w-9 h-9" />
                        </div>

                        <h3 className="mt-5 text-xl font-bold tracking-tight">
                            Invoice Created Successfully
                        </h3>
                        <p className={`mt-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            Your invoice has been posted and finalized successfully.
                        </p>

                        <div className={`mt-5 py-3 px-4 rounded-xl border ${
                            isDark
                                ? 'bg-gray-800/80 border-gray-700'
                                : 'bg-emerald-50/70 border-emerald-200'
                        }`}>
                            <span className={`block text-xs font-semibold uppercase tracking-wider ${
                                isDark ? 'text-gray-400' : 'text-emerald-700'
                            }`}>
                                Invoice Number
                            </span>
                            <span className={`mt-1 block text-xl font-extrabold tracking-wide break-all ${
                                isDark ? 'text-emerald-400' : 'text-emerald-700'
                            }`}>
                                {postSuccessModal.invoiceNumber || `#${postSuccessModal.invoiceId}`}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                const targetId = postSuccessModal.invoiceId;
                                setPostSuccessModal({ isOpen: false, invoiceId: null, invoiceNumber: '' });
                                navigate(targetId ? `/sales/invoices?highlight=${targetId}` : '/sales/invoices');
                            }}
                            className="mt-6 w-full py-2.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.98]"
                        >
                            Okay
                        </button>
                    </div>
                </div>
            )}

            {/* Stock Balance Popup Window */}
            <ItemStockBalanceModal
                isOpen={isStockBalanceModalOpen}
                onClose={() => setIsStockBalanceModalOpen(false)}
                stockItem={selectedStockItemForModal}
                isDark={isDark}
                onSelectWarehouse={(row) => {
                    if (activeItemIndexForModal !== null) {
                        const currentItem = items[activeItemIndexForModal];
                        const wh = warehouses.find(w => String(w.id) === String(row.warehouse_id) || w.warehouse_name === row.warehouse_name);
                        const whId = wh ? wh.id : (row.warehouse_id || '');
                        const whName = row.warehouse_name || wh?.warehouse_name || 'Warehouse';
                        const locCode = row.location_code || wh?.warehouse_code || '';
                        const avail = Math.max(0, (Number(row.qty_on_hand || 0) - Number(row.qty_reserved || 0)));

                        if (avail <= 0) {
                            toast.error(`"${currentItem?.item_name || 'Selected Item'}" is OUT OF STOCK in ${whName}! Please select another location.`);
                            return;
                        }

                        const curQty = Math.max(1, Math.round(Number(currentItem?.quantity) || 1));
                        const finalQty = curQty > avail ? avail : curQty;

                        if (curQty > avail) {
                            toast.error(`Stock is partially available (${avail} unit(s)) in ${whName}. Quantity restricted to ${avail}.`);
                        } else {
                            toast.success(`Selected location: ${whName || locCode}`);
                        }

                        setItems(prev => {
                            const copy = [...prev];
                            if (copy[activeItemIndexForModal]) {
                                const targetItem = { ...copy[activeItemIndexForModal] };
                                targetItem.warehouse_id = whId;
                                targetItem.warehouse_name = whName;
                                targetItem.location_code = locCode;
                                targetItem.quantity = finalQty;

                                const price = Math.max(0, Number(targetItem.price) || 0);
                                const discPct = Math.max(0, Number(targetItem.discount_percentage) || 0);
                                targetItem.discount_amount = (price * targetItem.quantity * discPct) / 100;
                                targetItem.total = (price * targetItem.quantity) - targetItem.discount_amount;

                                copy[activeItemIndexForModal] = targetItem;
                            }
                            return copy;
                        });
                    }
                }}
            />
        </div>
    );
};

export default InvoiceCreate;

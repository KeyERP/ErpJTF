import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { buildApiUrl } from '../../utils/api';
import {
  FiShoppingCart,
  FiBox,
  FiLayers,
  FiTruck,
  FiRefreshCcw,
  FiSliders,
  FiSearch,
  FiPlus,
  FiTrash2,
  FiPrinter,
  FiDownload,
  FiCheckCircle,
  FiDollarSign,
  FiUser,
  FiCalendar,
  FiFileText,
  FiAlertCircle,
  FiAlertTriangle,
  FiTrendingUp,
  FiGrid,
  FiList,
  FiXCircle,
  FiEdit2
} from 'react-icons/fi';
import { useBarcodeScanner } from '../../hooks/useBarcodeScanner';

import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import { generateInvoicePDF, type InvoicePDFData } from '../../utils/generateInvoicePDF';
import { generateRetailThermalInvoice, type RetailThermalInvoiceData } from '../../utils/generateRetailThermalInvoice';

interface CartItem {
  id: number;
  stock_number: string;
  name: string;
  unit_price: number;
  qty: number;
  max_qty: number;
}

export const RetailSales: React.FC = () => {
  const { currentTheme } = useTheme();
  const { currency, formatMoney } = useCurrency();
  const { user, hasPermission, isAdmin } = useAuth();
  const isDark = currentTheme === 'theme_dark_pro';

  const { tab } = useParams<{ tab?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Active Tab State
  const [activeTab, setActiveTab] = useState<
    'pos' | 'invoices' | 'inventory' | 'balances' | 'suppliers' | 'grn' | 'returns' | 'adjustments'
  >('pos');

  // Sync URL route tab or query parameter with activeTab state
  useEffect(() => {
    const rawTab = tab || searchParams.get('tab') || 'pos';
    const validTabs = ['pos', 'invoices', 'inventory', 'balances', 'suppliers', 'grn', 'returns', 'adjustments'];
    if (validTabs.includes(rawTab)) {
      setActiveTab(rawTab as any);
    }
  }, [tab, searchParams]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId as any);
    navigate(`/retail-sales/${tabId}`);
  };

  // Loading States
  const [loading, setLoading] = useState<boolean>(false);
  const [summary, setSummary] = useState<any>({
    total_sales: 0,
    total_revenue: 0,
    total_items: 0,
    total_stock_qty: 0,
    total_suppliers: 0,
    total_grn: 0,
    total_returns: 0,
    total_adjustments: 0
  });

  // POS State
  const [posItems, setPosItems] = useState<any[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(18); // standard default VAT %
  const [cashTendered, setCashTendered] = useState<string>('');
  const [activeInvoice, setActiveInvoice] = useState<any | null>(null);

  // Tab Data States
  const [pastInvoices, setPastInvoices] = useState<any[]>([]);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [inventoryList, setInventoryList] = useState<any[]>([]);
  const [stockBalances, setStockBalances] = useState<any[]>([]);
  const [balanceSearchQuery, setBalanceSearchQuery] = useState('');
  const [balanceFilterMode, setBalanceFilterMode] = useState<'all' | 'in_stock' | 'out_of_stock'>('all');
  const [supplierList, setSupplierList] = useState<any[]>([]);
  const [grnList, setGrnList] = useState<any[]>([]);
  const [returnsList, setReturnsList] = useState<any[]>([]);
  const [adjustmentsList, setAdjustmentsList] = useState<any[]>([]);

  // Retail GRN Creation Modal State
  const [isGrnModalOpen, setIsGrnModalOpen] = useState<boolean>(false);
  const [newGrnData, setNewGrnData] = useState<{
    supplier_id: string;
    po_number: string;
    grn_date: string;
    items: Array<{ item_id: string; quantity: number; unit_price: number }>;
  }>({
    supplier_id: '',
    po_number: '',
    grn_date: new Date().toISOString().split('T')[0],
    items: [{ item_id: '', quantity: 1, unit_price: 0 }]
  });

  // Invoice Cancellation Modal State
  const [cancelInvoiceTarget, setCancelInvoiceTarget] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  // Dynamic Price Update Modal State
  const [priceEditTarget, setPriceEditTarget] = useState<any | null>(null);
  const [newPriceValue, setNewPriceValue] = useState<string>('');
  const [isUpdatingPrice, setIsUpdatingPrice] = useState<boolean>(false);

  // Fetch initial summary, POS, suppliers, and invoice data
  useEffect(() => {
    fetchSummary();
    fetchPosItems();
    fetchInvoices();
    fetchSuppliers();
  }, []);

  // Fetch data when switching tabs
  useEffect(() => {
    if (activeTab === 'invoices') fetchInvoices();
    if (activeTab === 'inventory') fetchInventory();
    if (activeTab === 'balances') fetchStockBalances();
    if (activeTab === 'suppliers') fetchSuppliers();
    if (activeTab === 'grn') {
      fetchGrn();
      fetchSuppliers();
    }
    if (activeTab === 'returns') fetchReturns();
    if (activeTab === 'adjustments') fetchAdjustments();
  }, [activeTab]);

  // Ensure suppliers and stock items are loaded whenever GRN Modal is opened
  useEffect(() => {
    if (isGrnModalOpen) {
      fetchSuppliers();
      fetchPosItems();
    }
  }, [isGrnModalOpen]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/invoices'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setPastInvoices(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch past invoices', err);
    } finally {
      setLoading(false);
    }
  };

  // Cancel Retail Invoice Handler
  const handleCancelInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelInvoiceTarget) return;

    setIsCancelling(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl(`/api/accounts-finance/retail-sales/invoices/${cancelInvoiceTarget.id}/cancel`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ cancellation_reason: cancelReason })
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || `Invoice ${cancelInvoiceTarget.invoice_number} cancelled and stock restored!`);
        setCancelInvoiceTarget(null);
        setCancelReason('');
        fetchInvoices();
        fetchPosItems();
        fetchStockBalances();
        fetchSummary();
      } else {
        toast.error(json.message || 'Failed to cancel invoice');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error communicating with server');
    } finally {
      setIsCancelling(false);
    }
  };

  // Dynamic Price Update Handler
  const handleUpdatePriceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!priceEditTarget) return;

    const numericPrice = parseFloat(newPriceValue);
    if (isNaN(numericPrice) || numericPrice < 0) {
      toast.error('Please enter a valid non-negative price amount.');
      return;
    }

    setIsUpdatingPrice(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl(`/api/accounts-finance/retail-sales/stock-items/${priceEditTarget.id}/price`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ unit_price: numericPrice })
      });
      const json = await res.json();
      if (json.success) {
        toast.success(`Price updated to LKR ${numericPrice.toFixed(2)} for ${priceEditTarget.name || priceEditTarget.stock_number}!`);
        setPriceEditTarget(null);
        setNewPriceValue('');
        fetchPosItems();
      } else {
        toast.error(json.message || 'Failed to update stock price');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error updating price');
    } finally {
      setIsUpdatingPrice(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/summary'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) setSummary(json.data);
    } catch (err) {
      console.error('Failed to fetch retail summary', err);
    }
  };

  const fetchPosItems = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/pos-items'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) {
        setPosItems(json.data);
      } else {
        // Fallback mock items if server DB table empty
        setPosItems(getMockItems());
      }
    } catch (err) {
      setPosItems(getMockItems());
    } finally {
      setLoading(false);
    }
  };

  const fetchInventory = async () => {
    fetchPosItems();
  };

  const fetchStockBalances = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/stock-balances'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data.length > 0) {
        setStockBalances(json.data);
      } else {
        setStockBalances([
          { id: 1, stock_number: 'SKU-1001', item_name: 'Retail Item A', warehouse_name: 'Main Warehouse', qty_on_hand: 150, qty_reserved: 10 },
          { id: 2, stock_number: 'SKU-1002', item_name: 'Retail Item B', warehouse_name: 'Store Front POS', qty_on_hand: 85, qty_reserved: 5 },
          { id: 3, stock_number: 'SKU-1003', item_name: 'Retail Item C', warehouse_name: 'Main Warehouse', qty_on_hand: 320, qty_reserved: 0 }
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/suppliers'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data.length > 0) {
        setSupplierList(json.data);
      } else {
        setSupplierList([
          { id: 1, supplier_name: 'Apex Retail Distributors', contact_person: 'John Miller', email: 'john@apexdist.com', phone: '+1 555-0192', status: 'Active' },
          { id: 2, supplier_name: 'Global Goods Co.', contact_person: 'Sarah Connor', email: 'sarah@globalgoods.com', phone: '+1 555-0381', status: 'Active' }
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGrn = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/grn'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setGrnList(json.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGrnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = newGrnData.items.filter(i => i.item_id && Number(i.quantity) > 0);
    if (validItems.length === 0) {
      toast.error("Please select at least one item with quantity > 0");
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/grn'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...newGrnData,
          items: validItems
        })
      });
      const json = await res.json();
      if (json.success) {
        toast.success("Retail Goods Received Note (GRN) created & inventory updated!");
        setIsGrnModalOpen(false);
        setNewGrnData({
          supplier_id: '',
          po_number: '',
          grn_date: new Date().toISOString().split('T')[0],
          items: [{ item_id: '', quantity: 1, unit_price: 0 }]
        });
        fetchGrn();
        fetchPosItems();
        fetchStockBalances();
        fetchSummary();
      } else {
        toast.error(json.message || "Failed to create GRN");
      }
    } catch (err: any) {
      toast.error(err.message || "Error submitting GRN");
    }
  };

  const fetchReturns = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/returns'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data.length > 0) {
        setReturnsList(json.data);
      } else {
        setReturnsList([
          { id: 1, return_number: 'RET-RN-001', customer_name: 'Alice Cooper', issue_date: '2026-07-29', reason: 'Defective Product', total_refund: 45.00, status: 'Approved' }
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdjustments = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/adjustments'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success && json.data.length > 0) {
        setAdjustmentsList(json.data);
      } else {
        setAdjustmentsList([
          { id: 1, adj_number: 'ADJ-2026-001', item_name: 'Retail Item A', adj_qty: -2, reason: 'Damaged in store display', created_at: '2026-07-29' }
        ]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getMockItems = () => [
    { id: 1, stock_number: 'RET-101', name: 'Premium Beverage 500ml', category: 'Beverages', unit_price: 3.50, stock_qty: 120, barcode: '8901234501' },
    { id: 2, stock_number: 'RET-102', name: 'Organic Snack Mix 250g', category: 'Snacks', unit_price: 5.99, stock_qty: 85, barcode: '8901234502' },
    { id: 3, stock_number: 'RET-103', name: 'Wireless Ergonomic Mouse', category: 'Electronics', unit_price: 29.99, stock_qty: 40, barcode: '8901234503' },
    { id: 4, stock_number: 'RET-104', name: 'Cotton Crew T-Shirt (M)', category: 'Apparel', unit_price: 18.00, stock_qty: 60, barcode: '8901234504' },
    { id: 5, stock_number: 'RET-105', name: 'Stainless Steel Water Bottle', category: 'Accessories', unit_price: 14.50, stock_qty: 95, barcode: '8901234505' },
    { id: 6, stock_number: 'RET-106', name: 'Bluetooth Earbuds White', category: 'Electronics', unit_price: 49.99, stock_qty: 30, barcode: '8901234506' }
  ];

  // Cart Helper Logic
  const addToCart = useCallback((item: any, qtyDelta: number = 1) => {
    let success = false;
    setCart((prevCart) => {
      const existing = prevCart.find((c) => c.id === item.id);
      const maxAvailable = typeof item.stock_qty === 'number' ? item.stock_qty : 999;

      if (maxAvailable <= 0) {
        toast.error(`"${item.name || item.description}" is out of stock!`);
        return prevCart;
      }

      if (existing) {
        if (existing.qty + qtyDelta > maxAvailable) {
          toast.error(`Cannot add more than available stock balance (${maxAvailable})`);
          return prevCart;
        }
        success = true;
        return prevCart.map((c) =>
          c.id === item.id ? { ...c, qty: c.qty + qtyDelta } : c
        );
      } else {
        if (qtyDelta > maxAvailable) {
          toast.error(`Cannot add more than available stock balance (${maxAvailable})`);
          return prevCart;
        }
        success = true;
        return [
          ...prevCart,
          {
            id: item.id,
            stock_number: item.stock_number || `SKU-${item.id}`,
            name: item.name || item.description || 'Retail Item',
            unit_price: parseFloat(item.unit_price || item.cost_price || 0),
            qty: qtyDelta,
            max_qty: maxAvailable,
          },
        ];
      }
    });
    return success;
  }, []);

  // Hardware Barcode Scanner & Search Handler
  const onBarcodeScanRef = useRef<(code: string) => void>(() => {});

  const { playBeep } = useBarcodeScanner({
    onScan: (code) => onBarcodeScanRef.current(code),
    maxInterval: 100,
    minLength: 3,
    enabled: true,
  });

  const handleBarcodeScanned = useCallback(
    (scannedCode: string) => {
      if (!scannedCode || !scannedCode.trim()) return;
      const cleanCode = scannedCode.trim().toLowerCase();

      // 1. Switch to POS tab if currently viewing another tab
      if (activeTab !== 'pos') {
        setActiveTab('pos');
        navigate('/retail-sales/pos');
      }

      // 2. Primary lookup: Exact match against barcode, SKU, ID, part number, serial number, or item name
      let matchedItem = posItems.find((item) => {
        const bCode = (item.barcode || '').toString().trim().toLowerCase();
        const sNum = (item.stock_number || '').toString().trim().toLowerCase();
        const sId = (item.id || '').toString().trim().toLowerCase();
        const pNum = (item.part_number || '').toString().trim().toLowerCase();
        const sSerial = (item.serial_number || '').toString().trim().toLowerCase();
        const sName = (item.name || item.description || '').toString().trim().toLowerCase();

        return (
          bCode === cleanCode ||
          sNum === cleanCode ||
          sId === cleanCode ||
          pNum === cleanCode ||
          sSerial === cleanCode ||
          sName === cleanCode
        );
      });

      // 3. Fallback lookup: Partial containment check
      if (!matchedItem) {
        matchedItem = posItems.find((item) => {
          const bCode = (item.barcode || '').toString().trim().toLowerCase();
          const sNum = (item.stock_number || '').toString().trim().toLowerCase();
          const sName = (item.name || item.description || '').toString().trim().toLowerCase();

          return (
            (bCode && (bCode.includes(cleanCode) || cleanCode.includes(bCode))) ||
            (sNum && (sNum.includes(cleanCode) || cleanCode.includes(sNum))) ||
            (sName && (sName.includes(cleanCode) || cleanCode.includes(sName)))
          );
        });
      }

      if (matchedItem) {
        if ((matchedItem.stock_qty || 0) <= 0) {
          playBeep('error');
          toast.error(`"${matchedItem.name || matchedItem.description}" is out of stock (Stock: 0)`);
          return;
        }

        addToCart(matchedItem, 1);
        playBeep('success');
        toast.success(`Scanned & Added: ${matchedItem.name || matchedItem.description} (+1)`);
        setSearchQuery('');
      } else {
        playBeep('error');
        toast.error(`Item not found for scanned barcode/SKU: "${scannedCode.trim()}"`);
      }
    },
    [posItems, activeTab, navigate, addToCart, playBeep]
  );

  useEffect(() => {
    onBarcodeScanRef.current = handleBarcodeScanned;
  }, [handleBarcodeScanned]);

  const updateCartQty = (id: number, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        if (newQty <= 0) return null;
        if (newQty > item.max_qty) {
          toast.error('Exceeds available stock balance');
          return item;
        }
        return { ...item, qty: newQty };
      }
      return item;
    }).filter(Boolean) as CartItem[]);
  };

  const removeFromCart = (id: number) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.unit_price * item.qty), 0);
  const discountAmount = (subtotal * discountPercent) / 100;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = (taxableAmount * taxPercent) / 100;
  const grandTotal = taxableAmount + taxAmount;
  const changeDue = parseFloat(cashTendered || '0') > grandTotal ? parseFloat(cashTendered) - grandTotal : 0;

  // Checkout Handler
  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Your POS cart is empty!');
      return;
    }

    if (paymentMethod === 'Cash' && cashTendered && parseFloat(cashTendered) < grandTotal) {
      toast.error('Cash tendered is less than the Grand Total!');
      return;
    }

    if (discountPercent < 0 || discountAmount < 0) {
      toast.error('Discount value must be a positive value!');
      return;
    }

    const currentCashierName = user?.name || user?.email?.split('@')[0] || 'POS Cashier';

    const payload = {
      customer_name: customerName,
      customer_phone: customerPhone,
      items: cart,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      tax_rate: taxPercent,
      grand_total: grandTotal,
      payment_method: paymentMethod,
      cash_tendered: parseFloat(cashTendered || '0'),
      change_amount: changeDue,
      cashier_name: currentCashierName
    };

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(buildApiUrl('/api/accounts-finance/retail-sales/checkout'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        toast.success('Retail invoice generated successfully!');
        setActiveInvoice({
          ...(json.data || {}),
          cashier_name: currentCashierName,
          tax_rate: taxPercent
        });
        setCart([]);
        setCashTendered('');
        fetchSummary();
        fetchPosItems();
        fetchInvoices();
      } else {
        toast.error(json.message || 'Checkout failed');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to connect to checkout endpoint');
    }
  };

  // Thermal PDF Generation & Print Helpers (4-inch / 101.6mm thermal format)
  const handleDownloadPDF = async (inv?: any) => {
    const targetInvoice = inv || activeInvoice;
    if (!targetInvoice) return;
    try {
      const currentCashierName = user?.name || user?.email?.split('@')[0] || 'POS Cashier';
      const thermalData: RetailThermalInvoiceData = {
        invoice_number: targetInvoice.invoice_number || `RET-INV-${Date.now().toString().slice(-6)}`,
        invoice_date: targetInvoice.issue_date || new Date().toISOString().split('T')[0],
        customer_name: targetInvoice.customer_name || 'Walk-in Retail Customer',
        customer_phone: targetInvoice.customer_phone || '',
        items: (targetInvoice.items || []).map((item: any) => ({
          item_name: item.name || item.item_name || item.description || 'Retail Item',
          stock_number: item.stock_number || `SKU-${item.id || 1}`,
          quantity: item.qty || item.quantity || 1,
          unit_price: parseFloat(item.unit_price || item.price || 0),
          total: (item.qty || item.quantity || 1) * parseFloat(item.unit_price || item.price || 0)
        })),
        subtotal: parseFloat(targetInvoice.subtotal || targetInvoice.grand_total || 0),
        discount_amount: parseFloat(targetInvoice.discount_amount || 0),
        tax_amount: parseFloat(targetInvoice.tax_amount || 0),
        tax_rate: targetInvoice.tax_rate || taxPercent || 18,
        grand_total: parseFloat(targetInvoice.grand_total || 0),
        payment_method: targetInvoice.payment_method || 'Cash',
        cash_tendered: parseFloat(targetInvoice.cash_tendered || '0'),
        change_amount: parseFloat(targetInvoice.change_amount || '0'),
        cashier_name: targetInvoice.cashier_name || currentCashierName
      };

      const doc = await generateRetailThermalInvoice(thermalData);
      doc.save(`Retail_Thermal_Invoice_${targetInvoice.invoice_number || 'Receipt'}.pdf`);
      toast.success('4-inch Thermal Invoice PDF downloaded successfully!');
    } catch (err: any) {
      console.error('Thermal PDF download error:', err);
      toast.error('Failed to generate thermal PDF: ' + (err.message || err));
    }
  };

  const handlePrintPDF = async () => {
    if (!activeInvoice) return;
    try {
      const currentCashierName = user?.name || user?.email?.split('@')[0] || 'POS Cashier';
      const thermalData: RetailThermalInvoiceData = {
        invoice_number: activeInvoice.invoice_number || `RET-INV-${Date.now().toString().slice(-6)}`,
        invoice_date: activeInvoice.issue_date || new Date().toISOString().split('T')[0],
        customer_name: activeInvoice.customer_name || 'Walk-in Retail Customer',
        customer_phone: activeInvoice.customer_phone || '',
        items: (activeInvoice.items || []).map((item: any) => ({
          item_name: item.name || item.item_name || item.description || 'Retail Item',
          stock_number: item.stock_number || `SKU-${item.id || 1}`,
          quantity: item.qty || item.quantity || 1,
          unit_price: parseFloat(item.unit_price || item.price || 0),
          total: (item.qty || item.quantity || 1) * parseFloat(item.unit_price || item.price || 0)
        })),
        subtotal: parseFloat(activeInvoice.subtotal || activeInvoice.grand_total || 0),
        discount_amount: parseFloat(activeInvoice.discount_amount || 0),
        tax_amount: parseFloat(activeInvoice.tax_amount || 0),
        tax_rate: activeInvoice.tax_rate || taxPercent || 18,
        grand_total: parseFloat(activeInvoice.grand_total || 0),
        payment_method: activeInvoice.payment_method || 'Cash',
        cash_tendered: parseFloat(activeInvoice.cash_tendered || '0'),
        change_amount: parseFloat(activeInvoice.change_amount || '0'),
        cashier_name: activeInvoice.cashier_name || currentCashierName
      };

      const doc = await generateRetailThermalInvoice(thermalData);
      const pdfBlob = doc.output('bloburl');
      const printWindow = window.open(pdfBlob, '_blank');
      if (!printWindow) {
        window.print();
      }
    } catch (err) {
      window.print();
    }
  };

  // Filter Categories
  const categories = ['All', ...Array.from(new Set(posItems.map(i => i.category || 'General')))];

  const filteredItems = posItems.filter(item => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = searchQuery === '' ||
      item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.stock_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.barcode?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className={`p-6 space-y-6 min-h-screen ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-900'}`}>
      {/* Top Header & Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600/10 rounded-2xl text-blue-600 dark:text-blue-400">
              <FiShoppingCart className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Retail Sales & POS</h1>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                Record retail business activities, inventory, stock balances, GRN, returns, and POS invoice checkout.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm`}>
            <p className="text-[11px] font-semibold text-gray-500 uppercase">Retail Revenue</p>
            <p className="text-lg font-extrabold text-blue-600 dark:text-blue-400">{formatMoney(summary.total_revenue || 0)}</p>
          </div>
          <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm`}>
            <p className="text-[11px] font-semibold text-gray-500 uppercase">Invoices Created</p>
            <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">{summary.total_sales}</p>
          </div>
          <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm`}>
            <p className="text-[11px] font-semibold text-gray-500 uppercase">Retail Items</p>
            <p className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">{summary.total_items}</p>
          </div>
          <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm`}>
            <p className="text-[11px] font-semibold text-gray-500 uppercase">Total Stock</p>
            <p className="text-lg font-extrabold text-purple-600 dark:text-purple-400">{summary.total_stock_qty}</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className={`flex items-center gap-2 p-1.5 rounded-2xl border overflow-x-auto ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'}`}>
        {[
          { id: 'pos', label: 'Retail POS / Invoice', icon: FiShoppingCart },
          { id: 'invoices', label: 'Past Invoices', icon: FiFileText },
          { id: 'inventory', label: 'Inventory Items', icon: FiBox },
          { id: 'balances', label: 'Stock Balances', icon: FiLayers },
          { id: 'suppliers', label: 'Suppliers', icon: FiTruck },
          { id: 'grn', label: 'Goods Received (GRN)', icon: FiFileText },
          { id: 'returns', label: 'Returns', icon: FiRefreshCcw },
          { id: 'adjustments', label: 'Stock Adjustments', icon: FiSliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25 scale-[1.02]'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: RETAIL POS & INVOICE GENERATION */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Items Selector Panel (8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Search & Category Filter */}
            <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'}`}>
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <div className="relative flex-1">
                  <FiSearch className="absolute left-3.5 top-3 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Scan barcode with scanner or search by name, SKU..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim()) {
                        e.preventDefault();
                        handleBarcodeScanned(searchQuery.trim());
                      }
                    }}
                    className={`w-full pl-10 pr-4 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border shadow-sm select-none ${
                    isDark ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Scanner Active</span>
                  </div>
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-blue-600/10 text-blue-600 border border-blue-500/30'
                        : isDark
                        ? 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className={`p-4 rounded-2xl border transition-all hover:scale-[1.02] cursor-pointer group ${
                    isDark ? 'bg-slate-900 border-slate-800 hover:border-blue-500/50' : 'bg-white border-gray-200 hover:border-blue-400'
                  } shadow-sm`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-blue-500/10 text-blue-500 uppercase">
                      {item.category || 'Retail'}
                    </span>
                    <span className={`text-[11px] font-mono ${item.stock_qty < 10 ? 'text-amber-500 font-bold' : 'text-gray-400'}`}>
                      Stock: {item.stock_qty}
                    </span>
                  </div>

                  <h3 className="font-semibold text-sm line-clamp-2 mb-1 group-hover:text-blue-500 transition-colors">
                    {item.name}
                  </h3>
                  <p className="text-xs text-gray-400 font-mono mb-3">{item.stock_number}</p>

                  <div className="flex justify-between items-center pt-2 border-t border-gray-100 dark:border-slate-800">
                    <span className="text-base font-extrabold text-blue-600 dark:text-blue-400">
                      {formatMoney(item.unit_price || 0)}
                    </span>
                    <button className="p-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors">
                      <FiPlus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cart & Billing Checkout Panel (4/5 cols) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            <div className={`p-5 rounded-2xl border flex flex-col h-full ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-xl`}>
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FiShoppingCart className="text-blue-500 w-5 h-5" />
                  <h2 className="font-bold text-base">Current Cart & Invoice</h2>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500">
                  {cart.reduce((s, i) => s + i.qty, 0)} Items
                </span>
              </div>

              {/* Customer Info */}
              <div className="py-3 border-b border-gray-200 dark:border-slate-800 space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FiUser className="absolute left-3 top-2.5 text-gray-400 w-3.5 h-3.5" />
                    <input
                      type="text"
                      placeholder="Customer Name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border focus:outline-none ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Phone"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className={`w-28 px-3 py-1.5 text-xs rounded-lg border focus:outline-none ${
                      isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
                    }`}
                  />
                </div>
              </div>

              {/* Cart List */}
              <div className="flex-1 max-h-[260px] overflow-y-auto py-3 space-y-2 divide-y divide-gray-100 dark:divide-slate-800">
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-xs">
                    Cart is empty. Click items on the left to add.
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="pt-2 flex items-center justify-between gap-2">
                      <div className="flex-1 overflow-hidden">
                        <p className="text-xs font-semibold truncate">{item.name}</p>
                        <p className="text-[10px] text-gray-400">{formatMoney(item.unit_price)} x {item.qty}</p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-slate-700 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white flex items-center justify-center font-bold text-sm transition-colors shadow-sm"
                        >
                          -
                        </button>
                        <span className="text-xs font-extrabold px-1 text-gray-800 dark:text-slate-100 min-w-[1.25rem] text-center">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-slate-700 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white flex items-center justify-center font-bold text-sm transition-colors shadow-sm"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="p-1 text-red-500 hover:bg-red-500/10 rounded-md transition-colors"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-right w-20 font-bold text-xs">
                        {formatMoney(item.unit_price * item.qty)}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Billing Computation */}
              <div className="pt-3 border-t border-gray-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-700 dark:text-slate-200">{formatMoney(subtotal)}</span>
                </div>
                <div className="flex justify-between items-center text-gray-500">
                  <span>Discount ({discountPercent}%)</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className={`w-16 px-2 py-0.5 text-right text-xs rounded border focus:outline-none ${
                      isDark ? 'bg-slate-800 border-slate-700' : 'bg-gray-50 border-gray-200'
                    }`}
                  />
                </div>
                <div className="flex justify-between items-center text-gray-500">
                  <span>VAT ({taxPercent}%)</span>
                  <span className="font-semibold">{formatMoney(taxAmount)}</span>
                </div>

                <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-gray-200 dark:border-slate-800 text-blue-600 dark:text-blue-400">
                  <span>Grand Total</span>
                  <span>{formatMoney(grandTotal)}</span>
                </div>

                {/* Payment Options */}
                <div className="pt-2 space-y-2">
                  <label className="block text-[11px] font-bold uppercase text-gray-500">Payment Method</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['Cash', 'Card', 'Mobile'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPaymentMethod(mode)}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                          paymentMethod === mode
                            ? 'bg-blue-600 text-white border-blue-600'
                            : isDark
                            ? 'bg-slate-800 border-slate-700 text-slate-300'
                            : 'bg-gray-100 border-gray-200 text-gray-700'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'Cash' && (
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-xs text-gray-500">Cash Tendered</span>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className={`w-24 px-2 py-1 text-right text-xs font-bold rounded border focus:outline-none ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>
                )}

                {paymentMethod === 'Cash' && cashTendered && (
                  <div className="flex justify-between text-xs font-bold text-emerald-500 pt-1">
                    <span>Change Due</span>
                    <span>{formatMoney(changeDue)}</span>
                  </div>
                )}

                <button
                  onClick={handleCheckout}
                  disabled={cart.length === 0}
                  className="w-full mt-3 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-500/25 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  <FiCheckCircle className="w-5 h-5" />
                  <span>Complete Checkout & Print Invoice</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: PAST INVOICES / SALES HISTORY */}
      {activeTab === 'invoices' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Past Retail Invoices & Sales History</h2>
              <p className="text-xs text-gray-400">View, print receipts, and download PDFs for all created retail sales invoices.</p>
            </div>
            <div className="relative w-full sm:w-72">
              <FiSearch className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search invoice # or customer..."
                value={invoiceSearchQuery}
                onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                }`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-600'} font-semibold`}>
                <tr>
                  <th className="p-3">Invoice Number</th>
                  <th className="p-3">Issue Date</th>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Payment Method</th>
                  <th className="p-3 text-right">Grand Total</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {pastInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400 text-xs">
                      No past retail invoices found. Complete a POS checkout to create an invoice.
                    </td>
                  </tr>
                ) : (
                  pastInvoices
                    .filter(inv => 
                      !invoiceSearchQuery ||
                      inv.invoice_number?.toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
                      inv.customer_name?.toLowerCase().includes(invoiceSearchQuery.toLowerCase())
                    )
                    .map((inv) => {
                      const isCancelled = inv.status === 0 || inv.status === '0' || inv.status === 'Cancelled';
                      return (
                        <tr key={inv.id} className={`hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors ${isCancelled ? 'opacity-70 bg-red-500/[0.02]' : ''}`}>
                          <td className="p-3 font-mono font-bold text-blue-500">
                            <span className={isCancelled ? 'line-through text-gray-400' : ''}>{inv.invoice_number}</span>
                          </td>
                          <td className="p-3">{inv.issue_date}</td>
                          <td className="p-3 font-medium">{inv.customer_name || 'Walk-in Customer'}</td>
                          <td className="p-3">{inv.payment_method || 'Cash'}</td>
                          <td className={`p-3 text-right font-extrabold ${isCancelled ? 'text-gray-400 line-through' : 'text-blue-600 dark:text-blue-400'}`}>
                            LKR {parseFloat(inv.grand_total || 0).toFixed(2)}
                          </td>
                          <td className="p-3 text-center">
                            {isCancelled ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                                Cancelled
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                Paid
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveInvoice(inv)}
                                className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white text-[11px] font-bold transition-all flex items-center gap-1"
                              >
                                <FiPrinter className="w-3 h-3" />
                                <span>Receipt</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadPDF(inv)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white text-[11px] font-bold transition-all flex items-center gap-1"
                              >
                                <FiDownload className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                              {!isCancelled && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCancelInvoiceTarget(inv);
                                    setCancelReason('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white text-[11px] font-bold transition-all flex items-center gap-1"
                                  title="Cancel Invoice without deleting"
                                >
                                  <FiXCircle className="w-3 h-3" />
                                  <span>Cancel</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY ITEMS */}
      {activeTab === 'inventory' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-bold text-lg">Retail Inventory Items & Dynamic Prices</h2>
              <p className="text-xs text-gray-400">View live stock items and dynamically update selling prices for POS checkout.</p>
            </div>
            <span className="text-xs font-semibold text-gray-400">Total Items: {posItems.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-600'} font-semibold`}>
                <tr>
                  <th className="p-3">SKU / Number</th>
                  <th className="p-3">Item Description</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Barcode</th>
                  <th className="p-3 text-right">Selling Price</th>
                  <th className="p-3 text-right">Stock Qty</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {posItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                    <td className="p-3 font-mono font-bold text-blue-500">{item.stock_number}</td>
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3">{item.category || 'General'}</td>
                    <td className="p-3 font-mono text-gray-400">{item.barcode || '—'}</td>
                    <td className="p-3 text-right font-extrabold text-blue-600 dark:text-blue-400">LKR {parseFloat(item.unit_price || 0).toFixed(2)}</td>
                    <td className="p-3 text-right font-bold text-emerald-500">{Math.round(Number(item.stock_qty || 0))}</td>
                    <td className="p-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                        {item.status || 'Active'}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setPriceEditTarget(item);
                          setNewPriceValue(String(parseFloat(item.unit_price || 0)));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white text-[11px] font-bold transition-all flex items-center justify-center gap-1 mx-auto"
                        title="Update selling price dynamically"
                      >
                        <FiEdit2 className="w-3 h-3" />
                        <span>Edit Price</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STOCK BALANCES */}
      {activeTab === 'balances' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Stock Balances per Location</h2>
              <p className="text-xs text-gray-400">View current stock balances across locations, filter by availability, and track out-of-stock items.</p>
            </div>
            
            <div className="relative w-full sm:w-64">
              <FiSearch className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search stock #, item, or location..."
                value={balanceSearchQuery}
                onChange={(e) => setBalanceSearchQuery(e.target.value)}
                className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                }`}
              />
            </div>
          </div>

          {/* Filter Pills / Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBalanceFilterMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                balanceFilterMode === 'all'
                  ? 'bg-blue-600 text-white shadow-md'
                  : isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Items ({stockBalances.length})
            </button>
            <button
              type="button"
              onClick={() => setBalanceFilterMode('in_stock')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                balanceFilterMode === 'in_stock'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              In Stock Only ({stockBalances.filter(b => (parseFloat(b.qty_on_hand || 0)) > 0).length})
            </button>
            <button
              type="button"
              onClick={() => setBalanceFilterMode('out_of_stock')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                balanceFilterMode === 'out_of_stock'
                  ? 'bg-red-600 text-white shadow-md'
                  : isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Out of Stock Only ({stockBalances.filter(b => (parseFloat(b.qty_on_hand || 0)) <= 0).length})
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-600'} font-semibold`}>
                <tr>
                  <th className="p-3">Stock Number</th>
                  <th className="p-3">Item Name</th>
                  <th className="p-3">Location / Warehouse</th>
                  <th className="p-3 text-right">Qty On Hand</th>
                  <th className="p-3 text-right">Qty Reserved</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {stockBalances.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-gray-400 text-xs">
                      No stock balance records found.
                    </td>
                  </tr>
                ) : (
                  stockBalances
                    .filter((b) => {
                      const matchesSearch = !balanceSearchQuery ||
                        b.stock_number?.toLowerCase().includes(balanceSearchQuery.toLowerCase()) ||
                        b.item_name?.toLowerCase().includes(balanceSearchQuery.toLowerCase()) ||
                        b.warehouse_name?.toLowerCase().includes(balanceSearchQuery.toLowerCase());

                      const qty = parseFloat(b.qty_on_hand || 0);
                      if (!matchesSearch) return false;
                      if (balanceFilterMode === 'in_stock') return qty > 0;
                      if (balanceFilterMode === 'out_of_stock') return qty <= 0;
                      return true;
                    })
                    .map((b, idx) => {
                      const qty = Math.round(parseFloat(b.qty_on_hand || 0));
                      return (
                        <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                          <td className="p-3 font-mono text-blue-500 font-bold">{b.stock_number}</td>
                          <td className="p-3 font-medium">{b.item_name}</td>
                          <td className="p-3 text-gray-400">{b.warehouse_name || 'Retail Store'}</td>
                          <td className={`p-3 text-right font-extrabold ${qty <= 0 ? 'text-red-500' : qty <= 20 ? 'text-amber-500' : 'text-blue-600'}`}>
                            {qty}
                          </td>
                          <td className="p-3 text-right text-gray-400">{Math.round(parseFloat(b.qty_reserved || 0))}</td>
                          <td className="p-3 text-center">
                            {qty <= 0 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                                Out of Stock
                              </span>
                            ) : qty <= 20 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                Low Stock
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                In Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SUPPLIERS */}
      {activeTab === 'suppliers' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-lg">Retail Supplier Directory</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {supplierList.map((sup) => (
              <div key={sup.id} className={`p-4 rounded-xl border ${isDark ? 'bg-slate-800/50 border-slate-700' : 'bg-gray-50 border-gray-200'} space-y-2`}>
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-sm text-blue-500">{sup.supplier_name}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">{sup.status}</span>
                </div>
                <p className="text-xs text-gray-400">Contact: {sup.contact_person || 'N/A'}</p>
                <div className="flex items-center gap-4 text-xs font-mono text-gray-500">
                  <span>Email: {sup.email || 'N/A'}</span>
                  <span>Phone: {sup.phone || 'N/A'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: GRN */}
      {activeTab === 'grn' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-lg">Retail Goods Received Notes (GRN)</h2>
              <p className="text-xs text-gray-400">Manage and view Goods Received Notes created exclusively in the Retail Sales module.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsGrnModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all self-start sm:self-auto"
            >
              <FiPlus className="w-4 h-4" />
              <span>Create Retail GRN</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-600'} font-semibold`}>
                <tr>
                  <th className="p-3">GRN #</th>
                  <th className="p-3">Supplier Name</th>
                  <th className="p-3">Received Date</th>
                  <th className="p-3 text-right">Total Value</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {grnList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-400 text-xs">
                      No retail GRN entries found. Click <strong className="text-blue-500 font-bold">+ Create Retail GRN</strong> to receive goods into retail stock.
                    </td>
                  </tr>
                ) : (
                  grnList.map((g) => (
                    <tr key={g.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 font-mono font-bold text-blue-500">{g.grn_number}</td>
                      <td className="p-3 font-medium">{g.supplier_name}</td>
                      <td className="p-3">{g.received_date}</td>
                      <td className="p-3 text-right font-bold">LKR {parseFloat(g.total_amount || 0).toFixed(2)}</td>
                      <td className="p-3 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                          {g.status || 'Verified'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE RETAIL GRN MODAL */}
      {isGrnModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-6 rounded-2xl border shadow-2xl space-y-5 my-8 ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-gray-200 text-gray-900'}`}>
            <div className="flex justify-between items-center border-b pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold">Create Retail Goods Received Note (GRN)</h3>
                <p className="text-xs text-gray-400">Receive goods into retail inventory and update stock balances automatically.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsGrnModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateGrnSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-bold text-gray-500 dark:text-slate-400">Supplier</label>
                  <select
                    value={newGrnData.supplier_id}
                    onChange={(e) => setNewGrnData({ ...newGrnData, supplier_id: e.target.value })}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300'}`}
                  >
                    <option value="">Select Supplier (Optional)</option>
                    {supplierList.map((s) => (
                      <option key={s.id} value={s.id}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1 font-bold text-gray-500 dark:text-slate-400">PO / Reference #</label>
                  <input
                    type="text"
                    placeholder="e.g. RET-PO-1001"
                    value={newGrnData.po_number}
                    onChange={(e) => setNewGrnData({ ...newGrnData, po_number: e.target.value })}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300'}`}
                  />
                </div>

                <div>
                  <label className="block mb-1 font-bold text-gray-500 dark:text-slate-400">Received Date</label>
                  <input
                    type="date"
                    value={newGrnData.grn_date}
                    onChange={(e) => setNewGrnData({ ...newGrnData, grn_date: e.target.value })}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300'}`}
                  />
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2 pt-2 border-t dark:border-slate-800">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-sm">Received Items</span>
                  <button
                    type="button"
                    onClick={() => setNewGrnData({
                      ...newGrnData,
                      items: [...newGrnData.items, { item_id: '', quantity: 1, unit_price: 0 }]
                    })}
                    className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white font-bold text-xs transition-all flex items-center gap-1"
                  >
                    <FiPlus className="w-3 h-3" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {newGrnData.items.map((item, idx) => (
                    <div key={idx} className={`p-3 rounded-xl border flex flex-col sm:flex-row items-center gap-2 ${isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="flex-1 w-full">
                        <select
                          value={item.item_id}
                          onChange={(e) => {
                            const selectedItem = posItems.find(i => String(i.id) === e.target.value);
                            const updated = [...newGrnData.items];
                            updated[idx].item_id = e.target.value;
                            if (selectedItem) updated[idx].unit_price = parseFloat(selectedItem.unit_price || 0);
                            setNewGrnData({ ...newGrnData, items: updated });
                          }}
                          className={`w-full p-2 rounded-lg border text-xs focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-300'}`}
                        >
                          <option value="">Select Stock Item...</option>
                          {posItems.map((i) => (
                            <option key={i.id} value={i.id}>{i.stock_number} — {i.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="w-full sm:w-28 flex items-center gap-1">
                        <span className="text-gray-400 text-[10px]">Qty:</span>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => {
                            const updated = [...newGrnData.items];
                            updated[idx].quantity = Math.max(1, Number(e.target.value));
                            setNewGrnData({ ...newGrnData, items: updated });
                          }}
                          className={`w-full p-2 rounded-lg border text-xs text-right font-bold focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-300'}`}
                        />
                      </div>

                      <div className="w-full sm:w-32 flex items-center gap-1">
                        <span className="text-gray-400 text-[10px]">Unit LKR:</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unit_price}
                          onChange={(e) => {
                            const updated = [...newGrnData.items];
                            updated[idx].unit_price = Number(e.target.value);
                            setNewGrnData({ ...newGrnData, items: updated });
                          }}
                          className={`w-full p-2 rounded-lg border text-xs text-right font-bold focus:outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-300'}`}
                        />
                      </div>

                      {newGrnData.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = newGrnData.items.filter((_, i) => i !== idx);
                            setNewGrnData({ ...newGrnData, items: updated });
                          }}
                          className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Total & Submit */}
              <div className="flex items-center justify-between pt-3 border-t dark:border-slate-800">
                <div>
                  <span className="text-gray-400">Est. Total GRN Value: </span>
                  <span className="font-mono font-extrabold text-sm text-blue-600 dark:text-blue-400">
                    LKR {newGrnData.items.reduce((sum, i) => sum + (Number(i.quantity) * Number(i.unit_price)), 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsGrnModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 font-bold hover:bg-gray-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-500/20"
                  >
                    Save & Receive Goods
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: RETURNS */}
      {activeTab === 'returns' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-lg">Retail Returns & Credit Notes</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-600'} font-semibold`}>
                <tr>
                  <th className="p-3">Return #</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3 text-right">Refund Amount</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {returnsList.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                    <td className="p-3 font-mono font-bold text-blue-500">{r.return_number || `RET-${r.id}`}</td>
                    <td className="p-3 font-medium">{r.customer_name || 'Walk-in'}</td>
                    <td className="p-3">{r.issue_date || '2026-07-29'}</td>
                    <td className="p-3 text-gray-400">{r.reason || 'Customer Return'}</td>
                    <td className="p-3 text-right font-bold text-red-500">LKR {parseFloat(r.total_refund || 0).toFixed(2)}</td>
                    <td className="p-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500">
                        {r.status || 'Processed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 7: ADJUSTMENTS */}
      {activeTab === 'adjustments' && (
        <div className={`p-5 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-gray-200'} shadow-sm space-y-4`}>
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-lg">Retail Stock Adjustments</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${isDark ? 'bg-slate-800/50 border-slate-800 text-slate-300' : 'bg-gray-50 border-gray-200 text-gray-600'} font-semibold`}>
                <tr>
                  <th className="p-3">Adj #</th>
                  <th className="p-3">Item Name</th>
                  <th className="p-3 text-right">Adjustment Qty</th>
                  <th className="p-3">Reason / Log</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {adjustmentsList.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                    <td className="p-3 font-mono font-bold text-blue-500">{a.adj_number || `ADJ-${a.id}`}</td>
                    <td className="p-3 font-medium">{a.item_name || 'Retail Item'}</td>
                    <td className={`p-3 text-right font-bold ${a.adj_qty < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                      {a.adj_qty}
                    </td>
                    <td className="p-3 text-gray-400">{a.reason || 'Inventory Audit'}</td>
                    <td className="p-3">{a.created_at || '2026-07-29'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4-INCH THERMAL RECEIPT PREVIEW & PRINT MODAL */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-4 my-8 ${
            isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-gray-200 text-gray-900'
          }`}>
            <div className="flex justify-between items-center border-b pb-3 border-gray-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FiCheckCircle className="text-emerald-500 w-6 h-6" />
                <div>
                  <h3 className="font-bold text-base">Retail Tax Invoice</h3>
                  <span className="text-[10px] uppercase tracking-wider font-extrabold text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded">
                    4-Inch Thermal Print Format
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveInvoice(null)}
                className="text-gray-400 hover:text-gray-600 font-bold"
              >
                ✕
              </button>
            </div>

            {/* 4-INCH THERMAL RECEIPT PREVIEW CONTAINER (Monochrome Black Paper Layout) */}
            <div
              id="thermal-receipt-printable"
              className="bg-white text-black p-5 rounded-xl border border-gray-300 font-mono text-xs leading-normal space-y-3 shadow-inner select-none"
              style={{ width: '100%', maxWidth: '400px', margin: '0 auto', color: '#000', backgroundColor: '#fff' }}
            >
              {/* Header */}
              <div className="text-center space-y-1">
                <p className="font-black text-base tracking-wide uppercase">VIS ERP RETAIL STORE</p>
                <p className="text-xs">Main Street, Colombo, Sri Lanka</p>
                <p className="text-xs">TEL: 011 2345678 | VAT NO: 174022291 - 7000</p>
                <div className="py-1.5 border-t border-b border-black my-1 font-bold text-xs uppercase tracking-wider">
                  *** RETAIL TAX INVOICE ***
                </div>
                {(activeInvoice.status === 0 || activeInvoice.status === '0' || activeInvoice.status === 'Cancelled') && (
                  <div className="py-1 px-2 border-2 border-dashed border-red-600 bg-red-50 text-red-600 font-black text-xs uppercase tracking-widest my-1 text-center">
                    *** CANCELLED / VOID ***
                  </div>
                )}
              </div>

              {/* Meta */}
              <div className="space-y-1 text-xs border-b border-dashed border-black pb-2">
                <div className="flex justify-between">
                  <span>INV NO: <strong>{activeInvoice.invoice_number}</strong></span>
                  <span>DATE: {activeInvoice.issue_date}</span>
                </div>
                <div className="flex justify-between">
                  <span>CASHIER: {activeInvoice.cashier_name || user?.name || user?.email?.split('@')[0] || 'POS Cashier'}</span>
                  <span>TIME: {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div>
                  <span>CUST  : <strong>{activeInvoice.customer_name || 'Walk-in Customer'}</strong></span>
                </div>
              </div>

              {/* Items Header */}
              <div className="border-b border-black pb-1.5 font-bold text-xs flex justify-between">
                <span className="w-1/2">ITEM</span>
                <span className="w-12 text-right">QTY</span>
                <span className="w-14 text-right">PRICE</span>
                <span className="w-16 text-right">TOTAL</span>
              </div>

              {/* Items Rows */}
              <div className="space-y-2 border-b border-dashed border-black pb-2">
                {(activeInvoice.items || []).map((item: any, idx: number) => {
                  const name = item.name || item.item_name || item.description || 'Retail Item';
                  const qty = item.qty || item.quantity || 1;
                  const price = parseFloat(item.unit_price || item.price || 0);
                  const total = qty * price;
                  return (
                    <div key={idx} className="flex justify-between items-start text-xs">
                      <div className="w-1/2 truncate pr-1">
                        {item.stock_number ? `[${item.stock_number}] ` : ''}{name}
                      </div>
                      <div className="w-12 text-right">{qty}</div>
                      <div className="w-14 text-right">{formatMoney(price)}</div>
                      <div className="w-16 text-right font-bold">{formatMoney(total)}</div>
                    </div>
                  );
                })}
              </div>

              {/* Summary Totals */}
              <div className="space-y-1.5 text-xs pt-1">
                <div className="flex justify-between text-xs">
                  <span>SUBTOTAL:</span>
                  <span>{formatMoney(activeInvoice.subtotal || activeInvoice.grand_total || 0)}</span>
                </div>

                {activeInvoice.discount_amount > 0 && (
                  <div className="flex justify-between text-xs">
                    <span>DISCOUNT:</span>
                    <span>-{formatMoney(activeInvoice.discount_amount)}</span>
                  </div>
                )}

                {activeInvoice.tax_amount > 0 && (
                  <div className="flex justify-between text-xs">
                    <span>VAT ({activeInvoice.tax_rate || taxPercent || 18}%):</span>
                    <span>{formatMoney(activeInvoice.tax_amount)}</span>
                  </div>
                )}

                <div className="flex justify-between font-black text-sm py-1.5 border-t border-b border-black">
                  <span>GRAND TOTAL:</span>
                  <span>{formatMoney(activeInvoice.grand_total || 0)}</span>
                </div>

                <div className="flex justify-between text-xs pt-1">
                  <span>PAYMENT METHOD:</span>
                  <span className="font-bold">{activeInvoice.payment_method || 'Cash'}</span>
                </div>

                {activeInvoice.payment_method === 'Cash' && activeInvoice.cash_tendered > 0 && (
                  <>
                    <div className="flex justify-between text-xs">
                      <span>CASH TENDERED:</span>
                      <span>{formatMoney(activeInvoice.cash_tendered)}</span>
                    </div>
                    <div className="flex justify-between text-xs font-bold">
                      <span>CHANGE DUE:</span>
                      <span>{formatMoney(activeInvoice.change_amount || (activeInvoice.cash_tendered - activeInvoice.grand_total))}</span>
                    </div>
                  </>
                )}
              </div>

              {/* Footer Notice */}
              <div className="text-center pt-2 border-t border-dashed border-black space-y-1 text-[11px]">
                <p className="font-bold">TOTAL ITEMS SOLD: {(activeInvoice.items || []).reduce((acc: number, i: any) => acc + (i.qty || i.quantity || 1), 0)}</p>
                <p>Thank you for shopping with us!</p>
                <p>Goods sold are returnable within 7 days with valid receipt.</p>
                <p className="text-[10px] italic">*** Powered by VIS ERP System - Retail POS ***</p>
                <p className="pt-1 text-[10px] text-gray-500">- - - - - - - CUT HERE - - - - - - -</p>
              </div>
            </div>

            {/* Print & Download Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleDownloadPDF()}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
              >
                <FiDownload className="w-4 h-4" />
                <span>Download 4" Thermal PDF</span>
              </button>
              <button
                type="button"
                onClick={handlePrintPDF}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all"
              >
                <FiPrinter className="w-4 h-4" />
                <span>Print Thermal Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-bold hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL INVOICE CONFIRMATION MODAL */}
      {cancelInvoiceTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-lg p-6 rounded-2xl border shadow-2xl space-y-5 my-8 ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-gray-200 text-gray-900'}`}>
            <div className="flex justify-between items-start border-b pb-3 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20">
                  <FiAlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Cancel Retail Invoice</h3>
                  <p className="text-xs text-gray-400">Cancel without deleting. Automatically reverts inventory stock back to balance.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCancelInvoiceTarget(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className={`p-4 rounded-xl border space-y-2 text-xs ${isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex justify-between">
                <span className="text-gray-500">Invoice Number:</span>
                <span className="font-mono font-bold text-blue-500">{cancelInvoiceTarget.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Customer:</span>
                <span className="font-semibold">{cancelInvoiceTarget.customer_name || 'Walk-in Customer'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Invoice Date:</span>
                <span>{cancelInvoiceTarget.issue_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Amount:</span>
                <span className="font-extrabold text-red-500">LKR {parseFloat(cancelInvoiceTarget.grand_total || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Line Items to Restore:</span>
                <span className="font-bold text-emerald-500">{cancelInvoiceTarget.items?.length || 0} items</span>
              </div>
            </div>

            <form onSubmit={handleCancelInvoiceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block mb-1.5 font-bold text-gray-500 dark:text-slate-400">
                  Cancellation Reason <span className="text-gray-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g., Customer requested return / billing error / order voided..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-red-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300'}`}
                />
              </div>

              <div className={`p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2 ${isDark ? 'bg-amber-950/20 border-amber-800/40 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>
                  <strong>Audit Compliance:</strong> This invoice remains in your database marked as <strong>Cancelled</strong> (not deleted) for full reporting and tax audit traceability. All sold item quantities will be immediately restored to stock balances.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCancelInvoiceTarget(null)}
                  disabled={isCancelling}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 font-bold hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                >
                  Keep Invoice Active
                </button>
                <button
                  type="submit"
                  disabled={isCancelling}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg shadow-red-600/25 transition-all flex items-center gap-2"
                >
                  <FiXCircle className="w-4 h-4" />
                  <span>{isCancelling ? 'Cancelling...' : 'Confirm & Cancel Invoice'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DYNAMIC STOCK PRICE UPDATE MODAL */}
      {priceEditTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-md p-6 rounded-2xl border shadow-2xl space-y-5 my-8 ${isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-gray-200 text-gray-900'}`}>
            <div className="flex justify-between items-start border-b pb-3 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                  <FiDollarSign className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Update Stock Price</h3>
                  <p className="text-xs text-gray-400">Change selling price dynamically for retail sales & POS.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPriceEditTarget(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className={`p-4 rounded-xl border space-y-1.5 text-xs ${isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-gray-50 border-gray-200'}`}>
              <div className="flex justify-between">
                <span className="text-gray-500">SKU / Number:</span>
                <span className="font-mono font-bold text-blue-500">{priceEditTarget.stock_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Item Name:</span>
                <span className="font-semibold">{priceEditTarget.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Current Unit Price:</span>
                <span className="font-bold text-gray-700 dark:text-slate-200">{formatMoney(priceEditTarget.unit_price || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Current Stock Qty:</span>
                <span className="font-bold text-emerald-500">{priceEditTarget.stock_qty} {priceEditTarget.uom || 'PCS'}</span>
              </div>
            </div>

            <form onSubmit={handleUpdatePriceSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block mb-1.5 font-bold text-gray-500 dark:text-slate-400">
                  New Selling Price ({currency.code}) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-400 font-bold text-xs">{currency.symbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    autoFocus
                    placeholder="0.00"
                    value={newPriceValue}
                    onChange={(e) => setNewPriceValue(e.target.value)}
                    className={`w-full pl-11 pr-4 py-2.5 rounded-xl border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'}`}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPriceEditTarget(null)}
                  disabled={isUpdatingPrice}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 font-bold hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPrice}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center gap-2"
                >
                  <FiCheckCircle className="w-4 h-4" />
                  <span>{isUpdatingPrice ? 'Saving...' : 'Save & Update Price'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RetailSales;

import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiPlus, FiEdit, FiX, FiCheckCircle, FiDollarSign, FiCreditCard } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'payment_code', label: 'Payment Code', type: 'string' as const },
    { id: 'customer_code', label: 'Customer Code', type: 'string' as const },
    { id: 'received_amount', label: 'Received Amount', type: 'number' as const },
    { id: 'payment_currency', label: 'Currency', type: 'string' as const },
    { id: 'payment_mode', label: 'Payment Mode', type: 'string' as const },
    { id: 'received_date', label: 'Received Date', type: 'string' as const },
    { id: 'cash_payment_type', label: 'Cash Payment Type', type: 'string' as const },
    { id: 'bank', label: 'Bank Name', type: 'string' as const },
    { id: 'cheque_no', label: 'Cheque No', type: 'string' as const },
    { id: 'branch_name', label: 'Branch Name', type: 'string' as const },
    { id: 'cheque_against', label: 'Cheque Against', type: 'string' as const },
    { id: 'invoice_no', label: 'Invoice No', type: 'string' as const },
];

const CustomerPayments: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [rows, setRows] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Custom Modal State
    const [showModal, setShowModal] = useState(false);
    const [selectedPayment, setSelectedPayment] = useState<any | null>(null);

    // Form fields
    const [selectedCustomer, setSelectedCustomer] = useState<string>('');
    const [paymentMode, setPaymentMode] = useState<'Cash' | 'Bank Transfer' | 'Cheque'>('Cash');
    const [cashPaymentType, setCashPaymentType] = useState<string>('Cash Credit');
    const [transferDate, setTransferDate] = useState<string>('');
    const [bankName, setBankName] = useState<string>('');
    const [refInvoiceNo, setRefInvoiceNo] = useState<string>('');
    const [transferredAmount, setTransferredAmount] = useState<string>('');
    const [chequeAgainst, setChequeAgainst] = useState<'Invoice' | 'Total Outstanding'>('Invoice');
    const [chequeInvoiceNo, setChequeInvoiceNo] = useState<string>('');
    const [chequeBank, setChequeBank] = useState<string>('');
    const [chequeBranch, setChequeBranch] = useState<string>('');
    const [chequeNo, setChequeNo] = useState<string>('');
    const [chequeAmount, setChequeAmount] = useState<string>('');
    const [chequeDetails, setChequeDetails] = useState<string>('');
    const [paymentCurrency, setPaymentCurrency] = useState<string>('LKR');

    const currencyLocales: Record<string, string> = {
        LKR: 'en-LK',
        USD: 'en-US',
        EUR: 'en-IE',
        GBP: 'en-GB',
        JPY: 'ja-JP',
    };

    const formatPaymentCurrency = (amount: string | number, currency: string) => {
        const value = typeof amount === 'string' ? parseFloat(amount) : amount;
        if (Number.isNaN(value)) return '';

        try {
            return new Intl.NumberFormat(currencyLocales[currency] || 'en-US', {
                style: 'currency',
                currency,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(value);
        } catch {
            return `${currency} ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/customer-payments');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch payments:', err);
            toast.error(err.message || 'Failed to load payments');
        } finally {
            setLoading(false);
        }
    };

    const fetchCustomers = async () => {
        try {
            const res = await authenticatedFetch('/api/master/customers');
            if (res.ok) {
                const payload = await res.json();
                setCustomers(payload.data || payload || []);
            }
        } catch (err) {
            console.error('Failed to fetch customers:', err);
        }
    };

    const fetchInvoices = async () => {
        try {
            const res = await authenticatedFetch('/api/sales/invoices');
            if (res.ok) {
                const payload = await res.json();
                setInvoices(payload.data || payload || []);
            }
        } catch (err) {
            console.error('Failed to fetch invoices:', err);
        }
    };

    useEffect(() => {
        fetchData();
        fetchCustomers();
        fetchInvoices();
    }, []);

    const handleOpenCustomAdd = () => {
        setSelectedPayment(null);
        setSelectedCustomer('');
        setPaymentMode('Cash');
        setCashPaymentType('Cash Credit');
        setBankName('');
        setRefInvoiceNo('');
        setTransferDate(new Date().toISOString().split('T')[0]);
        setTransferredAmount('');
        setChequeAgainst('Invoice');
        setChequeInvoiceNo('');
        setChequeBank('');
        setChequeBranch('');
        setChequeNo('');
        setChequeAmount('');
        setChequeDetails('');
        setShowModal(true);
    };

    const handleOpenCustomEdit = (row: any) => {
        setSelectedPayment(row);
        setSelectedCustomer(row.customer_id || '');
        setPaymentMode(row.payment_mode || 'Cash');
        setPaymentCurrency(row.payment_currency || 'LKR');
        setTransferDate(row.received_date ? row.received_date.split('T')[0] : new Date().toISOString().split('T')[0]);

        if (row.payment_mode === 'Cash') {
            setCashPaymentType(row.cash_payment_type || 'Cash Credit');
            setTransferredAmount(row.received_amount || '');
        } else if (row.payment_mode === 'Bank Transfer') {
            setBankName(row.bank || '');
            setRefInvoiceNo(row.invoice_no || '');
            setTransferredAmount(row.received_amount || '');
        } else if (row.payment_mode === 'Cheque') {
            setChequeAgainst(row.cheque_against || 'Invoice');
            setChequeInvoiceNo(row.invoice_no || '');
            setChequeBank(row.bank || '');
            setChequeBranch(row.branch_name || '');
            setChequeNo(row.cheque_no || '');
            setChequeAmount(row.received_amount || '');
            setChequeDetails(row.cheque_details || '');
        }
        setShowModal(true);
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCustomer) {
            toast.error("Please select a customer");
            return;
        }

        const customerObj = customers.find(c => String(c.id) === String(selectedCustomer));
        const customer_code = customerObj ? customerObj.customer_code : '';
        const customer_id = Number(selectedCustomer);

        let payload: any = {
            customer_id,
            customer_code,
            payment_mode: paymentMode,
            payment_currency: paymentCurrency,
            received_date: transferDate
        };

        if (paymentMode === 'Cash') {
            if (!transferredAmount || Number(transferredAmount) <= 0) {
                toast.error("Please enter a valid amount");
                return;
            }
            payload.cash_payment_type = cashPaymentType;
            payload.reference_no = cashPaymentType;
            payload.received_amount = Number(transferredAmount);
        } else if (paymentMode === 'Bank Transfer') {
            if (!bankName) {
                toast.error("Please enter bank name");
                return;
            }
            if (!transferredAmount || Number(transferredAmount) <= 0) {
                toast.error("Please enter a valid amount");
                return;
            }
            payload.bank = bankName;
            payload.invoice_no = refInvoiceNo;
            payload.received_amount = Number(transferredAmount);
        } else if (paymentMode === 'Cheque') {
            if (!chequeBank) {
                toast.error("Please enter bank name");
                return;
            }
            if (!chequeBranch) {
                toast.error("Please enter branch name");
                return;
            }
            if (!chequeNo) {
                toast.error("Please enter cheque number");
                return;
            }
            if (!chequeAmount || Number(chequeAmount) <= 0) {
                toast.error("Please enter a valid amount");
                return;
            }
            payload.cheque_against = chequeAgainst;
            payload.invoice_no = chequeAgainst === 'Invoice' ? chequeInvoiceNo : '';
            payload.bank = chequeBank;
            payload.branch_name = chequeBranch;
            payload.cheque_no = chequeNo;
            payload.received_amount = Number(chequeAmount);
            payload.cheque_details = chequeDetails;
        }

        if (selectedPayment) {
            payload.id = selectedPayment.id;
        }

        const isEdit = !!selectedPayment;
        const url = isEdit ? `/api/sales/customer-payments/${selectedPayment.id}` : '/api/sales/customer-payments';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const json = await res.json();

            if (!res.ok) throw new Error(json?.message || `HTTP ${res.status}`);

            toast.success(isEdit ? 'Payment updated successfully!' : 'Payment created successfully!');
            setShowModal(false);
            fetchData();
        } catch (err: any) {
            console.error('Failed to save payment:', err);
            toast.error(err.message || 'Save failed');
        }
    };

    const handleDelete = async (row: any) => {
        if (!window.confirm("Are you sure you want to delete this payment received entry?")) return;
        try {
            const res = await authenticatedFetch(`/api/sales/customer-payments/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Failed to delete");
            setRows(prev => prev.filter(r => r.id !== row.id));
            toast.success("Deleted successfully");
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const customerInvoices = invoices.filter(inv => String(inv.customer_id) === String(selectedCustomer));

    const paymentColumns = columns.map(col => {
        if (col.id === 'received_amount') {
            return {
                ...col,
                render: (row: any) => formatPaymentCurrency(row.received_amount, row.payment_currency || 'LKR'),
            };
        }
        return col;
    });

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg} ${theme.textPrimary} space-y-6`}>
            <div className="flex justify-between items-center">
                <div>
                    <span className="text-xs uppercase tracking-widest text-blue-500 font-bold">Payments Received Log</span>
                    <h2 className={`text-2xl font-black ${theme.headingText} tracking-tight`}>Customer Payment Entries</h2>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleOpenCustomAdd}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-500/25 hover:bg-blue-700 active:scale-95 transition-all"
                    >
                        <FiPlus /> Add Payment Received
                    </button>
                    <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard">
                        <FiHome className="w-5 h-5" />
                    </Link>
                </div>
            </div>

            <SalesDataTable
                columns={paymentColumns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onDelete={handleDelete}
                renderRowActions={(row) => (
                    <button
                        onClick={() => handleOpenCustomEdit(row)}
                        className={`p-2 rounded-lg transition-all ${isDark ? 'text-white hover:text-blue-400 hover:bg-blue-400/10' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'}`}
                        title="Edit Payment"
                    >
                        <FiEdit className="w-4 h-4" />
                    </button>
                )}
                formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'created_by'].includes(col.id)}
            />

            {/* Custom Payment Dialog */}
            {showModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
                    <div className={`rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                        {/* Header */}
                        <div className={`flex justify-between items-center px-6 py-4 border-b ${isDark ? 'border-gray-800 bg-gray-950' : 'border-gray-200 bg-gray-50'}`}>
                            <h2 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-800'}`}>
                                {selectedPayment ? 'Edit Payment Entry' : 'New Customer Payment Entry'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className={`transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <FiX size={24} />
                            </button>
                        </div>

                        {/* Body */}
                        <form onSubmit={handleFormSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-6 custom-scrollbar">
                            
                            {/* Customer Select */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Select Customer <span className="text-red-500">*</span></label>
                                <select
                                    value={selectedCustomer}
                                    onChange={(e) => {
                                        setSelectedCustomer(e.target.value);
                                        setRefInvoiceNo('');
                                        setChequeInvoiceNo('');
                                    }}
                                    required
                                    className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                >
                                    <option value="">-- Choose Customer --</option>
                                    {customers.map(c => (
                                        <option key={c.id} value={c.id}>{c.customer_name} ({c.customer_code})</option>
                                    ))}
                                </select>
                            </div>

                            {/* Payment Mode Selection */}
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Payment Mode</label>
                                <div className="grid grid-cols-3 gap-3">
                                    {(['Cash', 'Bank Transfer', 'Cheque'] as const).map(mode => {
                                        const isSelected = paymentMode === mode;
                                        return (
                                            <button
                                                key={mode}
                                                type="button"
                                                onClick={() => setPaymentMode(mode)}
                                                className={`py-3 px-4 rounded-xl text-sm font-bold border flex items-center justify-center gap-2 transition-all ${
                                                    isSelected 
                                                        ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/15 scale-105' 
                                                        : isDark 
                                                            ? 'border-gray-800 hover:bg-gray-800/50 text-slate-400' 
                                                            : 'border-gray-200 hover:bg-gray-50 text-slate-500 shadow-sm'
                                                }`}
                                            >
                                                {mode === 'Cash' && <FiDollarSign />}
                                                {mode === 'Bank Transfer' && <FiCreditCard />}
                                                {mode === 'Cheque' && <FiCheckCircle />}
                                                {mode}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Common Date Filter */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Transaction Date</label>
                                <input
                                    type="date"
                                    value={transferDate}
                                    onChange={(e) => setTransferDate(e.target.value)}
                                    required
                                    className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Payment Currency</label>
                                <select
                                    value={paymentCurrency}
                                    onChange={(e) => setPaymentCurrency(e.target.value)}
                                    className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                >
                                    <option value="LKR">Rs (LKR)</option>
                                    <option value="USD">$ (USD)</option>
                                    <option value="EUR">€ (EUR)</option>
                                    <option value="GBP">£ (GBP)</option>
                                    <option value="JPY">¥ (JPY)</option>
                                </select>
                            </div>

                            {/* Conditional Panels */}

                            {/* CASH OPTIONS */}
                            {paymentMode === 'Cash' && (
                                <div className="space-y-4 p-5 rounded-2xl bg-blue-500/5 border border-blue-500/10">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-blue-500">Cash Payment Credit Type</label>
                                        <select
                                            value={cashPaymentType}
                                            onChange={(e) => setCashPaymentType(e.target.value)}
                                            className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                        >
                                            <option value="Cash Credit">Cash Credit</option>
                                            <option value="Special Discount">Special Discount</option>
                                            <option value="Credit by through MRS">Credit by through MRS</option>
                                            <option value="Any Other Credit">Any Other Credit</option>
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-blue-500">Received Amount</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            placeholder="Enter Amount"
                                            value={transferredAmount}
                                            onChange={(e) => setTransferredAmount(e.target.value)}
                                            required
                                            className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                        />
                                        {transferredAmount && (
                                            <p className="text-xs text-slate-500">Formatted: {formatPaymentCurrency(transferredAmount, paymentCurrency)}</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* BANK TRANSFER OPTIONS */}
                            {paymentMode === 'Bank Transfer' && (
                                <div className="space-y-4 p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/10">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-emerald-500">Bank Name</label>
                                        <input
                                            type="text"
                                            placeholder="Enter Bank Name"
                                            value={bankName}
                                            onChange={(e) => setBankName(e.target.value)}
                                            required
                                            className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-emerald-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                        />
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-emerald-500">Reference Invoice Number</label>
                                        <select
                                            value={refInvoiceNo}
                                            onChange={(e) => setRefInvoiceNo(e.target.value)}
                                            className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-emerald-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                        >
                                            <option value="">-- Apply to Total Outstanding --</option>
                                            {customerInvoices.map(inv => (
                                                <option key={inv.id} value={inv.invoice_number}>{inv.invoice_number} (Val: ${inv.grand_total})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-emerald-500">Transferred Amount</label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            placeholder="Enter Transferred Amount"
                                            value={transferredAmount}
                                            onChange={(e) => setTransferredAmount(e.target.value)}
                                            required
                                            className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-emerald-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                        />
                                        {transferredAmount && (
                                            <p className="text-xs text-slate-500">Formatted: {formatPaymentCurrency(transferredAmount, paymentCurrency)}</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* CHEQUE OPTIONS */}
                            {paymentMode === 'Cheque' && (
                                <div className="space-y-4 p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-xs font-bold uppercase tracking-wider text-amber-500">Cheque Against</label>
                                        <div className="flex gap-4">
                                            {(['Invoice', 'Total Outstanding'] as const).map(option => (
                                                <label key={option} className="flex items-center gap-2 text-sm cursor-pointer">
                                                    <input
                                                        type="radio"
                                                        name="chequeAgainst"
                                                        value={option}
                                                        checked={chequeAgainst === option}
                                                        onChange={() => setChequeAgainst(option)}
                                                        className="text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span className={theme.textPrimary}>{option}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    {chequeAgainst === 'Invoice' && (
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-amber-500">Invoice Number</label>
                                            <select
                                                value={chequeInvoiceNo}
                                                onChange={(e) => setChequeInvoiceNo(e.target.value)}
                                                required={chequeAgainst === 'Invoice'}
                                                className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-amber-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                            >
                                                <option value="">-- Choose Invoice --</option>
                                                {customerInvoices.map(inv => (
                                                    <option key={inv.id} value={inv.invoice_number}>{inv.invoice_number} (Val: ${inv.grand_total})</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-amber-500">Bank Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. HSBC"
                                                value={chequeBank}
                                                onChange={(e) => setChequeBank(e.target.value)}
                                                required
                                                className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-amber-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-amber-500">Branch Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Metro"
                                                value={chequeBranch}
                                                onChange={(e) => setChequeBranch(e.target.value)}
                                                required
                                                className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-amber-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-amber-500">Cheque No</label>
                                            <input
                                                type="text"
                                                placeholder="Enter Cheque No"
                                                value={chequeNo}
                                                onChange={(e) => setChequeNo(e.target.value)}
                                                required
                                                className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-amber-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <label className="text-xs font-bold uppercase tracking-wider text-amber-500">Amount</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                placeholder="Enter Amount"
                                                value={chequeAmount}
                                                onChange={(e) => setChequeAmount(e.target.value)}
                                                required
                                                className={`border rounded-xl p-3 text-sm transition-all outline-none focus:ring-2 focus:ring-amber-500/50 ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-200 text-gray-900 shadow-sm'}`}
                                            />
                                            {chequeAmount && (
                                                <p className="text-xs text-slate-500">Formatted: {formatPaymentCurrency(chequeAmount, paymentCurrency)}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Submit & Close Buttons */}
                            <div className="flex gap-4 pt-4 border-t border-inherit">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold border transition-all ${isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-200 text-gray-700 hover:bg-gray-50'}`}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-3 px-4 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95"
                                >
                                    Save Payment received
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerPayments;

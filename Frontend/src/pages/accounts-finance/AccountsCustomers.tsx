import React, { useState, useEffect } from 'react';
import {
  FiUsers,
  FiPlus,
  FiSearch,
  FiDollarSign,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiFileText,
  FiPrinter,
  FiX,
  FiEye,
  FiTrendingUp,
  FiFilter
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useTheme } from '../../contexts/ThemeContext';
import { buildApiUrl } from '../../utils/api';

interface CustomerSummary {
  customer_id: number | string;
  customer_code: string;
  customer_name: string;
  customer_mobile: string;
  customer_email: string;
  credit_limit: number;
  credit_period: number;
  total_invoiced: number;
  total_paid: number;
  total_outstanding: number;
  status: 'Fully Paid' | 'Partially Paid' | 'Outstanding Overdue' | 'No Invoices' | string;
  aging: {
    days0_30: number;
    days31_60: number;
    days61_90: number;
    days90Plus: number;
  };
  payment_count: number;
  last_payment_date: string | null;
}

interface PaymentRecord {
  id: number;
  receiptNo: string;
  customerId: string | number;
  customerCode: string;
  customerName: string;
  amount: number;
  paymentMode: 'Cash' | 'Cheque' | 'Bank Transfer' | 'Credit Card / ATM Cards' | string;
  receivedDate: string;
  chequeNo?: string;
  bankName?: string;
  branchName?: string;
  accountNo?: string;
  cardType?: string;
  cardLast4?: string;
  txnRef?: string;
  receivedBy?: string;
  invoiceNumber?: string;
  notes?: string;
}

interface CustomerInvoice {
  id: string | number;
  invoice_number: string;
  invoice_date: string;
  total_amount: number;
}

const AccountsCustomers: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [customerInvoices, setCustomerInvoices] = useState<CustomerInvoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'OUTSTANDING' | 'AGING' | 'HISTORY'>('OVERVIEW');

  // Modal States
  const [isEntryModalOpen, setIsEntryModalOpen] = useState<boolean>(false);
  const [isBreakdownModalOpen, setIsBreakdownModalOpen] = useState<boolean>(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);

  // Form State for Payment Entry
  const [formData, setFormData] = useState({
    customerId: '',
    customerCode: '',
    customerName: '',
    amount: '',
    paymentMode: 'Cash',
    receivedDate: new Date().toISOString().slice(0, 10),
    chequeNo: '',
    bankName: '',
    branchName: '',
    accountNo: '',
    cardType: 'Visa',
    cardLast4: '',
    txnRef: '',
    receivedBy: 'Accounts Officer',
    invoiceNumber: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [custRes, payRes] = await Promise.all([
        fetch(buildApiUrl('/api/accounts-finance/customers-summary')),
        fetch(buildApiUrl('/api/accounts-finance/customer-payments'))
      ]);

      if (custRes.ok) {
        const custData = await custRes.json();
        setCustomers(custData.data || []);
      }
      if (payRes.ok) {
        const payData = await payRes.json();
        setPayments(payData.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch customer finance data', err);
      toast.error('Failed to load customers financial records.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomerInvoices = async (cId: string) => {
    if (!cId) {
      setCustomerInvoices([]);
      return;
    }
    setLoadingInvoices(true);
    try {
      const res = await fetch(buildApiUrl(`/api/accounts-finance/customer-invoices/${cId}`));
      if (res.ok) {
        const data = await res.json();
        setCustomerInvoices(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching customer invoices', err);
    } finally {
      setLoadingInvoices(false);
    }
  };

  const handleOpenPaymentEntry = (customer?: CustomerSummary) => {
    if (customer) {
      const cId = String(customer.customer_id);
      setFormData({
        ...formData,
        customerId: cId,
        customerCode: customer.customer_code,
        customerName: customer.customer_name,
        amount: customer.total_outstanding > 0 ? String(customer.total_outstanding) : '',
        invoiceNumber: '',
      });
      fetchCustomerInvoices(cId);
    } else {
      setFormData({
        customerId: '',
        customerCode: '',
        customerName: '',
        amount: '',
        paymentMode: 'Cash',
        receivedDate: new Date().toISOString().slice(0, 10),
        chequeNo: '',
        bankName: '',
        branchName: '',
        accountNo: '',
        cardType: 'Visa',
        cardLast4: '',
        txnRef: '',
        receivedBy: 'Accounts Officer',
        invoiceNumber: '',
        notes: '',
      });
      setCustomerInvoices([]);
    }
    setIsEntryModalOpen(true);
  };

  const handleCustomerSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const found = customers.find(c => String(c.customer_id) === val || c.customer_code === val);
    if (found) {
      const cId = String(found.customer_id);
      setFormData({
        ...formData,
        customerId: cId,
        customerCode: found.customer_code,
        customerName: found.customer_name,
        amount: found.total_outstanding > 0 ? String(found.total_outstanding) : '',
        invoiceNumber: '',
      });
      fetchCustomerInvoices(cId);
    } else {
      setFormData({
        ...formData,
        customerId: '',
        customerCode: '',
        customerName: '',
        invoiceNumber: '',
      });
      setCustomerInvoices([]);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName) {
      toast.error('Please select a customer.');
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      toast.error('Please enter a valid payment amount.');
      return;
    }

    try {
      const res = await fetch(buildApiUrl('/api/accounts-finance/customer-payments'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        toast.success(`Payment recorded successfully! Receipt: ${data.receiptNo}`);
        setIsEntryModalOpen(false);
        setSelectedPayment(data.payment);
        setIsReceiptModalOpen(true);
        fetchData();
      } else {
        toast.error(data.message || 'Error recording payment');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error. Failed to record payment.');
    }
  };

  const openBreakdown = (cust: CustomerSummary) => {
    setSelectedCustomer(cust);
    setIsBreakdownModalOpen(true);
  };

  const openReceipt = (payment: PaymentRecord) => {
    setSelectedPayment(payment);
    setIsReceiptModalOpen(true);
  };

  const filteredCustomers = customers.filter(c => {
    const matchesSearch =
      c.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customer_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customer_email.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || c.status.toUpperCase() === statusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  // Global KPI Calculations
  const totalInvoiced = customers.reduce((sum, c) => sum + c.total_invoiced, 0);
  const totalReceived = customers.reduce((sum, c) => sum + c.total_paid, 0);
  const totalOutstanding = customers.reduce((sum, c) => sum + c.total_outstanding, 0);
  const overdueCount = customers.filter(c => c.status === 'Outstanding Overdue').length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div
        className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl text-white shadow-xl ${isDark
            ? 'bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-slate-800'
            : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700'
          }`}
      >
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-md">
              <FiUsers className="text-2xl text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Customer Accounts Status</h1>
              <p className="text-blue-100 text-sm">Accounts & Finance / Customers Module</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenPaymentEntry()}
            className="flex items-center gap-2 bg-white text-blue-600 hover:bg-blue-50 px-5 py-2.5 rounded-xl font-bold shadow-lg transition-all duration-200 active:scale-95"
          >
            <FiPlus className="text-lg" />
            <span>Record Received Payment</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-950/50 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
            <FiFileText className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Invoiced</p>
            <h3 className={`text-xl font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>LKR {totalInvoiced.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-emerald-950/50 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
            <FiCheckCircle className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Payments Received</p>
            <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">LKR {totalReceived.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-rose-950/50 text-rose-400' : 'bg-rose-50 text-rose-600'}`}>
            <FiClock className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Outstanding</p>
            <h3 className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">LKR {totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-amber-950/50 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
            <FiAlertCircle className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Overdue Accounts</p>
            <h3 className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">{overdueCount} Customers</h3>
          </div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className={`p-4 rounded-2xl border shadow-sm space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
            {[
              { id: 'OVERVIEW', label: 'All Customers Overview' },
              { id: 'OUTSTANDING', label: 'Outstanding Balances' },
              { id: 'AGING', label: 'Aging Analysis Report' },
              { id: 'HISTORY', label: 'Payment Log / Receipts' },
            ].map((tabItem) => (
              <button
                key={tabItem.id}
                onClick={() => setActiveTab(tabItem.id as any)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${activeTab === tabItem.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : isDark
                      ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <FiSearch className="absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search customer name, code or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                  ? 'bg-slate-950 border border-slate-800 text-white placeholder-slate-500'
                  : 'bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white'
                }`}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <FiFilter className="text-slate-400 ml-1" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`px-3 py-2.5 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                  ? 'bg-slate-950 border border-slate-800 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white'
                }`}
            >
              <option value="ALL">All Payment Statuses</option>
              <option value="OUTSTANDING OVERDUE">Outstanding Overdue</option>
              <option value="PARTIALLY PAID">Partially Paid</option>
              <option value="FULLY PAID">Fully Paid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area based on Tab */}
      {loading ? (
        <div className={`flex flex-col items-center justify-center p-12 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-3 text-slate-500 text-sm font-medium">Fetching customer financial records from database...</p>
        </div>
      ) : (
        <>
          {activeTab === 'OVERVIEW' && (
            <div className={`rounded-2xl border shadow-sm overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className={`border-b text-xs uppercase tracking-wider font-bold ${isDark ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <th className="py-3.5 px-4">Customer Code</th>
                      <th className="py-3.5 px-4">Customer Name</th>
                      <th className="py-3.5 px-4">Phone / Contact</th>
                      <th className="py-3.5 px-4 text-right">Credit Limit</th>
                      <th className="py-3.5 px-4 text-right">Total Invoiced</th>
                      <th className="py-3.5 px-4 text-right">Paid Received</th>
                      <th className="py-3.5 px-4 text-right">Outstanding</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-500">
                          No customer records found matching your filters.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map((cust) => (
                        <tr key={cust.customer_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50 text-slate-200' : 'hover:bg-slate-50/80 text-slate-800'}`}>
                          <td className={`py-3.5 px-4 font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
                            {cust.customer_code}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{cust.customer_name}</div>
                            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{cust.customer_email}</div>
                          </td>
                          <td className={`py-3.5 px-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {cust.customer_mobile}
                          </td>
                          <td className={`py-3.5 px-4 text-right font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            LKR {cust.credit_limit.toLocaleString()}
                          </td>
                          <td className={`py-3.5 px-4 text-right font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            LKR {cust.total_invoiced.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                            LKR {cust.total_paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black text-rose-600 dark:text-rose-400">
                            LKR {cust.total_outstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${cust.status === 'Fully Paid'
                                  ? isDark ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/40' : 'bg-emerald-100 text-emerald-800'
                                  : cust.status === 'Partially Paid'
                                    ? isDark ? 'bg-blue-950/60 text-blue-400 border border-blue-900/40' : 'bg-blue-100 text-blue-800'
                                    : cust.status === 'Outstanding Overdue'
                                      ? isDark ? 'bg-rose-950/60 text-rose-400 border border-rose-900/40' : 'bg-rose-100 text-rose-800'
                                      : isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                                }`}
                            >
                              {cust.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleOpenPaymentEntry(cust)}
                                title="Receive Payment"
                                className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-blue-950/60 text-blue-400 hover:bg-blue-900/80' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                                  }`}
                              >
                                <FiDollarSign className="text-base" />
                              </button>
                              <button
                                onClick={() => openBreakdown(cust)}
                                title="View Payment Breakdown"
                                className={`p-2 rounded-lg transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                              >
                                <FiEye className="text-base" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'OUTSTANDING' && (
            <div className={`rounded-2xl border shadow-sm p-6 space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h2 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <FiClock className="text-rose-500" />
                <span>Customer Payments Outstanding Ledger</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCustomers
                  .filter(c => c.total_outstanding > 0)
                  .map((cust) => (
                    <div
                      key={cust.customer_id}
                      className={`p-5 rounded-xl border space-y-3 ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={`text-xs font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{cust.customer_code}</span>
                          <h3 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{cust.customer_name}</h3>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${isDark ? 'bg-rose-950/60 text-rose-400 border border-rose-900/40' : 'bg-rose-100 text-rose-800'}`}>
                          {cust.status}
                        </span>
                      </div>

                      <div className={`space-y-1.5 text-xs border-t pt-2 ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                        <div className="flex justify-between">
                          <span>Total Invoiced:</span>
                          <span className="font-semibold">LKR {cust.total_invoiced.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Paid to Date:</span>
                          <span className="font-semibold text-emerald-600">LKR {cust.total_paid.toLocaleString()}</span>
                        </div>
                        <div className={`flex justify-between text-sm font-bold pt-1.5 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={isDark ? 'text-white' : 'text-slate-900'}>Outstanding Balance:</span>
                          <span className="text-rose-600 dark:text-rose-400">LKR {cust.total_outstanding.toLocaleString()}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenPaymentEntry(cust)}
                        className="w-full mt-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition-colors"
                      >
                        <FiDollarSign />
                        <span>Record Received Payment</span>
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {activeTab === 'AGING' && (
            <div className={`rounded-2xl border shadow-sm p-6 space-y-5 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div>
                <h2 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  <FiTrendingUp className="text-blue-500" />
                  <span>Customer Outstanding Aging Analysis Report</span>
                </h2>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Aging schedule of outstanding customer receivables grouped by period.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className={`border-b text-xs uppercase tracking-wider font-bold ${isDark ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4 text-right text-emerald-600">0 - 30 Days</th>
                      <th className="py-3 px-4 text-right text-blue-600">31 - 60 Days</th>
                      <th className="py-3 px-4 text-right text-amber-600">61 - 90 Days</th>
                      <th className="py-3 px-4 text-right text-rose-600">90+ Days (Overdue)</th>
                      <th className="py-3 px-4 text-right font-bold">Total Outstanding</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                    {filteredCustomers.map((cust) => (
                      <tr key={cust.customer_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                        <td className={`py-3 px-4 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          {cust.customer_name}
                          <span className={`block text-xs font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{cust.customer_code}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-600">
                          LKR {cust.aging.days0_30.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-blue-600">
                          LKR {cust.aging.days31_60.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-amber-600">
                          LKR {cust.aging.days61_90.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-rose-600">
                          LKR {cust.aging.days90Plus.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td className={`py-3 px-4 text-right font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                          LKR {cust.total_outstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'HISTORY' && (
            <div className={`rounded-2xl border shadow-sm overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <h2 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>Customer Payment Logs & Receipts</h2>
                <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total {payments.length} receipts recorded</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className={`border-b text-xs uppercase tracking-wider font-bold ${isDark ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <th className="py-3 px-4">Receipt No</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Payment Mode</th>
                      <th className="py-3 px-4">Reference / Details</th>
                      <th className="py-3 px-4 text-right">Amount Received</th>
                      <th className="py-3 px-4 text-center">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">No payment receipts found yet.</td>
                      </tr>
                    ) : (
                      payments.map((pay) => (
                        <tr key={pay.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                          <td className={`py-3 px-4 font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{pay.receiptNo}</td>
                          <td className={`py-3 px-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{pay.receivedDate}</td>
                          <td className={`py-3 px-4 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{pay.customerName}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${isDark ? 'bg-blue-950/60 text-blue-400 border border-blue-900/40' : 'bg-blue-100 text-blue-800'}`}>
                              {pay.paymentMode}
                            </span>
                          </td>
                          <td className={`py-3 px-4 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {pay.paymentMode === 'Cheque' && `Chq: ${pay.chequeNo || '-'} (${pay.bankName || ''})`}
                            {pay.paymentMode === 'Bank Transfer' && `Txn: ${pay.txnRef || '-'} (${pay.bankName || ''})`}
                            {pay.paymentMode === 'Credit Card / ATM Cards' && `Card: ${pay.cardType} ****${pay.cardLast4 || '0000'}`}
                            {pay.paymentMode === 'Cash' && `Received by ${pay.receivedBy || 'Staff'}`}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-emerald-600 dark:text-emerald-400">
                            LKR {pay.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => openReceipt(pay)}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 mx-auto transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-blue-600 hover:text-white' : 'bg-slate-100 text-slate-700 hover:bg-blue-600 hover:text-white'
                                }`}
                            >
                              <FiPrinter />
                              <span>View Receipt</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL: Customer Payment Received Entry */}
      {isEntryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className={`rounded-2xl border shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in duration-150 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
            <div className={`flex justify-between items-center border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl ${isDark ? 'bg-blue-950 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                  <FiDollarSign className="text-xl" />
                </div>
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Customer Payment Received Entry</h3>
              </div>
              <button
                onClick={() => setIsEntryModalOpen(false)}
                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'}`}
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Select Customer *
                  </label>
                  <select
                    value={formData.customerId}
                    onChange={handleCustomerSelectChange}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  >
                    <option value="" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>-- Choose Customer --</option>
                    {customers.map((c) => (
                      <option key={c.customer_id} value={c.customer_id} className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                        {c.customer_name} ({c.customer_code}) - Bal: LKR {c.total_outstanding.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Payment Received Date *
                  </label>
                  <input
                    type="date"
                    value={formData.receivedDate}
                    onChange={(e) => setFormData({ ...formData, receivedDate: e.target.value })}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Amount Received (LKR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-emerald-400'
                        : 'bg-slate-50 border border-slate-300 text-emerald-600 focus:bg-white'
                      }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Payment Mode *
                  </label>
                  <select
                    value={formData.paymentMode}
                    onChange={(e) => setFormData({ ...formData, paymentMode: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  >
                    <option value="Cash" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Cash</option>
                    <option value="Cheque" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Cheque</option>
                    <option value="Bank Transfer" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Bank Transfer</option>
                    <option value="Credit Card / ATM Cards" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Credit Card / ATM Cards</option>
                  </select>
                </div>
              </div>

              {/* Mode Specific Inputs */}
              {formData.paymentMode === 'Cheque' && (
                <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-3 ${isDark ? 'bg-blue-950/40 border-blue-900/40 text-white' : 'bg-blue-50 border-blue-200 text-slate-900'
                  }`}>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Cheque Number *</label>
                    <input
                      type="text"
                      placeholder="e.g. CHQ-998822"
                      value={formData.chequeNo}
                      onChange={(e) => setFormData({ ...formData, chequeNo: e.target.value })}
                      required
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Bank Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Commercial Bank"
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                </div>
              )}

              {formData.paymentMode === 'Bank Transfer' && (
                <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3 ${isDark ? 'bg-blue-950/40 border-blue-900/40 text-white' : 'bg-blue-50 border-blue-200 text-slate-900'
                  }`}>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Bank Name</label>
                    <input
                      type="text"
                      placeholder="e.g. HNB Bank"
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Account No</label>
                    <input
                      type="text"
                      placeholder="e.g. 0010992837"
                      value={formData.accountNo}
                      onChange={(e) => setFormData({ ...formData, accountNo: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Transaction Ref / Slip No</label>
                    <input
                      type="text"
                      placeholder="e.g. TXN-884920"
                      value={formData.txnRef}
                      onChange={(e) => setFormData({ ...formData, txnRef: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                </div>
              )}

              {formData.paymentMode === 'Credit Card / ATM Cards' && (
                <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3 ${isDark ? 'bg-blue-950/40 border-blue-900/40 text-white' : 'bg-blue-50 border-blue-200 text-slate-900'
                  }`}>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Card Type</label>
                    <select
                      value={formData.cardType}
                      onChange={(e) => setFormData({ ...formData, cardType: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="Visa" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Visa Card</option>
                      <option value="MasterCard" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>MasterCard</option>
                      <option value="Amex" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>American Express</option>
                      <option value="Debit / ATM Card" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Debit / ATM Card</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Card Last 4 Digits</label>
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="e.g. 4321"
                      value={formData.cardLast4}
                      onChange={(e) => setFormData({ ...formData, cardLast4: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Auth Code / Approval No</label>
                    <input
                      type="text"
                      placeholder="e.g. AUTH-0921"
                      value={formData.txnRef}
                      onChange={(e) => setFormData({ ...formData, txnRef: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Select Customer Invoice (Optional)
                  </label>
                  <select
                    value={formData.invoiceNumber}
                    onChange={(e) => {
                      const selectedInvNum = e.target.value;
                      const foundInv = customerInvoices.find(i => i.invoice_number === selectedInvNum);
                      setFormData({
                        ...formData,
                        invoiceNumber: selectedInvNum,
                        amount: foundInv && foundInv.total_amount > 0 ? String(foundInv.total_amount) : formData.amount
                      });
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  >
                    <option value="" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>-- General Deposit (No Specific Invoice) --</option>
                    {loadingInvoices ? (
                      <option disabled value="" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Loading customer invoices...</option>
                    ) : customerInvoices.length === 0 ? (
                      <option disabled value="" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>No invoices found for this customer</option>
                    ) : (
                      customerInvoices.map((inv) => (
                        <option key={inv.id} value={inv.invoice_number} className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                          {inv.invoice_number} (Dated: {inv.invoice_date}) - LKR {inv.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Received By</label>
                  <input
                    type="text"
                    value={formData.receivedBy}
                    onChange={(e) => setFormData({ ...formData, receivedBy: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Remarks / Notes</label>
                <textarea
                  rows={2}
                  placeholder="Additional payment details or remarks..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark
                      ? 'bg-slate-950 border border-slate-700 text-white'
                      : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                    }`}
                ></textarea>
              </div>

              <div className={`flex justify-end gap-3 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setIsEntryModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 flex items-center gap-2"
                >
                  <FiCheckCircle />
                  <span>Submit & Generate Receipt</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Customer Payment Breakdown */}
      {isBreakdownModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className={`rounded-2xl border shadow-2xl max-w-xl w-full p-6 space-y-4 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
            <div className={`flex justify-between items-center border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div>
                <span className={`text-xs font-bold ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>{selectedCustomer.customer_code}</span>
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedCustomer.customer_name}</h3>
              </div>
              <button
                onClick={() => setIsBreakdownModalOpen(false)}
                className={`p-1.5 rounded-full ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <div className={`grid grid-cols-3 gap-3 text-center p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
              <div>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Invoiced</div>
                <div className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>LKR {selectedCustomer.total_invoiced.toLocaleString()}</div>
              </div>
              <div>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Paid</div>
                <div className="font-bold text-sm text-emerald-600">LKR {selectedCustomer.total_paid.toLocaleString()}</div>
              </div>
              <div>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Outstanding</div>
                <div className="font-bold text-sm text-rose-600">LKR {selectedCustomer.total_outstanding.toLocaleString()}</div>
              </div>
            </div>

            <div>
              <h4 className={`text-sm font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Aging Breakdown</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className={`p-2.5 rounded-lg flex justify-between ${isDark ? 'bg-emerald-950/40 text-emerald-300' : 'bg-emerald-50 text-emerald-800'}`}>
                  <span>0 - 30 Days:</span>
                  <span className="font-bold">LKR {selectedCustomer.aging.days0_30.toLocaleString()}</span>
                </div>
                <div className={`p-2.5 rounded-lg flex justify-between ${isDark ? 'bg-blue-950/40 text-blue-300' : 'bg-blue-50 text-blue-800'}`}>
                  <span>31 - 60 Days:</span>
                  <span className="font-bold">LKR {selectedCustomer.aging.days31_60.toLocaleString()}</span>
                </div>
                <div className={`p-2.5 rounded-lg flex justify-between ${isDark ? 'bg-amber-950/40 text-amber-300' : 'bg-amber-50 text-amber-800'}`}>
                  <span>61 - 90 Days:</span>
                  <span className="font-bold">LKR {selectedCustomer.aging.days61_90.toLocaleString()}</span>
                </div>
                <div className={`p-2.5 rounded-lg flex justify-between ${isDark ? 'bg-rose-950/40 text-rose-300' : 'bg-rose-50 text-rose-800'}`}>
                  <span>90+ Days:</span>
                  <span className="font-bold">LKR {selectedCustomer.aging.days90Plus.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsBreakdownModalOpen(false)}
                className={`px-5 py-2 rounded-xl text-sm font-semibold ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Printable Receipt View */}
      {isReceiptModalOpen && selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-6 text-slate-800 relative animate-in fade-in zoom-in duration-150">
            <button
              onClick={() => setIsReceiptModalOpen(false)}
              className="absolute right-4 top-4 p-1.5 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500"
            >
              <FiX className="text-lg" />
            </button>

            {/* Receipt Printable Header */}
            <div className="text-center border-b border-slate-200 pb-4 space-y-1">
              <div className="text-xl font-black text-blue-900 tracking-wider uppercase">VIS ERP System</div>
              <div className="text-xs text-slate-500 font-medium">Official Payment Received Receipt</div>
              <div className="inline-block mt-2 px-3 py-1 bg-emerald-100 text-emerald-800 font-mono font-bold text-sm rounded-full">
                {selectedPayment.receiptNo}
              </div>
            </div>

            {/* Receipt Details */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Date Received:</span>
                <span className="font-semibold text-slate-900">{selectedPayment.receivedDate}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Customer Name:</span>
                <span className="font-bold text-slate-900">{selectedPayment.customerName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payment Mode:</span>
                <span className="font-bold text-blue-700">{selectedPayment.paymentMode}</span>
              </div>
              {selectedPayment.chequeNo && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Cheque No:</span>
                  <span className="font-mono text-slate-900">{selectedPayment.chequeNo} ({selectedPayment.bankName || ''})</span>
                </div>
              )}
              {selectedPayment.txnRef && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Reference / Txn:</span>
                  <span className="font-mono text-slate-900">{selectedPayment.txnRef}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Invoice / Allocation:</span>
                <span className="font-medium text-slate-900">{selectedPayment.invoiceNumber || 'General Deposit'}</span>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl flex justify-between items-center my-4 border border-emerald-100">
                <span className="font-bold text-slate-700">Total Amount Paid:</span>
                <span className="text-2xl font-black text-emerald-700">
                  LKR {selectedPayment.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="text-center text-xs text-slate-400 border-t border-slate-100 pt-4 font-medium">
              Thank you for your business. Generated by Accounts & Finance Module.
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-500/20"
              >
                <FiPrinter />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={() => setIsReceiptModalOpen(false)}
                className="px-5 py-2.5 border border-slate-300 rounded-xl font-bold text-sm text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountsCustomers;

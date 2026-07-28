import React, { useState, useEffect } from 'react';
import {
  FiTruck,
  FiPlus,
  FiSearch,
  FiDollarSign,
  FiClock,
  FiCheckCircle,
  FiFileText,
  FiPrinter,
  FiX,
  FiFilter
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useTheme } from '../../contexts/ThemeContext';

interface SupplierSummary {
  supplier_id: number | string;
  supplier_code: string;
  supplier_name: string;
  business_registration_number: string;
  supplier_mobile: string;
  supplier_email: string;
  total_billed: number;
  total_paid: number;
  total_outstanding: number;
  status: 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue' | string;
  payment_count: number;
  last_payment_date: string | null;
}

interface VoucherRecord {
  id: number;
  voucherNo: string;
  supplierId: string | number;
  supplierCode: string;
  supplierName: string;
  amount: number;
  paymentMode: 'Cash' | 'Cheque' | 'Bank Transfer' | 'Credit Card / ATM Cards' | string;
  voucherDate: string;
  chequeNo?: string;
  bankName?: string;
  branchName?: string;
  accountNo?: string;
  cardType?: string;
  cardLast4?: string;
  txnRef?: string;
  paidBy?: string;
  poNumber?: string;
  notes?: string;
}

const AccountsSuppliers: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [suppliers, setSuppliers] = useState<SupplierSummary[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'OUTSTANDING' | 'VOUCHERS'>('OVERVIEW');

  // Modal States
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);
  const [isVoucherPrintOpen, setIsVoucherPrintOpen] = useState<boolean>(false);
  const [selectedVoucher, setSelectedVoucher] = useState<VoucherRecord | null>(null);

  // Form State for Payment Voucher
  const [formData, setFormData] = useState({
    supplierId: '',
    supplierCode: '',
    supplierName: '',
    amount: '',
    paymentMode: 'Cash',
    voucherDate: new Date().toISOString().slice(0, 10),
    chequeNo: '',
    bankName: '',
    branchName: '',
    accountNo: '',
    cardType: 'Visa',
    cardLast4: '',
    txnRef: '',
    paidBy: 'Finance Executive',
    poNumber: '',
    notes: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [supRes, vouchRes] = await Promise.all([
        fetch('/api/accounts-finance/suppliers-summary'),
        fetch('/api/accounts-finance/supplier-payments')
      ]);

      if (supRes.ok) {
        const supData = await supRes.json();
        setSuppliers(supData.data || []);
      }
      if (vouchRes.ok) {
        const vouchData = await vouchRes.json();
        setVouchers(vouchData.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch supplier finance data', err);
      toast.error('Failed to load supplier financial records.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenVoucherForm = (supplier?: SupplierSummary) => {
    if (supplier) {
      setFormData({
        ...formData,
        supplierId: String(supplier.supplier_id),
        supplierCode: supplier.supplier_code,
        supplierName: supplier.supplier_name,
        amount: supplier.total_outstanding > 0 ? String(supplier.total_outstanding) : '',
      });
    } else {
      setFormData({
        supplierId: '',
        supplierCode: '',
        supplierName: '',
        amount: '',
        paymentMode: 'Cash',
        voucherDate: new Date().toISOString().slice(0, 10),
        chequeNo: '',
        bankName: '',
        branchName: '',
        accountNo: '',
        cardType: 'Visa',
        cardLast4: '',
        txnRef: '',
        paidBy: 'Finance Executive',
        poNumber: '',
        notes: '',
      });
    }
    setIsVoucherModalOpen(true);
  };

  const handleSupplierSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const found = suppliers.find(s => String(s.supplier_id) === val || s.supplier_code === val);
    if (found) {
      setFormData({
        ...formData,
        supplierId: String(found.supplier_id),
        supplierCode: found.supplier_code,
        supplierName: found.supplier_name,
        amount: found.total_outstanding > 0 ? String(found.total_outstanding) : '',
      });
    } else {
      setFormData({
        ...formData,
        supplierId: '',
        supplierCode: '',
        supplierName: '',
      });
    }
  };

  const handleSubmitVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierName) {
      toast.error('Please select a supplier.');
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      toast.error('Please enter a valid payment amount.');
      return;
    }

    try {
      const res = await fetch('/api/accounts-finance/supplier-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        toast.success(`Payment Voucher created! Ref: ${data.voucherNo}`);
        setIsVoucherModalOpen(false);
        setSelectedVoucher(data.payment);
        setIsVoucherPrintOpen(true);
        fetchData();
      } else {
        toast.error(data.message || 'Error generating voucher');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error. Failed to create voucher.');
    }
  };

  const openVoucherPrint = (v: VoucherRecord) => {
    setSelectedVoucher(v);
    setIsVoucherPrintOpen(true);
  };

  const filteredSuppliers = suppliers.filter(s => {
    const matchesSearch =
      s.supplier_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.supplier_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.business_registration_number.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' || s.status.toUpperCase() === statusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  // KPI Calculations
  const totalPayables = suppliers.reduce((sum, s) => sum + s.total_billed, 0);
  const totalPaidOut = suppliers.reduce((sum, s) => sum + s.total_paid, 0);
  const totalOutstanding = suppliers.reduce((sum, s) => sum + s.total_outstanding, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div
        className={`flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl text-white shadow-xl ${isDark
            ? 'bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 border border-slate-800'
            : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700'
          }`}
      >
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-md">
              <FiTruck className="text-2xl text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Supplier Accounts Status</h1>
              <p className="text-indigo-100 text-sm">Accounts & Finance / Suppliers Module</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenVoucherForm()}
            className="flex items-center gap-2 bg-white text-indigo-700 hover:bg-indigo-50 px-5 py-2.5 rounded-xl font-bold shadow-lg transition-all duration-200 active:scale-95"
          >
            <FiPlus className="text-lg" />
            <span>Make Payment Voucher</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-950/50 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
            <FiFileText className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Supplier Billed</p>
            <h3 className={`text-xl font-bold mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>LKR {totalPayables.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-emerald-950/50 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
            <FiCheckCircle className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Payments Disbursed</p>
            <h3 className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">LKR {totalPaidOut.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className={`p-3 rounded-xl ${isDark ? 'bg-rose-950/50 text-rose-400' : 'bg-rose-50 text-rose-600'}`}>
            <FiClock className="text-2xl" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Outstanding Payables</p>
            <h3 className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">LKR {totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}</h3>
          </div>
        </div>
      </div>

      {/* Tabs and Filters */}
      <div className={`p-4 rounded-2xl border shadow-sm space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
            {[
              { id: 'OVERVIEW', label: 'Supplier Ledger Overview' },
              { id: 'OUTSTANDING', label: 'Outstanding Payables' },
              { id: 'VOUCHERS', label: 'Issued Payment Vouchers' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${activeTab === t.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : isDark
                      ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <FiSearch className="absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search supplier name, code, or business reg no..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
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
              className={`px-3 py-2.5 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                  ? 'bg-slate-950 border border-slate-800 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white'
                }`}
            >
              <option value="ALL">All Payment Statuses</option>
              <option value="OVERDUE">Overdue / Pending</option>
              <option value="PARTIALLY PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {loading ? (
        <div className={`flex flex-col items-center justify-center p-12 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-3 text-slate-500 text-sm font-medium">Loading supplier records from database...</p>
        </div>
      ) : (
        <>
          {activeTab === 'OVERVIEW' && (
            <div className={`rounded-2xl border shadow-sm overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className={`border-b text-xs uppercase tracking-wider font-bold ${isDark ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <th className="py-3.5 px-4">Supplier Code</th>
                      <th className="py-3.5 px-4">Supplier Name</th>
                      <th className="py-3.5 px-4">Biz Reg No</th>
                      <th className="py-3.5 px-4 text-right">Total Billed</th>
                      <th className="py-3.5 px-4 text-right">Total Paid</th>
                      <th className="py-3.5 px-4 text-right">Outstanding Payable</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                    {filteredSuppliers.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-500">
                          No supplier records found matching criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredSuppliers.map((sup) => (
                        <tr key={sup.supplier_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50 text-slate-200' : 'hover:bg-slate-50/80 text-slate-800'}`}>
                          <td className={`py-3.5 px-4 font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>
                            {sup.supplier_code}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{sup.supplier_name}</div>
                            <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{sup.supplier_email}</div>
                          </td>
                          <td className={`py-3.5 px-4 font-mono text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                            {sup.business_registration_number}
                          </td>
                          <td className={`py-3.5 px-4 text-right font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            LKR {sup.total_billed.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                            LKR {sup.total_paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right font-black text-rose-600 dark:text-rose-400">
                            LKR {sup.total_outstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${sup.status === 'Paid'
                                  ? isDark ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/40' : 'bg-emerald-100 text-emerald-800'
                                  : sup.status === 'Partially Paid'
                                    ? isDark ? 'bg-blue-950/60 text-blue-400 border border-blue-900/40' : 'bg-blue-100 text-blue-800'
                                    : isDark ? 'bg-rose-950/60 text-rose-400 border border-rose-900/40' : 'bg-rose-100 text-rose-800'
                                }`}
                            >
                              {sup.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleOpenVoucherForm(sup)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 mx-auto transition-colors shadow-sm"
                            >
                              <FiDollarSign />
                              <span>Make Voucher</span>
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

          {activeTab === 'OUTSTANDING' && (
            <div className={`rounded-2xl border shadow-sm p-6 space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <h2 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                <FiClock className="text-rose-500" />
                <span>Supplier Outstanding Payables Ledger</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSuppliers
                  .filter(s => s.total_outstanding > 0)
                  .map((sup) => (
                    <div
                      key={sup.supplier_id}
                      className={`p-5 rounded-xl border space-y-3 ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={`text-xs font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>{sup.supplier_code}</span>
                          <h3 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{sup.supplier_name}</h3>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${isDark ? 'bg-rose-950/60 text-rose-400 border border-rose-900/40' : 'bg-rose-100 text-rose-800'}`}>
                          {sup.status}
                        </span>
                      </div>

                      <div className={`space-y-1.5 text-xs border-t pt-2 ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                        <div className="flex justify-between">
                          <span>Total PO / Billed:</span>
                          <span className="font-semibold">LKR {sup.total_billed.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Paid to Date:</span>
                          <span className="font-semibold text-emerald-600">LKR {sup.total_paid.toLocaleString()}</span>
                        </div>
                        <div className={`flex justify-between text-sm font-bold pt-1.5 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={isDark ? 'text-white' : 'text-slate-900'}>Net Payable:</span>
                          <span className="text-rose-600">LKR {sup.total_outstanding.toLocaleString()}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenVoucherForm(sup)}
                        className="w-full mt-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition-colors"
                      >
                        <FiDollarSign />
                        <span>Issue Payment Voucher</span>
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {activeTab === 'VOUCHERS' && (
            <div className={`rounded-2xl border shadow-sm overflow-hidden ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className={`p-4 border-b flex justify-between items-center ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <h2 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>Issued Supplier Payment Vouchers</h2>
                <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total {vouchers.length} vouchers recorded</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className={`border-b text-xs uppercase tracking-wider font-bold ${isDark ? 'bg-slate-950/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
                      <th className="py-3 px-4">Voucher No</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4">Payment Mode</th>
                      <th className="py-3 px-4">Reference / Details</th>
                      <th className="py-3 px-4 text-right">Amount Paid</th>
                      <th className="py-3 px-4 text-center">Voucher Document</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                    {vouchers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">No payment vouchers issued yet.</td>
                      </tr>
                    ) : (
                      vouchers.map((v) => (
                        <tr key={v.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'}`}>
                          <td className={`py-3 px-4 font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>{v.voucherNo}</td>
                          <td className={`py-3 px-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{v.voucherDate}</td>
                          <td className={`py-3 px-4 font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{v.supplierName}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${isDark ? 'bg-indigo-950/60 text-indigo-400 border border-indigo-900/40' : 'bg-indigo-100 text-indigo-800'}`}>
                              {v.paymentMode}
                            </span>
                          </td>
                          <td className={`py-3 px-4 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {v.paymentMode === 'Cheque' && `Chq: ${v.chequeNo || '-'} (${v.bankName || ''})`}
                            {v.paymentMode === 'Bank Transfer' && `Txn: ${v.txnRef || '-'} (${v.bankName || ''})`}
                            {v.paymentMode === 'Credit Card / ATM Cards' && `Card: ${v.cardType} ****${v.cardLast4 || '0000'}`}
                            {v.paymentMode === 'Cash' && `Paid by ${v.paidBy || 'Finance'}`}
                          </td>
                          <td className="py-3 px-4 text-right font-black text-emerald-600 dark:text-emerald-400">
                            LKR {v.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => openVoucherPrint(v)}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 mx-auto transition-colors ${isDark ? 'bg-slate-800 text-slate-300 hover:bg-indigo-600 hover:text-white' : 'bg-slate-100 text-slate-700 hover:bg-indigo-600 hover:text-white'
                                }`}
                            >
                              <FiPrinter />
                              <span>View Voucher</span>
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

      {/* MODAL: Make Payment Voucher for Supplier */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className={`rounded-2xl border shadow-2xl max-w-2xl w-full p-6 space-y-5 animate-in fade-in zoom-in duration-150 ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
            <div className={`flex justify-between items-center border-b pb-3 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-xl ${isDark ? 'bg-indigo-950 text-indigo-400' : 'bg-indigo-50 text-indigo-600'}`}>
                  <FiDollarSign className="text-xl" />
                </div>
                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Make Supplier Payment Voucher</h3>
              </div>
              <button
                onClick={() => setIsVoucherModalOpen(false)}
                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'}`}
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <form onSubmit={handleSubmitVoucher} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Select Supplier *
                  </label>
                  <select
                    value={formData.supplierId}
                    onChange={handleSupplierSelectChange}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  >
                    <option value="" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>-- Choose Supplier --</option>
                    {suppliers.map((s) => (
                      <option key={s.supplier_id} value={s.supplier_id} className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>
                        {s.supplier_name} ({s.supplier_code}) - Payable: LKR {s.total_outstanding.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Voucher Date *
                  </label>
                  <input
                    type="date"
                    value={formData.voucherDate}
                    onChange={(e) => setFormData({ ...formData, voucherDate: e.target.value })}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    Payment Amount (LKR) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                    className={`w-full px-3 py-2 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-indigo-400'
                        : 'bg-slate-50 border border-slate-300 text-indigo-600 focus:bg-white'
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
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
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

              {/* Mode-Specific Input Fields */}
              {formData.paymentMode === 'Cheque' && (
                <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-2 gap-3 ${isDark ? 'bg-indigo-950/40 border-indigo-900/40 text-white' : 'bg-indigo-50 border-indigo-200 text-slate-900'
                  }`}>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Cheque Number *</label>
                    <input
                      type="text"
                      placeholder="e.g. CHQ-110022"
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
                      placeholder="e.g. Bank of Ceylon"
                      value={formData.bankName}
                      onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                </div>
              )}

              {formData.paymentMode === 'Bank Transfer' && (
                <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3 ${isDark ? 'bg-indigo-950/40 border-indigo-900/40 text-white' : 'bg-indigo-50 border-indigo-200 text-slate-900'
                  }`}>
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
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Account No</label>
                    <input
                      type="text"
                      placeholder="e.g. 8830192830"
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
                      placeholder="e.g. TRF-99201"
                      value={formData.txnRef}
                      onChange={(e) => setFormData({ ...formData, txnRef: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                </div>
              )}

              {formData.paymentMode === 'Credit Card / ATM Cards' && (
                <div className={`p-4 rounded-xl border grid grid-cols-1 sm:grid-cols-3 gap-3 ${isDark ? 'bg-indigo-950/40 border-indigo-900/40 text-white' : 'bg-indigo-50 border-indigo-200 text-slate-900'
                  }`}>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Card Type</label>
                    <select
                      value={formData.cardType}
                      onChange={(e) => setFormData({ ...formData, cardType: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    >
                      <option value="Visa" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Visa Corporate</option>
                      <option value="MasterCard" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>MasterCard Business</option>
                      <option value="Amex" className={isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Amex Corporate</option>
                    </select>
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Card Last 4 Digits</label>
                    <input
                      type="text"
                      maxLength={4}
                      placeholder="e.g. 7788"
                      value={formData.cardLast4}
                      onChange={(e) => setFormData({ ...formData, cardLast4: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-sm ${isDark ? 'bg-slate-900 border border-slate-700 text-white' : 'bg-white border border-slate-300 text-slate-900'
                        }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Auth Code</label>
                    <input
                      type="text"
                      placeholder="e.g. AUTH-4491"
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
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>PO / Bill Ref # (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. PO-2026-001"
                    value={formData.poNumber}
                    onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Approved & Paid By</label>
                  <input
                    type="text"
                    value={formData.paidBy}
                    onChange={(e) => setFormData({ ...formData, paidBy: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                        ? 'bg-slate-950 border border-slate-700 text-white'
                        : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                      }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Description / Voucher Notes</label>
                <textarea
                  rows={2}
                  placeholder="Details of disbursement..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${isDark
                      ? 'bg-slate-950 border border-slate-700 text-white'
                      : 'bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white'
                    }`}
                ></textarea>
              </div>

              <div className={`flex justify-end gap-3 pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setIsVoucherModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-md shadow-indigo-500/20 flex items-center gap-2"
                >
                  <FiCheckCircle />
                  <span>Generate Payment Voucher</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Printable Payment Voucher View */}
      {isVoucherPrintOpen && selectedVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-6 text-slate-800 relative animate-in fade-in zoom-in duration-150">
            <button
              onClick={() => setIsVoucherPrintOpen(false)}
              className="absolute right-4 top-4 p-1.5 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-500"
            >
              <FiX className="text-lg" />
            </button>

            {/* Voucher Header */}
            <div className="text-center border-b border-slate-200 pb-4 space-y-1">
              <div className="text-xl font-black text-slate-900 tracking-wider uppercase">VIS ERP System</div>
              <div className="text-xs text-slate-500 font-medium">Official Supplier Payment Voucher</div>
              <div className="inline-block mt-2 px-3 py-1 bg-indigo-100 text-indigo-900 font-mono font-bold text-sm rounded-full">
                {selectedVoucher.voucherNo}
              </div>
            </div>

            {/* Voucher Body */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Voucher Date:</span>
                <span className="font-semibold text-slate-900">{selectedVoucher.voucherDate}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Payee / Supplier:</span>
                <span className="font-bold text-slate-900">{selectedVoucher.supplierName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Disbursement Mode:</span>
                <span className="font-bold text-indigo-700">{selectedVoucher.paymentMode}</span>
              </div>
              {selectedVoucher.chequeNo && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Cheque No:</span>
                  <span className="font-mono text-slate-900">{selectedVoucher.chequeNo} ({selectedVoucher.bankName || ''})</span>
                </div>
              )}
              {selectedVoucher.txnRef && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Reference / Txn:</span>
                  <span className="font-mono text-slate-900">{selectedVoucher.txnRef}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">PO / Reference:</span>
                <span className="font-medium text-slate-900">{selectedVoucher.poNumber || 'General Voucher'}</span>
              </div>

              <div className="p-4 bg-indigo-50 rounded-xl flex justify-between items-center my-4 border border-indigo-100">
                <span className="font-bold text-slate-700">Net Amount Paid:</span>
                <span className="text-2xl font-black text-indigo-900">
                  LKR {selectedVoucher.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Signature Blocks */}
            <div className="grid grid-cols-2 gap-4 pt-6 border-t border-slate-200 text-center text-xs">
              <div className="space-y-6">
                <div className="h-8 border-b border-dashed border-slate-300"></div>
                <p className="font-semibold text-slate-600">Prepared By ({selectedVoucher.paidBy || 'Finance'})</p>
              </div>
              <div className="space-y-6">
                <div className="h-8 border-b border-dashed border-slate-300"></div>
                <p className="font-semibold text-slate-600">Authorized Manager Signature</p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20"
              >
                <FiPrinter />
                <span>Print Payment Voucher</span>
              </button>
              <button
                onClick={() => setIsVoucherPrintOpen(false)}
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

export default AccountsSuppliers;

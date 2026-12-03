import React, { useEffect, useState, useCallback } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import {
  FiPlus, FiX, FiDollarSign, FiUsers, FiFileText,
  FiChevronRight, FiAlertCircle, FiCheckCircle, FiClock,
  FiSearch, FiRefreshCw, FiPrinter, FiArrowLeft
} from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { formatMoney } from '@/contexts/CurrencyContext';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Customer { id: number; customer_code: string; customer_name: string; }
interface Invoice {
  id: number; invoice_number: string; invoice_date: string;
  invoice_amount: number; paid_amount: number; outstanding: number;
}
interface InvoiceLine { invoiceId: number; allocatedAmount: string; }
interface OutstandingRow {
  customer_id: number; customer_code: string; customer_name: string;
  invoice_count: number; invoice_numbers: string;
  total_invoiced: number; total_paid: number; total_outstanding: number;
  last_payment_date: string | null;
}
interface PaymentHistoryRow {
  deposit_code: string; received_date: string; payment_mode: string;
  bank_name: string; cheque_no: string; total_amount: number;
  invoice_numbers: string; allocated_amounts: string;
}
interface CustomerDetail {
  customer: Customer;
  summary: { totalInvoiced: number; totalPaid: number; totalOutstanding: number };
  invoices: (Invoice & { last_payment_date: string | null })[];
  paymentHistory: PaymentHistoryRow[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (v: number | string) =>
  `LKR ${Number(v).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString('en-LK', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

// ─── Component ────────────────────────────────────────────────────────────────
const CustomerPayments: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  // Tab: 'record' | 'outstanding' | 'detail'
  const [tab, setTab] = useState<'record' | 'outstanding' | 'detail'>('outstanding');

  // Data
  const [customers, setCustomers]       = useState<Customer[]>([]);
  const [outstanding, setOutstanding]   = useState<OutstandingRow[]>([]);
  const [detail, setDetail]             = useState<CustomerDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [search, setSearch]             = useState('');

  // Payment form
  const [formCustomer, setFormCustomer] = useState('');
  const [invoiceOptions, setInvoiceOptions] = useState<Invoice[]>([]);
  const [lines, setLines]               = useState<InvoiceLine[]>([]);
  const [paymentMode, setPaymentMode]   = useState('Cash');
  const [receivedDate, setReceivedDate] = useState(new Date().toISOString().slice(0, 10));
  const [bankName, setBankName]         = useState('');
  const [branchName, setBranchName]     = useState('');
  const [accountNo, setAccountNo]       = useState('');
  const [chequeNo, setChequeNo]         = useState('');
  const [notes, setNotes]               = useState('');
  const [submitting, setSubmitting]     = useState(false);

  // ── Fetch helpers ──────────────────────────────────────────────────────────
  const fetchCustomers = useCallback(async () => {
    try {
      const res = await authenticatedFetch('/api/master/customers');
      const data = await res.json();
      setCustomers(data.data || data || []);
    } catch { /* silent */ }
  }, []);

  const fetchOutstanding = useCallback(async () => {
    try {
      const res = await authenticatedFetch('/api/sales/customer-payments/outstanding');
      const data = await res.json();
      setOutstanding(data.data || []);
    } catch (err: any) {
      toast.error('Failed to load outstanding report');
    }
  }, []);

  const fetchInvoicesForCustomer = async (customerId: string) => {
    setInvoiceOptions([]);
    setLines([]);
    if (!customerId) return;
    try {
      const res = await authenticatedFetch(`/api/sales/customer-payments/invoices/${customerId}`);
      const data = await res.json();
      const inv: Invoice[] = data.data || [];
      setInvoiceOptions(inv);
      // Pre-populate lines with 0 allocation
      setLines(inv.map(i => ({ invoiceId: i.id, allocatedAmount: '' })));
    } catch { toast.error('Failed to load invoices'); }
  };

  const fetchDetail = async (customerId: number) => {
    setLoadingDetail(true);
    try {
      const res = await authenticatedFetch(`/api/sales/customer-payments/outstanding/${customerId}`);
      const data = await res.json();
      setDetail(data);
      setTab('detail');
    } catch { toast.error('Failed to load customer detail'); }
    finally { setLoadingDetail(false); }
  };

  useEffect(() => {
    fetchCustomers();
    fetchOutstanding();
  }, [fetchCustomers, fetchOutstanding]);

  // ── Payment form submission ────────────────────────────────────────────────
  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCustomer) return toast.error('Select a customer');

    const filledLines = lines.filter(l => Number(l.allocatedAmount) > 0);
    if (!filledLines.length) return toast.error('Enter at least one invoice payment amount');

    // Validate: don't over-pay any invoice
    for (const l of filledLines) {
      const inv = invoiceOptions.find(i => i.id === l.invoiceId);
      if (inv && Number(l.allocatedAmount) > Number(inv.outstanding)) {
        return toast.error(`Amount for ${inv.invoice_number} exceeds outstanding (${fmt(inv.outstanding)})`);
      }
    }

    setSubmitting(true);
    try {
      const res = await authenticatedFetch('/api/sales/customer-payments/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: Number(formCustomer),
          receivedDate,
          paymentMode,
          bankName: bankName || undefined,
          branchName: branchName || undefined,
          accountNo: accountNo || undefined,
          chequeNo: chequeNo || undefined,
          notes: notes || undefined,
          invoices: filledLines.map(l => ({
            invoiceId: l.invoiceId,
            allocatedAmount: Number(l.allocatedAmount),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');
      toast.success(`✅ Payment recorded (${data.depositCode})`);
      // Reset form
      setFormCustomer(''); setLines([]); setInvoiceOptions([]);
      setBankName(''); setBranchName(''); setAccountNo('');
      setChequeNo(''); setNotes(''); setPaymentMode('Cash');
      // Refresh outstanding
      fetchOutstanding();
      setTab('outstanding');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Line helpers ───────────────────────────────────────────────────────────
  const updateLine = (invoiceId: number, val: string) =>
    setLines(prev => prev.map(l => l.invoiceId === invoiceId ? { ...l, allocatedAmount: val } : l));

  const totalAllocating = lines.reduce((s, l) => s + Number(l.allocatedAmount || 0), 0);

  // ── Filtered outstanding ───────────────────────────────────────────────────
  const filteredOutstanding = outstanding.filter(r =>
    !search ||
    r.customer_name.toLowerCase().includes(search.toLowerCase()) ||
    r.customer_code.toLowerCase().includes(search.toLowerCase())
  );

  // ── Styles ─────────────────────────────────────────────────────────────────
  const card = `rounded-2xl border p-6 ${isDark ? 'bg-gray-800/60 border-gray-700' : 'bg-white border-gray-200'} shadow-sm`;
  const label = `block text-xs font-semibold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-600'}`;
  const input = `w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition
    ${isDark ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-white border-gray-300 text-gray-900'}`;
  const btn = (colour: string) =>
    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition hover:opacity-90 active:scale-95 ${colour}`;

  return (
    <div className={`min-h-screen p-4 md:p-8 ${isDark ? 'bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <FiDollarSign className="text-white text-lg" />
            </div>
            Customer Payments
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Record payments, track outstanding invoices & generate reports
          </p>
        </div>

        {/* Tab switcher */}
        <div className={`flex rounded-xl p-1 gap-1 ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`}>
          {(['outstanding', 'record'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === t
                  ? 'bg-blue-600 text-white shadow'
                  : isDark ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t === 'outstanding' ? '📊 Outstanding Report' : '+ Record Payment'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Outstanding Report ── */}
      {tab === 'outstanding' && (
        <div className="space-y-6">
          {/* Search & Refresh */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                className={`${input} pl-9`}
                placeholder="Search customer name or code…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <button onClick={fetchOutstanding} className={btn('bg-gray-600')}>
              <FiRefreshCw size={14} /> Refresh
            </button>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Customers with Outstanding', val: outstanding.length, icon: FiUsers, colour: 'from-blue-500 to-blue-700' },
              { label: 'Total Invoiced', val: fmt(outstanding.reduce((s, r) => s + Number(r.total_invoiced), 0)), icon: FiFileText, colour: 'from-purple-500 to-purple-700' },
              { label: 'Total Outstanding', val: fmt(outstanding.reduce((s, r) => s + Number(r.total_outstanding), 0)), icon: FiAlertCircle, colour: 'from-red-500 to-red-700' },
            ].map(card => (
              <div key={card.label} className={`rounded-2xl bg-gradient-to-br ${card.colour} p-5 text-white shadow-lg`}>
                <div className="flex items-center gap-3 mb-2">
                  <card.icon size={20} />
                  <span className="text-sm font-medium opacity-90">{card.label}</span>
                </div>
                <div className="text-2xl font-bold">{card.val}</div>
              </div>
            ))}
          </div>

          {/* Outstanding table */}
          <div className={card}>
            <h2 className="text-lg font-bold mb-4">Customer-wise Outstanding</h2>
            {filteredOutstanding.length === 0 ? (
              <div className={`text-center py-16 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                <FiCheckCircle size={48} className="mx-auto mb-3 opacity-40" />
                <p className="font-semibold">No outstanding invoices</p>
                <p className="text-sm">All invoices are fully paid</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                      {['Customer Code', 'Customer Name', 'Invoices', 'Invoice Nos', 'Total Invoiced', 'Total Paid', 'Outstanding', 'Last Payment', ''].map(h => (
                        <th key={h} className={`text-left py-3 px-3 text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOutstanding.map(row => (
                      <tr key={row.customer_id}
                          className={`border-b transition-colors ${isDark ? 'border-gray-700/50 hover:bg-gray-700/30' : 'border-gray-100 hover:bg-blue-50/50'}`}>
                        <td className="py-3 px-3 font-mono font-semibold text-blue-500">{row.customer_code}</td>
                        <td className="py-3 px-3 font-semibold">{row.customer_name}</td>
                        <td className="py-3 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isDark ? 'bg-blue-900 text-blue-300' : 'bg-blue-100 text-blue-700'}`}>
                            {row.invoice_count}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs max-w-[180px] truncate" title={row.invoice_numbers}>
                          {row.invoice_numbers}
                        </td>
                        <td className="py-3 px-3">{fmt(row.total_invoiced)}</td>
                        <td className="py-3 px-3 text-green-500">{fmt(row.total_paid)}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-1 rounded-lg font-bold text-xs ${
                            Number(row.total_outstanding) > 0
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-green-100 text-green-700'
                          }`}>{fmt(row.total_outstanding)}</span>
                        </td>
                        <td className="py-3 px-3 text-xs">{fmtDate(row.last_payment_date)}</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => fetchDetail(row.customer_id)}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition
                              ${isDark ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                          >
                            View <FiChevronRight size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Customer Detail / Drill-down ── */}
      {tab === 'detail' && detail && (
        <div className="space-y-6">
          <button onClick={() => setTab('outstanding')} className={`flex items-center gap-2 text-sm ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-900'}`}>
            <FiArrowLeft /> Back to report
          </button>

          {/* Customer header */}
          <div className={`${card} flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
            <div>
              <p className="text-xs font-semibold text-blue-500 mb-1">{detail.customer?.customer_code}</p>
              <h2 className="text-xl font-bold">{detail.customer?.customer_name}</h2>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { label: 'Total Invoiced', val: fmt(detail.summary.totalInvoiced), colour: 'text-gray-500' },
                { label: 'Total Paid', val: fmt(detail.summary.totalPaid), colour: 'text-green-500' },
                { label: 'Outstanding', val: fmt(detail.summary.totalOutstanding), colour: 'text-red-500' },
              ].map(s => (
                <div key={s.label}>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{s.label}</p>
                  <p className={`text-lg font-bold ${s.colour}`}>{s.val}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => { setFormCustomer(String(detail.customer?.id)); setTab('record'); fetchInvoicesForCustomer(String(detail.customer?.id)); }}
              className={btn('bg-blue-600')}
            >
              <FiPlus size={14} /> Record Payment
            </button>
          </div>

          {/* Invoice breakdown table */}
          <div className={card}>
            <h3 className="font-bold text-base mb-4">Invoice Outstanding Breakdown</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                    {['Invoice No', 'Invoice Date', 'Invoice Amount', 'Paid Amount', 'Outstanding', 'Status', 'Last Payment'].map(h => (
                      <th key={h} className={`text-left py-3 px-3 text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {detail.invoices.map(inv => {
                    const os = Number(inv.outstanding);
                    const isPaid = os <= 0;
                    return (
                      <tr key={inv.id} className={`border-b ${isDark ? 'border-gray-700/50' : 'border-gray-100'}`}>
                        <td className="py-3 px-3 font-mono font-semibold text-blue-500">{inv.invoice_number}</td>
                        <td className="py-3 px-3">{fmtDate(inv.invoice_date)}</td>
                        <td className="py-3 px-3">{fmt(inv.invoice_amount)}</td>
                        <td className="py-3 px-3 text-green-500">{fmt(inv.paid_amount)}</td>
                        <td className="py-3 px-3 font-bold text-red-500">{isPaid ? '—' : fmt(os)}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${isPaid ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                            {isPaid ? '✅ Paid' : '⏳ Partial'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-xs">{fmtDate(inv.last_payment_date)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment history */}
          {detail.paymentHistory.length > 0 && (
            <div className={card}>
              <h3 className="font-bold text-base mb-4">Payment History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                      {['Receipt No', 'Date', 'Mode', 'Bank / Cheque', 'Invoices', 'Amount'].map(h => (
                        <th key={h} className={`text-left py-3 px-3 text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {detail.paymentHistory.map((p, i) => (
                      <tr key={i} className={`border-b ${isDark ? 'border-gray-700/50' : 'border-gray-100'}`}>
                        <td className="py-3 px-3 font-mono font-semibold text-green-500">{p.deposit_code}</td>
                        <td className="py-3 px-3">{fmtDate(p.received_date)}</td>
                        <td className="py-3 px-3">{p.payment_mode}</td>
                        <td className="py-3 px-3 text-xs">{p.bank_name || p.cheque_no || '—'}</td>
                        <td className="py-3 px-3 text-xs">{p.invoice_numbers}</td>
                        <td className="py-3 px-3 font-bold">{fmt(p.total_amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Record Payment Form ── */}
      {tab === 'record' && (
        <form onSubmit={handleRecord} className="space-y-6 max-w-4xl mx-auto">
          {/* Customer & Date */}
          <div className={card}>
            <h2 className="font-bold text-lg mb-5 flex items-center gap-2">
              <FiUsers className="text-blue-500" /> Payment Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Customer */}
              <div className="sm:col-span-2">
                <label className={label}>Customer *</label>
                <select
                  className={input}
                  value={formCustomer}
                  onChange={e => { setFormCustomer(e.target.value); fetchInvoicesForCustomer(e.target.value); }}
                  required
                >
                  <option value="">— Select Customer —</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.customer_code} – {c.customer_name}</option>
                  ))}
                </select>
              </div>

              {/* Received Date */}
              <div>
                <label className={label}>Received Date *</label>
                <input type="date" className={input} value={receivedDate}
                  onChange={e => setReceivedDate(e.target.value)} required />
              </div>

              {/* Payment Mode */}
              <div>
                <label className={label}>Payment Mode *</label>
                <select className={input} value={paymentMode} onChange={e => setPaymentMode(e.target.value)}>
                  {['Cash', 'Bank Transfer', 'Cheque', 'Card'].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>

              {/* Bank / Branch (shown for Bank Transfer & Cheque) */}
              {(paymentMode === 'Bank Transfer' || paymentMode === 'Cheque') && (
                <>
                  <div>
                    <label className={label}>Bank Name</label>
                    <input className={input} placeholder="e.g. Commercial Bank" value={bankName}
                      onChange={e => setBankName(e.target.value)} />
                  </div>
                  <div>
                    <label className={label}>Branch Name</label>
                    <input className={input} placeholder="e.g. Colombo 03" value={branchName}
                      onChange={e => setBranchName(e.target.value)} />
                  </div>
                  <div>
                    <label className={label}>Account No</label>
                    <input className={input} placeholder="Account number" value={accountNo}
                      onChange={e => setAccountNo(e.target.value)} />
                  </div>
                </>
              )}

              {paymentMode === 'Cheque' && (
                <div>
                  <label className={label}>Cheque No</label>
                  <input className={input} placeholder="Cheque number" value={chequeNo}
                    onChange={e => setChequeNo(e.target.value)} />
                </div>
              )}

              {/* Notes */}
              <div className="sm:col-span-2">
                <label className={label}>Notes</label>
                <input className={input} placeholder="Optional notes" value={notes}
                  onChange={e => setNotes(e.target.value)} />
              </div>
            </div>
          </div>

          {/* Invoice Allocation Table */}
          <div className={card}>
            <h2 className="font-bold text-lg mb-2 flex items-center gap-2">
              <FiFileText className="text-indigo-500" /> Invoice Allocation
            </h2>
            <p className={`text-xs mb-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
              Enter the amount you wish to pay against each invoice. Leave blank to skip an invoice.
            </p>

            {!formCustomer && (
              <div className={`text-center py-10 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                <FiUsers size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Select a customer above to see their outstanding invoices</p>
              </div>
            )}

            {formCustomer && invoiceOptions.length === 0 && (
              <div className={`text-center py-10 ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                <FiCheckCircle size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm font-semibold">No outstanding invoices</p>
                <p className="text-xs">This customer has no pending invoices</p>
              </div>
            )}

            {invoiceOptions.length > 0 && (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                        {['Invoice No', 'Invoice Date', 'Invoice Amount', 'Already Paid', 'Outstanding', 'Pay Now'].map(h => (
                          <th key={h} className={`text-left py-3 px-3 text-xs font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {invoiceOptions.map(inv => {
                        const line = lines.find(l => l.invoiceId === inv.id);
                        return (
                          <tr key={inv.id} className={`border-b ${isDark ? 'border-gray-700/50' : 'border-gray-100'}`}>
                            <td className="py-3 px-3 font-mono font-semibold text-blue-500">{inv.invoice_number}</td>
                            <td className="py-3 px-3">{fmtDate(inv.invoice_date)}</td>
                            <td className="py-3 px-3">{fmt(inv.invoice_amount)}</td>
                            <td className="py-3 px-3 text-green-500">{fmt(inv.paid_amount)}</td>
                            <td className="py-3 px-3 font-bold text-red-500">{fmt(inv.outstanding)}</td>
                            <td className="py-3 px-3">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                max={inv.outstanding}
                                placeholder="0.00"
                                className={`${input} w-36`}
                                value={line?.allocatedAmount || ''}
                                onChange={e => updateLine(inv.id, e.target.value)}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Total */}
                <div className={`mt-5 flex justify-end`}>
                  <div className={`rounded-xl px-6 py-4 text-right ${isDark ? 'bg-gray-700' : 'bg-blue-50'}`}>
                    <p className={`text-xs font-semibold mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Total Paying Now</p>
                    <p className="text-2xl font-bold text-blue-600">{fmt(totalAllocating)}</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setTab('outstanding')}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold border transition
                ${isDark ? 'border-gray-600 text-gray-300 hover:bg-gray-700' : 'border-gray-300 text-gray-600 hover:bg-gray-100'}`}>
              Cancel
            </button>
            <button type="submit" disabled={submitting}
              className={`${btn('bg-blue-600')} px-6 py-2.5 disabled:opacity-50`}>
              {submitting ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving…</>
              ) : (
                <><FiCheckCircle size={15} /> Record Payment</>
              )}
            </button>
          </div>
        </form>
      )}

      {loadingDetail && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className={`p-8 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto" />
            <p className="mt-3 text-sm font-semibold">Loading…</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerPayments;

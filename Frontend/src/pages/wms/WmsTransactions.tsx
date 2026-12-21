import React, { useState, useEffect, useCallback } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSearch, FiFilter, FiHome, FiRefreshCw } from 'react-icons/fi';
import { Link } from 'react-router-dom';

const TXN_TYPES = ['', 'GRN', 'ISSUE', 'ADJUSTMENT', 'TRANSFER', 'RETURN', 'LOAN_RECEIVE', 'LOAN_ISSUE', 'DISPOSAL'];

const TYPE_BADGES: Record<string, string> = {
  GRN: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  ISSUE: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  ADJUSTMENT: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  TRANSFER: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  RETURN: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  LOAN_RECEIVE: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300',
  LOAN_ISSUE: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  DISPOSAL: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
};

interface Transaction {
  id: number;
  txn_type: string;
  stock_number: string;
  item_name: string;
  unit: string;
  quantity: number;
  from_location_code: string;
  from_location_name: string;
  to_location_code: string;
  to_location_name: string;
  from_warehouse_name: string;
  to_warehouse_name: string;
  lot_number: string;
  serial_number: string;
  reference_doc_type: string;
  reference_doc_id: number;
  txn_date: string;
}

const formatReference = (txn: Transaction) => {
  if (!txn.reference_doc_type) return '—';
  return `${txn.reference_doc_type}${txn.reference_doc_id ? ` #${txn.reference_doc_id}` : ''}`;
};

const WmsTransactions: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    stock_number: '', txn_type: '',
    start_date: new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
  });
  const [localSearch, setLocalSearch] = useState('');

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.stock_number) params.append('stock_number', filters.stock_number);
      if (filters.txn_type) params.append('txn_type', filters.txn_type);
      if (filters.start_date) params.append('start_date', filters.start_date);
      if (filters.end_date) params.append('end_date', filters.end_date);
      const res = await authenticatedFetch(`/api/wms/transactions?${params.toString()}`);
      const data = await res.json();
      setTransactions(data.data || []);
    } catch { toast.error('Failed to load transactions'); }
    finally { setLoading(false); }
  }, [filters.stock_number, filters.txn_type, filters.start_date, filters.end_date]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const displayed = transactions.filter(t =>
    !localSearch ||
    t.stock_number?.toLowerCase().includes(localSearch.toLowerCase()) ||
    t.item_name?.toLowerCase().includes(localSearch.toLowerCase()) ||
    t.from_location_code?.toLowerCase().includes(localSearch.toLowerCase()) ||
    t.to_location_code?.toLowerCase().includes(localSearch.toLowerCase()) ||
    t.from_warehouse_name?.toLowerCase().includes(localSearch.toLowerCase()) ||
    t.to_warehouse_name?.toLowerCase().includes(localSearch.toLowerCase()) ||
    t.reference_doc_type?.toLowerCase().includes(localSearch.toLowerCase()) ||
    String(t.reference_doc_id || '').includes(localSearch)
  );

  const cardClass = `rounded-2xl ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100 shadow-lg'}`;
  const fieldClass = `px-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500
    ${isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-800'}`;

  return (
    <div className={`min-h-screen p-6 space-y-6 ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-sky-500 to-blue-600 bg-clip-text text-transparent">
            WMS Transaction Log
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            View all warehouse movement records filtered by stock, type, and date
          </p>
        </div>
        <Link to="/dashboard" className={`p-2 rounded-xl ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      {/* Filters */}
      <div className={`${cardClass} p-5`}>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-500"><FiFilter /> Filters</div>
          <div>
            <p className={`text-xs mb-1 font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Stock Number</p>
            <input id="txn-filter-stock" className={fieldClass} placeholder="e.g. STK-001" value={filters.stock_number}
              onChange={e => setFilters(f => ({ ...f, stock_number: e.target.value }))} />
          </div>
          <div>
            <p className={`text-xs mb-1 font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Doc Type</p>
            <select id="txn-filter-type" className={fieldClass} value={filters.txn_type}
              onChange={e => setFilters(f => ({ ...f, txn_type: e.target.value }))}>
              {TXN_TYPES.map(t => <option key={t} value={t}>{t || 'All Types'}</option>)}
            </select>
          </div>
          <div>
            <p className={`text-xs mb-1 font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>From Date</p>
            <input id="txn-filter-start" type="date" className={fieldClass} value={filters.start_date}
              onChange={e => setFilters(f => ({ ...f, start_date: e.target.value }))} />
          </div>
          <div>
            <p className={`text-xs mb-1 font-semibold ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>To Date</p>
            <input id="txn-filter-end" type="date" className={fieldClass} value={filters.end_date}
              onChange={e => setFilters(f => ({ ...f, end_date: e.target.value }))} />
          </div>
          <button id="btn-txn-search" onClick={fetchTransactions}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 text-white text-sm font-semibold hover:bg-sky-600 transition-colors">
            <FiSearch /> Search
          </button>
          <button id="btn-txn-refresh" onClick={fetchTransactions}
            className={`p-2 rounded-xl border transition-colors ${isDark ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-100'}`}>
            <FiRefreshCw className={loading ? 'animate-spin text-sky-500' : 'text-gray-400'} />
          </button>
        </div>

        {/* Local search */}
        <div className={`flex items-center gap-2 mt-3 px-3 py-2 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
          <FiSearch className="text-gray-400 shrink-0" />
          <input id="txn-local-search" className="flex-1 bg-transparent text-sm focus:outline-none" placeholder="Quick search within results…"
            value={localSearch} onChange={e => setLocalSearch(e.target.value)} />
          <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{displayed.length} records</span>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {TXN_TYPES.slice(1, 5).map(type => {
          const count = transactions.filter(t => t.txn_type === type).length;
          return (
            <div key={type} className={`rounded-2xl p-4 ${cardClass}`}>
              <div className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold mb-2 ${TYPE_BADGES[type] || ''}`}>{type}</div>
              <p className="text-2xl font-black">{count}</p>
              <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>transactions</p>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className={`${cardClass} overflow-hidden`}>
        <div className={`px-6 py-4 border-b flex items-center justify-between ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-500">Transaction Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={`${isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-50 text-gray-500'} text-xs uppercase tracking-wider`}>
                {['Doc Type', 'Reference', 'Stock No.', 'Description', 'UOM', 'Qty', 'From Location', 'To Location', 'Date'].map(h => (
                  <th key={h} className="text-left px-4 py-3 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-gray-100'}`}>
              {loading && (
                <tr><td colSpan={9} className="text-center py-12">
                  <div className="flex justify-center"><div className="w-6 h-6 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" /></div>
                </td></tr>
              )}
              {!loading && displayed.length === 0 && (
                <tr><td colSpan={9} className={`text-center py-12 text-sm ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>No transactions found for selected filters.</td></tr>
              )}
              {!loading && displayed.map(txn => (
                <tr key={txn.id} className={`transition-colors ${isDark ? 'hover:bg-gray-800/50' : 'hover:bg-sky-50/50'}`}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${TYPE_BADGES[txn.txn_type] || 'bg-gray-100 text-gray-600'}`}>{txn.txn_type}</span>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-sky-500" title={formatReference(txn)}>{formatReference(txn)}</td>
                  <td className="px-4 py-3 font-mono text-xs font-bold">{txn.stock_number}</td>
                  <td className="px-4 py-3 max-w-[200px] truncate" title={txn.item_name}>{txn.item_name}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">{txn.unit}</td>
                  <td className="px-4 py-3 font-bold">{Number(txn.quantity).toFixed(2)}</td>
                  <td className="px-4 py-3">
                    {txn.from_location_code ? (
                      <span className="font-mono text-xs text-orange-500">{txn.from_location_code}</span>
                    ) : (
                      <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-300'}`}>—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {txn.to_location_code ? (
                      <span className="font-mono text-xs text-emerald-500">{txn.to_location_code}</span>
                    ) : (
                      <span className={`text-xs ${isDark ? 'text-gray-600' : 'text-gray-300'}`}>—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {txn.txn_date ? new Date(txn.txn_date).toLocaleString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default WmsTransactions;

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import ThemeToggle from '../../components/layout/ThemeToggle';
import CurrencyDevSwitcher from '../../components/layout/CurrencyDevSwitcher';
import { useNavigate, Link } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import {
  FiFileText,
  FiTruck,
  FiBox,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiPlusCircle,
  FiTrendingUp,
  FiMapPin,
  FiArrowRight,
  FiLayers,
  FiRefreshCw,
  FiActivity,
  FiEye,
  FiShoppingBag,
  FiSearch,
  FiFilter,
  FiCreditCard
} from 'react-icons/fi';

interface WarehouseInfo {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
  is_primary?: boolean;
}

export interface StockBalanceItem {
  id: number;
  item_id: number;
  warehouse_id: number;
  qty_on_hand: number;
  qty_reserved: number;
  qty_available: number;
  warehouse_name: string;
  warehouse_code: string;
  stock_number: string;
  item_name: string;
  uom?: string;
  updated_at?: string;
}

interface DashboardData {
  agent: any;
  assigned_warehouses: WarehouseInfo[];
  sales: {
    total_invoices?: number;
    total_sales?: number;
    month_sales?: number;
    month_invoices?: number;
  };
  delivery_orders: {
    total_dos?: number;
    delivered_dos?: number;
    pending_dos?: number;
  };
  balance_orders: {
    total_bos?: number;
    pending_bos?: number;
  };
  stock: {
    total_stock_items?: number;
    total_qty_on_hand?: number;
    low_stock_count?: number;
  };
  stock_balances?: StockBalanceItem[];
  recent_invoices: any[];
  recent_dos: any[];
  recent_bos: any[];
}

export const AgentDashboard: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const { user } = useAuth();
  const { formatCurrency } = useCurrency();
  const navigate = useNavigate();
  const isDark = currentTheme === 'theme_dark_pro';

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedWarehouseFilter, setSelectedWarehouseFilter] = useState<string>('all');
  const [stockSearchQuery, setStockSearchQuery] = useState<string>('');
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');

  const fetchAgentsList = async () => {
    if (user?.role === 'admin' || user?.role === 'manager') {
      try {
        const res = await authenticatedFetch('/api/agents');
        const json = await res.json();
        if (json.ok && Array.isArray(json.data)) {
          setAgents(json.data);
        }
      } catch (e) {
        console.error('Failed to load agent list for switcher:', e);
      }
    }
  };

  const fetchDashboardData = async (agentId?: string) => {
    setLoading(true);
    try {
      const activeId = agentId !== undefined ? agentId : selectedAgentId;
      const url = activeId ? `/api/agents/me/dashboard?agent_id=${activeId}` : '/api/agents/me/dashboard';
      const res = await authenticatedFetch(url);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();
      if (json.ok && json.data) {
        setData(json.data);
        if (json.data.agent?.id && !selectedAgentId) {
          setSelectedAgentId(String(json.data.agent.id));
        }
      } else {
        throw new Error(json.message || 'Failed to load dashboard data');
      }
    } catch (err: any) {
      console.error('Agent dashboard fetch error:', err);
      toast.error(err.message || 'Failed to load agent dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedAgentId('');
    fetchDashboardData();
    fetchAgentsList();
  }, [user?.id, user?.email]);

  const warehouses = (data?.assigned_warehouses || user?.assigned_warehouses || []).filter(
    (w) => w.warehouse_code?.toLowerCase() !== 'rtwh' && !w.warehouse_name?.toLowerCase().includes('retail warehouse')
  );

  const filteredStockBalances = (data?.stock_balances || []).filter((item) => {
    const matchesWarehouse =
      selectedWarehouseFilter === 'all' || String(item.warehouse_id) === String(selectedWarehouseFilter);
    const matchesSearch =
      !stockSearchQuery.trim() ||
      item.item_name?.toLowerCase().includes(stockSearchQuery.toLowerCase()) ||
      item.stock_number?.toLowerCase().includes(stockSearchQuery.toLowerCase()) ||
      item.warehouse_name?.toLowerCase().includes(stockSearchQuery.toLowerCase());
    return matchesWarehouse && matchesSearch;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6 max-w-7xl mx-auto"
    >
      {/* ── Top Bar / Header ── */}
      <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor} flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4`}>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className={`text-2xl lg:text-3xl font-black tracking-tight ${theme.headingText}`}>
              Agent Portal: <span className="text-blue-600 dark:text-blue-400">{data?.agent?.agent_name || user?.name}</span>
            </h1>
            <span className="px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
              {data?.agent?.agent_code || user?.agent_code || 'AGT-PORTAL'}
            </span>
            {(user?.role === 'admin' || user?.role === 'manager') && (
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                Admin Preview Mode
              </span>
            )}
          </div>
          <p className={`text-sm ${theme.textSecondary}`}>
            Centralized workspace for sales order processing, delivery order fulfillment, and assigned warehouse inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          {(user?.role === 'admin' || user?.role === 'manager') && agents.length > 0 && (
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>Agent:</span>
              <select
                value={selectedAgentId}
                onChange={(e) => {
                  setSelectedAgentId(e.target.value);
                  fetchDashboardData(e.target.value);
                }}
                className={`text-xs font-semibold py-2 px-3 rounded-xl border transition-all ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-800'
                }`}
              >
                {agents.map((agt) => (
                  <option key={agt.id} value={agt.id}>
                    {agt.agent_code} - {agt.agent_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={() => fetchDashboardData(selectedAgentId)}
            title="Refresh statistics"
            className={`p-2.5 rounded-xl border transition-all ${isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300' : 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-700'}`}
          >
            <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <CurrencyDevSwitcher />
          <ThemeToggle />
        </div>
      </div>

      {/* ── Assigned Warehouses Context Banner ── */}
      <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-blue-950/20 border-blue-900/30' : 'bg-blue-50/70 border-blue-100'} flex flex-col md:flex-row md:items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
            <FiMapPin className="w-5 h-5" />
          </div>
          <div>
            <h4 className={`text-sm font-bold ${theme.headingText}`}>
              Assigned Warehouses ({warehouses.length})
            </h4>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              {warehouses.length === 0 ? (
                <span className="text-xs text-amber-500 font-medium">No warehouses assigned yet. Contact administrator.</span>
              ) : (
                warehouses.map((wh) => (
                  <span
                    key={wh.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                      wh.is_primary
                        ? 'bg-blue-600 text-white shadow-sm'
                        : isDark
                        ? 'bg-slate-800 text-slate-300 border border-slate-700'
                        : 'bg-white text-gray-700 border border-gray-200'
                    }`}
                  >
                    <span>{wh.warehouse_name}</span>
                    <span className="text-[10px] opacity-75">({wh.warehouse_code})</span>
                    {wh.is_primary && (
                      <span className="ml-1 text-[9px] uppercase bg-white/20 px-1 py-0.2 rounded font-bold">
                        Primary
                      </span>
                    )}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/inventory/balances')}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
          >
            <FiBox className="w-3.5 h-3.5" />
            <span>Check Stock</span>
          </button>
          <button
            onClick={() => navigate('/inventory/transfers')}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors flex items-center gap-1.5 ${
              isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-200' : 'border-gray-200 hover:bg-gray-100 text-gray-700'
            }`}
          >
            <FiRefreshCw className="w-3.5 h-3.5" />
            <span>Stock Transfers</span>
          </button>
        </div>
      </div>

      {/* ── Quick Action Command Bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <button
          onClick={() => navigate('/sales/invoices/create')}
          className="p-4 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-300 flex items-center justify-between group active:scale-[0.98]"
        >
          <div className="text-left">
            <p className="text-xs font-medium text-blue-100">Sales</p>
            <p className="text-base font-bold">New Invoice</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FiFileText className="w-5 h-5" />
          </div>
        </button>

        <button
          onClick={() => navigate('/sales/delivery-orders/create')}
          className="p-4 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white hover:shadow-lg hover:shadow-emerald-500/25 transition-all duration-300 flex items-center justify-between group active:scale-[0.98]"
        >
          <div className="text-left">
            <p className="text-xs font-medium text-emerald-100">Logistics</p>
            <p className="text-base font-bold">Create DO</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FiTruck className="w-5 h-5" />
          </div>
        </button>

        <button
          onClick={() => navigate('/sales/balance-orders')}
          className="p-4 rounded-2xl bg-gradient-to-br from-amber-600 to-orange-600 text-white hover:shadow-lg hover:shadow-amber-500/25 transition-all duration-300 flex items-center justify-between group active:scale-[0.98]"
        >
          <div className="text-left">
            <p className="text-xs font-medium text-amber-100">Orders</p>
            <p className="text-base font-bold">Balance Orders</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FiLayers className="w-5 h-5" />
          </div>
        </button>

        <button
          onClick={() => navigate('/sales/credit-notes')}
          className="p-4 rounded-2xl bg-gradient-to-br from-rose-600 to-pink-600 text-white hover:shadow-lg hover:shadow-rose-500/25 transition-all duration-300 flex items-center justify-between group active:scale-[0.98]"
        >
          <div className="text-left">
            <p className="text-xs font-medium text-rose-100">Credits</p>
            <p className="text-base font-bold">Credit Notes</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FiCreditCard className="w-5 h-5" />
          </div>
        </button>

        <button
          onClick={() => navigate('/inventory/transfers')}
          className="p-4 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 text-white hover:shadow-lg hover:shadow-purple-500/25 transition-all duration-300 flex items-center justify-between group active:scale-[0.98] col-span-2 sm:col-span-1"
        >
          <div className="text-left">
            <p className="text-xs font-medium text-purple-100">Inventory</p>
            <p className="text-base font-bold">Stock Transfer</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FiBox className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* ── KPI Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Invoiced Sales */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              This Month's Sales
            </span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <FiTrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {formatCurrency(Number(data?.sales?.month_sales || 0))}
            </h3>
            <p className={`text-xs mt-1 ${theme.textSecondary}`}>
              <span className="font-bold text-emerald-500">{data?.sales?.month_invoices || 0}</span> invoices created this month
            </p>
          </div>
        </div>

        {/* Metric 2: Delivery Orders */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Delivery Orders (DO)
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FiTruck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {data?.delivery_orders?.total_dos || 0}
            </h3>
            <div className="flex items-center gap-3 text-xs mt-1">
              <span className="text-emerald-500 font-semibold flex items-center gap-1">
                <FiCheckCircle className="w-3 h-3" /> {data?.delivery_orders?.delivered_dos || 0} Delivered
              </span>
              <span className="text-amber-500 font-semibold flex items-center gap-1">
                <FiClock className="w-3 h-3" /> {data?.delivery_orders?.pending_dos || 0} Open
              </span>
            </div>
          </div>
        </div>

        {/* Metric 3: Balance Orders */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Balance Orders
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <FiLayers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {data?.balance_orders?.pending_bos || 0}
            </h3>
            <p className={`text-xs mt-1 ${theme.textSecondary}`}>
              Pending fulfillment balance orders
            </p>
          </div>
        </div>

        {/* Metric 4: Assigned Warehouse Stock */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Warehouse Stock
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <FiBox className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {Number(data?.stock?.total_qty_on_hand || 0).toLocaleString()} <span className="text-xs font-normal opacity-70">units</span>
            </h3>
            <div className="flex items-center justify-between text-xs mt-1">
              <span className={theme.textSecondary}>{data?.stock?.total_stock_items || 0} SKU varieties</span>
              {(data?.stock?.low_stock_count || 0) > 0 && (
                <span className="text-rose-500 font-bold flex items-center gap-1">
                  <FiAlertCircle className="w-3 h-3" /> {data?.stock?.low_stock_count} Low Stock
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── My Warehouse Stock Balances ── */}
      <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-sm">
              <FiBox className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`text-base lg:text-lg font-black tracking-tight ${theme.headingText}`}>
                  My Warehouse Stock Balances
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                  {filteredStockBalances.length} Items
                </span>
              </div>
              <p className={`text-xs ${theme.textSecondary} mt-0.5`}>
                Dedicated warehouse stocks exclusively assigned to {data?.agent?.agent_name || user?.name || "Agent Victor"}.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Warehouse Filter */}
            {warehouses.length > 1 && (
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-slate-800/80 p-1 rounded-xl border border-gray-200 dark:border-slate-700">
                <button
                  onClick={() => setSelectedWarehouseFilter('all')}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                    selectedWarehouseFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : isDark ? 'text-slate-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  All Warehouses
                </button>
                {warehouses.map((wh) => (
                  <button
                    key={wh.id}
                    onClick={() => setSelectedWarehouseFilter(String(wh.id))}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                      selectedWarehouseFilter === String(wh.id)
                        ? 'bg-blue-600 text-white shadow-sm'
                        : isDark ? 'text-slate-400 hover:text-white' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {wh.warehouse_code}
                  </button>
                ))}
              </div>
            )}

            {/* Search Input */}
            <div className="relative">
              <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${theme.textSecondary}`} />
              <input
                type="text"
                placeholder="Search stock..."
                value={stockSearchQuery}
                onChange={(e) => setStockSearchQuery(e.target.value)}
                className={`pl-8 pr-3 py-1.5 text-xs rounded-xl border transition-all ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500 focus:border-blue-500'
                    : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400 focus:border-blue-500'
                } focus:outline-none focus:ring-1 focus:ring-blue-500`}
              />
            </div>

            <Link
              to="/inventory/balances"
              className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-all shadow-sm shadow-purple-500/20 flex items-center gap-1.5"
            >
              <span>Manage Stock</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Stock Balances Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${theme.borderColor} ${theme.textSecondary} uppercase tracking-wider`}>
                <th className="pb-3 font-semibold">Item & Stock #</th>
                <th className="pb-3 font-semibold">Warehouse Location</th>
                <th className="pb-3 font-semibold text-right">Qty On Hand</th>
                <th className="pb-3 font-semibold text-right">Reserved</th>
                <th className="pb-3 font-semibold text-right">Available</th>
                <th className="pb-3 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {filteredStockBalances.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center">
                    <div className="flex flex-col items-center justify-center gap-2 text-gray-400">
                      <FiBox className="w-8 h-8 opacity-40" />
                      <p className="font-semibold text-sm">No stock balances in assigned warehouses</p>
                      <p className="text-xs max-w-md text-gray-500">
                        {stockSearchQuery || selectedWarehouseFilter !== 'all'
                          ? 'No items match your search or warehouse filter.'
                          : 'Stocks assigned strictly to your warehouse will appear here once transferred or checked in.'}
                      </p>
                      <button
                        onClick={() => navigate('/inventory/transfers')}
                        className="mt-2 text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center gap-1.5"
                      >
                        <FiRefreshCw className="w-3.5 h-3.5" />
                        <span>Request Stock Transfer</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStockBalances.map((item) => {
                  const onHand = Number(item.qty_on_hand || 0);
                  const reserved = Number(item.qty_reserved || 0);
                  const available = Number(item.qty_available !== undefined ? item.qty_available : onHand - reserved);
                  const isLow = available > 0 && available <= 10;
                  const isOutOfStock = available <= 0;

                  return (
                    <tr key={item.id} className="hover:bg-purple-50/20 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3">
                        <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                          <FiBox className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                          <span>{item.item_name || 'Stock Item'}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400 font-mono mt-0.5">
                          {item.stock_number || `SKU-${item.item_id}`} {item.uom ? `(${item.uom})` : ''}
                        </div>
                      </td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 border border-gray-200 dark:border-slate-700">
                          <FiMapPin className="w-3 h-3 text-blue-500" />
                          <span>{item.warehouse_name}</span>
                          <span className="text-[10px] text-gray-400">({item.warehouse_code})</span>
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold text-gray-900 dark:text-slate-200">
                        {onHand.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right text-gray-500 dark:text-slate-400">
                        {reserved.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-right font-black text-gray-900 dark:text-white">
                        {available.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isOutOfStock
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                              : isLow
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          }`}
                        >
                          {isOutOfStock ? (
                            <>
                              <FiAlertCircle className="w-3 h-3" /> Out of Stock
                            </>
                          ) : isLow ? (
                            <>
                              <FiAlertCircle className="w-3 h-3" /> Low Stock
                            </>
                          ) : (
                            <>
                              <FiCheckCircle className="w-3 h-3" /> In Stock
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Main Operational Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices Table */}
        <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <FiFileText className="w-4 h-4" />
              </div>
              <h3 className={`text-base font-bold ${theme.headingText}`}>My Recent Invoices</h3>
            </div>
            <Link
              to="/sales/invoices"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
            >
              View All <FiArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${theme.borderColor} ${theme.textSecondary} uppercase tracking-wider`}>
                  <th className="pb-3 font-semibold">Invoice #</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {(!data?.recent_invoices || data.recent_invoices.length === 0) ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      No invoices created yet.
                    </td>
                  </tr>
                ) : (
                  data.recent_invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-bold text-blue-600 dark:text-blue-400">
                        {inv.invoice_number}
                      </td>
                      <td className={`py-3 font-medium ${theme.textPrimary}`}>
                        {inv.customer_name || 'Walk-in Customer'}
                      </td>
                      <td className={`py-3 ${theme.textSecondary}`}>
                        {inv.invoice_date ? new Date(inv.invoice_date).toLocaleDateString() : '-'}
                      </td>
                      <td className={`py-3 text-right font-bold ${theme.headingText}`}>
                        {formatCurrency(Number(inv.grand_total || 0))}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Delivery Orders (DO) */}
        <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <FiTruck className="w-4 h-4" />
              </div>
              <h3 className={`text-base font-bold ${theme.headingText}`}>My Delivery Orders</h3>
            </div>
            <Link
              to="/sales/delivery-orders/list"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors"
            >
              View All <FiArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${theme.borderColor} ${theme.textSecondary} uppercase tracking-wider`}>
                  <th className="pb-3 font-semibold">DO #</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Warehouse</th>
                  <th className="pb-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {(!data?.recent_dos || data.recent_dos.length === 0) ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      No delivery orders created yet.
                    </td>
                  </tr>
                ) : (
                  data.recent_dos.map((doItem) => {
                    const isDelivered = doItem.status === 'Delivered' || doItem.status === 'Completed';
                    return (
                      <tr key={doItem.id} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 font-bold text-emerald-600 dark:text-emerald-400">
                          {doItem.do_number}
                        </td>
                        <td className={`py-3 font-medium ${theme.textPrimary}`}>
                          {doItem.customer_name || 'Direct Customer'}
                        </td>
                        <td className={`py-3 ${theme.textSecondary}`}>
                          {doItem.warehouse_name || '-'}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                              isDelivered
                                ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                            }`}
                          >
                            {doItem.status || 'Pending'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Balance Orders & Assigned Warehouses Footer Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Balance Orders Overview (2 columns on lg) */}
        <div className={`lg:col-span-2 p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <FiLayers className="w-4 h-4" />
              </div>
              <h3 className={`text-base font-bold ${theme.headingText}`}>Active Balance Orders</h3>
            </div>
            <Link
              to="/sales/balance-orders"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1 transition-colors"
            >
              Manage Orders <FiArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${theme.borderColor} ${theme.textSecondary} uppercase tracking-wider`}>
                  <th className="pb-3 font-semibold">BO #</th>
                  <th className="pb-3 font-semibold">Ref Invoice</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {(!data?.recent_bos || data.recent_bos.length === 0) ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-gray-400">
                      No pending balance orders.
                    </td>
                  </tr>
                ) : (
                  data.recent_bos.map((bo) => (
                    <tr key={bo.id} className="hover:bg-amber-50/30 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-bold text-amber-600 dark:text-amber-400">
                        {bo.bo_number}
                      </td>
                      <td className={`py-3 ${theme.textSecondary}`}>
                        {bo.invoice_number || '-'}
                      </td>
                      <td className={`py-3 font-medium ${theme.textPrimary}`}>
                        {bo.customer_name || '-'}
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                          {bo.status || 'Open'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Assigned Warehouses Card */}
        <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor} flex flex-col justify-between`}>
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <FiMapPin className="w-4 h-4" />
              </div>
              <h3 className={`text-base font-bold ${theme.headingText}`}>My Warehouses</h3>
            </div>

            <div className="space-y-3">
              {warehouses.map((wh) => (
                <div
                  key={wh.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isDark ? 'bg-slate-800/40 border-slate-700/60' : 'bg-gray-50/80 border-gray-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-sm font-bold ${theme.textPrimary}`}>{wh.warehouse_name}</p>
                      <p className={`text-xs ${theme.textSecondary}`}>Code: {wh.warehouse_code}</p>
                    </div>
                    {wh.is_primary && (
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-blue-600 text-white">
                        Primary
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-slate-800">
            <button
              onClick={() => navigate('/inventory/balances')}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
            >
              <span>View Inventory Across My Warehouses</span>
              <FiArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AgentDashboard;

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import {
  FiActivity,
  FiTrendingUp,
  FiTruck,
  FiLayers,
  FiUsers,
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiFileText,
  FiAward,
  FiCheckCircle,
  FiClock,
  FiX,
  FiMapPin,
  FiPhone,
  FiMail,
  FiArrowRight,
  FiCreditCard
} from 'react-icons/fi';
import { Link } from 'react-router-dom';

interface MonitoringStats {
  agents: {
    total_agents?: number;
    active_agents?: number;
  };
  sales: {
    total_agent_invoices?: number;
    total_agent_revenue?: number;
    month_agent_revenue?: number;
  };
  delivery_orders: {
    total_agent_dos?: number;
    completed_dos?: number;
    open_dos?: number;
  };
  balance_orders: {
    total_agent_bos?: number;
    pending_bos?: number;
  };
  top_agent?: {
    id: number;
    agent_code: string;
    agent_name: string;
    total_sales: number;
    invoice_count: number;
  };
}

interface ActivityItem {
  activity_type: 'invoice' | 'delivery_order' | 'balance_order' | 'credit_note';
  record_id: number;
  reference_number: string;
  activity_date: string;
  amount: number;
  created_at: string;
  party_name?: string;
  agent_id: number;
  agent_code: string;
  agent_name: string;
  title: string;
  description: string;
}

export const AgentMonitoring: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const { formatCurrency } = useCurrency();
  const isDark = currentTheme === 'theme_dark_pro';

  const [stats, setStats] = useState<MonitoringStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [agentsList, setAgentsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Agent Drill-down State
  const [selectedAgentDetail, setSelectedAgentDetail] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchOverviewData = async () => {
    setLoading(true);
    try {
      const [statsRes, agentsRes] = await Promise.all([
        authenticatedFetch('/api/agents/monitoring/stats'),
        authenticatedFetch('/api/agents')
      ]);

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data.data || null);
      }
      if (agentsRes.ok) {
        const agts = await agentsRes.json();
        setAgentsList(agts.data || []);
      }
    } catch (err) {
      console.error('Failed to load monitoring stats:', err);
      toast.error('Failed to load agent overview stats');
    } finally {
      setLoading(false);
    }
  };

  const fetchActivities = async () => {
    try {
      let url = `/api/agents/monitoring/activities?type=${selectedType}`;
      if (selectedAgent) url += `&agent_id=${selectedAgent}`;

      const res = await authenticatedFetch(url);
      if (res.ok) {
        const json = await res.json();
        setActivities(json.data || []);
      }
    } catch (err) {
      console.error('Failed to load activities:', err);
    }
  };

  useEffect(() => {
    fetchOverviewData();
  }, []);

  useEffect(() => {
    fetchActivities();
  }, [selectedAgent, selectedType]);

  const handleOpenAgentDetail = async (agentId: number) => {
    setDetailLoading(true);
    try {
      const res = await authenticatedFetch(`/api/agents/${agentId}`);
      if (res.ok) {
        const json = await res.json();
        setSelectedAgentDetail(json.data);
      }
    } catch (err) {
      toast.error('Failed to load agent details');
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredActivities = activities.filter((act) => {
    const q = searchQuery.toLowerCase();
    return (
      act.reference_number.toLowerCase().includes(q) ||
      act.agent_name.toLowerCase().includes(q) ||
      act.agent_code.toLowerCase().includes(q) ||
      (act.party_name && act.party_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Top Header ── */}
      <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor} flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}>
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <FiActivity className="w-5 h-5" />
            </div>
            <h1 className={`text-2xl font-black tracking-tight ${theme.headingText}`}>
              Agent Activities & Monitoring Hub
            </h1>
          </div>
          <p className={`text-xs mt-1 ${theme.textSecondary}`}>
            Real-time tracking of agent operations, sales performance, fulfillment rates, and audit logs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/agents"
            className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-bold transition-all flex items-center gap-2"
          >
            <FiUsers className="w-4 h-4" />
            <span>Manage Agents Directory</span>
          </Link>
          <button
            onClick={() => {
              fetchOverviewData();
              fetchActivities();
            }}
            className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 active:scale-95"
            title="Refresh statistics and activities"
          >
            <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── KPI Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Agent Revenue */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Total Agent Revenue
            </span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <FiTrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {formatCurrency(Number(stats?.sales?.total_agent_revenue || 0))}
            </h3>
            <p className={`text-xs mt-1 ${theme.textSecondary}`}>
              This month: <span className="font-bold text-blue-600 dark:text-blue-400">{formatCurrency(Number(stats?.sales?.month_agent_revenue || 0))}</span>
            </p>
          </div>
        </div>

        {/* Metric 2: Active Agents */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Registered Agents
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <FiUsers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {stats?.agents?.active_agents || 0} <span className="text-sm font-semibold opacity-70">/ {stats?.agents?.total_agents || 0}</span>
            </h3>
            <p className={`text-xs mt-1 text-emerald-500 font-semibold flex items-center gap-1`}>
              <FiCheckCircle className="w-3.5 h-3.5" /> All active accounts enabled
            </p>
          </div>
        </div>

        {/* Metric 3: Delivery Orders */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Delivery Orders Fulfilled
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <FiTruck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-2xl font-black ${theme.headingText}`}>
              {stats?.delivery_orders?.total_agent_dos || 0}
            </h3>
            <div className="flex items-center gap-3 text-xs mt-1">
              <span className="text-emerald-500 font-bold">
                {stats?.delivery_orders?.completed_dos || 0} Delivered
              </span>
              <span className="text-amber-500 font-bold">
                {stats?.delivery_orders?.open_dos || 0} Pending
              </span>
            </div>
          </div>
        </div>

        {/* Metric 4: Top Agent Spotlight */}
        <div className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.borderColor} shadow-sm relative overflow-hidden`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
              Top Performing Agent
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <FiAward className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className={`text-lg font-black truncate ${theme.headingText}`}>
              {stats?.top_agent?.agent_name || 'No Sales Yet'}
            </h3>
            <p className={`text-xs mt-1 text-amber-600 dark:text-amber-400 font-bold`}>
              {stats?.top_agent ? formatCurrency(Number(stats.top_agent.total_sales || 0)) : '-'}
            </p>
          </div>
        </div>
      </div>

      {/* ── Real-Time Activity Monitoring Feed ── */}
      <div className={`rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor} overflow-hidden`}>
        {/* Filter Controls Bar */}
        <div className={`p-5 border-b ${theme.borderColor} flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-50/50 dark:bg-slate-800/40`}>
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <FiSearch className="absolute left-3.5 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search reference # or agent..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'
                }`}
              />
            </div>

            {/* Agent Selector Filter */}
            <div className="flex items-center gap-2">
              <select
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
                className={`px-3 py-1.5 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'
                }`}
              >
                <option value="">All Agents</option>
                {agentsList.map((agt) => (
                  <option key={agt.id} value={agt.id}>
                    {agt.agent_name} ({agt.agent_code})
                  </option>
                ))}
              </select>
            </div>

            {/* Transaction Type Filter */}
            <div className="flex items-center gap-2">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className={`px-3 py-1.5 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'
                }`}
              >
                <option value="all">All Activities</option>
                <option value="invoice">Invoices Only</option>
                <option value="delivery_order">Delivery Orders (DO)</option>
                <option value="balance_order">Balance Orders</option>
                <option value="credit_note">Credit Notes</option>
              </select>
            </div>
          </div>

          <span className={`text-xs ${theme.textSecondary}`}>
            Showing <strong className="text-blue-600 dark:text-blue-400">{filteredActivities.length}</strong> activity events
          </span>
        </div>

        {/* Activity Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${theme.borderColor} ${theme.textSecondary} uppercase tracking-wider bg-gray-50/20 dark:bg-slate-900/30`}>
                <th className="py-3 px-4 font-bold">Activity Type</th>
                <th className="py-3 px-4 font-bold">Reference #</th>
                <th className="py-3 px-4 font-bold">Operating Agent</th>
                <th className="py-3 px-4 font-bold">Customer / Party</th>
                <th className="py-3 px-4 font-bold text-right">Amount</th>
                <th className="py-3 px-4 font-bold text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {filteredActivities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    No activity logs recorded for the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredActivities.map((act, index) => {
                  let badge = {
                    bg: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
                    label: 'Invoice',
                    icon: FiFileText
                  };
                  if (act.activity_type === 'delivery_order') {
                    badge = {
                      bg: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
                      label: 'Delivery Order',
                      icon: FiTruck
                    };
                  } else if (act.activity_type === 'balance_order') {
                    badge = {
                      bg: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
                      label: 'Balance Order',
                      icon: FiLayers
                    };
                  } else if (act.activity_type === 'credit_note') {
                    badge = {
                      bg: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
                      label: 'Credit Note',
                      icon: FiCreditCard
                    };
                  }

                  return (
                    <tr key={`${act.activity_type}-${act.record_id}-${index}`} className="hover:bg-blue-50/20 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${badge.bg}`}>
                          <badge.icon className="w-3 h-3" />
                          <span>{badge.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {act.reference_number}
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleOpenAgentDetail(act.agent_id)}
                          className="text-left group"
                        >
                          <p className={`font-bold hover:text-blue-600 transition-colors ${theme.textPrimary}`}>
                            {act.agent_name}
                          </p>
                          <span className="text-[10px] uppercase font-bold text-gray-400">
                            {act.agent_code}
                          </span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className={`font-medium ${theme.textPrimary}`}>{act.party_name || '-'}</p>
                        <p className={`text-[10px] ${theme.textSecondary}`}>{act.description}</p>
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-gray-900 dark:text-white">
                        {act.amount > 0 ? formatCurrency(Number(act.amount)) : '-'}
                      </td>

                      <td className={`py-3.5 px-4 text-right ${theme.textSecondary} text-[11px]`}>
                        {new Date(act.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Agent Details Drill-down Modal ── */}
      <AnimatePresence>
        {selectedAgentDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden ${theme.cardBg} ${theme.borderColor} max-h-[85vh] flex flex-col`}
            >
              {/* Header */}
              <div className={`p-6 border-b ${theme.borderColor} flex items-center justify-between`}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shadow-lg shadow-blue-500/20">
                    {selectedAgentDetail.agent_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className={`text-lg font-black ${theme.headingText}`}>
                        {selectedAgentDetail.agent_name}
                      </h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-blue-500/10 text-blue-600">
                        {selectedAgentDetail.agent_code}
                      </span>
                    </div>
                    <p className={`text-xs ${theme.textSecondary}`}>{selectedAgentDetail.email} • {selectedAgentDetail.phone || 'No phone'}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAgentDetail(null)}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5 overflow-y-auto flex-1">
                {/* Assigned Warehouses */}
                <div>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 ${theme.textSecondary}`}>
                    Allocated Warehouses
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {(!selectedAgentDetail.warehouses || selectedAgentDetail.warehouses.length === 0) ? (
                      <span className="text-xs text-amber-500">No warehouses assigned</span>
                    ) : (
                      selectedAgentDetail.warehouses.map((w: any) => (
                        <span
                          key={w.id}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold ${
                            w.is_primary
                              ? 'bg-blue-600 text-white'
                              : isDark
                              ? 'bg-slate-800 text-slate-300 border border-slate-700'
                              : 'bg-gray-100 text-gray-700 border border-gray-200'
                          }`}
                        >
                          {w.warehouse_name} ({w.warehouse_code}) {w.is_primary && '★ Primary'}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Recent Invoices */}
                <div>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 ${theme.textSecondary}`}>
                    Recent Invoices Issued
                  </h4>
                  <div className="rounded-xl border overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 dark:bg-slate-800">
                        <tr>
                          <th className="py-2 px-3">Invoice #</th>
                          <th className="py-2 px-3">Date</th>
                          <th className="py-2 px-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {(!selectedAgentDetail.recent_invoices || selectedAgentDetail.recent_invoices.length === 0) ? (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-gray-400">No invoices found</td>
                          </tr>
                        ) : (
                          selectedAgentDetail.recent_invoices.map((inv: any) => (
                            <tr key={inv.id}>
                              <td className="py-2 px-3 font-bold text-blue-600">{inv.invoice_number}</td>
                              <td className="py-2 px-3 text-gray-400">{inv.invoice_date}</td>
                              <td className="py-2 px-3 text-right font-bold">{formatCurrency(Number(inv.grand_total || 0))}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent Delivery Orders */}
                <div>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 ${theme.textSecondary}`}>
                    Recent Delivery Orders
                  </h4>
                  <div className="rounded-xl border overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 dark:bg-slate-800">
                        <tr>
                          <th className="py-2 px-3">DO #</th>
                          <th className="py-2 px-3">Warehouse</th>
                          <th className="py-2 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {(!selectedAgentDetail.recent_dos || selectedAgentDetail.recent_dos.length === 0) ? (
                          <tr>
                            <td colSpan={3} className="py-4 text-center text-gray-400">No delivery orders found</td>
                          </tr>
                        ) : (
                          selectedAgentDetail.recent_dos.map((doItem: any) => (
                            <tr key={doItem.id}>
                              <td className="py-2 px-3 font-bold text-emerald-600">{doItem.do_number}</td>
                              <td className="py-2 px-3 text-gray-400">{doItem.warehouse_name || '-'}</td>
                              <td className="py-2 px-3 text-right">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600">
                                  {doItem.status || 'Pending'}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className={`p-4 border-t ${theme.borderColor} flex justify-end`}>
                <button
                  onClick={() => setSelectedAgentDetail(null)}
                  className="px-5 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AgentMonitoring;

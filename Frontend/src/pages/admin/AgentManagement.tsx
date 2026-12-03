import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import {
  FiUsers,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiMapPin,
  FiShield,
  FiCheckCircle,
  FiXCircle,
  FiSearch,
  FiRefreshCw,
  FiX,
  FiUser,
  FiMail,
  FiLock,
  FiPhone,
  FiTruck,
  FiPercent,
  FiActivity
} from 'react-icons/fi';
import { Link } from 'react-router-dom';

interface WarehouseOption {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
}

interface AgentData {
  id: number;
  user_id: number;
  agent_code: string;
  agent_name: string;
  email: string;
  phone?: string;
  nic?: string;
  vehicle_no?: string;
  commission_rate?: number;
  address?: string;
  status: 'Active' | 'Inactive' | 'Suspended';
  user_active?: number;
  total_invoices?: number;
  total_sales?: number;
  total_dos?: number;
  total_bos?: number;
  warehouses?: Array<{
    id: number;
    warehouse_code: string;
    warehouse_name: string;
    is_primary: boolean;
  }>;
}

export const AgentManagement: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const { formatCurrency } = useCurrency();
  const isDark = currentTheme === 'theme_dark_pro';

  const [agents, setAgents] = useState<AgentData[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentData | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Phone validation helper
  const validatePhoneNumber = (phone: string): string | null => {
    if (!phone || !phone.trim()) {
      return 'Phone number is required';
    }
    const trimmed = phone.trim();

    // Valid characters: digits, spaces, hyphens, parentheses, optional '+' prefix
    const validCharsRegex = /^\+?[0-9\s\-()]+$/;
    if (!validCharsRegex.test(trimmed)) {
      return 'Phone number contains invalid characters. Only digits, spaces, hyphens, and leading + are allowed';
    }

    const digits = trimmed.replace(/\D/g, '');

    // Sri Lankan local format starting with 0: exactly 10 digits (e.g. 0771234567)
    if (trimmed.startsWith('0')) {
      if (digits.length !== 10) {
        return 'Local phone number starting with 0 must contain exactly 10 digits (e.g. 0771234567)';
      }
      return null;
    }

    // Sri Lankan international format starting with +94 or 94: exactly 11 digits (94 + 9 digits)
    if (trimmed.startsWith('+94') || trimmed.startsWith('94')) {
      if (digits.length !== 11) {
        return 'Phone number with +94 country code must contain 9 digits following +94 (e.g. +94 77 123 4567)';
      }
      return null;
    }

    // General international / contact number: between 9 and 15 digits
    if (digits.length < 9 || digits.length > 15) {
      return 'Phone number must be a valid contact number between 9 and 15 digits';
    }

    return null;
  };

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    nic: '',
    vehicle_no: '',
    commission_rate: '0',
    address: '',
    status: 'Active' as 'Active' | 'Inactive' | 'Suspended',
    warehouse_ids: [] as number[],
    primary_warehouse_id: null as number | null
  });

  // Dedicated Agent Warehouse State
  const [registerNewWarehouse, setRegisterNewWarehouse] = useState(true);
  const [newWarehouseData, setNewWarehouseData] = useState({
    warehouse_name: '',
    warehouse_code: '',
    description: '',
    location: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [agentsRes, whRes] = await Promise.all([
        authenticatedFetch('/api/agents'),
        authenticatedFetch('/api/master/warehouses')
      ]);

      if (agentsRes.ok) {
        const agtData = await agentsRes.json();
        setAgents(agtData.data || []);
      }
      if (whRes.ok) {
        const whData = await whRes.json();
        const list = Array.isArray(whData) ? whData : (whData.data || []);
        setWarehouses(list);
      }
    } catch (err) {
      console.error('Failed to fetch agent management data:', err);
      toast.error('Failed to load agents list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreateModal = () => {
    setEditingAgent(null);
    setPhoneError(null);
    setRegisterNewWarehouse(true);
    setNewWarehouseData({
      warehouse_name: '',
      warehouse_code: '',
      description: '',
      location: ''
    });
    setFormData({
      name: '',
      email: '',
      password: '',
      phone: '',
      nic: '',
      vehicle_no: '',
      commission_rate: '0',
      address: '',
      status: 'Active',
      warehouse_ids: [],
      primary_warehouse_id: null
    });
    setIsModalOpen(true);
  };

  const openEditModal = (agent: AgentData) => {
    setEditingAgent(agent);
    setPhoneError(null);
    setRegisterNewWarehouse(false);
    setNewWarehouseData({
      warehouse_name: '',
      warehouse_code: '',
      description: '',
      location: ''
    });
    const assignedIds = (agent.warehouses || []).map(w => w.id);
    const primary = (agent.warehouses || []).find(w => w.is_primary)?.id || (assignedIds[0] || null);

    setFormData({
      name: agent.agent_name || '',
      email: agent.email || '',
      password: '', // Blank password unless changing
      phone: agent.phone || '',
      nic: agent.nic || '',
      vehicle_no: agent.vehicle_no || '',
      commission_rate: String(agent.commission_rate || 0),
      address: agent.address || '',
      status: agent.status || 'Active',
      warehouse_ids: assignedIds,
      primary_warehouse_id: primary
    });
    setIsModalOpen(true);
  };

  const toggleWarehouse = (whId: number) => {
    setFormData(prev => {
      const exists = prev.warehouse_ids.includes(whId);
      let updatedIds: number[];
      if (exists) {
        updatedIds = prev.warehouse_ids.filter(id => id !== whId);
      } else {
        updatedIds = [...prev.warehouse_ids, whId];
      }

      // If removed warehouse was primary, reset primary
      let primary = prev.primary_warehouse_id;
      if (primary === whId && exists) {
        primary = updatedIds[0] || null;
      } else if (!primary && updatedIds.length > 0) {
        primary = updatedIds[0];
      }

      return {
        ...prev,
        warehouse_ids: updatedIds,
        primary_warehouse_id: primary
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Agent Name and Email are required');
      return;
    }
    if (!editingAgent && !formData.password.trim()) {
      toast.error('Password is required for new agent registration');
      return;
    }

    const phoneErr = validatePhoneNumber(formData.phone);
    if (phoneErr) {
      setPhoneError(phoneErr);
      toast.error(phoneErr);
      return;
    }

    if (registerNewWarehouse && !newWarehouseData.warehouse_name.trim()) {
      toast.error('Please enter a name for the agent\'s dedicated warehouse');
      return;
    }

    setModalLoading(true);
    try {
      const url = editingAgent ? `/api/agents/${editingAgent.id}` : '/api/agents';
      const method = editingAgent ? 'PUT' : 'POST';

      const payload: any = {
        ...formData,
        phone: formData.phone.trim(),
        is_active: formData.status === 'Active' ? 1 : 0
      };

      if (registerNewWarehouse && newWarehouseData.warehouse_name.trim()) {
        payload.new_warehouse = {
          warehouse_name: newWarehouseData.warehouse_name.trim(),
          warehouse_code: newWarehouseData.warehouse_code.trim(),
          description: newWarehouseData.description.trim() || `Dedicated warehouse for Agent ${formData.name}`,
          location: newWarehouseData.location.trim()
        };
      }

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.message || 'Operation failed');
      }

      toast.success(editingAgent ? 'Agent updated successfully' : 'Agent & Dedicated Warehouse registered successfully');
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Save agent error:', err);
      toast.error(err.message || 'Failed to save agent');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (agent: AgentData) => {
    if (!window.confirm(`Are you sure you want to deactivate agent "${agent.agent_name}" (${agent.agent_code})?`)) {
      return;
    }

    try {
      const res = await authenticatedFetch(`/api/agents/${agent.id}`, {
        method: 'DELETE'
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.message || 'Failed to delete');
      toast.success('Agent deactivated');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to deactivate agent');
    }
  };

  const filteredAgents = agents.filter(a => {
    const q = searchQuery.toLowerCase();
    return (
      (a.agent_name && a.agent_name.toLowerCase().includes(q)) ||
      (a.agent_code && a.agent_code.toLowerCase().includes(q)) ||
      (a.email && a.email.toLowerCase().includes(q)) ||
      (a.phone && a.phone.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ── Top Header ── */}
      <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor} flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}>
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
              <FiUsers className="w-5 h-5" />
            </div>
            <h1 className={`text-2xl font-black tracking-tight ${theme.headingText}`}>
              Agent Directory & Management
            </h1>
          </div>
          <p className={`text-xs mt-1 ${theme.textSecondary}`}>
            Configure agent login credentials, allocate multi-warehouse permissions, and manage agent status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/agents/monitoring"
            className="px-4 py-2.5 rounded-xl border border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 text-xs font-bold transition-all flex items-center gap-2"
          >
            <FiActivity className="w-4 h-4" />
            <span>Activity Monitoring Hub</span>
          </Link>
          <button
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-500/25 transition-all flex items-center gap-2 active:scale-95"
          >
            <FiPlus className="w-4 h-4" />
            <span>Register New Agent</span>
          </button>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className={`p-4 rounded-2xl border ${theme.cardBg} ${theme.borderColor} flex items-center justify-between gap-4`}>
        <div className="relative flex-1 max-w-md">
          <FiSearch className="absolute left-3.5 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Search by agent name, code, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'
            }`}
          />
        </div>

        <button
          onClick={fetchData}
          title="Refresh"
          className={`p-2 rounded-xl border transition-all ${
            isDark ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300' : 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-700'
          }`}
        >
          <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* ── Agents Table ── */}
      <div className={`rounded-3xl border shadow-sm overflow-hidden ${theme.cardBg} ${theme.borderColor}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className={`border-b ${theme.borderColor} ${theme.textSecondary} uppercase tracking-wider bg-gray-50/50 dark:bg-slate-800/50`}>
                <th className="py-3.5 px-4 font-bold">Agent</th>
                <th className="py-3.5 px-4 font-bold">Contact Info</th>
                <th className="py-3.5 px-4 font-bold">Assigned Warehouses</th>
                <th className="py-3.5 px-4 font-bold text-right">Invoices / Sales</th>
                <th className="py-3.5 px-4 font-bold text-center">DOs</th>
                <th className="py-3.5 px-4 font-bold text-center">Status</th>
                <th className="py-3.5 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <FiRefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                    Loading agent directory...
                  </td>
                </tr>
              ) : filteredAgents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    No agents found matching your query.
                  </td>
                </tr>
              ) : (
                filteredAgents.map((agent) => (
                  <tr key={agent.id} className="hover:bg-blue-50/20 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 font-bold flex items-center justify-center shrink-0">
                          {agent.agent_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className={`font-bold text-sm ${theme.textPrimary}`}>{agent.agent_name}</p>
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            {agent.agent_code}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <p className={`font-medium ${theme.textPrimary}`}>{agent.email}</p>
                      <p className={`text-[11px] ${theme.textSecondary}`}>{agent.phone || '-'}</p>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex flex-wrap gap-1.5 max-w-xs">
                        {(!agent.warehouses || agent.warehouses.length === 0) ? (
                          <span className="text-[11px] text-amber-500 font-medium">None assigned</span>
                        ) : (
                          agent.warehouses.map((wh) => (
                            <span
                              key={wh.id}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                                wh.is_primary
                                  ? 'bg-blue-600 text-white'
                                  : isDark
                                  ? 'bg-slate-800 text-slate-300 border border-slate-700'
                                  : 'bg-gray-100 text-gray-700 border border-gray-200'
                              }`}
                            >
                              <span>{wh.warehouse_name}</span>
                              {wh.is_primary && <span className="text-[8px] font-black uppercase">★</span>}
                            </span>
                          ))
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-right">
                      <p className={`font-bold ${theme.headingText}`}>
                        {formatCurrency(Number(agent.total_sales || 0))}
                      </p>
                      <p className={`text-[11px] ${theme.textSecondary}`}>
                        {agent.total_invoices || 0} invoices
                      </p>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {agent.total_dos || 0}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          agent.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                            : 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                        }`}
                      >
                        {agent.status === 'Active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(agent)}
                          title="Edit Agent & Warehouses"
                          className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(agent)}
                          title="Deactivate Agent"
                          className="p-2 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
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

      {/* ── Create / Edit Agent Modal ── */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden ${theme.cardBg} ${theme.borderColor} max-h-[90vh] flex flex-col`}
            >
              {/* Modal Header */}
              <div className={`p-6 border-b ${theme.borderColor} flex items-center justify-between`}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                    <FiUsers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-lg font-bold ${theme.headingText}`}>
                      {editingAgent ? `Edit Agent: ${editingAgent.agent_code}` : 'Register New Agent'}
                    </h3>
                    <p className={`text-xs ${theme.textSecondary}`}>
                      Configure credentials, personal information, and allocated warehouses.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSave} autoComplete="off" className="p-6 space-y-5 overflow-y-auto flex-1">
                {/* Section 1: Credentials & Basic Details */}
                <div>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 ${theme.textSecondary}`}>
                    Login Credentials & Identity
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Agent Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <FiUser className="absolute left-3 top-3 text-gray-400" />
                        <input
                          type="text"
                          name="agent_full_name"
                          autoComplete="off"
                          required
                          placeholder="e.g. Johnathan Perera"
                          value={formData.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({ ...formData, name: val });
                            if (!editingAgent && registerNewWarehouse) {
                              setNewWarehouseData(prev => ({
                                ...prev,
                                warehouse_name: val.trim() ? `Agent: ${val.trim()} Warehouse` : ''
                              }));
                            }
                          }}
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Login Email Address <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <FiMail className="absolute left-3 top-3 text-gray-400" />
                        <input
                          type="email"
                          name="agent_login_email"
                          autoComplete="off"
                          required
                          placeholder="agent@example.com"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Password {editingAgent && <span className="text-[10px] text-gray-400">(Leave blank to keep current)</span>} {!editingAgent && <span className="text-red-500">*</span>}
                      </label>
                      <div className="relative">
                        <FiLock className="absolute left-3 top-3 text-gray-400" />
                        <input
                          type="password"
                          name="agent_new_password"
                          autoComplete="new-password"
                          required={!editingAgent}
                          placeholder={editingAgent ? "••••••••" : "Minimum 6 characters"}
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <FiPhone className="absolute left-3 top-3 text-gray-400" />
                        <input
                          type="tel"
                          name="agent_phone"
                          autoComplete="off"
                          required
                          placeholder="+94 77 123 4567"
                          value={formData.phone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({ ...formData, phone: val });
                            if (phoneError) {
                              setPhoneError(validatePhoneNumber(val));
                            }
                          }}
                          onBlur={() => {
                            if (formData.phone.trim()) {
                              setPhoneError(validatePhoneNumber(formData.phone));
                            }
                          }}
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 transition-colors ${
                            phoneError
                              ? 'border-red-500 focus:ring-red-500 bg-red-50/10'
                              : isDark
                              ? 'bg-slate-800 border-slate-700 text-white'
                              : 'bg-gray-50 border-gray-200'
                          }`}
                        />
                      </div>
                      {phoneError ? (
                        <p className="text-[11px] text-red-500 mt-1 font-medium">{phoneError}</p>
                      ) : (
                        <p className="text-[10px] text-gray-400 mt-1">
                          e.g. 0771234567 or +94 77 123 4567
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">NIC / National ID</label>
                      <input
                        type="text"
                        name="agent_nic"
                        autoComplete="off"
                        placeholder="e.g. 199012345678"
                        value={formData.nic}
                        onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                        className={`w-full px-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                          isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Delivery Vehicle No.</label>
                      <div className="relative">
                        <FiTruck className="absolute left-3 top-3 text-gray-400" />
                        <input
                          type="text"
                          name="agent_vehicle_no"
                          autoComplete="off"
                          placeholder="e.g. WP CAA-1234"
                          value={formData.vehicle_no}
                          onChange={(e) => setFormData({ ...formData, vehicle_no: e.target.value })}
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold mb-1">Agent Operating Address / Territory</label>
                      <div className="relative">
                        <FiMapPin className="absolute left-3 top-3 text-gray-400" />
                        <input
                          type="text"
                          name="agent_address"
                          autoComplete="off"
                          placeholder="e.g. No. 45, Main Street, Jaffna"
                          value={formData.address}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({ ...formData, address: val });
                            if (!editingAgent && registerNewWarehouse && !newWarehouseData.location) {
                              setNewWarehouseData(prev => ({ ...prev, location: val }));
                            }
                          }}
                          className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Dedicated Agent Warehouse & Allocation */}
                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                        Agent Warehouse Registration & Clearance
                      </h4>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Agents store transferred goods in their own warehouse to fulfill customer orders.
                      </p>
                    </div>
                  </div>

                  {/* Option 1: Dedicated Warehouse Registration Card */}
                  <div className={`p-4 rounded-2xl border transition-all ${
                    registerNewWarehouse
                      ? 'border-blue-500/60 bg-blue-50/50 dark:bg-blue-950/20 shadow-sm'
                      : isDark ? 'border-slate-700 bg-slate-800/30' : 'border-gray-200 bg-gray-50/50'
                  }`}>
                    <label className="flex items-center gap-2.5 cursor-pointer font-bold text-xs">
                      <input
                        type="checkbox"
                        checked={registerNewWarehouse}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setRegisterNewWarehouse(checked);
                          if (checked && !newWarehouseData.warehouse_name) {
                            setNewWarehouseData({
                              warehouse_name: formData.name ? `Agent: ${formData.name} Warehouse` : 'Agent Dedicated Warehouse',
                              warehouse_code: '',
                              description: '',
                              location: formData.address || ''
                            });
                          }
                        }}
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-blue-600 dark:text-blue-400 font-bold flex items-center gap-1.5">
                        🏬 Register a Dedicated Warehouse for this Agent (Auto-Assigned as Primary)
                      </span>
                    </label>

                    {registerNewWarehouse && (
                      <div className="mt-3.5 pt-3 border-t border-blue-200/50 dark:border-blue-900/40 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Warehouse Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            name="dedicated_warehouse_name"
                            autoComplete="off"
                            required={registerNewWarehouse}
                            placeholder="e.g. Agent: Johnathan Perera Depot"
                            value={newWarehouseData.warehouse_name}
                            onChange={(e) => setNewWarehouseData({ ...newWarehouseData, warehouse_name: e.target.value })}
                            className={`w-full px-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                              isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">
                            Warehouse Code (Optional)
                          </label>
                          <input
                            type="text"
                            name="dedicated_warehouse_code"
                            autoComplete="off"
                            placeholder="e.g. AWH-001 (Auto-generated if blank)"
                            value={newWarehouseData.warehouse_code}
                            onChange={(e) => setNewWarehouseData({ ...newWarehouseData, warehouse_code: e.target.value })}
                            className={`w-full px-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                              isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200'
                            }`}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold mb-1">Storage Location / Physical Address</label>
                          <input
                            type="text"
                            name="dedicated_warehouse_location"
                            autoComplete="off"
                            placeholder="Location where agent will store stock and fulfill deliveries"
                            value={newWarehouseData.location}
                            onChange={(e) => setNewWarehouseData({ ...newWarehouseData, location: e.target.value })}
                            className={`w-full px-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                              isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200'
                            }`}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Option 2: Additional Existing Warehouses Assignment */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Or Link Existing Warehouses ({formData.warehouse_ids.length} selected)
                      </h5>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-40 overflow-y-auto p-1">
                      {warehouses.map((wh) => {
                        const isSelected = formData.warehouse_ids.includes(wh.id);
                        const isPrimary = formData.primary_warehouse_id === wh.id;

                        return (
                          <div
                            key={wh.id}
                            className={`p-2.5 rounded-xl border transition-all flex items-center justify-between ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20'
                                : isDark
                                ? 'border-slate-700 bg-slate-800/30'
                                : 'border-gray-200 bg-gray-50/50'
                            }`}
                          >
                            <label className="flex items-center gap-2 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleWarehouse(wh.id)}
                                className="w-3.5 h-3.5 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />
                              <div>
                                <p className={`text-xs font-bold ${theme.textPrimary}`}>{wh.warehouse_name}</p>
                                <span className="text-[10px] text-gray-400">{wh.warehouse_code}</span>
                              </div>
                            </label>

                            {isSelected && (
                              <button
                                type="button"
                                onClick={() => setFormData({ ...formData, primary_warehouse_id: wh.id })}
                                title={isPrimary ? "Primary warehouse" : "Set as primary warehouse"}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 transition-colors ${
                                  isPrimary
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-200 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-blue-100'
                                }`}
                              >
                                ★ {isPrimary ? 'Primary' : 'Make Primary'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section 3: Status and Commission */}
                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Commission Rate (%)</label>
                    <div className="relative">
                      <FiPercent className="absolute left-3 top-3 text-gray-400" />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="0.0"
                        value={formData.commission_rate}
                        onChange={(e) => setFormData({ ...formData, commission_rate: e.target.value })}
                        className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                          isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                        }`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Account Status</label>
                    <select
                      value={formData.status}
                      onChange={(e: any) => setFormData({ ...formData, status: e.target.value })}
                      className={`w-full px-3 py-2 text-xs rounded-xl border focus:ring-2 focus:ring-blue-500 ${
                        isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <option value="Active">Active (Permit Login & Transactions)</option>
                      <option value="Inactive">Inactive (Disable Login)</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-500 hover:text-gray-700 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalLoading}
                    className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all flex items-center gap-2"
                  >
                    {modalLoading && <FiRefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>{editingAgent ? 'Save Changes' : 'Create Agent Account'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AgentManagement;

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { demandDistributionService } from '../../services/demandDistributionService';
import { 
  Package, 
  Plus, 
  CheckCircle, 
  Clock, 
  Truck, 
  Eye,
  Search,
  Filter,
  X,
  User,
  FileText,
  AlertTriangle,
  Building
} from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

const DemandRequestList: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const navigate = useNavigate();

  // Requests state
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterUser, setFilterUser] = useState('');

  // Modal state
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // Approval Form modal state
  const [isApproveFormOpen, setIsApproveFormOpen] = useState(false);
  const [approveReqId, setApproveReqId] = useState<number | null>(null);
  const [approveReqItems, setApproveReqItems] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [allocatedWarehouses, setAllocatedWarehouses] = useState<Record<number, number | string>>({});
  const [allWarehouseStocks, setAllWarehouseStocks] = useState<Record<number, Record<number, number>>>({});
  const [agentName, setAgentName] = useState('');
  const [agentNic, setAgentNic] = useState('');
  const [agentVehicle, setAgentVehicle] = useState('');
  const [checkingStock, setCheckingStock] = useState(false);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    fetchRequests();
    fetchWarehousesList();
  }, []);

  const fetchWarehousesList = async () => {
    try {
      const res = await authenticatedFetch('/api/master/warehouses');
      if (res.ok) {
        const data = await res.json();
        const rowsArr = Array.isArray(data) ? data : (data.data || []);
        setWarehouses(rowsArr.filter((w: any) => w.warehouse_status === 1 || w.is_active));
      }
    } catch (err) {
      console.error('Failed to fetch warehouses:', err);
    }
  };

  const handleItemWarehouseChange = async (item: any, warehouseId: string | number) => {
    setAllocatedWarehouses(prev => ({
      ...prev,
      [item.id]: warehouseId
    }));

    if (!warehouseId) return;

    const whId = Number(warehouseId);
    if (allWarehouseStocks[whId]) {
      return; // Already cached
    }

    setCheckingStock(true);
    try {
      const res = await authenticatedFetch(`/api/inventory/balances?warehouse_id=${whId}`);
      if (res.ok) {
        const data = await res.json();
        const stocks: Record<number, number> = {};
        if (data.success && Array.isArray(data.data)) {
          data.data.forEach((row: any) => {
            stocks[row.item_id] = parseFloat(row.qty_on_hand || 0);
          });
        }
        setAllWarehouseStocks(prev => ({
          ...prev,
          [whId]: stocks
        }));
      }
    } catch (err) {
      console.error('Failed to load stock balances', err);
      toast.error('Failed to load stock balances for selected warehouse');
    } finally {
      setCheckingStock(false);
    }
  };

  const fetchRequests = async () => {
    try {
      const response = await demandDistributionService.getRequests();
      if (response.success) {
        setRequests(response.data);
      }
    } catch (error) {
      console.error('Error fetching requests:', error);
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const openApproveModal = async (id: number) => {
    setApproveReqId(id);
    setAllocatedWarehouses({});
    setAllWarehouseStocks({});
    setAgentName('');
    setAgentNic('');
    setAgentVehicle('');
    
    try {
      const response = await demandDistributionService.getRequestDetails(id);
      if (response.success) {
        setApproveReqItems(response.data.items || []);
        setIsApproveFormOpen(true);
      } else {
        toast.error(response.message || 'Failed to fetch request items');
      }
    } catch (error) {
      toast.error('Error fetching request items');
    }
  };

  const submitApproval = async () => {
    if (!approveReqId) return;
    
    const hasPendingSelections = approveReqItems.some(item => !allocatedWarehouses[item.id]);
    if (hasPendingSelections) {
      toast.error('Please select a dispatch warehouse for all items');
      return;
    }

    if (!agentName.trim() || !agentNic.trim() || !agentVehicle.trim()) {
      toast.error('Please enter all agent details');
      return;
    }

    setApproving(true);
    try {
      const approvalItems = approveReqItems.map(item => ({
        id: item.id,
        warehouse_id: Number(allocatedWarehouses[item.id])
      }));

      const response = await demandDistributionService.approveRequest(approveReqId, {
        items: approvalItems,
        agent_name: agentName,
        agent_nic: agentNic,
        agent_vehicle: agentVehicle
      });

      if (response.success) {
        toast.success('Request approved for processing & agent assigned');
        setIsApproveFormOpen(false);
        fetchRequests();
        if (isModalOpen && selectedRequest?.id === approveReqId) {
          handleViewDetails(approveReqId);
        }
      } else {
        toast.error(response.message || 'Approval failed');
      }
    } catch (error) {
      toast.error('Error approving request');
    } finally {
      setApproving(false);
    }
  };

  const handleViewDetails = async (id: number) => {
    setModalLoading(true);
    setIsModalOpen(true);
    try {
      const response = await demandDistributionService.getRequestDetails(id);
      if (response.success) {
        setSelectedRequest(response.data);
      } else {
        toast.error(response.message || 'Failed to load details');
        setIsModalOpen(false);
      }
    } catch (error) {
      toast.error('Error loading request details');
      setIsModalOpen(false);
    } finally {
      setModalLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (isDark) {
      switch (status) {
        case 'Pending': return 'bg-amber-955/40 text-amber-400 border-amber-900/50';
        case 'Approved': return 'bg-indigo-950/40 text-indigo-400 border-indigo-900/50';
        case 'Processing': return 'bg-blue-955/40 text-blue-400 border-blue-900/50';
        case 'Delivered': return 'bg-emerald-955/40 text-emerald-400 border-emerald-900/50';
        case 'Rejected': return 'bg-rose-955/40 text-rose-400 border-rose-900/50';
        default: return 'bg-slate-900 text-slate-400 border-slate-800';
      }
    }
    switch (status) {
      case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Approved': return 'bg-indigo-100 text-indigo-700 border-indigo-200';
      case 'Processing': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Delivered': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Pending': return <Clock size={14} />;
      case 'Approved': return <CheckCircle size={14} />;
      case 'Processing': return <Package size={14} />;
      case 'Delivered': return <Truck size={14} />;
      default: return null;
    }
  };

  const handleResetFilters = () => {
    setStatusFilter('All');
    setFilterStartDate('');
    setFilterEndDate('');
    setFilterUser('');
  };

  // Filter requests
  const filteredRequests = requests.filter(req => {
    const matchesSearch = 
      req.request_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.user_name.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = statusFilter === 'All' || req.status === statusFilter;
    
    const matchesUser = !filterUser || req.user_name.toLowerCase().includes(filterUser.toLowerCase());
    
    let matchesDate = true;
    if (filterStartDate) {
      matchesDate = matchesDate && new Date(req.request_date) >= new Date(filterStartDate);
    }
    if (filterEndDate) {
      const endDateVal = new Date(filterEndDate);
      endDateVal.setHours(23, 59, 59, 999);
      matchesDate = matchesDate && new Date(req.request_date) <= endDateVal;
    }
    
    return matchesSearch && matchesStatus && matchesUser && matchesDate;
  });

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      {/* Title area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>Demand Requests</h1>
          <p className={`mt-1 text-sm ${theme.textSecondary}`}>Manage and monitor item demand requests across the system.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/demand-distribution/demanded-items')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all duration-200 shadow-sm active:scale-95 font-semibold border ${
              isDark 
                ? 'bg-slate-900 hover:bg-slate-800 text-slate-350 border-slate-800' 
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Package size={18} className="text-indigo-600" />
            <span>Demanded Items</span>
          </button>
          <button 
            onClick={() => navigate('/demand-distribution/requests/new')}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold"
          >
            <Plus size={20} />
            <span>New Request</span>
          </button>
        </div>
      </div>

      {/* Summary counters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-2">
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-amber-950/20 text-amber-400' : 'bg-amber-50 text-amber-600'
          }`}>
            <Clock size={24} />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${theme.textSecondary}`}>Pending Approval</p>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{requests.filter(r => r.status === 'Pending').length}</p>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-indigo-950/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
          }`}>
            <CheckCircle size={24} />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${theme.textSecondary}`}>Approved Requests</p>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{requests.filter(r => r.status === 'Approved').length}</p>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-blue-950/20 text-blue-400' : 'bg-blue-50 text-blue-600'
          }`}>
            <Package size={24} />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${theme.textSecondary}`}>In Packing / DO</p>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{requests.filter(r => r.status === 'Processing').length}</p>
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-emerald-950/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
          }`}>
            <Truck size={24} />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${theme.textSecondary}`}>Total Delivered</p>
            <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{requests.filter(r => r.status === 'Delivered').length}</p>
          </div>
        </div>
      </div>

      {/* Main card panel */}
      <div className={`rounded-2xl border shadow-sm overflow-hidden ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className={`p-5 border-b flex flex-col sm:flex-row gap-4 items-center justify-between ${
          isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'
        }`}>
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by ID or User..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all border ${
                isDark 
                  ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500' 
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            />
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-all ${
                showFilters 
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : isDark 
                    ? 'text-slate-350 hover:bg-slate-800 border-slate-800' 
                    : 'text-slate-600 hover:bg-white hover:shadow-sm border-slate-200'
              }`}
            >
              <Filter size={18} />
              <span>Filter</span>
            </button>
          </div>
        </div>

        {/* Filter Panel (Expandable) */}
        {showFilters && (
          <div className={`p-5 border-b grid grid-cols-1 sm:grid-cols-4 gap-4 items-end animate-in slide-in-from-top duration-200 ${
            isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-100 bg-slate-50/20'
          }`}>
            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`w-full p-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                  isDark ? 'bg-slate-900 border-slate-805 text-white' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Processing">Processing</option>
                <option value="Delivered">Delivered</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Requested By</label>
              <input
                type="text"
                placeholder="User name..."
                value={filterUser}
                onChange={(e) => setFilterUser(e.target.value)}
                className={`w-full p-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                  isDark ? 'bg-slate-900 border-slate-805 text-white placeholder-slate-600' : 'bg-white border-slate-200 text-slate-900'
                }`}
              />
            </div>
            <div>
              <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Start Date</label>
              <input
                type="date"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className={`w-full p-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                  isDark ? 'bg-slate-900 border-slate-805 text-white' : 'bg-white border-slate-200 text-slate-900'
                }`}
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>End Date</label>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className={`w-full p-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                    isDark ? 'bg-slate-900 border-slate-805 text-white' : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <button 
                onClick={handleResetFilters}
                className={`px-3 py-2 border rounded-xl text-sm font-semibold active:scale-95 transition-all ${
                  isDark 
                    ? 'border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white' 
                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
                title="Reset Filters"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${
                isDark 
                  ? 'bg-slate-950/40 text-slate-400 border-slate-800' 
                  : 'bg-slate-50 text-slate-500 border-slate-100'
              }`}>
                <th className="px-6 py-4">Request #</th>
                <th className="px-6 py-4">Requested By</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-6 py-4">
                      <div className={`h-4 rounded w-full ${isDark ? 'bg-slate-850' : 'bg-slate-100'}`}></div>
                    </td>
                  </tr>
                ))
              ) : filteredRequests.length > 0 ? (
                filteredRequests.map((req) => (
                  <tr key={req.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/50'}`}>
                    <td className={`px-6 py-4 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{req.request_number}</td>
                    <td className={`px-6 py-4 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{req.user_name}</td>
                    <td className={`px-6 py-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{new Date(req.request_date).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(req.status)}`}>
                        {getStatusIcon(req.status)}
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => handleViewDetails(req.id)}
                          className={`p-2 rounded-lg transition-all ${
                            isDark 
                              ? 'text-slate-500 hover:text-indigo-400 hover:bg-indigo-950/30' 
                              : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                          }`}
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                        {req.status === 'Pending' && (
                          <button 
                            onClick={() => openApproveModal(req.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded border transition-all ${
                              isDark 
                                ? 'bg-emerald-950/20 text-emerald-400 hover:bg-emerald-900/30 border-emerald-900/50' 
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-emerald-200'
                            }`}
                            title="Approve for Processing"
                          >
                            <CheckCircle size={12} />
                            <span>Process</span>
                          </button>
                        )}
                        {req.status === 'Approved' && (
                          <button 
                            onClick={() => navigate(`/sales/delivery-orders/create?demand_request_id=${req.id}`)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded border transition-all ${
                              isDark 
                                ? 'bg-indigo-950/20 text-indigo-400 hover:bg-indigo-900/30 border-indigo-900/50' 
                                : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border-indigo-200'
                            }`}
                            title="Create Delivery Order"
                          >
                            <Truck size={12} />
                            <span>Create DO</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className={`px-6 py-12 text-center ${isDark ? 'text-slate-450' : 'text-slate-500'}`}>
                    No requests found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-250">
          <div className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] ${
            isDark ? 'bg-slate-900 border-slate-805 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            
            {/* Modal Header */}
            <div className={`p-5 px-6 border-b flex items-center justify-between ${
              isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-100 bg-slate-50/50'
            }`}>
              <div className="flex items-center gap-3">
                <FileText className="text-indigo-500" size={22} />
                <h3 className="text-lg font-bold">Demand Request Details</h3>
              </div>
              <button 
                onClick={() => { setIsModalOpen(false); setSelectedRequest(null); }}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {modalLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-3">
                  <div className="h-8 w-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
                  <p className={`text-sm font-semibold ${theme.textSecondary}`}>Loading detailed info...</p>
                </div>
              ) : selectedRequest ? (
                <>
                  {/* Meta stats grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'}`}>
                      <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.textLight}`}>Request No</span>
                      <span className="font-extrabold text-sm tracking-tight font-mono">{selectedRequest.request_number}</span>
                    </div>
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'}`}>
                      <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.textLight}`}>Status</span>
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 mt-0.5 rounded-full text-xs font-semibold border ${getStatusColor(selectedRequest.status)}`}>
                        {selectedRequest.status}
                      </span>
                    </div>
                    <div className={`p-3 rounded-xl border col-span-2 sm:col-span-1 ${isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'}`}>
                      <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.textLight}`}>Request Date</span>
                      <span className="font-bold text-xs">{new Date(selectedRequest.request_date).toLocaleString()}</span>
                    </div>
                    <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'}`}>
                      <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.textLight}`}>Requested By</span>
                      <span className="font-bold text-xs flex items-center gap-1.5 mt-0.5 text-indigo-500">
                        <User size={12} />
                        {selectedRequest.user_name}
                      </span>
                    </div>
                    <div className={`p-3 rounded-xl border col-span-2 ${isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/60'}`}>
                      <span className={`block text-[10px] font-bold uppercase tracking-wider ${theme.textLight}`}>Remarks</span>
                      <span className="text-xs italic">{selectedRequest.notes || 'No remarks added'}</span>
                    </div>
                  </div>

                  {/* Justification callout */}
                  <div className={`p-4 rounded-xl border ${
                    isDark ? 'bg-indigo-950/20 border-indigo-900/30' : 'bg-indigo-50/60 border-indigo-100'
                  }`}>
                    <span className="block text-[10px] font-black uppercase text-indigo-500 tracking-wider mb-1">Justification / Reason</span>
                    <p className="text-sm leading-relaxed">{selectedRequest.justification || 'No justification provided.'}</p>
                  </div>

                  {selectedRequest.warehouse_name && (
                    <div className={`p-4 rounded-xl border ${
                      isDark ? 'bg-slate-950/30 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <span className="block text-[10px] font-bold uppercase text-indigo-500 tracking-wider mb-2">Distribution Agent & Warehouse Details</span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <span className={`block font-semibold uppercase text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Selected Warehouse</span>
                          <span className="font-bold">{selectedRequest.warehouse_name}</span>
                        </div>
                        <div>
                          <span className={`block font-semibold uppercase text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Agent Name</span>
                          <span className="font-bold">{selectedRequest.agent_name || 'N/A'}</span>
                        </div>
                        <div>
                          <span className={`block font-semibold uppercase text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Agent NIC</span>
                          <span className="font-bold font-mono">{selectedRequest.agent_nic || 'N/A'}</span>
                        </div>
                        <div>
                          <span className={`block font-semibold uppercase text-[9px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Vehicle Number</span>
                          <span className="font-bold font-mono">{selectedRequest.agent_vehicle || 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Items List */}
                  <div>
                    <h4 className="text-sm font-bold mb-3 flex items-center gap-1.5 uppercase tracking-wider">
                      <Package size={16} className="text-slate-400" />
                      Requested Items ({selectedRequest.items?.length || 0})
                    </h4>
                    <div className={`overflow-x-auto rounded-xl border ${isDark ? 'border-slate-805' : 'border-slate-200'}`}>
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`text-[10px] font-bold uppercase tracking-wider border-b ${
                            isDark ? 'bg-slate-950/40 text-slate-500 border-slate-800' : 'bg-slate-50 text-slate-400 border-slate-100'
                          }`}>
                            <th className="px-4 py-3">Stock No</th>
                            <th className="px-4 py-3">Description</th>
                            <th className="px-4 py-3">Assigned Warehouse</th>
                            <th className="px-4 py-3">UOM</th>
                            <th className="px-4 py-3 text-right">Requested Qty</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-slate-800 text-slate-300' : 'divide-slate-100 text-slate-700'}`}>
                          {(selectedRequest.items || []).map((item: any, idx: number) => (
                            <tr key={idx} className={isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/40'}>
                              <td className="px-4 py-3 font-mono font-bold">{item.stock_number}</td>
                              <td className="px-4 py-3 font-medium">{item.item_name}</td>
                              <td className="px-4 py-3 font-bold text-indigo-500">{item.warehouse_name || 'Not Assigned'}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${
                                  isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200/50 text-slate-500'
                                }`}>{item.uom || 'N/A'}</span>
                              </td>
                              <td className="px-4 py-3 text-right font-extrabold pr-6">{item.quantity}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-slate-500">Failed to load request.</div>
              )}
            </div>

            {/* Modal Footer */}
            {selectedRequest && (
              <div className={`p-4 px-6 border-t flex justify-end gap-3 ${
                isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-100 bg-slate-50/50'
              }`}>
                <button 
                  onClick={() => { setIsModalOpen(false); setSelectedRequest(null); }}
                  className={`px-4 py-2 border rounded-xl text-sm font-semibold transition-colors active:scale-95 ${
                    isDark ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  Close
                </button>
                {selectedRequest.status === 'Pending' && (
                  <button 
                    onClick={() => openApproveModal(selectedRequest.id)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold active:scale-95 transition-all shadow-md shadow-emerald-500/10"
                  >
                    <CheckCircle size={16} />
                    <span>Approve & Process</span>
                  </button>
                )}
                {selectedRequest.status === 'Approved' && (
                  <button 
                    onClick={() => {
                      setIsModalOpen(false);
                      navigate(`/sales/delivery-orders/create?demand_request_id=${selectedRequest.id}`);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold active:scale-95 transition-all shadow-md shadow-indigo-500/10"
                  >
                    <Truck size={16} />
                    <span>Create DO</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Approve & Assign Agent Modal */}
      {isApproveFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-250">
          <div className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
            isDark ? 'bg-slate-900 border-slate-805 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            
            {/* Header */}
            <div className={`p-5 px-6 border-b flex items-center justify-between ${
              isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-100 bg-slate-50/50'
            }`}>
              <div className="flex items-center gap-3">
                <CheckCircle className="text-emerald-500" size={22} />
                <h3 className="text-lg font-bold">Approve & Assign Agent</h3>
              </div>
              <button 
                onClick={() => setIsApproveFormOpen(false)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              
              {/* Items Allocation Table */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Package size={14} /> Warehouse Allocation per Item
                </h4>
                <div className={`overflow-x-auto rounded-xl border ${isDark ? 'border-slate-805 bg-slate-950/20' : 'border-slate-200 bg-slate-50/50'}`}>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className={`border-b text-[10px] font-bold uppercase tracking-wider ${
                        isDark ? 'bg-slate-950 text-slate-400 border-slate-850' : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        <th className="px-3 py-2.5">Description</th>
                        <th className="px-3 py-2.5">Dispatch Warehouse</th>
                        <th className="px-3 py-2.5 text-right">Requested</th>
                        <th className="px-3 py-2.5 text-right">Available</th>
                        <th className="px-3 py-2.5 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {approveReqItems.map((item, idx) => {
                        const whId = allocatedWarehouses[item.id];
                        const available = whId ? (allWarehouseStocks[Number(whId)]?.[item.item_id] ?? 0) : null;
                        const requested = parseFloat(item.quantity || 0);
                        const isFull = available !== null && available >= requested;
                        const isPartial = available !== null && available > 0 && available < requested;
                        
                        let statusLabel = 'Choose Warehouse';
                        let statusClass = isDark 
                          ? 'bg-slate-955 text-slate-500 border-slate-800' 
                          : 'bg-slate-100 text-slate-450 border-slate-200';
                        
                        if (whId) {
                          if (isFull) {
                            statusLabel = 'Available';
                            statusClass = isDark 
                              ? 'bg-emerald-955/40 text-emerald-400 border-emerald-900/50' 
                              : 'bg-emerald-100 text-emerald-700 border-emerald-200';
                          } else if (isPartial) {
                            statusLabel = 'Partial Stock';
                            statusClass = isDark 
                              ? 'bg-amber-955/40 text-amber-400 border-amber-900/50' 
                              : 'bg-amber-100 text-amber-700 border-amber-200';
                          } else {
                            statusLabel = 'Out of Stock';
                            statusClass = isDark 
                              ? 'bg-rose-955/40 text-rose-400 border-rose-900/50' 
                              : 'bg-rose-100 text-rose-700 border-rose-200';
                          }
                        }

                        return (
                          <tr key={idx} className={isDark ? 'hover:bg-slate-850/40 text-slate-350' : 'hover:bg-white text-slate-700'}>
                            <td className="px-3 py-2 font-medium max-w-[180px] truncate" title={item.item_name}>{item.item_name}</td>
                            <td className="px-3 py-2">
                              <select
                                value={whId || ''}
                                onChange={(e) => handleItemWarehouseChange(item, e.target.value)}
                                className={`p-1 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all w-full max-w-[150px] truncate ${
                                  isDark 
                                    ? 'bg-slate-955 border-slate-800 text-white' 
                                    : 'bg-white border-slate-200 text-slate-900'
                                }`}
                              >
                                <option value="">-- Select Warehouse --</option>
                                {warehouses.map((wh) => (
                                  <option key={wh.id} value={wh.id}>
                                    {wh.warehouse_name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2 text-right font-bold">{requested}</td>
                            <td className={`px-3 py-2 text-right font-bold ${
                              whId ? (isFull ? 'text-emerald-500' : 'text-rose-500') : 'text-slate-500'
                            }`}>
                              {whId ? (checkingStock && allWarehouseStocks[Number(whId)] === undefined ? '...' : available) : '-'}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap ${statusClass}`}>
                                {statusLabel}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                
                {/* Insufficient Stock Warning Alert */}
                {!checkingStock && approveReqItems.some(item => {
                  const whId = allocatedWarehouses[item.id];
                  if (!whId) return false;
                  const available = allWarehouseStocks[Number(whId)]?.[item.item_id] ?? 0;
                  return available < parseFloat(item.quantity);
                }) && (
                  <div className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                    isDark ? 'bg-amber-955/20 border-amber-900/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}>
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Insufficient Stock Warning</p>
                      <p className="mt-0.5 opacity-90">One or more items do not have enough stock in their assigned warehouses. You can still approve, but availability should be managed.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Agent Details */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Assign Distribution Agent
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400">Agent Name</label>
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-700' : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400">NIC Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 19920812345V"
                      value={agentNic}
                      onChange={(e) => setAgentNic(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-700' : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-400">Vehicle Number</label>
                    <input
                      type="text"
                      placeholder="e.g. WP WP-5432"
                      value={agentVehicle}
                      onChange={(e) => setAgentVehicle(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                        isDark ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-700' : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    />
                  </div>
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className={`p-4 px-6 border-t flex justify-end gap-3 ${
              isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-100 bg-slate-50/50'
            }`}>
              <button 
                onClick={() => setIsApproveFormOpen(false)}
                className={`px-4 py-2 border rounded-xl text-sm font-semibold transition-colors active:scale-95 ${
                  isDark ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                Cancel
              </button>
              <button 
                onClick={submitApproval}
                disabled={checkingStock || approving || approveReqItems.some(item => !allocatedWarehouses[item.id]) || !agentName.trim() || !agentNic.trim() || !agentVehicle.trim()}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:hover:bg-emerald-600 disabled:cursor-not-allowed text-white rounded-xl text-sm font-semibold active:scale-95 transition-all shadow-md shadow-emerald-500/10"
              >
                {approving ? (
                  <>
                    <div className="h-4 w-4 border-2 border-slate-200 border-t-white rounded-full animate-spin"></div>
                    <span>Approving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle size={16} />
                    <span>Confirm Approval & Assign</span>
                  </>
                )}
              </button>
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
};

export default DemandRequestList;


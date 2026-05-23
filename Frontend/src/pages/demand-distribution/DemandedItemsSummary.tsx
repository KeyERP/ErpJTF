import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { demandDistributionService } from '../../services/demandDistributionService';
import { 
  ArrowLeft, 
  Search, 
  Filter, 
  Package, 
  Users, 
  FileText, 
  Calendar, 
  CheckCircle, 
  Clock, 
  Truck, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle,
  Hash,
  Activity,
  Layers,
  Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

interface DemandedItem {
  request_item_id: number;
  request_id: number;
  quantity: number;
  request_number: string;
  request_date: string;
  status: string;
  user_id: number;
  user_name: string;
  stock_number: string;
  item_description: string;
  uom: string;
}

interface RequestGroup {
  request_id: number;
  request_number: string;
  request_date: string;
  user_name: string;
  status: string;
  items: DemandedItem[];
}

interface UserItemBreakdown {
  request_number: string;
  request_date: string;
  status: string;
  quantity: number;
}

interface UserItemSummary {
  stock_number: string;
  item_description: string;
  uom: string;
  total_quantity: number;
  breakdown: UserItemBreakdown[];
}

interface UserGroup {
  user_name: string;
  items: UserItemSummary[];
  total_items_count: number;
  total_qty_sum: number;
}

const DemandedItemsSummary: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rawData, setRawData] = useState<DemandedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'request' | 'customer'>('request');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  
  // Accordion state maps
  const [expandedRequests, setExpandedRequests] = useState<{ [key: number]: boolean }>({});
  const [expandedUsers, setExpandedUsers] = useState<{ [key: string]: boolean }>({});
  const [expandedUserItems, setExpandedUserItems] = useState<{ [key: string]: boolean }>({}); // customerName-stockNumber -> expanded

  useEffect(() => {
    fetchItemsSummary();
  }, []);

  const fetchItemsSummary = async () => {
    setLoading(true);
    try {
      const response = await demandDistributionService.getItemsSummary();
      if (response.success) {
        setRawData(response.data || []);
      } else {
        toast.error(response.message || 'Failed to load demanded items');
      }
    } catch (error) {
      console.error('Error fetching demanded items summary:', error);
      toast.error('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  // Status styling helpers
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Approved': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Delivered': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Rejected': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Pending': return <Clock size={12} />;
      case 'Approved': return <CheckCircle size={12} />;
      case 'Delivered': return <Truck size={12} />;
      default: return null;
    }
  };

  // Filter raw data based on search and status filters
  const filteredData = rawData.filter(item => {
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    const matchesSearch = 
      item.request_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.stock_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.item_description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Calculate statistics from filtered data
  const totalQty = filteredData.reduce((acc, curr) => acc + curr.quantity, 0);
  const uniqueItems = new Set(filteredData.map(i => i.stock_number)).size;
  const activeRequestsCount = new Set(filteredData.map(i => i.request_id)).size;
  const uniqueUsersCount = new Set(filteredData.map(i => i.user_id)).size;

  // Process data for Request-Wise view
  const getRequestGroups = (): RequestGroup[] => {
    const map: { [key: number]: RequestGroup } = {};
    filteredData.forEach(item => {
      if (!map[item.request_id]) {
        map[item.request_id] = {
          request_id: item.request_id,
          request_number: item.request_number,
          request_date: item.request_date,
          user_name: item.user_name,
          status: item.status,
          items: []
        };
      }
      map[item.request_id].items.push(item);
    });
    return Object.values(map);
  };

  // Process data for Customer-Wise view
  const getUserGroups = (): UserGroup[] => {
    const map: { [key: string]: UserGroup } = {};
    filteredData.forEach(item => {
      if (!map[item.user_name]) {
        map[item.user_name] = {
          user_name: item.user_name,
          items: [],
          total_items_count: 0,
          total_qty_sum: 0
        };
      }
      
      const userGroup = map[item.user_name];
      userGroup.total_qty_sum += item.quantity;
      
      let existingItem = userGroup.items.find(i => i.stock_number === item.stock_number);
      if (!existingItem) {
        existingItem = {
          stock_number: item.stock_number,
          item_description: item.item_description,
          uom: item.uom,
          total_quantity: 0,
          breakdown: []
        };
        userGroup.items.push(existingItem);
        userGroup.total_items_count += 1;
      }
      existingItem.total_quantity += item.quantity;
      existingItem.breakdown.push({
        request_number: item.request_number,
        request_date: item.request_date,
        status: item.status,
        quantity: item.quantity
      });
    });
    return Object.values(map);
  };

  // Accordion toggle triggers
  const toggleRequest = (id: number) => {
    setExpandedRequests(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleUser = (userName: string) => {
    setExpandedUsers(prev => ({ ...prev, [userName]: !prev[userName] }));
  };

  const toggleUserItem = (userName: string, stockNumber: string) => {
    const key = `${userName}-${stockNumber}`;
    setExpandedUserItems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/demand-distribution/requests')}
            className="p-2.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 rounded-xl transition-all border border-slate-200 bg-white shadow-sm"
            title="Back to Requests"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Demanded Items Summary</h1>
              <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border border-indigo-200">
                <Sparkles size={10} />
                Live Overview
              </span>
            </div>
            <p className="text-slate-500 mt-1 text-sm">Aggregated view of requested stock items categorized request-wise and customer/user-wise.</p>
          </div>
        </div>
        
        <button 
          onClick={fetchItemsSummary}
          className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl transition-all duration-200 shadow-sm active:scale-95 font-semibold text-sm self-start md:self-auto"
        >
          <RefreshCw size={16} className={`${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Statistics dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-indigo-300 transition-colors">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <Package size={24} />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Total Demanded Qty</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{totalQty}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-indigo-900 pointer-events-none group-hover:scale-110 transition-transform">
            <Package size={96} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-blue-300 transition-colors">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Layers size={24} />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Unique Items</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{uniqueItems}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-blue-900 pointer-events-none group-hover:scale-110 transition-transform">
            <Layers size={96} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-emerald-300 transition-colors">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <FileText size={24} />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Demanded Requests</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{activeRequestsCount}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-emerald-900 pointer-events-none group-hover:scale-110 transition-transform">
            <FileText size={96} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 relative overflow-hidden group hover:border-violet-300 transition-colors">
          <div className="p-3 bg-violet-50 text-violet-600 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Users / Clients</p>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{uniqueUsersCount}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-violet-900 pointer-events-none group-hover:scale-110 transition-transform">
            <Users size={96} />
          </div>
        </div>
      </div>

      {/* Main Filter & Tab Area */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Controls Header */}
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50/50">
          {/* Custom animated switcher tab */}
          <div className="flex bg-slate-200/70 p-1 rounded-xl w-full md:w-auto relative">
            <button
              onClick={() => setActiveTab('request')}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 w-1/2 md:w-auto ${
                activeTab === 'request'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText size={16} />
              <span>Request-Wise</span>
            </button>
            <button
              onClick={() => setActiveTab('customer')}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 w-1/2 md:w-auto ${
                activeTab === 'customer'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users size={16} />
              <span>Customer/User-Wise</span>
            </button>
          </div>

          {/* Filtering and search inputs */}
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search items, requests, customers..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium"
              />
            </div>

            {/* Status Dropdown */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-44 pl-3 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-semibold text-slate-700 cursor-pointer appearance-none"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Delivered">Delivered</option>
                <option value="Rejected">Rejected</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                <ChevronDown size={16} />
              </div>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {loading ? (
            <div className="py-24 text-center flex flex-col items-center justify-center space-y-4">
              <div className="h-10 w-10 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
              <p className="text-slate-500 text-sm font-semibold">Aggregating demand database statistics...</p>
            </div>
          ) : filteredData.length === 0 ? (
            <div className="text-center py-20 bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center p-6">
              <AlertCircle className="text-slate-300 mb-3" size={48} />
              <h3 className="text-base font-bold text-slate-800">No Demanded Items Found</h3>
              <p className="text-slate-400 text-sm mt-1 max-w-md">There are no records matching your active filters. Try refining your search query or choosing another status category.</p>
            </div>
          ) : activeTab === 'request' ? (
            // ==========================================
            // REQUEST-WISE TAB CONTENT
            // ==========================================
            <div className="space-y-4">
              {getRequestGroups().map((group) => {
                const isExpanded = expandedRequests[group.request_id] ?? true; // expanded by default
                return (
                  <div key={group.request_id} className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow transition-all bg-white">
                    {/* Request Header */}
                    <div 
                      onClick={() => toggleRequest(group.request_id)}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 px-5 gap-3 cursor-pointer select-none transition-all duration-200 ${
                        isExpanded ? 'bg-slate-50 border-b border-slate-200' : 'hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                          <Hash size={16} />
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 text-base">{group.request_number}</span>
                          <span className="text-slate-400 text-xs mx-2">|</span>
                          <span className="text-slate-500 font-semibold text-sm">{group.user_name}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(group.status)}`}>
                          {getStatusIcon(group.status)}
                          {group.status}
                        </span>
                        
                        <div className="text-slate-400 text-xs font-semibold flex items-center gap-1.5 bg-slate-200/50 px-2.5 py-1 rounded-lg">
                          <Calendar size={13} />
                          <span>{new Date(group.request_date).toLocaleDateString()}</span>
                        </div>

                        <div className="text-slate-400 font-semibold text-xs border border-slate-200 px-2 py-1 rounded-lg bg-white">
                          {group.items.length} {group.items.length === 1 ? 'Item' : 'Items'}
                        </div>

                        <div className="p-1 rounded text-slate-400 hover:text-slate-700">
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </div>
                      </div>
                    </div>

                    {/* Table contents */}
                    {isExpanded && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200/75">
                              <th className="px-6 py-3.5">Stock No</th>
                              <th className="px-6 py-3.5">Item Description</th>
                              <th className="px-6 py-3.5">UOM</th>
                              <th className="px-6 py-3.5 text-right">Requested Qty</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700 text-sm">
                            {group.items.map((item) => (
                              <tr key={item.request_item_id} className="hover:bg-slate-50/40 transition-colors">
                                <td className="px-6 py-3.5 font-bold text-slate-900 font-mono tracking-tight">{item.stock_number}</td>
                                <td className="px-6 py-3.5 font-medium text-slate-600">{item.item_description}</td>
                                <td className="px-6 py-3.5 text-slate-500 font-semibold">
                                  <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200/50 text-xs uppercase">{item.uom || 'N/A'}</span>
                                </td>
                                <td className="px-6 py-3.5 text-right font-extrabold text-slate-900 pr-10">{item.quantity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            // ==========================================
            // CUSTOMER/USER-WISE TAB CONTENT
            // ==========================================
            <div className="space-y-4">
              {getUserGroups().map((group) => {
                const isExpanded = expandedUsers[group.user_name] ?? true; // expanded by default
                return (
                  <div key={group.user_name} className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow transition-all bg-white">
                    {/* User Header */}
                    <div 
                      onClick={() => toggleUser(group.user_name)}
                      className={`flex items-center justify-between p-4 px-5 cursor-pointer select-none transition-all duration-200 ${
                        isExpanded ? 'bg-slate-50 border-b border-slate-200' : 'hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                          <Users size={16} />
                        </div>
                        <span className="font-extrabold text-slate-900 text-base">{group.user_name}</span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-xs font-semibold text-slate-500 bg-indigo-50/50 text-indigo-700 px-3 py-1 rounded-xl border border-indigo-100 flex items-center gap-1.5">
                          <Package size={13} />
                          <span>{group.total_items_count} Unique {group.total_items_count === 1 ? 'Item' : 'Items'}</span>
                        </div>

                        <div className="text-xs font-semibold text-slate-500 bg-emerald-50/50 text-emerald-700 px-3 py-1 rounded-xl border border-emerald-100 flex items-center gap-1.5">
                          <Activity size={13} />
                          <span>Accumulated Qty: <strong className="font-bold">{group.total_qty_sum}</strong></span>
                        </div>

                        <div className="p-1 rounded text-slate-400 hover:text-slate-700">
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </div>
                      </div>
                    </div>

                    {/* Table contents */}
                    {isExpanded && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200/75">
                              <th className="w-8"></th>
                              <th className="px-6 py-3.5">Stock No</th>
                              <th className="px-6 py-3.5">Item Description</th>
                              <th className="px-6 py-3.5">UOM</th>
                              <th className="px-6 py-3.5 text-right">Total Requested</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700 text-sm">
                            {group.items.map((summary) => {
                              const isItemExpanded = expandedUserItems[`${group.user_name}-${summary.stock_number}`] ?? false;
                              return (
                                <React.Fragment key={summary.stock_number}>
                                  {/* Item Summarized Row */}
                                  <tr className="hover:bg-slate-50/30 transition-colors">
                                    <td className="pl-4 py-3.5">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleUserItem(group.user_name, summary.stock_number);
                                        }}
                                        className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100/80 transition-all"
                                        title={isItemExpanded ? "Hide request breakdown" : "View request breakdown"}
                                      >
                                        {isItemExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                      </button>
                                    </td>
                                    <td className="px-6 py-3.5 font-bold text-slate-900 font-mono tracking-tight">{summary.stock_number}</td>
                                    <td className="px-6 py-3.5 font-medium text-slate-600">{summary.item_description}</td>
                                    <td className="px-6 py-3.5 text-slate-500 font-semibold">
                                      <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200/50 text-xs uppercase">{summary.uom || 'N/A'}</span>
                                    </td>
                                    <td className="px-6 py-3.5 text-right pr-10">
                                      <span className="bg-indigo-50 text-indigo-700 border border-indigo-100 font-extrabold px-3 py-1 rounded-lg text-sm">{summary.total_quantity}</span>
                                    </td>
                                  </tr>

                                  {/* Expandable Breakdown Row */}
                                  {isItemExpanded && (
                                    <tr>
                                      <td colSpan={5} className="bg-slate-50/50 p-4 px-12 border-t border-b border-slate-100/50">
                                        <div className="rounded-xl border border-slate-200/80 overflow-hidden bg-white shadow-inner">
                                          <div className="bg-slate-50/80 p-2.5 px-4 font-bold text-xs text-slate-500 border-b border-slate-200 flex items-center gap-2">
                                            <ShoppingBag size={14} className="text-indigo-500" />
                                            <span>Request breakdown for {summary.stock_number}</span>
                                          </div>
                                          <table className="w-full text-xs text-left">
                                            <thead>
                                              <tr className="bg-slate-50/20 text-slate-400 font-semibold border-b border-slate-100 uppercase tracking-wider">
                                                <th className="px-4 py-2">Request #</th>
                                                <th className="px-4 py-2">Request Date</th>
                                                <th className="px-4 py-2">Status</th>
                                                <th className="px-4 py-2 text-right">Quantity</th>
                                              </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                              {summary.breakdown.map((row, rIdx) => (
                                                <tr key={rIdx} className="hover:bg-slate-50/50">
                                                  <td className="px-4 py-2.5 font-bold text-slate-800">{row.request_number}</td>
                                                  <td className="px-4 py-2.5 text-slate-500 font-semibold">{new Date(row.request_date).toLocaleDateString()}</td>
                                                  <td className="px-4 py-2.5">
                                                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(row.status)}`}>
                                                      {row.status}
                                                    </span>
                                                  </td>
                                                  <td className="px-4 py-2.5 text-right font-extrabold text-slate-900 pr-6">{row.quantity}</td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DemandedItemsSummary;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { demandDistributionService } from '../../services/demandDistributionService';
import { useTheme } from '../../contexts/ThemeContext';
import { 
  ArrowLeft, 
  Search, 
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
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import toast from 'react-hot-toast';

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
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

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
        // Map quantity values to numbers to prevent string concatenation
        const processed = (response.data || []).map((item: any) => ({
          ...item,
          quantity: Number(item.quantity) || 0
        }));
        setRawData(processed);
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
    if (isDark) {
      switch (status) {
        case 'Pending': return 'bg-amber-950/40 text-amber-400 border-amber-900/50';
        case 'Approved': return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/50';
        case 'Delivered': return 'bg-blue-950/40 text-blue-400 border-blue-900/50';
        case 'Rejected': return 'bg-rose-950/40 text-rose-400 border-rose-900/50';
        default: return 'bg-slate-900 text-slate-400 border-slate-800';
      }
    }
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
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/demand-distribution/requests')}
            className={`p-2.5 rounded-xl transition-all border shadow-sm ${
              isDark 
                ? 'text-slate-400 bg-slate-900 border-slate-800 hover:bg-slate-800 hover:text-white' 
                : 'text-slate-500 bg-white border-slate-200 hover:bg-slate-100 hover:text-slate-900'
            }`}
            title="Back to Requests"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>Demanded Items Summary</h1>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 border ${
                isDark 
                  ? 'bg-indigo-950/40 text-indigo-400 border-indigo-900/50' 
                  : 'bg-indigo-100 text-indigo-800 border-indigo-200'
              }`}>
                <Sparkles size={10} />
                Live Overview
              </span>
            </div>
            <p className={`mt-1 text-sm ${theme.textSecondary}`}>Aggregated view of requested stock items categorized request-wise and customer/user-wise.</p>
          </div>
        </div>
        
        <button 
          onClick={fetchItemsSummary}
          className={`flex items-center gap-2 border px-4 py-2.5 rounded-xl transition-all duration-200 shadow-sm active:scale-95 font-semibold text-sm self-start md:self-auto ${
            isDark 
              ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800' 
              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          <RefreshCw size={16} className={`${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Statistics dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 relative overflow-hidden group transition-colors ${
          isDark ? 'bg-slate-900 border-slate-800 hover:border-indigo-500/50' : 'bg-white border-slate-200 hover:border-indigo-300'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-indigo-950/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
          }`}>
            <Package size={24} />
          </div>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Total Demanded Qty</p>
            <p className={`text-2xl font-black mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>{totalQty.toFixed(2)}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-indigo-900 pointer-events-none group-hover:scale-110 transition-transform">
            <Package size={96} />
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 relative overflow-hidden group transition-colors ${
          isDark ? 'bg-slate-900 border-slate-800 hover:border-blue-500/50' : 'bg-white border-slate-200 hover:border-blue-300'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-blue-950/20 text-blue-400' : 'bg-blue-50 text-blue-600'
          }`}>
            <Layers size={24} />
          </div>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Unique Items</p>
            <p className={`text-2xl font-black mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>{uniqueItems}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-blue-900 pointer-events-none group-hover:scale-110 transition-transform">
            <Layers size={96} />
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 relative overflow-hidden group transition-colors ${
          isDark ? 'bg-slate-900 border-slate-800 hover:border-emerald-500/50' : 'bg-white border-slate-200 hover:border-emerald-300'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-emerald-950/20 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
          }`}>
            <FileText size={24} />
          </div>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Demanded Requests</p>
            <p className={`text-2xl font-black mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>{activeRequestsCount}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-emerald-900 pointer-events-none group-hover:scale-110 transition-transform">
            <FileText size={96} />
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 relative overflow-hidden group transition-colors ${
          isDark ? 'bg-slate-900 border-slate-800 hover:border-violet-500/50' : 'bg-white border-slate-200 hover:border-violet-300'
        }`}>
          <div className={`p-3 rounded-xl ${
            isDark ? 'bg-violet-950/20 text-violet-400' : 'bg-violet-50 text-violet-600'
          }`}>
            <Users size={24} />
          </div>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Active Clients</p>
            <p className={`text-2xl font-black mt-0.5 ${isDark ? 'text-white' : 'text-slate-900'}`}>{uniqueUsersCount}</p>
          </div>
          <div className="absolute right-0 bottom-0 opacity-[0.03] text-violet-900 pointer-events-none group-hover:scale-110 transition-transform">
            <Users size={96} />
          </div>
        </div>
      </div>

      {/* Main Filter & Tab Area */}
      <div className={`rounded-2xl border shadow-sm overflow-hidden ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        {/* Controls Header */}
        <div className={`p-5 border-b flex flex-col md:flex-row gap-4 items-center justify-between ${
          isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'
        }`}>
          {/* Custom animated switcher tab */}
          <div className={`flex p-1 rounded-xl w-full md:w-auto relative ${
            isDark ? 'bg-slate-950/70' : 'bg-slate-200/70'
          }`}>
            <button
              onClick={() => setActiveTab('request')}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 w-1/2 md:w-auto ${
                activeTab === 'request'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <FileText size={16} />
              <span>Request-Wise</span>
            </button>
            <button
              onClick={() => setActiveTab('customer')}
              className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 w-1/2 md:w-auto ${
                activeTab === 'customer'
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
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
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium border ${
                  isDark 
                    ? 'bg-slate-950 border-slate-805 text-white placeholder-slate-500' 
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              />
            </div>

            {/* Status Dropdown */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`w-full sm:w-44 pl-3 pr-8 py-2.5 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-semibold cursor-pointer appearance-none ${
                  isDark ? 'bg-slate-950 border-slate-805 text-white' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="All" className={isDark ? 'bg-slate-900' : ''}>All Statuses</option>
                <option value="Pending" className={isDark ? 'bg-slate-900' : ''}>Pending</option>
                <option value="Approved" className={isDark ? 'bg-slate-900' : ''}>Approved</option>
                <option value="Delivered" className={isDark ? 'bg-slate-900' : ''}>Delivered</option>
                <option value="Rejected" className={isDark ? 'bg-slate-900' : ''}>Rejected</option>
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
            <div className={`text-center py-20 rounded-2xl border border-dashed flex flex-col items-center justify-center p-6 ${
              isDark ? 'bg-slate-950 border-slate-805' : 'bg-slate-50 border-slate-200'
            }`}>
              <AlertCircle className="text-slate-300 mb-3" size={48} />
              <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>No Demanded Items Found</h3>
              <p className={`text-sm mt-1 max-w-md ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                There are no records matching your active filters. Try refining your search query or choosing another status category.
              </p>
            </div>
          ) : activeTab === 'request' ? (
            // ==========================================
            // REQUEST-WISE TAB CONTENT
            // ==========================================
            <div className="space-y-4">
              {getRequestGroups().map((group) => {
                const isExpanded = expandedRequests[group.request_id] ?? true; // expanded by default
                return (
                  <div key={group.request_id} className={`border rounded-2xl overflow-hidden shadow-sm hover:shadow transition-all ${
                    isDark ? 'bg-slate-900 border-slate-805' : 'bg-white border-slate-200'
                  }`}>
                    {/* Request Header */}
                    <div 
                      onClick={() => toggleRequest(group.request_id)}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 px-5 gap-3 cursor-pointer select-none transition-all duration-200 ${
                        isExpanded 
                          ? (isDark ? 'bg-slate-950/40 border-b border-slate-800' : 'bg-slate-50 border-b border-slate-200') 
                          : (isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/50')
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          isDark ? 'bg-indigo-950/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
                        }`}>
                          <Hash size={16} />
                        </div>
                        <div>
                          <span className={`font-extrabold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{group.request_number}</span>
                          <span className={`text-xs mx-2 ${isDark ? 'text-slate-700' : 'text-slate-400'}`}>|</span>
                          <span className={`font-semibold text-sm ${isDark ? 'text-slate-350' : 'text-slate-500'}`}>{group.user_name}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(group.status)}`}>
                          {getStatusIcon(group.status)}
                          {group.status}
                        </span>
                        
                        <div className={`text-xs font-semibold flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${
                          isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-200/50 text-slate-400'
                        }`}>
                          <Calendar size={13} />
                          <span>{new Date(group.request_date).toLocaleDateString()}</span>
                        </div>

                        <div className={`font-semibold text-xs border px-2 py-1 rounded-lg ${
                          isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'
                        }`}>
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
                            <tr className={`text-[10px] font-bold uppercase tracking-wider border-b ${
                              isDark ? 'bg-slate-950/20 text-slate-500 border-slate-800' : 'bg-slate-50/50 text-slate-400 border-slate-200/75'
                            }`}>
                              <th className="px-6 py-3.5">Stock No</th>
                              <th className="px-6 py-3.5">Item Description</th>
                              <th className="px-6 py-3.5">UOM</th>
                              <th className="px-6 py-3.5 text-right">Requested Qty</th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y text-sm ${isDark ? 'divide-slate-800 text-slate-300' : 'divide-slate-100 text-slate-700'}`}>
                            {group.items.map((item) => (
                              <tr key={item.request_item_id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/40'}`}>
                                <td className={`px-6 py-3.5 font-bold font-mono tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.stock_number}</td>
                                <td className={`px-6 py-3.5 font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.item_description}</td>
                                <td className="px-6 py-3.5 text-slate-500 font-semibold">
                                  <span className={`px-2 py-0.5 rounded border text-xs uppercase ${
                                    isDark ? 'bg-slate-950 border-slate-800 text-slate-450' : 'bg-slate-100 border-slate-200/50 text-slate-500'
                                  }`}>{item.uom || 'N/A'}</span>
                                </td>
                                <td className={`px-6 py-3.5 text-right font-extrabold pr-10 ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity.toFixed(2)}</td>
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
                  <div key={group.user_name} className={`border rounded-2xl overflow-hidden shadow-sm hover:shadow transition-all ${
                    isDark ? 'bg-slate-900 border-slate-805' : 'bg-white border-slate-200'
                  }`}>
                    {/* User Header */}
                    <div 
                      onClick={() => toggleUser(group.user_name)}
                      className={`flex items-center justify-between p-4 px-5 cursor-pointer select-none transition-all duration-200 ${
                        isExpanded 
                          ? (isDark ? 'bg-slate-950/40 border-b border-slate-800' : 'bg-slate-50 border-b border-slate-200') 
                          : (isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/50')
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          isDark ? 'bg-indigo-950/20 text-indigo-400' : 'bg-indigo-50 text-indigo-600'
                        }`}>
                          <Users size={16} />
                        </div>
                        <span className={`font-extrabold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>{group.user_name}</span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className={`text-xs font-semibold px-3 py-1 rounded-xl border flex items-center gap-1.5 ${
                          isDark 
                            ? 'bg-indigo-950/20 text-indigo-400 border-indigo-950' 
                            : 'bg-indigo-50/50 text-indigo-700 border-indigo-100'
                        }`}>
                          <Package size={13} />
                          <span>{group.total_items_count} Unique {group.total_items_count === 1 ? 'Item' : 'Items'}</span>
                        </div>

                        <div className={`text-xs font-semibold px-3 py-1 rounded-xl border flex items-center gap-1.5 ${
                          isDark 
                            ? 'bg-emerald-950/20 text-emerald-400 border-emerald-950' 
                            : 'bg-emerald-50/50 text-emerald-700 border-emerald-100'
                        }`}>
                          <Activity size={13} />
                          <span>Accumulated Qty: <strong className="font-bold">{group.total_qty_sum.toFixed(2)}</strong></span>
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
                            <tr className={`text-[10px] font-bold uppercase tracking-wider border-b ${
                              isDark ? 'bg-slate-950/20 text-slate-500 border-slate-800' : 'bg-slate-50/50 text-slate-400 border-slate-200/75'
                            }`}>
                              <th className="w-8"></th>
                              <th className="px-6 py-3.5">Stock No</th>
                              <th className="px-6 py-3.5">Item Description</th>
                              <th className="px-6 py-3.5">UOM</th>
                              <th className="px-6 py-3.5 text-right">Total Requested</th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y text-sm ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                            {group.items.map((summary) => {
                              const isItemExpanded = expandedUserItems[`${group.user_name}-${summary.stock_number}`] ?? false;
                              return (
                                <React.Fragment key={summary.stock_number}>
                                  {/* Item Summarized Row */}
                                  <tr className={`transition-colors ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/30'}`}>
                                    <td className="pl-4 py-3.5">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleUserItem(group.user_name, summary.stock_number);
                                        }}
                                        className={`p-1 rounded-lg transition-all ${
                                          isDark ? 'text-slate-500 hover:text-slate-300 hover:bg-slate-800' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/80'
                                        }`}
                                        title={isItemExpanded ? "Hide request breakdown" : "View request breakdown"}
                                      >
                                        {isItemExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                      </button>
                                    </td>
                                    <td className={`px-6 py-3.5 font-bold font-mono tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{summary.stock_number}</td>
                                    <td className={`px-6 py-3.5 font-medium ${isDark ? 'text-slate-350' : 'text-slate-600'}`}>{summary.item_description}</td>
                                    <td className="px-6 py-3.5 text-slate-500 font-semibold">
                                      <span className={`px-2 py-0.5 rounded border text-xs uppercase ${
                                        isDark ? 'bg-slate-950 border-slate-800 text-slate-450' : 'bg-slate-100 border-slate-200/50 text-slate-500'
                                      }`}>{summary.uom || 'N/A'}</span>
                                    </td>
                                    <td className="px-6 py-3.5 text-right pr-10">
                                      <span className={`border font-extrabold px-3 py-1 rounded-lg text-sm ${
                                        isDark ? 'bg-indigo-950/20 text-indigo-400 border-indigo-900/40' : 'bg-indigo-50 text-indigo-700 border-indigo-100'
                                      }`}>{summary.total_quantity.toFixed(2)}</span>
                                    </td>
                                  </tr>

                                  {/* Expandable Breakdown Row */}
                                  {isItemExpanded && (
                                    <tr>
                                      <td colSpan={5} className={`p-4 px-12 border-t border-b ${
                                        isDark ? 'bg-slate-950/20 border-slate-800/50' : 'bg-slate-50/50 border-slate-100/50'
                                      }`}>
                                        <div className={`rounded-xl border overflow-hidden shadow-inner ${
                                          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
                                        }`}>
                                          <div className={`p-2.5 px-4 font-bold text-xs border-b flex items-center gap-2 ${
                                            isDark ? 'bg-slate-950/50 text-slate-400 border-slate-800' : 'bg-slate-50/80 text-slate-500 border-slate-200'
                                          }`}>
                                            <ShoppingBag size={14} className="text-indigo-500" />
                                            <span>Request breakdown for {summary.stock_number}</span>
                                          </div>
                                          <table className="w-full text-xs text-left">
                                            <thead>
                                              <tr className={`font-semibold border-b uppercase tracking-wider ${
                                                isDark ? 'bg-slate-950/40 text-slate-555 border-slate-800' : 'bg-slate-50/20 text-slate-400 border-slate-100'
                                              }`}>
                                                <th className="px-4 py-2">Request #</th>
                                                <th className="px-4 py-2">Request Date</th>
                                                <th className="px-4 py-2">Status</th>
                                                <th className="px-4 py-2 text-right">Quantity</th>
                                              </tr>
                                            </thead>
                                            <tbody className={`divide-y ${isDark ? 'divide-slate-850' : 'divide-slate-100'}`}>
                                              {summary.breakdown.map((row, rIdx) => (
                                                <tr key={rIdx} className={isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/50'}>
                                                  <td className={`px-4 py-2.5 font-bold ${isDark ? 'text-white' : 'text-slate-800'}`}>{row.request_number}</td>
                                                  <td className={`px-4 py-2.5 font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{new Date(row.request_date).toLocaleDateString()}</td>
                                                  <td className="px-4 py-2.5">
                                                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusColor(row.status)}`}>
                                                      {row.status}
                                                    </span>
                                                  </td>
                                                  <td className={`px-4 py-2.5 text-right font-extrabold pr-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>{row.quantity.toFixed(2)}</td>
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


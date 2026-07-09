import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { demandForecastService } from '../../services/demandForecastService';
import { useTheme } from '../../contexts/ThemeContext';
import { 
  Package, 
  Plus, 
  CheckCircle, 
  Clock, 
  Truck, 
  Eye,
  Search,
  Filter,
  ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';

const ForecastEntry: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await demandForecastService.getRequests();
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
      case 'Pending': return <Clock size={14} />;
      case 'Approved': return <CheckCircle size={14} />;
      case 'Delivered': return <Truck size={14} />;
      default: return null;
    }
  };

  const filteredRequests = requests.filter(req => 
    req.request_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
    req.user_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`p-6 min-h-screen ${theme.mainBg} ${theme.textPrimary}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Forecast Entry</h1>
          <p className="text-slate-500 mt-1 text-sm">View and manage generated demand forecast requests.</p>
        </div>
        <button 
          onClick={() => navigate('/demand-forecasting/entry/new')}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-medium"
        >
          <Plus size={20} />
          <span>New Forecast Entry</span>
        </button>
      </div>

      <div className={`rounded-2xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-slate-200 shadow-sm'} overflow-hidden`}>
        <div className={`p-5 border-b ${isDark ? 'border-gray-700 bg-gray-800/50' : 'border-slate-100 bg-slate-50/50'} flex flex-col sm:flex-row gap-4 items-center justify-between`}>
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by Request # or User..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-4 py-2 border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${
                isDark ? 'bg-gray-900 border-gray-600 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${isDark ? 'bg-gray-900/50 text-gray-400 border-gray-700' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                <th className="px-6 py-4">Request #</th>
                <th className="px-6 py-4">Requested By</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-gray-700' : 'divide-slate-100'}`}>
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-4">
                      <div className={`h-4 rounded w-full ${isDark ? 'bg-gray-700' : 'bg-slate-100'}`}></div>
                    </td>
                  </tr>
                ))
              ) : filteredRequests.length > 0 ? (
                filteredRequests.map((req) => (
                  <tr key={req.id} className={`transition-colors ${isDark ? 'hover:bg-gray-700/50' : 'hover:bg-slate-50/50'}`}>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => {
                          if (req.status === 'Pending') {
                            navigate('/demand-forecasting/approvals');
                          } else if (req.status === 'Approved') {
                            if (req.approved_request_type === 'Raw Material') {
                              navigate('/production/material-requests');
                            } else {
                              navigate('/srm/pos');
                            }
                          }
                        }}
                        className="font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1 group"
                      >
                        {req.request_number}
                        <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                      </button>
                    </td>
                    <td className="px-6 py-4 font-medium">{req.user_name}</td>
                    <td className="px-6 py-4 opacity-70">{new Date(req.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(req.status)}`}>
                        {getStatusIcon(req.status)}
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                        {req.approved_request_type ? (
                             <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                                 {req.approved_request_type}
                             </span>
                        ) : (
                            <span className="text-xs text-slate-400 italic">Not Assigned</span>
                        )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => {
                          if (req.status === 'Pending') {
                            navigate('/demand-forecasting/approvals');
                          } else if (req.status === 'Approved') {
                            if (req.approved_request_type === 'Raw Material') {
                              navigate('/production/material-requests');
                            } else {
                              navigate('/srm/pos');
                            }
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        title="View Details"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <Package className="mx-auto mb-2 opacity-20" size={48} />
                    <p>No generated requests found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ForecastEntry;


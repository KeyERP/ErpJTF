import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { demandDistributionService } from '../../services/demandDistributionService';
import { 
  Package, 
  Plus, 
  CheckCircle, 
  Clock, 
  Truck, 
  Eye,
  Search,
  Filter
} from 'lucide-react';
import toast from 'react-hot-toast';

const DemandRequestList: React.FC = () => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchRequests();
  }, []);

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

  const handleApprove = async (id: number) => {
    if (!window.confirm(`Approve and process this request?`)) return;
    try {
      const response = await demandDistributionService.approveRequest(id);
      if (response.success) {
        toast.success(`Request approved for processing`);
        fetchRequests();
      } else {
        toast.error(response.message || 'Approval failed');
      }
    } catch (error) {
      toast.error('Error approving request');
    }
  };

  const handleMarkDelivered = async (id: number) => {
    if (!window.confirm(`Mark this request as Delivered?`)) return;
    try {
      const response = await demandDistributionService.createDistribution({
        request_id: id,
        tracking_number: 'N/A',
        notes: 'Marked as delivered from request list'
      });
      if (response.success) {
        toast.success(`Request marked as Delivered`);
        fetchRequests();
      } else {
        toast.error(response.message || 'Action failed');
      }
    } catch (error) {
      toast.error('Error marking as delivered');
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
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Demand Requests</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage and monitor item demand requests across the system.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/demand-distribution/demanded-items')}
            className="flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-5 py-2.5 rounded-xl transition-all duration-200 shadow-sm active:scale-95 font-semibold"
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-2">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Pending Approval</p>
            <p className="text-2xl font-bold text-slate-900">{requests.filter(r => r.status === 'Pending').length}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Approved Requests</p>
            <p className="text-2xl font-bold text-slate-900">{requests.filter(r => r.status === 'Approved').length}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Truck size={24} />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Total Delivered</p>
            <p className="text-2xl font-bold text-slate-900">{requests.filter(r => r.status === 'Delivered').length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by ID or User..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200 rounded-lg transition-all">
              <Filter size={18} />
              <span>Filter</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-100">
                <th className="px-6 py-4">Request #</th>
                <th className="px-6 py-4">Requested By</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array(5).fill(0).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={5} className="px-6 py-4">
                      <div className="h-4 bg-slate-100 rounded w-full"></div>
                    </td>
                  </tr>
                ))
              ) : filteredRequests.length > 0 ? (
                filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-900">{req.request_number}</td>
                    <td className="px-6 py-4 text-slate-600">{req.user_name}</td>
                    <td className="px-6 py-4 text-slate-500">{new Date(req.request_date).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(req.status)}`}>
                        {getStatusIcon(req.status)}
                        {req.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          title="View Details"
                        >
                          <Eye size={18} />
                        </button>
                        {req.status === 'Pending' && (
                          <button 
                            onClick={() => handleApprove(req.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 rounded transition-all"
                            title="Approve for Processing"
                          >
                            <CheckCircle size={12} />
                            <span>Process</span>
                          </button>
                        )}
                        {req.status === 'Approved' && (
                          <button 
                            onClick={() => handleMarkDelivered(req.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 rounded transition-all"
                            title="Mark as Delivered"
                          >
                            <Truck size={12} />
                            <span>Delivered</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No requests found matching your criteria.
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

export default DemandRequestList;

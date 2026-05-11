import React, { useEffect, useState } from 'react';
import { demandDistributionService } from '../../services/demandDistributionService';
import { 
  Truck, 
  Package, 
  MapPin, 
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  Search
} from 'lucide-react';
import toast from 'react-hot-toast';

const DistributionTracking: React.FC = () => {
  const [distributions, setDistributions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [approvedRequests, setApprovedRequests] = useState<any[]>([]);
  
  // New distribution form state
  const [newDist, setNewDist] = useState({
    request_id: '',
    tracking_number: '',
    notes: ''
  });

  useEffect(() => {
    fetchDistributions();
    fetchApprovedRequests();
  }, []);

  const fetchDistributions = async () => {
    try {
      const response = await demandDistributionService.getDistributions();
      if (response.success) {
        setDistributions(response.data);
      }
    } catch (error) {
      toast.error('Failed to load distributions');
    } finally {
      setLoading(false);
    }
  };

  const fetchApprovedRequests = async () => {
    try {
      const response = await demandDistributionService.getRequests();
      if (response.success) {
        // Only show approved requests that aren't delivered yet (optional, let's just filter approved)
        setApprovedRequests(response.data.filter((r: any) => r.status === 'Approved'));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddDistribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDist.request_id) {
      toast.error('Please select a request');
      return;
    }

    try {
      const response = await demandDistributionService.createDistribution(newDist);
      if (response.success) {
        toast.success('Distribution recorded successfully');
        setShowAddModal(false);
        setNewDist({ request_id: '', tracking_number: '', notes: '' });
        fetchDistributions();
      } else {
        toast.error(response.message || 'Failed to record distribution');
      }
    } catch (error) {
      toast.error('Error recording distribution');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Delivered': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Shipped': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Processing': return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Distribution & Tracking</h1>
          <p className="text-slate-500 mt-1 text-sm">Track the delivery status of all approved demand requests.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-medium"
        >
          <Plus size={20} />
          <span>Record Delivery</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Truck size={20} className="text-indigo-600" />
            Active Shipments
          </h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search tracking..." 
              className="pl-9 pr-4 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-100">
                <th className="px-6 py-4">Tracking #</th>
                <th className="px-6 py-4">Request #</th>
                <th className="px-6 py-4">Customer/User</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date Added</th>
                <th className="px-6 py-4 text-right">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array(3).fill(0).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-full"></div></td>
                  </tr>
                ))
              ) : distributions.length > 0 ? (
                distributions.map((dist) => (
                  <tr key={dist.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-indigo-600">{dist.tracking_number || 'N/A'}</span>
                        {dist.tracking_number && <ExternalLink size={14} className="text-slate-300" />}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-900 font-medium">{dist.request_number}</td>
                    <td className="px-6 py-4 text-slate-600">{dist.user_name}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadge(dist.status)}`}>
                        <Clock size={12} />
                        {dist.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-sm">{new Date(dist.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${dist.status === 'Delivered' ? 'bg-emerald-500 w-full' : 'bg-indigo-500 w-2/3'}`}
                          ></div>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                          {dist.status === 'Delivered' ? '100%' : '65%'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <Package className="mx-auto mb-2 opacity-20" size={48} />
                    <p>No distribution records found.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-6 rounded-2xl text-white shadow-lg shadow-indigo-200">
          <Truck className="mb-4 opacity-80" size={28} />
          <p className="text-indigo-100 text-xs font-medium uppercase tracking-wider">In Transit</p>
          <p className="text-3xl font-bold mt-1">{distributions.filter(d => d.status === 'Shipped').length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <CheckCircle2 className="text-emerald-500 mb-4" size={28} />
          <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Delivered</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{distributions.filter(d => d.status === 'Delivered').length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <Clock className="text-amber-500 mb-4" size={28} />
          <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Awaiting Shipment</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{approvedRequests.length}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <MapPin className="text-rose-500 mb-4" size={28} />
          <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Total Destinations</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{new Set(distributions.map(d => d.user_name)).size}</p>
        </div>
      </div>

      {/* Add Distribution Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-6 bg-indigo-600 text-white flex justify-between items-center">
              <h3 className="text-xl font-bold">Record Delivery</h3>
              <button onClick={() => setShowAddModal(false)} className="hover:bg-white/20 p-1 rounded-lg transition-colors">
                <Plus className="rotate-45" size={24} />
              </button>
            </div>
            <form onSubmit={handleAddDistribution} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Approved Request</label>
                <select 
                  value={newDist.request_id}
                  onChange={(e) => setNewDist({...newDist, request_id: e.target.value})}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  required
                >
                  <option value="">Select an approved request...</option>
                  {approvedRequests.map(r => (
                    <option key={r.id} value={r.id}>{r.request_number} - {r.user_name}</option>
                  ))}
                </select>
                {approvedRequests.length === 0 && (
                  <p className="mt-1.5 text-xs text-amber-600 font-medium italic">No approved requests available for distribution.</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Tracking Number</label>
                <input 
                  type="text" 
                  value={newDist.tracking_number}
                  onChange={(e) => setNewDist({...newDist, tracking_number: e.target.value})}
                  placeholder="e.g. TRK-99002233"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Delivery Notes</label>
                <textarea 
                  value={newDist.notes}
                  onChange={(e) => setNewDist({...newDist, notes: e.target.value})}
                  placeholder="Add any delivery notes or carrier info..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all min-h-[80px]"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-6 py-3 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={approvedRequests.length === 0}
                  className="flex-1 px-6 py-3 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DistributionTracking;

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, FileText, Send, CheckCircle, XCircle, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '../../contexts/ThemeContext';

interface PRFDetail {
  id: number;
  pr_number: string;
  pr_date: string;
  justification: string;
  status: string;
  approval_status: string;
  items: Array<{
    id: number;
    stock_item_id: number;
    stock_number: string;
    description: string;
    quantity: number;
    uom: string;
    mrf_numbers: string;
    demand_forecast_numbers: string;
  }>;
}

const PRFView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [prf, setPrf] = useState<PRFDetail | null>(null);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [selectedSoleAgent, setSelectedSoleAgent] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPRF();
    fetchSuppliers();
  }, [id]);

  const fetchPRF = async () => {
    try {
      const response = await authenticatedFetch(`/api/procurement/prf/${id}`);
      const data = await response.json();
      if (data.success) {
        setPrf(data.data);
      } else {
        toast.error('PRF not found');
        navigate('/procurement/prf');
      }
    } catch (error) {
      toast.error('Error fetching PRF');
    } finally {
      setLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await authenticatedFetch('/api/master/suppliers');
      const data = await response.json();
      setSuppliers(Array.isArray(data) ? data : data.data || []);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const handleApprove = async (status: string) => {
    try {
      const response = await authenticatedFetch(`/api/procurement/prf/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        fetchPRF();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(`Failed to ${status} PRF`);
    }
  };

  const convertToRFQ = async () => {
    if (selectedSuppliers.length === 0) {
      toast.error('Please select at least one supplier');
      return;
    }

    try {
      const response = await authenticatedFetch(`/api/procurement/prf/${id}/convert-to-rfq`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supplier_ids: selectedSuppliers })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Successfully converted to RFQ');
        navigate('/procurement/rfq');
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to convert to RFQ');
    }
  };

  const createSoleAgentPO = async () => {
    if (!selectedSoleAgent) {
      toast.error('Please select a supplier for Sole Agent PO');
      return;
    }

    try {
      const response = await authenticatedFetch(`/api/procurement/prf/${id}/create-po`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supplier_id: selectedSoleAgent })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Successfully created PO for Sole Agent');
        navigate('/srm/purchase-orders');
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to create Sole Agent PO');
    }
  };

  const handleSupplierToggle = (supplierId: string) => {
    setSelectedSuppliers(prev => 
      prev.includes(supplierId) 
        ? prev.filter(id => id !== supplierId)
        : [...prev, supplierId]
    );
  };

  const getStatusColor = (status: string) => {
    if (isDark) {
      return status === 'Draft'
        ? 'bg-amber-950/40 text-amber-400 border-amber-900/30'
        : 'bg-blue-955/40 text-blue-400 border-blue-900/30';
    }
    return status === 'Draft'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-blue-50 text-blue-700 border-blue-200';
  };

  const getApprovalColor = (status: string) => {
    const val = status || 'Pending';
    if (isDark) {
      switch (val) {
        case 'Approved':
          return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30';
        case 'Rejected':
          return 'bg-rose-950/40 text-rose-400 border-rose-900/30';
        default:
          return 'bg-slate-900 text-slate-400 border-slate-800';
      }
    }
    switch (val) {
      case 'Approved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-250';
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-250';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className={`p-6 max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[400px] ${theme.textPrimary}`}>
        <div className="h-8 w-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-semibold">Loading PRF details...</p>
      </div>
    );
  }
  
  if (!prf) return null;

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center">
          <Link
            to="/procurement/prf"
            className={`mr-4 p-2 rounded-xl border transition-all ${
              isDark ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-850'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>PRF Details: {prf.pr_number}</h1>
        </div>
        <div className="flex gap-2 items-center">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(prf.status)}`}>
            {prf.status}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getApprovalColor(prf.approval_status)}`}>
            {prf.approval_status || 'Pending'}
          </span>
        </div>
      </div>

      {(prf.approval_status === 'Pending' || !prf.approval_status) && (
        <div className={`p-5 rounded-2xl border-l-4 border shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between ${
          isDark ? 'bg-amber-950/20 border-amber-900/40 border-l-amber-500' : 'bg-amber-50 border-amber-200 border-l-amber-500'
        }`}>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-amber-400' : 'text-amber-900'}`}>Admin Approval Required</h3>
            <p className={`text-sm ${isDark ? 'text-slate-350' : 'text-slate-650'}`}>Review the PRF before it can be converted to an RFQ or Purchase Order.</p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={() => handleApprove('Approved')}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold"
            >
              <CheckCircle className="w-4 h-4" /> Approve
            </button>
            <button
              onClick={() => handleApprove('Rejected')}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold"
            >
              <XCircle className="w-4 h-4" /> Reject
            </button>
          </div>
        </div>
      )}

      <div className={`p-6 rounded-2xl border shadow-sm ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${theme.textSecondary}`}>Date</p>
            <p className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{new Date(prf.pr_date).toLocaleDateString()}</p>
          </div>
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${theme.textSecondary}`}>Justification</p>
            <p className={`font-semibold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{prf.justification || 'N/A'}</p>
          </div>
        </div>
      </div>

      <div className={`p-6 rounded-2xl border shadow-sm ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <h2 className={`text-lg font-bold mb-4 ${theme.headingText}`}>Items to Procure</h2>
        <div className="overflow-x-auto rounded-xl border border-transparent">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${
                isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}>
                <th className="px-4 py-3">Stock No</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">MRF Refs</th>
                <th className="px-4 py-3">Demand Refs</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {prf.items.map(item => (
                <tr key={item.id} className={isDark ? 'hover:bg-slate-800/20' : 'hover:bg-slate-50/20'}>
                  <td className={`px-4 py-3 text-sm font-mono font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{item.stock_number}</td>
                  <td className={`px-4 py-3 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{item.description}</td>
                  <td className={`px-4 py-3 text-sm font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity} {item.uom}</td>
                  <td className={`px-4 py-3 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.mrf_numbers || '-'}</td>
                  <td className={`px-4 py-3 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.demand_forecast_numbers || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {prf.approval_status === 'Approved' && prf.status !== 'RFQ Created' && prf.status !== 'PO Created' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* RFQ Workflow */}
          <div className={`p-6 rounded-2xl border shadow-sm flex flex-col h-full ${
            isDark ? 'bg-indigo-950/20 border-indigo-900/40' : 'bg-blue-50 border-blue-150'
          }`}>
            <h3 className={`text-lg font-bold flex items-center mb-2 ${isDark ? 'text-indigo-400' : 'text-blue-800'}`}>
              <FileText className="w-5 h-5 mr-2" /> Convert to RFQ
            </h3>
            <p className={`text-sm mb-4 flex-1 ${isDark ? 'text-slate-350' : 'text-blue-650'}`}>Select multiple suppliers to generate an RFQ document and send them out.</p>
            
            <div className={`mb-4 max-h-40 overflow-y-auto border rounded-xl p-3 ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-blue-200'
            }`}>
              {suppliers.map(s => (
                <label key={s.id} className={`flex items-center space-x-3 p-1.5 cursor-pointer rounded-lg transition-all ${
                  isDark ? 'hover:bg-slate-900' : 'hover:bg-blue-50/50'
                }`}>
                  <input 
                    type="checkbox" 
                    checked={selectedSuppliers.includes(s.id.toString())}
                    onChange={() => handleSupplierToggle(s.id.toString())}
                    className={`h-4 w-4 rounded transition focus:ring-0 ${
                      isDark ? 'bg-slate-900 border-slate-800 text-indigo-500' : 'bg-white border-gray-300 text-blue-600'
                    }`}
                  />
                  <span className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{s.supplier_name}</span>
                </label>
              ))}
            </div>

            <button
              onClick={convertToRFQ}
              disabled={selectedSuppliers.length === 0}
              className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 text-white rounded-xl shadow-md hover:shadow-lg active:scale-95 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <Send className="w-4 h-4 mr-2" /> Create RFQ
            </button>
          </div>

          {/* Sole Agent Workflow */}
          <div className={`p-6 rounded-2xl border shadow-sm flex flex-col h-full ${
            isDark ? 'bg-purple-950/20 border-purple-900/40' : 'bg-purple-50 border-purple-150'
          }`}>
            <h3 className={`text-lg font-bold flex items-center mb-2 ${isDark ? 'text-purple-400' : 'text-purple-800'}`}>
              <ShoppingBag className="w-5 h-5 mr-2" /> Sole Agent Procurement
            </h3>
            <p className={`text-sm mb-4 flex-1 ${isDark ? 'text-slate-350' : 'text-purple-650'}`}>Skip the RFQ process and directly create a Purchase Order for a specific sole agent supplier.</p>
            
            <select
              value={selectedSoleAgent}
              onChange={(e) => setSelectedSoleAgent(e.target.value)}
              className={`border rounded-xl p-2.5 w-full mb-4 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                isDark ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-purple-300 text-gray-700'
              }`}
            >
              <option value="">-- Select Sole Agent Supplier --</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.supplier_name}</option>
              ))}
            </select>

            <button
              onClick={createSoleAgentPO}
              disabled={!selectedSoleAgent}
              className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 disabled:from-slate-700 disabled:to-slate-800 text-white rounded-xl shadow-md hover:shadow-lg active:scale-95 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <ShoppingBag className="w-4 h-4 mr-2" /> Create Direct PO
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PRFView;

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '../../contexts/ThemeContext';

interface RFQ {
  id: number;
  rfq_number: string;
  pr_number: string;
  rfq_date: string;
  supplier_count: number;
  status: string;
  approval_status: string;
}

const RFQList: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  
  const [rfqs, setRfqs] = useState<RFQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRFQs();
  }, []);

  const fetchRFQs = async () => {
    try {
      const response = await authenticatedFetch('/api/procurement/rfq');
      const data = await response.json();
      if (data.success) {
        setRfqs(data.data);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to fetch RFQs');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (isDark) {
      switch (status) {
        case 'Draft': 
          return 'bg-slate-900 text-slate-400 border-slate-800';
        case 'Sent': 
          return 'bg-blue-950/40 text-blue-400 border-blue-900/30';
        default: 
          return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30';
      }
    }
    switch (status) {
      case 'Draft': 
        return 'bg-gray-150 text-gray-750 border-gray-200';
      case 'Sent': 
        return 'bg-blue-50 text-blue-800 border-blue-200';
      default: 
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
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
          return 'bg-amber-950/40 text-amber-400 border-amber-900/30';
      }
    }
    switch (val) {
      case 'Approved': 
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Rejected': 
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default: 
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>Requests for Quotation (RFQ)</h1>
          <p className={`mt-1 text-sm ${theme.textSecondary}`}>View and evaluate vendor bids and pricing requests.</p>
        </div>
      </div>

      <div className={`rounded-2xl border shadow-sm overflow-hidden ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${
                isDark
                  ? 'bg-slate-950/40 text-slate-400 border-slate-800'
                  : 'bg-slate-50 text-slate-500 border-slate-100'
              }`}>
                <th className="px-6 py-4">RFQ Number</th>
                <th className="px-6 py-4">PRF Ref</th>
                <th className="px-6 py-4">Suppliers</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Approval</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {loading ? (
                <tr>
                  <td colSpan={7} className={`px-6 py-8 text-center ${theme.textSecondary}`}>
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <div className="h-6 w-6 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
                      <span>Loading RFQs...</span>
                    </div>
                  </td>
                </tr>
              ) : rfqs.length === 0 ? (
                <tr>
                  <td colSpan={7} className={`px-6 py-8 text-center ${theme.textSecondary}`}>No RFQs found</td>
                </tr>
              ) : (
                rfqs.map((rfq) => (
                  <tr key={rfq.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/50'}`}>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{rfq.rfq_number}</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDark ? 'text-slate-350' : 'text-slate-500'}`}>{rfq.pr_number}</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{rfq.supplier_count} Sent</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{new Date(rfq.rfq_date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs font-semibold rounded-full border ${getStatusColor(rfq.status)}`}>
                        {rfq.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs font-semibold rounded-full border ${getApprovalColor(rfq.approval_status)}`}>
                        {rfq.approval_status || 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link
                        to={`/procurement/rfq/${rfq.id}`}
                        className={`p-2 rounded-lg transition-all inline-flex items-center justify-center ${
                          isDark
                            ? 'text-slate-400 hover:text-indigo-400 hover:bg-indigo-950/30'
                            : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50'
                        }`}
                      >
                        <Eye className="w-5 h-5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RFQList;



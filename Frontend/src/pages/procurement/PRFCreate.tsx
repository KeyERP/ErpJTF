import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '../../contexts/ThemeContext';

interface PendingRequest {
  item_ref_id: number;
  source_number: string;
  source_type: string;
  stock_item_id: number;
  description: string;
  uom: string;
  quantity: number | string;
}

const PRFCreate: React.FC = () => {
  const navigate = useNavigate();
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [justification, setJustification] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchPendingRequests();
  }, []);

  const fetchPendingRequests = async () => {
    try {
      const response = await authenticatedFetch('/api/procurement/pending-requests');
      const data = await response.json();
      if (data.success) {
        setPendingRequests(data.data);
      }
    } catch (error) {
      toast.error('Failed to fetch pending requests');
    }
  };

  const toggleSelection = (idStr: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(idStr)) {
      newSelected.delete(idStr);
    } else {
      newSelected.add(idStr);
    }
    setSelectedIds(newSelected);
  };

  const getCombinedItems = () => {
    const combined = new Map<number, any>();

    Array.from(selectedIds).forEach(idStr => {
      const [type, id] = idStr.split('-');
      const req = pendingRequests.find(r => r.source_type === type && r.item_ref_id.toString() === id);
      
      if (req) {
        const existing = combined.get(req.stock_item_id);
        const qty = parseFloat(req.quantity.toString());
        
        if (existing) {
          existing.quantity += qty;
          if (req.source_type === 'MRF' && !existing.mrf_numbers.includes(req.source_number)) {
             existing.mrf_numbers.push(req.source_number);
          }
          if (req.source_type === 'DemandForecast' && !existing.demand_forecast_numbers.includes(req.source_number)) {
             existing.demand_forecast_numbers.push(req.source_number);
          }
        } else {
          combined.set(req.stock_item_id, {
            stock_item_id: req.stock_item_id,
            description: req.description,
            uom: req.uom,
            quantity: qty,
            mrf_numbers: req.source_type === 'MRF' ? [req.source_number] : [],
            demand_forecast_numbers: req.source_type === 'DemandForecast' ? [req.source_number] : []
          });
        }
      }
    });

    return Array.from(combined.values()).map(item => ({
      ...item,
      mrf_numbers: item.mrf_numbers.join(', '),
      demand_forecast_numbers: item.demand_forecast_numbers.join(', ')
    }));
  };

  const handleSubmit = async () => {
    const items = getCombinedItems();
    if (items.length === 0) {
      toast.error('Please select at least one item');
      return;
    }

    setLoading(true);
    try {
      const response = await authenticatedFetch('/api/procurement/prf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ justification, items })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('PRF created successfully');
        navigate('/procurement/prf');
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Error creating PRF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText} mb-6`}>Create Procurement Request Form</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Panel - Pending Requests */}
        <div className={`p-6 rounded-2xl border shadow-sm h-[600px] flex flex-col ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-lg font-bold mb-4 ${theme.headingText}`}>Pending Requests (MRF / Demand Forecasts)</h2>
          <div className={`overflow-y-auto flex-1 border rounded-xl ${
            isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-200 bg-slate-50/20'
          }`}>
            <table className="w-full border-collapse text-left">
              <thead className={`sticky top-0 z-10 border-b ${
                isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Select</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Item</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Qty</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {pendingRequests.map((req) => {
                  const idStr = `${req.source_type}-${req.item_ref_id}`;
                  const isChecked = selectedIds.has(idStr);
                  return (
                    <tr
                      key={idStr}
                      className={`transition-colors cursor-pointer ${
                        isChecked
                          ? isDark ? 'bg-indigo-950/20 hover:bg-indigo-950/30' : 'bg-indigo-50/50 hover:bg-indigo-50'
                          : isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/50'
                      }`}
                      onClick={() => toggleSelection(idStr)}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className={`h-4 w-4 rounded transition focus:ring-0 ${
                            isDark ? 'bg-slate-950 border-slate-800 text-indigo-500' : 'bg-white border-slate-300 text-indigo-600'
                          }`}
                        />
                      </td>
                      <td className={`px-4 py-3 text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {req.source_number} <span className={`text-xs ${isDark ? 'text-slate-450' : 'text-slate-500'}`}>({req.source_type})</span>
                      </td>
                      <td className={`px-4 py-3 text-sm ${isDark ? 'text-slate-300' : 'text-slate-650'}`}>{req.description}</td>
                      <td className={`px-4 py-3 text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{req.quantity} {req.uom}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Panel - Combined Preview */}
        <div className={`p-6 rounded-2xl border shadow-sm flex flex-col ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-lg font-bold mb-4 ${theme.headingText}`}>Combined PRF Preview</h2>
          <div className="mb-4">
            <label className={`block text-xs font-bold uppercase tracking-wider mb-2 ${theme.textSecondary}`}>Justification</label>
            <textarea
              className={`w-full rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 p-3 border focus:outline-none transition-all ${
                isDark 
                  ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-650' 
                  : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
              }`}
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Enter reason for procurement..."
            ></textarea>
          </div>

          <div className={`overflow-y-auto flex-1 border rounded-xl mb-4 ${
            isDark ? 'border-slate-800 bg-slate-950/20' : 'border-slate-200 bg-slate-50/20'
          }`}>
            <table className="w-full border-collapse text-left">
              <thead className={`sticky top-0 z-10 border-b ${
                isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'
              }`}>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Item</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Total Qty</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider">Ref (MRF/DF)</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {getCombinedItems().map((item) => (
                  <tr key={item.stock_item_id} className={isDark ? 'hover:bg-slate-800/20' : 'hover:bg-slate-50/30'}>
                    <td className={`px-4 py-3 text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{item.description}</td>
                    <td className={`px-4 py-3 text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity} {item.uom}</td>
                    <td className={`px-4 py-3 text-xs ${isDark ? 'text-slate-450' : 'text-slate-500'} space-y-0.5`}>
                      {item.mrf_numbers && <div>MRF: {item.mrf_numbers}</div>}
                      {item.demand_forecast_numbers && <div>DF: {item.demand_forecast_numbers}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3 mt-auto pt-2">
            <button
              onClick={() => navigate('/procurement/prf')}
              className={`px-5 py-2.5 border rounded-xl font-semibold transition-all duration-200 active:scale-95 ${
                isDark 
                  ? 'border-slate-800 hover:bg-slate-800 text-slate-300' 
                  : 'border-slate-200 hover:bg-slate-50 text-slate-650'
              }`}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || selectedIds.size === 0}
              className="flex items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-700 disabled:to-slate-800 !text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : 'Create PRF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PRFCreate;



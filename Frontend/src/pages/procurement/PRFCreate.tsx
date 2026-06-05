import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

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
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Create Procurement Request Form</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow h-[600px] flex flex-col">
          <h2 className="text-lg font-semibold mb-4">Pending Requests (MRF / Demand Forecasts)</h2>
          <div className="overflow-y-auto flex-1 border rounded">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Select</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {pendingRequests.map((req) => {
                  const idStr = `${req.source_type}-${req.item_ref_id}`;
                  return (
                    <tr key={idStr} className="hover:bg-gray-50 cursor-pointer" onClick={() => toggleSelection(idStr)}>
                      <td className="px-4 py-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(idStr)}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 rounded border-gray-300"
                        />
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-900 font-medium">
                        {req.source_number} <span className="text-xs text-gray-500">({req.source_type})</span>
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-500">{req.description}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{req.quantity} {req.uom}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow flex flex-col">
          <h2 className="text-lg font-semibold mb-4">Combined PRF Preview</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Justification</label>
            <textarea
              className="w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2 border"
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Enter reason for procurement..."
            ></textarea>
          </div>

          <div className="overflow-y-auto flex-1 border rounded mb-4">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Qty</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ref (MRF/DF)</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {getCombinedItems().map((item) => (
                  <tr key={item.stock_item_id}>
                    <td className="px-4 py-2 text-sm text-gray-900">{item.description}</td>
                    <td className="px-4 py-2 text-sm font-bold text-gray-900">{item.quantity} {item.uom}</td>
                    <td className="px-4 py-2 text-xs text-gray-500">
                      {item.mrf_numbers && <div>MRF: {item.mrf_numbers}</div>}
                      {item.demand_forecast_numbers && <div>DF: {item.demand_forecast_numbers}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2 mt-auto">
            <button
              onClick={() => navigate('/procurement/prf')}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || selectedIds.size === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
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

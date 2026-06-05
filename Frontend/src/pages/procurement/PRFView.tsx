import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, FileText, Send, CheckCircle, XCircle, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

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

  if (loading) return <div className="p-6">Loading...</div>;
  if (!prf) return null;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Link to="/procurement/prf" className="mr-4 text-gray-500 hover:text-gray-700">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-800">PRF Details: {prf.pr_number}</h1>
        </div>
        <div className="flex gap-2 items-center">
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${prf.status === 'Draft' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-800'}`}>
            {prf.status}
          </span>
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${prf.approval_status === 'Approved' ? 'bg-green-100 text-green-800' : prf.approval_status === 'Rejected' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
            {prf.approval_status || 'Pending'}
          </span>
        </div>
      </div>

      {(prf.approval_status === 'Pending' || !prf.approval_status) && (
        <div className="bg-white p-4 rounded-lg shadow mb-6 border-l-4 border-yellow-400 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Admin Approval Required</h3>
            <p className="text-sm text-gray-600">Review the PRF before it can be converted to an RFQ or PO.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => handleApprove('Approved')} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center">
              <CheckCircle className="w-4 h-4 mr-2" /> Approve
            </button>
            <button onClick={() => handleApprove('Rejected')} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center">
              <XCircle className="w-4 h-4 mr-2" /> Reject
            </button>
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Date</p>
            <p className="font-medium">{new Date(prf.pr_date).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Justification</p>
            <p className="font-medium">{prf.justification || 'N/A'}</p>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-semibold mb-4">Items to Procure</h2>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Stock No</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">MRF Refs</th>
              <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Demand Refs</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {prf.items.map(item => (
              <tr key={item.id}>
                <td className="px-4 py-2 text-sm text-gray-900">{item.stock_number}</td>
                <td className="px-4 py-2 text-sm text-gray-900">{item.description}</td>
                <td className="px-4 py-2 text-sm font-bold text-gray-900">{item.quantity} {item.uom}</td>
                <td className="px-4 py-2 text-sm text-gray-500">{item.mrf_numbers || '-'}</td>
                <td className="px-4 py-2 text-sm text-gray-500">{item.demand_forecast_numbers || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {prf.approval_status === 'Approved' && prf.status !== 'RFQ Created' && prf.status !== 'PO Created' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* RFQ Workflow */}
          <div className="bg-blue-50 p-6 rounded-lg shadow border border-blue-100 flex flex-col h-full">
            <h3 className="text-lg font-semibold text-blue-800 flex items-center mb-2">
              <FileText className="w-5 h-5 mr-2" /> Convert to RFQ
            </h3>
            <p className="text-sm text-blue-600 mb-4 flex-1">Select multiple suppliers to generate an RFQ document and send them out.</p>
            
            <div className="mb-4 max-h-40 overflow-y-auto bg-white border border-blue-200 rounded p-2">
              {suppliers.map(s => (
                <label key={s.id} className="flex items-center space-x-2 p-1 hover:bg-blue-50 cursor-pointer rounded">
                  <input 
                    type="checkbox" 
                    checked={selectedSuppliers.includes(s.id.toString())}
                    onChange={() => handleSupplierToggle(s.id.toString())}
                    className="rounded text-blue-600"
                  />
                  <span className="text-sm text-gray-700">{s.supplier_name}</span>
                </label>
              ))}
            </div>

            <button
              onClick={convertToRFQ}
              disabled={selectedSuppliers.length === 0}
              className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center"
            >
              <Send className="w-4 h-4 mr-2" /> Create RFQ
            </button>
          </div>

          {/* Sole Agent Workflow */}
          <div className="bg-purple-50 p-6 rounded-lg shadow border border-purple-100 flex flex-col h-full">
            <h3 className="text-lg font-semibold text-purple-800 flex items-center mb-2">
              <ShoppingBag className="w-5 h-5 mr-2" /> Sole Agent Procurement
            </h3>
            <p className="text-sm text-purple-600 mb-4 flex-1">Skip the RFQ process and directly create a Purchase Order for a specific sole agent supplier.</p>
            
            <select
              value={selectedSoleAgent}
              onChange={(e) => setSelectedSoleAgent(e.target.value)}
              className="border border-purple-300 rounded p-2 bg-white w-full mb-4"
            >
              <option value="">-- Select Sole Agent Supplier --</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.supplier_name}</option>
              ))}
            </select>

            <button
              onClick={createSoleAgentPO}
              disabled={!selectedSoleAgent}
              className="w-full py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center"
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

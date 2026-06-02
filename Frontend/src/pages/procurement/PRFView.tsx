import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, FileText, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

interface PRFDetail {
  id: number;
  pr_number: string;
  pr_date: string;
  justification: string;
  status: string;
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
  const [selectedSupplier, setSelectedSupplier] = useState('');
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
      const response = await authenticatedFetch('/api/master/supplier');
      const data = await response.json();
      setSuppliers(Array.isArray(data) ? data : data.data || []);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const convertToRFQ = async () => {
    if (!selectedSupplier) {
      toast.error('Please select a supplier');
      return;
    }

    try {
      const response = await authenticatedFetch(`/api/procurement/prf/${id}/convert-to-rfq`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supplier_id: selectedSupplier })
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
        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${prf.status === 'Draft' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
          {prf.status}
        </span>
      </div>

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

      {(prf.status === 'Draft' || prf.status === 'Approved') && (
        <div className="bg-blue-50 p-6 rounded-lg shadow flex flex-col sm:flex-row items-center justify-between border border-blue-100">
          <div className="mb-4 sm:mb-0">
            <h3 className="text-lg font-semibold text-blue-800 flex items-center">
              <FileText className="w-5 h-5 mr-2" /> Convert to Request for Quotation (RFQ)
            </h3>
            <p className="text-sm text-blue-600">Select a supplier to generate an RFQ document for these items.</p>
          </div>
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
              className="border border-gray-300 rounded p-2 bg-white flex-1 sm:w-64"
            >
              <option value="">-- Select Supplier --</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.supplier_name}</option>
              ))}
            </select>
            <button
              onClick={convertToRFQ}
              disabled={!selectedSupplier}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center whitespace-nowrap"
            >
              <Send className="w-4 h-4 mr-2" />
              Create RFQ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PRFView;

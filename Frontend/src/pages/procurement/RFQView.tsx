import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Printer, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

interface RFQDetail {
  id: number;
  rfq_number: string;
  rfq_date: string;
  pr_number: string;
  supplier_name: string;
  supplier_email: string;
  status: string;
  items: Array<{
    id: number;
    stock_number: string;
    description: string;
    quantity: number;
    uom: string;
    quoted_price: number;
  }>;
  evaluations: Array<{
    id: number;
    evaluation_date: string;
    remarks: string;
    is_selected: boolean;
  }>;
}

const RFQView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [rfq, setRfq] = useState<RFQDetail | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Evaluation state
  const [itemPrices, setItemPrices] = useState<{id: number, price: number}[]>([]);
  const [remarks, setRemarks] = useState('');
  const [isSelected, setIsSelected] = useState(false);

  useEffect(() => {
    fetchRFQ();
  }, [id]);

  const fetchRFQ = async () => {
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}`);
      const data = await response.json();
      if (data.success) {
        setRfq(data.data);
        setItemPrices(data.data.items.map((i: any) => ({ id: i.id, price: i.quoted_price || 0 })));
      } else {
        toast.error('RFQ not found');
      }
    } catch (error) {
      toast.error('Error fetching RFQ');
    } finally {
      setLoading(false);
    }
  };

  const handlePriceChange = (itemId: number, price: string) => {
    setItemPrices(prev => prev.map(p => p.id === itemId ? { ...p, price: parseFloat(price) || 0 } : p));
  };

  const sendEmail = async () => {
    if (!rfq?.supplier_email) {
      toast.error('Supplier does not have an email address');
      return;
    }
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/send-email`, { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        fetchRFQ(); // refresh status
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to send email');
    }
  };

  const submitEvaluation = async () => {
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remarks, is_selected: isSelected, item_prices: itemPrices })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Evaluation submitted successfully');
        fetchRFQ();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to submit evaluation');
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!rfq) return null;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Link to="/procurement/rfq" className="mr-4 text-gray-500 hover:text-gray-700">
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-800">RFQ Details: {rfq.rfq_number}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-sm font-semibold 
            ${rfq.status === 'Draft' ? 'bg-gray-100 text-gray-800' : 
              rfq.status === 'Sent' ? 'bg-blue-100 text-blue-800' : 
              'bg-green-100 text-green-800'}`}>
            {rfq.status}
          </span>
          <button onClick={() => window.print()} className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 flex items-center">
            <Printer className="w-4 h-4 mr-2" /> Print
          </button>
          <button onClick={sendEmail} disabled={rfq.status !== 'Draft'} className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center disabled:opacity-50">
            <Mail className="w-4 h-4 mr-2" /> Send Email
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4 border-b pb-2">RFQ Information</h2>
          <p className="mb-2"><span className="text-gray-500 w-32 inline-block">Date:</span> {new Date(rfq.rfq_date).toLocaleDateString()}</p>
          <p className="mb-2"><span className="text-gray-500 w-32 inline-block">PRF Ref:</span> {rfq.pr_number}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4 border-b pb-2">Supplier Information</h2>
          <p className="mb-2"><span className="text-gray-500 w-32 inline-block">Name:</span> {rfq.supplier_name}</p>
          <p className="mb-2"><span className="text-gray-500 w-32 inline-block">Email:</span> {rfq.supplier_email || 'N/A'}</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-semibold mb-4">Items & Quotes</h2>
        <div className="overflow-x-auto border rounded">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Stock No</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quoted Price ($)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rfq.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 text-sm text-gray-900">{item.stock_number}</td>
                  <td className="px-4 py-2 text-sm text-gray-900">{item.description}</td>
                  <td className="px-4 py-2 text-sm text-gray-900">{item.quantity} {item.uom}</td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      step="0.01"
                      className="border border-gray-300 rounded p-1 w-32 focus:ring-blue-500 focus:border-blue-500"
                      value={itemPrices.find(p => p.id === item.id)?.price || ''}
                      onChange={(e) => handlePriceChange(item.id, e.target.value)}
                      disabled={rfq.evaluations.length > 0}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rfq.evaluations.length > 0 ? (
        <div className="bg-green-50 p-6 rounded-lg shadow border border-green-100">
          <h2 className="text-lg font-semibold text-green-800 mb-4 flex items-center">
            <CheckCircle className="w-5 h-5 mr-2" /> Evaluation Completed
          </h2>
          <p className="mb-2"><strong>Status:</strong> {rfq.evaluations[0].is_selected ? 'Selected/Approved' : 'Not Selected'}</p>
          <p className="mb-2"><strong>Remarks:</strong> {rfq.evaluations[0].remarks || 'None'}</p>
          <p className="text-sm text-gray-500 mt-4">Evaluated on {new Date(rfq.evaluations[0].evaluation_date).toLocaleDateString()}</p>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4 border-b pb-2">Submit Evaluation</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Remarks / Justification</label>
            <textarea
              className="w-full border-gray-300 rounded-md shadow-sm p-2 border focus:ring-blue-500 focus:border-blue-500"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter evaluation notes..."
            ></textarea>
          </div>
          <div className="mb-4 flex items-center">
            <input
              type="checkbox"
              id="isSelected"
              checked={isSelected}
              onChange={(e) => setIsSelected(e.target.checked)}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="isSelected" className="ml-2 block text-sm text-gray-900">
              Select this supplier's quotation
            </label>
          </div>
          <div className="flex justify-end">
            <button
              onClick={submitEvaluation}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium"
            >
              Submit Evaluation
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RFQView;

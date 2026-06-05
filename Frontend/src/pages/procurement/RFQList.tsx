import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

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

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Requests for Quotation (RFQ)</h1>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">RFQ Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">PRF Ref</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Suppliers</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Approval</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-6 py-4 text-center">Loading...</td>
              </tr>
            ) : rfqs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-4 text-center">No RFQs found</td>
              </tr>
            ) : (
              rfqs.map((rfq) => (
                <tr key={rfq.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{rfq.rfq_number}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{rfq.pr_number}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{rfq.supplier_count} Sent</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(rfq.rfq_date).toLocaleDateString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${rfq.status === 'Draft' ? 'bg-gray-100 text-gray-800' : 
                        rfq.status === 'Sent' ? 'bg-blue-100 text-blue-800' : 
                        'bg-green-100 text-green-800'}`}>
                      {rfq.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                      ${rfq.approval_status === 'Approved' ? 'bg-green-100 text-green-800' : 
                        rfq.approval_status === 'Rejected' ? 'bg-red-100 text-red-800' : 
                        'bg-yellow-100 text-yellow-800'}`}>
                      {rfq.approval_status || 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link to={`/procurement/rfq/${rfq.id}`} className="text-blue-600 hover:text-blue-900">
                      <Eye className="w-5 h-5 inline" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RFQList;

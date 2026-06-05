import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Printer, CheckCircle, XCircle, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';

interface RFQDetail {
  id: number;
  rfq_number: string;
  rfq_date: string;
  pr_number: string;
  status: string;
  approval_status: string;
  items: Array<{
    id: number;
    stock_item_id: number;
    stock_number: string;
    description: string;
    quantity: number;
    uom: string;
  }>;
  suppliers: Array<{
    id: number;
    supplier_id: number;
    supplier_name: string;
    supplier_email: string;
    status: string;
  }>;
  responses: Array<{
    id: number;
    rfq_supplier_id: number;
    rfq_item_id: number;
    quoted_price: number;
  }>;
  evaluations: Array<{
    id: number;
    supplier_id: number;
    criteria_id: number;
    points: string;
  }>;
  selections: Array<{
    id: number;
    rfq_item_id: number;
    supplier_id: number;
    quantity: number;
    po_created: number;
  }>;
}

interface Criteria {
  id: number;
  name: string;
  max_points: number;
}

const RFQView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState<RFQDetail | null>(null);
  const [criteria, setCriteria] = useState<Criteria[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Matrix state
  const [evalMatrix, setEvalMatrix] = useState<Record<string, string>>({}); // "supplierId_criteriaId": points
  const [itemSelections, setItemSelections] = useState<Record<string, { supplier_id: number, quantity: number }>>({}); // "rfq_item_id": { supplier_id, quantity }

  useEffect(() => {
    fetchRFQ();
    fetchCriteria();
  }, [id]);

  const fetchCriteria = async () => {
    try {
      const response = await authenticatedFetch('/api/procurement/criteria');
      const data = await response.json();
      if (data.success) {
        setCriteria(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchRFQ = async () => {
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}`);
      const data = await response.json();
      if (data.success) {
        setRfq(data.data);
        
        // Initialize Matrix
        const eMatrix: Record<string, string> = {};
        data.data.evaluations.forEach((ev: any) => {
          eMatrix[`${ev.supplier_id}_${ev.criteria_id}`] = ev.points;
        });
        setEvalMatrix(eMatrix);

        // Initialize Selections
        const sMatrix: Record<string, any> = {};
        data.data.selections.forEach((sel: any) => {
          sMatrix[sel.rfq_item_id] = { supplier_id: sel.supplier_id, quantity: sel.quantity };
        });
        setItemSelections(sMatrix);

      } else {
        toast.error('RFQ not found');
      }
    } catch (error) {
      toast.error('Error fetching RFQ');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (status: string) => {
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        fetchRFQ();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(`Failed to ${status} RFQ`);
    }
  };

  const sendEmail = async () => {
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/send-email`, { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        toast.success(data.message);
        fetchRFQ();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to send email');
    }
  };

  const submitEvaluation = async () => {
    const evaluations = [];
    for (const key in evalMatrix) {
      const [supplier_id, criteria_id] = key.split('_');
      evaluations.push({
        supplier_id: Number(supplier_id),
        criteria_id: Number(criteria_id),
        points: Number(evalMatrix[key])
      });
    }

    const selections = [];
    for (const rfq_item_id in itemSelections) {
      selections.push({
        rfq_item_id: Number(rfq_item_id),
        supplier_id: itemSelections[rfq_item_id].supplier_id,
        quantity: itemSelections[rfq_item_id].quantity
      });
    }

    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ evaluations, selections })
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

  const generatePOs = async () => {
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/generate-pos`, { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        toast.success('POs generated successfully');
        navigate('/srm/purchase-orders');
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to generate POs');
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!rfq) return null;

  const totalPointsPerSupplier = (supplierId: number) => {
    return criteria.reduce((sum, crit) => sum + (Number(evalMatrix[`${supplierId}_${crit.id}`]) || 0), 0);
  };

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
          <span className={`px-3 py-1 rounded-full text-sm font-semibold 
            ${rfq.approval_status === 'Approved' ? 'bg-green-100 text-green-800' : 
              rfq.approval_status === 'Rejected' ? 'bg-red-100 text-red-800' : 
              'bg-yellow-100 text-yellow-800'}`}>
            {rfq.approval_status || 'Pending'}
          </span>
          <button onClick={() => window.print()} className="px-3 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 flex items-center">
            <Printer className="w-4 h-4 mr-2" /> Print
          </button>
        </div>
      </div>

      {(rfq.approval_status === 'Pending' || !rfq.approval_status) && (
        <div className="bg-white p-4 rounded-lg shadow mb-6 border-l-4 border-yellow-400 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Admin Approval Required</h3>
            <p className="text-sm text-gray-600">Review the RFQ before it can be sent to suppliers.</p>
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

      {rfq.approval_status === 'Approved' && rfq.status === 'Draft' && (
        <div className="bg-white p-4 rounded-lg shadow mb-6 border-l-4 border-blue-400 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">Ready to Send</h3>
            <p className="text-sm text-gray-600">This RFQ is approved and ready to be sent to {rfq.suppliers.length} suppliers.</p>
          </div>
          <button onClick={sendEmail} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center">
            <Mail className="w-4 h-4 mr-2" /> Send to Suppliers
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4 border-b pb-2">RFQ Information</h2>
          <p className="mb-2"><span className="text-gray-500 w-32 inline-block">Date:</span> {new Date(rfq.rfq_date).toLocaleDateString()}</p>
          <p className="mb-2"><span className="text-gray-500 w-32 inline-block">PRF Ref:</span> {rfq.pr_number}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-4 border-b pb-2">Suppliers ({rfq.suppliers.length})</h2>
          <ul className="space-y-2">
            {rfq.suppliers.map(s => (
              <li key={s.id} className="flex justify-between border-b border-gray-100 pb-1">
                <span>{s.supplier_name}</span>
                <span className="text-gray-500 text-sm">{s.status}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-semibold mb-4 border-b pb-2">Supplier Evaluation Matrix</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Criteria</th>
                {rfq.suppliers.map(s => (
                  <th key={s.id} className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">{s.supplier_name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {criteria.map(crit => (
                <tr key={crit.id}>
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                    {crit.name} <span className="text-gray-400 text-xs">(Max: {crit.max_points})</span>
                  </td>
                  {rfq.suppliers.map(s => (
                    <td key={s.id} className="px-4 py-3 text-center">
                      <input
                        type="number"
                        min="0"
                        max={crit.max_points}
                        value={evalMatrix[`${s.supplier_id}_${crit.id}`] || ''}
                        onChange={e => setEvalMatrix(prev => ({ ...prev, [`${s.supplier_id}_${crit.id}`]: e.target.value }))}
                        className="w-20 border border-gray-300 rounded p-1 text-center"
                      />
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="bg-gray-50">
                <td className="px-4 py-3 text-sm font-bold text-gray-900">Total Score</td>
                {rfq.suppliers.map(s => (
                  <td key={s.id} className="px-4 py-3 text-center font-bold text-blue-600">
                    {totalPointsPerSupplier(s.supplier_id)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <h2 className="text-lg font-semibold mb-4 border-b pb-2">Item Split & Supplier Selection</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty Needed</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Select Supplier</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty to Order</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rfq.items.map(item => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    <div className="font-medium">{item.description}</div>
                    <div className="text-xs text-gray-500">{item.stock_number}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 font-bold">{item.quantity} {item.uom}</td>
                  <td className="px-4 py-3">
                    <select
                      className="border border-gray-300 rounded p-2 text-sm w-full"
                      value={itemSelections[item.id]?.supplier_id || ''}
                      onChange={(e) => setItemSelections(prev => ({
                        ...prev,
                        [item.id]: {
                          supplier_id: Number(e.target.value),
                          quantity: prev[item.id]?.quantity || item.quantity
                        }
                      }))}
                    >
                      <option value="">-- Select --</option>
                      {rfq.suppliers.map(s => (
                        <option key={s.id} value={s.supplier_id}>{s.supplier_name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      className="w-24 border border-gray-300 rounded p-2 text-sm"
                      value={itemSelections[item.id]?.quantity || ''}
                      max={item.quantity}
                      onChange={(e) => setItemSelections(prev => ({
                        ...prev,
                        [item.id]: {
                          supplier_id: prev[item.id]?.supplier_id || 0,
                          quantity: Number(e.target.value)
                        }
                      }))}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex justify-end">
          <button onClick={submitEvaluation} className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium shadow">
            Save Evaluation & Selections
          </button>
        </div>
      </div>

      {rfq.status === 'Evaluated' && rfq.selections.length > 0 && (
        <div className="bg-purple-50 p-6 rounded-lg shadow mb-6 border border-purple-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-purple-900">Evaluation Complete</h3>
            <p className="text-purple-700">You can now generate Purchase Orders for the selected suppliers.</p>
          </div>
          <button onClick={generatePOs} className="px-6 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 font-medium shadow flex items-center">
            <ShoppingCart className="w-5 h-5 mr-2" /> Generate POs
          </button>
        </div>
      )}
    </div>
  );
};

export default RFQView;

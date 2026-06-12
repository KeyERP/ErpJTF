import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Printer, CheckCircle, XCircle, ShoppingCart, Plus, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '../../contexts/ThemeContext';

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

interface AvailableSupplier {
  id: number;
  supplier_code: string;
  supplier_name: string;
  supplier_email: string;
}

const RFQView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  
  const [rfq, setRfq] = useState<RFQDetail | null>(null);
  const [criteria, setCriteria] = useState<Criteria[]>([]);
  const [allSuppliers, setAllSuppliers] = useState<AvailableSupplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [selectedNewSupplier, setSelectedNewSupplier] = useState('');
  const [addingSupplier, setAddingSupplier] = useState(false);
  
  // Matrix state
  const [evalMatrix, setEvalMatrix] = useState<Record<string, string>>({}); // "supplierId_criteriaId": points
  const [itemSelections, setItemSelections] = useState<Record<string, { supplier_id: number, quantity: number }>>({}); // "rfq_item_id": { supplier_id, quantity }

  useEffect(() => {
    fetchRFQ();
    fetchCriteria();
    fetchAllSuppliers();
  }, [id]);

  const fetchAllSuppliers = async () => {
    try {
      const response = await authenticatedFetch('/api/procurement/suppliers');
      const data = await response.json();
      if (data.success) {
        setAllSuppliers(data.data);
      }
    } catch (e) {
      console.error('Failed to fetch suppliers:', e);
    }
  };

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

  const handleAddSupplier = async () => {
    if (!selectedNewSupplier) {
      toast.error('Please select a supplier');
      return;
    }
    setAddingSupplier(true);
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/suppliers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supplier_id: Number(selectedNewSupplier) })
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Supplier added to RFQ');
        setSelectedNewSupplier('');
        setShowAddSupplier(false);
        fetchRFQ();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to add supplier');
    } finally {
      setAddingSupplier(false);
    }
  };

  const handleRemoveSupplier = async (rfqSupplierId: number) => {
    if (!window.confirm('Remove this supplier from the RFQ?')) return;
    try {
      const response = await authenticatedFetch(`/api/procurement/rfq/${id}/suppliers/${rfqSupplierId}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Supplier removed');
        fetchRFQ();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to remove supplier');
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
        navigate('/srm/pos');
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to generate POs');
    }
  };

  const totalPointsPerSupplier = (supplierId: number) => {
    return criteria.reduce((sum, crit) => sum + (Number(evalMatrix[`${supplierId}_${crit.id}`]) || 0), 0);
  };

  // Suppliers not yet linked to this RFQ
  const unlinkedSuppliers = allSuppliers.filter(
    s => !rfq?.suppliers.some(rs => rs.supplier_id === s.id)
  );

  const getStatusColor = (status: string) => {
    if (isDark) {
      switch (status) {
        case 'Draft': return 'bg-slate-900 text-slate-400 border-slate-800';
        case 'Sent': return 'bg-blue-950/40 text-blue-400 border-blue-900/30';
        default: return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30';
      }
    }
    switch (status) {
      case 'Draft': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'Sent': return 'bg-blue-50 text-blue-800 border-blue-200';
      default: return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
  };

  const getApprovalColor = (status: string) => {
    const val = status || 'Pending';
    if (isDark) {
      switch (val) {
        case 'Approved': return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/30';
        case 'Rejected': return 'bg-rose-950/40 text-rose-400 border-rose-900/30';
        default: return 'bg-amber-950/40 text-amber-400 border-amber-900/30';
      }
    }
    switch (val) {
      case 'Approved': return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Rejected': return 'bg-rose-50 text-rose-800 border-rose-200';
      default: return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  if (loading) {
    return (
      <div className={`p-6 max-w-7xl mx-auto flex flex-col items-center justify-center min-h-[400px] ${theme.textPrimary}`}>
        <div className="h-8 w-8 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-semibold">Loading RFQ details...</p>
      </div>
    );
  }

  if (!rfq) return null;

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center">
          <Link 
            to="/procurement/rfq" 
            className={`mr-4 p-2 rounded-xl border transition-all ${
              isDark ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-850'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>RFQ Details: {rfq.rfq_number}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(rfq.status)}`}>
            {rfq.status}
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getApprovalColor(rfq.approval_status)}`}>
            {rfq.approval_status || 'Pending'}
          </span>
          <button 
            onClick={() => window.print()} 
            className={`px-4 py-2 border rounded-xl font-semibold flex items-center gap-2 transition-all active:scale-95 text-sm ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-350 hover:bg-slate-800' : 'bg-gray-100 border-gray-200 text-slate-700 hover:bg-gray-200'
            }`}
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Admin Approval Banner */}
      {(rfq.approval_status === 'Pending' || !rfq.approval_status) && (
        <div className={`p-5 rounded-2xl border-l-4 border shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between ${
          isDark ? 'bg-amber-950/20 border-amber-900/40 border-l-amber-500' : 'bg-amber-50 border-amber-200 border-l-amber-500'
        }`}>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-amber-400' : 'text-amber-900'}`}>Admin Approval Required</h3>
            <p className={`text-sm ${isDark ? 'text-slate-350' : 'text-slate-650'}`}>Review the RFQ before it can be sent to suppliers.</p>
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

      {/* Send to Suppliers Banner */}
      {rfq.approval_status === 'Approved' && rfq.status === 'Draft' && (
        <div className={`p-5 rounded-2xl border-l-4 border shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between ${
          isDark ? 'bg-indigo-955/20 border-indigo-900/40 border-l-indigo-500' : 'bg-blue-50 border-blue-200 border-l-blue-500'
        }`}>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-indigo-400' : 'text-blue-900'}`}>Ready to Send</h3>
            <p className={`text-sm ${isDark ? 'text-slate-350' : 'text-slate-650'}`}>This RFQ is approved and ready to be sent to {rfq.suppliers.length} supplier(s).</p>
          </div>
          <button 
            onClick={sendEmail} 
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold"
          >
            <Mail className="w-4 h-4" /> Send to Suppliers
          </button>
        </div>
      )}

      {/* Info + Suppliers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* RFQ Info */}
        <div className={`p-6 rounded-2xl border shadow-sm ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-lg font-bold mb-4 border-b pb-2 ${theme.headingText} ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>RFQ Information</h2>
          <div className="space-y-3">
            <p className="flex items-center"><span className={`w-32 inline-block font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Date:</span> <span className="font-semibold">{new Date(rfq.rfq_date).toLocaleDateString()}</span></p>
            <p className="flex items-center"><span className={`w-32 inline-block font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>PRF Ref:</span> <span className="font-semibold">{rfq.pr_number}</span></p>
          </div>
        </div>
        
        {/* Suppliers Panel */}
        <div className={`p-6 rounded-2xl border shadow-sm ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-4 border-b pb-2" style={{ borderColor: isDark ? '#1e293b' : '#f1f5f9' }}>
            <h2 className={`text-lg font-bold ${theme.headingText}`}>Suppliers ({rfq.suppliers.length})</h2>
            {unlinkedSuppliers.length > 0 && (
              <button
                onClick={() => setShowAddSupplier(!showAddSupplier)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  isDark
                    ? 'bg-indigo-950/40 text-indigo-400 hover:bg-indigo-900/40 border border-indigo-900/40'
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Supplier
              </button>
            )}
          </div>

          {/* Add Supplier Panel */}
          {showAddSupplier && (
            <div className={`mb-4 p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <p className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>SELECT A SUPPLIER TO ADD</p>
              <div className="flex gap-2">
                <select
                  value={selectedNewSupplier}
                  onChange={e => setSelectedNewSupplier(e.target.value)}
                  className={`flex-1 border rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
                    isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-300 text-gray-700'
                  }`}
                >
                  <option value="">-- Choose Supplier --</option>
                  {unlinkedSuppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.supplier_name}</option>
                  ))}
                </select>
                <button
                  onClick={handleAddSupplier}
                  disabled={addingSupplier || !selectedNewSupplier}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-all active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  {addingSupplier ? 'Adding...' : 'Add'}
                </button>
              </div>
            </div>
          )}

          {rfq.suppliers.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-8 rounded-xl border-2 border-dashed ${
              isDark ? 'border-slate-700 text-slate-500' : 'border-slate-200 text-slate-400'
            }`}>
              <UserPlus className="w-8 h-8 mb-2 opacity-40" />
              <p className="text-sm font-medium">No suppliers linked yet</p>
              <p className="text-xs mt-1 opacity-70">Click "Add Supplier" above to link suppliers to this RFQ</p>
            </div>
          ) : (
            <ul className={`space-y-2 divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {rfq.suppliers.map((s, idx) => (
                <li key={s.id} className={`flex justify-between items-center ${idx > 0 ? 'pt-2' : ''}`}>
                  <div>
                    <span className="font-medium">{s.supplier_name}</span>
                    {s.supplier_email && (
                      <p className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{s.supplier_email}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      s.status === 'Sent' ? 'bg-blue-100/50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'bg-green-100/50 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    }`}>{s.status}</span>
                    <button
                      onClick={() => handleRemoveSupplier(s.id)}
                      className={`p-1.5 rounded-lg transition-all ${
                        isDark ? 'text-slate-600 hover:text-rose-400 hover:bg-rose-950/30' : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50'
                      }`}
                      title="Remove supplier"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Supplier Evaluation Matrix */}
      {rfq.suppliers.length > 0 && (
        <div className={`p-6 rounded-2xl border shadow-sm ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-lg font-bold mb-4 border-b pb-2 ${theme.headingText} ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>Supplier Evaluation Matrix</h2>
          <div className="overflow-x-auto rounded-xl border border-transparent">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${
                  isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}>
                  <th className="px-4 py-3">Criteria</th>
                  {rfq.suppliers.map(s => (
                    <th key={s.id} className="px-4 py-3 text-center">{s.supplier_name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {criteria.map(crit => (
                  <tr key={crit.id} className={isDark ? 'hover:bg-slate-800/20' : 'hover:bg-slate-50/20'}>
                    <td className={`px-4 py-3 text-sm font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {crit.name} <span className={`text-xs font-normal ${isDark ? 'text-slate-450' : 'text-slate-500'}`}>(Max: {crit.max_points})</span>
                    </td>
                    {rfq.suppliers.map(s => (
                      <td key={s.id} className="px-4 py-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max={crit.max_points}
                          value={evalMatrix[`${s.supplier_id}_${crit.id}`] || ''}
                          onChange={e => setEvalMatrix(prev => ({ ...prev, [`${s.supplier_id}_${crit.id}`]: e.target.value }))}
                          className={`w-20 border rounded-xl p-2 text-center focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                            isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-900'
                          }`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className={isDark ? 'bg-slate-950/40 font-bold' : 'bg-gray-50/50 font-bold'}>
                  <td className={`px-4 py-4 text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>Total Score</td>
                  {rfq.suppliers.map(s => (
                    <td key={s.id} className="px-4 py-4 text-center text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                      {totalPointsPerSupplier(s.supplier_id)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Item Split & Supplier Selection */}
      <div className={`p-6 rounded-2xl border shadow-sm ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <h2 className={`text-lg font-bold mb-4 border-b pb-2 ${theme.headingText} ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>Item Split &amp; Supplier Selection</h2>

        {rfq.suppliers.length === 0 ? (
          <div className={`flex flex-col items-center justify-center py-10 rounded-xl border-2 border-dashed ${
            isDark ? 'border-slate-700 text-slate-500' : 'border-slate-200 text-slate-400'
          }`}>
            <UserPlus className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-base font-semibold">No suppliers linked to this RFQ</p>
            <p className="text-sm mt-1 opacity-70">Please add at least one supplier using the panel above to assign items.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-xl border border-transparent">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${
                    isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Qty Needed</th>
                    <th className="px-4 py-3">Select Supplier</th>
                    <th className="px-4 py-3">Qty to Order</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {rfq.items.map(item => (
                    <tr key={item.id} className={isDark ? 'hover:bg-slate-800/20' : 'hover:bg-slate-50/20'}>
                      <td className="px-4 py-3 text-sm">
                        <div className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>{item.description}</div>
                        <div className={`text-xs font-mono ${isDark ? 'text-slate-450' : 'text-slate-500'}`}>{item.stock_number}</div>
                      </td>
                      <td className={`px-4 py-3 text-sm font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.quantity} {item.uom}</td>
                      <td className="px-4 py-3">
                        <select
                          className={`border rounded-xl p-2.5 text-sm w-full focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                            isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-gray-700'
                          }`}
                          value={itemSelections[item.id]?.supplier_id || ''}
                          onChange={(e) => setItemSelections(prev => ({
                            ...prev,
                            [item.id]: {
                              supplier_id: Number(e.target.value),
                              quantity: prev[item.id]?.quantity || item.quantity
                            }
                          }))}
                        >
                          <option value="">-- Select Supplier --</option>
                          {rfq.suppliers.map(s => (
                            <option key={s.id} value={s.supplier_id}>{s.supplier_name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          className={`w-24 border rounded-xl p-2.5 text-sm focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                            isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-900'
                          }`}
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
              <button 
                onClick={submitEvaluation} 
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-md hover:shadow-lg active:scale-95 font-semibold transition-all duration-200"
              >
                Save Evaluation &amp; Selections
              </button>
            </div>
          </>
        )}
      </div>

      {/* Generate POs */}
      {rfq.status === 'Evaluated' && rfq.selections.length > 0 && (
        <div className={`p-6 rounded-2xl border shadow-sm mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between ${
          isDark ? 'bg-purple-950/20 border-purple-900/40' : 'bg-purple-50 border-purple-150'
        }`}>
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-purple-400' : 'text-purple-900'}`}>Evaluation Complete</h3>
            <p className={`text-sm ${isDark ? 'text-slate-350' : 'text-purple-650'}`}>You can now generate Purchase Orders for the selected suppliers.</p>
          </div>
          <button 
            onClick={generatePOs} 
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 text-white px-6 py-2.5 rounded-xl shadow-md hover:shadow-lg active:scale-95 font-semibold transition-all duration-200"
          >
            <ShoppingCart className="w-5 h-5" /> Generate POs
          </button>
        </div>
      )}
    </div>
  );
};

export default RFQView;

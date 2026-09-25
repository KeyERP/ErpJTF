import React, { useState, useEffect, useCallback } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSave, FiHome, FiSearch, FiAlertCircle } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapStockItemsToOptions } from '../../utils/selectHelpers';

interface IssueItem {
  item_id: string | number;
  item_name: string;
  stock_number: string;
  quantity: number;
  uom: string;
  location_id: string | number;
  location_code: string;
  location_balance: number;
  lot_number: string;
  serial_number: string;
}

const emptyItem = (): IssueItem => ({
  item_id: '', item_name: '', stock_number: '', quantity: 1,
  uom: '', location_id: '', location_code: '', location_balance: 0,
  lot_number: '', serial_number: ''
});

const WmsGoodsIssuing: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [locationSearch, setLocationSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    warehouse_id: '', issue_date: new Date().toISOString().split('T')[0],
    request_number: '', issue_type: 'INTERNAL', to_department_id: '',
  });
  const [items, setItems] = useState<IssueItem[]>([emptyItem()]);

  useEffect(() => {
    Promise.all([
      authenticatedFetch('/api/master/warehouses').then(r => r.json()),
      authenticatedFetch('/api/master/departments').then(r => r.json()),
      authenticatedFetch('/api/master/stock-items').then(r => r.json()),
    ]).then(([w, d, si]) => {
      setWarehouses(Array.isArray(w) ? w : w.data || []);
      setDepartments(Array.isArray(d) ? d : d.data || []);
      setStockItems(Array.isArray(si) ? si : si.data || []);
    }).catch(() => toast.error('Failed to load master data'));
  }, []);

  const handleWarehouseChange = useCallback(async (warehouseId: string) => {
    setFormData(f => ({ ...f, warehouse_id: warehouseId }));
    if (!warehouseId) { setLocations([]); return; }
    try {
      const res = await authenticatedFetch(`/api/master/locations?warehouse_id=${warehouseId}`);
      const data = await res.json();
      setLocations(Array.isArray(data) ? data : data.data || []);
    } catch { toast.error('Failed to load locations'); }
  }, []);

  const handleItemChange = async (idx: number, field: keyof IssueItem, value: any) => {
    const newItems = [...items];
    if (field === 'item_id') {
      const si = stockItems.find(s => s.id == value);
      newItems[idx] = { ...newItems[idx], item_id: value, item_name: si?.description || '', stock_number: si?.stock_number || '', uom: si?.unit || '' };
    } else if (field === 'location_code') {
      const loc = locations.find(l => l.location_code === value);
      newItems[idx] = { ...newItems[idx], location_code: value, location_id: loc?.id || '', location_balance: 0 };
      // Fetch available balance at this location for this item
      if (loc?.id && newItems[idx].item_id) {
        try {
          const res = await authenticatedFetch(`/api/wms/balances?item_id=${newItems[idx].item_id}`);
          const data = await res.json();
          const locBal = (data.data || []).find((b: any) => b.location_id === loc.id);
          newItems[idx].location_balance = locBal ? Number(locBal.qty_on_hand) : 0;
        } catch { /**/ }
      }
    } else {
      (newItems[idx] as any)[field] = value;
    }
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.warehouse_id) { toast.error('Please select a Warehouse'); return; }
    for (const it of items) {
      if (!it.item_id || !it.location_id) { toast.error('All items need item and location'); return; }
      if (it.quantity > it.location_balance && it.location_balance >= 0) {
        toast.error(`Insufficient balance at ${it.location_code}. Available: ${it.location_balance}`);
        return;
      }
    }
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/wms/transactions/issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      toast.success(`Goods issued! Reference: ${data.docNumber}`);
      setItems([emptyItem()]);
    } catch (err: any) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  const fieldClass = `w-full px-3 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-orange-500
    ${isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-800'}`;
  const labelClass = `block text-xs font-semibold uppercase tracking-wider mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`;
  const cardClass = `rounded-2xl p-6 ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100 shadow-lg'}`;

  const filteredLocations = locations.filter(l =>
    l.location_code?.toLowerCase().includes(locationSearch.toLowerCase()) ||
    l.location_name?.toLowerCase().includes(locationSearch.toLowerCase())
  );

  return (
    <div className={`min-h-screen p-6 space-y-6 ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">
            WMS Goods Issuing
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Issue goods from specific warehouse locations with live balance check
          </p>
        </div>
        <Link to="/dashboard" className={`p-2 rounded-xl ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className={cardClass}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-orange-500 mb-4">Issue Header</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div>
              <label className={labelClass}>Warehouse *</label>
              <select id="iss-warehouse" className={fieldClass} value={formData.warehouse_id}
                onChange={e => handleWarehouseChange(e.target.value)} required>
                <option value="">Select Warehouse</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Issue Date *</label>
              <input id="iss-date" type="date" className={fieldClass} value={formData.issue_date}
                onChange={e => setFormData(f => ({ ...f, issue_date: e.target.value }))} required />
            </div>
            <div>
              <label className={labelClass}>Issue Type</label>
              <select id="iss-type" className={fieldClass} value={formData.issue_type}
                onChange={e => setFormData(f => ({ ...f, issue_type: e.target.value }))}>
                <option value="INTERNAL">Internal</option>
                <option value="EXTERNAL">External</option>
                <option value="PRODUCTION">Production</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Department</label>
              <select id="iss-dept" className={fieldClass} value={formData.to_department_id}
                onChange={e => setFormData(f => ({ ...f, to_department_id: e.target.value }))}>
                <option value="">None</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.department_name || d.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Request No.</label>
              <input id="iss-req" className={fieldClass} placeholder="Optional" value={formData.request_number}
                onChange={e => setFormData(f => ({ ...f, request_number: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-orange-500">Issue Items</h2>
            <button type="button" id="btn-add-iss-item" onClick={() => setItems(i => [...i, emptyItem()])}
              className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-orange-500 text-white hover:bg-orange-600 font-semibold transition-colors">
              <FiPlus /> Add Item
            </button>
          </div>

          {formData.warehouse_id && (
            <div className={`flex items-center gap-2 mb-4 px-3 py-2 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
              <FiSearch className="text-gray-400 shrink-0" />
              <input className="flex-1 bg-transparent text-sm focus:outline-none" placeholder="Search location codes…"
                value={locationSearch} onChange={e => setLocationSearch(e.target.value)} />
            </div>
          )}

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={idx} className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="col-span-2">
                    <label className={labelClass}>Stock Item *</label>
                    <SearchableSelect
                      options={mapStockItemsToOptions(stockItems)}
                      value={item.item_id}
                      onChange={(val) => handleItemChange(idx, 'item_id', val)}
                      isDark={isDark}
                      small={true}
                      placeholder="Type or select Item..."
                    />
                  </div>
                  <div>
                    <label className={labelClass}>UOM</label>
                    <input className={fieldClass} value={item.uom} readOnly placeholder="Auto" />
                  </div>
                  <div>
                    <label className={labelClass}>Qty *</label>
                    <input id={`iss-qty-${idx}`} type="number" min="0.01" step="0.01" className={fieldClass}
                      value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', parseFloat(e.target.value))} required />
                  </div>
                  <div>
                    <label className={labelClass}>Lot No.</label>
                    <input id={`iss-lot-${idx}`} className={fieldClass} value={item.lot_number}
                      onChange={e => handleItemChange(idx, 'lot_number', e.target.value)} />
                  </div>
                  <div className="flex items-end">
                    <button type="button" onClick={() => setItems(i => i.filter((_, j) => j !== idx))}
                      className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center">
                      <FiTrash2 />
                    </button>
                  </div>

                  <div className="col-span-2">
                    <label className={labelClass}>Location Code (10-digit) *</label>
                    <select id={`iss-loc-${idx}`} className={fieldClass} value={item.location_code}
                      onChange={e => handleItemChange(idx, 'location_code', e.target.value)}>
                      <option value="">— Select Location —</option>
                      {filteredLocations.map(l => (
                        <option key={l.id} value={l.location_code}>{l.location_code} — {l.location_name}</option>
                      ))}
                    </select>
                    {item.location_code && (
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-xs font-mono font-bold text-orange-500">{item.location_code}</p>
                        {item.location_balance >= 0 && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${item.location_balance >= item.quantity ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                            Avail: {item.location_balance} {item.uom}
                          </span>
                        )}
                        {item.quantity > item.location_balance && item.location_balance >= 0 && (
                          <FiAlertCircle className="text-red-400 w-4 h-4" title="Insufficient stock at this location" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button id="btn-submit-issue" type="submit" disabled={loading}
          className="w-full py-4 rounded-xl font-bold text-white text-base bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-700 hover:to-rose-700 shadow-lg active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 transition-all">
          <FiSave /> {loading ? 'Processing Issue...' : 'Save Material Issue'}
        </button>
      </form>
    </div>
  );
};

export default WmsGoodsIssuing;

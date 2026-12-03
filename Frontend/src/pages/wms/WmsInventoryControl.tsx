import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSearch, FiSave, FiHome, FiArrowRight } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapStockItemsToOptions } from '../../utils/selectHelpers';
import { Link } from 'react-router-dom';

type ControlType = 'location_change' | 'adjustment' | 'return_supplier' | 'loan_received' | 'loan_issued' | 'disposal';

const TABS: { type: ControlType; label: string; color: string; description: string }[] = [
  { type: 'location_change', label: 'Location Change', color: 'blue', description: 'Move stock between locations within the same warehouse' },
  { type: 'adjustment', label: 'Stock Adjustment', color: 'amber', description: 'Increase or decrease stock quantity at a specific location (use negative for decrease)' },
  { type: 'return_supplier', label: 'Return to Supplier', color: 'red', description: 'Return stock items back to the supplier from a warehouse location' },
  { type: 'loan_received', label: 'Loan Received', color: 'cyan', description: 'Receive loaned items from an external party into a warehouse location' },
  { type: 'loan_issued', label: 'Loan Issued', color: 'purple', description: 'Issue loaned items from a warehouse location to an external party' },
  { type: 'disposal', label: 'Disposal', color: 'rose', description: 'Write-off and remove stock items from a warehouse location' },
];

const tabColors: Record<string, string> = {
  blue: 'bg-blue-500 text-white',
  amber: 'bg-amber-500 text-white',
  red: 'bg-red-500 text-white',
  cyan: 'bg-cyan-500 text-white',
  purple: 'bg-purple-500 text-white',
  rose: 'bg-rose-500 text-white',
};
const tabRingColors: Record<string, string> = {
  blue: 'ring-blue-400', amber: 'ring-amber-400', red: 'ring-red-400',
  cyan: 'ring-cyan-400', purple: 'ring-purple-400', rose: 'ring-rose-400',
};

interface ControlItem {
  item_id: string | number;
  quantity: number;
  uom: string;
  location_id: string | number;
  location_code: string;
  from_location_id: string | number;
  from_location_code: string;
  to_location_id: string | number;
  to_location_code: string;
  lot_number: string;
  serial_number: string;
}

const emptyItem = (): ControlItem => ({
  item_id: '', quantity: 0, uom: '', location_id: '', location_code: '',
  from_location_id: '', from_location_code: '',
  to_location_id: '', to_location_code: '',
  lot_number: '', serial_number: ''
});

const WmsInventoryControl: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [activeTab, setActiveTab] = useState<ControlType>('location_change');
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({ warehouse_id: '', reason_code: '' });
  const [items, setItems] = useState<ControlItem[]>([emptyItem()]);

  useEffect(() => {
    Promise.all([
      authenticatedFetch('/api/master/warehouses').then(r => r.json()),
      authenticatedFetch('/api/master/stock-items').then(r => r.json()),
    ]).then(([w, si]) => {
      setWarehouses(Array.isArray(w) ? w : w.data || []);
      setStockItems(Array.isArray(si) ? si : si.data || []);
    });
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

  const handleItemChange = (idx: number, field: keyof ControlItem, value: any) => {
    const newItems = [...items];
    if (field === 'item_id') {
      const si = stockItems.find(s => s.id == value);
      newItems[idx] = { ...newItems[idx], item_id: value, uom: si?.unit || '' };
    } else if (field === 'location_code') {
      const loc = locations.find(l => l.location_code === value);
      newItems[idx] = { ...newItems[idx], location_code: value, location_id: loc?.id || '' };
    } else if (field === 'from_location_code') {
      const loc = locations.find(l => l.location_code === value);
      newItems[idx] = { ...newItems[idx], from_location_code: value, from_location_id: loc?.id || '' };
    } else if (field === 'to_location_code') {
      const loc = locations.find(l => l.location_code === value);
      newItems[idx] = { ...newItems[idx], to_location_code: value, to_location_id: loc?.id || '' };
    } else {
      (newItems[idx] as any)[field] = value;
    }
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.warehouse_id) { toast.error('Please select a Warehouse'); return; }
    setLoading(true);
    try {
      const payload = { type: activeTab, warehouse_id: formData.warehouse_id, reason_code: formData.reason_code, items };
      const res = await authenticatedFetch('/api/wms/transactions/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      toast.success(`Operation saved! Ref: ${data.docNumber}`);
      setItems([emptyItem()]);
    } catch (err: any) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  const currentTab = TABS.find(t => t.type === activeTab)!;
  const fieldClass = `w-full px-3 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500
    ${isDark ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white border-gray-200 text-gray-800'}`;
  const labelClass = `block text-xs font-semibold uppercase tracking-wider mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`;
  const cardClass = `rounded-2xl p-6 ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100 shadow-lg'}`;

  return (
    <div className={`min-h-screen p-6 space-y-6 ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-violet-500 to-indigo-500 bg-clip-text text-transparent">
            WMS Inventory Control
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Location changes, adjustments, supplier returns, loans, and disposals
          </p>
        </div>
        <Link to="/dashboard" className={`p-2 rounded-xl ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      {/* Operation Type Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(tab => (
          <button key={tab.type} id={`ctrl-tab-${tab.type}`}
            onClick={() => { setActiveTab(tab.type); setItems([emptyItem()]); }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ring-2 ring-transparent
              ${activeTab === tab.type ? `${tabColors[tab.color]} ring-offset-2 ${tabRingColors[tab.color]} scale-105 shadow-lg` : isDark ? 'bg-gray-800 text-gray-400 hover:text-gray-200' : 'bg-white text-gray-600 hover:text-gray-900 border border-gray-200'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Description */}
      <div className={`rounded-xl px-4 py-3 text-sm ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
        {currentTab.description}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className={cardClass}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Warehouse *</label>
              <select id="ctrl-warehouse" className={fieldClass} value={formData.warehouse_id}
                onChange={e => handleWarehouseChange(e.target.value)} required>
                <option value="">Select Warehouse</option>
                {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>Reason / Remarks</label>
              <input id="ctrl-reason" className={fieldClass} placeholder="Enter reason or notes"
                value={formData.reason_code} onChange={e => setFormData(f => ({ ...f, reason_code: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-violet-500">Items</h2>
            <button type="button" id="btn-add-ctrl-item" onClick={() => setItems(i => [...i, emptyItem()])}
              className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-violet-500 text-white hover:bg-violet-600 font-semibold transition-colors">
              <FiPlus /> Add Item
            </button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={idx} className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-3">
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
                    <label className={labelClass}>Quantity *</label>
                    <input id={`ctrl-qty-${idx}`} type="number" step="0.01" className={fieldClass} value={item.quantity}
                      onChange={e => handleItemChange(idx, 'quantity', parseFloat(e.target.value))}
                      placeholder={activeTab === 'adjustment' ? 'Pos / Neg' : '0'} required />
                  </div>
                  <div>
                    <label className={labelClass}>Lot No.</label>
                    <input id={`ctrl-lot-${idx}`} className={fieldClass} value={item.lot_number}
                      onChange={e => handleItemChange(idx, 'lot_number', e.target.value)} />
                  </div>
                  <div className="flex items-end">
                    <button type="button" onClick={() => setItems(i => i.filter((_, j) => j !== idx))}
                      className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 flex items-center justify-center">
                      <FiTrash2 />
                    </button>
                  </div>
                </div>

                {/* Location fields based on type */}
                {activeTab === 'location_change' ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className={labelClass}>From Location *</label>
                      <select id={`ctrl-from-loc-${idx}`} className={fieldClass} value={item.from_location_code}
                        onChange={e => handleItemChange(idx, 'from_location_code', e.target.value)}>
                        <option value="">Select Location</option>
                        {locations.map(l => <option key={l.id} value={l.location_code}>{l.location_code}</option>)}
                      </select>
                    </div>
                    <div className="flex items-center justify-center pt-5">
                      <FiArrowRight className="w-6 h-6 text-violet-500" />
                    </div>
                    <div>
                      <label className={labelClass}>To Location *</label>
                      <select id={`ctrl-to-loc-${idx}`} className={fieldClass} value={item.to_location_code}
                        onChange={e => handleItemChange(idx, 'to_location_code', e.target.value)}>
                        <option value="">Select Location</option>
                        {locations.map(l => <option key={l.id} value={l.location_code}>{l.location_code}</option>)}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className={labelClass}>Location Code (10-digit) *</label>
                    <select id={`ctrl-loc-${idx}`} className={fieldClass} value={item.location_code}
                      onChange={e => handleItemChange(idx, 'location_code', e.target.value)}>
                      <option value="">Select Location</option>
                      {locations.map(l => <option key={l.id} value={l.location_code}>{l.location_code} — {l.location_name}</option>)}
                    </select>
                    {item.location_code && <p className="text-xs mt-1 font-mono font-bold text-violet-500">{item.location_code}</p>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <button id="btn-submit-ctrl" type="submit" disabled={loading}
          className={`w-full py-4 rounded-xl font-bold text-white text-base shadow-lg active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 transition-all ${tabColors[currentTab.color]} hover:opacity-90`}>
          <FiSave /> {loading ? 'Processing...' : `Save ${currentTab.label}`}
        </button>
      </form>
    </div>
  );
};

export default WmsInventoryControl;

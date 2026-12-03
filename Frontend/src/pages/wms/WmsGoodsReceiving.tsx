import React, { useState, useEffect, useCallback } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiSearch, FiSave, FiCheckCircle, FiHome } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapSuppliersToOptions, mapStockItemsToOptions } from '../../utils/selectHelpers';
import { Link } from 'react-router-dom';

interface ReceiveItem {
  item_id: string | number;
  item_name: string;
  stock_number: string;
  quantity: number;
  uom: string;
  unit_price: number;
  location_id: string | number;
  location_code: string;
  lot_number: string;
  serial_number: string;
}

const emptyItem = (): ReceiveItem => ({
  item_id: '', item_name: '', stock_number: '', quantity: 1,
  uom: '', unit_price: 0, location_id: '', location_code: '',
  lot_number: '', serial_number: ''
});

const WmsGoodsReceiving: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [locationSearch, setLocationSearch] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    warehouse_id: '', supplier_id: '',
    grn_date: new Date().toISOString().split('T')[0],
    po_number: '',
  });
  const [items, setItems] = useState<ReceiveItem[]>([emptyItem()]);

  useEffect(() => {
    Promise.all([
      authenticatedFetch('/api/master/warehouses').then(r => r.json()),
      authenticatedFetch('/api/master/suppliers').then(r => r.json()),
      authenticatedFetch('/api/master/stock-items').then(r => r.json()),
    ]).then(([w, s, si]) => {
      setWarehouses(Array.isArray(w) ? w : w.data || []);
      setSuppliers(Array.isArray(s) ? s : s.data || []);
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

  const handleItemChange = (idx: number, field: keyof ReceiveItem, value: any) => {
    const newItems = [...items];
    if (field === 'item_id') {
      const si = stockItems.find(s => s.id == value);
      newItems[idx] = { ...newItems[idx], item_id: value, item_name: si?.description || '', stock_number: si?.stock_number || '', uom: si?.unit || '', unit_price: Number(si?.cost_price) || 0 };
    } else if (field === 'location_code') {
      const loc = locations.find(l => l.location_code === value);
      newItems[idx] = { ...newItems[idx], location_code: value, location_id: loc?.id || '' };
    } else {
      (newItems[idx] as any)[field] = value;
    }
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.warehouse_id || !formData.supplier_id) { toast.error('Please select Warehouse and Supplier'); return; }
    if (items.length > 9) { toast.error('A maximum of 9 items are allowed per GRN.'); return; }
    for (const it of items) {
      if (!it.item_id || !it.location_id) { toast.error('All items must have an item and location selected'); return; }
    }
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/wms/transactions/receive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      toast.success(`Received! Reference: ${data.docNumber}`);
      setItems([emptyItem()]);
      setFormData(f => ({ ...f, po_number: '' }));
    } catch (err: any) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  const fieldClass = `w-full px-3 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500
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
          <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">
            WMS Goods Receiving
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Receive goods and assign to 10-digit warehouse locations
          </p>
        </div>
        <Link to="/dashboard" className={`p-2 rounded-xl ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header */}
        <div className={cardClass}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-500 mb-4">Receiving Header</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className={labelClass}>Warehouse *</label>
              <SearchableSelect
                options={warehouses.map(w => ({ value: w.id, label: w.warehouse_name, subLabel: w.warehouse_code }))}
                value={formData.warehouse_id}
                onChange={(val) => handleWarehouseChange(val)}
                isDark={isDark}
                placeholder="Select Warehouse..."
              />
            </div>
            <div>
              <label className={labelClass}>Supplier *</label>
              <SearchableSelect
                options={mapSuppliersToOptions(suppliers)}
                value={formData.supplier_id}
                onChange={(val) => setFormData(f => ({ ...f, supplier_id: val }))}
                isDark={isDark}
                placeholder="Select Supplier..."
              />
            </div>
            <div>
              <label className={labelClass}>Receiving Date *</label>
              <input id="grn-date" type="date" className={fieldClass} value={formData.grn_date}
                onChange={e => setFormData(f => ({ ...f, grn_date: e.target.value }))} required />
            </div>
            <div>
              <label className={labelClass}>PO Number</label>
              <input id="grn-po" className={fieldClass} placeholder="Optional PO ref" value={formData.po_number}
                onChange={e => setFormData(f => ({ ...f, po_number: e.target.value }))} />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-500">Receiving Items</h2>
            <button type="button" id="btn-add-grn-item" onClick={() => {
              if (items.length >= 9) {
                toast.error('A maximum of 9 items are allowed per GRN.');
                return;
              }
              setItems(i => [...i, emptyItem()]);
            }}
              disabled={items.length >= 9}
              className={`flex items-center gap-2 text-xs px-3 py-2 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 font-semibold transition-colors ${items.length >= 9 ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <FiPlus /> Add Item
            </button>
          </div>

          {/* Location Search helper */}
          {formData.warehouse_id && (
            <div className={`flex items-center gap-2 mb-4 px-3 py-2 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
              <FiSearch className="text-gray-400 shrink-0" />
              <input className="flex-1 bg-transparent text-sm focus:outline-none" placeholder="Search locations…"
                value={locationSearch} onChange={e => setLocationSearch(e.target.value)} />
              <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{filteredLocations.length} locations</span>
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
                    <input className={fieldClass} value={item.uom} readOnly placeholder="Auto-filled" />
                  </div>
                  <div>
                    <label className={labelClass}>Qty *</label>
                    <input id={`grn-qty-${idx}`} type="number" min="0.01" step="0.01" className={fieldClass} value={item.quantity}
                      onChange={e => handleItemChange(idx, 'quantity', parseFloat(e.target.value))} required />
                  </div>
                  <div>
                    <label className={labelClass}>Unit Price</label>
                    <input id={`grn-price-${idx}`} type="number" step="0.01" className={fieldClass} value={item.unit_price}
                      onChange={e => handleItemChange(idx, 'unit_price', parseFloat(e.target.value))} />
                  </div>
                  <div className="flex items-end">
                    <button type="button" onClick={() => setItems(i => i.filter((_, j) => j !== idx))}
                      className="w-full py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors flex items-center justify-center">
                      <FiTrash2 />
                    </button>
                  </div>

                  {/* Location Code */}
                  <div className="col-span-2">
                    <label className={labelClass}>Location Code (10-digit) *</label>
                    <SearchableSelect
                      options={filteredLocations.map(l => ({ value: l.location_code, label: `${l.location_code} — ${l.location_name}`, subLabel: l.location_type }))}
                      value={item.location_code}
                      onChange={(val) => handleItemChange(idx, 'location_code', val)}
                      isDark={isDark}
                      placeholder="— Select Location —"
                      small={true}
                    />
                    {item.location_code && (
                      <p className="text-xs mt-1 text-indigo-500 font-mono font-bold">{item.location_code}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Lot/Batch No.</label>
                    <input id={`grn-lot-${idx}`} className={fieldClass} placeholder="Optional" value={item.lot_number}
                      onChange={e => handleItemChange(idx, 'lot_number', e.target.value)} />
                  </div>
                  <div>
                    <label className={labelClass}>Serial No.</label>
                    <input id={`grn-serial-${idx}`} className={fieldClass} placeholder="Optional" value={item.serial_number}
                      onChange={e => handleItemChange(idx, 'serial_number', e.target.value)} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button id="btn-submit-grn" type="submit" disabled={loading}
          className="w-full py-4 rounded-xl font-bold text-white text-base bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg shadow-emerald-500/30 active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 transition-all">
          <FiSave /> {loading ? 'Receiving Goods...' : 'Save Goods Receipt'}
        </button>
      </form>
    </div>
  );
};

export default WmsGoodsReceiving;

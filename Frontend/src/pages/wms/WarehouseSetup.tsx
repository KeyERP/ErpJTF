import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiGrid, FiPlus, FiInfo, FiHome, FiSearch } from 'react-icons/fi';
import { Link } from 'react-router-dom';

interface LocationCell {
  location_code: string;
  location_name: string;
  bay_code: string;
  row_code: string;
  rack_code: string;
  shelf_code: string;
  items: any[];
}

const WarehouseSetup: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [layoutWarehouse, setLayoutWarehouse] = useState<any | null>(null);
  const [layoutLocations, setLayoutLocations] = useState<LocationCell[]>([]);
  const [selectedCell, setSelectedCell] = useState<LocationCell | null>(null);
  const [layoutSearch, setLayoutSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    warehouse_code: '',
    warehouse_name: '',
    description: '',
    w_code: '',
    warehouse_floor_area: '',
    warehouse_layout: 'Grid Layout',
    no_of_bays: '2',
    no_of_rows: '2',
    no_of_racks: '2',
    no_of_shelves: '2',
  });

  const fetchWarehouses = async () => {
    try {
      const res = await authenticatedFetch('/api/master/warehouses');
      const data = await res.json();
      setWarehouses(Array.isArray(data) ? data : data.data || []);
    } catch { toast.error('Failed to load warehouses'); }
  };

  useEffect(() => { fetchWarehouses(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.w_code || formData.w_code.length !== 2) {
      toast.error('W-Code must be exactly 2 characters (e.g. "01", "WA")');
      return;
    }
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/wms/warehouses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      toast.success(`Warehouse created! ${parseInt(formData.no_of_bays) * parseInt(formData.no_of_rows) * parseInt(formData.no_of_racks) * parseInt(formData.no_of_shelves)} locations generated.`);
      fetchWarehouses();
      setFormData({ warehouse_code: '', warehouse_name: '', description: '', w_code: '', warehouse_floor_area: '', warehouse_layout: 'Grid Layout', no_of_bays: '2', no_of_rows: '2', no_of_racks: '2', no_of_shelves: '2' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to create warehouse');
    } finally {
      setLoading(false);
    }
  };

  const viewLayout = async (wh: any) => {
    try {
      const res = await authenticatedFetch(`/api/wms/warehouses/${wh.id}/layout`);
      const data = await res.json();
      if (data.success) {
        setLayoutWarehouse(data.data.warehouse);
        setLayoutLocations(data.data.locations || []);
        setSelectedCell(null);
      }
    } catch { toast.error('Failed to load layout'); }
  };

  const totalLocations = parseInt(formData.no_of_bays || '0') * parseInt(formData.no_of_rows || '0') * parseInt(formData.no_of_racks || '0') * parseInt(formData.no_of_shelves || '0');

  const filteredLocations = layoutLocations.filter(loc => {
    const query = layoutSearch.toLowerCase();
    if (!query) return true;
    const itemMatches = (loc.items || []).some(it =>
      [it.stock_number, it.item_name, it.location_code, it.unit, it.lot_number, it.serial_number]
        .some(val => String(val || '').toLowerCase().includes(query))
    );
    return (
      loc.location_code?.toLowerCase().includes(query) ||
      loc.location_name?.toLowerCase().includes(query) ||
      loc.bay_code?.toLowerCase().includes(query) ||
      loc.row_code?.toLowerCase().includes(query) ||
      loc.rack_code?.toLowerCase().includes(query) ||
      itemMatches
    );
  });

  const fieldClass = `w-full px-4 py-3 rounded-xl border text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500
    ${isDark ? 'bg-gray-800 border-gray-700 text-gray-100 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400'}`;
  const labelClass = `block text-xs font-semibold uppercase tracking-wider mb-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`;
  const cardClass = `rounded-2xl p-6 ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100 shadow-lg'}`;

  return (
    <div className={`min-h-screen p-6 space-y-6 ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
            Warehouse Setup
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Create warehouses with dynamic bay/row/rack/shelf layout generation
          </p>
        </div>
        <Link to="/dashboard" className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Creation Form */}
        <div className={cardClass}>
          <h2 className="text-lg font-bold mb-5 flex items-center gap-2">
            <FiPlus className="text-indigo-500" /> New Warehouse
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Warehouse Code</label>
                <input id="wh-code" className={fieldClass} placeholder="e.g. WH-001" value={formData.warehouse_code}
                  onChange={e => setFormData({ ...formData, warehouse_code: e.target.value })} required />
              </div>
              <div>
                <label className={labelClass}>W-Code Prefix <span className="text-indigo-400">(2 chars)*</span></label>
                <input id="wh-wcode" maxLength={2} className={fieldClass} placeholder="e.g. 01 or WA" value={formData.w_code}
                  onChange={e => setFormData({ ...formData, w_code: e.target.value.toUpperCase() })} required />
              </div>
            </div>
            <div>
              <label className={labelClass}>Warehouse Name</label>
              <input id="wh-name" className={fieldClass} placeholder="e.g. Main Store" value={formData.warehouse_name}
                onChange={e => setFormData({ ...formData, warehouse_name: e.target.value })} required />
            </div>
            <div>
              <label className={labelClass}>Description</label>
              <input id="wh-desc" className={fieldClass} placeholder="Brief description" value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Floor Area (sq.ft)</label>
                <input id="wh-area" type="number" className={fieldClass} placeholder="e.g. 5000" value={formData.warehouse_floor_area}
                  onChange={e => setFormData({ ...formData, warehouse_floor_area: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Layout Type</label>
                <select id="wh-layout" className={fieldClass} value={formData.warehouse_layout}
                  onChange={e => setFormData({ ...formData, warehouse_layout: e.target.value })}>
                  <option>Grid Layout</option>
                  <option>Zone Layout</option>
                  <option>Open Plan</option>
                  <option>Custom Layout</option>
                </select>
              </div>
            </div>

            {/* Dynamic Layout Config */}
            <div className={`rounded-xl p-4 ${isDark ? 'bg-indigo-900/20 border border-indigo-800/40' : 'bg-indigo-50 border border-indigo-100'}`}>
              <p className="text-sm font-semibold text-indigo-500 mb-3 flex items-center gap-2"><FiGrid /> Layout Configuration</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'no_of_bays', label: 'No. of Bays' },
                  { key: 'no_of_rows', label: 'No. of Rows / Bay' },
                  { key: 'no_of_racks', label: 'No. of Racks / Row' },
                  { key: 'no_of_shelves', label: 'No. of Shelves / Rack' },
                ].map(f => (
                  <div key={f.key}>
                    <label className={labelClass}>{f.label}</label>
                    <input id={`wh-${f.key}`} type="number" min="1" max="99" className={fieldClass}
                      value={(formData as any)[f.key]}
                      onChange={e => setFormData({ ...formData, [f.key]: e.target.value })} required />
                  </div>
                ))}
              </div>
              {totalLocations > 0 && (
                <div className={`mt-3 text-sm rounded-lg px-3 py-2 ${isDark ? 'bg-indigo-800/30 text-indigo-300' : 'bg-indigo-100 text-indigo-700'}`}>
                  <FiInfo className="inline mr-1" />
                  <strong>{totalLocations}</strong> unique 10-digit location codes will be generated.
                  <br />
                  <span className="text-xs opacity-70">Format: {formData.w_code || 'XX'}BBRRKKSS (Bay·Row·Rack·Shelf)</span>
                </div>
              )}
            </div>

            <button id="btn-create-warehouse" type="submit" disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 transition-all duration-300 shadow-lg shadow-indigo-500/30 active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2">
              <FiSave /> {loading ? 'Generating Layout...' : 'Create Warehouse & Generate Locations'}
            </button>
          </form>
        </div>

        {/* Warehouses List */}
        <div className={cardClass}>
          <h2 className="text-lg font-bold mb-5">Existing Warehouses</h2>
          <div className="space-y-3">
            {warehouses.map(wh => (
              <div key={wh.id} className={`rounded-xl p-4 flex items-center justify-between border transition-all ${isDark ? 'bg-gray-800 border-gray-700 hover:border-indigo-600' : 'bg-gray-50 border-gray-200 hover:border-indigo-300'}`}>
                <div>
                  <p className="font-bold text-sm">{wh.warehouse_name}</p>
                  <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    {wh.warehouse_code} {wh.w_code ? `· W-Code: ${wh.w_code}` : ''} {wh.no_of_bays ? `· ${wh.no_of_bays}B×${wh.no_of_rows}R×${wh.no_of_racks}K×${wh.no_of_shelves}S` : ''}
                  </p>
                </div>
                <button id={`btn-view-layout-${wh.id}`} onClick={() => viewLayout(wh)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition-colors font-semibold">
                  View Layout
                </button>
              </div>
            ))}
            {warehouses.length === 0 && (
              <p className={`text-center py-8 text-sm ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>No warehouses yet. Create your first one!</p>
            )}
          </div>
        </div>
      </div>

      {/* Layout Visualizer */}
      {layoutWarehouse && (
        <div className={cardClass}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <FiGrid className="text-indigo-500" /> {layoutWarehouse.warehouse_name} — Layout Grid
            </h2>
            <button onClick={() => setLayoutWarehouse(null)} className={`text-xs px-3 py-1.5 rounded-lg ${isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>Close</button>
          </div>

          <div className={`flex items-center gap-2 mt-2 mb-4 px-3 py-2 rounded-xl border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
            <FiSearch className="text-gray-400 shrink-0" />
            <input
              id="warehouse-layout-search"
              className="flex-1 bg-transparent text-sm focus:outline-none"
              placeholder="Search location, stock no., or description"
              value={layoutSearch}
              onChange={e => setLayoutSearch(e.target.value)}
            />
            <span className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>{filteredLocations.length} locations</span>
          </div>

          {/* Group by Bay */}
          <div className="space-y-4 max-h-[500px] overflow-y-auto">
            {Array.from(new Set(filteredLocations.map(l => l.bay_code))).map(bay => (
              <div key={bay}>
                <p className={`text-xs font-bold uppercase tracking-wider mb-2 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>Bay {bay}</p>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2">
                  {filteredLocations.filter(l => l.bay_code === bay).map(loc => {
                    const hasStock = loc.items && loc.items.length > 0;
                    return (
                      <button key={loc.location_code} id={`loc-${loc.location_code}`}
                        onClick={() => setSelectedCell(loc)}
                        title={loc.location_name}
                        className={`relative h-16 min-w-0 rounded-lg px-2 text-[0.65rem] leading-tight font-mono font-bold transition-all duration-200 border-2 overflow-hidden flex items-center justify-center
                          ${selectedCell?.location_code === loc.location_code
                            ? 'border-indigo-500 ring-2 ring-indigo-400/40 scale-105'
                            : hasStock
                              ? isDark ? 'bg-emerald-900/50 border-emerald-600 text-emerald-300' : 'bg-emerald-50 border-emerald-400 text-emerald-700'
                              : isDark ? 'bg-gray-800 border-gray-700 text-gray-400 hover:border-indigo-600' : 'bg-white border-gray-200 text-gray-500 hover:border-indigo-300'
                          }`}
                      >
                        <span className="block text-center break-all">{loc.location_code}</span>
                        {hasStock && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Selected Cell Detail */}
          {selectedCell && (
            <div className={`mt-4 p-4 rounded-xl border ${isDark ? 'bg-indigo-900/20 border-indigo-700' : 'bg-indigo-50 border-indigo-200'}`}>
              <p className="font-bold text-indigo-500 text-sm mb-2">Location: {selectedCell.location_code}</p>
              <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>{selectedCell.location_name}</p>
              <p className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                Bay: {selectedCell.bay_code} · Row: {selectedCell.row_code} · Rack: {selectedCell.rack_code} · Shelf: {selectedCell.shelf_code}
              </p>
              {selectedCell.items.length > 0 ? (
                <div className="mt-2 space-y-1">
                  {selectedCell.items.map((it, i) => (
                    <div key={i} className={`text-xs px-2 py-1 rounded-lg ${isDark ? 'bg-emerald-800/30 text-emerald-300' : 'bg-emerald-50 text-emerald-700'}`}>
                      {it.stock_number} — {it.item_name} · Qty: {Math.round(Number(it.qty_on_hand))} {it.unit}
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`mt-2 text-xs italic ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Empty location — no stock.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default WarehouseSetup;
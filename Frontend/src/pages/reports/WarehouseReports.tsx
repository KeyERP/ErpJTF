import React, { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import {
  FiCalendar,
  FiPackage,
  FiRefreshCw,
  FiBarChart2,
  FiPieChart as FiPieChartIcon,
  FiLayers
} from 'react-icons/fi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

const WarehouseReports: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [warehouseId, setWarehouseId] = useState('');
  const [viewMode, setViewMode] = useState<'all' | 'warehouse'>('all');
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [fastMovingData, setFastMovingData] = useState<any[]>([]);
  const [slowMovingData, setSlowMovingData] = useState<any[]>([]);
  const [receivedData, setReceivedData] = useState<any[]>([]);
  const [issuedData, setIssuedData] = useState<any[]>([]);
  const [occupancyData, setOccupancyData] = useState<any[]>([]);

  const [locations, setLocations] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [locationItems, setLocationItems] = useState<any[]>([]);
  const [itemLocations, setItemLocations] = useState<any[]>([]);

  const fetchWarehouses = async () => {
    try {
      const res = await authenticatedFetch('/api/reports/wms/warehouses_list');
      if (res.ok) {
        const result = await res.json();
        const list = Array.isArray(result) ? result : result.data || [];
        setWarehouses(list);
        if (!warehouseId && list.length) {
          setWarehouseId(String(list[0].id));
        }
      }
    } catch (err) {
      console.error('Failed to load warehouse list', err);
    }
  };

  const fetchMetadata = async (warehouseFilter = '') => {
    try {
      const [locsRes, itemsRes] = await Promise.all([
        authenticatedFetch(warehouseFilter ? `/api/master/locations?warehouse_id=${warehouseFilter}` : '/api/master/locations'),
        authenticatedFetch('/api/master/stock-items')
      ]);
      if (locsRes.ok) {
        const result = await locsRes.json();
        setLocations(Array.isArray(result) ? result : result.data || []);
      }
      if (itemsRes.ok) {
        const result = await itemsRes.json();
        setItems(Array.isArray(result) ? result : result.data || []);
      }
    } catch (err) {
      console.error('Failed to load location/item metadata', err);
    }
  };

  const fetchReports = async (selectedWarehouse = viewMode === 'warehouse' ? warehouseId : '') => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        startDate: dateRange.start,
        endDate: dateRange.end,
        warehouseId: selectedWarehouse || ''
      }).toString();

      const [fastRes, slowRes, receivedRes, issuedRes, occupancyRes] = await Promise.all([
        authenticatedFetch(`/api/reports/wms/fast_moving?${query}`),
        authenticatedFetch(`/api/reports/wms/slow_moving?${query}`),
        authenticatedFetch(`/api/reports/wms/warehouse_received?${query}`),
        authenticatedFetch(`/api/reports/wms/warehouse_issued?${query}`),
        authenticatedFetch(`/api/reports/wms/warehouse_occupancy?${query}`)
      ]);

      if (fastRes.ok) {
        const result = await fastRes.json();
        setFastMovingData(Array.isArray(result.data) ? result.data : []);
      }
      if (slowRes.ok) {
        const result = await slowRes.json();
        setSlowMovingData(Array.isArray(result.data) ? result.data : []);
      }
      if (receivedRes.ok) {
        const result = await receivedRes.json();
        setReceivedData(Array.isArray(result.data) ? result.data : []);
      }
      if (issuedRes.ok) {
        const result = await issuedRes.json();
        setIssuedData(Array.isArray(result.data) ? result.data : []);
      }
      if (occupancyRes.ok) {
        const result = await occupancyRes.json();
        setOccupancyData(Array.isArray(result.data) ? result.data : []);
      }
    } catch (err) {
      toast.error('Failed to load warehouse reports');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
    fetchMetadata();
  }, []);

  useEffect(() => {
    if (warehouses.length && !warehouseId) {
      setWarehouseId(String(warehouses[0].id));
    }
  }, [warehouses, warehouseId]);

  useEffect(() => {
    if (viewMode === 'warehouse') {
      fetchMetadata(warehouseId);
    } else {
      fetchMetadata();
    }
    setSelectedLocationId('');
    setSelectedItemId('');
    setLocationItems([]);
    setItemLocations([]);
  }, [viewMode, warehouseId]);

//   useEffect(() =>{
//     if (warehouses.length && !warehouseId) {
//         setWarehouseId(String(warehouses[0].id));
//     }
//   }, [warehouses, warehouseId]);

  useEffect(() => {
    if (warehouses.length) {
      fetchReports(viewMode === 'warehouse' ? warehouseId : '');
    }
  }, [viewMode]);

  const fetchLocationItems = async (locationId: string) => {
    if (!locationId) {
      setLocationItems([]);
      return;
    }
    try {
      const res = await authenticatedFetch(`/api/wms/balances?location_id=${locationId}`);
      if (res.ok) {
        const result = await res.json();
        setLocationItems(result.data || []);
      }
    } catch (err) {
      console.error('Failed to load items for location', err);
      setLocationItems([]);
    }
  };

  const fetchItemLocations = async (itemId: string) => {
    if (!itemId) {
      setItemLocations([]);
      return;
    }
    try {
      const res = await authenticatedFetch(`/api/wms/balances?item_id=${itemId}`);
      if (res.ok) {
        const result = await res.json();
        setItemLocations(result.data || []);
      }
    } catch (err) {
      console.error('Failed to load locations for item', err);
      setItemLocations([]);
    }
  };

// useEffect(() => {
//     if (warehouses.length) {
//         fetchReports(viewMode === 'warehouse' ? warehouseId : '');
//     }
// }, [viewMode]);

  const activeWarehouseName = useMemo(() => {
    return warehouses.find((w) => String(w.id) === String(warehouseId))?.warehouse_name || 'Warehouse';
  }, [warehouses, warehouseId]);

  const renderBarChart = (data: any[], color: string, horizontal = true) => {
    if (!Array.isArray(data) || !data.length) {
      return (
        <div className={`flex h-64 items-center justify-center rounded-2xl border ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-gray-200 bg-gray-50'} text-sm opacity-70`}>
          No data available for this view.
        </div>
      );
    }

    return (
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout={horizontal ? 'vertical' : 'horizontal'}
            margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
            <XAxis type={horizontal ? 'number' : 'category'} dataKey="value" stroke={isDark ? '#cbd5e1' : '#475569'} />
            <YAxis type={horizontal ? 'category' : 'number'} dataKey="name" stroke={isDark ? '#cbd5e1' : '#475569'} width={120} />
            <Tooltip />
            <Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const renderOccupancyCharts = () => {
    if (!Array.isArray(occupancyData) || !occupancyData.length) {
      return (
        <div className={`flex h-64 items-center justify-center rounded-2xl border ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-gray-200 bg-gray-50'} text-sm opacity-70`}>
          No occupancy data available.
        </div>
      );
    }

    return (
      <div className="grid gap-4 xl:grid-cols-2">
        {occupancyData.map((item) => {
          const occupied = Number(item.occupied_locations || 0);
          const total = Number(item.total_locations || 0);
          const empty = total - occupied;
          const data = [
            { name: 'Occupied', value: occupied },
            { name: 'Available', value: empty > 0 ? empty : 0 }
          ];

          return (
            <div key={item.warehouse_id} className={`rounded-3xl border p-5 ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-gray-200 bg-white'}`}>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h4 className={`text-sm font-bold ${theme.headingText}`}>{item.warehouse}</h4>
                  <p className={`text-xs ${theme.textSecondary}`}>{occupied}/{total} occupied locations</p>
                </div>
                <div className={`rounded-full px-3 py-1 text-xs font-semibold ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-gray-100 text-gray-600'}`}>
                  {Math.round((occupied / (total || 1)) * 100)}%
                </div>
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data} dataKey="value" innerRadius={50} outerRadius={80} paddingAngle={3}>
                      <Cell fill="#10b981" />
                      <Cell fill="#cbd5e1" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-10">
      <div className={`rounded-3xl border p-6 shadow-xl shadow-black/5 ${theme.cardBg} ${theme.borderColor}`}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50">From Date</label>
              <div className="relative">
                <FiCalendar className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-400' : 'text-slate-400'}`} />
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none transition-all ${isDark ? 'border-slate-700 bg-slate-800/70 text-white' : 'border-gray-200 bg-white text-gray-900'}`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50">To Date</label>
              <div className="relative">
                <FiCalendar className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-400' : 'text-slate-400'}`} />
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  className={`w-full rounded-xl border py-2.5 pl-10 pr-3 text-sm outline-none transition-all ${isDark ? 'border-slate-700 bg-slate-800/70 text-white' : 'border-gray-200 bg-white text-gray-900'}`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50">Warehouse Scope</label>
              <div className={`flex flex-wrap gap-1 rounded-xl border p-1 ${isDark ? 'border-slate-700 bg-slate-800/70' : 'border-gray-200 bg-gray-50'}`}>
                <button
                  type="button"
                  onClick={() => setViewMode('all')}
                  className={`flex-1 min-w-[140px] rounded-lg px-2 py-2 text-xs font-semibold transition-all ${viewMode === 'all' ? 'bg-cyan-600 text-white' : isDark ? 'text-slate-300' : 'text-gray-600'}`}
                >
                  All Warehouses
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('warehouse')}
                  className={`flex-1 min-w-[140px] rounded-lg px-2 py-2 text-xs font-semibold transition-all ${viewMode === 'warehouse' ? 'bg-cyan-600 text-white' : isDark ? 'text-slate-300' : 'text-gray-600'}`}
                >
                  Per Warehouse
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-50">Warehouse</label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                disabled={viewMode === 'all'}
                className={`rounded-xl border px-3 py-2.5 text-sm outline-none transition-all ${isDark ? 'border-slate-700 bg-slate-800/70 text-white' : 'border-gray-200 bg-white text-gray-900'}`}
              >
                <option value="">Select warehouse</option>
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.warehouse_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fetchReports(viewMode === 'warehouse' ? warehouseId : '')}
            disabled={loading}
            className={`flex items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 transition-all hover:bg-cyan-700 active:scale-95 ${loading ? 'cursor-not-allowed opacity-70' : ''}`}
          >
            <FiRefreshCw className={`${loading ? 'animate-spin' : ''}`} />
            Apply Filters
          </button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-cyan-600/10 p-2 text-cyan-600">
                <FiPackage size={18} />
              </div>
              <div>
                <h3 className={`text-lg font-black ${theme.headingText}`}>Location-wise Stock Items</h3>
                <p className={`text-sm ${theme.textSecondary}`}>Select a location to view items stored there</p>
              </div>
            </div>
          </div>

          <div className="mb-4 ml-12">
            <select
              value={selectedLocationId}
              onChange={(e) => {
                setSelectedLocationId(e.target.value);
                fetchLocationItems(e.target.value);
              }}
              className={`w-100 rounded-xl border px-3 py-2.5 text-sm outline-none transition-all ${isDark ? 'border-slate-700 bg-slate-800/70 text-white' : 'border-gray-200 bg-white text-gray-900'}`}
            >
              <option value="">Select location</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.location_code} {location.warehouse_name ? `(${location.warehouse_name})` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedLocationId ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Item</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Qty</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Unit</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Lot</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Serial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {locationItems.length ? locationItems.map((item) => (
                    <tr key={`${item.item_id}-${item.location_id}-${item.lot_number || 'nok'}`}>
                      <td className="px-4 py-3">{item.item_name || item.stock_number}</td>
                      <td className="px-4 py-3">{item.qty_on_hand}</td>
                      <td className="px-4 py-3">{item.unit || '-'}</td>
                      <td className="px-4 py-3">{item.lot_number || '-'}</td>
                      <td className="px-4 py-3">{item.serial_number || '-'}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td className="px-4 py-6 text-center text-sm text-slate-500" colSpan={5}>
                        No items available for this location.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={`flex h-64 items-center justify-center rounded-2xl border ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-gray-200 bg-gray-50'} text-sm opacity-70`}>
              Select a location to view items in stock.
            </div>
          )}
        </div>

        <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-cyan-600/10 p-2 text-cyan-600">
                <FiBarChart2 size={18} />
              </div>
              <div>
                <h3 className={`text-lg font-black ${theme.headingText}`}>Stock Item-wise Locations</h3>
                <p className={`text-sm ${theme.textSecondary}`}>Select an item to view its locations</p>
              </div>
            </div>
          </div>

          <div className="mb-4 ml-12">
              <select
              value={selectedItemId}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                fetchItemLocations(e.target.value);
              }}
              className={`w-100 rounded-xl border px-3 py-2.5 text-sm outline-none transition-all ${isDark ? 'border-slate-700 bg-slate-800/70 text-white' : 'border-gray-200 bg-white text-gray-900'}`}
            >
              <option value="">Select item</option>
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.description || item.stock_number}
                </option>
              ))}
            </select>
          </div>

          {selectedItemId ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Location</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Warehouse</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Qty</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Unit</th>
                    <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.12em] text-slate-500">Lot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {itemLocations.length ? itemLocations.map((row) => (
                    <tr key={`${row.location_id}-${row.warehouse_id}-${row.lot_number || 'nok'}`}>
                      <td className="px-4 py-3">{row.location_code || '-'}</td>
                      <td className="px-4 py-3">{row.warehouse_name || '-'}</td>
                      <td className="px-4 py-3">{row.qty_on_hand}</td>
                      <td className="px-4 py-3">{row.unit || '-'}</td>
                      <td className="px-4 py-3">{row.lot_number || '-'}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td className="px-4 py-6 text-center text-sm text-slate-500" colSpan={5}>
                        No locations found for this item.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={`flex h-64 items-center justify-center rounded-2xl border ${isDark ? 'border-slate-700 bg-slate-800/50' : 'border-gray-200 bg-gray-50'} text-sm opacity-70`}>
              Select an item to view its stored locations.
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-600/10 p-2 text-emerald-600">
                <FiLayers size={18} />
              </div>
              <div>
                <h3 className={`text-lg font-black ${theme.headingText}`}>Fast Moving Items</h3>
                <p className={`text-sm ${theme.textSecondary}`}>{viewMode === 'warehouse' ? `Top issuances for ${activeWarehouseName}` : 'Top issuances across all warehouses'}</p>
              </div>
            </div>
          </div>
          {renderBarChart(fastMovingData, '#10b981', true)}
        </div>

        <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-amber-600/10 p-2 text-amber-600">
                <FiLayers size={18} />
              </div>
              <div>
                <h3 className={`text-lg font-black ${theme.headingText}`}>Slow Moving Items</h3>
                <p className={`text-sm ${theme.textSecondary}`}>{viewMode === 'warehouse' ? `Lowest issuances for ${activeWarehouseName}` : 'Lowest issuances across all warehouses'}</p>
              </div>
            </div>
          </div>
          {renderBarChart(slowMovingData, '#f59e0b', true)}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-2xl bg-sky-600/10 p-2 text-sky-600">
              <FiBarChart2 size={18} />
            </div>
            <div>
              <h3 className={`text-lg font-black ${theme.headingText}`}>Stocks Received per Warehouse</h3>
              <p className={`text-sm ${theme.textSecondary}`}>GRN quantities by warehouse</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Array.isArray(receivedData) ? receivedData : []} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                <XAxis dataKey="name" stroke={isDark ? '#cbd5e1' : '#475569'} />
                <YAxis stroke={isDark ? '#cbd5e1' : '#475569'} />
                <Tooltip />
                <Bar dataKey="value" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-2xl bg-rose-600/10 p-2 text-rose-600">
              <FiBarChart2 size={18} />
            </div>
            <div>
              <h3 className={`text-lg font-black ${theme.headingText}`}>Stocks Issued per Warehouse</h3>
              <p className={`text-sm ${theme.textSecondary}`}>Issue quantities by warehouse</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Array.isArray(issuedData) ? issuedData : []} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e2e8f0'} />
                <XAxis dataKey="name" stroke={isDark ? '#cbd5e1' : '#475569'} />
                <YAxis stroke={isDark ? '#cbd5e1' : '#475569'} />
                <Tooltip />
                <Bar dataKey="value" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={`rounded-3xl border p-6 ${theme.cardBg} ${theme.borderColor}`}>
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-2xl bg-violet-600/10 p-2 text-violet-600">
            <FiPieChartIcon size={18} />
          </div>
          <div>
            <h3 className={`text-lg font-black ${theme.headingText}`}>Warehouse Occupancy</h3>
            <p className={`text-sm ${theme.textSecondary}`}>Occupied versus available locations for each warehouse</p>
          </div>
        </div>
        {renderOccupancyCharts()}
      </div>
    </div>
  );
};

export default WarehouseReports;
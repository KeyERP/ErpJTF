import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { FiDownload, FiMapPin, FiHome, FiLayers, FiLink } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';
import { formatLocationCode } from '../../utils/locationFormatter';

const WarehouseReports: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const navigate = useNavigate();

  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [summary, setSummary] = useState<any[]>([]);
  const [locationSummary, setLocationSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchMetadata();
    fetchReports();
  }, []);

  const fetchMetadata = async () => {
    try {
      const [whRes, locRes] = await Promise.all([
        authenticatedFetch('/api/master/warehouses'),
        authenticatedFetch('/api/master/locations'),
      ]);

      if (whRes.ok) {
        const data = await whRes.json();
        setWarehouses(Array.isArray(data) ? data : data.data || []);
      }

      if (locRes.ok) {
        const data = await locRes.json();
        setLocations(Array.isArray(data) ? data : data.data || []);
      }
    } catch (err) {
      toast.error('Failed to load warehouse metadata');
      console.error(err);
    }
  };

  const fetchReports = async () => {
    const parseReportData = (data: any) => {
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.data)) return data.data;
      return [];
    };

    setLoading(true);
    try {
      const [summaryRes, locationsRes] = await Promise.all([
        authenticatedFetch('/api/reports/inventory/warehouse_summary'),
        authenticatedFetch('/api/reports/inventory/warehouse_locations'),
      ]);

      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(parseReportData(data));
      }
      if (locationsRes.ok) {
        const data = await locationsRes.json();
        setLocationSummary(parseReportData(data));
      }
    } catch (err) {
      toast.error('Failed to load warehouse reports');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const totalStockValue = summary.reduce((acc, row) => acc + Number(row.total_stock_value || 0), 0);
  const totalQuantity = summary.reduce((acc, row) => acc + Number(row.total_quantity || 0), 0);
  const totalWarehouses = warehouses.length;
  const totalLocations = locations.length;

  const getLocationCode = (row: any) => {
    if (row.location_code) return row.location_code;
    return formatLocationCode(
      row.warehouse_number,
      row.bay_number,
      row.row_number,
      row.rack_number,
      row.shelf_number
    );
  };

  const handleExport = (reportType: 'warehouse_summary' | 'warehouse_locations', format: 'excel' | 'pdf') => {
    window.open(`/api/reports/inventory/${reportType}?format=${format}`, '_blank');
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-10">
      <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-xl shadow-black/5`}>
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                <FiLayers size={24} />
              </div>
              <div>
                <h2 className={`text-2xl font-extrabold ${theme.textPrimary}`}>Warehouse Management Reports</h2>
                <p className={`text-sm ${theme.textSecondary} opacity-70`}>Inventory control and warehouse location analytics for operational visibility.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/master/warehouse')}
                className={`flex items-center gap-2 px-4 py-3 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'} hover:shadow-lg transition-all`}
              >
                <FiHome /> Warehouse Master
              </button>
              <button
                onClick={() => navigate('/master/location')}
                className={`flex items-center gap-2 px-4 py-3 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'} hover:shadow-lg transition-all`}
              >
                <FiMapPin /> Location Master
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleExport('warehouse_summary', 'excel')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition-all`}
            >
              <FiDownload /> Export Warehouse Summary
            </button>
            <button
              onClick={() => handleExport('warehouse_locations', 'excel')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl border ${theme.borderColor} ${isDark ? 'text-white' : 'text-slate-700'} hover:bg-slate-100 transition-all`}
            >
              <FiDownload /> Export Location Snapshot
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
          <p className="text-xs uppercase font-bold opacity-60">Warehouses</p>
          <p className="text-3xl font-black mt-3 text-emerald-500">{totalWarehouses}</p>
          <p className={`text-sm ${theme.textSecondary} mt-2`}>Active warehouse locations available.</p>
        </div>
        <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
          <p className="text-xs uppercase font-bold opacity-60">Locations</p>
          <p className="text-3xl font-black mt-3 text-blue-500">{totalLocations}</p>
          <p className={`text-sm ${theme.textSecondary} mt-2`}>Configured shelves and racks in the system.</p>
        </div>
        <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
          <p className="text-xs uppercase font-bold opacity-60">Stock Value</p>
          <p className="text-3xl font-black mt-3 text-indigo-500">${totalStockValue.toLocaleString()}</p>
          <p className={`text-sm ${theme.textSecondary} mt-2`}>Current warehouse valuation.</p>
        </div>
        <div className={`p-8 rounded-3xl ${theme.cardBg} border ${theme.borderColor} shadow-xl shadow-black/5`}>
          <p className="text-xs uppercase font-bold opacity-60">Tracked Quantity</p>
          <p className="text-3xl font-black mt-3 text-amber-500">{totalQuantity.toLocaleString()}</p>
          <p className={`text-sm ${theme.textSecondary} mt-2`}>Total stock units across warehouses.</p>
        </div>
      </div>

      <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-xl shadow-black/5`}>
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h3 className={`text-xl font-bold ${theme.textPrimary}`}>Warehouse Inventory Summary</h3>
            <p className={`text-sm ${theme.textSecondary} opacity-70`}>Aggregated inventory control data per warehouse.</p>
          </div>
          <span className={`text-xs uppercase tracking-[0.2em] font-bold ${theme.textSecondary}`}>Updated {loading ? '...' : 'now'}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className={`${isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-slate-600'}`}>
              <tr>
                <th className="px-5 py-4 font-semibold">Warehouse</th>
                <th className="px-5 py-4 font-semibold">Code</th>
                <th className="px-5 py-4 font-semibold text-right">Total Qty</th>
                <th className="px-5 py-4 font-semibold text-right">Stock Value</th>
                <th className="px-5 py-4 font-semibold text-right">Distinct Items</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {summary.length > 0 ? summary.map((row, index) => (
                <tr key={index} className={`hover:${isDark ? 'bg-slate-900/50' : 'bg-slate-50'}`}>
                  <td className="px-5 py-4 font-semibold text-blue-500">{row.warehouse_name}</td>
                  <td className="px-5 py-4">{row.warehouse_code || 'N/A'}</td>
                  <td className="px-5 py-4 text-right">{Number(row.total_quantity || 0).toLocaleString()}</td>
                  <td className="px-5 py-4 text-right">${Number(row.total_stock_value || 0).toLocaleString()}</td>
                  <td className="px-5 py-4 text-right">{Number(row.distinct_items || 0)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500 italic">No warehouse summary data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-xl shadow-black/5`}>
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h3 className={`text-xl font-bold ${theme.textPrimary}`}>Location Stock Snapshot</h3>
            <p className={`text-sm ${theme.textSecondary} opacity-70`}>Location inventory details with warehouse hierarchy codes.</p>
          </div>
          <div className={`text-xs font-semibold uppercase tracking-[0.2em] ${theme.textSecondary}`}>Format: 02-02-03-04-03</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className={`${isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-100 text-slate-600'}`}>
              <tr>
                <th className="px-5 py-4 font-semibold">Location Code</th>
                <th className="px-5 py-4 font-semibold">Warehouse</th>
                <th className="px-5 py-4 font-semibold">Location Name</th>
                <th className="px-5 py-4 font-semibold text-right">Current Qty</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-200'}`}>
              {locationSummary.length > 0 ? locationSummary.map((row, index) => (
                <tr key={index} className={`hover:${isDark ? 'bg-slate-900/50' : 'bg-slate-50'}`}>
                  <td className="px-5 py-4 font-mono text-xs">{getLocationCode(row)}</td>
                  <td className="px-5 py-4">{row.warehouse_name || 'Unassigned'}</td>
                  <td className="px-5 py-4">{row.location_name || 'N/A'}</td>
                  <td className="px-5 py-4 text-right font-bold">{Number(row.quantity || 0).toLocaleString()}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-slate-500 italic">No location inventory data available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`p-6 rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-xl shadow-black/5`}>
        <div className="flex items-center gap-3">
          <FiLink size={20} className={isDark ? 'text-slate-300' : 'text-slate-500'} />
          <div>
            <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Warehouse Management Links</h3>
            <p className={`text-sm ${theme.textSecondary} opacity-70`}>Fast access to the warehouse and location setup screens.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <button
            onClick={() => navigate('/master/warehouse')}
            className={`px-5 py-4 rounded-3xl border ${theme.borderColor} ${isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'} hover:bg-blue-50 transition-all`}
          >
            <div className="flex items-center gap-3">
              <FiHome />
              <span>Go to Warehouse Management</span>
            </div>
          </button>
          <button
            onClick={() => navigate('/master/location')}
            className={`px-5 py-4 rounded-3xl border ${theme.borderColor} ${isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'} hover:bg-blue-50 transition-all`}
          >
            <div className="flex items-center gap-3">
              <FiMapPin />
              <span>Go to Location Management</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WarehouseReports;

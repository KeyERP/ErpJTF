import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSearch, FiMapPin, FiChevronDown, FiChevronUp, FiHome } from 'react-icons/fi';
import { Link } from 'react-router-dom';

interface ItemBalance {
  item_id: number;
  stock_number: string;
  item_name: string;
  unit: string;
  total_qty_on_hand: number;
  unit_price?: number;
  minimum_qty?: number;
  maximum_qty?: number;
}

interface LocationBalance {
  id: number;
  item_id: number;
  stock_number: string;
  item_name: string;
  unit: string;
  qty_on_hand: number;
  location_code: string;
  location_name: string;
  warehouse_name: string;
  lot_number: string;
  serial_number: string;
  unit_price: number;
  minimum_qty: number;
  maximum_qty: number;
}

const WmsStockBalance: React.FC = () => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [items, setItems] = useState<ItemBalance[]>([]);
  const [searchText, setSearchText] = useState('');
  const [expandedItem, setExpandedItem] = useState<number | null>(null);
  const [locationBalances, setLocationBalances] = useState<LocationBalance[]>([]);
  const [locationLoading, setLocationLoading] = useState(false);

  useEffect(() => {
    const fetchBalances = async () => {
      try {
        const res = await authenticatedFetch('/api/wms/balances');
        const data = await res.json();
        setItems(data.data || []);
      } catch { toast.error('Failed to load balances'); }
    };
    fetchBalances();
  }, []);

  const handleExpand = async (item: ItemBalance) => {
    if (expandedItem === item.item_id) {
      setExpandedItem(null);
      setLocationBalances([]);
      return;
    }
    setExpandedItem(item.item_id);
    setLocationLoading(true);
    try {
      const res = await authenticatedFetch(`/api/wms/balances?item_id=${item.item_id}`);
      const data = await res.json();
      setLocationBalances(data.data || []);
    } catch { toast.error('Failed to load location balances'); }
    finally { setLocationLoading(false); }
  };

  const filtered = items.filter(i =>
    i.stock_number?.toLowerCase().includes(searchText.toLowerCase()) ||
    i.item_name?.toLowerCase().includes(searchText.toLowerCase())
  );

  const cardClass = `rounded-2xl ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100 shadow-lg'}`;

  return (
    <div className={`min-h-screen p-6 space-y-6 ${isDark ? 'bg-gray-950 text-gray-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
            WMS Stock Balances
          </h1>
          <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Stock number wise on-hand balance with location breakdown
          </p>
        </div>
        <Link to="/dashboard" className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400' : 'hover:bg-gray-100 text-gray-500'}`}>
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      {/* Search */}
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}>
        <FiSearch className={isDark ? 'text-gray-500' : 'text-gray-400'} />
        <input id="wms-balance-search" className="flex-1 bg-transparent text-sm focus:outline-none placeholder-gray-400"
          placeholder="Search by stock number or item name..."
          value={searchText} onChange={e => setSearchText(e.target.value)} />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: items.length, color: 'from-indigo-500 to-purple-500' },
          { label: 'Total Qty On Hand', value: Math.round(items.reduce((s, i) => s + Number(i.total_qty_on_hand), 0)), color: 'from-emerald-500 to-teal-500' },
          { label: 'Items in Stock', value: items.filter(i => Number(i.total_qty_on_hand) > 0).length, color: 'from-blue-500 to-cyan-500' },
          { label: 'Filtered Results', value: filtered.length, color: 'from-orange-500 to-amber-500' },
        ].map(s => (
          <div key={s.label} className={`rounded-2xl p-4 text-white bg-gradient-to-br ${s.color} shadow-lg`}>
            <p className="text-xs font-semibold opacity-80 uppercase tracking-wider">{s.label}</p>
            <p className="text-2xl font-black mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Items List */}
      <div className={`${cardClass} overflow-hidden`}>
        <div className={`px-6 py-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-500">Stock Item Balances</h2>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {filtered.length === 0 && (
            <p className={`text-center py-12 text-sm ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>No stock items found.</p>
          )}
          {filtered.map(item => (
            <div key={item.item_id}>
              {/* Item Row */}
              <button id={`wms-bal-item-${item.item_id}`} onClick={() => handleExpand(item)}
                className={`w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors text-left`}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black text-white
                    ${Number(item.total_qty_on_hand) > 0 ? 'bg-gradient-to-br from-emerald-500 to-teal-500' : 'bg-gray-400'}`}>
                    {item.stock_number?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{item.stock_number}</p>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} max-w-xs truncate`}>{item.item_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs text-gray-500 font-medium">On Hand Balance</p>
                    <p className={`text-lg font-black ${Number(item.total_qty_on_hand) > 0 ? 'text-emerald-500' : 'text-red-400'}`}>
                      {Math.round(Number(item.total_qty_on_hand))} <span className="text-xs font-medium text-gray-400">{item.unit}</span>
                    </p>
                  </div>
                  {expandedItem === item.item_id ? <FiChevronUp className="text-indigo-500" /> : <FiChevronDown className="text-gray-400" />}
                </div>
              </button>

              {/* Expanded Location Breakdown */}
              {expandedItem === item.item_id && (
                <div className={`px-6 pb-4 ${isDark ? 'bg-gray-800/30' : 'bg-indigo-50/40'}`}>
                  {locationLoading ? (
                    <div className="py-4 flex justify-center">
                      <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
                    </div>
                  ) : (
                    <div className="pt-4 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-500 mb-3 flex items-center gap-2">
                        <FiMapPin /> Location Breakdown
                      </p>
                      {locationBalances.length === 0 ? (
                        <p className={`text-xs italic ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>No location records found.</p>
                      ) : (
                        <div className="overflow-hidden rounded-xl border">
                          <table className="min-w-full text-left text-xs">
                            <thead className={`${isDark ? 'bg-gray-900 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                              <tr>
                                <th className="px-3 py-2 font-semibold">Stock No.</th>
                                <th className="px-3 py-2 font-semibold">Description</th>
                                <th className="px-3 py-2 font-semibold">Location</th>
                                <th className="px-3 py-2 font-semibold">UOM</th>
                                <th className="px-3 py-2 font-semibold">Unit Price</th>
                                <th className="px-3 py-2 font-semibold">Min Qty</th>
                                <th className="px-3 py-2 font-semibold">Max Qty</th>
                                <th className="px-3 py-2 font-semibold text-right">Qty On Hand</th>
                              </tr>
                            </thead>
                            <tbody className={`${isDark ? 'divide-y divide-gray-800' : 'divide-y divide-gray-200'}`}>
                              {locationBalances.map(lb => (
                                <tr key={lb.id} className={`${isDark ? 'hover:bg-gray-800/50' : 'hover:bg-white'}`}>
                                  <td className="px-3 py-2 font-semibold text-indigo-500">{lb.stock_number || item.stock_number}</td>
                                  <td className="px-3 py-2" title={lb.item_name || item.item_name}>{lb.item_name || item.item_name}</td>
                                  <td className="px-3 py-2">
                                    <div className="font-mono text-[11px] font-bold text-indigo-500">{lb.location_code || 'N/A'}</div>
                                    <div className={`text-[10px] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{lb.location_name || lb.warehouse_name}</div>
                                  </td>
                                  <td className="px-3 py-2">{lb.unit || item.unit}</td>
                                  <td className="px-3 py-2">{Number(lb.unit_price ?? item.unit_price ?? 0).toFixed(2)}</td>
                                  <td className="px-3 py-2">{Math.round(Number(lb.minimum_qty ?? item.minimum_qty ?? 0))}</td>
                                  <td className="px-3 py-2">{Math.round(Number(lb.maximum_qty ?? item.maximum_qty ?? 0))}</td>
                                  <td className="px-3 py-2 text-right font-bold">{Math.round(Number(lb.qty_on_hand))}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WmsStockBalance;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import { demandDistributionService } from '../../services/demandDistributionService';
import { 
  Save, 
  Plus, 
  Trash2, 
  ArrowLeft, 
  Package, 
  FileText,
  ShoppingCart,
  User
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../contexts/AuthContext';

interface RequestItem {
  item_id: number | '';
  item_name: string;
  uom: string;
  quantity: number;
  stock_number: string;
}

const DemandRequestCreate: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [loading, setLoading] = useState(false);
  const [stockItems, setStockItems] = useState<any[]>([]);
  const [notes, setNotes] = useState('');
  const [justification, setJustification] = useState('');
  const [items, setItems] = useState<RequestItem[]>([
    { item_id: '', item_name: '', uom: '', quantity: 1, stock_number: '' }
  ]);

  useEffect(() => {
    fetchStockItems();
  }, []);

  const fetchStockItems = async () => {
    try {
      const res = await authenticatedFetch('/api/master/stock-items');
      if (res.ok) {
        const data = await res.json();
        setStockItems(Array.isArray(data) ? data : data.data || []);
      }
    } catch (err) {
      toast.error("Failed to load items");
    }
  };

  const handleItemChange = (index: number, itemId: string) => {
    const selectedItem = stockItems.find(s => s.id == itemId);
    const newItems = [...items];
    if (selectedItem) {
      newItems[index] = {
        ...newItems[index],
        item_id: selectedItem.id,
        item_name: selectedItem.description,
        uom: selectedItem.unit || '',
        stock_number: selectedItem.stock_number
      };
    } else {
      newItems[index] = { item_id: '', item_name: '', uom: '', quantity: 1, stock_number: '' };
    }
    setItems(newItems);
  };

  const handleQuantityChange = (index: number, qty: number) => {
    const newItems = [...items];
    newItems[index].quantity = qty;
    setItems(newItems);
  };

  const addItem = () => {
    setItems([...items, { item_id: '', item_name: '', uom: '', quantity: 1, stock_number: '' }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleSave = async () => {
    const validItems = items.filter(i => i.item_id !== '');
    if (validItems.length === 0) {
      toast.error("Please add at least one item");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        items: validItems,
        notes,
        justification
      };
      const response = await demandDistributionService.createRequest(payload);
      if (response.success) {
        toast.success('Demand request created successfully');
        navigate('/demand-distribution/requests');
      } else {
        toast.error(response.message || 'Failed to create request');
      }
    } catch (error) {
      toast.error('Error creating request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`p-6 max-w-5xl mx-auto space-y-6 ${theme.textPrimary}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/demand-distribution/requests')}
            className={`p-2 rounded-full transition-all ${
              isDark ? 'text-slate-400 hover:bg-slate-850' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>New Demand Request</h1>
            <p className={`mt-1 text-sm ${theme.textSecondary}`}>Fill in the details below to request stock items.</p>
          </div>
        </div>
        <button 
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-medium disabled:opacity-50"
        >
          {loading ? (
            <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <Save size={20} />
          )}
          <span>Submit Request</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Header Section */}
        <div className={`p-6 rounded-2xl border shadow-sm space-y-4 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`flex items-center gap-2 font-semibold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <FileText size={20} className="text-indigo-600" />
            <span>Request Information</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium mb-1.5 flex items-center gap-2 ${
                isDark ? 'text-slate-350' : 'text-slate-700'
              }`}>
                <User size={16} className="text-slate-400" />
                Requested By
              </label>
              <input 
                type="text"
                value={user?.name || 'Current User'}
                disabled
                className={`w-full p-2.5 rounded-lg cursor-not-allowed border ${
                  isDark ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-350' : 'text-slate-700'}`}>Remarks / Notes</label>
              <input 
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Brief notes..."
                className={`w-full p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all border ${
                  isDark ? 'bg-slate-950 border-slate-850 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </div>
          </div>

          <div className="pt-2">
            <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-350' : 'text-slate-700'}`}>Justification of Request</label>
            <textarea 
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Please explain why these items are needed..."
              required
              className={`w-full p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all min-h-[100px] border ${
                isDark ? 'bg-slate-950 border-slate-850 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            />
          </div>
        </div>

        {/* Items Section */}
        <div className={`rounded-2xl border shadow-sm overflow-hidden ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className={`p-6 border-b flex items-center justify-between ${
            isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'
          }`}>
            <div className={`flex items-center gap-2 font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <ShoppingCart size={20} className="text-indigo-600" />
              <span>Requested Items</span>
            </div>
            <button 
              onClick={addItem}
              className={`flex items-center gap-1.5 font-medium text-sm px-3 py-1.5 rounded-lg transition-all ${
                isDark ? 'text-indigo-400 hover:text-indigo-300 hover:bg-indigo-950/30' : 'text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50'
              }`}
            >
              <Plus size={18} />
              <span>Add Another Item</span>
            </button>
          </div>

          <div className="p-6">
            <div className="space-y-4">
              {items.map((item, index) => (
                <div key={index} className={`flex flex-col md:flex-row gap-4 p-4 rounded-xl border relative group animate-in fade-in slide-in-from-top-2 duration-300 ${
                  isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-100'
                }`}>
                  <div className="flex-1">
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ml-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}>Stock Item</label>
                    <select 
                      value={item.item_id}
                      onChange={(e) => handleItemChange(index, e.target.value)}
                      className={`w-full p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all border ${
                        isDark ? 'bg-slate-900 border-slate-850 text-white' : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    >
                      <option value="" className={isDark ? 'bg-slate-900 text-white' : ''}>Select an item...</option>
                      {stockItems.map(s => (
                        <option key={s.id} value={s.id} className={isDark ? 'bg-slate-900 text-white' : ''}>
                          {s.description} ({s.stock_number}) - {s.unit}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-full md:w-32">
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ml-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}>UOM</label>
                    <input 
                      type="text" 
                      value={item.uom}
                      readOnly
                      className={`w-full p-2.5 rounded-lg cursor-not-allowed border ${
                        isDark ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-slate-100 border-slate-200 text-slate-500'
                      }`}
                    />
                  </div>
                  <div className="w-full md:w-32">
                    <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ml-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}>Quantity</label>
                    <input 
                      type="number" 
                      min="1"
                      value={item.quantity}
                      onChange={(e) => handleQuantityChange(index, parseInt(e.target.value) || 0)}
                      className={`w-full p-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all border ${
                        isDark ? 'bg-slate-900 border-slate-850 text-white' : 'bg-white border-slate-200'
                      }`}
                    />
                  </div>
                  {items.length > 1 && (
                    <div className="flex items-end pb-1">
                      <button 
                        onClick={() => removeItem(index)}
                        className={`p-2.5 rounded-lg transition-all ${
                          isDark ? 'text-slate-500 hover:text-rose-400 hover:bg-rose-950/20' : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                        }`}
                        title="Remove Item"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            
            {items.filter(i => i.item_id).length === 0 && (
              <div className={`text-center py-8 rounded-2xl border border-dashed mt-4 ${
                isDark ? 'bg-slate-950/40 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-300 text-slate-500'
              }`}>
                <Package className="mx-auto text-slate-300 mb-2" size={48} />
                <p>No items selected. Click "Add Another Item" to begin.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemandRequestCreate;


import React, { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '../../contexts/ThemeContext';

interface Criteria {
  id: number;
  name: string;
  description: string;
  max_points: number;
}

const CriteriaSettings: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  
  const [criteria, setCriteria] = useState<Criteria[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', max_points: 10 });

  useEffect(() => {
    fetchCriteria();
  }, []);

  const fetchCriteria = async () => {
    try {
      const response = await authenticatedFetch('/api/procurement/criteria');
      const data = await response.json();
      if (data.success) {
        setCriteria(data.data);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to fetch criteria');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await authenticatedFetch('/api/procurement/criteria', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Criteria added successfully');
        setFormData({ name: '', description: '', max_points: 10 });
        setShowAddForm(false);
        fetchCriteria();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to add criteria');
    }
  };

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>Evaluation Criteria Settings</h1>
          <p className={`mt-1 text-sm ${theme.textSecondary}`}>Manage the criteria used for evaluating RFQs.</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Criteria
        </button>
      </div>

      {showAddForm && (
        <div className={`p-6 rounded-2xl border shadow-sm mb-6 ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-lg font-bold mb-4 ${theme.headingText}`}>Add New Criteria</h2>
          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Criteria Name</label>
                <input
                  type="text"
                  required
                  className={`mt-1.5 block w-full rounded-xl p-2.5 border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-905'
                  }`}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className={`block text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Max Points</label>
                <input
                  type="number"
                  required
                  min="1"
                  className={`mt-1.5 block w-full rounded-xl p-2.5 border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-905'
                  }`}
                  value={formData.max_points}
                  onChange={(e) => setFormData({ ...formData, max_points: parseInt(e.target.value) || 10 })}
                />
              </div>
              <div className="md:col-span-3">
                <label className={`block text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Description</label>
                <textarea
                  className={`mt-1.5 block w-full rounded-xl p-2.5 border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-905'
                  }`}
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                ></textarea>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className={`px-5 py-2.5 border rounded-xl font-semibold transition-all duration-200 active:scale-95 ${
                  isDark 
                    ? 'border-slate-805 hover:bg-slate-800 text-slate-300' 
                    : 'border-slate-200 hover:bg-slate-50 text-slate-650'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl shadow-md hover:shadow-lg active:scale-95 font-semibold transition-all duration-200"
              >
                Save Criteria
              </button>
            </div>
          </form>
        </div>
      )}

      <div className={`rounded-2xl border shadow-sm overflow-hidden ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`text-xs uppercase tracking-wider font-semibold border-b ${
                isDark
                  ? 'bg-slate-950/40 text-slate-400 border-slate-800'
                  : 'bg-slate-50 text-slate-500 border-slate-100'
              }`}>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Max Points</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {loading ? (
                <tr>
                  <td colSpan={3} className={`px-6 py-8 text-center ${theme.textSecondary}`}>
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <div className="h-6 w-6 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
                      <span>Loading criteria...</span>
                    </div>
                  </td>
                </tr>
              ) : criteria.length === 0 ? (
                <tr>
                  <td colSpan={3} className={`px-6 py-8 text-center ${theme.textSecondary}`}>No criteria found</td>
                </tr>
              ) : (
                criteria.map((c) => (
                  <tr key={c.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/50'}`}>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.name}</td>
                    <td className={`px-6 py-4 text-sm ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>{c.description}</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.max_points}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CriteriaSettings;

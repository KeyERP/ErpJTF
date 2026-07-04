import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Pencil, X, Check, AlertTriangle } from 'lucide-react';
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

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', max_points: 10 });

  // Delete confirm state
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    fetchCriteria();
  }, []);

  const fetchCriteria = async () => {
    setLoading(true);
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

  const startEdit = (c: Criteria) => {
    setEditingId(c.id);
    setEditForm({ name: c.name, description: c.description, max_points: c.max_points });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: '', description: '', max_points: 10 });
  };

  const handleEditSubmit = async (id: number) => {
    try {
      const response = await authenticatedFetch(`/api/procurement/criteria/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm)
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Criteria updated successfully');
        cancelEdit();
        fetchCriteria();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to update criteria');
    }
  };

  const handleDelete = async (id: number) => {
    setDeleteLoading(true);
    try {
      const response = await authenticatedFetch(`/api/procurement/criteria/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        toast.success('Criteria deleted successfully');
        setDeletingId(null);
        fetchCriteria();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error('Failed to delete criteria');
    } finally {
      setDeleteLoading(false);
    }
  };

  const inputClass = `mt-1.5 block w-full rounded-xl p-2.5 border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
    isDark ? 'bg-slate-950 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-gray-300 text-slate-900 placeholder-slate-400'
  }`;

  const labelClass = `block text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`;

  return (
    <div className={`p-6 max-w-7xl mx-auto space-y-6 ${theme.textPrimary}`}>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div>
          <h1 className={`text-3xl font-bold tracking-tight ${theme.headingText}`}>Evaluation Criteria Settings</h1>
          <p className={`mt-1 text-sm ${theme.textSecondary}`}>
            Manage the criteria used for evaluating suppliers in RFQs. Set higher max points for more important criteria.
          </p>
        </div>
        <button
          onClick={() => { setShowAddForm(!showAddForm); cancelEdit(); setDeletingId(null); }}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg active:scale-95 font-semibold"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showAddForm ? 'Cancel' : 'Add Criteria'}
        </button>
      </div>

      {/* Info Banner */}
      <div className={`flex items-start gap-3 p-4 rounded-xl border ${
        isDark ? 'bg-indigo-950/30 border-indigo-900/40 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-800'
      }`}>
        <div className="mt-0.5 shrink-0">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10A8 8 0 11 2 10a8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
          </svg>
        </div>
        <p className="text-xs font-medium leading-relaxed">
          <span className="font-bold">Tip:</span> Assign higher <span className="font-bold">Max Points</span> to more important criteria (e.g., Quality = 30, Price = 25). During evaluation, users can award any score from 0 up to the max — this naturally weights your priorities.
        </p>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className={`p-6 rounded-2xl border shadow-sm ${
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <h2 className={`text-lg font-bold mb-4 ${theme.headingText}`}>Add New Criteria</h2>
          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className={labelClass}>Criteria Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Product Quality"
                  className={inputClass}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Max Points *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  placeholder="e.g. 25"
                  className={`mt-1.5 block w-full rounded-xl p-2.5 border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-905'
                  }`}
                  value={formData.max_points}
                  onChange={(e) => setFormData({ ...formData, max_points: parseInt(e.target.value) || 10 })}
                />
                <p className={`mt-1 text-xs ${theme.textSecondary}`}>Higher = more important</p>
              </div>
              <div className="md:col-span-3">
                <label className={`block text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Description</label>
                <textarea
                  className={`mt-1.5 block w-full rounded-xl p-2.5 border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all ${
                    isDark ? 'bg-slate-950 border-slate-850 text-white' : 'bg-white border-gray-300 text-slate-905'
                  }`}
                  rows={2}
                  placeholder="Briefly describe what this criteria measures..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className={`px-5 py-2.5 border rounded-xl font-semibold transition-all duration-200 active:scale-95 ${
                  isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-50 text-slate-600'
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
                isDark ? 'bg-slate-950/40 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-100'
              }`}>
                <th className="px-6 py-4 w-8">#</th>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4 text-center">Max Points</th>
                <th className="px-6 py-4 text-center">Weight</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
              {loading ? (
                <tr>
                  <td colSpan={6} className={`px-6 py-10 text-center ${theme.textSecondary}`}>
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <div className="h-6 w-6 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
                      <span>Loading criteria...</span>
                    </div>
                  </td>
                </tr>
              ) : criteria.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`px-6 py-12 text-center ${theme.textSecondary}`}>
                    <div className="flex flex-col items-center gap-2">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                        <Plus className="w-5 h-5 opacity-40" />
                      </div>
                      <p className="font-medium text-sm">No evaluation criteria yet</p>
                      <p className="text-xs opacity-60">Click "Add Criteria" to create your first one</p>
                    </div>
                  </td>
                </tr>
              ) : (() => {
                const totalPoints = criteria.reduce((sum, c) => sum + c.max_points, 0);
                return criteria.map((c, idx) => {
                  const weight = totalPoints > 0 ? Math.round((c.max_points / totalPoints) * 100) : 0;
                  const isEditing = editingId === c.id;
                  const isDeleting = deletingId === c.id;

                  if (isEditing) {
                    return (
                      <tr key={c.id} className={`transition-colors ${isDark ? 'bg-indigo-950/20' : 'bg-indigo-50/60'}`}>
                        <td className="px-6 py-3 text-xs font-bold text-indigo-500">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <input
                            autoFocus
                            type="text"
                            required
                            value={editForm.name}
                            onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                            className={`w-full rounded-lg px-2.5 py-1.5 text-sm border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
                              isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-300 text-slate-900'
                            }`}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={editForm.description}
                            onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                            className={`w-full rounded-lg px-2.5 py-1.5 text-sm border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
                              isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-300 text-slate-900'
                            }`}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min="1"
                            max="100"
                            value={editForm.max_points}
                            onChange={e => setEditForm({ ...editForm, max_points: parseInt(e.target.value) || 10 })}
                            className={`w-20 mx-auto block rounded-lg px-2.5 py-1.5 text-sm text-center border focus:ring-2 focus:ring-indigo-500/20 focus:outline-none ${
                              isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-300 text-slate-900'
                            }`}
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-xs font-semibold ${theme.textSecondary}`}>—</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleEditSubmit(c.id)}
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-all active:scale-95"
                            >
                              <Check className="w-3.5 h-3.5" /> Save
                            </button>
                            <button
                              onClick={cancelEdit}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95 ${
                                isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                              }`}
                            >
                              <X className="w-3.5 h-3.5" /> Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  if (isDeleting) {
                    return (
                      <tr key={c.id} className={`transition-colors ${isDark ? 'bg-rose-950/20' : 'bg-rose-50/60'}`}>
                        <td colSpan={6} className="px-6 py-3">
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                              <span className={`text-sm font-medium ${isDark ? 'text-rose-300' : 'text-rose-700'}`}>
                                Delete <span className="font-bold">"{c.name}"</span>? This cannot be undone.
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => handleDelete(c.id)}
                                disabled={deleteLoading}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-lg text-xs font-semibold transition-all active:scale-95"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {deleteLoading ? 'Deleting...' : 'Confirm Delete'}
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95 ${
                                  isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                }`}
                              >
                                <X className="w-3.5 h-3.5" /> Cancel
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={c.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50/50'}`}>
                      <td className={`px-6 py-4 text-xs font-bold ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>{idx + 1}</td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.name}</td>
                      <td className={`px-6 py-4 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{c.description || <span className="opacity-40 italic">No description</span>}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center justify-center px-3 py-1 rounded-lg text-sm font-extrabold ${
                          isDark ? 'bg-indigo-950/40 text-indigo-300' : 'bg-indigo-50 text-indigo-700'
                        }`}>{c.max_points}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{weight}%</span>
                          <div className={`w-16 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"
                              style={{ width: `${weight}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => { startEdit(c); setDeletingId(null); setShowAddForm(false); }}
                            className={`p-2 rounded-lg transition-all ${
                              isDark ? 'text-slate-500 hover:text-indigo-400 hover:bg-indigo-950/30' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'
                            }`}
                            title="Edit criteria"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { setDeletingId(c.id); cancelEdit(); setShowAddForm(false); }}
                            className={`p-2 rounded-lg transition-all ${
                              isDark ? 'text-slate-600 hover:text-rose-400 hover:bg-rose-950/30' : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50'
                            }`}
                            title="Delete criteria"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
            {!loading && criteria.length > 0 && (
              <tfoot>
                <tr className={`border-t text-xs font-semibold ${
                  isDark ? 'bg-slate-950/40 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-100 text-slate-500'
                }`}>
                  <td colSpan={3} className="px-6 py-3 text-right uppercase tracking-wider">Total Max Points:</td>
                  <td className="px-6 py-3 text-center">
                    <span className={`font-extrabold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {criteria.reduce((sum, c) => sum + c.max_points, 0)}
                    </span>
                  </td>
                  <td colSpan={2} className="px-6 py-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

export default CriteriaSettings;




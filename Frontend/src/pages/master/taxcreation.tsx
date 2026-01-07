import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns
const columns = [
  { id: 'id', label: 'Tax ID', type: 'number' as const },
  { id: 'tax_code', label: 'Tax Code', type: 'string' as const },
  { id: 'tax_name', label: 'Tax Name', type: 'string' as const },
  { id: 'tax_rate', label: 'Tax Rate', type: 'number' as const },
  { id: 'tax_description', label: 'Description', type: 'string' as const },
  { id: 'start_date', label: 'Start Date', type: 'date' as const },
  { id: 'expire_date', label: 'Expire Date', type: 'date' as const },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'tax_creation_status', label: 'Status', type: 'number' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const Tax_creation: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTaxes = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/tax-creations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const payload = await res.json();
      setRows(payload.data || payload || []);
    } catch (err: any) {
      console.error('Failed to fetch taxes:', err);
      toast.error(err.message || 'Failed to load taxes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaxes();
  }, []);

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/tax-creations/${formData.id}` : '/api/master/tax-creations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const payload = await res.json();

      if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

      const saved = payload.data ?? payload;
      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Tax updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Tax created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save tax:', err);
      toast.error(err.message || 'Save failed');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete tax "${row.tax_name}"?`)) return;
    try {
      const res = await fetch(`/api/master/tax-creations/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Tax deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete tax:', err);
      toast.error(err.message || 'Failed to delete tax');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Tax Creation</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchTaxes}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Tax_creation;

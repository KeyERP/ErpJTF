import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'section_number', label: 'Section Number', type: 'string' as const },
  { id: 'department_number', label: 'Department Number', type: 'string' as const },
  { id: 'section_name', label: 'Section Name', type: 'string' as const },
  { id: 'section_description', label: 'Section Description', type: 'string' as const },

  { id: 'remark', label: 'Remark', type: 'string' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

  { id: 'section_status', label: 'Status', type: 'boolean' as const },

  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },

  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const Section: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // =========================
  // FETCH
  // =========================
  const fetchSections = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/sections');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch sections:', err);
      toast.error('Failed to load sections');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  const handleRefresh = () => fetchSections();

  // =========================
  // CREATE & UPDATE
  // =========================
  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit
      ? `/api/master/sections/${formData.id}`
      : '/api/master/sections';

    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await res.json()
        : await res.text();

      if (!res.ok) {
        const msg =
          typeof payload === 'string'
            ? payload
            : payload?.message || payload?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      const saved = payload?.data ?? payload;

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Section updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Section created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save section:', err);
      toast.error(err?.message || 'Section save failed');
    }
  };

  // =========================
  // DELETE
  // =========================
  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete section ${row.section_name}?`)) return;

    try {
      const res = await fetch(`/api/master/sections/${row.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      setRows(prev => prev.filter(r => r.id !== row.id));
      toast.success('Section deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete section:', err);
      toast.error(err?.message || 'Failed to delete section');
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>
          Section Management
        </h2>
        <Link
          to="/dashboard"
          className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`}
          title="Back to Dashboard"
        >
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => {}}
        onEdit={() => {}}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
      />
    </div>
  );
};

export default Section;

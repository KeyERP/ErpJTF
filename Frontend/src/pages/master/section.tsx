import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'section_number', label: 'Section Number', type: 'string' as const },
  { id: 'department_number', label: 'Department Number', type: 'string' as const, required: true },
  { id: 'section_name', label: 'Section Name', type: 'string' as const, required: true },
  { id: 'section_description', label: 'Section Description', type: 'string' as const },
  { id: 'remark', label: 'Remark', type: 'string' as const },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'section_status', label: 'Status', type: 'boolean' as const, required: true },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const Section: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSections = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/sections');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch sections:', err);
      toast.error(err.message || 'Failed to load sections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  const handleRefresh = () => fetchSections();

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/sections/${formData.id}` : '/api/master/sections';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        section_number: formData.section_number,
        department_number: formData.department_number,
        section_name: formData.section_name,
        section_description: formData.section_description,
        remark: formData.remark,
        section_status: formData.section_status,
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await res.json()
        : await res.text();

      if (!res.ok) {
        throw new Error(typeof payload === 'string' ? payload : payload?.message || `HTTP ${res.status}`);
      }

      let saved = null;
      if (payload && typeof payload === 'object') saved = payload.data ?? payload;
      if (!saved && res.status >= 200 && res.status < 300) saved = { ...formData };

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Section updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Section saved successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save section:', err);
      toast.error(err?.message || 'Section save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete section ${row.section_name || row.id}?`)) return;

    try {
      const res = await fetch(`/api/master/sections/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Section deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete section:', err);
      toast.error(err.message || 'Failed to delete section');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'section_number', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Section</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Section;

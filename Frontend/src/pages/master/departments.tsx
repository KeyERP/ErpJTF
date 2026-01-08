import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'department_number', label: 'Department Number', type: 'string' as const },
  { id: 'department_name', label: 'Department Name', type: 'string' as const },
  { id: 'department_description', label: 'Department Description', type: 'string' as const },
  { id: 'remark', label: 'Remark', type: 'string' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

  { id: 'department_status', label: 'Status', type: 'number' as const },

  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'string' as const },

  { id: 'created_at', label: 'Created At', type: 'string' as const },
  { id: 'updated_at', label: 'Updated At', type: 'string' as const },
];

const Department: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/departments');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch departments:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const handleRefresh = () => fetchDepartments();
  // CREATE & UPDATE
  // =========================
  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/departments/${formData.id}` : '/api/master/departments';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        department_number: formData.department_number,
        department_name: formData.department_name,
        department_description: formData.department_description,
        remark: formData.remark,
        department_status: formData.department_status,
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
        const msg =
          typeof payload === 'string'
            ? payload
            : payload?.message || payload?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      // normalize saved row
      let saved = null;
      if (payload && typeof payload === 'object') {
        saved = payload.data ?? payload;
      }
      if (!saved && res.status >= 200 && res.status < 300) {
        saved = { ...formData };
      }

      if (!saved) throw new Error('Server did not return saved department');

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Department updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Department created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save department:', err);
      toast.error(err?.message || 'Department save failed. Check backend.');
    }
  };

  // =========================
  // DELETE
  // =========================
  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete department ${row.department_name}?`)) return;

    try {
      const res = await fetch(`/api/master/departments/${row.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Department deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete department:', err);
      toast.error(err.message || 'Failed to delete department');
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Department Management</h2>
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
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
      />
    </div>
  );
};

export default Department;

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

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
  const [showForm, setShowForm] = useState(false);

  // =========================
  // FETCH (same as Users)
  // =========================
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
  const handleAdd = () => setShowForm(true);

  // =========================
  // CREATE (same as Users)
  // =========================
  const handleFormSubmit = async (newDepartment: any) => {
    try {
      const res = await fetch('/api/master/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDepartment),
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

      // normalize created row
      let created = null;
      if (payload && typeof payload === 'object') {
        created = payload.data ?? payload;
      }

      if (!created && res.status === 201) {
        created = { ...newDepartment };
      }

      if (!created) {
        throw new Error('Server did not return created department');
      }

      setRows((prev) => [...prev, created]);
      setShowForm(false);
    } catch (err: any) {
      console.error('Failed to add department:', err);
      alert(err?.message || 'Department creation failed. Check backend.');
    }
  };

  const handleEdit = (row: any) => {
    console.log('Edit department', row);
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
    } catch (err) {
      console.error('Failed to delete department:', err);
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Department Management</h2>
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
        onAdd={handleAdd}
        onEdit={(r) => handleEdit(r)}
        onDelete={(r) => handleDelete(r)}
      />

      {showForm && (
        <DynamicForm
          columns={columns.filter(
            (col) =>
              ![
                'id',
                'created_at',
                'updated_at',
                'deleted_at',
                'deleted_by',
                'created_by',
                'updated_by',
              ].includes(col.id)
          )}
          onClose={() => setShowForm(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
};

export default Department;

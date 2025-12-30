// src/pages/master/department.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

export const columns = [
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

  // Fetch departments from backend
  const fetchDepartments = async () => {
    setLoading(true);
    try {
      // Make sure your backend route exists:
      // app.use("/api/master", masterRoutes)
      // and inside masterRoutes -> departments.routes.js mounted at "/departments"
      const res = await fetch('/api/master/departments');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();

      // Your base.controller currently returns an array directly for list()
      // but your users.tsx assumes { ok:true, data:[...] }.
      // So we support BOTH shapes safely:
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

  // Handlers
  const handleRefresh = () => fetchDepartments();

  const handleAdd = () => setShowForm(true);

  const handleFormSubmit = async (newDepartment: any) => {
    try {
      const res = await fetch('/api/master/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDepartment),
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const saved = await res.json();
      // POST in your base.controller returns the created row directly
      setRows((prev) => [...prev, saved]);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to add department:', err);
    }
  };

  const handleEdit = (department: any) => {
    console.log('Edit department clicked', department);
    // Optional: implement edit modal (PUT)
  };

  const handleDelete = async (department: any) => {
    if (!window.confirm(`Are you sure you want to delete department ${department.department_name}?`)) return;

    try {
      // Your base.controller DELETE is a "soft delete" (sets is_active false)
      // For departments you have department_status / deleted_at etc.
      // Still, your route currently calls remove, so this works.
      const res = await fetch(`/api/master/departments/${department.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      // Remove from UI list
      setRows((prev) => prev.filter((r) => r.id !== department.id));
    } catch (err) {
      console.error('Failed to delete department:', err);
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-base font-medium">Department Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} underline hover:underline`}>
          Back to Dashboard
        </Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={handleAdd}
        onEdit={(row) => handleEdit(row)}
        onDelete={(row) => handleDelete(row)}
      />

      {showForm && (
        <DynamicForm
          columns={columns.filter(
            (col) =>
              col.id !== 'id' &&
              col.id !== 'created_at' &&
              col.id !== 'updated_at'
          )}
          onClose={() => setShowForm(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
};

export default Department;

// src/pages/master/users.tsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

// const columns = [
//   { id: 'id', label: 'ID', type: 'number' as const },
//   { id: 'name', label: 'Username', type: 'string' as const },
//   { id: 'email', label: 'Email', type: 'string' as const },
//   { id: 'full_name', label: 'Full Name', type: 'string' as const },
//   { id: 'role', label: 'Role', type: 'string' as const },
//   { id: 'is_active', label: 'Active', type: 'number' as const },
//   { id: 'created_at', label: 'Created At', type: 'string' as const },
//   { id: 'updated_at', label: 'Updated At', type: 'string' as const },
// ];

export const columns = [
  { id: 'id', label: 'User ID', type: 'number' as const },
  { id: 'name', label: 'Name', type: 'string' as const },
  { id: 'email', label: 'Email', type: 'string' as const },
  { id: 'email_verified_at', label: 'Email Verified At', type: 'date' as const },
  { id: 'password', label: 'Password', type: 'string' as const },
  { id: 'remember_token', label: 'Remember Token', type: 'string' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
  { id: 'is_active', label: 'Status', type: 'boolean' as const },
];

const Users: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/users');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRefresh = () => fetchUsers();
  const handleAdd = () => setShowForm(true);

  const handleFormSubmit = async (newUser: any) => {
    try {
      const res = await fetch('/api/master/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await res.json() : await res.text();

      if (!res.ok) {
        const msg = typeof payload === 'string' ? payload : payload?.message || payload?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      // support both shapes: created object directly or { data: created }
      let created = null;
      if (payload && typeof payload === 'object') created = payload.data ?? payload;
      // fallback: if server returned no body but status 201, use submitted data
      if (!created && res.status === 201) created = { ...newUser };

      if (!created) throw new Error('Server did not return created user data');

      setRows((prev) => [...prev, created]);
      setShowForm(false);
    } catch (err: any) {
      console.error('Failed to add user:', err);
      alert(err?.message || 'User create failed. Check backend console.');
    }
  };

  const handleEdit = (row: any) => {
    console.log('Edit user', row);
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete user ${row.username}?`)) return;
    try {
      const res = await fetch(`/api/master/users/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      console.error('Failed to delete user:', err);
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-base font-medium">User Management</h2>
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
        onEdit={(r) => handleEdit(r)}
        onDelete={(r) => handleDelete(r)}
      />

      {showForm && (
        <DynamicForm columns={columns} onClose={() => setShowForm(false)} onSubmit={handleFormSubmit} />
      )}
    </div>
  );
};

export default Users;


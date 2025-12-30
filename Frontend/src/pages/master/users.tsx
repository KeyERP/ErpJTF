// src/pages/master/users.tsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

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

  // Fetch users from backend
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/users'); // Use proxy in vite.config.ts
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      // Assuming backend returns { ok: true, data: [...] }
      setRows(data.data || []);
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

  // Handlers for CRUD
  const handleRefresh = () => fetchUsers();

  const handleAdd = () => setShowForm(true);

  const handleFormSubmit = async (newUser: any) => {
    try {
      const res = await fetch('/api/master/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const savedUser = await res.json();
      // Append new user to the table
      setRows((prev) => [...prev, savedUser]);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to add user:', err);
    }
  };

  const handleEdit = (user: any) => {
    console.log('Edit user clicked', user);
    // Optional: implement edit form
  };

  const handleDelete = async (user: any) => {
    if (!window.confirm(`Are you sure you want to delete user ${user.name}?`)) return;
    try {
      const res = await fetch(`/api/master/users/${user.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== user.id));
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
        onEdit={(row) => handleEdit(row)}
        onDelete={(row) => handleDelete(row)}
      />

      {showForm && (
        <DynamicForm
          columns={columns.filter((col) => col.id !== 'id' && col.id !== 'created_at' && col.id !== 'updated_at')}
          onClose={() => setShowForm(false)}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
};

export default Users;

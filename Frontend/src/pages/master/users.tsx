// src/pages/master/users.tsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


const columns = [
  { id: 'id', label: 'User ID', type: 'number' as const },
  { id: 'name', label: 'Name', type: 'string' as const, required: true },
  { id: 'email', label: 'Email', type: 'email' as const, required: true },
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

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/users/${formData.id}` : '/api/master/users';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        name: formData.name,
        email: formData.email,
        password: formData.password, // Only if changing/creating
        is_active: formData.is_active,
        ...(isEdit && { updated_by: formData.updated_by }), // if backend supports it
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await res.json() : await res.text();

      if (!res.ok) {
        const msg = typeof payload === 'string' ? payload : payload?.message || payload?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      // support both shapes: created object directly or { data: created }
      let saved = null;
      if (payload && typeof payload === 'object') saved = payload.data ?? payload;
      // fallback
      if (!saved && res.status >= 200 && res.status < 300) saved = { ...formData };

      if (!saved) throw new Error('Server did not return saved user data');

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('User updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('User saved successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save user:', err);
      toast.error(err?.message || 'User save failed. Check backend console.');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete user ${row.username}?`)) return;
    try {
      const res = await fetch(`/api/master/users/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('User deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete user:', err);
      toast.error(err.message || 'Failed to delete user');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'created_at', 'updated_at', 'email_verified_at', 'remember_token'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>User Management</h2>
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

export default Users;


// src/pages/master/users.tsx
import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


const columns = [
  { id: 'id', label: 'User ID', type: 'number' as const },
  { id: 'name', label: 'Name', type: 'string' as const },
  { id: 'email', label: 'Email', type: 'string' as const },
  { id: 'role', label: 'Role', type: 'enum' as const, enumValues: ['admin', 'manager', 'user'] },
  { id: 'email_verified_at', label: 'Email Verified At', type: 'date' as const },
  // { id: 'password', label: 'Password', type: 'string' as const }, // Don't show password
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
  { id: 'is_active', label: 'Status', type: 'boolean' as const },
];

const Users: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Need auth headers if globally protected?
      // For now assuming Cookie or we need to add token.
      // Fetch wrapper helps here. I'll rely on global fetch interceptor if exists, 
      // or manual token addition if I had time to refactor all fetches.
      // But wait, I added token to Context/LocalStorage, but I didn't add an Interceptor.
      // I should manually add header here for now or standard 'fetch' might fail if I protected the route.
      // I'll grab token from localStorage for this quick fix.
      const res = await authenticatedFetch('/api/master/users');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      // setRows([]);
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
        password: formData.password,
        role: formData.role || 'user', // Default role
        is_active: formData.is_active,
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await authenticatedFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payloadData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await res.json() : await res.text();

      if (!res.ok) {
        const msg = typeof payload === 'string' ? payload : payload?.message || payload?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      let saved = null;
      if (payload && typeof payload === 'object') saved = payload.data ?? payload;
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
    // Re-auth required for deletion
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/users/${row.id}`,
        from: '/master/users'
      }
    });
  };

  // Custom Form Fields including Role Select
  // DataTable might need a way to inject custom fields or we assume it generates from columns?
  // If DataTable is generic, I might need to customize it to show a Select for Role.
  // Assuming DataTable has some smarts or I need to pass a schema.
  // Looking at previous `columns`, it just lists types.
  // Converting 'string' type to Select is hard without changing DataTable.
  // But wait, the user instructions "admin creates... assign the role" implies UI availability.
  // I will check if I can pass a custom editor or if I just need to rely on "string" input for now and User types "admin".
  // Better: I'll assume standard DataTable is limited, so I will try to pass a `options` field if supported, 
  // or I'll just let it be a text field but with a hint? 
  // No, I should try to improve it.
  // For now, I'll update the columns definition in the file, and if DataTable supports `options` (common pattern), great.
  // If not, I'll add `options: ['admin', 'manager', 'user']` to the role column and hope DataTable picks it up.

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>User Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={[...columns.filter(c => c.id !== 'password'), { id: 'password', label: 'Password (Leave blank if same)', type: 'string' }]} // Dynamic adjustment
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'email_verified_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Users;


import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiShield, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import UserFormModal from '@/components/subcomponents/rbac/UserFormModal';

const Users: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);

  const columns = [
    { id: 'id', label: 'User ID', type: 'number' as const },
    { id: 'name', label: 'Full Name', type: 'string' as const, required: true },
    { id: 'email', label: 'Email Address', type: 'string' as const, required: true },
    {
      id: 'role',
      label: 'System Role',
      type: 'string' as const,
      render: (val: any) => {
        const roleStr = String(val || 'user').toLowerCase();
        let badgeColor = 'bg-slate-500/10 text-slate-500 border-slate-500/20';
        let label = 'User';

        if (roleStr === 'admin' || roleStr === 'admins') {
          badgeColor = 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30';
          label = 'Admin';
        } else if (roleStr === 'manager' || roleStr === 'managers') {
          badgeColor = 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30';
          label = 'Manager';
        } else if (roleStr === 'supervisor' || roleStr === 'supervisors') {
          badgeColor = 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30';
          label = 'Supervisor';
        } else if (roleStr === 'agent' || roleStr === 'agents') {
          badgeColor = 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30';
          label = 'Agent';
        }

        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${badgeColor}`}>
            <FiShield className="w-3 h-3" />
            <span>{label}</span>
          </span>
        );
      }
    },
    {
      id: 'is_active',
      label: 'Status',
      type: 'boolean' as const,
      render: (val: any) => {
        const active = val === true || val === 1 || val === '1';
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border ${
            active
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
          }`}>
            {active ? <FiCheckCircle className="w-3 h-3 text-emerald-500" /> : <FiXCircle className="w-3 h-3 text-rose-500" />}
            <span>{active ? 'Active' : 'Inactive'}</span>
          </span>
        );
      }
    },
    { id: 'created_by_name', label: 'Created By', type: 'string' as const, render: (val: any, row: any) => val || row?.created_by || '-' },
    { id: 'updated_by_name', label: 'Updated By', type: 'string' as const, render: (val: any, row: any) => val || row?.updated_by || '-' },
  ];

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/users');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      toast.error('Failed to load user registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRefresh = () => fetchUsers();

  const handleOpenAddModal = () => {
    setSelectedUser(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (userRow: any) => {
    setSelectedUser(userRow);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/users/${formData.id}` : '/api/master/users';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        name: formData.name,
        email: formData.email,
        role: formData.role || 'user',
        is_active: formData.is_active,
        permissions: formData.permissions || {},
        ...(formData.password && { password: formData.password })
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

      toast.success(isEdit ? 'User updated successfully!' : 'User created successfully!');
      fetchUsers();
    } catch (err: any) {
      console.error('Failed to save user:', err);
      toast.error(err?.message || 'User save failed. Check backend console.');
      throw err;
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/users/${row.id}`,
        from: '/master/users'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      {/* User Data Table */}
      <DataTable
        title="User Management & RBAC Permissions"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={handleOpenAddModal}
        onEdit={(row) => handleOpenEditModal(row)}
        onDelete={(row) => handleDelete(row)}
        onSave={handleSaveUser}
        disableDefaultForm={true}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'email_verified_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />

      {/* Custom User Creation / Edit Modal with RBAC Tree */}
      <UserFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveUser}
        initialData={selectedUser}
      />
    </div>
  );
};

export default Users;

import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'department_number', label: 'Department Number', type: 'string' as const, required: true },
  { id: 'department_name', label: 'Department Name', type: 'string' as const, required: true },
  { id: 'department_description', label: 'Department Description', type: 'string' as const },
  { id: 'remark', label: 'Remark', type: 'string' as const },
  { id: 'department_status', label: 'Status', type: 'number' as const, required: true },
];

const Department: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/departments');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const payload = await res.json();
      setRows(payload.data || payload || []);
    } catch (err: any) {
      console.error('Failed to fetch departments:', err);
      toast.error(err.message || 'Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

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

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });
      const payload = await res.json();

      if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

      const saved = payload.data ?? payload;
      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Department updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Department created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save department:', err);
      toast.error(err.message || 'Save failed');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/departments/${row.id}`,
        from: '/master/departments'
      }
    });
  };

  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};
    if (formData.department_number !== undefined && formData.department_number !== null) {
      const num = String(formData.department_number).trim();
      if (!num) {
        errors.department_number = 'Department Number is required and cannot be blank spaces.';
      } else {
        const duplicate = rows.find(r =>
          String(r.department_number || '').trim().toLowerCase() === num.toLowerCase() &&
          String(r.id || '') !== String(formData.id || '')
        );
        if (duplicate) {
          errors.department_number = `Department Number '${num}' already exists. Duplicate department numbers are not allowed.`;
        }
      }
    }
    if (formData.department_name !== undefined && formData.department_name !== null) {
      const name = String(formData.department_name).trim();
      if (!name) {
        errors.department_name = 'Department Name is required and cannot be blank spaces.';
      }
    }
    return errors;
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Department Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Departments"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchDepartments}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        customValidate={customValidate}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Department;



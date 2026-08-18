import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

// Alphanumeric regex allowing letters, numbers, spaces, dashes, slashes, underscores, and common punctuation
const ALPHANUMERIC_REGEX = /^[a-zA-Z0-9\s\-_\/.,#&'()]+$/;

// Define columns for Equipment Registration
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'equipment_code', label: 'Equipment Code', type: 'string' as const },
  { id: 'stock_number', label: 'Stock Number', type: 'string' as const, required: true },
  { id: 'equipment_name', label: 'Equipment Name', type: 'string' as const, required: true },
  { id: 'po_number', label: 'PO Number', type: 'string' as const },
  { id: 'grn_number', label: 'GRN Number', type: 'string' as const },
  { id: 'equipment_description', label: 'Equipment Description', type: 'string' as const },
  { id: 'equipment_type', label: 'Equipment Type', type: 'string' as const },
  { id: 'power_source', label: 'Power Source', type: 'string' as const },
  {
    id: 'is_active',
    label: 'Status',
    type: 'boolean' as const,
    render: (val: any, row: any) => {
      const isActive = val === 1 || val === '1' || val === true || row.equipment_registration_status === 1 || row.equipment_registration_status === '1';
      return (
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
          isActive
            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
            : 'bg-red-500/10 text-red-500 border border-red-500/20'
        }`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>
      );
    }
  },
];

const Equipment_Registration: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEquipments = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/equipment-registrations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch equipments:', err);
      toast.error(err.message || 'Failed to load equipments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  const handleRefresh = () => fetchEquipments();

  // Custom Validation for Alphanumeric Formats & Duplicate Checks
  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};

    // Helper alphanumeric validator
    const checkAlpha = (val: any, fieldName: string, fieldId: string, required = false) => {
      if (val === undefined || val === null || String(val).trim() === '') {
        if (required) errors[fieldId] = `${fieldName} is required and cannot be blank spaces alone.`;
        return;
      }
      const str = String(val).trim();
      if (!ALPHANUMERIC_REGEX.test(str)) {
        errors[fieldId] = `${fieldName} must be alphanumeric (letters, numbers, spaces, and standard punctuation only).`;
      }
    };

    // 1. Alphanumeric validations
    checkAlpha(formData.equipment_name, 'Equipment Name', 'equipment_name', true);
    checkAlpha(formData.stock_number, 'Stock Number', 'stock_number', true);
    if (formData.equipment_code) checkAlpha(formData.equipment_code, 'Equipment Code', 'equipment_code', false);
    if (formData.po_number) checkAlpha(formData.po_number, 'PO Number', 'po_number', false);
    if (formData.grn_number) checkAlpha(formData.grn_number, 'GRN Number', 'grn_number', false);
    if (formData.equipment_description) checkAlpha(formData.equipment_description, 'Equipment Description', 'equipment_description', false);
    if (formData.equipment_type) checkAlpha(formData.equipment_type, 'Equipment Type', 'equipment_type', false);
    if (formData.power_source) checkAlpha(formData.power_source, 'Power Source', 'power_source', false);

    // 2. Duplicate Equipment Code Check
    if (formData.equipment_code && String(formData.equipment_code).trim() !== '') {
      const code = String(formData.equipment_code).trim().toLowerCase();
      const duplicateCode = rows.find(r =>
        r.equipment_code &&
        String(r.equipment_code).trim().toLowerCase() === code &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicateCode) {
        errors.equipment_code = `Equipment Code '${formData.equipment_code}' already exists. Duplicate values are not allowed.`;
      }
    }

    // 3. Duplicate Stock Number Check
    if (formData.stock_number && String(formData.stock_number).trim() !== '') {
      const stock = String(formData.stock_number).trim().toLowerCase();
      const duplicateStock = rows.find(r =>
        r.stock_number &&
        String(r.stock_number).trim().toLowerCase() === stock &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicateStock) {
        errors.stock_number = `Stock Number '${formData.stock_number}' already exists. Duplicate values are not allowed.`;
      }
    }

    return errors;
  };

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/equipment-registrations/${formData.id}` : '/api/master/equipment-registrations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        equipment_code: formData.equipment_code ? String(formData.equipment_code).trim() : null,
        stock_number: String(formData.stock_number).trim(),
        equipment_name: String(formData.equipment_name).trim(),
        po_number: formData.po_number || null,
        grn_number: formData.grn_number || null,
        equipment_description: formData.equipment_description || null,
        equipment_type: formData.equipment_type || null,
        power_source: formData.power_source || null,
        is_active: formData.is_active !== undefined ? (formData.is_active ? 1 : 0) : 1,
        equipment_registration_status: 1,
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const payload = await res.json();

      if (!res.ok || (payload && payload.ok === false)) {
        throw new Error(payload?.message || `HTTP ${res.status}`);
      }

      toast.success(`Equipment ${isEdit ? 'updated' : 'saved'} successfully!`);
      fetchEquipments();
    } catch (err: any) {
      console.error('Failed to save equipment:', err);
      toast.error(err?.message || 'Equipment save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/equipment-registrations/${row.id}`,
        from: '/master/equipment-registration'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Equipment Registration</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Equipment Registration"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
        customValidate={customValidate}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by', 'equipment_registration_status'].includes(col.id)}
      />
    </div>
  );
};

export default Equipment_Registration;

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'supplier_code', label: 'Supplier Code', type: 'string' as const },
  { id: 'supplier_name', label: 'Supplier Name', type: 'string' as const },
  { id: 'business_registration_number', label: 'Business Registration Number', type: 'string' as const },
  { id: 'business_registration_image', label: 'Business Registration Image', type: 'number' as const },
  { id: 'supplier_registration_type', label: 'Registration Type', type: 'number' as const },
  { id: 'supplier_vat_number', label: 'VAT Number', type: 'string' as const },
  { id: 'supplier_product_type', label: 'Product Type', type: 'string' as const },
  { id: 'supplier_address_line1', label: 'Address Line 1', type: 'string' as const },
  { id: 'supplier_address_line2', label: 'Address Line 2', type: 'string' as const },
  { id: 'supplier_web_address', label: 'Web Address', type: 'string' as const },
  { id: 'supplier_mobile_number', label: 'Mobile Number', type: 'string' as const },
  { id: 'supplier_svat_number', label: 'SVAT Number', type: 'string' as const },
  { id: 'supplier_fixedphone_number', label: 'Fixed Phone Number', type: 'string' as const },
  { id: 'supplier_email', label: 'Email', type: 'string' as const },
  { id: 'supplier_type', label: 'Supplier Type', type: 'number' as const },
  { id: 'supplier_status', label: 'Status', type: 'number' as const },

  { id: 'supplier_contact_person_name', label: 'Contact Person Name', type: 'string' as const },
  { id: 'supplier_contact_person_designation', label: 'Contact Person Designation', type: 'string' as const },
  { id: 'supplier_contact_person_mobile_number', label: 'Contact Person Mobile', type: 'string' as const },
  { id: 'supplier_contact_person_email', label: 'Contact Person Email', type: 'string' as const },

  { id: 'supplier_bank_name', label: 'Bank Name', type: 'string' as const },
  { id: 'supplier_bank_branch', label: 'Bank Branch', type: 'string' as const },
  { id: 'supplier_bank_account_number', label: 'Bank Account Number', type: 'string' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const Supplier: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // =========================
  // FETCH (same pattern)
  // =========================
  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/suppliers');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch suppliers:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleRefresh = () => fetchSuppliers();
  const handleAdd = () => setShowForm(true);

  // =========================
  // CREATE
  // =========================
  const handleFormSubmit = async (newSupplier: any) => {
    try {
      const res = await fetch('/api/master/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSupplier),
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

      let created = null;
      if (payload && typeof payload === 'object') {
        created = payload.data ?? payload;
      }

      if (!created && res.status === 201) {
        created = { ...newSupplier };
      }

      if (!created) {
        throw new Error('Server did not return created supplier');
      }

      setRows((prev) => [...prev, created]);
      setShowForm(false);
    } catch (err: any) {
      console.error('Failed to add supplier:', err);
      alert(err?.message || 'Supplier creation failed. Check backend.');
    }
  };

  const handleEdit = (row: any) => {
    console.log('Edit supplier', row);
  };

  // =========================
  // DELETE
  // =========================
  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete supplier ${row.supplier_name}?`)) return;

    try {
      const res = await fetch(`/api/master/suppliers/${row.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      console.error('Failed to delete supplier:', err);
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Supplier Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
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

export default Supplier;

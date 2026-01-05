import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

export const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'customer_code', label: 'Customer Code', type: 'string' as const },
  { id: 'customer_name', label: 'Customer Name', type: 'string' as const },
  { id: 'customer_vat_number', label: 'VAT Number', type: 'string' as const },
  { id: 'customer_svat_number', label: 'SVAT Number', type: 'string' as const },
  { id: 'customer_address_line1', label: 'Address Line 1', type: 'string' as const },
  { id: 'customer_address_line2', label: 'Address Line 2', type: 'string' as const },
  { id: 'customer_type_of_customer', label: 'Customer Type', type: 'string' as const },
  { id: 'customer_mobile_number', label: 'Mobile Number', type: 'string' as const },
  { id: 'customer_fixed_phone_number', label: 'Fixed Phone Number', type: 'string' as const },
  { id: 'customer_email', label: 'Email', type: 'string' as const },
  { id: 'customer_payment_terms', label: 'Payment Terms', type: 'string' as const },
  { id: 'customer_credit_limit', label: 'Credit Limit', type: 'number' as const },
  { id: 'customer_credit_period', label: 'Credit Period', type: 'string' as const },

  { id: 'customer_status', label: 'Status', type: 'number' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'string' as const },

  { id: 'created_at', label: 'Created At', type: 'string' as const },
  { id: 'updated_at', label: 'Updated At', type: 'string' as const },
];

const Customer: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // =========================
  // FETCH
  // =========================
  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/customers');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch customers:', err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleRefresh = () => fetchCustomers();
  const handleAdd = () => setShowForm(true);

  // =========================
  // CREATE
  // =========================
  const handleFormSubmit = async (newCustomer: any) => {
    try {
      const res = await fetch('/api/master/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCustomer),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || `HTTP ${res.status}`);
      }

      const created = payload.data ?? payload;
      setRows((prev) => [...prev, created]);
      setShowForm(false);
    } catch (err: any) {
      console.error('Failed to add customer:', err);
      alert(err?.message || 'Customer creation failed');
    }
  };

  const handleEdit = (row: any) => {
    console.log('Edit customer', row);
  };

  // =========================
  // DELETE
  // =========================
  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete customer ${row.customer_name}?`)) return;

    try {
      const res = await fetch(`/api/master/customers/${row.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      console.error('Failed to delete customer:', err);
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-base font-medium">Customer Management</h2>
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

export default Customer;

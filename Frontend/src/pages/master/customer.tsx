import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';

const columns = [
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
  const [selectedRow, setSelectedRow] = useState<any>(null); // Track row being edited

  // ... (fetch)

  const handleAdd = () => {
    setSelectedRow(null); // Clear selection for Add
    setShowForm(true);
  };

  const handleFormSubmit = async (formData: any) => {
    try {
      const url = selectedRow
        ? `/api/master/customers/${selectedRow.id}`
        : '/api/master/customers';

      const method = selectedRow ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.message || `HTTP ${res.status}`);
      }

      const saved = payload.data ?? payload;

      if (selectedRow) {
        // Update existing row locally
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
      } else {
        // Add new row locally
        setRows(prev => [...prev, saved]);
      }

      toast.success(selectedRow ? 'Customer updated successfully!' : 'Customer created successfully!');
      setShowForm(false);
      setSelectedRow(null);
    } catch (err: any) {
      console.error('Failed to save customer:', err);
      toast.error(err?.message || 'Operation failed');
    }
  };

  const handleEdit = (row: any) => {
    setSelectedRow(row);
    setShowForm(true);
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
      toast.success('Customer deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete customer:', err);
      toast.error('Failed to delete customer.');
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Customer Management</h2>
        <Link
          to="/dashboard"
          className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`}
          title="Back to Dashboard"
        >
          <FiHome className="w-5 h-5" />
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
          onClose={() => {
            setShowForm(false);
            setSelectedRow(null);
          }}
          onSubmit={handleFormSubmit}
          initialData={selectedRow}
        />
      )}
    </div>
  );
};

export default Customer;

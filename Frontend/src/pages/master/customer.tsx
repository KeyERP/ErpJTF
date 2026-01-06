import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

// Inline columns array (no separate file needed)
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
] as const;

const Customer: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Enhanced FETCH with error handling
  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/customers');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch customers:', err);
      alert(err.message || 'Failed to load customers');
      setRows([]); // Fallback to empty
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Enhanced REFRESH
  const handleRefresh = () => fetchCustomers();

  // Enhanced CREATE/UPDATE (unified for add/edit)
  const handleFormSubmit = async (formData: any) => {
    const method = formData.id ? 'PUT' : 'POST';
    const url = formData.id ? `/api/master/customers/${formData.id}` : '/api/master/customers';
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);
      const updated = payload.data ?? payload;
      setRows(prev => 
        prev.some(r => r.id === updated.id) 
          ? prev.map(r => r.id === updated.id ? updated : r)
          : [...prev, updated]
      );
      alert('Success: Customer saved!');
    } catch (err: any) {
      console.error('Failed to save customer:', err);
      alert(err.message || 'Save failed');
    }
  };

  // Enhanced EDIT (DataTable handles pre-fill)
  const handleEdit = (row: any) => {
    // No additional logic needed; DataTable opens modal with initialValues = row
  };

  // Enhanced DELETE with confirmation
  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete customer "${row.customer_name}" (ID: ${row.id})?`)) return;
    try {
      const res = await fetch(`/api/master/customers/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows(prev => prev.filter(r => r.id !== row.id));
      alert('Customer deleted successfully');
    } catch (err: any) {
      console.error('Failed to delete customer:', err);
      alert(err.message || 'Delete failed');
    }
  };

  // Form column filter (excludes auto-gen fields)
  const formFilter = (col: any) => 
    !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.mainBg} min-h-screen p-6`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className={`${theme.textPrimary} text-2xl font-bold`}>Customer Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:underline transition`}>
          Back to Dashboard
        </Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => {}} // DataTable handles modal open
        onEdit={handleEdit}
        onDelete={handleDelete}
        title="Customer"
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Customer;
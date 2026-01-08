import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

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
      toast.error(err.message || 'Failed to load customers');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/customers/${formData.id}` : '/api/master/customers';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        customer_code: formData.customer_code,
        customer_name: formData.customer_name,
        customer_vat_number: formData.customer_vat_number,
        customer_svat_number: formData.customer_svat_number,
        customer_address_line1: formData.customer_address_line1,
        customer_address_line2: formData.customer_address_line2,
        customer_type_of_customer: formData.customer_type_of_customer,
        customer_mobile_number: formData.customer_mobile_number,
        customer_fixed_phone_number: formData.customer_fixed_phone_number,
        customer_email: formData.customer_email,
        customer_payment_terms: formData.customer_payment_terms,
        customer_credit_limit: formData.customer_credit_limit,
        customer_credit_period: formData.customer_credit_period,
        customer_status: formData.customer_status,
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });
      const payload = await res.json();

      if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

      const saved = payload.data ?? payload;

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Customer updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Customer created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save customer:', err);
      toast.error(err.message || 'Save failed');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete customer "${row.customer_name}" (ID: ${row.id})?`)) return;
    try {
      const res = await fetch(`/api/master/customers/${row.id}`, { method: 'DELETE' });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.message || `HTTP error! status: ${res.status}`);

      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Customer deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete customer:', err);
      toast.error(err.message || 'Failed to delete customer.');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`min-h-screen p-6 ${theme.mainBg}`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-2xl font-bold ${theme.headingText}`}>Customer Management</h2>
        <Link
          to="/dashboard"
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          title="Back to Dashboard"
        >
          <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
        </Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchCustomers}
        onAdd={() => { }}
        onEdit={() => { }}
        onSave={handleFormSubmit}
        onDelete={handleDelete}
        title="Customer"
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Customer;

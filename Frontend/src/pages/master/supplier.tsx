import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'supplier_code', label: 'Supplier Code', type: 'string' as const },
  { id: 'supplier_name', label: 'Supplier Name', type: 'string' as const, required: true },
  { id: 'business_registration_number', label: 'Business Registration Number', type: 'string' as const, required: true },
  { id: 'supplier_vat_number', label: 'VAT Number', type: 'string' as const },
  { id: 'supplier_svat_number', label: 'SVAT Number', type: 'string' as const },
  { id: 'supplier_address_line1', label: 'Address Line 1', type: 'string' as const, required: true },
  { id: 'supplier_address_line2', label: 'Address Line 2', type: 'string' as const },
  { id: 'supplier_address_line3', label: 'Address Line 3', type: 'string' as const },
  { id: 'supplier_contact_person', label: 'Contact Person', type: 'string' as const, required: true },
  { id: 'supplier_mobile_number', label: 'Mobile Number', type: 'number' as const, required: true },
  { id: 'supplier_fixed_phone_number', label: 'Fixed Phone Number', type: 'number' as const },
  { id: 'supplier_email', label: 'Email', type: 'email' as const },
  { id: 'supplier_payment_terms', label: 'Payment Terms', type: 'string' as const },
  { id: 'supplier_credit_limit', label: 'Credit Limit', type: 'number' as const },
  { id: 'supplier_credit_period', label: 'Credit Period', type: 'string' as const },
  { id: 'supplier_status', label: 'Status', type: 'number' as const, required: true },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'string' as const },
  { id: 'created_at', label: 'Created At', type: 'string' as const },
  { id: 'updated_at', label: 'Updated At', type: 'string' as const },
];

const Supplier: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/suppliers');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const payload = await res.json();
      setRows(payload.data || payload || []);
    } catch (err: any) {
      console.error('Failed to fetch suppliers:', err);
      toast.error(err.message || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/suppliers/${formData.id}` : '/api/master/suppliers';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        supplier_code: formData.supplier_code,
        supplier_name: formData.supplier_name,
        business_registration_number: formData.business_registration_number,
        business_registration_image: formData.business_registration_image,
        supplier_registration_type: formData.supplier_registration_type,
        supplier_vat_number: formData.supplier_vat_number,
        supplier_product_type: formData.supplier_product_type,
        supplier_address_line1: formData.supplier_address_line1,
        supplier_address_line2: formData.supplier_address_line2,
        supplier_web_address: formData.supplier_web_address,
        supplier_mobile_number: formData.supplier_mobile_number,
        supplier_svat_number: formData.supplier_svat_number,
        supplier_fixedphone_number: formData.supplier_fixedphone_number,
        supplier_email: formData.supplier_email,
        supplier_type: formData.supplier_type,
        supplier_status: formData.supplier_status,
        supplier_contact_person_name: formData.supplier_contact_person_name,
        supplier_contact_person_designation: formData.supplier_contact_person_designation,
        supplier_contact_person_mobile_number: formData.supplier_contact_person_mobile_number,
        supplier_contact_person_email: formData.supplier_contact_person_email,
        supplier_bank_name: formData.supplier_bank_name,
        supplier_bank_branch: formData.supplier_bank_branch,
        supplier_bank_account_number: formData.supplier_bank_account_number,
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
        toast.success('Supplier updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Supplier created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save supplier:', err);
      toast.error(err.message || 'Save failed');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete supplier "${row.supplier_name}"?`)) return;
    try {
      const res = await fetch(`/api/master/suppliers/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Supplier deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete supplier:', err);
      toast.error(err.message || 'Failed to delete supplier');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'supplier_code', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Supplier Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchSuppliers}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Supplier;

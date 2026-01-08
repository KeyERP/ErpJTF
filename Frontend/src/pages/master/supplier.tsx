// src/pages/master/supplier.tsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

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
      // Optional: toast.error('Failed to load suppliers');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const handleRefresh = () => fetchSuppliers();
  // CREATE & UPDATE
  // =========================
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

      let saved = null;
      if (payload && typeof payload === 'object') {
        saved = payload.data ?? payload;
      }

      // fallback
      if (!saved && res.status === 200) {
        saved = { ...formData }; // Assume update success if no body
      } else if (!saved && res.status === 201) {
        saved = { ...formData };
      }

      if (!saved) throw new Error('Server did not return saved supplier');

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Supplier updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Supplier created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save supplier:', err);
      toast.error(err?.message || 'Supplier save failed. Check backend.');
    }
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
      toast.success('Supplier deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete supplier:', err);
      toast.error(err.message || 'Failed to delete supplier');
    }
  };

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
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
      />
    </div>
  );
};

export default Supplier;

import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'supplier_code', label: 'Supplier Code', type: 'string' as const, required: true },
  { id: 'supplier_name', label: 'Supplier Name', type: 'string' as const, required: true, pattern: /^[a-zA-Z\s&.,'()\-]*$/ },
  {
    id: 'business_organization_type',
    label: 'Business Organization Type',
    options: [
      { label: 'Sole Proprietorships', value: 'Sole Proprietorships' },
      { label: 'Partnerships', value: 'Partnerships' },
      { label: 'Private Limited Companies (Pvt Ltd)', value: 'Private Limited Companies (Pvt Ltd)' },
      { label: 'Public Limited Companies (PLC)', value: 'Public Limited Companies (PLC)' },
    ],
  },
  { id: 'business_registration_number', label: 'Business Registration Number', type: 'string' as const, required: true },
  {
    id: 'supplier_product_type',
    label: 'Supplied Material Category',
    options: [
      { label: 'Metals & Metallurgy', value: 'Metals & Metallurgy' },
      { label: 'Polymers & Plastics', value: 'Polymers & Plastics' },
      { label: 'Ceramics & Construction Aggregates', value: 'Ceramics & Construction Aggregates' },
      { label: 'Composite Materials', value: 'Composite Materials' },
      { label: 'Natural Resources & Organic Materials', value: 'Natural Resources & Organic Materials' },
      { label: 'Electrical, Electronic & Mechanical Assemblies', value: 'Electrical, Electronic & Mechanical Assemblies' },
    ],
  },
  {
    id: 'supply_role',
    label: 'Product Supply Role',
    options: [
      { label: 'Agents', value: 'Agents' },
      { label: 'Distributors', value: 'Distributors' },
      { label: 'Importers', value: 'Importers' },
      { label: 'Sole Agent', value: 'Sole Agent' },
    ],
  },
  { id: 'tin_number', label: 'TIN Number', type: 'string' as const, required: true, pattern: /^\d+$/ },
  { id: 'supplier_vat_number', label: 'VAT Number', type: 'string' as const, pattern: /^\d+$/ },
  { id: 'supplier_svat_number', label: 'SVAT Number', type: 'string' as const, pattern: /^\d+$/ },
  { id: 'supplier_address_line1', label: 'Address Line 1', type: 'string' as const, required: true },
  { id: 'supplier_address_line2', label: 'Address Line 2', type: 'string' as const },
  { id: 'supplier_address_line3', label: 'Address Line 3', type: 'string' as const },
  { id: 'supplier_contact_person', label: 'Contact Person', type: 'string' as const, required: true, pattern: /^[a-zA-Z\s&.,'()\-]*$/ },
  { id: 'supplier_mobile_number', label: 'Mobile Number', type: 'string' as const, required: true, pattern: /^\d+$/ },
  { id: 'supplier_fixed_phone_number', label: 'Fixed Phone Number', type: 'string' as const, pattern: /^\d+$/ },
  { id: 'supplier_email', label: 'Email', type: 'email' as const, required: true },
  { id: 'supplier_payment_terms', label: 'Payment Terms', type: 'string' as const },
  { id: 'supplier_credit_limit', label: 'Credit Limit', type: 'number' as const, min: 0 },
  { id: 'supplier_credit_period', label: 'Credit Period', type: 'string' as const },
  { id: 'supplier_status', label: 'Status', type: 'number' as const, required: true },
];

const Supplier: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/suppliers');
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
        business_organization_type: formData.business_organization_type,
        business_registration_number: formData.business_registration_number,
        business_registration_image: formData.business_registration_image,
        supplier_registration_type: formData.supplier_registration_type,
        tin_number: formData.tin_number,
        supplier_vat_number: formData.supplier_vat_number,
        supplier_product_type: formData.supplier_product_type,
        supply_role: formData.supply_role,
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
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/suppliers/${row.id}`,
        from: '/master/supplier'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Supplier Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Supplier List"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchSuppliers}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Supplier;



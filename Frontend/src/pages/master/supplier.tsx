import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'supplier_code', label: 'Supplier Code', type: 'string' as const },
  {
    id: 'supplier_name',
    label: 'Supplier Name',
    type: 'string' as const,
    required: true,
    pattern: /^[a-zA-Z0-9\s&.,'()\-]+$/,
    patternError: 'Supplier Name can only contain letters, numbers, spaces, and standard punctuation.'
  },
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
  {
    id: 'business_registration_number',
    label: 'Business Registration Number',
    type: 'string' as const,
    required: true,
    pattern: /^[A-Z]{2}\d{8}$/,
    patternError: 'Business Registration Number must be 2 uppercase letters followed by 8 numbers (e.g. PV00299370).'
  },
  {
    id: 'business_registration_image',
    label: 'Business Registration Document Ref',
    type: 'string' as const,
  },
  {
    id: 'supplier_registration_type',
    label: 'Supplier Registration Type',
    options: [
      { label: 'Registered', value: 'Registered' },
      { label: 'Unregistered', value: 'Unregistered' },
    ],
  },
  { id: 'tin_number', label: 'TIN Number', type: 'string' as const, required: true, pattern: /^\d+$/, patternError: 'TIN Number must contain only numeric digits.' },
  { id: 'supplier_vat_number', label: 'VAT Number', type: 'string' as const, pattern: /^[0-9\-]+$/, patternError: 'VAT Number can only contain numeric digits and hyphens (-).' },
  { id: 'supplier_svat_number', label: 'SVAT Number', type: 'string' as const, pattern: /^\d+$/, patternError: 'SVAT Number must contain only numeric digits.' },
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
  {
    id: 'supplier_type',
    label: 'Supplier Type',
    options: [
      { label: 'Local Supplier', value: 'Local Supplier' },
      { label: 'Foreign Supplier', value: 'Foreign Supplier' },
    ],
  },
  { id: 'supplier_address_line1', label: 'Address Line 1', type: 'string' as const, required: true },
  { id: 'supplier_address_line2', label: 'Address Line 2', type: 'string' as const },
  { id: 'supplier_address_line3', label: 'Address Line 3', type: 'string' as const },
  { id: 'supplier_mobile_number', label: 'Mobile Number', type: 'string' as const, required: true, pattern: /^\d{10}$/, patternError: 'Mobile Number must be exactly a 10-digit number.' },
  { id: 'supplier_fixedphone_number', label: 'Fixed Phone Number', type: 'string' as const, pattern: /^\d{10}$/, patternError: 'Fixed Phone Number must be exactly a 10-digit number.' },
  { id: 'supplier_email', label: 'Email', type: 'email' as const, required: true },
  { id: 'supplier_contact_person_name', label: 'Contact Person Name', type: 'string' as const },
  { id: 'supplier_contact_person_designation', label: 'Contact Person Designation', type: 'string' as const },
  { id: 'supplier_contact_person_mobile_number', label: 'Contact Person Mobile', type: 'string' as const, pattern: /^\d{10}$/, patternError: 'Contact Person Mobile must be exactly a 10-digit number.' },
  { id: 'supplier_contact_person_email', label: 'Contact Person Email', type: 'email' as const },
  { id: 'supplier_bank_name', label: 'Bank Name', type: 'string' as const },
  { id: 'supplier_bank_branch', label: 'Bank Branch', type: 'string' as const },
  { id: 'supplier_bank_account_number', label: 'Bank Account Number', type: 'string' as const },
  { id: 'supplier_payment_terms', label: 'Payment Terms', type: 'string' as const },
  { id: 'supplier_credit_limit', label: 'Credit Limit', type: 'number' as const, min: 0 },
  { id: 'supplier_credit_period', label: 'Credit Period (Days)', type: 'number' as const, min: 0 },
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
        supplier_name: String(formData.supplier_name || '').trim(),
        business_organization_type: formData.business_organization_type,
        business_registration_number: String(formData.business_registration_number || '').trim(),
        business_registration_image: formData.business_registration_image || null,
        supplier_registration_type: formData.supplier_registration_type,
        tin_number: formData.tin_number,
        supplier_vat_number: formData.supplier_vat_number || null,
        supplier_svat_number: formData.supplier_svat_number || null,
        supplier_product_type: formData.supplier_product_type,
        supply_role: formData.supply_role,
        supplier_address_line1: String(formData.supplier_address_line1 || '').trim(),
        supplier_address_line2: formData.supplier_address_line2 || null,
        supplier_address_line3: formData.supplier_address_line3 || null,
        supplier_mobile_number: String(formData.supplier_mobile_number || '').trim(),
        supplier_fixedphone_number: formData.supplier_fixedphone_number || null,
        supplier_email: String(formData.supplier_email || '').trim(),
        supplier_type: formData.supplier_type,
        supplier_status: formData.supplier_status ?? 1,
        supplier_contact_person_name: formData.supplier_contact_person_name || null,
        supplier_contact_person_designation: formData.supplier_contact_person_designation || null,
        supplier_contact_person_mobile_number: formData.supplier_contact_person_mobile_number || null,
        supplier_contact_person_email: formData.supplier_contact_person_email || null,
        supplier_bank_name: formData.supplier_bank_name || null,
        supplier_bank_branch: formData.supplier_bank_branch || null,
        supplier_bank_account_number: formData.supplier_bank_account_number || null,
        supplier_payment_terms: formData.supplier_payment_terms || null,
        supplier_credit_limit: formData.supplier_credit_limit !== undefined && formData.supplier_credit_limit !== null && formData.supplier_credit_limit !== '' ? Number(formData.supplier_credit_limit) : 0,
        supplier_credit_period: formData.supplier_credit_period !== undefined && formData.supplier_credit_period !== null && formData.supplier_credit_period !== '' ? Number(formData.supplier_credit_period) : 0,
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

  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};

    // 1. Supplier Name
    const nameRaw = formData.supplier_name !== undefined && formData.supplier_name !== null ? String(formData.supplier_name) : '';
    const name = nameRaw.trim();
    if (!name) {
      errors.supplier_name = 'Supplier Name is required and cannot be blank spaces.';
    } else if (!/^[a-zA-Z0-9\s&.,'()\-]+$/.test(name)) {
      errors.supplier_name = 'Supplier Name can only contain letters, numbers, spaces, and standard punctuation (&.,\'()-).';
    } else {
      const dupName = rows.find(r =>
        String(r.supplier_name || '').trim().toLowerCase() === name.toLowerCase() &&
        String(r.id || '') !== String(formData.id || '')
      );
      if (dupName) {
        errors.supplier_name = `Supplier Name '${name}' already exists. Duplicate supplier names are not allowed.`;
      }
    }

    // 2. Business Registration Number
    const bizRaw = formData.business_registration_number !== undefined && formData.business_registration_number !== null ? String(formData.business_registration_number) : '';
    const bizReg = bizRaw.trim();
    if (!bizReg) {
      errors.business_registration_number = 'Business Registration Number is required.';
    } else if (!/^[A-Z]{2}\d{8}$/.test(bizReg)) {
      errors.business_registration_number = 'Business Registration Number must be 2 uppercase letters followed by 8 numbers (e.g. PV00299370).';
    } else {
      const dupBiz = rows.find(r =>
        String(r.business_registration_number || '').trim().toLowerCase() === bizReg.toLowerCase() &&
        String(r.id || '') !== String(formData.id || '')
      );
      if (dupBiz) {
        errors.business_registration_number = `Business Registration Number '${bizReg}' already exists. Duplicate registration numbers are not allowed.`;
      }
    }

    // 3. Address Line 1
    const addr1 = formData.supplier_address_line1 !== undefined && formData.supplier_address_line1 !== null ? String(formData.supplier_address_line1).trim() : '';
    if (!addr1) {
      errors.supplier_address_line1 = 'Address Line 1 is required and cannot be blank spaces.';
    }

    // 4. TIN Number
    const tin = formData.tin_number !== undefined && formData.tin_number !== null ? String(formData.tin_number).trim() : '';
    if (!tin) {
      errors.tin_number = 'TIN Number is required.';
    } else if (!/^\d+$/.test(tin)) {
      errors.tin_number = 'TIN Number must contain only numeric digits.';
    }

    // 5. VAT Number
    if (formData.supplier_vat_number !== undefined && formData.supplier_vat_number !== null && String(formData.supplier_vat_number).trim() !== '') {
      if (!/^[0-9\-]+$/.test(String(formData.supplier_vat_number).trim())) {
        errors.supplier_vat_number = 'VAT Number can only contain numeric digits and hyphens (-).';
      }
    }

    // 6. SVAT Number
    if (formData.supplier_svat_number !== undefined && formData.supplier_svat_number !== null && String(formData.supplier_svat_number).trim() !== '') {
      if (!/^\d+$/.test(String(formData.supplier_svat_number).trim())) {
        errors.supplier_svat_number = 'SVAT Number must contain only numeric digits.';
      }
    }

    // 7. Mobile Number
    const mob = formData.supplier_mobile_number !== undefined && formData.supplier_mobile_number !== null ? String(formData.supplier_mobile_number).trim() : '';
    if (!mob) {
      errors.supplier_mobile_number = 'Mobile Number is required.';
    } else if (!/^\d{10}$/.test(mob)) {
      errors.supplier_mobile_number = 'Mobile Number must be exactly a 10-digit number.';
    }

    // 8. Fixed Phone Number
    if (formData.supplier_fixedphone_number !== undefined && formData.supplier_fixedphone_number !== null && String(formData.supplier_fixedphone_number).trim() !== '') {
      if (!/^\d{10}$/.test(String(formData.supplier_fixedphone_number).trim())) {
        errors.supplier_fixedphone_number = 'Fixed Phone Number must be exactly a 10-digit number.';
      }
    }

    // 9. Supplier Email
    const email = formData.supplier_email !== undefined && formData.supplier_email !== null ? String(formData.supplier_email).trim() : '';
    if (!email) {
      errors.supplier_email = 'Supplier Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.supplier_email = 'Supplier Email must be a valid email address.';
    }

    // 10. Contact Person Mobile Number
    if (formData.supplier_contact_person_mobile_number !== undefined && formData.supplier_contact_person_mobile_number !== null && String(formData.supplier_contact_person_mobile_number).trim() !== '') {
      if (!/^\d{10}$/.test(String(formData.supplier_contact_person_mobile_number).trim())) {
        errors.supplier_contact_person_mobile_number = 'Contact Person Mobile must be exactly a 10-digit number.';
      }
    }

    // 11. Contact Person Email
    if (formData.supplier_contact_person_email !== undefined && formData.supplier_contact_person_email !== null && String(formData.supplier_contact_person_email).trim() !== '') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(formData.supplier_contact_person_email).trim())) {
        errors.supplier_contact_person_email = 'Contact Person Email must be a valid email address.';
      }
    }

    // 12. Credit Limit
    if (formData.supplier_credit_limit !== undefined && formData.supplier_credit_limit !== null && String(formData.supplier_credit_limit).trim() !== '') {
      const strVal = String(formData.supplier_credit_limit);
      if (/[eE]/.test(strVal)) {
        errors.supplier_credit_limit = 'Credit Limit cannot contain exponential characters (e/E).';
      } else {
        const limit = Number(formData.supplier_credit_limit);
        if (isNaN(limit) || limit < 0) {
          errors.supplier_credit_limit = 'Credit Limit must be a non-negative number (0 or greater).';
        }
      }
    }

    // 13. Credit Period
    if (formData.supplier_credit_period !== undefined && formData.supplier_credit_period !== null && String(formData.supplier_credit_period).trim() !== '') {
      const strVal = String(formData.supplier_credit_period);
      if (/[eE]/.test(strVal)) {
        errors.supplier_credit_period = 'Credit Period cannot contain exponential characters (e/E).';
      } else {
        const period = Number(formData.supplier_credit_period);
        if (isNaN(period) || period < 0 || !Number.isInteger(period)) {
          errors.supplier_credit_period = 'Credit Period must be a non-negative integer representing days.';
        }
      }
    }

    return errors;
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
        customValidate={customValidate}
        formColumnsFilter={(col) => !['id', 'supplier_code', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Supplier;

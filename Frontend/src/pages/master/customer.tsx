import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'customer_code', label: 'Customer Code', type: 'string' as const },
  {
    id: 'customer_name',
    label: 'Customer Name',
    type: 'string' as const,
    required: true,
    pattern: /^[a-zA-Z0-9\s&.,'()\-]+$/,
    patternError: 'Customer Name can only contain letters, numbers, spaces, and standard punctuation (&.,\'()-), and cannot be blank spaces.'
  },
  {
    id: 'customer_vat_number',
    label: 'VAT Number',
    type: 'string' as const,
    pattern: /^\d+$/,
    patternError: 'VAT Number must contain only numeric digits.'
  },
  {
    id: 'tin_number',
    label: 'TIN Number',
    type: 'string' as const,
    required: true,
    pattern: /^\d+$/,
    patternError: 'TIN Number must contain only numeric digits.'
  },
  {
    id: 'customer_svat_number',
    label: 'SVAT Number',
    type: 'string' as const,
    pattern: /^\d+$/,
    patternError: 'SVAT Number must contain only numeric digits.'
  },
  { id: 'customer_address_line1', label: 'Address Line 1', type: 'string' as const, required: true },
  { id: 'customer_address_line2', label: 'Address Line 2', type: 'string' as const },
  { id: 'customer_type_of_customer', label: 'Customer Type', type: 'string' as const, required: true },
  {
    id: 'customer_mobile_number',
    label: 'Mobile Number',
    type: 'string' as const,
    required: true,
    pattern: /^\d{10}$/,
    patternError: 'Mobile Number must be exactly a 10-digit number (numeric digits only, no alphabets or special characters).'
  },
  {
    id: 'customer_fixed_phone_number',
    label: 'Fixed Phone Number',
    type: 'string' as const,
    pattern: /^\d{10}$/,
    patternError: 'Fixed Phone Number must be exactly a 10-digit number (numeric digits only, no alphabets or special characters).'
  },
  { id: 'customer_email', label: 'Email', type: 'email' as const },
  { id: 'customer_payment_terms', label: 'Payment Terms', type: 'string' as const },
  {
    id: 'customer_credit_limit',
    label: 'Credit Limit',
    type: 'number' as const,
    min: 0,
  },
  {
    id: 'customer_credit_period',
    label: 'Credit Period (Days)',
    type: 'number' as const,
    min: 0,
  },
  { id: 'customer_status', label: 'Status', type: 'number' as const, required: true },
  {
    id: 'is_distributor',
    label: 'Distributor Status',
    type: 'number' as const,
    defaultValue: 0,
    options: [
      { label: 'Regular Customer', value: 0 },
      { label: 'Distributor', value: 1 },
    ],
    render: (val: any, row: any) => {
      const isDist = Number(row.is_distributor) === 1 || Number(val) === 1;
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            window.dispatchEvent(new CustomEvent('toggle-distributor', { detail: row }));
          }}
          className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${isDist
              ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20'
              : 'bg-slate-500/10 text-slate-500 hover:bg-blue-500 hover:text-white'
            }`}
        >
          {isDist ? 'Is Distributor' : 'Assign Distributor'}
        </button>
      );
    }
  },
];

const Customer: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleToggleDistributor = async (customer: any) => {
    try {
      setLoading(true);
      const isCurrentlyDist = Number(customer.is_distributor) === 1;
      const res = await authenticatedFetch(
        isCurrentlyDist
          ? `/api/master/customers/${customer.id}`
          : `/api/distribution/assign/${customer.id}`,
        {
          method: isCurrentlyDist ? 'PUT' : 'POST',
          headers: isCurrentlyDist ? { 'Content-Type': 'application/json' } : undefined,
          body: isCurrentlyDist ? JSON.stringify({ is_distributor: 0 }) : undefined,
        }
      );
      if (res.ok) {
        toast.success(
          isCurrentlyDist
            ? `${customer.customer_name} is no longer a distributor.`
            : `${customer.customer_name} is now a distributor!`
        );
        fetchCustomers();
      } else {
        const data = await res.json();
        throw new Error(data.message || 'Failed to update distributor status');
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = (e: any) => handleToggleDistributor(e.detail);
    window.addEventListener('toggle-distributor', handler);
    return () => window.removeEventListener('toggle-distributor', handler);
  }, [rows]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/customers');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const payload = await res.json();
      setRows(payload.data || payload || []);
    } catch (err: any) {
      console.error('Failed to fetch customers:', err);
      toast.error(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;

    // Direct Pre-submission Validations
    const name = String(formData.customer_name || '').trim();
    if (!name) {
      toast.error('Customer Name cannot be empty or blank spaces.');
      return;
    }

    if (formData.customer_mobile_number) {
      const mobStr = String(formData.customer_mobile_number).trim();
      if (!/^\d{10}$/.test(mobStr)) {
        toast.error('Mobile Number must contain exactly 10 numeric digits (no alphabets or special characters).');
        return;
      }
    }

    if (formData.customer_fixed_phone_number) {
      const fixStr = String(formData.customer_fixed_phone_number).trim();
      if (fixStr && !/^\d{10}$/.test(fixStr)) {
        toast.error('Fixed Phone Number must contain exactly 10 numeric digits (no alphabets or special characters).');
        return;
      }
    }

    if (formData.customer_credit_limit !== undefined && formData.customer_credit_limit !== null && formData.customer_credit_limit !== "") {
      const strVal = String(formData.customer_credit_limit);
      const limit = Number(formData.customer_credit_limit);
      if (/[eE]/.test(strVal) || isNaN(limit) || limit < 0) {
        toast.error('Credit Limit must be a non-negative number without exponential characters (e/E) or negative values.');
        return;
      }
    }

    if (formData.customer_credit_period !== undefined && formData.customer_credit_period !== null && formData.customer_credit_period !== "") {
      const strVal = String(formData.customer_credit_period);
      const period = Number(formData.customer_credit_period);
      if (/[eE]/.test(strVal) || isNaN(period) || period < 0) {
        toast.error('Credit Period must be a non-negative number of days.');
        return;
      }
    }

    const url = isEdit ? `/api/master/customers/${formData.id}` : '/api/master/customers';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        customer_code: formData.customer_code,
        customer_name: formData.customer_name,
        customer_vat_number: formData.customer_vat_number,
        tin_number: formData.tin_number,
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
        is_distributor: formData.is_distributor !== undefined && formData.is_distributor !== null && formData.is_distributor !== '' ? Number(formData.is_distributor) : 0,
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
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/customers/${row.id}`,
        from: '/master/customer'
      }
    });
  };

  return (
    <div className={`${theme.mainBg} min-h-screen p-6`}>
      <div className="flex justify-between items-center mb-6">
        <h2 className={`text-2xl font-bold ${theme.headingText}`}>Customer Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard"><FiHome className="w-6 h-6" /></Link>
      </div>

      <DataTable
        title="Customer List"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchCustomers}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        formColumnsFilter={(col) => !['id', 'customer_code', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Customer;



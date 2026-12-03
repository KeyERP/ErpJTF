import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns
const columns = [
  { id: 'id', label: 'Tax ID', type: 'number' as const },
  {
    id: 'tax_code',
    label: 'Tax Code',
    type: 'string' as const,
    required: true,
    pattern: /^[a-zA-Z0-9]+$/,
    patternError: 'Tax Code must be alphanumeric with no spaces.',
  },
  {
    id: 'tax_name',
    label: 'Tax Name',
    type: 'string' as const,
    required: true,
    pattern: /^[a-zA-Z0-9]+$/,
    patternError: 'Tax Name must be alphanumeric with no spaces.',
  },
  {
    id: 'tax_rate',
    label: 'Tax Rate (%)',
    type: 'number' as const,
    required: true,
    min: 0.01,
    max: 100,
  },
  { id: 'tax_description', label: 'Description', type: 'string' as const },
  { id: 'start_date', label: 'Start Date', type: 'date' as const, required: true },
  { id: 'expire_date', label: 'Expire Date', type: 'date' as const },
  { id: 'tax_creation_status', label: 'Status', type: 'number' as const, required: true },
];

const Tax_creation: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTaxes = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/tax-creations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch taxes:', err);
      toast.error(err.message || 'Failed to load taxes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaxes();
  }, []);

  const handleRefresh = () => fetchTaxes();

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/tax-creations/${formData.id}` : '/api/master/tax-creations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        tax_code: String(formData.tax_code || '').trim(),
        tax_name: String(formData.tax_name || '').trim(),
        tax_rate: Number(formData.tax_rate),
        tax_description: formData.tax_description || '',
        start_date: formData.start_date,
        expire_date: formData.expire_date || null,
        tax_creation_status: formData.tax_creation_status ?? formData.tax_status ?? 1,
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await res.json()
        : await res.text();

      if (!res.ok) {
        throw new Error(typeof payload === 'string' ? payload : payload?.message || `HTTP ${res.status}`);
      }

      let saved = null;
      if (payload && typeof payload === 'object') saved = payload.data ?? payload;
      if (!saved && res.status >= 200 && res.status < 300) saved = { ...formData }; // Fallback

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Tax updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Tax created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save tax:', err);
      toast.error(err?.message || 'Tax save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/tax-creations/${row.id}`,
        from: '/master/tax-creation'
      }
    });
  };

  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};

    // 1. Tax Code validation
    const taxCodeRaw = formData.tax_code !== undefined && formData.tax_code !== null ? String(formData.tax_code) : '';
    const taxCode = taxCodeRaw.trim();
    if (!taxCode) {
      errors.tax_code = 'Tax Code is required and cannot be blank spaces.';
    } else if (/\s/.test(taxCodeRaw)) {
      errors.tax_code = 'Tax Code cannot contain blank spaces.';
    } else if (!/^[a-zA-Z0-9]+$/.test(taxCode)) {
      errors.tax_code = 'Tax Code must be alphanumeric (letters and numbers only, no spaces or special characters).';
    } else {
      const duplicateCode = rows.find(r =>
        String(r.tax_code || '').trim().toLowerCase() === taxCode.toLowerCase() &&
        String(r.id || '') !== String(formData.id || '')
      );
      if (duplicateCode) {
        errors.tax_code = `Tax Code '${taxCode}' already exists. Duplicate tax codes are not allowed.`;
      }
    }

    // 2. Tax Name validation
    const taxNameRaw = formData.tax_name !== undefined && formData.tax_name !== null ? String(formData.tax_name) : '';
    const taxName = taxNameRaw.trim();
    if (!taxName) {
      errors.tax_name = 'Tax Name is required and cannot be blank spaces.';
    } else if (/\s/.test(taxNameRaw)) {
      errors.tax_name = 'Tax Name cannot contain blank spaces.';
    } else if (!/^[a-zA-Z0-9]+$/.test(taxName)) {
      errors.tax_name = 'Tax Name must be alphanumeric (letters and numbers only, no spaces or special characters).';
    } else {
      const duplicateName = rows.find(r =>
        String(r.tax_name || '').trim().toLowerCase() === taxName.toLowerCase() &&
        String(r.id || '') !== String(formData.id || '')
      );
      if (duplicateName) {
        errors.tax_name = `Tax Name '${taxName}' already exists. Duplicate tax names are not allowed.`;
      }
    }

    // 3. Tax Rate validation
    if (formData.tax_rate === undefined || formData.tax_rate === null || String(formData.tax_rate).trim() === '') {
      errors.tax_rate = 'Tax Rate is required.';
    } else {
      const rate = Number(formData.tax_rate);
      if (isNaN(rate)) {
        errors.tax_rate = 'Tax Rate must be a valid number.';
      } else if (rate <= 0) {
        errors.tax_rate = 'Tax Rate must be a positive number greater than 0.';
      } else if (rate > 100) {
        errors.tax_rate = 'Tax Rate cannot exceed 100%.';
      }
    }

    // 4. Start Date & Expire Date validation
    if (!formData.start_date || String(formData.start_date).trim() === '') {
      errors.start_date = 'Start Date is required.';
    }

    if (formData.expire_date && String(formData.expire_date).trim() !== '') {
      if (!formData.start_date || String(formData.start_date).trim() === '') {
        errors.expire_date = 'Start Date is required before setting Expire Date.';
      } else {
        const start = new Date(formData.start_date);
        const expire = new Date(formData.expire_date);
        if (!isNaN(start.getTime()) && !isNaN(expire.getTime())) {
          const sDate = new Date(start.getFullYear(), start.getMonth(), start.getDate());
          const eDate = new Date(expire.getFullYear(), expire.getMonth(), expire.getDate());
          const diffDays = (eDate.getTime() - sDate.getTime()) / (1000 * 3600 * 24);
          if (diffDays < 1) {
            errors.expire_date = 'Expire Date must be at least one day after the Start Date.';
          }
        }
      }
    }

    return errors;
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Tax Creation</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Tax Configuration"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={(r) => handleDelete(r)}
        onSave={handleFormSubmit}
        customValidate={customValidate}
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id)}
      />
    </div>
  );
};

export default Tax_creation;



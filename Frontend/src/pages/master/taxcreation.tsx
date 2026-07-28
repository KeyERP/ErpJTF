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
  { id: 'tax_code', label: 'Tax Code', type: 'string' as const },
  { id: 'tax_name', label: 'Tax Name', type: 'string' as const, required: true },
  { id: 'tax_rate', label: 'Tax Rate', type: 'number' as const, required: true },
  { id: 'tax_description', label: 'Description', type: 'string' as const },
  { id: 'start_date', label: 'Start Date', type: 'date' as const, required: true },
  { id: 'expire_date', label: 'Expire Date', type: 'date' as const },
  { id: 'tax_status', label: 'Status', type: 'number' as const, required: true },
];

// Sample rows (replace with real data from API/state)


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
        tax_code: formData.tax_code,
        tax_name: formData.tax_name,
        tax_rate: formData.tax_rate,
        tax_description: formData.tax_description,
        start_date: formData.start_date,
        expire_date: formData.expire_date,
        tax_creation_status: formData.tax_creation_status,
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
    if (formData.tax_name !== undefined && formData.tax_name !== null) {
      const name = String(formData.tax_name).trim();
      if (!name) {
        errors.tax_name = 'Tax Name is required and cannot be blank spaces.';
      } else {
        const duplicate = rows.find(r =>
          String(r.tax_name || '').trim().toLowerCase() === name.toLowerCase() &&
          String(r.id || '') !== String(formData.id || '')
        );
        if (duplicate) {
          errors.tax_name = `Tax Name '${name}' already exists. Duplicate tax names are not allowed.`;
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



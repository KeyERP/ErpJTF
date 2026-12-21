import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { 
    id: 'section_number', 
    label: 'Section Number', 
    type: 'string' as const, 
    required: true,
    pattern: /^[a-zA-Z0-9\s\-_]+$/,
    patternError: 'Section Number must contain only alphanumeric characters.'
  },
  { 
    id: 'department_number', 
    label: 'Department Number', 
    type: 'string' as const, 
    required: true,
    pattern: /^[a-zA-Z0-9\s\-_]+$/,
    patternError: 'Department Number must contain only alphanumeric characters.'
  },
  { 
    id: 'section_name', 
    label: 'Section Name', 
    type: 'string' as const, 
    required: true,
    pattern: /^[a-zA-Z0-9\s\-_]+$/,
    patternError: 'Section Name must contain only alphanumeric characters.'
  },
  { id: 'section_description', label: 'Section Description', type: 'string' as const },
  { id: 'remark', label: 'Remark', type: 'string' as const },
  { id: 'section_status', label: 'Status', type: 'number' as const, required: true },
];

const Section: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSections = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/sections');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch sections:', err);
      toast.error(err.message || 'Failed to load sections');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  const handleRefresh = () => fetchSections();

  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};
    const alphaNumericRegex = /^[a-zA-Z0-9\s\-_]+$/;

    // 1. Section Number Uniqueness & Alphanumeric Validation
    const secNum = String(formData.section_number || '').trim();
    if (!secNum) {
      errors.section_number = 'Section Number is required.';
    } else if (!alphaNumericRegex.test(secNum)) {
      errors.section_number = 'Section Number must be alphanumeric (letters, numbers, spaces, hyphens, underscores only).';
    } else {
      const duplicate = rows.find(
        r => String(r.section_number || '').trim().toLowerCase() === secNum.toLowerCase() &&
             String(r.id || '') !== String(formData.id || '')
      );
      if (duplicate) {
        errors.section_number = `Section Number '${secNum}' already exists. Section numbers must be unique.`;
      }
    }

    // 2. Section Name Alphanumeric Validation
    const secName = String(formData.section_name || '').trim();
    if (!secName) {
      errors.section_name = 'Section Name is required.';
    } else if (!alphaNumericRegex.test(secName)) {
      errors.section_name = 'Section Name must be alphanumeric (letters, numbers, spaces, hyphens, underscores only).';
    }

    // 3. Department Number Alphanumeric Validation
    const deptNum = String(formData.department_number || '').trim();
    if (!deptNum) {
      errors.department_number = 'Department Number is required.';
    } else if (!alphaNumericRegex.test(deptNum)) {
      errors.department_number = 'Department Number must be alphanumeric (letters, numbers, spaces, hyphens, underscores only).';
    }

    // 4. Section Description Validation (if provided)
    if (formData.section_description) {
      const desc = String(formData.section_description).trim();
      if (desc && !/^[a-zA-Z0-9\s\-_.,!()]+$/.test(desc)) {
        errors.section_description = 'Section Description contains invalid characters.';
      }
    }

    // 5. Remark Validation (if provided)
    if (formData.remark) {
      const rem = String(formData.remark).trim();
      if (rem && !/^[a-zA-Z0-9\s\-_.,!()]+$/.test(rem)) {
        errors.remark = 'Remark contains invalid characters.';
      }
    }

    return errors;
  };

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/sections/${formData.id}` : '/api/master/sections';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        section_number: formData.section_number,
        department_number: formData.department_number,
        section_name: formData.section_name,
        section_description: formData.section_description,
        remark: formData.remark,
        section_status: formData.section_status,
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
      if (!saved && res.status >= 200 && res.status < 300) saved = { ...formData };

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Section updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Section saved successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save section:', err);
      toast.error(err?.message || 'Section save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/sections/${row.id}`,
        from: '/master/section'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>
          Section Management
        </h2>
        <Link
          to="/dashboard"
          className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`}
          title="Back to Dashboard"
        >
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      <DataTable
        title="Sections"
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

export default Section;



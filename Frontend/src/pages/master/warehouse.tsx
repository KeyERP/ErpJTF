import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

// ─── Helper Functions for Dimensions & Auto Calculation ──────────────────────

interface ParsedDim {
  num: number | null;
  unit: string;
  valid: boolean;
}

function parseDimensionUnit(valStr: any): ParsedDim {
  if (valStr === undefined || valStr === null) return { num: null, unit: '', valid: true };
  const str = String(valStr).trim();
  if (!str) return { num: null, unit: '', valid: true };

  const match = str.match(/^([\d.]+)\s*([a-zA-Z\^0-9²]*)$/);
  if (!match) return { num: null, unit: '', valid: false };

  const num = parseFloat(match[1]);
  if (isNaN(num) || num < 0) return { num: null, unit: '', valid: false };

  let unit = (match[2] || '').trim().toLowerCase();
  // Standardize unit names
  if (['m', 'meter', 'meters'].includes(unit)) unit = 'm';
  else if (['ft', 'feet', 'foot'].includes(unit)) unit = 'ft';
  else if (['cm', 'centimeter', 'centimeters'].includes(unit)) unit = 'cm';
  else if (['mm', 'millimeter', 'millimeters'].includes(unit)) unit = 'mm';
  else if (['in', 'inch', 'inches'].includes(unit)) unit = 'in';
  else if (['yd', 'yard', 'yards'].includes(unit)) unit = 'yd';

  return { num, unit, valid: true };
}

function calculateFloorArea(lengthStr: any, widthStr: any): string {
  const len = parseDimensionUnit(lengthStr);
  const wid = parseDimensionUnit(widthStr);

  if (len.num === null || wid.num === null || !len.valid || !wid.valid) return '';

  const areaNum = Number((len.num * wid.num).toFixed(2));
  const unit = len.unit || wid.unit;

  if (!unit) return `${areaNum}`;
  if (unit === 'm') return `${areaNum}m²`;
  if (unit === 'ft') return `${areaNum}ft²`;
  if (unit === 'cm') return `${areaNum}cm²`;
  if (unit === 'mm') return `${areaNum}mm²`;
  if (unit === 'in') return `${areaNum}in²`;
  if (unit === 'yd') return `${areaNum}yd²`;
  return `${areaNum}${unit}²`;
}

const Warehouse: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Column definitions for Warehouse DataTable
  const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'warehouse_code', label: 'Warehouse Code', type: 'string' as const, required: true },
    { id: 'warehouse_name', label: 'Warehouse Name', type: 'string' as const, required: true },
    { id: 'description', label: 'Description', type: 'string' as const },
    {
      id: 'warehouse_height',
      label: 'Height (e.g. 12ft, 5m)',
      type: 'string' as const,
      onChangeHook: (val: any, currentFormData: Record<string, any>) => {
        const computedArea = calculateFloorArea(currentFormData.warehouse_length, currentFormData.warehouse_width);
        return {
          ...currentFormData,
          warehouse_height: val,
          ...(computedArea ? { warehouse_floor_area: computedArea } : {})
        };
      }
    },
    {
      id: 'warehouse_width',
      label: 'Width (e.g. 10m, 15ft)',
      type: 'string' as const,
      onChangeHook: (val: any, currentFormData: Record<string, any>) => {
        const computedArea = calculateFloorArea(currentFormData.warehouse_length, val);
        return {
          ...currentFormData,
          warehouse_width: val,
          ...(computedArea ? { warehouse_floor_area: computedArea } : {})
        };
      }
    },
    {
      id: 'warehouse_length',
      label: 'Length (e.g. 12m, 20ft)',
      type: 'string' as const,
      onChangeHook: (val: any, currentFormData: Record<string, any>) => {
        const computedArea = calculateFloorArea(val, currentFormData.warehouse_width);
        return {
          ...currentFormData,
          warehouse_length: val,
          ...(computedArea ? { warehouse_floor_area: computedArea } : {})
        };
      }
    },
    {
      id: 'warehouse_floor_area',
      label: 'Floor Area (Auto-calculated)',
      type: 'string' as const,
    },
    {
      id: 'warehouse_status',
      label: 'Status',
      type: 'number' as const,
      required: true,
      render: (val: any) => {
        const isActive = val === 1 || val === '1' || val === true;
        return (
          <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
            isActive
              ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
              : 'bg-red-500/10 text-red-500 border border-red-500/20'
          }`}>
            {isActive ? 'Active' : 'Inactive'}
          </span>
        );
      }
    },
  ];

  const fetchWarehouses = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/warehouses');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch warehouses:', err);
      toast.error(err.message || 'Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const handleRefresh = () => fetchWarehouses();

  // Custom Validation for Duplicate Code & Dimension Unit Consistency
  const customValidate = (formData: Record<string, any>) => {
    const errors: Record<string, string> = {};

    // 1. Warehouse Code Duplication Check
    if (formData.warehouse_code) {
      const code = String(formData.warehouse_code).trim().toLowerCase();
      const duplicate = rows.find(r =>
        String(r.warehouse_code).trim().toLowerCase() === code &&
        String(r.id) !== String(formData.id || '')
      );
      if (duplicate) {
        errors.warehouse_code = `Warehouse Code '${formData.warehouse_code}' already exists. Duplicate warehouse codes are not allowed.`;
      }
    }

    // 2. Format validation for Length, Width, Height
    const len = parseDimensionUnit(formData.warehouse_length);
    const wid = parseDimensionUnit(formData.warehouse_width);
    const hgt = parseDimensionUnit(formData.warehouse_height);

    if (!len.valid) {
      errors.warehouse_length = 'Length must be a valid positive number followed by a unit of measure (e.g. 12m, 20ft, 200cm).';
    }
    if (!wid.valid) {
      errors.warehouse_width = 'Width must be a valid positive number followed by a unit of measure (e.g. 10m, 15ft, 200cm).';
    }
    if (!hgt.valid) {
      errors.warehouse_height = 'Height must be a valid positive number followed by a unit of measure (e.g. 5m, 12ft, 200cm).';
    }

    // 3. Same Unit of Measure Validation for Height, Length, and Width
    const unitsPresent: { field: string; unit: string; id: string }[] = [];
    if (len.num !== null && len.unit) unitsPresent.push({ field: 'Length', unit: len.unit, id: 'warehouse_length' });
    if (wid.num !== null && wid.unit) unitsPresent.push({ field: 'Width', unit: wid.unit, id: 'warehouse_width' });
    if (hgt.num !== null && hgt.unit) unitsPresent.push({ field: 'Height', unit: hgt.unit, id: 'warehouse_height' });

    if (unitsPresent.length > 1) {
      const primaryUnit = unitsPresent[0].unit;
      for (let i = 1; i < unitsPresent.length; i++) {
        if (unitsPresent[i].unit !== primaryUnit) {
          errors[unitsPresent[i].id] = `${unitsPresent[i].field} must use the same unit of measure as ${unitsPresent[0].field} ('${primaryUnit}'). Currently '${unitsPresent[i].unit}' is entered.`;
        }
      }
    }

    return errors;
  };

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/warehouses/${formData.id}` : '/api/master/warehouses';
    const method = isEdit ? 'PUT' : 'POST';

    // Auto calculate area if length and width are valid
    const autoArea = calculateFloorArea(formData.warehouse_length, formData.warehouse_width);

    try {
      const payloadData = {
        warehouse_code: formData.warehouse_code,
        warehouse_name: formData.warehouse_name,
        description: formData.description,
        warehouse_height: formData.warehouse_height || null,
        warehouse_width: formData.warehouse_width || null,
        warehouse_length: formData.warehouse_length || null,
        warehouse_floor_area: autoArea || formData.warehouse_floor_area || null,
        warehouse_status: formData.warehouse_status !== undefined ? formData.warehouse_status : 1,
        ...(isEdit && { updated_by: formData.updated_by }),
      };

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadData),
      });

      const payload = await res.json();

      if (!res.ok || (payload && payload.ok === false)) {
        throw new Error(payload?.message || `HTTP ${res.status}`);
      }

      toast.success(`Warehouse ${isEdit ? 'updated' : 'created'} successfully!`);
      fetchWarehouses();
    } catch (err: any) {
      console.error('Failed to save warehouse:', err);
      toast.error(err?.message || 'Warehouse save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/warehouses/${row.id}`,
        from: '/master/warehouse'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Warehouse Management</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Warehouses"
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

export default Warehouse;

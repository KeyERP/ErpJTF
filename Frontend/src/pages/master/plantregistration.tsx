import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const Plant_Registration: React.FC = () => {
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [rows, setRows] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchPlants = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/plant-registrations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch plants:', err);
      toast.error(err.message || 'Failed to load plants');
    } finally {
      setLoading(false);
    }
  };

  const fetchWarehouses = async () => {
    try {
      const res = await authenticatedFetch('/api/master/warehouses');
      if (res.ok) {
        const data = await res.json();
        const whArr = Array.isArray(data) ? data : (data.data || []);
        setWarehouses(whArr);
      }
    } catch (err: any) {
      console.error('Failed to fetch warehouses:', err);
    }
  };

  useEffect(() => {
    fetchPlants();
    fetchWarehouses();
  }, []);

  const handleRefresh = () => {
    fetchPlants();
    fetchWarehouses();
  };

  const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'plant_number', label: 'Plant Number', type: 'string' as const, required: true },
    { id: 'plant_name', label: 'Plant Name', type: 'string' as const, required: true },
    { id: 'plant_type', label: 'Plant Type', type: 'string' as const, required: true },
    { id: 'plant_serial_number', label: 'Serial Number', type: 'string' as const },
    { id: 'model_number', label: 'Model Number', type: 'string' as const },
    { id: 'manufactor_number', label: 'Manufacturer Number', type: 'string' as const },
    { id: 'capacity', label: 'Capacity', type: 'string' as const },
    { id: 'maintenance_period', label: 'Maintenance Period', type: 'string' as const },
    { id: 'technical_specification', label: 'Technical Specification', type: 'string' as const },
    {
      id: 'electricalandelectronic_specification',
      label: 'Electrical & Electronic Specification',
      type: 'string' as const,
    },
    { id: 'electronic_specification', label: 'Electronic Specification', type: 'string' as const },
    {
      id: 'manual_operation_specification',
      label: 'Manual Operation Specification',
      type: 'string' as const,
    },
    { id: 'maintaining_guide', label: 'Maintaining Guide', type: 'string' as const },
    { id: 'operation_methods', label: 'Operation Methods', type: 'string' as const },
    { id: 'analytical_manual', label: 'Analytical Manual', type: 'string' as const },
    { id: 'vendors_instruction_manual', label: 'Vendor Instruction Manual', type: 'string' as const },
    { id: 'safety_manual', label: 'Safety Manual', type: 'string' as const },
    { id: 'purchase_date', label: 'Purchase Date', type: 'date' as const },
    { id: 'po_number', label: 'PO Number', type: 'string' as const },
    { id: 'grn_number', label: 'GRN Number', type: 'string' as const },
    { id: 'asset_code', label: 'Asset Code', type: 'string' as const },
    {
      id: 'warehouse_code',
      label: 'Warehouse Code',
      type: 'enum' as const,
      options: warehouses.map(w => ({ value: w.id, label: `${w.warehouse_code} - ${w.warehouse_name}` })),
      required: true,
      render: (val: any) => {
        const wh = warehouses.find(w => String(w.id) === String(val) || String(w.warehouse_code) === String(val));
        return wh ? `${wh.warehouse_code} - ${wh.warehouse_name}` : (val ?? '');
      }
    },
    { id: 'condition', label: 'Condition', type: 'string' as const },
    { id: 'tag_number', label: 'Tag Number', type: 'string' as const },
    { id: 'size', label: 'Size', type: 'string' as const },
    { id: 'weight', label: 'Weight', type: 'string' as const },
    { id: 'output', label: 'Output', type: 'string' as const },
    { id: 'plant_registration_status', label: 'Status', type: 'number' as const, required: true },
  ];

  const customValidate = (formData: Record<string, any>): Record<string, string> => {
    const errors: Record<string, string> = {};
    const currentId = formData.id;

    // Plant number blank check
    if (!formData.plant_number || String(formData.plant_number).trim() === '') {
      errors.plant_number = 'Plant Number is required and cannot be blank spaces';
    }

    // Capacity validation: numbers, spaces, and alphabetics
    if (formData.capacity !== undefined && formData.capacity !== null && String(formData.capacity).trim() !== '') {
      const val = String(formData.capacity).trim();
      if (!/^[a-zA-Z0-9\s\-_.#/]+$/.test(val)) {
        errors.capacity = 'Capacity must be a positive value containing only numbers, spaces, and alphabetic characters';
      }
    }

    // Maintenance period validation: numbers, spaces, and alphabetics
    if (formData.maintenance_period !== undefined && formData.maintenance_period !== null && String(formData.maintenance_period).trim() !== '') {
      const val = String(formData.maintenance_period).trim();
      if (!/^[a-zA-Z0-9\s\-_.#/]+$/.test(val)) {
        errors.maintenance_period = 'Maintenance Period must be a positive value containing only numbers, spaces, and alphabetic characters';
      }
    }

    // Size validation: numbers, decimals, alphabetics, spaces, units
    if (formData.size !== undefined && formData.size !== null && String(formData.size).trim() !== '') {
      const val = String(formData.size).trim();
      if (!/^[a-zA-Z0-9\s\-_.#/xX*]+$/.test(val)) {
        errors.size = 'Size must be a positive value containing only numbers, decimals, spaces, and alphabetic characters';
      }
    }

    // Weight validation: numbers, decimals, alphabetics, spaces, units
    if (formData.weight !== undefined && formData.weight !== null && String(formData.weight).trim() !== '') {
      const val = String(formData.weight).trim();
      if (!/^[a-zA-Z0-9\s\-_.#/xX*]+$/.test(val)) {
        errors.weight = 'Weight must be a positive value containing only numbers, decimals, spaces, and alphabetic characters';
      }
    }

    // Unique checks: Plant number, serial number, asset code, tag number
    const uniqueFields = [
      { id: 'plant_number', label: 'Plant Number' },
      { id: 'plant_serial_number', label: 'Serial Number' },
      { id: 'asset_code', label: 'Asset Code' },
      { id: 'tag_number', label: 'Tag Number' },
    ];

    uniqueFields.forEach(({ id, label }) => {
      const val = formData[id];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        const strVal = String(val).trim().toLowerCase();
        const isDup = rows.some(r => {
          if (currentId && String(r.id) === String(currentId)) return false;
          const rVal = r[id];
          return rVal !== undefined && rVal !== null && String(rVal).trim().toLowerCase() === strVal;
        });
        if (isDup) {
          errors[id] = `${label} already exists. Duplicate values cannot be entered`;
        }
      }
    });

    return errors;
  };

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/plant-registrations/${formData.id}` : '/api/master/plant-registrations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        plant_number: formData.plant_number ? String(formData.plant_number).trim() : formData.plant_number,
        plant_name: formData.plant_name,
        plant_type: formData.plant_type,
        plant_serial_number: formData.plant_serial_number,
        model_number: formData.model_number,
        manufactor_number: formData.manufactor_number,
        capacity: formData.capacity,
        maintenance_period: formData.maintenance_period,
        technical_specification: formData.technical_specification,
        electricalandelectronic_specification: formData.electricalandelectronic_specification,
        electronic_specification: formData.electronic_specification,
        manual_operation_specification: formData.manual_operation_specification,
        maintaining_guide: formData.maintaining_guide,
        operation_methods: formData.operation_methods,
        analytical_manual: formData.analytical_manual,
        vendors_instruction_manual: formData.vendors_instruction_manual,
        safety_manual: formData.safety_manual,
        purchase_date: formData.purchase_date,
        po_number: formData.po_number,
        grn_number: formData.grn_number,
        asset_code: formData.asset_code,
        warehouse_code: formData.warehouse_code,
        condition: formData.condition,
        tag_number: formData.tag_number,
        size: formData.size,
        weight: formData.weight,
        output: formData.output,
        plant_registration_status: formData.plant_registration_status,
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
        toast.success('Plant updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Plant saved successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save plant:', err);
      toast.error(err?.message || 'Plant save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/plant-registrations/${row.id}`,
        from: '/master/plant-registration'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Plant Registration</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        title="Plant Registrations"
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

export default Plant_Registration;

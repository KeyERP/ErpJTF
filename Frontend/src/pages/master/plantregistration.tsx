import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'plant_number', label: 'Plant Number', type: 'string' as const },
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
  { id: 'warehouse_code', label: 'Warehouse Code', type: 'number' as const, required: true },
  { id: 'condition', label: 'Condition', type: 'string' as const },
  { id: 'tag_number', label: 'Tag Number', type: 'string' as const },
  { id: 'size', label: 'Size', type: 'number' as const },
  { id: 'weight', label: 'Weight', type: 'number' as const },
  { id: 'output', label: 'Output', type: 'string' as const },
  { id: 'plant_registration_status', label: 'Status', type: 'number' as const, required: true },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const Plant_Registration: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchPlants = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/plant-registrations');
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

  useEffect(() => {
    fetchPlants();
  }, []);

  const handleRefresh = () => fetchPlants();

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/plant-registrations/${formData.id}` : '/api/master/plant-registrations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        plant_number: formData.plant_number,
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
    if (!window.confirm(`Delete plant ${row.plant_name || row.id}?`)) return;

    try {
      const res = await fetch(`/api/master/plant-registrations/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Plant deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete plant:', err);
      toast.error(err.message || 'Failed to delete plant');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'plant_number', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Plant Registration</h2>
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
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Plant_Registration;


import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'equipment_code', label: 'Equipment Code', type: 'string' as const },
  { id: 'stock_number', label: 'Stock Number', type: 'string' as const, required: true },
  { id: 'equipment_name', label: 'Equipment Name', type: 'string' as const, required: true },
  { id: 'po_number', label: 'PO Number', type: 'string' as const },
  { id: 'grn_number', label: 'GRN Number', type: 'string' as const },
  { id: 'equipment_description', label: 'Equipment Description', type: 'string' as const },
  { id: 'equipment_type', label: 'Equipment Type', type: 'number' as const, required: true },
  { id: 'power_source', label: 'Power Source', type: 'number' as const, required: true },
  { id: 'equipment_registration_status', label: 'Equipment Registration Status', type: 'number' as const, required: true },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'string' as const },
  { id: 'created_at', label: 'Created At', type: 'string' as const },
  { id: 'updated_at', label: 'Updated At', type: 'string' as const },
];

const Equipment_Registration: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEquipments = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/equipment-registrations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch equipments:', err);
      toast.error(err.message || 'Failed to load equipments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  const handleRefresh = () => fetchEquipments();

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/equipment-registrations/${formData.id}` : '/api/master/equipment-registrations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        equipment_code: formData.equipment_code,
        stock_number: formData.stock_number,
        equipment_name: formData.equipment_name,
        po_number: formData.po_number,
        grn_number: formData.grn_number,
        equipment_description: formData.equipment_description,
        equipment_type: formData.equipment_type,
        power_source: formData.power_source,
        equipment_registration_status: formData.equipment_registration_status,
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
      if (!saved && res.status >= 200 && res.status < 300) saved = { ...formData };

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Equipment updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Equipment saved successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save equipment:', err);
      toast.error(err?.message || 'Equipment save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete equipment ${row.equipment_name || row.id}?`)) return;

    try {
      const res = await fetch(`/api/master/equipment-registrations/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Equipment deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete equipment:', err);
      toast.error(err.message || 'Failed to delete equipment');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'equipment_code', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Equipment Registration</h2>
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

export default Equipment_Registration;

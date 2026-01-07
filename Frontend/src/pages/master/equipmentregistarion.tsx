import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'equipment_code', label: 'Equipment Code', type: 'string' as const },
  { id: 'stock_number', label: 'Stock Number', type: 'string' as const },
  { id: 'equipment_name', label: 'Equipment Name', type: 'string' as const },
  { id: 'po_number', label: 'PO Number', type: 'string' as const },
  { id: 'grn_number', label: 'GRN Number', type: 'string' as const },
  { id: 'equipment_description', label: 'Equipment Description', type: 'string' as const },
  { id: 'equipment_type', label: 'Equipment Type', type: 'number' as const },
  { id: 'power_source', label: 'Power Source', type: 'number' as const },
  { id: 'equipment_registration_status', label: 'Equipment Registration Status', type: 'number' as const },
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
      const payload = await res.json();
      setRows(payload.data || payload || []);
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

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/equipment-registrations/${formData.id}` : '/api/master/equipment-registrations';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const payload = await res.json();

      if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

      const saved = payload.data ?? payload;
      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Equipment updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Equipment created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save equipment:', err);
      toast.error(err.message || 'Save failed');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete equipment "${row.equipment_name}"?`)) return;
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
    !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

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
        onRefresh={fetchEquipments}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Equipment_Registration;

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns for the Warehouse table
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'warehouse_code', label: 'Warehouse Code', type: 'string' as const },
  { id: 'warehouse_name', label: 'Warehouse Name', type: 'string' as const, required: true },
  { id: 'description', label: 'Description', type: 'string' as const },
  { id: 'warehouse_height', label: 'Height', type: 'number' as const },
  { id: 'warehouse_width', label: 'Width', type: 'number' as const },
  { id: 'warehouse_length', label: 'Length', type: 'number' as const },
  { id: 'warehouse_floor_area', label: 'Floor Area', type: 'number' as const },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'warehouse_status', label: 'Status', type: 'number' as const, required: true },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const Warehouse: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchWarehouses = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/warehouses');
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

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/warehouses/${formData.id}` : '/api/master/warehouses';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const payloadData = {
        warehouse_code: formData.warehouse_code,
        warehouse_name: formData.warehouse_name,
        description: formData.description,
        warehouse_height: formData.warehouse_height,
        warehouse_width: formData.warehouse_width,
        warehouse_length: formData.warehouse_length,
        warehouse_floor_area: formData.warehouse_floor_area,
        warehouse_status: formData.warehouse_status,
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
        toast.success('Warehouse updated successfully!');
      } else {
        setRows((prev) => [...prev, saved]);
        toast.success('Warehouse created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save warehouse:', err);
      toast.error(err?.message || 'Warehouse save failed.');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete warehouse ${row.warehouse_name || row.id}?`)) return;

    try {
      const res = await fetch(`/api/master/warehouses/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Warehouse deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete warehouse:', err);
      toast.error(err.message || 'Failed to delete warehouse');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'warehouse_code', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Warehouse Management</h2>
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

export default Warehouse;

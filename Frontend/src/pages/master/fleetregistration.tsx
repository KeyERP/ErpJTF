import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns for the table
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'fleet_number', label: 'Fleet Number', type: 'string' as const },
  { id: 'fleet_name', label: 'Fleet Name', type: 'string' as const },
  { id: 'fleet_registration_number', label: 'Fleet Registration Number', type: 'string' as const },
  { id: 'fleet_model_manufacture', label: 'Model Manufacturer', type: 'string' as const },
  { id: 'category_of_fleet', label: 'Fleet Category', type: 'string' as const },
  { id: 'current_meter_reading', label: 'Current Meter Reading', type: 'number' as const },
  { id: 'type_of_fuel_consumption', label: 'Fuel Type', type: 'string' as const },
  { id: 'loading_capacity', label: 'Loading Capacity', type: 'number' as const },
  { id: 'fleet_type', label: 'Fleet Type', type: 'string' as const },
  { id: 'make', label: 'Make', type: 'string' as const },
  { id: 'model', label: 'Model', type: 'string' as const },
  { id: 'fleet_manufacture_year', label: 'Manufacture Year', type: 'number' as const },
  { id: 'colour', label: 'Colour', type: 'string' as const },
  { id: 'engine_capacity', label: 'Engine Capacity', type: 'string' as const },
  { id: 'engine_number', label: 'Engine Number', type: 'string' as const },
  { id: 'chassis_number', label: 'Chassis Number', type: 'string' as const },
  { id: 'tax_period_from', label: 'Tax Period From', type: 'date' as const },
  { id: 'tax_period_to', label: 'Tax Period To', type: 'date' as const },
  { id: 'paid_amount', label: 'Paid Amount', type: 'number' as const },
  { id: 'insured_company', label: 'Insured Company', type: 'string' as const },
  { id: 'insurance_policy', label: 'Insurance Policy', type: 'string' as const },
  { id: 'insurance_start_date', label: 'Insurance Start Date', type: 'date' as const },
  { id: 'insurance_expire_date', label: 'Insurance Expire Date', type: 'date' as const },
  { id: 'amount', label: 'Insurance Amount', type: 'number' as const },
  { id: 'fleet_registration_status', label: 'Registration Status', type: 'string' as const },
  { id: 'created_by', label: 'Created By', type: 'string' as const },
  { id: 'updated_by', label: 'Updated By', type: 'string' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'string' as const },
  { id: 'deleted', label: 'Deleted', type: 'boolean' as const },
];

const Fleet_Registration: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchFleets = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/fleet-registrations');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const payload = await res.json();
      setRows(payload.data || payload || []);
    } catch (err: any) {
      console.error('Failed to fetch fleets:', err);
      toast.error(err.message || 'Failed to load fleets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFleets();
  }, []);

  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/master/fleet-registrations/${formData.id}` : '/api/master/fleet-registrations';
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
        toast.success('Fleet updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Fleet created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save fleet:', err);
      toast.error(err.message || 'Save failed');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete fleet "${row.fleet_name}"?`)) return;
    try {
      const res = await fetch(`/api/master/fleet-registrations/${row.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setRows((prev) => prev.filter((r) => r.id !== row.id));
      toast.success('Fleet deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete fleet:', err);
      toast.error(err.message || 'Failed to delete fleet');
    }
  };

  const formFilter = (col: any) =>
    !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'deleted_by', 'deleted'].includes(col.id);

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Fleet Registration</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={fetchFleets}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
        formColumnsFilter={formFilter}
      />
    </div>
  );
};

export default Fleet_Registration;

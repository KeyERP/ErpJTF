import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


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

// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Fleet_Registration: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState(initialRows);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Handlers for CRUD and Refresh buttons
  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => {
      setRows([...rows]); // For now, just reset rows
      setLoading(false);
    }, 1000);
  };

  const handleAdd = () => {
    setShowForm(true);
    console.log('Add customer clicked');
    // Open modal to add a new customer
  };

  const handleFormSubmit = (newRow: any) => {
    setRows((prev) => [...prev, newRow]);
  };


  const handleEdit = () => {
    console.log('Edit customer clicked');
    // Open modal to edit selected customer
  };

  const handleDelete = () => {
    console.log('Delete customer clicked');
    // Delete selected customer
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Fleet Registraion</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {showForm && (
        <DynamicForm
          columns={columns}
          onClose={() => setShowForm(false)}
          onSubmit={handleFormSubmit}
        />)}
    </div>
  );
};

export default Fleet_Registration;

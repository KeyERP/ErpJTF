import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


// Define columns for the Customer table
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'plant_number', label: 'Plant Number', type: 'string' as const },

  { id: 'plant_name', label: 'Plant Name', type: 'string' as const },

  { id: 'plant_type', label: 'Plant Type', type: 'string' as const },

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

  { id: 'warehouse_code', label: 'Warehouse Code', type: 'number' as const },

  { id: 'condition', label: 'Condition', type: 'string' as const },

  { id: 'tag_number', label: 'Tag Number', type: 'string' as const },

  { id: 'size', label: 'Size', type: 'number' as const },

  { id: 'weight', label: 'Weight', type: 'number' as const },

  { id: 'output', label: 'Output', type: 'string' as const },

  { id: 'plant_registration_status', label: 'Status', type: 'number' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },

  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

  // Soft delete fields (hide in UI tables)
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },

  { id: 'created_at', label: 'Created At', type: 'date' as const },

  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Plant_Registration: React.FC = () => {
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
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Plant Registration</h2>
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

export default Plant_Registration;

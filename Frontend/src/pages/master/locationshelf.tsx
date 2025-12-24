import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


// Define columns for the Customer table
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },
  { id: 'warehouse_code', label: 'Warehouse Code', type: 'string' as const },
  { id: 'bay_number', label: 'Bay Number', type: 'string' as const },
  { id: 'row_number', label: 'Row Number', type: 'string' as const },
  { id: 'rack_number', label: 'Rack Number', type: 'string' as const },
  { id: 'shelf_number', label: 'Shelf Number', type: 'string' as const },
  { id: 'shelf_description', label: 'Shelf Description', type: 'string' as const },
  { id: 'shelf_height', label: 'Shelf Height', type: 'number' as const },
  { id: 'shelf_width', label: 'Shelf Width', type: 'number' as const },
  { id: 'shelf_length', label: 'Shelf Length', type: 'number' as const },
  { id: 'shelf_floor_area', label: 'Shelf Floor Area', type: 'number' as const },
  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'location_shelf_design_status', label: 'Status', type: 'number' as const },
  // Soft delete fields (normally hidden)
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const, hidden: true },
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const, hidden: true },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },

];

// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Location_shelf: React.FC = () => {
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
        <h2 className="text-base font-medium">Location Shelf</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} underline hover:underline`}>
          Back to Dashboard
        </Link>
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

export default Location_shelf;

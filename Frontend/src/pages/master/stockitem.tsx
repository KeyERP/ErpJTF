// src/pages/customer.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


// Define columns for the Customer table
const columns = [
  { id: 'customerId', label: 'Customer ID', type: 'string' as const },
  { id: 'firstname', label: 'First Name', type: 'string' as const },
  { id: 'lastname', label: 'Last Name', type: 'string' as const },
  { id: 'email', label: 'Email', type: 'string' as const },
  { id: 'phone', label: 'Phone', type: 'string' as const },
  { id: 'address', label: 'Address', type: 'string' as const },
  { id: 'city', label: 'City', type: 'string' as const },
  { id: 'state', label: 'State', type: 'string' as const },
  { id: 'zipcode', label: 'Zip Code', type: 'string' as const },
  { id: 'country', label: 'Country', type: 'string' as const },
  { id: 'status', label: 'Status', type: 'string' as const },
];

// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Stock_item: React.FC = () => {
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
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Stock Management</h2>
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

export default Stock_item;

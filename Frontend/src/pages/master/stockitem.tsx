// src/pages/customer.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


// Define columns for the Customer table
const columns = [
  
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'stock_number', label: 'Stock Number', type: 'string' as const },
  { id: 'description', label: 'Description', type: 'string' as const },
  { id: 'unit', label: 'Unit', type: 'string' as const },
  { id: 'cost_price', label: 'Cost Price', type: 'number' as const },
  { id: 'barcode', label: 'Barcode', type: 'string' as const },
  { id: 'keyword', label: 'Keyword', type: 'string' as const },
  { id: 'group', label: 'Group', type: 'string' as const },
  { id: 'class', label: 'Class', type: 'string' as const },
  { id: 'serial_number', label: 'Serial Number', type: 'string' as const },
  { id: 'part_number', label: 'Part Number', type: 'string' as const },
  { id: 'model', label: 'Model', type: 'string' as const },
  { id: 'make', label: 'Make', type: 'string' as const },

  { id: 'minimum_qty', label: 'Minimum Quantity', type: 'number' as const },
  { id: 'maximum_qty', label: 'Maximum Quantity', type: 'number' as const },
  { id: 're_order_level', label: 'Re-order Level', type: 'number' as const },

  { id: 'substitute_stock_number', label: 'Substitute Stock Number', type: 'string' as const },
  { id: 'enduser', label: 'End User', type: 'number' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'verified_by', label: 'Verified By', type: 'number' as const },
  { id: 'approved_by', label: 'Approved By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

  { id: 'stock_item_grade', label: 'Item Grade', type: 'string' as const },
  { id: 'stock_item_chem_c', label: 'Chemical C', type: 'string' as const },
  { id: 'stock_item_chem_mn', label: 'Chemical Mn', type: 'string' as const },
  { id: 'stock_item_mech_ys', label: 'Mechanical YS', type: 'string' as const },
  { id: 'stock_item_mech_ts', label: 'Mechanical TS', type: 'string' as const },
  { id: 'stock_item_mech_el', label: 'Mechanical EL', type: 'string' as const },

  { id: 'stock_item_physical_weight', label: 'Physical Weight', type: 'number' as const },
  { id: 'stock_item_physical_width', label: 'Physical Width', type: 'string' as const },
  { id: 'stock_item_physical_thickness', label: 'Physical Thickness', type: 'string' as const },

  { id: 'stock_item_date_of_mfr', label: 'Manufacture Date', type: 'date' as const },
  { id: 'stock_item_date_of_expiry', label: 'Expiry Date', type: 'date' as const },

  { id: 'stock_item_special_ins', label: 'Special Instructions', type: 'string' as const },
  { id: 'stock_item_storage_method', label: 'Storage Method', type: 'string' as const },
  { id: 'stock_item_handling_method', label: 'Handling Method', type: 'string' as const },

  { id: 'stock_item_inspection_required', label: 'Inspection Required', type: 'boolean' as const },

  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },
  { id: 'stock_items_status', label: 'Status', type: 'boolean' as const },

  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },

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

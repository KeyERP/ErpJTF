// src/pages/sales.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '../contexts/ThemeContext';
import DataTable from '../components/subcomponents/tables/DataTable';
import DynamicForm from '../components/subcomponents/forms/DynamicForm';


const columns = [
  { id: 'salesId', label: 'Sales ID', type: 'string' as const },
  { id: 'itemName', label: 'Item Name', type: 'string' as const },
  { id: 'itemDescription', label: 'Item Description', type: 'string' as const },
  { id: 'supplierName', label: 'Supplier Name', type: 'string' as const },
  { id: 'unitPrice', label: 'Unit Price', type: 'string' as const },
  { id: 'numberOfItems', label: 'Number of Items', type: 'number' as const },
  { id: 'totalPrice', label: 'Total Price', type: 'string' as const },
];


const initialRows = [
  {
    salesId: 'S001',
    itemName: 'Gaming Laptop',
    itemDescription: 'High-performance laptop with RTX graphics',
    supplierName: 'TechCorp',
    unitPrice: '$999.99',
    numberOfItems: 2,
    totalPrice: '$1,999.98',
  },
  {
    salesId: 'S002',
    itemName: 'Wireless Mouse',
    itemDescription: 'Ergonomic wireless mouse with RGB lighting',
    supplierName: 'GadgetHub',
    unitPrice: '$49.99',
    numberOfItems: 10,
    totalPrice: '$499.90',
  },
  {
    salesId: 'S003',
    itemName: 'Office Chair',
    itemDescription: 'Adjustable ergonomic chair for long hours',
    supplierName: 'FurniPro',
    unitPrice: '$299.99',
    numberOfItems: 5,
    totalPrice: '$1,499.95',
  },
  {
    salesId: 'S004',
    itemName: 'USB-C Cable',
    itemDescription: 'Durable 2m USB-C charging cable',
    supplierName: 'CableMasters',
    unitPrice: '$19.99',
    numberOfItems: 20,
    totalPrice: '$399.80',
  },
  {
    salesId: 'S005',
    itemName: 'Bluetooth Speaker',
    itemDescription: 'Portable speaker with 10-hour battery life',
    supplierName: 'AudioTech',
    unitPrice: '$79.99',
    numberOfItems: 8,
    totalPrice: '$639.92',
  },
  {
    salesId: 'S006',
    itemName: 'Monitor Stand',
    itemDescription: 'Adjustable stand for dual monitors',
    supplierName: 'DeskEssentials',
    unitPrice: '$89.99',
    numberOfItems: 3,
    totalPrice: '$269.97',
  },
  {
    salesId: 'S007',
    itemName: 'Gaming Laptop',
    itemDescription: 'High-performance laptop with RTX graphics',
    supplierName: 'TechCorp',
    unitPrice: '$999.99',
    numberOfItems: 2,
    totalPrice: '$1,999.98',
  },
  {
    salesId: 'S008',
    itemName: 'Wireless Mouse',
    itemDescription: 'Ergonomic wireless mouse with RGB lighting',
    supplierName: 'GadgetHub',
    unitPrice: '$49.99',
    numberOfItems: 10,
    totalPrice: '$499.90',
  },
  {
    salesId: 'S009',
    itemName: 'Office Chair',
    itemDescription: 'Adjustable ergonomic chair for long hours',
    supplierName: 'FurniPro',
    unitPrice: '$299.99',
    numberOfItems: 5,
    totalPrice: '$1,499.95',
  },
  {
    salesId: 'S010',
    itemName: 'USB-C Cable',
    itemDescription: 'Durable 2m USB-C charging cable',
    supplierName: 'CableMasters',
    unitPrice: '$19.99',
    numberOfItems: 20,
    totalPrice: '$399.80',
  },
  {
    salesId: 'S011',
    itemName: 'Bluetooth Speaker',
    itemDescription: 'Portable speaker with 10-hour battery life',
    supplierName: 'AudioTech',
    unitPrice: '$79.99',
    numberOfItems: 8,
    totalPrice: '$639.92',
  },
  {
    salesId: 'S006',
    itemName: 'Monitor Stand',
    itemDescription: 'Adjustable stand for dual monitors',
    supplierName: 'DeskEssentials',
    unitPrice: '$89.99',
    numberOfItems: 3,
    totalPrice: '$269.97',
  },
];

const Sales: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState(initialRows);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Handlers for CRUD and Refresh buttons
  const handleRefresh = () => {
    console.log('Add button clicked');
    setLoading(true);
    setTimeout(() => {
      setRows([...rows]); // For now, just reset rows
      setLoading(false);
    }, 1000);
  };

  const handleAdd = () => {
    setShowForm(true);
    console.log('Add button clicked');
    // You can open a modal here to add a row
  };

  const handleFormSubmit = (newRow: any) => {
    setRows((prev) => [...prev, newRow]);
  };


  const handleEdit = () => {
    console.log('Edit button clicked');
    // You can open a modal to edit selected row
  };

  const handleDelete = () => {
    console.log('Delete button clicked');
    // You can delete selected row
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Sales Management</h2>
        <Link
          to="/dashboard"
          className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`}
          title="Back to Dashboard"
        >
          <FiHome className="w-5 h-5" />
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

export default Sales;

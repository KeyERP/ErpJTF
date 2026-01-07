// src/pages/inventory.tsx
import React, { useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import DataTable from '../components/subcomponents/tables/DataTable';
import DynamicForm from '../components/subcomponents/forms/DynamicForm';

const columns = [
  { id: 'inventoryId', label: 'Inventory ID', type: 'string' as const },
  { id: 'itemName', label: 'Item Name', type: 'string' as const },
  { id: 'itemDescription', label: 'Item Description', type: 'string' as const },
  { id: 'quantity', label: 'Quantity', type: 'number' as const },
  { id: 'location', label: 'Location', type: 'string' as const },
  { id: 'status', label: 'Status', type: 'string' as const },
];

const initialRows = [
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
  {
    inventoryId: 'i001',
    itemName: 'Laptop',
    itemDescription: '15-inch display, 256GB SSD, 8GB RAM',
    quantity: 50,
    location: 'Warehouse A',
    status: 'In Stock',
  },
];

const Inventory: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState(initialRows);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => {
      setRows([...rows]);
      setLoading(false);
    }, 1000);
  };

  const handleAdd = () => {
    setShowForm(true);
    console.log('Add new inventory item');
  };

  const handleFormSubmit = (newRow: any) => {
    setRows((prev) => [...prev, newRow]);
  };

  const handleEdit = () => {
    console.log('Edit inventory item');
  };

  const handleDelete = () => {
    console.log('Delete inventory item');
  };


  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Inventory Management</h2>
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
}

export default Inventory;
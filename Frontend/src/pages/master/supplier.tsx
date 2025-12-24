// src/pages/customer.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


// Define columns for the Customer table
const columns = [
  
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'supplier_code', label: 'Supplier Code', type: 'string' as const },

  { id: 'supplier_name', label: 'Supplier Name', type: 'string' as const },

  {
    id: 'business_registration_number',
    label: 'Business Registration Number',
    type: 'string' as const,
  },

  {
    id: 'business_registration_image',
    label: 'Business Registration Image',
    type: 'number' as const,
  },

  {
    id: 'supplier_registration_type',
    label: 'Registration Type',
    type: 'number' as const,
  },

  { id: 'supplier_vat_number', label: 'VAT Number', type: 'string' as const },

  { id: 'supplier_product_type', label: 'Product Type', type: 'string' as const },

  { id: 'supplier_address_line1', label: 'Address Line 1', type: 'string' as const },

  { id: 'supplier_address_line2', label: 'Address Line 2', type: 'string' as const },

  { id: 'supplier_web_address', label: 'Web Address', type: 'string' as const },

  { id: 'supplier_mobile_number', label: 'Mobile Number', type: 'string' as const },

  { id: 'supplier_svat_number', label: 'SVAT Number', type: 'string' as const },

  {
    id: 'supplier_fixedphone_number',
    label: 'Fixed Phone Number',
    type: 'string' as const,
  },

  { id: 'supplier_email', label: 'Email', type: 'string' as const },

  { id: 'supplier_type', label: 'Supplier Type', type: 'number' as const },

  { id: 'supplier_status', label: 'Status', type: 'number' as const },

  {
    id: 'supplier_contact_person_name',
    label: 'Contact Person Name',
    type: 'string' as const,
  },

  {
    id: 'supplier_contact_person_designation',
    label: 'Contact Person Designation',
    type: 'string' as const,
  },

  {
    id: 'supplier_contact_person_mobile_number',
    label: 'Contact Person Mobile',
    type: 'string' as const,
  },

  {
    id: 'supplier_contact_person_email',
    label: 'Contact Person Email',
    type: 'string' as const,
  },

  { id: 'supplier_bank_name', label: 'Bank Name', type: 'string' as const },

  { id: 'supplier_bank_branch', label: 'Bank Branch', type: 'string' as const },

  {
    id: 'supplier_bank_account_number',
    label: 'Bank Account Number',
    type: 'string' as const,
  },

  { id: 'created_by', label: 'Created By', type: 'number' as const },

  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

 
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const},
  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const},

  { id: 'created_at', label: 'Created At', type: 'date' as const },

  { id: 'updated_at', label: 'Updated At', type: 'date' as const },


];

// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Supplier: React.FC = () => {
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
        <h2 className="text-base font-medium">Supplier Management</h2>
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

export default Supplier;

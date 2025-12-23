// src/pages/customer.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import DataTable from '../components/subcomponents/tables/DataTable';
import DynamicForm from '../components/subcomponents/forms/DynamicForm';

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
  {
    customerId: 'C001',
    firstname: 'John',
    lastname: 'Doe',
    email: 'john.doe@example.com',
    phone: '+1 555-1234',
    address: '123 Main St',
    city: 'New York',
    state: 'NY',
    zipcode: '10001',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C002',
    firstname: 'Jane',
    lastname: 'Smith',
    email: 'jane.smith@example.com',
    phone: '+1 555-5678',
    address: '456 Oak Ave',
    city: 'Los Angeles',
    state: 'CA',
    zipcode: '90210',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C003',
    firstname: 'Bob',
    lastname: 'Johnson',
    email: 'bob.johnson@example.com',
    phone: '+1 555-9012',
    address: '789 Pine Rd',
    city: 'Chicago',
    state: 'IL',
    zipcode: '60601',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C004',
    firstname: 'Alice',
    lastname: 'Brown',
    email: 'alice.brown@example.com',
    phone: '+1 555-3456',
    address: '101 Elm St',
    city: 'Houston',
    state: 'TX',
    zipcode: '77001',
    country: 'USA',
    status: 'Inactive',
  },
  {
    customerId: 'C005',
    firstname: 'Charlie',
    lastname: 'Davis',
    email: 'charlie.davis@example.com',
    phone: '+1 555-7890',
    address: '202 Maple Dr',
    city: 'Phoenix',
    state: 'AZ',
    zipcode: '85001',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C006',
    firstname: 'Diana',
    lastname: 'Wilson',
    email: 'diana.wilson@example.com',
    phone: '+1 555-2345',
    address: '303 Birch Ln',
    city: 'Philadelphia',
    state: 'PA',
    zipcode: '19101',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C007',
    firstname: 'Eve',
    lastname: 'Martinez',
    email: 'eve.martinez@example.com',
    phone: '+1 555-6789',
    address: '404 Cedar Way',
    city: 'San Antonio',
    state: 'TX',
    zipcode: '78201',
    country: 'USA',
    status: 'Pending',
  },
  {
    customerId: 'C008',
    firstname: 'Frank',
    lastname: 'Anderson',
    email: 'frank.anderson@example.com',
    phone: '+1 555-0123',
    address: '505 Walnut St',
    city: 'San Diego',
    state: 'CA',
    zipcode: '92101',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C009',
    firstname: 'Grace',
    lastname: 'Thomas',
    email: 'grace.thomas@example.com',
    phone: '+1 555-4567',
    address: '606 Ash Blvd',
    city: 'Dallas',
    state: 'TX',
    zipcode: '75201',
    country: 'USA',
    status: 'Inactive',
  },
  {
    customerId: 'C010',
    firstname: 'Henry',
    lastname: 'Taylor',
    email: 'henry.taylor@example.com',
    phone: '+1 555-8901',
    address: '707 Spruce Ave',
    city: 'San Jose',
    state: 'CA',
    zipcode: '95101',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C011',
    firstname: 'Ivy',
    lastname: 'Moore',
    email: 'ivy.moore@example.com',
    phone: '+1 555-1357',
    address: '808 Hemlock Rd',
    city: 'Austin',
    state: 'TX',
    zipcode: '73301',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C012',
    firstname: 'Jack',
    lastname: 'Jackson',
    email: 'jack.jackson@example.com',
    phone: '+1 555-2468',
    address: '909 Fir St',
    city: 'Jacksonville',
    state: 'FL',
    zipcode: '32201',
    country: 'USA',
    status: 'Pending',
  },
  {
    customerId: 'C013',
    firstname: 'Kara',
    lastname: 'White',
    email: 'kara.white@example.com',
    phone: '+1 555-3579',
    address: '1010 Poplar Dr',
    city: 'Fort Worth',
    state: 'TX',
    zipcode: '76101',
    country: 'USA',
    status: 'Active',
  },
  {
    customerId: 'C014',
    firstname: 'Leo',
    lastname: 'Harris',
    email: 'leo.harris@example.com',
    phone: '+1 555-4680',
    address: '1111 Cypress Ln',
    city: 'Columbus',
    state: 'OH',
    zipcode: '43201',
    country: 'USA',
    status: 'Inactive',
  },
  {
    customerId: 'C015',
    firstname: 'Mia',
    lastname: 'Martin',
    email: 'mia.martin@example.com',
    phone: '+1 555-5791',
    address: '1212 Willow Way',
    city: 'Charlotte',
    state: 'NC',
    zipcode: '28201',
    country: 'USA',
    status: 'Active',
  },
];

const Customer: React.FC = () => {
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
        <h2 className="text-base font-medium">Customer Management</h2>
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

export default Customer;

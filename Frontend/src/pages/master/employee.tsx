import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DynamicForm from '@/components/subcomponents/forms/DynamicForm';


// Define columns for the Employee table
const columns = [
  { id: 'id', label: 'ID', type: 'number' as const },

  { id: 'employee_reg_no', label: 'Employee Reg No', type: 'string' as const },
  { id: 'employee_epf_no', label: 'Employee EPF No', type: 'string' as const },
  { id: 'employee_fullname', label: 'Employee Full Name', type: 'string' as const },
  { id: 'employee_name_with_initial', label: 'Employee Name With Initial', type: 'string' as const },

  { id: 'residential_address_line1', label: 'Residential Address Line 1', type: 'string' as const },
  { id: 'residential_address_line2', label: 'Residential Address Line 2', type: 'string' as const },
  { id: 'postal_address_line1', label: 'Postal Address Line 1', type: 'string' as const },
  { id: 'postal_address_line2', label: 'Postal Address Line 2', type: 'string' as const },

  { id: 'date_of_birth', label: 'Date of Birth', type: 'date' as const },
  { id: 'gender', label: 'Gender', type: 'string' as const },
  { id: 'civil_status', label: 'Civil Status', type: 'string' as const },

  { id: 'employee_nic_no', label: 'Employee NIC No', type: 'string' as const },
  { id: 'employee_mobile_number', label: 'Employee Mobile No', type: 'string' as const },
  { id: 'employee_residential_phone_number', label: 'Employee Home No', type: 'string' as const },
  { id: 'employee_email', label: 'Employee Email', type: 'string' as const },

  { id: 'employee_type_id', label: 'Employee Type', type: 'number' as const },
  { id: 'section_id', label: 'Section', type: 'number' as const },
  { id: 'department_id', label: 'Department', type: 'number' as const },

  { id: 'join_date', label: 'Join Date', type: 'date' as const },
  { id: 'last_date', label: 'Last Date', type: 'date' as const },

  { id: 'designation', label: 'Designation', type: 'string' as const },
  { id: 'remark', label: 'Remark', type: 'string' as const },

  { id: 'role_id', label: 'Role', type: 'number' as const },
  { id: 'responsibility', label: 'Responsibility', type: 'string' as const },

  { id: 'fleet_number', label: 'Fleet Number', type: 'number' as const },

  { id: 'employee_status', label: 'Status', type: 'number' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },
  { id: 'updated_by', label: 'Updated By', type: 'number' as const },
  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },

  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },
  { id: 'created_at', label: 'Created At', type: 'date' as const },
  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];


// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Employee: React.FC = () => {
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

  };

  const handleFormSubmit = (newRow: any) => {
    setRows((prev) => [...prev, newRow]);
  };


  const handleEdit = () => {
    console.log('Edit customer clicked');

  };

  const handleDelete = () => {
    console.log('Delete customer clicked');

  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Employee</h2>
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

export default Employee;

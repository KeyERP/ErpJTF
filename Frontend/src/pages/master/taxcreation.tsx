import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';


// Define columns for the Customer table
const columns = [
  { id: 'id', label: 'Tax ID', type: 'number' as const },

  { id: 'tax_code', label: 'Tax Code', type: 'string' as const },

  { id: 'tax_name', label: 'Tax Name', type: 'string' as const },

  { id: 'tax_rate', label: 'Tax Rate', type: 'number' as const },

  { id: 'tax_description', label: 'Description', type: 'string' as const },

  { id: 'start_date', label: 'Start Date', type: 'date' as const },

  { id: 'expire_date', label: 'Expire Date', type: 'date' as const },

  { id: 'created_by', label: 'Created By', type: 'number' as const },

  { id: 'updated_by', label: 'Updated By', type: 'number' as const },

  { id: 'tax_creation_status', label: 'Status', type: 'number' as const },

  { id: 'deleted_by', label: 'Deleted By', type: 'number' as const },

  { id: 'deleted_at', label: 'Deleted At', type: 'date' as const },

  { id: 'created_at', label: 'Created At', type: 'date' as const },

  { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

// Sample rows (replace with real data from API/state)
const initialRows = [
  {},
];

const Tax_creation: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>(initialRows);
  const [loading, setLoading] = useState(false);
  // Handlers for CRUD and Refresh buttons
  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => {
      setRows([...rows]); // For now, just reset rows
      setLoading(false);
    }, 1000);
  };

  const handleFormSubmit = (formData: any) => {
    if (formData.id) {
      setRows((prev) => prev.map(r => r.id === formData.id ? formData : r));
      toast.success('Tax updated successfully!');
    } else {
      const newId = rows.length > 0 ? Math.max(...rows.map((r: any) => r.id || 0)) + 1 : 1;
      setRows((prev) => [...prev, { ...formData, id: newId }]);
      toast.success('Tax saved successfully!');
    }
  };

  const handleDelete = () => {
    console.log('Delete customer clicked');
    toast.success('Tax deleted successfully!');
    // Delete selected customer
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>Tax Creation</h2>
        <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={() => { }}
        onEdit={() => { }}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
      />
    </div>
  );
};

export default Tax_creation;

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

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

const StockItem: React.FC = () => {
  const { theme } = useTheme();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // =========================
  // FETCH
  // =========================
  const fetchStockItems = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/master/stock-items');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err) {
      console.error('Failed to fetch stock items:', err);
      toast.error('Failed to load stock items');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockItems();
  }, []);

  const handleRefresh = () => fetchStockItems();

  // =========================
  // CREATE & UPDATE
  // =========================
  const handleFormSubmit = async (formData: any) => {
    const isEdit = !!formData.id;
    const url = isEdit
      ? `/api/master/stock-items/${formData.id}`
      : '/api/master/stock-items';

    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await res.json()
        : await res.text();

      if (!res.ok) {
        const msg =
          typeof payload === 'string'
            ? payload
            : payload?.message || payload?.error || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      const saved = payload?.data ?? payload;

      if (isEdit) {
        setRows(prev => prev.map(r => r.id === saved.id ? saved : r));
        toast.success('Stock item updated successfully!');
      } else {
        setRows(prev => [...prev, saved]);
        toast.success('Stock item created successfully!');
      }
    } catch (err: any) {
      console.error('Failed to save stock item:', err);
      toast.error(err?.message || 'Stock item save failed');
    }
  };

  // =========================
  // DELETE
  // =========================
  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete stock item ${row.stock_number}?`)) return;

    try {
      const res = await fetch(`/api/master/stock-items/${row.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      setRows(prev => prev.filter(r => r.id !== row.id));
      toast.success('Stock item deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete stock item:', err);
      toast.error(err?.message || 'Failed to delete stock item');
    }
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <h2 className={`text-xl font-bold ${theme.headingText}`}>
          Stock Management
        </h2>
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
        onAdd={() => {}}
        onEdit={() => {}}
        onDelete={handleDelete}
        onSave={handleFormSubmit}
      />
    </div>
  );
};

export default StockItem;

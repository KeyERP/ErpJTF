import React, { useState, useEffect, useMemo } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiLayers } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import StockItemCreateModal from '@/components/subcomponents/master/StockItemCreateModal';

const DEFAULT_UNITS = ["Pcs", "Nos", "Kg", "Grams", "Box", "Packet", "Meter", "Feet", "Ltr", "ml", "Each", "Set"];

const StockItem: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Custom Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialData, setModalInitialData] = useState<any>(null);
  const [preselectedGroup, setPreselectedGroup] = useState<string>('');
  const [preselectedClass, setPreselectedClass] = useState<string>('');
  const [preselectedSubclass, setPreselectedSubclass] = useState<string>('');

  const dynamicUnits = useMemo(() => {
    const set = new Set(DEFAULT_UNITS);
    rows.forEach(r => {
      if (r.unit && typeof r.unit === 'string' && r.unit.trim()) {
        set.add(r.unit.trim());
      }
    });
    return Array.from(set);
  }, [rows]);

  const columns = useMemo(() => [
    { id: 'id', label: 'ID', type: 'number' as const },
    {
      id: 'stock_number',
      label: 'Stock Number',
      type: 'string' as const,
      required: true,
      pattern: /^[a-zA-Z0-9]+$/,
      patternError: 'Stock Number must contain only alphabetic and numeric values (no spaces or special characters).',
      render: (val: string) => {
        if (!val) return '—';
        const str = String(val).trim();
        // Format display if matches standard lengths
        let display = str;
        if (str.length === 12) {
          display = `${str.slice(0, 2)}-${str.slice(2, 4)}-${str.slice(4, 6)}-${str.slice(6, 10)}-${str.slice(10, 12)}`;
        } else if (str.length === 9) {
          display = `${str.slice(0, 2)}-${str.slice(2, 4)}-${str.slice(4, 6)}-${str.slice(6, 9)}`;
        } else if (str.length === 7) {
          display = `${str.slice(0, 2)}-${str.slice(2, 4)}-${str.slice(4, 7)}`;
        }

        return (
          <div className="font-mono font-bold text-xs text-blue-600 dark:text-blue-400">
            <span>{str}</span>
            {display !== str && (
              <span className="block text-[10px] text-gray-400 font-normal">
                {display}
              </span>
            )}
          </div>
        );
      }
    },
    { id: 'description', label: 'Description', type: 'string' as const, required: true },
    {
      id: 'availability_status',
      label: 'Availability',
      type: 'string' as const,
      render: (val: string, row: any) => {
        const isAvail = val === 'Available' || (parseFloat(row?.total_qty || 0) > 0 && row?.stock_items_status !== 0 && row?.stock_items_status !== '0');
        const displayLabel = isAvail ? 'Available' : 'Not Available';
        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              isAvail
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
            }`}
          >
            {displayLabel}
          </span>
        );
      }
    },
    { id: 'unit', label: 'Unit', type: 'enum' as const, allowCustom: true, enumValues: dynamicUnits, required: true },
    { id: 'cost_price', label: 'Cost Price', type: 'number' as const, required: true, min: 0 },
    { id: 'low_selling_price', label: 'Low Selling Price', type: 'number' as const, min: 0 },
    { id: 'barcode', label: 'Barcode', type: 'string' as const },
    { id: 'keyword', label: 'Keyword', type: 'string' as const },
    { id: 'group', label: 'Group', type: 'string' as const },
    { id: 'class', label: 'Class', type: 'string' as const },
    { id: 'serial_number', label: 'Serial Number', type: 'string' as const },
    { id: 'part_number', label: 'Part Number', type: 'string' as const },
    { id: 'model', label: 'Model', type: 'string' as const },
    { id: 'make', label: 'Make', type: 'string' as const },
    { id: 'minimum_qty', label: 'Minimum Quantity', type: 'number' as const, min: 0 },
    { id: 'maximum_qty', label: 'Maximum Quantity', type: 'number' as const, min: 0 },
    { id: 're_order_level', label: 'Re-order Level', type: 'number' as const, min: 0 },
    { id: 'substitute_stock_number', label: 'Substitute Stock Number', type: 'string' as const },
    { id: 'enduser', label: 'End User', type: 'number' as const },
    { id: 'created_by', label: 'Created By', type: 'string' as const },
    { id: 'verified_by', label: 'Verified By', type: 'string' as const },
    { id: 'approved_by', label: 'Approved By', type: 'string' as const },
    { id: 'updated_by', label: 'Updated By', type: 'string' as const },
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
    { id: 'stock_items_status', label: 'Status', type: 'number' as const, required: true },
  ], [dynamicUnits]);

  const fetchStockItems = async () => {
    setLoading(true);
    try {
      const res = await authenticatedFetch('/api/master/stock-items');
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      const rowsArr = Array.isArray(data) ? data : (data.data || []);
      setRows(rowsArr);
    } catch (err: any) {
      console.error('Failed to fetch stock items:', err);
      toast.error(err.message || 'Failed to load stock items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockItems();
  }, []);

  // Check URL query params if navigating from Group Classification window
  useEffect(() => {
    const isNew = searchParams.get('new') === 'true';
    const grp = searchParams.get('group');
    const cls = searchParams.get('class');
    const sub = searchParams.get('subclass');

    if (isNew) {
      if (grp) setPreselectedGroup(grp);
      if (cls) setPreselectedClass(cls);
      if (sub) setPreselectedSubclass(sub);
      setModalInitialData(null);
      setIsModalOpen(true);
    }
  }, [searchParams]);

  const handleRefresh = () => fetchStockItems();

  const handleOpenAdd = () => {
    setModalInitialData(null);
    setPreselectedGroup('');
    setPreselectedClass('');
    setPreselectedSubclass('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (row: any) => {
    setModalInitialData(row);
    setIsModalOpen(true);
  };

  const handleItemSaved = (saved: any) => {
    setRows((prev) => {
      const exists = prev.some((r) => String(r.id) === String(saved.id));
      if (exists) {
        return prev.map((r) => (String(r.id) === String(saved.id) ? saved : r));
      }
      return [...prev, saved];
    });
  };

  const handleDelete = async (row: any) => {
    navigate('/login', {
      state: {
        intent: 'DELETE',
        url: `/api/master/stock-items/${row.id}`,
        from: '/master/stock-item'
      }
    });
  };

  return (
    <div className={`${theme.textPrimary} space-y-6 p-6`}>
      <div className="flex justify-between items-center">
        <div>
          <h2 className={`text-xl font-bold ${theme.headingText}`}>
            Stock Management
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Enterprise Master Stock Registry & Federal Supply Group (FSG) Standard Numbering
          </p>
        </div>
        <Link
          to="/dashboard"
          className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`}
          title="Back to Dashboard"
        >
          <FiHome className="w-5 h-5" />
        </Link>
      </div>

      <DataTable
        title="Stock Items Registry"
        columns={columns}
        rows={rows}
        loading={loading}
        onRefresh={handleRefresh}
        onAdd={handleOpenAdd}
        onEdit={handleOpenEdit}
        onDelete={(r) => handleDelete(r)}
        disableDefaultForm={true}
        extraHeaderButtons={
          <button
            onClick={() => navigate('/master/stock-group-classification')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
              isDark
                ? 'bg-indigo-600/90 border-indigo-500 text-white hover:bg-indigo-600 shadow-lg shadow-indigo-500/20'
                : 'bg-indigo-600 border-transparent text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20'
            }`}
            title="Stock Item Group Classification Hierarchy"
          >
            <FiLayers className="w-4 h-4" />
            <span>Group Classification</span>
          </button>
        }
        formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'deleted_at', 'created_by', 'updated_by', 'verified_by', 'approved_by', 'deleted_by'].includes(col.id)}
      />

      {/* High-Performance FSG Stock Item Creator & Editor Modal */}
      <StockItemCreateModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSaved={handleItemSaved}
        initialData={modalInitialData}
        existingItems={rows}
        preselectedGroup={preselectedGroup}
        preselectedClass={preselectedClass}
        preselectedSubclass={preselectedSubclass}
      />
    </div>
  );
};

export default StockItem;

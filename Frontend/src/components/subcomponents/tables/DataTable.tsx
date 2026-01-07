// src/components/subcomponents/tables/DataTable.tsx
import { useState } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { FiFilter, FiRefreshCw, FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';

interface Column {
  id: string;
  label: string;
  type?: 'string' | 'number' | 'date' | 'boolean' | 'enum';
  enumValues?: string[];
  align?: 'left' | 'right' | 'center';
}

interface Row {
  [key: string]: any;
}

interface DataTableProps {
  columns: Column[];
  rows: Row[];
  loading?: boolean;
  onRefresh?: () => void;
  onAdd?: () => void;
  onEdit?: (row: Row) => void;
  onDelete?: (row: Row) => void;
  rowsPerPageOptions?: number[];
}

export default function DataTable({
  columns,
  rows = [],
  loading = false,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
  rowsPerPageOptions = [5, 10, 25],
}: DataTableProps) {
  const { theme } = useTheme();

  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(rowsPerPageOptions[0]);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [searchColumn, setSearchColumn] = useState<string | null>(null); // State for selected search column
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  // Sorting handler
  const handleSort = (columnId: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key: columnId, direction });
  };

  // Handle Column Selection
  const handleColumnSelect = (columnId: string | null) => {
    setSearchColumn(columnId);
    setShowFilters(false); // Close dropdown after selection
  };

  // Get current search label
  const searchLabel = searchColumn
    ? columns.find(c => c.id === searchColumn)?.label
    : 'all fields';

  // Apply search
  const filteredRows = Array.isArray(rows)
    ? rows.filter((row) => {
      // If no search text, show all
      if (!search) return true;

      const lowerSearch = search.toLowerCase();

      // If a specific column is selected, search only that column
      if (searchColumn) {
        return String(row[searchColumn] || '').toLowerCase().includes(lowerSearch);
      }

      // Otherwise, search all columns
      return Object.values(row).some(val =>
        String(val || '').toLowerCase().includes(lowerSearch)
      );
    })
    : [];

  // Apply sorting
  const sortedRows = [...filteredRows].sort((a, b) => {
    if (!sortConfig) return 0;
    const { key, direction } = sortConfig;
    const valueA = a[key];
    const valueB = b[key];

    if (typeof valueA === 'number' && typeof valueB === 'number') {
      return direction === 'asc' ? valueA - valueB : valueB - valueA;
    }

    return direction === 'asc'
      ? String(valueA).localeCompare(String(valueB))
      : String(valueB).localeCompare(String(valueA));
  });

  // Pagination
  const totalPages = Math.ceil(sortedRows.length / rowsPerPage);
  const paginatedRows = sortedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <div className={`${theme.cardBg} rounded-lg shadow-md p-4 w-full max-w-full flex flex-col h-[calc(100vh-140px)]`}>
      {/* Top Controls */}
      <div className="flex justify-between items-center mb-4 relative z-20">
        <div className="flex gap-2 w-1/2">
          <input
            type="text"
            placeholder={`Search ${searchLabel}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border p-2 rounded w-full text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
          />
          <div className="relative">
            <button
              title="Select Search Column"
              className="bg-green-500 text-white px-3 py-2 rounded text-sm flex items-center gap-2 hover:bg-green-600 transition"
              onClick={() => setShowFilters(!showFilters)}
            >
              <FiFilter /> Filter: {searchLabel}
            </button>
            {/* Column Selector Dropdown */}
            {showFilters && (
              <div className="absolute top-full left-0 mt-2 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-2 flex flex-col gap-1 max-h-[300px] overflow-y-auto z-50">
                <button
                  onClick={() => handleColumnSelect(null)}
                  className={`text-left px-3 py-2 rounded text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${!searchColumn ? 'font-bold bg-green-50 text-green-700 dark:bg-gray-700 dark:text-green-400' : 'text-gray-700 dark:text-gray-300'}`}
                >
                  All Columns
                </button>
                <hr className="border-gray-200 dark:border-gray-600 my-1" />
                {columns.map((col) => (
                  <button
                    key={col.id}
                    onClick={() => handleColumnSelect(col.id)}
                    className={`text-left px-3 py-2 rounded text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${searchColumn === col.id ? 'font-bold bg-green-50 text-green-700 dark:bg-gray-700 dark:text-green-400' : 'text-gray-700 dark:text-gray-300'}`}
                  >
                    {col.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Restore Refresh/Add Buttons */}
        <div className="flex gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="bg-blue-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1 hover:bg-blue-600 transition"
              title="Refresh"
            >
              <FiRefreshCw /> Refresh
            </button>
          )}
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="bg-blue-600 text-white px-3 py-1 rounded text-sm flex items-center gap-1 hover:bg-blue-700 transition"
              title="Add"
            >
              <FiPlus /> Add
            </button>
          )}
        </div>
      </div>

      {/* Table - Optimized for scrolling */}
      <div className="flex-1 overflow-auto border rounded-md">
        <table className="min-w-full divide-y divide-gray-200 relative">
          <thead className={`${theme.navbarBg} ${theme.textLight} sticky top-0 z-10`}>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.id}
                  className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${col.align === 'right' ? 'text-right' : ''
                    }`}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.label}</span>
                    <div className="flex flex-col leading-none text-[10px] cursor-pointer">
                      <span onClick={() => handleSort(col.id, 'asc')} className="hover:text-yellow-300">
                        ▲
                      </span>
                      <span onClick={() => handleSort(col.id, 'desc')} className="hover:text-yellow-300 -mt-1">
                        ▼
                      </span>
                    </div>
                  </div>
                </th>
              ))}
              {(onEdit || onDelete) && <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Actions</th>}
            </tr>
          </thead>

          <tbody className="bg-white divide-y divide-gray-200 align-top">
            {loading && (
              <tr className="h-12">
                <td colSpan={columns.length + 1} className="text-center py-10 text-gray-500">
                  Loading...
                </td>
              </tr>
            )}

            {!loading && paginatedRows.length === 0 && (
              <tr className="h-12">
                <td colSpan={columns.length + 1} className="text-center py-10 text-gray-500">
                  The table is empty
                </td>
              </tr>
            )}

            {!loading &&
              paginatedRows.length > 0 &&
              paginatedRows.map((row) => (
                <tr key={row.id} className="h-12 hover:bg-gray-50">
                  {columns.map((col) => (
                    <td key={col.id} className={`px-6 h-12 whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''}`}>
                      {row[col.id]?.toString()}
                    </td>
                  ))}
                  {(onEdit || onDelete) && (
                    <td className="px-6 h-12 whitespace-nowrap flex gap-2">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(row)}
                          className="bg-blue-500 text-white px-2 py-1 rounded text-xs flex items-center gap-1"
                        >
                          <FiEdit /> Edit
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(row)}
                          className="bg-red-500 text-white px-2 py-1 rounded text-xs flex items-center gap-1"
                        >
                          <FiTrash2 /> Delete
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className={`${theme.textSecondary} px-4 py-3 flex items-center justify-between sm:px-6 mt-4`}>
        <p className="text-sm">
          Showing {paginatedRows.length > 0 ? page * rowsPerPage + 1 : 0}–{Math.min((page + 1) * rowsPerPage, sortedRows.length)} of{' '}
          {sortedRows.length}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 0))}
            disabled={page === 0}
            className="px-3 py-1 text-white border rounded flex items-center gap-1"
          >
            ← Previous
          </button>

          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`px-3 py-1 text-white border rounded ${i === page ? 'bg-gray-300' : ''}`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1 text-white border rounded flex items-center gap-1"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}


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
  const [filters, setFilters] = useState<Record<string, any>>(
    columns.reduce((acc, col) => {
      acc[col.id] = { value: '', min: '', max: '', from: '', to: '' };
      return acc;
    }, {} as Record<string, any>)
  );
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  // Sorting handler
  const handleSort = (columnId: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key: columnId, direction });
  };

  // Apply global search + column filters
  const filteredRows = Array.isArray(rows)
    ? rows.filter((row) => {
      if (search && !Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase())) return false;

      return columns.every((col) => {
        const filter = filters[col.id];
        const value = row[col.id];

        switch (col.type) {
          case 'number':
            if (filter.min && value < Number(filter.min)) return false;
            if (filter.max && value > Number(filter.max)) return false;
            return true;

          case 'date': {
            const rowDate = new Date(value);
            if (filter.from && rowDate < new Date(filter.from)) return false;
            if (filter.to && rowDate > new Date(filter.to)) return false;
            return true;
          }

          case 'boolean':
            if (filter.value === '') return true;
            return String(value) === filter.value;

          case 'enum':
            if (filter.value === '') return true;
            return value === filter.value;

          default:
            return String(value).toLowerCase().includes(filter.value.toLowerCase());
        }
      });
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
      <div className="flex justify-between items-center mb-4">
        <div className="flex gap-2 w-1/2">
          <input
            type="text"
            placeholder="Search all fields..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border p-2 rounded w-full text-sm"
          />
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="bg-green-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
            title="Column Filters"
          >
            <FiFilter />
            Filters
          </button>
        </div>

        <div className="flex gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="bg-green-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
              title="Refresh"
            >
              <FiRefreshCw /> Refresh
            </button>
          )}
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="bg-green-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
              title="Add"
            >
              <FiPlus /> Add
            </button>
          )}
        </div>
      </div>

      {/* Column Filters */}
      {showFilters && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-4">
          {columns.map((col) => (
            <div key={col.id} className="flex flex-col">
              <label className="text-sm font-medium mb-1">{col.label}</label>
              {col.type === 'string' && (
                <input
                  type="text"
                  placeholder="Search"
                  value={filters[col.id].value}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], value: e.target.value } }))
                  }
                  className="border rounded p-2 text-sm"
                />
              )}
              {col.type === 'number' && (
                <div className="flex gap-1">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters[col.id].min}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], min: e.target.value } }))
                    }
                    className="border rounded p-2 text-sm w-1/2"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters[col.id].max}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], max: e.target.value } }))
                    }
                    className="border rounded p-2 text-sm w-1/2"
                  />
                </div>
              )}
              {col.type === 'date' && (
                <div className="flex gap-1">
                  <input
                    type="date"
                    value={filters[col.id].from}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], from: e.target.value } }))
                    }
                    className="border rounded p-2 text-sm w-1/2"
                  />
                  <input
                    type="date"
                    value={filters[col.id].to}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], to: e.target.value } }))
                    }
                    className="border rounded p-2 text-sm w-1/2"
                  />
                </div>
              )}
              {col.type === 'boolean' && (
                <select
                  value={filters[col.id].value}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], value: e.target.value } }))
                  }
                  className="border rounded p-2 text-sm"
                >
                  <option value="">All</option>
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              )}
              {col.type === 'enum' && (
                <select
                  value={filters[col.id].value}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, [col.id]: { ...prev[col.id], value: e.target.value } }))
                  }
                  className="border rounded p-2 text-sm"
                >
                  <option value="">All</option>
                  {col.enumValues?.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>
      )}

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

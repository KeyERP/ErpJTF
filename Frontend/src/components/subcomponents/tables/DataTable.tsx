// src/components/subcomponents/tables/DataTable.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { FiFilter, FiRefreshCw, FiPlus, FiEdit, FiTrash2 } from 'react-icons/fi';
import DynamicForm from '../forms/DynamicForm'; // Adjust path
import './DataTable.css'; // Your CSS

// Types (your original)
interface Column {
  id: string;
  label: string;
  type?: 'string' | 'number' | 'date' | 'boolean' | 'enum';
  enumValues?: string[];
  align?: 'left' | 'right' | 'center';
}

interface Row {
  [key: string]: any;
  id?: string | number;
}

interface DataTableProps {
  columns: Column[];
  rows: Row[];
  loading?: boolean;
  onRefresh?: () => Promise<void> | void;
  onAdd?: () => void;
  onEdit?: (row: Row) => void;
  onDelete?: (row: Row) => void;
  rowsPerPageOptions?: number[];
  title?: string;
  formColumnsFilter?: (col: Column) => boolean;
}

// Simple Error Boundary for DynamicForm
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error in DynamicForm:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <div className="p-4 text-red-500 rounded">Error in form. Please refresh and try again.</div>;
    }
    return this.props.children;
  }
}

// Component
export default function DataTable({
  columns,
  rows = [],
  loading = false,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
  rowsPerPageOptions = [5, 10, 25],
  title = 'Data',
  formColumnsFilter = () => true,
}: DataTableProps) {
  const { theme } = useTheme();

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(rowsPerPageOptions[0]);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Record<string, any>>(() => // IIFE for initial value
    columns.reduce((acc, col) => {
      acc[col.id] = { value: '', min: '', max: '', from: '', to: '' };
      return acc;
    }, {} as Record<string, any>)
  );
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingRow, setEditingRow] = useState<Row | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Memoized handlers (stable)
  const handleSort = useCallback((columnId: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key: columnId, direction });
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    try {
      if (onRefresh) await onRefresh();
    } catch (error) {
      console.error('Refresh failed', error);
    } finally {
      setTimeout(() => setIsLoading(false), 1500);
    }
  }, [onRefresh]);

  const handleAdd = useCallback(() => {
    setEditingRow(null);
    setShowAddForm(true);
    if (onAdd) onAdd();
  }, [onAdd]);

  const handleEdit = useCallback((row: Row) => {
    setEditingRow(row);
    setShowAddForm(true);
    if (onEdit) onEdit(row);
  }, [onEdit]);

  const handleDelete = useCallback((row: Row) => {
    if (window.confirm(`Delete ${title} ${row.id}?`)) {
      if (onDelete) onDelete(row);
    }
  }, [onDelete, title]);

  const handleFormSubmit = useCallback(async (formData: Record<string, any>) => {
    setShowAddForm(false);
    setEditingRow(null);
  }, []); // Empty deps: no external state

  const handleFormClose = useCallback(() => {
    setShowAddForm(false);
    setEditingRow(null);
  }, []);

  // Memoized data (stable)
  const filteredRows = useMemo(() => {
    if (!Array.isArray(rows)) return [];
    return rows.filter((row) => {
      if (search && !Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase())) return false;
      return columns.every((col) => {
        const filter = filters[col.id];
        const value = row[col.id];
        switch (col.type) {
          case 'number':
            if (filter.min && value < Number(filter.min)) return false;
            if (filter.max && value > Number(filter.max)) return false;
            return true;
          // ... other cases
          default:
            return String(value).toLowerCase().includes(filter.value.toLowerCase());
        }
      });
    });
  }, [rows, search, filters, columns]);

  const sortedRows = useMemo(() => {
    if (!sortConfig) return filteredRows;
    const { key, direction } = sortConfig;
    return [...filteredRows].sort((a, b) => {
      const valueA = a[key];
      const valueB = b[key];
      if (typeof valueA === 'number' && typeof valueB === 'number') {
        return direction === 'asc' ? valueA - valueB : valueB - valueA;
      }
      return direction === 'asc'
        ? String(valueA).localeCompare(String(valueB))
        : String(valueB).localeCompare(String(valueA));
    });
  }, [filteredRows, sortConfig]);

  const totalPages = useMemo(() => Math.ceil(sortedRows.length / rowsPerPage), [sortedRows.length, rowsPerPage]);
  const paginatedRows = useMemo(() => sortedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage), [sortedRows, page, rowsPerPage]);

  // Memoized form props (stable for DynamicForm)
  const formColumns = useMemo(() => columns.filter(formColumnsFilter), [columns, formColumnsFilter]);
  const initialValues = useMemo(() => editingRow || {}, [editingRow]);
  const modalTitle = useMemo(() => editingRow ? `Edit ${title}` : `Add New ${title}`, [editingRow, title]); // Memoized title!

  return (
    <div className={`${theme.cardBg} rounded-lg shadow-md p-4`}>
      {/* Top Controls */}
      <div className={`top-controls ${theme.controlBg}`}>
        <div className="left-controls">
          <input
            type="text"
            placeholder={`Search ${title.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          <div className="filter-wrapper">
            <button onClick={() => setShowFilters(!showFilters)} className="filter-button">
              <FiFilter /> Filters
            </button>
            {showFilters && (
              <div className="filter-dropdown">
                {columns.map((col) => (
                  <input
                    key={col.id}
                    type="text"
                    placeholder={`Filter ${col.label}`}
                    value={filters[col.id].value}
                    onChange={(e) => setFilters(prev => ({ ...prev, [col.id]: { ...prev[col.id], value: e.target.value } }))}
                    className="filter-input"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="right-controls">
          <button onClick={handleRefresh} className="refresh-button" disabled={isLoading || loading}>
            <FiRefreshCw /> {isLoading ? 'Loading...' : 'Refresh'}
          </button>
          <button onClick={handleAdd} className={`add-new-button ${theme.buttonPrimary}`}>
            <FiPlus /> Add
          </button>
        </div>
      </div>

      {/* Table */}
      <div className={`table-wrapper ${theme.tableBg}`}>
        {loading || isLoading ? (
          <div className="loading-message">Loading...</div>
        ) : (
          <table className="customer-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.id}
                    className={sortConfig?.key === col.id ? `sortable sorted-${sortConfig.direction}` : 'sortable'}
                    onClick={() => handleSort(col.id, sortConfig?.direction === 'asc' ? 'desc' : 'asc')}
                  >
                    {col.label}
                    {sortConfig?.key === col.id && (
                      <span className="sort-indicator">
                        {sortConfig.direction === 'asc' ? ' ↑' : ' ↓'}
                      </span>
                    )}
                  </th>
                ))}
                {(onEdit || onDelete) && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {paginatedRows.length > 0 ? (
                paginatedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    {columns.map((col) => (
                      <td key={col.id} className={theme.tableBorder}>
                        {row[col.id]?.toString() || ''}
                      </td>
                    ))}
                    {(onEdit || onDelete) && (
                      <td className="px-4">
                        {onEdit && <button onClick={() => handleEdit(row)} className={`${theme.buttonPrimary} px-2 py-1 rounded text-xs mr-1`}><FiEdit /></button>}
                        {onDelete && <button onClick={() => handleDelete(row)} className={`${theme.buttonSecondary} px-2 py-1 rounded text-xs`}><FiTrash2 /></button>}
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length + (onEdit || onDelete ? 1 : 0)} className="no-data">
                    The table is empty
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Bottom Controls */}
      <div className={`bottom-controls ${theme.controlBg}`}>
        <div className="sorting-controls">
          <label className={theme.textSecondary}>Sort by: </label>
          <select value={sortConfig?.key || ''} onChange={(e) => handleSort(e.target.value, 'asc')} className={theme.cardBg}>
            <option value="">None</option>
            {columns.map((col) => <option key={col.id} value={col.id}>{col.label}</option>)}
          </select>
          <select value={sortConfig?.direction || 'asc'} onChange={(e) => setSortConfig(prev => ({ ...prev, direction: e.target.value as 'asc' | 'desc' }))} disabled={!sortConfig?.key} className={theme.cardBg}>
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
          <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }} className={theme.cardBg}>
            {rowsPerPageOptions.map((opt) => <option key={opt} value={opt}>{opt} per page</option>)}
          </select>
        </div>
        <div className="pagination-controls">
          <button onClick={() => setPage(p => Math.max(p - 1, 0))} disabled={page === 0} className={theme.buttonSecondary}>Previous</button>
          <span className={theme.textSecondary}>Page {page + 1} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(p + 1, totalPages - 1))} disabled={page >= totalPages - 1} className={theme.buttonSecondary}>Next</button>
          <span className={theme.textLight}>Showing {paginatedRows.length} of {sortedRows.length} {title.toLowerCase()}</span>
        </div>
      </div>

      {/* DynamicForm Modal - With key for remount + ErrorBoundary */}
      {(showAddForm || editingRow) && (
        <ErrorBoundary>
          <DynamicForm
            key={editingRow?.id || 'new-form'} // Key forces remount on add/edit switch
            columns={formColumns}
            initialValues={initialValues}
            onClose={handleFormClose}
            onSubmit={handleFormSubmit}
            title={modalTitle} // Memoized
          />
        </ErrorBoundary>
      )}
    </div>
  );
}
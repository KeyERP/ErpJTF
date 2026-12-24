import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { FiFilter, FiRefreshCw, FiPlus, FiEdit, FiTrash2, FiSearch, FiChevronLeft, FiChevronRight, FiPrinter, FiAlertTriangle } from 'react-icons/fi';
import SalesDynamicForm from './SalesDynamicForm';
import { motion, AnimatePresence } from 'framer-motion';
import PDFExportModal from '../tables/PDFExportModal';
import DocumentViewerModal from '@/components/DocumentViewerModal';

// Types
interface Column {
    id: string;
    label: string;
    type?: 'string' | 'number' | 'date' | 'boolean' | 'enum' | 'email' | 'document';
    enumValues?: string[];
    options?: { label: string; value: any }[];
    required?: boolean;
    align?: 'left' | 'right' | 'center';
    render?: (row: Row) => React.ReactNode;
}

interface Row {
    [key: string]: any;
    id?: string | number;
}

interface SalesDataTableProps {
    columns: Column[];
    rows: Row[];
    loading?: boolean;
    onRefresh?: () => Promise<void> | void;
    onAdd?: () => void;
    onEdit?: (row: Row) => void;
    onDelete?: (row: Row) => void;
    onSave?: (formData: any) => Promise<void> | void;
    rowsPerPageOptions?: number[];
    title?: string;
    formColumnsFilter?: (col: Column) => boolean;
    renderRowActions?: (row: Row) => React.ReactNode;
    defaultDocType?: 'Invoice' | 'Proforma Invoice' | 'Delivery Order' | 'Balance Order' | 'Material Return' | 'Credit Note' | 'Dispatch Note' | 'Sales Order' | 'Return Note';
}

// Simple Error Boundary for DynamicForm
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() { return { hasError: true }; }
    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) { console.error('Error in SalesDynamicForm:', error, errorInfo); }
    render() {
        if (this.state.hasError) return <div className="p-4 text-red-500 rounded text-sm italic">Error in form. Please refresh.</div>;
        return this.props.children;
    }
}

export default function SalesDataTable({
    columns,
    rows = [],
    loading = false,
    onRefresh,
    onAdd,
    onEdit,
    onDelete,
    onSave,
    rowsPerPageOptions = [5, 10, 25],
    formColumnsFilter = () => true,
    renderRowActions,
    defaultDocType,
    title,
}: SalesDataTableProps) {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(rowsPerPageOptions[0]);
    const [search, setSearch] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [searchColumn, setSearchColumn] = useState<string | null>(null);
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingRow, setEditingRow] = useState<Row | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const filterRef = useRef<HTMLDivElement>(null);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerDoc, setViewerDoc] = useState<{ type: any; id: any } | null>(null);
    const [deletingRow, setDeletingRow] = useState<Row | null>(null);
    const [isDeletingRow, setIsDeletingRow] = useState(false);

    // Auto-navigate and highlight newly added record state & refs
    const prevRowsRef = useRef<Row[]>(rows);
    const pendingAddRef = useRef<boolean>(false);
    const [highlightedRowId, setHighlightedRowId] = useState<string | number | null>(null);

    // Auto-navigate to page containing newly added or specified record
    useEffect(() => {
        if (!Array.isArray(rows) || rows.length === 0) return;

        const prevRows = prevRowsRef.current;
        const prevIds = new Set(prevRows.map(r => String(r.id ?? JSON.stringify(r))));
        const isInitial = prevRows.length === 0;

        // Check for explicit URL highlight target (e.g., after returning from creation page)
        const urlParams = new URLSearchParams(window.location.search);
        const urlHighlightId = urlParams.get('highlight') || urlParams.get('newId') || urlParams.get('createdId');

        // Detect newly added row or URL target
        let targetRow = null;
        if (urlHighlightId) {
            targetRow = rows.find(r => String(r.id) === String(urlHighlightId));
            const cleanUrl = window.location.pathname;
            window.history.replaceState({}, '', cleanUrl);
        } else if (!isInitial) {
            targetRow = rows.find(r => !prevIds.has(String(r.id ?? JSON.stringify(r))));
        }

        prevRowsRef.current = rows;

        if (targetRow && (urlHighlightId || pendingAddRef.current || rows.length > prevRows.length)) {
            pendingAddRef.current = false;

            if (search) {
                setSearch('');
                setSearchColumn(null);
            }

            const targetRowId = targetRow.id ?? JSON.stringify(targetRow);

            let list = rows;
            if (sortConfig) {
                const { key, direction } = sortConfig;
                list = [...rows].sort((a, b) => {
                    const valA = a[key];
                    const valB = b[key];
                    if (typeof valA === 'number' && typeof valB === 'number') {
                        return direction === 'asc' ? valA - valB : valB - valA;
                    }
                    return direction === 'asc'
                        ? String(valA).localeCompare(String(valB))
                        : String(valB).localeCompare(String(valA));
                });
            }

            const idx = list.findIndex(r => String(r.id ?? JSON.stringify(r)) === String(targetRowId));
            if (idx !== -1) {
                const targetPage = Math.floor(idx / rowsPerPage);
                setPage(targetPage);
                setHighlightedRowId(targetRowId);

                const timer = setTimeout(() => {
                    setHighlightedRowId(null);
                }, 3500);
                return () => clearTimeout(timer);
            }
        }
    }, [rows, rowsPerPage, sortConfig, search]);

    // Click outside listener
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
                setShowFilters(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Handlers
    const handleSort = (columnId: string) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig && sortConfig.key === columnId && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key: columnId, direction });
    };

    const handleRefresh = async () => {
        if (!onRefresh) return;
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleAddClick = () => {
        pendingAddRef.current = true;
        if (onAdd) {
            onAdd();
        }
        // Only show form if onSave is provided (meaning we handle creation inline)
        if (onSave) {
            setEditingRow(null);
            setShowAddForm(true);
        }
    };

    const handleEditClick = (row: Row) => {
        setEditingRow(row);
        setShowAddForm(true);
        if (onEdit) onEdit(row);
    };

    const handleFormClose = () => {
        setShowAddForm(false);
        setEditingRow(null);
    };

    const handleColumnSelect = (columnId: string | null) => {
        setSearchColumn(columnId);
        setShowFilters(false);
    };

    const handleDocClick = (id: any, label: string) => {
        let docType: any = defaultDocType || 'Invoice';
        // Refine based on label only if default is missing or generic
        if (!defaultDocType || defaultDocType === 'Invoice') {
            if (label.toLowerCase().includes('delivery')) docType = 'Delivery Order';
            else if (label.toLowerCase().includes('balance')) docType = 'Balance Order';
            else if (label.toLowerCase().includes('return')) docType = 'Material Return';
            else if (label.toLowerCase().includes('credit')) docType = 'Credit Note';
        }

        setViewerDoc({ type: docType, id });
        setViewerOpen(true);
    };

    // Search Logic
    const filteredRows = useMemo(() => {
        if (!Array.isArray(rows)) return [];
        if (!search) return rows;

        const lowerSearch = search.toLowerCase();
        return rows.filter((row) => {
            if (searchColumn) {
                return String(row[searchColumn] || '').toLowerCase().includes(lowerSearch);
            }
            return Object.values(row).some(val =>
                String(val || '').toLowerCase().includes(lowerSearch)
            );
        });
    }, [rows, search, searchColumn]);

    // Sort Logic
    const sortedRows = useMemo(() => {
        if (!sortConfig) return filteredRows;
        const { key, direction } = sortConfig;
        return [...filteredRows].sort((a, b) => {
            const valA = a[key];
            const valB = b[key];
            if (typeof valA === 'number' && typeof valB === 'number') {
                return direction === 'asc' ? valA - valB : valB - valA;
            }
            return direction === 'asc'
                ? String(valA).localeCompare(String(valB))
                : String(valB).localeCompare(String(valA));
        });
    }, [filteredRows, sortConfig]);

    const totalPages = Math.ceil(sortedRows.length / rowsPerPage);
    const paginatedRows = sortedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

    const searchLabel = searchColumn
        ? columns.find(c => c.id === searchColumn)?.label
        : 'all fields';

    return (
        <div className={`${isDark ? 'bg-gray-900' : 'bg-white'} rounded-2xl shadow-xl p-6 w-full flex flex-col border ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            {/* Header Controls */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 relative z-30">
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-white' : 'text-black'}`} />
                        <input
                            type="text"
                            placeholder={`Search ${searchLabel}...`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm transition-all outline-none
                ${isDark
                                    ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-400 focus:border-blue-500'
                                    : 'bg-gray-50 border-gray-200 text-black placeholder-gray-400 focus:border-blue-500 shadow-sm'
                                }`}
                        />
                    </div>

                    <div className="relative" ref={filterRef}>
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                ${isDark
                                    ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700'
                                    : 'bg-slate-600 border-transparent text-white hover:bg-slate-800 shadow-lg shadow-slate-200'
                                }`}
                        >
                            <FiFilter className={searchColumn ? 'text-blue-500 font-bold' : 'text-white'} />
                            <span className="hidden sm:inline">Filter</span>
                        </button>

                        <AnimatePresence>
                            {showFilters && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    className={`absolute top-full left-0 mt-2 w-56 rounded-2xl border shadow-2xl p-2 z-50
                    ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-100'}`}
                                >
                                    <button
                                        onClick={() => handleColumnSelect(null)}
                                        className={`w-full text-left px-4 py-2 rounded-xl text-sm transition-colors
                      ${!searchColumn
                                                ? 'bg-blue-500/10 text-blue-500 font-bold'
                                                : isDark ? 'text-white hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-100'}`}
                                    >
                                        All Columns
                                    </button>
                                    <div className={`my-1 border-t ${isDark ? 'border-gray-800' : 'border-gray-100'}`} />
                                    {columns.map(col => (
                                        <button
                                            key={col.id}
                                            onClick={() => handleColumnSelect(col.id)}
                                            className={`w-full text-left px-4 py-2 rounded-xl text-sm transition-colors
                        ${searchColumn === col.id
                                                    ? 'bg-blue-500/10 text-blue-500 font-bold'
                                                    : isDark ? 'text-white hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-50'}`}
                                        >
                                            {col.label}
                                        </button>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                    {onRefresh && (
                        <button
                            onClick={handleRefresh}
                            disabled={isRefreshing || loading}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                ${isDark
                                    ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700 disabled:opacity-50'
                                    : 'bg-blue-600 border-transparent text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 disabled:opacity-50'
                                }`}
                        >
                            <FiRefreshCw className={isRefreshing ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                        </button>
                    )}
                    {onAdd && (
                        <button
                            onClick={handleAddClick}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95"
                        >
                            <FiPlus />
                            <span>Add New</span>
                        </button>
                    )}

                    <button
                        onClick={() => setIsExportModalOpen(true)}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all
                  ${isDark
                                ? 'bg-green-600 border-green-700 text-white hover:bg-green-700 shadow-lg shadow-green-500/20'
                                : 'bg-green-600 border-transparent text-white hover:bg-green-700 shadow-lg shadow-green-500/20'
                            }`}
                    >
                        <FiPrinter />
                        <span className="hidden sm:inline">Print PDF</span>
                    </button>
                </div>
            </div>

            {/* Table Section */}
            <div className="overflow-x-auto rounded-xl border border-transparent custom-scrollbar">
                <style>{`
                  .custom-scrollbar::-webkit-scrollbar { width: 10px; height: 10px; }
                  .custom-scrollbar::-webkit-scrollbar-track { background: ${isDark ? '#1e293b' : '#f1f5f9'}; border-radius: 10px; }
                  .custom-scrollbar::-webkit-scrollbar-thumb { 
                    background: ${isDark ? '#475569' : '#94a3b8'}; 
                    border-radius: 10px;
                    border: 2px solid ${isDark ? '#1e293b' : '#f1f5f9'};
                  }
                  .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #6366f1; }
                `}</style>
                <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead className={`sticky top-0 z-10 ${isDark ? 'bg-gray-900 shadow-sm shadow-gray-800' : 'bg-gray-50 shadow-sm shadow-gray-100'}`}>
                        <tr>
                            {columns.map((col) => (
                                <th
                                    key={col.id}
                                    onClick={() => handleSort(col.id)}
                                    className={`px-6 py-4 text-[11px] font-bold uppercase tracking-wider cursor-pointer group
                    ${isDark ? 'text-white' : 'text-black'}
                    ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'}`}
                                >
                                    <div className={`flex items-center gap-2 ${col.align === 'right' ? 'justify-end' : col.align === 'center' ? 'justify-center' : ''}`}>
                                        {col.label}
                                        <span className={`transition-opacity ${sortConfig?.key === col.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-40'}`}>
                                            {sortConfig?.direction === 'desc' ? '▼' : '▲'}
                                        </span>
                                    </div>
                                </th>
                            ))}
                            {(onEdit || onDelete || renderRowActions) && (
                                <th className={`px-6 py-4 text-[11px] font-bold uppercase tracking-wider text-center ${isDark ? 'text-white' : 'text-black'}`}>
                                    Actions
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-gray-100'}`}>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i} className="animate-pulse">
                                    {columns.map((_, j) => (
                                        <td key={j} className="px-6 py-4"><div className={`h-4 rounded ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`} /></td>
                                    ))}
                                    <td className="px-6 py-4"><div className={`h-8 w-20 mx-auto rounded-lg ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`} /></td>
                                </tr>
                            ))
                        ) : paginatedRows.length > 0 ? (
                            paginatedRows.map((row, i) => {
                                const rowKey = row.id ?? JSON.stringify(row);
                                const isHighlighted = highlightedRowId !== null && String(highlightedRowId) === String(rowKey);
                                return (
                                    <tr
                                        key={row.id || i}
                                        className={`group transition-all duration-500 ${
                                            isHighlighted
                                                ? (isDark
                                                    ? 'bg-blue-900/60 border-l-4 border-blue-400 ring-2 ring-blue-500/50 animate-pulse'
                                                    : 'bg-blue-100/90 border-l-4 border-blue-600 ring-2 ring-blue-400/50 animate-pulse')
                                                : (isDark ? 'hover:bg-gray-800/30' : 'hover:bg-blue-50/30')
                                        }`}
                                    >
                                        {columns.map((col) => (
                                            <td
                                                key={col.id}
                                                className={`px-6 py-4 text-sm font-medium ${isDark ? 'text-white' : 'text-black'} 
                                                ${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''}`}
                                            >
                                                {col.render ? (
                                                    col.render(row)
                                                ) : col.type === 'document' ? (
                                                    <button
                                                        onClick={() => handleDocClick(row.id, col.label)}
                                                        className="text-blue-500 hover:text-blue-700 hover:underline cursor-pointer"
                                                    >
                                                        {String(row[col.id] ?? '')}
                                                    </button>
                                                ) : (() => {
                                                    const colId = col.id.toLowerCase();
                                                    const isInspection = colId.includes('inspection_required') || colId.includes('inspection');
                                                    const isStatus = (colId.endsWith('status') || colId === 'status' || colId === 'is_active' || colId === 'active' || colId.endsWith('_active')) && !isInspection && col.type !== 'boolean';
                                                    const isBoolean = col.type === 'boolean' || isInspection;

                                                    if (isBoolean) {
                                                        const val = row[col.id];
                                                        const isTrue = val === 1 || val === '1' || val === true || String(val).toLowerCase() === 'true';
                                                        return (
                                                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
                                                                isTrue
                                                                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                                                    : 'bg-red-500/10 text-red-500 border border-red-500/20'
                                                            }`}>
                                                                {isTrue ? 'True' : 'False'}
                                                            </span>
                                                        );
                                                    }

                                                    if (isStatus && col.type !== 'enum') {
                                                        const val = row[col.id] !== undefined ? row[col.id] : (col.id === 'stock_item_status' ? row['stock_items_status'] : (col.id === 'stock_items_status' ? row['stock_item_status'] : undefined));
                                                        const isInactive = val === 0 || val === '0' || val === false || String(val).toLowerCase() === 'inactive' || String(val).toLowerCase() === 'cancelled' || String(val).toLowerCase() === 'no active';
                                                        return (
                                                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
                                                                !isInactive
                                                                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                                                    : 'bg-red-500/10 text-red-500 border border-red-500/20'
                                                            }`}>
                                                                {!isInactive ? 'Active' : 'No Active'}
                                                            </span>
                                                        );
                                                    }

                                                    if (col.type === 'date' || (typeof row[col.id] === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(row[col.id]))) {
                                                        const val = row[col.id];
                                                        if (!val) return '—';
                                                        const str = String(val).trim();
                                                        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
                                                        const d = new Date(str);
                                                        if (!isNaN(d.getTime())) {
                                                            const y = d.getFullYear();
                                                            const m = String(d.getMonth() + 1).padStart(2, '0');
                                                            const day = String(d.getDate()).padStart(2, '0');
                                                            return `${y}-${m}-${day}`;
                                                        }
                                                        return str.split('T')[0] || String(val);
                                                    }

                                                    if (col.options && row[col.id] !== undefined && row[col.id] !== null) {
                                                        const opt = col.options.find((o: any) => String(o.value) === String(row[col.id]));
                                                        if (opt) return opt.label;
                                                    }

                                                    if (col.id === 'created_by') {
                                                        return String(row.created_by_name || row.creator_name || row.created_by_username || (row.created_by && row.created_by !== 0 ? `User #${row.created_by}` : 'System'));
                                                    }

                                                    return String(row[col.id] ?? '');
                                                })()}
                                            </td>
                                        ))}
                                        {(onEdit || onDelete || renderRowActions) && (
                                            <td className="px-6 py-4">
                                                <div className="flex justify-center items-center gap-2">
                                                    {renderRowActions && renderRowActions(row)}
                                                    {onEdit && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleEditClick(row); }}
                                                            className={`p-2 rounded-lg transition-all ${isDark ? 'text-white hover:text-blue-400 hover:bg-blue-400/10' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'}`}
                                                            title="Edit"
                                                        >
                                                            <FiEdit className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    {onDelete && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setDeletingRow(row); }}
                                                            className={`p-2 rounded-lg transition-all ${isDark ? 'text-white hover:text-red-400 hover:bg-red-400/10' : 'text-red-600 bg-red-50 hover:bg-red-100'}`}
                                                            title="Delete"
                                                        >
                                                            <FiTrash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={columns.length + (onEdit || onDelete ? 1 : 0)} className="px-6 py-12 text-center text-gray-500 text-sm italic font-medium uppercase tracking-widest opacity-30">
                                    No data found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Footer / Pagination */}
            <div className={`mt-6 pt-6 border-t flex flex-col sm:flex-row justify-between items-center gap-4 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                <div className="flex items-center gap-3">
                    <span className={`text-xs font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Rows per page:</span>
                    <select
                        value={rowsPerPage}
                        onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }}
                        className={`text-xs font-bold px-3 py-2 rounded-lg border outline-none transition-all shadow-sm
              ${isDark ? 'bg-gray-800 border-gray-700 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20' : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'}`}
                    >
                        {rowsPerPageOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                    <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                        Showing {sortedRows.length > 0 ? page * rowsPerPage + 1 : 0} - {Math.min((page + 1) * rowsPerPage, sortedRows.length)} of {sortedRows.length}
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setPage(p => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className={`px-3 py-2 rounded-lg font-medium text-sm transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center
              ${isDark
                                ? 'bg-gray-700 text-white hover:bg-blue-600 border border-gray-600 hover:border-blue-600'
                                : 'bg-white text-gray-700 hover:bg-blue-600 hover:text-white border border-gray-300 hover:border-blue-600 shadow-sm'}`}
                    >
                        <FiChevronLeft className="w-5 h-5" />
                    </motion.button>

                    <span className={`px-4 py-2 text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Page {page + 1} of {totalPages || 1}
                    </span>

                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                        disabled={page >= totalPages - 1}
                        className={`px-3 py-2 rounded-lg font-medium text-sm transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center
              ${isDark
                                ? 'bg-gray-700 text-white hover:bg-blue-600 border border-gray-600 hover:border-blue-600'
                                : 'bg-white text-gray-700 hover:bg-blue-600 hover:text-white border border-gray-300 hover:border-blue-600 shadow-sm'}`}
                    >
                        <FiChevronRight className="w-5 h-5" />
                    </motion.button>
                </div>
            </div>

            {/* DynamicForm Modal */}
            {(showAddForm || editingRow) && (
                <ErrorBoundary>
                    <SalesDynamicForm
                        key={editingRow?.id || 'new-form'}
                        columns={columns.filter(formColumnsFilter)}
                        initialData={editingRow || null}
                        onClose={handleFormClose}
                        onSubmit={async (data) => {
                            if (onSave) {
                                await onSave(data);
                            }
                            handleFormClose();
                        }}
                    />
                </ErrorBoundary>
            )}

            <PDFExportModal
                isOpen={isExportModalOpen}
                onClose={() => setIsExportModalOpen(false)}
                columns={columns.map(c => ({ field: c.id, headerName: c.label, type: c.type, options: c.options }))}
                data={filteredRows}
                title={title || (defaultDocType ? `${defaultDocType} List` : 'Sales Data')}
            />

            {viewerOpen && viewerDoc && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => setViewerOpen(false)}
                    docType={viewerDoc.type}
                    docId={viewerDoc.id}
                />
            )}

            {/* Custom Delete Confirmation Modal */}
            <AnimatePresence>
                {deletingRow && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
                        onClick={() => !isDeletingRow && setDeletingRow(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            className={`w-full max-w-md rounded-2xl p-6 shadow-2xl border ${
                                isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100 text-gray-900'
                            }`}
                        >
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 mb-4">
                                <FiAlertTriangle className="h-7 w-7" />
                            </div>

                            <div className="text-center mb-6">
                                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    Delete {defaultDocType || 'Item'}
                                </h3>
                                <p className={`text-sm mt-1.5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Are you sure you want to delete this {(defaultDocType || 'record').toLowerCase()}? This action cannot be undone.
                                </p>
                            </div>

                            <div className={`p-4 rounded-xl border mb-6 text-sm ${
                                isDark ? 'bg-gray-800/60 border-gray-700/80' : 'bg-gray-50 border-gray-200'
                            }`}>
                                <div className="flex justify-between py-1.5 border-b border-dashed border-gray-300 dark:border-gray-700">
                                    <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                                        {defaultDocType ? `${defaultDocType} No` : 'Document ID'}:
                                    </span>
                                    <span className="font-bold text-blue-500">
                                        {deletingRow.invoice_number || deletingRow.sales_order_number || deletingRow.do_number || deletingRow.credit_note_number || deletingRow.ref_number || `#${deletingRow.id}`}
                                    </span>
                                </div>
                                {(deletingRow.customer_name || deletingRow.customer_id) && (
                                    <div className="flex justify-between py-1.5 border-b border-dashed border-gray-300 dark:border-gray-700">
                                        <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Customer:</span>
                                        <span className="font-semibold">{deletingRow.customer_name || `Customer #${deletingRow.customer_id}`}</span>
                                    </div>
                                )}
                                {deletingRow.grand_total !== undefined && deletingRow.grand_total !== null && (
                                    <div className="flex justify-between py-1.5">
                                        <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>Total Amount:</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                            Rs. {Number(deletingRow.grand_total).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    disabled={isDeletingRow}
                                    onClick={() => setDeletingRow(null)}
                                    className={`flex-1 py-2.5 px-4 rounded-xl font-semibold text-sm border transition-all ${
                                        isDark
                                            ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                                            : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200'
                                    }`}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={isDeletingRow}
                                    onClick={async () => {
                                        if (!onDelete) return;
                                        setIsDeletingRow(true);
                                        try {
                                            await onDelete(deletingRow);
                                        } finally {
                                            setIsDeletingRow(false);
                                            setDeletingRow(null);
                                        }
                                    }}
                                    className="flex-1 py-2.5 px-4 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isDeletingRow ? (
                                        <>
                                            <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                                            Deleting...
                                        </>
                                    ) : (
                                        <>
                                            <FiTrash2 className="w-4 h-4" />
                                            Delete
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>



        </div>
    );
}

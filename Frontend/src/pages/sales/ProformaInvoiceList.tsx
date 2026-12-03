import React, { useEffect, useState, useMemo } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiFilter, FiArrowRightCircle, FiExternalLink } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const getStatusBadge = (status?: string) => {
    const norm = String(status || 'Draft').toLowerCase();
    if (norm === 'converted') {
        return { label: 'Converted', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' };
    }
    if (norm === 'sent') {
        return { label: 'Sent', cls: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30' };
    }
    if (norm === 'cancelled') {
        return { label: 'Cancelled', cls: 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30' };
    }
    return { label: 'Draft', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30' };
};

const ProformaInvoiceList: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeFilter, setActiveFilter] = useState<string>('ALL');

    const columns = [
        { id: 'id', label: 'ID', type: 'number' as const },
        { id: 'proforma_number', label: 'Proforma No', type: 'document' as const },
        {
            id: 'customer_name',
            label: 'Customer',
            type: 'string' as const,
            render: (row: any) => row.customer_name || `Customer #${row.customer_id || '—'}`,
        },
        { id: 'proforma_date', label: 'Date', type: 'date' as const },
        { id: 'valid_until', label: 'Valid Until', type: 'date' as const },
        {
            id: 'invoice_type',
            label: 'VAT Mode',
            type: 'string' as const,
            render: (row: any) => {
                if (row.invoice_type === 'Non-Tax Invoice') {
                    return <span className="text-xs font-semibold text-gray-500">Non-Tax (No VAT)</span>;
                }
                const inc = row.include_vat !== 0 && row.include_vat !== false;
                return (
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        Tax (VAT {inc ? 'Inc.' : 'Exc.'})
                    </span>
                );
            },
        },
        {
            id: 'grand_total',
            label: 'Total',
            type: 'number' as const,
            align: 'right' as const,
            render: (row: any) => Number(row.grand_total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        },
        {
            id: 'status',
            label: 'Status',
            type: 'enum' as const,
            render: (row: any) => {
                const badge = getStatusBadge(row.status);
                return (
                    <div className="flex flex-col gap-1 items-start">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${badge.cls}`}>
                            {badge.label}
                        </span>
                        {row.converted_invoice_number && (
                            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                                → {row.converted_invoice_number}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'created_by',
            label: 'Created By',
            type: 'string' as const,
            render: (row: any) =>
                row.created_by_name ||
                row.creator_name ||
                (row.created_by && row.created_by !== 0 ? `User #${row.created_by}` : 'System'),
        },
        { id: 'created_at', label: 'Created At', type: 'date' as const },
    ];

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent
                ? `/api/sales/proforma-invoices?agent_id=${user?.agent_id || user?.id}`
                : '/api/sales/proforma-invoices';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch proforma invoices:', err);
            toast.error(err.message || 'Failed to load proforma invoices');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleCreate = () => {
        navigate('/sales/proforma-invoices/create');
    };

    const handleEdit = (row: any) => {
        navigate(`/sales/proforma-invoices/create?id=${row.id}`);
    };

    const handleDelete = async (row: any) => {
        try {
            const res = await authenticatedFetch(`/api/sales/proforma-invoices/${row.id}`, { method: 'DELETE' });
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(payload.message || 'Failed to delete proforma invoice');
            setRows((prev) => prev.filter((r) => r.id !== row.id));
            toast.success('Proforma Invoice deleted successfully');
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const filterCounts = useMemo(() => {
        const counts: Record<string, number> = {
            ALL: rows.length,
            DRAFT: 0,
            SENT: 0,
            CONVERTED: 0,
            CANCELLED: 0,
        };
        rows.forEach((row) => {
            const norm = String(row.status || 'Draft').toUpperCase();
            if (counts[norm] !== undefined) counts[norm]++;
        });
        return counts;
    }, [rows]);

    const filteredRows = useMemo(() => {
        if (activeFilter === 'ALL') return rows;
        return rows.filter((row) => String(row.status || 'Draft').toUpperCase() === activeFilter);
    }, [rows, activeFilter]);

    const filterOptions = [
        { key: 'ALL', label: 'All Proforma' },
        { key: 'DRAFT', label: 'Draft' },
        { key: 'SENT', label: 'Sent' },
        { key: 'CONVERTED', label: 'Converted' },
        { key: 'CANCELLED', label: 'Cancelled' },
    ];

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className={`text-2xl font-bold ${theme.headingText}`}>Proforma Invoices</h2>
                    <p className={`text-sm ${theme.textSecondary}`}>
                        Create quotations / proforma invoices without locking stock or credit limits, and convert them to final invoices
                    </p>
                </div>
                <div className="flex gap-2">
                    <Link
                        to="/dashboard"
                        className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        title="Back to Dashboard"
                    >
                        <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                    </Link>
                </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-4 scrollbar-none">
                <div className="flex items-center text-xs font-bold text-gray-400 mr-1 shrink-0">
                    <FiFilter className="mr-1" /> Filters:
                </div>
                {filterOptions.map((opt) => {
                    const count = filterCounts[opt.key] || 0;
                    const isActive = activeFilter === opt.key;
                    return (
                        <button
                            key={opt.key}
                            onClick={() => setActiveFilter(opt.key)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                                isActive
                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                                    : 'bg-white dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/80 border border-gray-200 dark:border-gray-700'
                            }`}
                        >
                            <span>{opt.label}</span>
                            <span
                                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                    isActive
                                        ? 'bg-white/20 text-white'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                                }`}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            <SalesDataTable
                title="Proforma Invoices"
                columns={columns}
                rows={filteredRows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={handleCreate}
                onEdit={handleEdit}
                onDelete={handleDelete}
                defaultDocType="Proforma Invoice"
                renderRowActions={(row) => {
                    const status = String(row.status || 'Draft').toLowerCase();
                    if (status === 'converted' && row.converted_invoice_id) {
                        return (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/sales/invoices?highlight=${row.converted_invoice_id}`);
                                }}
                                className="p-2 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all"
                                title={`View Converted Invoice (${row.converted_invoice_number || ''})`}
                            >
                                <FiExternalLink className="w-4 h-4" />
                            </button>
                        );
                    }
                    if (status === 'cancelled' || status === 'converted') return null;
                    return (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/sales/invoices/create?proforma_id=${row.id}`);
                            }}
                            className="p-2 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-all"
                            title="Convert to Invoice"
                        >
                            <FiArrowRightCircle className="w-4 h-4" />
                        </button>
                    );
                }}
            />
        </div>
    );
};

export default ProformaInvoiceList;

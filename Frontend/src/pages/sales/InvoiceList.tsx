import React, { useEffect, useState, useMemo } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiTruck, FiRefreshCcw, FiFileText, FiFilter } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';
import { calculateInvoiceStatus } from '../../utils/invoiceStatus';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'invoice_number', label: 'Invoice No', type: 'document' as const },
    { id: 'customer_name', label: 'Customer', type: 'string' as const, render: (row: any) => row.customer_name || `Customer #${row.customer_id || '—'}` },
    { id: 'invoice_date', label: 'Date', type: 'date' as const },
    { id: 'invoice_type', label: 'Type', type: 'string' as const },
    { id: 'grand_total', label: 'Total', type: 'number' as const },
    { 
        id: 'status', 
        label: 'Status', 
        type: 'string' as const,
        render: (row: any) => {
            const statusCalc = calculateInvoiceStatus(row);
            return (
                <div className="flex flex-col gap-1 items-start py-0.5 min-w-[140px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {statusCalc.isCancelled ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                                Cancelled
                            </span>
                        ) : (
                            <>
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap ${statusCalc.fulfillment.colorClass}`}>
                                    {statusCalc.fulfillment.label}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide whitespace-nowrap ${statusCalc.payment.colorClass}`}>
                                    {statusCalc.payment.status === 'Outstanding'
                                        ? `Outstanding`
                                        : statusCalc.payment.label}
                                </span>
                            </>
                        )}
                    </div>
                    {statusCalc.tags.filter(t => t.key !== 'CANCELLED').length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap">
                            {statusCalc.tags.filter(t => t.key !== 'CANCELLED').map(tag => (
                                <span key={tag.key} className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${tag.colorClass}`} title={tag.subtext || tag.label}>
                                    {tag.label}{tag.subtext ? ` (${tag.subtext})` : ''}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            );
        }
    },
    { 
        id: 'created_by', 
        label: 'Created By', 
        type: 'string' as const,
        render: (row: any) => row.created_by_name || row.creator_name || row.created_by_username || (row.created_by && row.created_by !== 0 ? `User #${row.created_by}` : 'System')
    },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
];

const InvoiceList: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeFilter, setActiveFilter] = useState<string>('ALL');

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/sales/invoices?agent_id=${user?.agent_id || user?.id}` : '/api/sales/invoices';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch invoices:', err);
            toast.error(err.message || 'Failed to load invoices');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleCreate = () => {
        navigate('/sales/invoices/create');
    };

    const handleEdit = (row: any) => {
        navigate(`/sales/invoices/create?id=${row.id}`);
    };

    const handleDelete = async (row: any) => {
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Failed to delete invoice");
            setRows(prev => prev.filter(r => r.id !== row.id));
            toast.success("Invoice deleted successfully");
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    // Filter computation
    const filterCounts = useMemo(() => {
        const counts: Record<string, number> = {
            ALL: rows.length,
            OUTSTANDING: 0,
            PARTIAL_ISSUED: 0,
            ISSUED_FULLY: 0,
            BO: 0,
            CREDIT_NOTE: 0,
            SPECIAL_DISCOUNT: 0,
            MRS: 0,
            CANCELLED: 0
        };

        rows.forEach((row: any) => {
            const status = calculateInvoiceStatus(row);
            if (status.isCancelled) {
                counts.CANCELLED++;
            } else {
                if (status.payment.status === 'Outstanding') counts.OUTSTANDING++;
                if (status.fulfillment.status === 'Partially issued') counts.PARTIAL_ISSUED++;
                if (status.fulfillment.status === 'Issued fully') counts.ISSUED_FULLY++;
            }
            if (status.tags.some(t => t.key === 'BO')) counts.BO++;
            if (status.tags.some(t => t.key === 'CREDIT_NOTE')) counts.CREDIT_NOTE++;
            if (status.tags.some(t => t.key === 'SPECIAL_DISCOUNT')) counts.SPECIAL_DISCOUNT++;
            if (status.tags.some(t => t.key === 'MRS')) counts.MRS++;
        });

        return counts;
    }, [rows]);

    const filteredRows = useMemo(() => {
        if (activeFilter === 'ALL') return rows;
        return rows.filter((row: any) => {
            const status = calculateInvoiceStatus(row);
            switch (activeFilter) {
                case 'OUTSTANDING':
                    return !status.isCancelled && status.payment.status === 'Outstanding';
                case 'PARTIAL_ISSUED':
                    return !status.isCancelled && status.fulfillment.status === 'Partially issued';
                case 'ISSUED_FULLY':
                    return !status.isCancelled && status.fulfillment.status === 'Issued fully';
                case 'BO':
                    return status.tags.some(t => t.key === 'BO');
                case 'CREDIT_NOTE':
                    return status.tags.some(t => t.key === 'CREDIT_NOTE');
                case 'SPECIAL_DISCOUNT':
                    return status.tags.some(t => t.key === 'SPECIAL_DISCOUNT');
                case 'MRS':
                    return status.tags.some(t => t.key === 'MRS');
                case 'CANCELLED':
                    return status.isCancelled;
                default:
                    return true;
            }
        });
    }, [rows, activeFilter]);

    const filterOptions = [
        { key: 'ALL', label: 'All Invoices' },
        { key: 'OUTSTANDING', label: 'Outstanding' },
        { key: 'PARTIAL_ISSUED', label: 'Partially Issued' },
        { key: 'ISSUED_FULLY', label: 'Issued Fully' },
        { key: 'BO', label: 'B/O' },
        { key: 'CREDIT_NOTE', label: 'Credit Note' },
        { key: 'SPECIAL_DISCOUNT', label: 'Special Discount' },
        { key: 'MRS', label: 'MRS' },
        { key: 'CANCELLED', label: 'Cancelled' },
    ];

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className={`text-2xl font-bold ${theme.headingText}`}>
                            {isAgent ? `My Invoices - ${user?.name || 'Agent Victor'}` : 'Invoices'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    <p className={`text-sm ${theme.textSecondary}`}>
                        {isAgent 
                            ? `Showing invoices created by or directly assigned to ${user?.name || 'Agent Victor'}.` 
                            : 'Manage and track invoice statuses, fulfillments, and payments'}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                        <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                    </Link>
                </div>
            </div>

            {/* Quick Status Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-4 scrollbar-none">
                <div className="flex items-center text-xs font-bold text-gray-400 mr-1 shrink-0">
                    <FiFilter className="mr-1" /> Filters:
                </div>
                {filterOptions.map(opt => {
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
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                                isActive ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                            }`}>
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            <SalesDataTable
                title="Invoices"
                columns={columns}
                rows={filteredRows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={handleCreate}
                onEdit={handleEdit}
                onDelete={handleDelete}
                defaultDocType="Invoice"
                renderRowActions={(row) => (
                    <div className="flex gap-2">
                        <button
                            onClick={(e) => { e.stopPropagation(); navigate(`/sales/sales-orders/create?invoice_id=${row.id}`); }}
                            className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-all"
                            title="Create Sales Order"
                        >
                            <FiFileText className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); navigate(`/sales/delivery-orders/create?invoice_id=${row.id}`); }}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all"
                            title="Create Delivery Order"
                        >
                            <FiTruck className="w-4 h-4" />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); navigate(`/sales/material-returns/create?invoice_id=${row.id}`); }}
                            className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-all"
                            title="Create Material Return"
                        >
                            <FiRefreshCcw className="w-4 h-4" />
                        </button>
                    </div>
                )}
            />
        </div>
    );
};

export default InvoiceList;


import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiTruck, FiRefreshCcw, FiFileText } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'invoice_number', label: 'Invoice No', type: 'document' as const },
    { id: 'customer_id', label: 'Customer ID', type: 'string' as const },
    { id: 'invoice_date', label: 'Date', type: 'date' as const },
    { id: 'invoice_type', label: 'Type', type: 'string' as const },
    { id: 'grand_total', label: 'Total', type: 'number' as const },
    { 
        id: 'status', 
        label: 'Status', 
        type: 'string' as const,
        render: (row: any) => {
            const isInactive = row.status === 0 || row.status === '0' || String(row.status).toLowerCase() === 'inactive' || String(row.status).toLowerCase() === 'cancelled';
            const labelText = isInactive ? 'Inactive' : 'Active';
            return (
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
                    !isInactive
                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                        : 'bg-red-500/10 text-red-500 border border-red-500/20'
                }`}>
                    {labelText}
                </span>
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
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/invoices');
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
    }, []);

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

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Invoices</h2>
                <div className="flex gap-2">
                    <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                        <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                    </Link>
                </div>
            </div>

            <SalesDataTable
                title="Invoices"
                columns={columns}
                rows={rows}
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


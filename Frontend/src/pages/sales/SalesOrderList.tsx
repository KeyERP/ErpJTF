import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiPrinter } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'sales_order_number', label: 'Sales Order No', type: 'document' as const },
    { id: 'invoice_number', label: 'Reference Invoice', type: 'string' as const },
    { id: 'customer_name', label: 'Customer Name', type: 'string' as const },
    { id: 'delivery_date', label: 'Delivery Date', type: 'date' as const },
    { id: 'status', label: 'Status', type: 'number' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
];

const SalesOrderList: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [selectedSoId, setSelectedSoId] = useState<string | number | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/sales-orders');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch sales orders:', err);
            toast.error(err.message || 'Failed to load sales orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleCreate = () => {
        navigate('/sales/sales-orders/create');
    };

    const handleDelete = async (row: any) => {
        if (!window.confirm("Are you sure you want to delete this sales order?")) return;
        try {
            const res = await authenticatedFetch(`/api/sales/sales-orders/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Failed to delete");
            setRows(prev => prev.filter(r => r.id !== row.id));
            toast.success("Deleted successfully");
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Sales Orders</h2>
                <div className="flex gap-2">
                    <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                        <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                    </Link>
                </div>
            </div>

            <SalesDataTable
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={handleCreate}
                onDelete={handleDelete}
                defaultDocType="Sales Order"
                renderRowActions={(row) => (
                    <div className="flex gap-2">
                        <button
                            onClick={(e) => { 
                                e.stopPropagation(); 
                                setSelectedSoId(row.id);
                                setViewerOpen(true);
                            }}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all"
                            title="Print / View Dot Matrix Format"
                        >
                            <FiPrinter className="w-4 h-4" />
                        </button>
                    </div>
                )}
            />

            {viewerOpen && selectedSoId && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => { setViewerOpen(false); setSelectedSoId(null); }}
                    docType="Sales Order"
                    docId={selectedSoId}
                />
            )}
        </div>
    );
};

export default SalesOrderList;

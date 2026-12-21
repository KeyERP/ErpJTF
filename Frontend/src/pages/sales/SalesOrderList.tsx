import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiPrinter } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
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
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [selectedSoId, setSelectedSoId] = useState<string | number | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/sales/sales-orders?agent_id=${user?.agent_id || user?.id}` : '/api/sales/sales-orders';
            const res = await authenticatedFetch(url);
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
    }, [user]);

    const handleCreate = () => {
        navigate('/sales/sales-orders/create');
    };

    const handleDelete = async (row: any) => {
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
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className={`text-2xl font-bold ${theme.headingText}`}>
                            {isAgent ? `Sales Orders - ${user?.name || 'Agent Victor'}` : 'Sales Orders'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    {isAgent && (
                        <p className={`text-xs ${theme.textSecondary} mt-1`}>
                            Showing sales orders directly created by or assigned to {user?.name || 'Agent Victor'}.
                        </p>
                    )}
                </div>
                <div className="flex gap-2">
                    <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                        <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                    </Link>
                </div>
            </div>

            <SalesDataTable
                title="Sales Orders"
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
                                setSelectedSoId(row.id ?? null);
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

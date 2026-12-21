import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'do_number', label: 'DO Number', type: 'document' as const },
    { id: 'do_date', label: 'Date', type: 'date' as const },
    { id: 'customer_name', label: 'Customer Name', type: 'string' as const, render: (row: any) => row.customer_name || (row.customer_id ? `Customer #${row.customer_id}` : 'N/A') },
    { id: 'invoice_id', label: 'Invoice ID', type: 'string' as const },
    { id: 'ref_number', label: 'Reference', type: 'string' as const },
    { id: 'status', label: 'Status', type: 'number' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
];

const DeliveryOrderList: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/sales/delivery-orders?agent_id=${user?.agent_id || user?.id}` : '/api/sales/delivery-orders';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch delivery orders:', err);
            toast.error(err.message || 'Failed to load delivery orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleCreate = () => {
        navigate('/sales/delivery-orders/create');
    };

    const handleDelete = async (row: any) => {
        try {
            const res = await authenticatedFetch(`/api/sales/delivery-orders/${row.id}`, { method: 'DELETE' });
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
                            {isAgent ? `Delivery Orders - ${user?.name || 'Agent Victor'}` : 'Delivery Orders'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    {isAgent && (
                        <p className={`text-xs ${theme.textSecondary} mt-1`}>
                            Showing delivery orders directly assigned to or created for {user?.name || 'Agent Victor'}.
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
                title="Delivery Orders"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={handleCreate}
                onDelete={handleDelete}
                defaultDocType="Delivery Order"
            />
        </div>
    );
};

export default DeliveryOrderList;


import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'bo_number', label: 'BO Number', type: 'document' as const },
    { id: 'bo_date', label: 'Date', type: 'date' as const },
    { id: 'invoice_id', label: 'Invoice ID', type: 'string' as const },
    { id: 'status', label: 'Status', type: 'string' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
];

const BalanceOrderList: React.FC = () => {
    const { theme } = useTheme();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/balance-orders');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch balance orders:', err);
            toast.error(err.message || 'Failed to load balance orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Balance Orders (Backorders)</h2>
                <div className="flex gap-2">
                    <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                        <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                    </Link>
                </div>
            </div>

            <SalesDataTable
                title="Balance Orders"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                defaultDocType="Balance Order"
            />
        </div>
    );
};

export default BalanceOrderList;


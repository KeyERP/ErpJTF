import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'item_name', label: 'Item Name', type: 'string' as const },
    { id: 'warehouse_name', label: 'Warehouse', type: 'string' as const },
    { id: 'qty_on_hand', label: 'Qty On Hand', type: 'number' as const },
    { id: 'qty_reserved', label: 'Reserved', type: 'number' as const },
    { id: 'qty_available', label: 'Available', type: 'number' as const },
    { id: 'updated_at', label: 'Last Updated', type: 'date' as const },
];

const StockBalanceList: React.FC = () => {
    const { theme } = useTheme();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchBalances = async () => {
        setLoading(true);
        try {
            // Create a specific endpoint for balances or use the dashboard stats logic
            const res = await authenticatedFetch('/api/inventory/balances');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch stock balances:', err);
            toast.error(err.message || 'Failed to load stock balances');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBalances();
    }, []);

    const handleAdd = () => {
        // DataTable will open the inline form because we pass onSave
    };

    const handleSave = async (formData: any) => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/inventory/balances', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                throw new Error(data?.message || 'Failed to save stock balance');
            }
            toast.success('Stock balance saved successfully');
            fetchBalances();
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || 'Failed to save');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`${theme.mainBg} min-h-screen p-6`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Stock Balances</h2>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard"><FiHome className="w-6 h-6" /></Link>
            </div>

            <DataTable
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchBalances}
                onAdd={handleAdd}
                onSave={handleSave}
            />
        </div>
    );

};

export default StockBalanceList;

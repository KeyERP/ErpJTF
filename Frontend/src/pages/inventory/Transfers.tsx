import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { FiHome, FiPlus, FiSend, FiCheck } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'transfer_number', label: 'Transfer No', type: 'string' as const },
    { id: 'from_warehouse_id', label: 'From Wh', type: 'number' as const },
    { id: 'to_warehouse_id', label: 'To Wh', type: 'number' as const },
    { id: 'status', label: 'Status', type: 'number' as const },
    { id: 'created_at', label: 'Date', type: 'date' as const },
];

const Transfers: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/inventory/transfer');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch transfers:', err);
            toast.error(err.message || 'Failed to load transfers');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = () => {
        navigate('/inventory/transfers/create');
    };

    return (
        <div className={`${theme.mainBg} min-h-screen p-6`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Stock Transfers</h2>
                <div className="flex gap-2">
                    <button
                        onClick={handleAdd}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                    >
                        <FiPlus /> New Transfer
                    </button>
                    <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard">
                        <FiHome className="w-6 h-6" />
                    </Link>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={handleAdd}
                onEdit={() => { }}
                onDelete={() => { }}
                onSave={() => { }}
            />
        </div>
    );
};

export default Transfers;

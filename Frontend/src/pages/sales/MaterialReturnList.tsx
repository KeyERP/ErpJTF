import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'return_number', label: 'Return Number', type: 'document' as const },
    { id: 'return_date', label: 'Date', type: 'date' as const },
    { id: 'invoice_id', label: 'Invoice ID', type: 'string' as const },
    { id: 'do_id', label: 'DO ID', type: 'string' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
];

const MaterialReturnList: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/sales/material-returns?agent_id=${user?.agent_id || user?.id}` : '/api/sales/material-returns';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch material returns:', err);
            toast.error(err.message || 'Failed to load material returns');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className={`text-2xl font-bold ${theme.headingText}`}>
                            {isAgent ? `Material Returns - ${user?.name || 'Agent Victor'}` : 'Material Returns'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    {isAgent && (
                        <p className={`text-xs ${theme.textSecondary} mt-1`}>
                            Showing material returns directly linked to {user?.name || 'Agent Victor'}'s orders and warehouse.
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
                title="Material Returns"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                defaultDocType="Material Return"
            />
        </div>
    );
};

export default MaterialReturnList;


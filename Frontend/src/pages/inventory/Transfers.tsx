import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const Transfers: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerDocId, setViewerDocId] = useState<number | string>('');

    const columns = [
        { id: 'id', label: 'ID', type: 'number' as const },
        { 
            id: 'transfer_number', 
            label: 'Transfer No', 
            render: (val: any, row: any) => (
                <button 
                    onClick={() => { setViewerDocId(row.id); setViewerOpen(true); }}
                    className="text-blue-500 hover:text-blue-700 hover:underline font-bold"
                >
                    {val}
                </button>
            )
        },
        { 
            id: 'from_warehouse_id', 
            label: 'From WH', 
            render: (_: any, row: any) => (
                <span className="font-medium">{row.from_warehouse_name ? `${row.from_warehouse_name} (${row.from_warehouse_code || row.from_warehouse_id})` : `WH #${row.from_warehouse_id}`}</span>
            )
        },
        { 
            id: 'to_warehouse_id', 
            label: 'To WH', 
            render: (_: any, row: any) => (
                <span className="font-medium">{row.to_warehouse_name ? `${row.to_warehouse_name} (${row.to_warehouse_code || row.to_warehouse_id})` : `WH #${row.to_warehouse_id}`}</span>
            )
        },
        { 
            id: 'status', 
            label: 'Status', 
            render: (val: any) => {
                const normalizedVal = String(val).toLowerCase();
                if (val === 1 || normalizedVal === '1' || normalizedVal === 'draft') {
                    return <span className="px-2 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">Draft</span>;
                } else if (val === 2 || normalizedVal === '2' || normalizedVal === 'posted') {
                    return <span className="px-2 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">Posted</span>;
                }
                return <span className="px-2 py-1 rounded-full text-xs font-bold bg-gray-50 text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">{val}</span>;
            }
        },
        { id: 'created_at', label: 'Date', type: 'date' as const },
    ];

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
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard">
                    <FiHome className="w-6 h-6" />
                </Link>
            </div>

            <DataTable
                title="Stock Transfers"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={handleAdd}
            />

            {viewerOpen && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => setViewerOpen(false)}
                    docType="Stock Transfer"
                    docId={viewerDocId}
                />
            )}
        </div>
    );
};

export default Transfers;


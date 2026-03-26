import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const Adjustments: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerDocId, setViewerDocId] = useState<number | string>('');

    const columns = [
        { id: 'id', label: 'ID', type: 'number' as const },
        { 
            id: 'adjustment_number', 
            label: 'Adjustment No', 
            render: (val: any, row: any) => (
                <button 
                    onClick={() => { setViewerDocId(row.id); setViewerOpen(true); }}
                    className="text-blue-500 hover:text-blue-700 hover:underline font-bold"
                >
                    {val}
                </button>
            )
        },
        { id: 'warehouse_id', label: 'Warehouse ID', type: 'number' as const },
        { id: 'reason', label: 'Reason', type: 'string' as const },
        { id: 'status', label: 'Status', type: 'number' as const },
        { id: 'created_at', label: 'Date', type: 'date' as const },
    ];

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/inventory/adjustment');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch adjustments:', err);
            toast.error(err.message || 'Failed to load adjustments');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = () => {
        navigate('/inventory/adjustments/create');
    };

    return (
        <div className={`${theme.mainBg} min-h-screen p-6`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Stock Adjustments</h2>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard">
                    <FiHome className="w-6 h-6" />
                </Link>
            </div>

            <DataTable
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
                    docType="Stock Adjustment"
                    docId={viewerDocId}
                />
            )}
        </div>
    );
};

export default Adjustments;

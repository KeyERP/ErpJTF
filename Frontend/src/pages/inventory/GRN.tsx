import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { FiHome, FiClock, FiCheckCircle, FiTruck } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const GRN: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerDocId, setViewerDocId] = useState<number | string>('');
    const [editRowData, setEditRowData] = useState<any>(null);
    const [newStatus, setNewStatus] = useState<number>(1);

    const columns = [
        { id: 'id', label: 'ID', type: 'number' as const },
        {
            id: 'grn_number',
            label: 'GRN No',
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
            id: 'supplier_name', 
            label: 'Supplier Name', 
            render: (val: any, row: any) => (
                <span className="font-medium text-gray-700 dark:text-gray-300">
                    {val || `ID: ${row.supplier_id}`}
                </span>
            )
        },
        { id: 'received_date', label: 'Received Date', type: 'date' as const },
        { id: 'total_amount', label: 'Total Amount', type: 'number' as const },
        {
            id: 'status',
            label: 'Status',
            render: (val: any) => {
                let statusText = 'Unknown';
                let bgClass = 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200';
                let Icon = null;

                const normalizedVal = String(val).toLowerCase();
                
                if (val === 1 || normalizedVal === '1' || normalizedVal === 'pending' || normalizedVal === 'draft') {
                    statusText = 'Pending';
                    bgClass = 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
                    Icon = FiClock;
                } else if (val === 2 || normalizedVal === '2' || normalizedVal === 'partial delivered' || normalizedVal === 'partial_delivered') {
                    statusText = 'Partial Delivered';
                    bgClass = 'bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20';
                    Icon = FiTruck;
                } else if (val === 3 || normalizedVal === '3' || normalizedVal === 'delivered' || normalizedVal === 'approved') {
                    statusText = 'Delivered';
                    bgClass = 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
                    Icon = FiCheckCircle;
                } else {
                    statusText = typeof val === 'string' ? val.charAt(0).toUpperCase() + val.slice(1) : String(val);
                }

                return (
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1 w-fit ${bgClass}`}>
                        {Icon && <Icon className="w-3 h-3" />}
                        {statusText}
                    </span>
                );
            }
        },
        { id: 'created_at', label: 'Entered', type: 'date' as const },
        {
            id: 'actions',
            label: 'Actions',
            render: (val: any, row: any) => (
                row.status !== 3 ? (
                    <button
                        onClick={() => { setEditRowData(row); setNewStatus(row.status || 1); }}
                        className="text-blue-500 hover:text-blue-700 hover:underline text-sm font-medium"
                    >
                        Edit Status
                    </button>
                ) : (
                    <span className="text-gray-400 text-xs italic">Locked</span>
                )
            )
        }
    ];

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/inventory/grn');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch GRNs:', err);
            toast.error(err.message || 'Failed to load GRNs');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = () => {
        navigate('/inventory/grn/create');
    };

    const handleStatusUpdate = async () => {
        if (!editRowData) return;
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/inventory/grn/${editRowData.id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });

            if (!res.ok) throw new Error("Failed to update status");

            toast.success("Status updated!");
            setEditRowData(null);
            fetchData();
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`${theme.mainBg} min-h-screen p-6`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Goods Received Notes (GRN)</h2>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard">
                    <FiHome className="w-6 h-6" />
                </Link>
            </div>

            <DataTable
                title="Goods Received Notes (GRN)"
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
                    docType="GRN"
                    docId={viewerDocId}
                />
            )}

            {editRowData && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className={`p-6 rounded-2xl w-full max-w-md shadow-2xl border ${currentTheme === 'theme_dark_pro' ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                        <h3 className={`text-xl font-bold mb-4 ${theme.headingText}`}>Update Status</h3>
                        <p className={`text-sm mb-4 ${theme.textSecondary}`}>
                            Updating GRN <strong>{editRowData.grn_number}</strong>
                        </p>
                        <select 
                            className={`w-full p-3 border rounded-xl mb-6 focus:ring-2 focus:ring-blue-500 outline-none ${currentTheme === 'theme_dark_pro' ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                            value={newStatus}
                            onChange={(e) => setNewStatus(Number(e.target.value))}
                        >
                            <option value={1}>Pending</option>
                            <option value={2}>Partial Delivered</option>
                            <option value={3}>Delivered</option>
                        </select>
                        <div className="flex justify-end gap-3">
                            <button 
                                onClick={() => setEditRowData(null)} 
                                className="px-5 py-2.5 rounded-xl font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleStatusUpdate} 
                                className="px-5 py-2.5 rounded-xl font-medium bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all active:scale-95"
                            >
                                Update Status
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GRN;


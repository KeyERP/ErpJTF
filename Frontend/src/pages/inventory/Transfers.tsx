import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import { FiHome, FiSend, FiCheckCircle, FiCheck } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const Transfers: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role === 'agent';
    const navigate = useNavigate();

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [viewerDocId, setViewerDocId] = useState<number | string>('');

    const handleSend = async (id: number | string) => {
        try {
            const res = await authenticatedFetch(`/api/inventory/transfer/${id}/send`, { method: 'POST' });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.error || data?.message || 'Failed to send transfer');
            }
            toast.success('Transfer dispatched (In Transit)');
            fetchData();
        } catch (err: any) {
            toast.error(err.message || 'Failed to send transfer');
        }
    };

    const handleReceive = async (id: number | string) => {
        try {
            const res = await authenticatedFetch(`/api/inventory/transfer/${id}/receive`, { method: 'POST' });
            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.error || data?.message || 'Failed to receive transfer');
            }
            toast.success('Stock received into destination warehouse successfully!');
            fetchData();
        } catch (err: any) {
            toast.error(err.message || 'Failed to receive transfer');
        }
    };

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
            id: 'lorry_number', 
            label: 'Lorry No', 
            render: (val: any) => (
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">{val || '-'}</span>
            )
        },
        { 
            id: 'lorry_size', 
            label: 'Lorry Size', 
            render: (val: any) => (
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{val || '-'}</span>
            )
        },
        { 
            id: 'driver_name', 
            label: 'Driver', 
            render: (val: any) => <span className="text-xs font-medium">{val || '-'}</span>
        },
        { 
            id: 'batch_number', 
            label: 'Batch No', 
            render: (val: any) => <span className="font-mono text-xs text-purple-600 dark:text-purple-400 font-semibold">{val || '-'}</span>
        },
        { 
            id: 'status', 
            label: 'Status', 
            render: (val: any) => {
                const normalizedVal = String(val).toLowerCase();
                if (val === 1 || normalizedVal === '1' || normalizedVal === 'draft') {
                    return <span className="px-2 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">Draft</span>;
                } else if (val === 2 || normalizedVal === '2' || normalizedVal === 'posted' || normalizedVal === 'in transit') {
                    return <span className="px-2 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20">In Transit</span>;
                } else if (val === 3 || normalizedVal === '3' || normalizedVal === 'received') {
                    return <span className="px-2 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">Received</span>;
                }
                return <span className="px-2 py-1 rounded-full text-xs font-bold bg-gray-50 text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">{val}</span>;
            }
        },
        { id: 'transfer_date', label: 'Transfer Date', type: 'date' as const },
        {
            id: 'actions',
            label: 'Actions',
            render: (_: any, row: any) => {
                const status = Number(row.status);
                if (status === 1 || String(row.status).toLowerCase() === 'draft') {
                    return (
                        <button
                            onClick={() => handleSend(row.id)}
                            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-sm flex items-center gap-1"
                            title="Dispatch / Send Transfer"
                        >
                            <FiSend className="w-3 h-3" />
                            <span>Send</span>
                        </button>
                    );
                }
                if (status === 2 || String(row.status).toLowerCase() === 'in transit') {
                    return (
                        <button
                            onClick={() => handleReceive(row.id)}
                            className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm flex items-center gap-1"
                            title="Confirm Receipt into Destination Warehouse"
                        >
                            <FiCheckCircle className="w-3 h-3" />
                            <span>Receive</span>
                        </button>
                    );
                }
                return (
                    <span className="text-xs text-gray-400 font-semibold flex items-center gap-1">
                        <FiCheck className="w-3.5 h-3.5 text-emerald-500" /> Received
                    </span>
                );
            }
        },
    ];

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/inventory/transfer?agent_id=${user?.agent_id || user?.id}` : '/api/inventory/transfer';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            let rawData = payload.data || payload || [];

            // If agent, enforce client-side scoping to transfers involving agent or agent warehouses
            if (isAgent) {
                const assignedWhNames = (user?.assigned_warehouses || [])
                    .map((w: any) => w.warehouse_name?.toLowerCase())
                    .filter((name: string) => !name.includes('retail warehouse'));
                const assignedWhIds = (user?.assigned_warehouses || [])
                    .filter((w: any) => w.warehouse_code?.toLowerCase() !== 'rtwh')
                    .map((w: any) => Number(w.id));

                rawData = rawData.filter((t: any) => {
                    const createdByMe = Number(t.created_by) === Number(user?.id);
                    const fromMyWh = (t.from_warehouse_id && assignedWhIds.includes(Number(t.from_warehouse_id))) ||
                                     (t.from_warehouse_name && assignedWhNames.includes(t.from_warehouse_name.toLowerCase()));
                    const toMyWh = (t.to_warehouse_id && assignedWhIds.includes(Number(t.to_warehouse_id))) ||
                                   (t.to_warehouse_name && assignedWhNames.includes(t.to_warehouse_name.toLowerCase()));
                    return createdByMe || fromMyWh || toMyWh;
                });
            }

            setRows(rawData);
        } catch (err: any) {
            console.error('Failed to fetch transfers:', err);
            toast.error(err.message || 'Failed to load transfers');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleAdd = () => {
        navigate('/inventory/transfers/create');
    };

    return (
        <div className={`${theme.mainBg} min-h-screen p-6`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className={`text-2xl font-bold ${theme.headingText}`}>
                            {isAgent ? `Stock Transfers - ${user?.name || 'Agent Victor'}` : 'Stock Transfers'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    {isAgent && (
                        <p className={`text-xs ${theme.textSecondary} mt-1`}>
                            Showing stock transfers directly involving {user?.name || 'Agent Victor'}'s assigned warehouses.
                        </p>
                    )}
                </div>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard">
                    <FiHome className="w-6 h-6" />
                </Link>
            </div>

            <DataTable
                title={isAgent ? `Stock Transfers (${user?.name || 'Agent Victor'})` : "Stock Transfers"}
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


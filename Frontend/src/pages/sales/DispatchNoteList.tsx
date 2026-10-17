import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiEye, FiArrowLeft, FiTruck } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const DispatchNoteList: React.FC = () => {
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [selectedId, setSelectedId] = useState<number | string | null>(null);
    const [viewerOpen, setViewerOpen] = useState(false);

    const fetchNotes = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/sales/dispatch-notes?agent_id=${user?.agent_id || user?.id}` : '/api/sales/dispatch-notes';
            const res = await authenticatedFetch(url);
            if (res.ok) {
                const result = await res.json();
                setNotes(Array.isArray(result) ? result : result.data || []);
            } else {
                toast.error('Failed to fetch dispatch notes');
            }
        } catch (error) {
            toast.error('Error fetching dispatch notes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotes();
    }, [user]);

    const columns: any[] = [
        { id: 'dn_number', label: 'DN Number', type: 'document' },
        { id: 'dn_date', label: 'Date', type: 'date' },
        { id: 'status', label: 'Status', type: 'enum' },
        { id: 'remarks', label: 'Remarks' },
    ];

    const renderActions = (row: any) => (
        <div className="flex gap-2">
            <button
                onClick={() => {
                    setSelectedId(row.id);
                    setViewerOpen(true);
                }}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="View Details"
            >
                <FiEye />
            </button>
            <button
                onClick={() => navigate(`/sales/delivery-orders?dn_id=${row.id}`)}
                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                title="Generate DO"
            >
                <FiTruck />
            </button>
        </div>
    );

    return (
        <div className={`p-6 min-h-screen ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
                        <FiArrowLeft className={theme.textPrimary} />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className={`text-2xl font-bold ${theme.headingText}`}>
                                {isAgent ? `Dispatch Notes - ${user?.name || 'Agent Victor'}` : 'Dispatch Notes'}
                            </h1>
                            {isAgent && (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                    Dedicated Agent View
                                </span>
                            )}
                        </div>
                        <p className={`text-sm ${theme.textSecondary}`}>
                            {isAgent
                                ? `Showing dispatch notes directly involving ${user?.name || 'Agent Victor'}'s warehouse dispatches.`
                                : 'Manage internal warehouse dispatches'}
                        </p>
                    </div>
                </div>
                <button
                    onClick={() => navigate('/sales/dispatch-notes/create')}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                >
                    <FiPlus /> Create Dispatch Note
                </button>
            </div>

            <SalesDataTable
                columns={columns}
                rows={notes}
                loading={loading}
                onRefresh={fetchNotes}
                renderRowActions={renderActions}
                title="Dispatch Notes"
                defaultDocType="Dispatch Note"
            />

            {viewerOpen && selectedId && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => {
                        setViewerOpen(false);
                        setSelectedId(null);
                        fetchNotes();
                    }}
                    docType="Dispatch Note"
                    docId={selectedId}
                />
            )}
        </div>
    );
};

export default DispatchNoteList;



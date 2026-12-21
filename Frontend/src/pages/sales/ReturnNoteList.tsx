import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiEye, FiArrowLeft } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';
import DocumentViewerModal from '@/components/DocumentViewerModal';

const ReturnNoteList: React.FC = () => {
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [selectedId, setSelectedId] = useState<number | string | null>(null);
    const [viewerOpen, setViewerOpen] = useState(false);

    const fetchNotes = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/return-notes');
            if (res.ok) {
                const result = await res.json();
                setNotes(Array.isArray(result) ? result : result.data || []);
            } else {
                toast.error('Failed to fetch return notes');
            }
        } catch (error) {
            toast.error('Error fetching return notes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotes();
    }, []);

    const columns: any[] = [
        { id: 'rn_number', label: 'RN Number', type: 'document' },
        { id: 'rn_date', label: 'Date', type: 'date' },
        { id: 'dispatch_note_number', label: 'Dispatch Note Reference' },
        { id: 'employee_name', label: 'Sales Person / Employee' },
        { id: 'warehouse_name', label: 'Returned to Location' },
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
        </div>
    );

    return (
        <div className={`p-6 min-h-screen ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <FiArrowLeft className={theme.textPrimary} />
                    </button>
                    <div>
                        <h1 className={`text-2xl font-bold ${theme.headingText}`}>Return Notes</h1>
                        <p className={`text-sm ${theme.textSecondary}`}>Manage returns of undelivered dispatched items</p>
                    </div>
                </div>
                <button
                    onClick={() => navigate('/sales/return-notes/create')}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                >
                    <FiPlus /> Create Return Note
                </button>
            </div>

            <SalesDataTable
                columns={columns}
                rows={notes}
                loading={loading}
                onRefresh={fetchNotes}
                renderRowActions={renderActions}
                title="Return Notes"
                defaultDocType="Return Note"
            />

            {viewerOpen && selectedId && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => {
                        setViewerOpen(false);
                        setSelectedId(null);
                        fetchNotes();
                    }}
                    docType="Return Note"
                    docId={selectedId}
                />
            )}
        </div>
    );
};

export default ReturnNoteList;

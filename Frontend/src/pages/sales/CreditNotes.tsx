import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'credit_note_no', label: 'Credit Note No', type: 'document' as const },
    { id: 'credit_note_date', label: 'Credit Note Date', type: 'date' as const },
    { id: 'invoice_no', label: 'Invoice No', type: 'string' as const },
    { id: 'customer_code', label: 'Customer Code', type: 'string' as const },
    { id: 'hand_chit_date', label: 'Hand Chit Date', type: 'date' as const },
    { id: 'less_invoice_no', label: 'Less Invoice No', type: 'string' as const },
    { id: 'reference_no', label: 'Reference No', type: 'string' as const },
    { id: 'reference_type', label: 'Reference Type', type: 'string' as const },
    { id: 'grand_total', label: 'Grand Total', type: 'number' as const },
    { id: 'created_by', label: 'Created By', type: 'number' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
    { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const CreditNotes: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role?.toLowerCase() === 'agent';
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/sales/credit-notes?agent_id=${user?.agent_id || user?.id}` : '/api/sales/credit-notes';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch credit notes:', err);
            toast.error(err.message || 'Failed to load credit notes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleFormSubmit = async (formData: any) => {
        const isEdit = !!formData.id;
        const url = isEdit ? `/api/sales/credit-notes/${formData.id}` : '/api/sales/credit-notes';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const payload = await res.json();

            if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

            toast.success(isEdit ? 'Credit Note updated successfully!' : 'Credit Note created successfully!');
            fetchData();
        } catch (err: any) {
            console.error('Failed to save credit note:', err);
            toast.error(err.message || 'Save failed');
        }
    };

    const handleDelete = async (row: any) => {
        try {
            const res = await authenticatedFetch(`/api/sales/credit-notes/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Failed to delete");
            setRows(prev => prev.filter(r => r.id !== row.id));
            toast.success("Deleted successfully");
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg} ${theme.textPrimary} space-y-6`}>
            <div className="flex justify-between items-center">
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className={`text-xl font-bold ${theme.headingText}`}>
                            {isAgent ? `Credit Notes - ${user?.name || 'Agent'}` : 'Credit Notes Management'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    {isAgent && (
                        <p className={`text-xs ${theme.textSecondary} mt-1`}>
                            Showing credit notes linked to {user?.name || 'Agent'}'s invoices.
                        </p>
                    )}
                </div>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
            </div>

            <SalesDataTable
                title="Credit Notes"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={() => navigate('/sales/credit-notes/create')}
                onEdit={() => { }}
                onDelete={handleDelete}
                onSave={handleFormSubmit}
                formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'created_by'].includes(col.id)}
                defaultDocType="Credit Note"
            />
        </div>
    );
};
export default CreditNotes;


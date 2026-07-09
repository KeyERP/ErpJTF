import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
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
    const navigate = useNavigate();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/credit-notes');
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
    }, []);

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
        if (!window.confirm("Are you sure you want to delete this item?")) return;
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
                <h2 className={`text-xl font-bold ${theme.headingText}`}>Credit Notes Management</h2>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
            </div>

            <SalesDataTable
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


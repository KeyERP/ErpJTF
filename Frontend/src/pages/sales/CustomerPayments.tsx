import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'payment_code', label: 'Payment Code', type: 'string' as const },
    { id: 'customer_code', label: 'Customer Code', type: 'string' as const },
    { id: 'customer_id', label: 'Customer ID', type: 'string' as const },
    { id: 'outstanding_amount', label: 'Outstanding Amount', type: 'number' as const },
    { id: 'received_amount', label: 'Received Amount', type: 'number' as const },
    { id: 'invoice_no', label: 'Invoice Number', type: 'string' as const },
    { id: 'reference_no', label: 'Reference Number', type: 'string' as const },
    { id: 'received_date', label: 'Received Date', type: 'string' as const },
    { id: 'payment_mode', label: 'Payment Mode', type: 'string' as const },
    { id: 'bank', label: 'Bank', type: 'string' as const },
    { id: 'cheque_no', label: 'Cheque Number', type: 'string' as const },
    { id: 'created_by', label: 'Created By', type: 'number' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
    { id: 'updated_at', label: 'Updated At', type: 'date' as const },
];

const CustomerPayments: React.FC = () => {
    const { theme } = useTheme();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/customer-payments');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch payments:', err);
            toast.error(err.message || 'Failed to load payments');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleFormSubmit = async (formData: any) => {
        const isEdit = !!formData.id;
        const url = isEdit ? `/api/sales/customer-payments/${formData.id}` : '/api/sales/customer-payments';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const payload = await res.json();

            if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

            toast.success(isEdit ? 'Payment updated successfully!' : 'Payment created successfully!');
            fetchData();
        } catch (err: any) {
            console.error('Failed to save payment:', err);
            toast.error(err.message || 'Save failed');
        }
    };

    const handleDelete = async (row: any) => {
        if (!window.confirm("Are you sure you want to delete this item?")) return;
        try {
            const res = await authenticatedFetch(`/api/sales/customer-payments/${row.id}`, { method: 'DELETE' });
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
                <h2 className={`text-xl font-bold ${theme.headingText}`}>Customer Payment Updates</h2>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`} title="Back to Dashboard"><FiHome className="w-5 h-5" /></Link>
            </div>

            <SalesDataTable
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={() => { }}
                onEdit={() => { }}
                onDelete={handleDelete}
                onSave={handleFormSubmit}
                formColumnsFilter={(col) => !['id', 'created_at', 'updated_at', 'created_by'].includes(col.id)}
            />
        </div>
    );
};

export default CustomerPayments;

import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'customer_code', label: 'Customer Code', type: 'string' as const },
    { id: 'customer_name', label: 'Customer Name', type: 'string' as const },
    { id: 'credit_limit', label: 'Credit Limit', type: 'string' as const }, // user said string type, though number makes sense.
    { id: 'created_by', label: 'Created By', type: 'string' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
    { id: 'updated_at', label: 'Updated At', type: 'date' as const },
    { id: 'auth_password', label: 'Authorization Password', type: 'string' as const }, // Not shown in table, but used in form
];

const CreditLimits: React.FC = () => {
    const { theme } = useTheme();
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/credit-limits');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch credit limits:', err);
            toast.error(err.message || 'Failed to load credit limits');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleFormSubmit = async (formData: any) => {
        // Authorization Password Check (Simple frontend implementation as requested)
        if (!formData.auth_password) {
            toast.error("Authorization password is required to update credit limits.");
            return;
        }

        if (formData.auth_password !== 'SECURE123') {
            toast.error("Invalid authorization password.");
            return;
        }

        const isEdit = !!formData.id;
        const url = isEdit ? `/api/sales/credit-limits/${formData.id}` : '/api/sales/credit-limits';
        const method = isEdit ? 'PUT' : 'POST';

        // Clean up password before sending to backend if backend doesn't expect it
        const { auth_password, ...payloadData } = formData;

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payloadData),
            });
            const payload = await res.json();

            if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

            toast.success(isEdit ? 'Log updated successfully!' : 'Log created successfully!');
            fetchData();
        } catch (err: any) {
            console.error('Failed to save log:', err);
            toast.error(err.message || 'Save failed');
        }
    };

    const handleDelete = async (row: any) => {
        if (!window.confirm("Are you sure you want to delete this item?")) return;
        try {
            const res = await authenticatedFetch(`/api/sales/credit-limits/${row.id}`, { method: 'DELETE' });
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
                <h2 className={`text-xl font-bold ${theme.headingText}`}>Customer Credit Limit Logs</h2>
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
                formColumnsFilter={(col) => !['id', 'created_at', 'updated_at'].includes(col.id)}
                // Hide password from the table
                columns={columns.filter(c => c.id !== 'auth_password')}
            />
        </div>
    );
};

export default CreditLimits;

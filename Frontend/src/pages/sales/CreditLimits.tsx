import React, { useEffect, useState, useMemo } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const CreditLimits: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const [rows, setRows] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const currentUserName = user?.name || user?.username || user?.email || 'Admin';

    const fetchCustomers = async () => {
        try {
            const res = await authenticatedFetch('/api/master/customers');
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data) ? data : data.data || [];
                setCustomers(list);
            }
        } catch (e) {
            console.error('Failed to fetch customers list:', e);
        }
    };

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
        fetchCustomers();
    }, []);

    const columns = useMemo(() => [
        { id: 'id', label: 'ID', type: 'number' as const },
        {
            id: 'customer_code',
            label: 'Customer Code',
            type: 'enum' as const,
            required: true,
            options: customers.map((c) => ({
                label: `${c.customer_code} - ${c.customer_name}`,
                value: c.customer_code,
            })),
            onValueChange: (codeVal: string, currentFormData: any) => {
                const matched = customers.find((c) => c.customer_code === codeVal);
                if (matched) {
                    return {
                        ...currentFormData,
                        customer_code: matched.customer_code,
                        customer_name: matched.customer_name,
                        credit_limit:
                            currentFormData.credit_limit !== undefined && currentFormData.credit_limit !== ''
                                ? currentFormData.credit_limit
                                : (matched.customer_credit_limit || 0),
                    };
                }
                return currentFormData;
            },
        },
        {
            id: 'customer_name',
            label: 'Customer Name',
            type: 'enum' as const,
            required: true,
            options: customers.map((c) => ({
                label: `${c.customer_name} (${c.customer_code})`,
                value: c.customer_name,
            })),
            onValueChange: (nameVal: string, currentFormData: any) => {
                const matched = customers.find((c) => c.customer_name === nameVal);
                if (matched) {
                    return {
                        ...currentFormData,
                        customer_name: matched.customer_name,
                        customer_code: matched.customer_code,
                        credit_limit:
                            currentFormData.credit_limit !== undefined && currentFormData.credit_limit !== ''
                                ? currentFormData.credit_limit
                                : (matched.customer_credit_limit || 0),
                    };
                }
                return currentFormData;
            },
        },
        {
            id: 'credit_limit',
            label: 'Credit Limit',
            type: 'number' as const,
            required: true,
            min: 0,
        },
        {
            id: 'created_by',
            label: 'Created By',
            type: 'string' as const,
            defaultValue: currentUserName,
            disabled: true,
        },
        { id: 'created_at', label: 'Created At', type: 'date' as const },
        { id: 'updated_at', label: 'Updated At', type: 'date' as const },
    ], [customers, currentUserName]);

    const handleFormSubmit = async (formData: any) => {
        const isEdit = !!formData.id;
        const url = isEdit ? `/api/sales/credit-limits/${formData.id}` : '/api/sales/credit-limits';
        const method = isEdit ? 'PUT' : 'POST';

        const payloadData = {
            ...formData,
            created_by: formData.created_by || currentUserName,
            credit_limit: parseFloat(formData.credit_limit || 0),
        };

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payloadData),
            });
            const payload = await res.json();

            if (!res.ok) throw new Error(payload?.message || `HTTP ${res.status}`);

            toast.success(isEdit ? 'Credit limit updated successfully!' : 'Credit limit created successfully!');
            fetchData();
        } catch (err: any) {
            console.error('Failed to save credit limit:', err);
            toast.error(err.message || 'Save failed');
        }
    };

    const handleDelete = async (row: any) => {
        try {
            const res = await authenticatedFetch(`/api/sales/credit-limits/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to delete');
            setRows((prev) => prev.filter((r) => r.id !== row.id));
            toast.success('Deleted successfully');
        } catch (err: any) {
            toast.error(err.message || 'Failed to delete');
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg} ${theme.textPrimary} space-y-6`}>
            <div className="flex justify-between items-center">
                <h2 className={`text-xl font-bold ${theme.headingText}`}>Customer Credit Limit Logs</h2>
                <Link
                    to="/dashboard"
                    className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700`}
                    title="Back to Dashboard"
                >
                    <FiHome className="w-5 h-5" />
                </Link>
            </div>

            <SalesDataTable
                title="Customer Credit Limits"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={() => {
                    fetchData();
                    fetchCustomers();
                }}
                onAdd={() => { }}
                onEdit={() => { }}
                onDelete={handleDelete}
                onSave={handleFormSubmit}
                formColumnsFilter={(col) => !['id', 'created_at', 'updated_at'].includes(col.id)}
            />
        </div>
    );
};

export default CreditLimits;

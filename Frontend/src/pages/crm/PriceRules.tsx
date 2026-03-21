import React, { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { crmService } from '../../services/crmService';
import { authenticatedFetch } from '../../utils/api';
import SalesDataTable from '../../components/subcomponents/sales/SalesDataTable';
import toast from 'react-hot-toast';

const PriceRules: React.FC = () => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [items, setItems] = useState<any[]>([]);
    const [customers, setCustomers] = useState<any[]>([]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await crmService.getPriceRules();
            setRows(data);

            // Fetch items and customers for the form dropdowns
            const [itemsRes, custRes] = await Promise.all([
                authenticatedFetch('/api/master/stock-items'),
                authenticatedFetch('/api/master/customers')
            ]);

            const itemsData = await itemsRes.json();
            const custData = await custRes.json();

            const itemsArray = itemsData.data || itemsData;
            const custArray = custData.data || custData;

            setItems(Array.isArray(itemsArray) ? itemsArray : []);
            setCustomers(Array.isArray(custArray) ? custArray : []);
        } catch (err: any) {
            toast.error("Failed to fetch price rules");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const columns = [
        { id: 'priority', label: 'Priority', type: 'number' as const },
        {
            id: 'item_id',
            label: 'Item',
            type: 'enum' as const,
            enumValues: Array.isArray(items) ? items.map(i => `${i.id}: ${i.description}`) : []
        },
        {
            id: 'customer_id',
            label: 'Customer',
            type: 'enum' as const,
            enumValues: ['0: Global', ...(Array.isArray(customers) ? customers.map(c => `${c.id}: ${c.customer_name}`) : [])]
        },
        {
            id: 'rule_type',
            label: 'Rule Type',
            type: 'enum' as const,
            enumValues: ['fixed', 'percentage_discount', 'percentage_markup']
        },
        { id: 'rule_value', label: 'Value', type: 'number' as const },
        { id: 'start_date', label: 'Start Date', type: 'date' as const },
        { id: 'end_date', label: 'End Date', type: 'date' as const },
        { id: 'is_active', label: 'Active', type: 'boolean' as const },
    ];

    const handleSave = async (formData: any) => {
        try {
            const method = formData.id ? 'PATCH' : 'POST';
            const url = formData.id ? `/api/crm/price-rules/${formData.id}` : '/api/crm/price-rules';

            // Extract IDs from dropdown strings if necessary
            const payload = { ...formData };
            if (typeof payload.item_id === 'string' && payload.item_id.includes(':')) {
                payload.item_id = parseInt(payload.item_id.split(':')[0]);
            }
            if (typeof payload.customer_id === 'string' && payload.customer_id.includes(':')) {
                payload.customer_id = parseInt(payload.customer_id.split(':')[0]);
            }

            const res = await authenticatedFetch(url, {
                method,
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to save price rule");
            toast.success("Price rule saved successfully");
            fetchData();
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const handleDelete = async (row: any) => {
        if (!window.confirm("Delete this price rule?")) return;
        try {
            const res = await authenticatedFetch(`/api/crm/price-rules/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Failed to delete");
            toast.success("Deleted successfully");
            fetchData();
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    return (
        <div className="p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Pricing Rules</h1>
                    <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Define dynamic pricing logic for customers.</p>
                </div>
            </div>

            <div className="flex-1 overflow-hidden">
                <SalesDataTable
                    columns={columns}
                    rows={Array.isArray(rows) ? rows.map(r => ({
                        ...r,
                        item_id: items.find(i => i.id === r.item_id)?.description || r.item_id,
                        customer_id: r.customer_id === 0 ? 'Global' : (customers.find(c => c.id === r.customer_id)?.customer_name || r.customer_id)
                    })) : []}
                    loading={loading}
                    onRefresh={fetchData}
                    onSave={handleSave}
                    onDelete={handleDelete}
                />
            </div>
        </div>
    );
};

export default PriceRules;

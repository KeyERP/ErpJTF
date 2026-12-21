import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { FiHome, FiBox } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import DataTable from '@/components/subcomponents/tables/DataTable';

const StockBalanceList: React.FC = () => {
    const { theme } = useTheme();
    const { user } = useAuth();
    const isAgent = user?.role === 'agent';

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);

    const columns = [
        { id: 'id', label: 'ID', type: 'number' as const },
        {
            id: 'stock_number',
            label: 'Stock Number',
            type: 'string' as const
        },
        {
            id: 'item_name',
            label: 'Description',
            type: 'string' as const,
            required: true,
            onChangeHook: (val: string, currentData: any) => {
                const matchedItem = stockItems.find(i => i.description === val);
                if (matchedItem) {
                    return { ...currentData, item_name: val, stock_number: matchedItem.stock_number || '' };
                }
                return { ...currentData, item_name: val };
            },
            options: stockItems.map(i => ({
                label: i.description,
                value: i.description
            }))
        },
        {
            id: 'warehouse_name',
            label: 'Location',
            type: 'string' as const,
            required: true,
            options: warehouses.map(w => ({
                label: w.warehouse_name,
                value: w.warehouse_name
            }))
        },
        { id: 'qty_on_hand', label: 'Qty On Hand', type: 'number' as const, required: true, min: 0, render: (val: any) => Number(val || 0).toFixed(2) },
        { id: 'qty_reserved', label: 'Reserved', type: 'number' as const, min: 0, render: (val: any) => Number(val || 0).toFixed(2) },
        { id: 'qty_available', label: 'Available', type: 'number' as const, render: (val: any, row: any) => Number((row?.qty_on_hand || val || 0) - (row?.qty_reserved || 0)).toFixed(2) },
        { id: 'updated_at', label: 'Last Updated', type: 'date' as const },
    ];

    const fetchBalances = async () => {
        setLoading(true);
        try {
            const url = isAgent ? `/api/inventory/balances?agent_id=${user?.agent_id || user?.id}` : '/api/inventory/balances';
            const res = await authenticatedFetch(url);
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            let rawData = payload.data || payload || [];

            // If agent, enforce client-side scoping to assigned warehouses only
            if (isAgent) {
                const assignedWhNames = (user?.assigned_warehouses || [])
                    .map((w: any) => w.warehouse_name?.toLowerCase())
                    .filter((name: string) => !name.includes('retail warehouse'));
                const assignedWhIds = (user?.assigned_warehouses || [])
                    .filter((w: any) => w.warehouse_code?.toLowerCase() !== 'rtwh')
                    .map((w: any) => Number(w.id));

                if (assignedWhIds.length > 0 || assignedWhNames.length > 0) {
                    rawData = rawData.filter((r: any) => {
                        const matchesId = r.warehouse_id && assignedWhIds.includes(Number(r.warehouse_id));
                        const matchesName = r.warehouse_name && assignedWhNames.includes(r.warehouse_name.toLowerCase());
                        const isRetail = r.warehouse_name?.toLowerCase().includes('retail warehouse');
                        return (matchesId || matchesName) && !isRetail;
                    });
                }
            }

            const mapped = rawData.map((row: any) => {
                const qtyOnHand = Number(row.qty_on_hand || 0);
                const qtyReserved = Number(row.qty_reserved || 0);
                return {
                    ...row,
                    qty_on_hand: qtyOnHand,
                    qty_reserved: qtyReserved,
                    qty_available: qtyOnHand - qtyReserved
                };
            });
            setRows(mapped);
        } catch (err: any) {
            console.error('Failed to fetch stock balances:', err);
            toast.error(err.message || 'Failed to load stock balances');
        } finally {
            setLoading(false);
        }
    };

    const fetchMasters = async () => {
        try {
            const [whRes, stockRes] = await Promise.all([
                authenticatedFetch('/api/master/warehouses'),
                authenticatedFetch('/api/master/stock-items'),
            ]);
            if (whRes.ok) {
                let whData = await whRes.json().then(d => Array.isArray(d) ? d : d.data || []);
                if (isAgent) {
                    whData = whData.filter((w: any) => 
                        w.warehouse_code?.toLowerCase() !== 'rtwh' && 
                        !w.warehouse_name?.toLowerCase().includes('retail warehouse')
                    );
                }
                setWarehouses(whData);
            }
            if (stockRes.ok) setStockItems(await stockRes.json().then(d => Array.isArray(d) ? d : d.data || []));
        } catch (err) {
            console.error('Failed to fetch master data:', err);
        }
    };

    useEffect(() => {
        fetchBalances();
        fetchMasters();
    }, [user]);

    const handleSave = async (formData: any) => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/inventory/balances', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                throw new Error(data?.message || 'Failed to save stock balance');
            }
            toast.success('Stock balance saved successfully');
            fetchBalances();
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || 'Failed to save');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`${theme.mainBg} min-h-screen p-6`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <div className="flex items-center gap-3">
                        <h2 className={`text-2xl font-bold ${theme.headingText}`}>
                            {isAgent ? `Warehouse Stock - ${user?.name || 'Agent Victor'}` : 'Stock Balance'}
                        </h2>
                        {isAgent && (
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                Dedicated Agent View
                            </span>
                        )}
                    </div>
                    {isAgent && (
                        <p className={`text-xs ${theme.textSecondary} mt-1`}>
                            Showing stock balances strictly assigned to {user?.name || 'Agent Victor'}'s warehouses.
                        </p>
                    )}
                </div>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} transition-colors p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`} title="Back to Dashboard">
                    <FiHome className="w-6 h-6" />
                </Link>
            </div>

            <DataTable
                title={isAgent ? `Stock Balances (${user?.name || 'Agent Victor'})` : "Stock Balances"}
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchBalances}
                onSave={handleSave}
            />
        </div>
    );
};

export default StockBalanceList;


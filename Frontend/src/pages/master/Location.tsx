import React, { useState, useEffect } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import DataTable from '@/components/subcomponents/tables/DataTable';
import ConfirmModal from '@/components/ConfirmModal';

const Location: React.FC = () => {
    const { theme } = useTheme();
    const [rows, setRows] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [deleteRow, setDeleteRow] = useState<any>(null);
    const [deleting, setDeleting] = useState(false);

    const columns = [
        { id: 'id', label: 'ID', type: 'number' as const },
        { 
            id: 'warehouse_id', 
            label: 'Warehouse', 
            type: 'enum' as const, 
            options: warehouses.map(w => ({ value: w.id, label: w.warehouse_name })), 
            required: true 
        },
        { id: 'location_code', label: 'Location Code', type: 'string' as const, required: true },
        { id: 'description', label: 'Description', type: 'string' as const },
        { 
            id: 'is_active', 
            label: 'Active', 
            type: 'boolean' as const,
            render: (val: any) => {
                const isActive = val === 1 || val === '1' || val === true;
                return (
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block ${
                        isActive
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            : 'bg-red-500/10 text-red-500 border border-red-500/20'
                    }`}>
                        {isActive ? 'Active' : 'Inactive'}
                    </span>
                );
            }
        },
    ];

    const fetchData = async () => {
        setLoading(true);
        try {
            const [locRes, whRes] = await Promise.all([
                authenticatedFetch('/api/master/locations'),
                authenticatedFetch('/api/master/warehouses')
            ]);
            
            if (locRes.ok) {
                const data = await locRes.json();
                setRows(data.data || []);
            }
            if (whRes.ok) {
                const data = await whRes.json();
                setWarehouses(data.data || data || []);
            }
        } catch (err: any) {
            toast.error('Failed to load locations');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const customValidate = (formData: Record<string, any>) => {
        const errors: Record<string, string> = {};
        if (formData.location_code) {
            const code = String(formData.location_code).trim().toLowerCase();
            const duplicate = rows.find(r => 
                String(r.location_code).trim().toLowerCase() === code && 
                String(r.id) !== String(formData.id || '')
            );
            if (duplicate) {
                errors.location_code = `Location Code '${formData.location_code}' already exists. Duplicate location codes are not allowed.`;
            }
        }
        return errors;
    };

    const handleFormSubmit = async (formData: any) => {
        const isEdit = !!formData.id;
        const url = isEdit ? `/api/master/locations/${formData.id}` : '/api/master/locations';
        const method = isEdit ? 'PUT' : 'POST';

        // Ensure default is_active is true/1 on creation if not set
        const payload = {
            ...formData,
            is_active: formData.is_active !== undefined ? (formData.is_active ? 1 : 0) : 1
        };

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const resData = await res.json();
            if (!res.ok || !resData.success) {
                throw new Error(resData.message || 'Save failed');
            }

            toast.success(`Location ${isEdit ? 'updated' : 'created'} successfully!`);
            fetchData();
        } catch (err: any) {
            toast.error(err.message || 'Save failed');
        }
    };

    const handleDelete = (row: any) => {
        setDeleteRow(row);
    };

    const confirmDelete = async () => {
        if (!deleteRow) return;
        setDeleting(true);
        try {
            const res = await authenticatedFetch(`/api/master/locations/${deleteRow.id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success("Location deleted");
                setDeleteRow(null);
                fetchData();
            }
        } catch (err) {
            toast.error("Delete failed");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className={`${theme.textPrimary} space-y-6 p-6`}>
            <div className="flex justify-between items-center">
                <h2 className={`text-xl font-bold ${theme.headingText}`}>Stock Location Management</h2>
                <Link to="/dashboard" className={`${theme.textSecondary} hover:${theme.textPrimary} p-2`}><FiHome /></Link>
            </div>

            <DataTable
                title="Stock Locations"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={() => { }}
                onEdit={() => { }}
                onDelete={handleDelete}
                onSave={handleFormSubmit}
                customValidate={customValidate}
                formColumnsFilter={(col) => !['id', 'created_at'].includes(col.id)}
            />

            <ConfirmModal
                isOpen={!!deleteRow}
                title="Delete Location"
                message={`Are you sure you want to delete location [${deleteRow?.location_code || ''}]?`}
                confirmText="Delete"
                cancelText="Cancel"
                type="danger"
                loading={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteRow(null)}
            />
        </div>
    );
};

export default Location;

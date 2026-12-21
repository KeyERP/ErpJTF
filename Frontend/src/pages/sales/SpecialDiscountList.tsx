import React, { useEffect, useState } from 'react';
import { authenticatedFetch } from '../../utils/api';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiHome, FiX } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';
import SalesDataTable from '@/components/subcomponents/sales/SalesDataTable';

const columns = [
    { id: 'id', label: 'ID', type: 'number' as const },
    { id: 'customer_name', label: 'Customer', type: 'string' as const },
    { id: 'invoice_number', label: 'Invoice No', type: 'string' as const },
    { id: 'amount', label: 'Amount', type: 'number' as const },
    { id: 'discount_date', label: 'Date', type: 'date' as const },
    { id: 'reason', label: 'Reason', type: 'string' as const },
    { id: 'created_at', label: 'Created At', type: 'date' as const },
];

const SpecialDiscountList: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [discountType, setDiscountType] = useState<'Customer' | 'Invoice'>('Customer');
    const [customers, setCustomers] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [formData, setFormData] = useState<any>({
        customer_id: '',
        invoice_id: '',
        amount: '',
        reason: '',
        discount_date: new Date().toISOString().split('T')[0]
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/special-discounts');
            if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
            const payload = await res.json();
            setRows(payload.data || payload || []);
        } catch (err: any) {
            console.error('Failed to fetch special discounts:', err);
            toast.error(err.message || 'Failed to load special discounts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        // Pre-fetch customers and invoices for the form
        authenticatedFetch('/api/master/customers').then(res => res.json()).then(data => setCustomers(Array.isArray(data) ? data : data.data || []));
        authenticatedFetch('/api/sales/invoices').then(res => res.json()).then(data => setInvoices(Array.isArray(data) ? data : data.data || []));
    }, []);

    const handleSave = async (formData: any) => {
        if (!formData.amount || Number(formData.amount) <= 0) {
            toast.error("Discount amount must be a positive value");
            return;
        }

        const isEdit = !!formData.id;
        const url = isEdit ? `/api/sales/special-discounts/${formData.id}` : '/api/sales/special-discounts';
        const method = isEdit ? 'PUT' : 'POST';

        try {
            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.message || 'Failed to save');
            }
            toast.success(isEdit ? 'Discount updated!' : 'Discount created!');
            setShowForm(false);
            setFormData({
                customer_id: '',
                invoice_id: '',
                amount: '',
                reason: '',
                discount_date: new Date().toISOString().split('T')[0]
            });
            fetchData();
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const handleDelete = async (row: any) => {
        try {
            const res = await authenticatedFetch(`/api/sales/special-discounts/${row.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error("Delete failed");
            toast.success("Deleted successfully");
            fetchData();
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <h2 className={`text-2xl font-bold ${theme.headingText}`}>Special Discounts</h2>
                <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                    <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                </Link>
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className={`w-full max-w-lg rounded-2xl shadow-2xl p-6 ${isDark ? 'bg-gray-900 border border-gray-800 text-white' : 'bg-white text-gray-900'}`}>
                        <div className="flex justify-between items-center mb-6">
                            <h3 className={`text-xl font-bold ${theme.headingText}`}>Add Special Discount</h3>
                            <button onClick={() => setShowForm(false)} className={`${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}>
                                <FiX size={24} />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className={`block text-sm font-bold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Discount Type</label>
                                <div className="flex gap-6 mb-4">
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <input
                                            type="radio"
                                            name="discount_type"
                                            checked={discountType === 'Customer'}
                                            onChange={() => { setDiscountType('Customer'); setFormData({ ...formData, invoice_id: '' }); }}
                                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className={`text-sm font-medium ${isDark ? 'group-hover:text-blue-400' : 'group-hover:text-blue-600'}`}>Customer Based</span>
                                    </label>
                                    <label className="flex items-center gap-2 cursor-pointer group">
                                        <input
                                            type="radio"
                                            name="discount_type"
                                            checked={discountType === 'Invoice'}
                                            onChange={() => { setDiscountType('Invoice'); setFormData({ ...formData, customer_id: '' }); }}
                                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className={`text-sm font-medium ${isDark ? 'group-hover:text-blue-400' : 'group-hover:text-blue-600'}`}>Invoice Based</span>
                                    </label>
                                </div>
                            </div>

                            {discountType === 'Customer' ? (
                                <div>
                                    <label className={`block text-sm font-bold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Select Customer</label>
                                    <select
                                        value={formData.customer_id}
                                        onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
                                        className={`w-full p-2.5 border rounded-xl text-sm transition-all focus:ring-2 outline-none ${isDark
                                                ? 'bg-gray-800 border-gray-700 text-white focus:ring-blue-500/50'
                                                : 'bg-white border-gray-300 text-gray-900 focus:ring-blue-500/20'
                                            }`}
                                    >
                                        <option value="">Select Customer</option>
                                        {customers.map((c: any) => (
                                            <option key={c.id} value={c.id}>
                                                {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : (
                                <div>
                                    <label className={`block text-sm font-bold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Select Invoice</label>
                                    <select
                                        value={formData.invoice_id}
                                        onChange={e => {
                                            const inv = invoices.find(i => String(i.id) === String(e.target.value));
                                            setFormData({ ...formData, invoice_id: e.target.value, customer_id: inv?.customer_id || '' });
                                        }}
                                        className={`w-full p-2.5 border rounded-xl text-sm transition-all focus:ring-2 outline-none ${isDark
                                                ? 'bg-gray-800 border-gray-700 text-white focus:ring-blue-500/50'
                                                : 'bg-white border-gray-300 text-gray-900 focus:ring-blue-500/20'
                                            }`}
                                    >
                                        <option value="">Select Invoice</option>
                                        {invoices.map((i: any) => <option key={i.id} value={i.id}>{i.invoice_number} ({i.customer_name || 'ID: ' + i.customer_id})</option>)}
                                    </select>
                                </div>
                            )}

                            <div>
                                <label className={`block text-sm font-bold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Discount Amount</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    onKeyDown={(e) => { if (e.key === '-' || e.key === 'e') e.preventDefault(); }}
                                    value={formData.amount}
                                    onChange={e => setFormData({ ...formData, amount: e.target.value === '' ? '' : Math.max(0, Number(e.target.value)) })}
                                    className={`w-full p-2.5 border rounded-xl text-sm transition-all focus:ring-2 outline-none ${isDark
                                            ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:ring-blue-500/50'
                                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-blue-500/20'
                                        }`}
                                    placeholder="Enter amount (e.g. 500)"
                                />
                            </div>

                            <div>
                                <label className={`block text-sm font-bold mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Reason</label>
                                <textarea
                                    value={formData.reason}
                                    onChange={e => setFormData({ ...formData, reason: e.target.value })}
                                    className={`w-full p-2.5 border rounded-xl text-sm transition-all focus:ring-2 outline-none ${isDark
                                            ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500 focus:ring-blue-500/50'
                                            : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:ring-blue-500/20'
                                        }`}
                                    placeholder="Brief explanation for this discount"
                                    rows={3}
                                />
                            </div>

                            <button
                                onClick={() => handleSave(formData)}
                                className={`w-full py-3 rounded-xl font-black text-sm uppercase tracking-widest transition-all shadow-lg active:scale-95 mt-4 ${isDark
                                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
                                        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
                                    }`}
                            >
                                Apply Discount
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <SalesDataTable
                title="Special Discounts"
                columns={columns}
                rows={rows}
                loading={loading}
                onRefresh={fetchData}
                onAdd={() => setShowForm(true)}
                onDelete={handleDelete}
            />
        </div>
    );
};

export default SpecialDiscountList;


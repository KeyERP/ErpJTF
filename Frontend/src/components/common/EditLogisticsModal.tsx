import React, { useState, useEffect, useMemo } from 'react';
import { FiX, FiTruck, FiUser, FiMapPin, FiCalendar, FiFileText, FiCheck, FiBox, FiAlertCircle, FiRotateCcw } from 'react-icons/fi';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';

interface EditLogisticsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    docType: 'Sales Order' | 'Delivery Order';
    docId: number | string;
    initialData?: any;
}

interface EditableDOItem {
    id?: number;
    item_id: number | '';
    item_name: string;
    stock_number?: string;
    quantity: number;
    ordered_quantity: number;
    uom: string;
}

export default function EditLogisticsModal({ isOpen, onClose, onSuccess, docType, docId, initialData }: EditLogisticsModalProps) {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState<'items' | 'logistics'>('items');

    const [items, setItems] = useState<EditableDOItem[]>([]);

    const [formData, setFormData] = useState({
        receiver_name: '',
        delivery_place: '',
        delivery_address: '',
        delivery_date: '',
        vehicle_number: '',
        nic_no: '',
        remarks: ''
    });

    useEffect(() => {
        if (isOpen && initialData) {
            setFormData({
                receiver_name: initialData.receiver_name || '',
                delivery_place: initialData.delivery_place || '',
                delivery_address: initialData.delivery_address || '',
                delivery_date: initialData.delivery_date ? String(initialData.delivery_date).split('T')[0] : '',
                vehicle_number: initialData.vehicle_number || '',
                nic_no: initialData.nic_no || initialData.receiver_nic || '',
                remarks: initialData.remarks || ''
            });

            // Initialize items for Delivery Order
            if (docType === 'Delivery Order' && initialData.items && Array.isArray(initialData.items)) {
                const mappedItems: EditableDOItem[] = initialData.items.map((i: any) => {
                    const currentQty = parseFloat(i.quantity ?? i.ordered_qty ?? i.ordered_quantity ?? 0) || 0;
                    const origQty = parseFloat(i.ordered_quantity > 0 ? i.ordered_quantity : (i.ordered_qty > 0 ? i.ordered_qty : currentQty)) || currentQty;
                    return {
                        id: i.id,
                        item_id: i.item_id || '',
                        item_name: i.item_name || i.description || '',
                        stock_number: i.stock_number || i.stock_no || '',
                        quantity: currentQty,
                        ordered_quantity: origQty,
                        uom: i.uom || i.unit || 'Pcs'
                    };
                });
                setItems(mappedItems);
                setActiveTab('items');
            } else {
                setActiveTab('logistics');
            }
        }
    }, [isOpen, initialData, docType]);

    // Calculate shortage items
    const shortageSummary = useMemo(() => {
        let count = 0;
        let totalUnits = 0;
        items.forEach(it => {
            const orig = Number(it.ordered_quantity) || 0;
            const deliv = Math.max(0, Number(it.quantity) || 0);
            if (orig > deliv) {
                count++;
                totalUnits += (orig - deliv);
            }
        });
        return { count, totalUnits };
    }, [items]);

    if (!isOpen) return null;

    const handleQuantityChange = (index: number, value: any) => {
        const updated = [...items];
        const target = { ...updated[index] };
        const orig = Number(target.ordered_quantity) || 0;
        const parsed = parseFloat(value);
        if (isNaN(parsed) || parsed < 0) {
            target.quantity = 0;
        } else if (parsed > orig) {
            target.quantity = orig;
            toast.error(`Delivered quantity cannot exceed invoiced quantity (${orig} ${target.uom}).`);
        } else {
            target.quantity = parsed;
        }
        updated[index] = target;
        setItems(updated);
    };

    const handleToggleZero = (index: number) => {
        const updated = [...items];
        const target = { ...updated[index] };
        const orig = Number(target.ordered_quantity) || 0;
        if (Number(target.quantity) > 0) {
            target.quantity = 0;
        } else {
            target.quantity = orig;
        }
        updated[index] = target;
        setItems(updated);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const endpoint = docType === 'Sales Order'
                ? `/api/sales/sales-orders/${docId}/logistics`
                : `/api/sales/delivery-orders/${docId}`;

            const payload: any = { ...formData };
            if (docType === 'Delivery Order') {
                payload.items = items;
            }

            const res = await authenticatedFetch(endpoint, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to update delivery order details');

            toast.success(data.message || `${docType} details updated successfully!`);
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error("Save Error:", err);
            toast.error(err.message || 'Failed to save changes');
        } finally {
            setLoading(false);
        }
    };

    const inputClasses = `w-full pl-9 pr-3 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${
        isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
    }`;

    const labelClasses = `block text-xs font-bold uppercase tracking-wider mb-1 ${
        isDark ? 'text-slate-300' : 'text-slate-700'
    }`;

    const iconClasses = `absolute left-3 top-3 w-4 h-4 ${
        isDark ? 'text-slate-400' : 'text-slate-400'
    }`;

    return (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className={`border rounded-2xl shadow-2xl ${docType === 'Delivery Order' ? 'max-w-4xl' : 'max-w-lg'} w-full overflow-hidden transition-all my-8 ${
                isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
                {/* Header */}
                <div className={`flex justify-between items-center px-6 py-4 border-b ${
                    isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-100 bg-slate-50/80'
                }`}>
                    <div className="flex items-center space-x-3">
                        <div className={`p-2.5 rounded-xl ${
                            isDark ? 'bg-blue-900/40 text-blue-400' : 'bg-blue-50 text-blue-600'
                        }`}>
                            {docType === 'Delivery Order' ? <FiBox className="w-5 h-5" /> : <FiTruck className="w-5 h-5" />}
                        </div>
                        <div>
                            <h3 className={`font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                {docType === 'Delivery Order' ? 'Edit Delivery Order & Items' : 'Edit Sales Order Logistics'}
                            </h3>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {docType === 'Delivery Order'
                                    ? 'Adjust delivered quantities or remove items (shortages auto-generate Balance Order)'
                                    : 'Update delivery, receiver, and vehicle details'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className={`p-2 rounded-xl transition ${
                            isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <FiX className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs for Delivery Order */}
                {docType === 'Delivery Order' && (
                    <div className={`flex border-b px-6 pt-3 gap-3 ${isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50/50'}`}>
                        <button
                            type="button"
                            onClick={() => setActiveTab('items')}
                            className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs uppercase tracking-wider rounded-t-xl transition-all border-b-2 ${
                                activeTab === 'items'
                                    ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-950/40'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                        >
                            <FiBox className="w-4 h-4" />
                            <span>Stock Items & Quantities</span>
                            <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 font-extrabold">
                                {items.length}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('logistics')}
                            className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs uppercase tracking-wider rounded-t-xl transition-all border-b-2 ${
                                activeTab === 'logistics'
                                    ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-950/40'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                        >
                            <FiTruck className="w-4 h-4" />
                            <span>Logistics & Vehicle</span>
                        </button>
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* TAB 1: STOCK ITEMS TABLE (Delivery Order) */}
                    {docType === 'Delivery Order' && activeTab === 'items' && (
                        <div className="space-y-4">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h4 className="text-sm font-bold uppercase tracking-wider">
                                        Dispatch Items & Quantities
                                    </h4>
                                    <p className="text-xs text-gray-400">
                                        Update the delivered quantity to match physical on-hand warehouse availability. Shortages auto-generate a Balance Order.
                                    </p>
                                </div>
                            </div>

                            {/* Items Table */}
                            <div className={`overflow-x-auto border rounded-xl shadow-sm ${isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-white'}`}>
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead className={`border-b font-bold uppercase tracking-wider ${isDark ? 'bg-slate-800/80 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
                                        <tr>
                                            <th className="py-2.5 px-3 w-10 text-center">#</th>
                                            <th className="py-2.5 px-3 min-w-[220px]">Invoiced Stock Item</th>
                                            <th className="py-2.5 px-3 w-28 text-center">Invoiced Qty</th>
                                            <th className="py-2.5 px-3 w-32 text-center">Delivered Qty</th>
                                            <th className="py-2.5 px-3 w-20 text-center">Unit</th>
                                            <th className="py-2.5 px-3 min-w-[160px]">Balance Order Impact</th>
                                            <th className="py-2.5 px-3 w-20 text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                        {items.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="py-8 text-center text-gray-400 italic">
                                                    No stock items found for this Delivery Order.
                                                </td>
                                            </tr>
                                        ) : (
                                            items.map((it, idx) => {
                                                const origQty = Number(it.ordered_quantity) || 0;
                                                const delivQty = Number(it.quantity) || 0;
                                                const shortage = origQty - delivQty;

                                                return (
                                                    <tr key={idx} className={`hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-colors`}>
                                                        <td className="py-2.5 px-3 text-center font-bold text-gray-400">
                                                            {idx + 1}
                                                        </td>
                                                        <td className="py-2.5 px-3">
                                                            <span className={`block font-semibold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                                                {it.item_name || `Item #${it.item_id}`}
                                                            </span>
                                                            {it.stock_number && (
                                                                <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                                    SKU: {it.stock_number}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-center">
                                                            <span className="inline-block px-2.5 py-1 rounded-md text-xs font-black bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                                                {origQty}
                                                            </span>
                                                        </td>
                                                        <td className="py-2.5 px-3 text-center">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                max={origQty}
                                                                step="any"
                                                                value={it.quantity}
                                                                onChange={(e) => handleQuantityChange(idx, e.target.value)}
                                                                className={`w-24 p-1.5 text-center text-xs font-bold border rounded-lg outline-none transition-all ${
                                                                    shortage > 0
                                                                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-extrabold'
                                                                        : isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                                                                }`}
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-3 text-center">
                                                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                                {it.uom}
                                                            </span>
                                                        </td>
                                                        <td className="py-2.5 px-3">
                                                            {shortage > 0 ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                                                                    <span>+{shortage} {it.uom} to Balance Order</span>
                                                                </span>
                                                            ) : delivQty === 0 ? (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-900 dark:bg-rose-900/50 dark:text-rose-200">
                                                                    <span>Out of stock</span>
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                                                                    <span>✓ Fulfilled in full</span>
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-center">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleToggleZero(idx)}
                                                                title={delivQty > 0 ? "Mark as Out of Stock (Delivered Qty = 0)" : "Restore Full Invoiced Quantity"}
                                                                className={`px-2 py-1 rounded-lg text-xs font-bold border transition ${
                                                                    delivQty > 0
                                                                        ? 'border-rose-200 text-rose-600 bg-rose-50/70 hover:bg-rose-100 dark:border-rose-900/50 dark:text-rose-400 dark:bg-rose-950/30 dark:hover:bg-rose-900/40'
                                                                        : 'border-emerald-200 text-emerald-600 bg-emerald-50/70 hover:bg-emerald-100 dark:border-emerald-900/50 dark:text-emerald-400 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/40'
                                                                }`}
                                                            >
                                                                {delivQty > 0 ? 'Set 0' : 'Restore'}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Shortage Notification Banner */}
                            <div className={`p-4 rounded-xl border text-xs transition-all ${
                                shortageSummary.count > 0
                                    ? 'bg-amber-50/80 border-amber-200 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800/60 dark:text-amber-200'
                                    : 'bg-emerald-50/80 border-emerald-200 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800/60 dark:text-emerald-200'
                            }`}>
                                <div className="flex items-center gap-2.5 font-bold text-sm mb-1">
                                    {shortageSummary.count > 0 ? (
                                        <>
                                            <FiAlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                                            <span>Balance Order Auto-Generation Triggered</span>
                                        </>
                                    ) : (
                                        <>
                                            <FiCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                            <span>Complete Delivery Fulfilled</span>
                                        </>
                                    )}
                                </div>
                                {shortageSummary.count > 0 ? (
                                    <p className="ml-7 opacity-90">
                                        Because <strong>{shortageSummary.count} item(s)</strong> have reduced delivery quantities (Total shortage: <strong>{shortageSummary.totalUnits} units</strong>), a dedicated <strong>Balance Order (Backorder)</strong> will be automatically created upon saving, referencing this Delivery Order.
                                    </p>
                                ) : (
                                    <p className="ml-7 opacity-90">
                                        All stock items are marked as completely delivered. No backorder will be generated.
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 2: LOGISTICS & VEHICLE FIELDS */}
                    {(docType !== 'Delivery Order' || activeTab === 'logistics') && (
                        <div className="space-y-4">
                            {docType === 'Delivery Order' && (
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className={labelClasses}>
                                            Vehicle Number
                                        </label>
                                        <div className="relative">
                                            <FiTruck className={iconClasses} />
                                            <input
                                                type="text"
                                                value={formData.vehicle_number}
                                                onChange={e => setFormData({ ...formData, vehicle_number: e.target.value })}
                                                placeholder="e.g. WP-CAB-1234"
                                                className={inputClasses}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>
                                            Driver / Receiver NIC
                                        </label>
                                        <div className="relative">
                                            <FiUser className={iconClasses} />
                                            <input
                                                type="text"
                                                value={formData.nic_no}
                                                onChange={e => setFormData({ ...formData, nic_no: e.target.value })}
                                                placeholder="e.g. 199012345678"
                                                className={inputClasses}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={labelClasses}>
                                        Receiver Name
                                    </label>
                                    <div className="relative">
                                        <FiUser className={iconClasses} />
                                        <input
                                            type="text"
                                            value={formData.receiver_name}
                                            onChange={e => setFormData({ ...formData, receiver_name: e.target.value })}
                                            placeholder="Name of recipient"
                                            className={inputClasses}
                                        />
                                    </div>
                                </div>
                                {docType === 'Sales Order' && (
                                    <div>
                                        <label className={labelClasses}>
                                            Delivery Date
                                        </label>
                                        <div className="relative">
                                            <FiCalendar className={iconClasses} />
                                            <input
                                                type="date"
                                                value={formData.delivery_date}
                                                onChange={e => setFormData({ ...formData, delivery_date: e.target.value })}
                                                className={inputClasses}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {docType === 'Sales Order' && (
                                <>
                                    <div>
                                        <label className={labelClasses}>
                                            Place of Delivery
                                        </label>
                                        <div className="relative">
                                            <FiMapPin className={iconClasses} />
                                            <input
                                                type="text"
                                                value={formData.delivery_place}
                                                onChange={e => setFormData({ ...formData, delivery_place: e.target.value })}
                                                placeholder="e.g. Colombo Warehouse"
                                                className={inputClasses}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>
                                            Delivery Address
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={formData.delivery_address}
                                            onChange={e => setFormData({ ...formData, delivery_address: e.target.value })}
                                            placeholder="Full street address for shipment delivery"
                                            className={`w-full px-3 py-2 text-sm border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-colors ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                                            }`}
                                        />
                                    </div>
                                </>
                            )}

                            <div>
                                <label className={labelClasses}>
                                    Remarks / Dispatch Notes
                                </label>
                                <div className="relative">
                                    <FiFileText className={iconClasses} />
                                    <input
                                        type="text"
                                        value={formData.remarks}
                                        onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                                        placeholder="Additional notes..."
                                        className={inputClasses}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Actions Footer */}
                    <div className={`flex justify-between items-center pt-4 border-t ${
                        isDark ? 'border-slate-800' : 'border-slate-100'
                    }`}>
                        <div className="text-xs text-gray-400">
                            {docType === 'Delivery Order' && shortageSummary.count > 0 && (
                                <span className="font-semibold text-amber-600 dark:text-amber-400">
                                    Shortage: {shortageSummary.totalUnits} units pending
                                </span>
                            )}
                        </div>
                        <div className="flex space-x-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className={`px-4 py-2 text-sm font-semibold rounded-xl transition ${
                                    isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex items-center space-x-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition disabled:opacity-50 active:scale-95"
                            >
                                <FiCheck className="w-4 h-4" />
                                <span>{loading ? 'Saving...' : (docType === 'Delivery Order' ? 'Save & Update DO' : 'Save Logistics Details')}</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}

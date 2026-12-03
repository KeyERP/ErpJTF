import React, { useEffect, useState } from 'react';
import { FiX, FiBox, FiAlertTriangle, FiCheckCircle, FiMapPin } from 'react-icons/fi';
import { authenticatedFetch } from '../../utils/api';

export interface StockBalanceRecord {
    id?: number;
    item_id?: number;
    warehouse_id?: number;
    warehouse_name?: string;
    location_code?: string;
    location_name?: string;
    qty_on_hand?: number | string;
    qty_reserved?: number | string;
    stock_number?: string;
    item_name?: string;
    unit?: string;
}

export interface ItemStockBalanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    stockItem: {
        id: number | string;
        stock_number?: string;
        description?: string;
        item_name?: string;
        unit?: string;
        quantity_on_hand?: number;
    } | null;
    isDark?: boolean;
    onSelectWarehouse?: (row: StockBalanceRecord) => void;
}

export const ItemStockBalanceModal: React.FC<ItemStockBalanceModalProps> = ({
    isOpen,
    onClose,
    stockItem,
    isDark = false,
    onSelectWarehouse
}) => {
    const [loading, setLoading] = useState<boolean>(false);
    const [balances, setBalances] = useState<StockBalanceRecord[]>([]);

    useEffect(() => {
        if (isOpen && stockItem && stockItem.id) {
            fetchBalances();
        } else {
            setBalances([]);
        }
    }, [isOpen, stockItem]);

    const fetchBalances = async () => {
        if (!stockItem || !stockItem.id) return;
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/wms/balances?item_id=${stockItem.id}`);
            if (res.ok) {
                const json = await res.json();
                if (json.success && Array.isArray(json.data)) {
                    setBalances(json.data);
                } else {
                    setBalances([]);
                }
            } else {
                setBalances([]);
            }
        } catch (error) {
            console.error("Error fetching stock balances for modal:", error);
            setBalances([]);
        } finally {
            setLoading(false);
        }
    };

    // Close on Escape key press
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen || !stockItem) return null;

    const totalQty = balances.reduce((sum, b) => sum + (Number(b.qty_on_hand) || 0), 0);
    const unitLabel = stockItem.unit || 'Units';
    const itemName = stockItem.description || stockItem.item_name || 'Selected Item';
    const stockNo = stockItem.stock_number || 'N/A';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
            <div
                className={`
                    w-full max-w-md rounded-2xl shadow-2xl border overflow-hidden transition-all transform scale-100
                    ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-gray-100 text-gray-900'}
                `}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className={`p-4 border-b flex items-center justify-between ${isDark ? 'border-slate-800 bg-slate-850' : 'border-gray-100 bg-gray-50'}`}>
                    <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-blue-600/20 text-blue-400' : 'bg-blue-50 text-blue-600'}`}>
                            <FiBox size={20} />
                        </div>
                        <div className="overflow-hidden">
                            <h3 className="font-bold text-base truncate">{itemName}</h3>
                            <span className={`inline-block px-2 py-0.5 text-xs font-mono rounded font-semibold ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-gray-200 text-gray-700'}`}>
                                Stock #: {stockNo}
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className={`p-1.5 rounded-full hover:bg-gray-200 dark:hover:bg-slate-800 ${isDark ? 'text-slate-400 hover:text-white' : 'text-gray-400 hover:text-gray-700'} transition-colors`}
                        title="Close popup"
                    >
                        <FiX size={18} />
                    </button>
                </div>

                {/* Body Content */}
                <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
                    {/* Overall Summary Card */}
                    <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                        totalQty > 0
                            ? (isDark ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-300' : 'bg-emerald-50/80 border-emerald-200 text-emerald-900')
                            : (isDark ? 'bg-red-950/30 border-red-800/40 text-red-300' : 'bg-red-50/80 border-red-200 text-red-900')
                    }`}>
                        <div className="flex items-center gap-2.5">
                            {totalQty > 0 ? (
                                <FiCheckCircle size={20} className="text-emerald-500 shrink-0" />
                            ) : (
                                <FiAlertTriangle size={20} className="text-red-500 shrink-0" />
                            )}
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Total On-Hand Balance</p>
                                <p className="text-xl font-extrabold font-mono">
                                    {totalQty.toFixed(2)} <span className="text-xs font-normal opacity-90">{unitLabel}</span>
                                </p>
                            </div>
                        </div>
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full uppercase tracking-wider ${
                            totalQty > 0
                                ? 'bg-emerald-500 text-white'
                                : 'bg-red-500 text-white'
                        }`}>
                            {totalQty > 0 ? 'In Stock' : 'Out of Stock'}
                        </span>
                    </div>

                    {/* Loading State */}
                    {loading ? (
                        <div className="py-6 text-center text-sm text-gray-400 animate-pulse">
                            Checking warehouse balances...
                        </div>
                    ) : balances.length > 0 ? (
                        /* Warehouse & Location List */
                        <div className="space-y-2">
                            <p className={`text-xs font-bold uppercase tracking-wider px-1 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                                Warehouse Breakdown ({balances.length} location{balances.length > 1 ? 's' : ''})
                            </p>

                            <div className="divide-y divide-gray-100 dark:divide-slate-800 border rounded-xl overflow-hidden">
                                {balances.map((row, idx) => {
                                    const qty = Number(row.qty_on_hand || 0);
                                    return (
                                        <div
                                            key={idx}
                                            className={`p-3 flex items-center justify-between text-sm transition-colors ${
                                                isDark ? 'hover:bg-slate-800/50' : 'hover:bg-gray-50'
                                            }`}
                                        >
                                            <div className="space-y-0.5">
                                                <div className="flex items-center gap-1.5 font-semibold">
                                                    <FiMapPin size={14} className="text-blue-500 shrink-0" />
                                                    <span>{row.warehouse_name || 'Main Warehouse'}</span>
                                                </div>
                                                <div className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-gray-500'} pl-5`}>
                                                    Loc: {row.location_code || 'MAIN'} {row.location_name ? `(${row.location_name})` : ''}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="text-right">
                                                    <span className="font-extrabold font-mono text-base text-blue-500">
                                                        {qty.toFixed(2)}
                                                    </span>
                                                    <span className={`text-xs ml-1 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                                                        {unitLabel}
                                                    </span>
                                                </div>
                                                {onSelectWarehouse && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onSelectWarehouse(row);
                                                            onClose();
                                                        }}
                                                        disabled={qty <= 0}
                                                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                                                            qty > 0
                                                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                                                                : 'bg-gray-200 dark:bg-slate-800 text-gray-400 cursor-not-allowed'
                                                        }`}
                                                    >
                                                        Select
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        /* Zero Stock Notice */
                        <div className={`p-4 text-center rounded-xl border text-sm ${isDark ? 'bg-slate-800/40 border-slate-800 text-slate-400' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>
                            <p className="font-medium text-red-500">No warehouse stock record found for this item.</p>
                            <p className="text-xs mt-1 opacity-80">Available quantity is 0.00 {unitLabel}.</p>
                        </div>
                    )}
                </div>

                {/* Footer Action */}
                <div className={`p-3 border-t flex justify-end ${isDark ? 'border-slate-800 bg-slate-850' : 'border-gray-100 bg-gray-50'}`}>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
                    >
                        Close & Continue
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ItemStockBalanceModal;

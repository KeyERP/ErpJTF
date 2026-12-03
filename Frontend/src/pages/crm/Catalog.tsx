import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { crmService } from '../../services/crmService';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiSearch,
    FiPlus,
    FiMinus,
    FiShoppingCart,
    FiX,
    FiArrowRight,
    FiInfo,
    FiBox,
    FiTag
} from 'react-icons/fi';
import toast from 'react-hot-toast';

import { useAuth } from '../../contexts/AuthContext';
import { authenticatedFetch } from '../../utils/api';

interface CatalogItem {
    id: number;
    description: string;
    stock_number: string;
    price: number;
    source: string;
    show_price: boolean;
    is_visible: boolean;
    display_order: number;
}

interface CartItem extends CatalogItem {
    quantity: number;
}

const Catalog: React.FC = () => {
    const { currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const { user } = useAuth();
    const isDark = currentTheme === 'theme_dark_pro';

    const [items, setItems] = useState<CatalogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [showDrawer, setShowDrawer] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');

    const isAdminOrStaff = user?.role !== 'customer';

    useEffect(() => {
        fetchCatalog();
        if (isAdminOrStaff) {
            fetchCustomers();
        }
    }, [isAdminOrStaff]);

    const fetchCustomers = async () => {
        try {
            const res = await authenticatedFetch('/api/master/customers');
            if (res.ok) {
                const data = await res.json();
                setCustomers(Array.isArray(data) ? data : data.data || []);
            }
        } catch (err) {
            console.error("Failed to load customers:", err);
        }
    };

    const fetchCatalog = async () => {
        setLoading(true);
        try {
            const data = await crmService.getCatalog();
            if (Array.isArray(data)) {
                setItems(data.sort((a: any, b: any) => a.display_order - b.display_order));
            } else {
                setItems([]);
                console.warn("Catalog API did not return an array:", data);
            }
        } catch (err: any) {
            toast.error("Failed to load catalog");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const filteredItems = useMemo(() => {
        return items.filter(item =>
            (item.description?.toLowerCase() || '').includes(search.toLowerCase()) ||
            (item.stock_number?.toLowerCase() || '').includes(search.toLowerCase())
        );
    }, [items, search]);

    const addToCart = (item: CatalogItem) => {
        setCart(prev => {
            const existing = prev.find(i => i.id === item.id);
            if (existing) {
                return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
            }
            return [...prev, { ...item, quantity: 1 }];
        });
        toast.success(`${item.description} added to request`);
    };

    const updateQuantity = (id: number, delta: number) => {
        setCart(prev => prev.map(i => {
            if (i.id === id) {
                const newQty = Math.max(1, i.quantity + delta);
                return { ...i, quantity: newQty };
            }
            return i;
        }));
    };

    const removeFromCart = (id: number) => {
        setCart(prev => prev.filter(i => i.id !== id));
    };

    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const handleSubmitRequest = async () => {
        if (cart.length === 0) return;
        if (isAdminOrStaff && !selectedCustomerId) {
            toast.error("Please select a customer for this request");
            return;
        }
        setIsSubmitting(true);
        try {
            const payload = {
                customer_id: selectedCustomerId || undefined,
                items: cart.map(item => ({
                    item_id: item.id,
                    quantity: item.quantity,
                    quoted_price: item.price
                }))
            };
            await crmService.createRequest(payload);
            toast.success("Purchase Request submitted successfully!");
            setCart([]);
            setSelectedCustomerId('');
            setShowDrawer(false);
        } catch (err: any) {
            toast.error(err.message || "Failed to submit request");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={`min-h-screen p-6 relative ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-gray-50'}`}>
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>CRM Catalog</h1>
                    <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>Browse items and request special pricing.</p>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative flex-1 md:w-80">
                        <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                        <input
                            type="text"
                            placeholder="Search products or SKU..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className={`w-full pl-10 pr-4 py-3 rounded-2xl border outline-none transition-all
                ${isDark
                                    ? 'bg-gray-800 border-gray-700 text-white focus:border-blue-500'
                                    : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10'
                                }`}
                        />
                    </div>

                    <button
                        onClick={() => setShowDrawer(true)}
                        className="relative p-3 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30 hover:bg-blue-700 transition-all active:scale-95"
                    >
                        <FiShoppingCart className="text-xl" />
                        {cart.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900">
                                {cart.length}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                        <div key={i} className={`h-80 rounded-3xl animate-pulse ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`} />
                    ))}
                </div>
            ) : filteredItems.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredItems.map((item, index) => (
                        <motion.div
                            layout
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                                duration: 0.6,
                                delay: index * 0.05,
                                ease: [0.21, 0.45, 0.32, 0.9]
                            }}
                            key={item.id}
                            className={`group relative flex flex-col rounded-[2rem] border transition-all duration-500 hover:shadow-2xl overflow-hidden backdrop-blur-md
                            ${isDark
                                    ? 'bg-gray-800/80 border-gray-700/50 hover:border-blue-500/50'
                                    : 'bg-white/80 border-gray-100/50 hover:border-blue-400/30'
                                }`}
                        >
                            {/* Decorative Background */}
                            <div className={`absolute -top-12 -right-12 w-32 h-32 bg-gradient-to-br from-blue-500/20 to-indigo-600/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700 opacity-20`} />

                            {/* Product Info */}
                            <div className="p-7 flex-1 relative z-10">
                                <div className="flex justify-between items-start mb-6">
                                    <div className={`p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/20 group-hover:rotate-6 transition-transform duration-500`}>
                                        <FiBox className="text-xl text-white" />
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-xl ${isDark ? 'bg-slate-900/50 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                            {item.stock_number}
                                        </span>
                                    </div>
                                </div>

                                <h3 className={`text-xl font-black leading-tight mb-3 tracking-tight group-hover:text-blue-500 transition-colors ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    {item.description}
                                </h3>

                                {item.show_price ? (
                                    <div className="flex flex-col mt-4">
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Indicative Price</span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-2xl font-black text-blue-600">{formatMoney(item.price)}</span>
                                            <div className="group/info relative">
                                                <FiInfo className="text-slate-300 hover:text-blue-500 cursor-help transition-colors" />
                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-3 rounded-xl bg-slate-900 text-white text-[10px] whitespace-nowrap opacity-0 group-hover/info:opacity-100 transition-all duration-300 z-10 pointer-events-none shadow-xl border border-white/10">
                                                    Pricing Level: <span className="text-blue-400 font-bold">{item.source || 'Standard'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-500/10 text-orange-500 text-[11px] font-bold uppercase tracking-wider">
                                        <FiTag /> Quote Only
                                    </div>
                                )}

                                <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700/50">
                                    {(item as any).show_qty ? (
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Stock Status</span>
                                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                                {(item as any).override_qty_default !== null ? (item as any).override_qty_default : ((item as any).system_qty || 0)} Units
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-[10px] italic text-slate-400">Check availability</span>
                                    )}
                                </div>
                            </div>

                            {/* Action */}
                            <div className="p-5 pt-0 relative z-10">
                                <button
                                    onClick={() => addToCart(item)}
                                    className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-all duration-300
                                    ${isDark
                                            ? 'bg-slate-700/50 text-white hover:bg-blue-600 hover:shadow-lg hover:shadow-blue-500/30'
                                            : 'bg-slate-100 text-slate-600 hover:bg-blue-600 hover:text-white hover:shadow-lg hover:shadow-blue-500/20'
                                        }`}
                                >
                                    <FiPlus />
                                    <span>Add to Request</span>
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 opacity-30">
                    <FiBox className="text-6xl mb-4" />
                    <p className="text-xl font-medium">No items found matching your search</p>
                </div>
            )}

            {/* Cart Drawer Overlay */}
            <AnimatePresence>
                {showDrawer && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowDrawer(false)}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            className={`fixed top-0 right-0 bottom-0 w-full max-w-md shadow-2xl z-[70] flex flex-col
                ${isDark ? 'bg-gray-900 border-l border-gray-800' : 'bg-white'}
              `}
                        >
                            <div className="p-6 border-b flex justify-between items-center bg-blue-600 text-white">
                                <div className="flex items-center gap-3">
                                    <FiShoppingCart className="text-xl" />
                                    <h2 className="text-xl font-bold">Your Request</h2>
                                </div>
                                <button onClick={() => setShowDrawer(false)} className="hover:rotate-90 transition-transform">
                                    <FiX size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                                {cart.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-20 opacity-30 text-center">
                                        <FiShoppingCart size={48} className="mb-4" />
                                        <p className="font-medium">Selection is empty</p>
                                        <p className="text-sm">Add items to create a purchase request.</p>
                                    </div>
                                ) : (
                                    cart.map(item => (
                                        <div key={item.id} className={`p-4 rounded-2xl border flex flex-col gap-3 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                            <div className="flex justify-between items-start">
                                                <h4 className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.description}</h4>
                                                <button onClick={() => removeFromCart(item.id)} className="text-red-500 p-1 hover:bg-red-50 rounded-lg">
                                                    <FiX />
                                                </button>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <div className="flex items-center gap-1 rounded-xl p-1 border border-slate-700 bg-slate-800 text-white shadow-sm transition-colors">
                                                    <button onClick={() => updateQuantity(item.id, -1)} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors flex items-center justify-center">
                                                        <FiMinus size={14} />
                                                    </button>
                                                    <span className="w-8 text-center font-black text-sm tracking-wider">{item.quantity}</span>
                                                    <button onClick={() => updateQuantity(item.id, 1)} className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors flex items-center justify-center">
                                                        <FiPlus size={14} />
                                                    </button>
                                                </div>
                                                {item.show_price && (
                                                    <span className="font-bold text-blue-600">{formatMoney(item.price * item.quantity)}</span>
                                                )}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            {cart.length > 0 && (
                                <div className={`p-6 border-t space-y-4 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-100'}`}>
                                    {isAdminOrStaff && (
                                        <div>
                                            <label className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                Select Customer <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                value={selectedCustomerId}
                                                onChange={(e) => setSelectedCustomerId(e.target.value)}
                                                className={`w-full p-2.5 rounded-xl border text-sm outline-none transition-colors ${isDark ? 'bg-gray-900 border-gray-700 text-white focus:border-blue-500' : 'bg-white border-gray-300 text-gray-900 focus:border-blue-500'}`}
                                            >
                                                <option value="">-- Choose Customer --</option>
                                                {customers.map(c => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    )}

                                    <div className="flex justify-between items-center">
                                        <span className="font-bold text-gray-400">Estimated Total</span>
                                        <span className="text-2xl font-black text-blue-600">{formatMoney(totalAmount)}</span>
                                    </div>

                                    <button
                                        disabled={isSubmitting}
                                        onClick={handleSubmitRequest}
                                        className="w-full flex items-center justify-center gap-3 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50"
                                    >
                                        {isSubmitting ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent animate-spin rounded-full" />
                                        ) : (
                                            <>
                                                Submit Quote Request
                                                <FiArrowRight />
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { 
          background: ${isDark ? '#334155' : '#e2e8f0'}; 
          border-radius: 10px; 
        }
      `}</style>
        </div>
    );
};

export default Catalog;


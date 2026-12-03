import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { srmService } from '../../services/srmService';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiSearch,
    FiPlus,
    FiMinus,
    FiX,
    FiArrowRight,
    FiBox,
    FiTruck,
    FiDollarSign
} from 'react-icons/fi';
import toast from 'react-hot-toast';

interface CatalogItem {
    id: number;
    description: string;
    stock_number: string;
    display_qty: number;
    system_qty: number;
    unit: string;
    category: string;
}

interface OfferItem extends CatalogItem {
    quantity: number;
    price: number;
}

const SupplierCatalog: React.FC = () => {
    const { currentTheme } = useTheme();
    const { currency, formatMoney } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';

    const [items, setItems] = useState<CatalogItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState<OfferItem[]>([]);
    const [showDrawer, setShowDrawer] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [notes, setNotes] = useState('');

    useEffect(() => {
        fetchCatalog();
    }, []);

    const fetchCatalog = async () => {
        setLoading(true);
        try {
            const data = await srmService.getCatalog();
            setItems(Array.isArray(data) ? data : []);
        } catch (err: any) {
            toast.error("Failed to load procurement catalog");
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const filteredItems = useMemo(() => {
        return items.filter(item =>
            (item.description?.toLowerCase() || '').includes(search.toLowerCase()) ||
            (item.stock_number?.toLowerCase() || '').includes(search.toLowerCase()) ||
            (item.category?.toLowerCase() || '').includes(search.toLowerCase())
        );
    }, [items, search]);

    const addToOffer = (item: CatalogItem) => {
        setCart(prev => {
            const existing = prev.find(i => i.id === item.id);
            if (existing) return prev;
            return [...prev, { ...item, quantity: item.display_qty || 1, price: 0 }];
        });
        setShowDrawer(true);
        toast.success(`Position for ${item.description} added to offer`);
    };

    const updateItem = (id: number, field: 'quantity' | 'price', value: number) => {
        setCart(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i));
    };

    const removeFromOffer = (id: number) => {
        setCart(prev => prev.filter(i => i.id !== id));
    };

    const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const handleSubmitOffer = async () => {
        if (cart.length === 0) return;
        const invalid = cart.find(i => i.price <= 0);
        if (invalid) {
            toast.error(`Please provide a price for ${invalid.description}`);
            return;
        }

        setIsSubmitting(true);
        try {
            await srmService.submitRequest({
                items: cart.map(item => ({
                    item_id: item.id,
                    description: item.description,
                    quantity: item.quantity,
                    unit_price: item.price,
                    unit: item.unit
                })),
                notes
            });
            toast.success("Your supply offer has been submitted!");
            setCart([]);
            setNotes('');
            setShowDrawer(false);
        } catch (err: any) {
            toast.error(err.message || "Failed to submit offer");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className={`min-h-screen p-6 relative ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-gray-50'}`}>
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>Procurement Catalog</h1>
                    <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1 font-medium`}>Browse our supply requirements and submit your best quotes.</p>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative flex-1 md:w-80">
                        <FiSearch className={`absolute left-3 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                        <input
                            type="text"
                            placeholder="Search by item or category..."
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
                        className="relative p-4 rounded-2xl bg-orange-600 text-white shadow-lg shadow-orange-500/30 hover:bg-orange-700 transition-all active:scale-95 flex items-center gap-2 font-bold"
                    >
                        <FiTruck className="text-xl" />
                        <span className="hidden md:inline">My Offer</span>
                        {cart.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-white text-orange-600 text-[10px] font-black rounded-full flex items-center justify-center border-2 border-orange-600">
                                {cart.length}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <div key={i} className={`h-64 rounded-[2.5rem] animate-pulse ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`} />
                    ))}
                </div>
            ) : filteredItems.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {filteredItems.map((item, index) => (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.05 }}
                            key={item.id}
                            className={`group relative flex flex-col rounded-[2.5rem] border p-8 transition-all duration-500 hover:shadow-2xl overflow-hidden
                            ${isDark ? 'bg-gray-800/50 border-gray-700/50 hover:border-orange-500/50' : 'bg-white border-gray-100 hover:border-orange-400/30'}`}
                        >
                            <div className="flex justify-between items-start mb-6">
                                <div className={`p-4 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 shadow-lg shadow-orange-500/20 group-hover:rotate-6 transition-transform duration-500`}>
                                    <FiBox className="text-2xl text-white" />
                                </div>
                                <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl ${isDark ? 'bg-slate-900/50 text-slate-400' : 'bg-slate-50 text-slate-400'}`}>
                                    {item.category}
                                </span>
                            </div>

                            <h3 className={`text-xl font-black mb-2 tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.description}</h3>
                            <p className={`text-xs font-bold uppercase tracking-[0.15em] mb-6 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{item.stock_number}</p>

                            <div className="mt-auto grid grid-cols-2 gap-4 pt-6 border-t border-dashed border-slate-700/30">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Available Qty</span>
                                    <span className="text-sm font-black text-orange-500">{item.display_qty} {item.unit}</span>
                                </div>
                                <button
                                    onClick={() => addToOffer(item)}
                                    className={`flex items-center justify-center gap-2 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all
                                    ${isDark ? 'bg-slate-800 text-white hover:bg-orange-600' : 'bg-slate-50 text-slate-600 hover:bg-orange-600 hover:text-white'}`}
                                >
                                    <FiPlus /> Submit Price
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-20 opacity-30">
                    <FiBox className="text-6xl mb-4" />
                    <p className="text-xl font-medium">No procurement items found</p>
                </div>
            )}

            {/* Offer Drawer */}
            <AnimatePresence>
                {showDrawer && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowDrawer(false)}
                            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60]"
                        />
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            className={`fixed top-0 right-0 bottom-0 w-full max-w-lg shadow-2xl z-[70] flex flex-col ${isDark ? 'bg-gray-900' : 'bg-white'}`}
                        >
                            <div className="p-8 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-orange-600 to-rose-600 text-white">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-white/20 rounded-xl"><FiTruck size={24} /></div>
                                    <div>
                                        <h2 className="text-2xl font-black tracking-tight leading-none">Your Supply Offer</h2>
                                        <p className="text-[10px] uppercase font-bold tracking-widest opacity-70 mt-1">Submit your competitive pricing</p>
                                    </div>
                                </div>
                                <button onClick={() => setShowDrawer(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                                    <FiX size={24} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
                                {cart.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center h-full opacity-20 text-center">
                                        <FiTruck size={64} className="mb-6" />
                                        <p className="text-xl font-black uppercase tracking-widest">No Items Selected</p>
                                    </div>
                                ) : (
                                    cart.map(item => (
                                        <div key={item.id} className={`p-6 rounded-[2rem] border-2 group transition-all ${isDark ? 'bg-slate-800/50 border-slate-700/50 hover:border-orange-500/30' : 'bg-slate-50 border-slate-100'}`}>
                                            <div className="flex justify-between items-start mb-6">
                                                <div>
                                                    <h4 className={`font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.description}</h4>
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{item.stock_number}</span>
                                                </div>
                                                <button onClick={() => removeFromOffer(item.id)} className="text-rose-500 p-2 hover:bg-rose-500/10 rounded-xl transition-colors">
                                                    <FiX />
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-2 gap-6">
                                                <div>
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Qty To Supply</label>
                                                    <div className={`flex items-center gap-2 rounded-xl p-1 border ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'}`}>
                                                        <button onClick={() => updateItem(item.id, 'quantity', Math.max(1, item.quantity - 1))} className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-800 text-white' : 'hover:bg-slate-100 text-slate-700'}`}><FiMinus size={14} /></button>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            value={item.quantity}
                                                            onChange={(e) => updateItem(item.id, 'quantity', Math.max(1, parseInt(e.target.value) || 0))}
                                                            className={`w-full text-center font-black text-sm bg-transparent outline-none ${isDark ? 'text-white' : 'text-slate-900'}`}
                                                        />
                                                        <button onClick={() => updateItem(item.id, 'quantity', item.quantity + 1)} className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-800 text-white' : 'hover:bg-slate-100 text-slate-700'}`}><FiPlus size={14} /></button>
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Unit Price ({currency.code})</label>
                                                    <div className="relative">
                                                        <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-500" />
                                                        <input
                                                            type="number"
                                                            value={item.price || ''}
                                                            onChange={(e) => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)}
                                                            className={`w-full pl-9 pr-4 py-2.5 rounded-xl font-black text-sm outline-none border focus:border-orange-500 transition-colors ${
                                                                isDark ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                                                            }`}
                                                            placeholder="0.00"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}

                                {cart.length > 0 && (
                                    <div className="pt-4">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 block">Special Observations / Notes</label>
                                        <textarea
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            className={`w-full p-4 rounded-2xl border text-sm outline-none focus:border-orange-500 transition-colors h-24 resize-none ${
                                                isDark 
                                                    ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500' 
                                                    : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                                            }`}
                                            placeholder="Write any terms or delivery conditions..."
                                        />
                                    </div>
                                )}
                            </div>

                            {cart.length > 0 && (
                                <div className={`p-8 border-t ${isDark ? 'bg-slate-900 border-white/5' : 'bg-slate-50 border-slate-100'}`}>
                                    <div className="flex justify-between items-center mb-8">
                                        <div>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Estimated Net Value</span>
                                            <span className={`text-3xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{formatMoney(totalAmount)}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-[10px] font-bold text-orange-500 uppercase tracking-widest block mb-1">Items To Offer</span>
                                            <span className={`text-xl font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>{cart.length}</span>
                                        </div>
                                    </div>

                                    <button
                                        disabled={isSubmitting}
                                        onClick={handleSubmitOffer}
                                        className="w-full py-5 bg-orange-600 hover:bg-orange-700 text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-2xl shadow-orange-500/30 transition-all active:scale-[0.98] flex items-center justify-center gap-4 disabled:opacity-50"
                                    >
                                        {isSubmitting ? (
                                            <div className="w-6 h-6 border-4 border-white border-t-transparent animate-spin rounded-full" />
                                        ) : (
                                            <>
                                                Submit Final Offer
                                                <FiArrowRight size={20} />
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
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { 
          background: ${isDark ? '#334155' : '#e2e8f0'}; 
          border-radius: 10px; 
        }
      `}</style>
        </div>
    );
};

export default SupplierCatalog;


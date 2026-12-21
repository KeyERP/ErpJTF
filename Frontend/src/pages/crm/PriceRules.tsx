import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { crmService } from '../../services/crmService';
import toast from 'react-hot-toast';

import { 
    FiSearch, 
    FiEye, 
    FiDollarSign, 
    FiPackage, 
    FiSave, 
    FiAlertCircle,
    FiInfo,
    FiGrid
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

const CatalogItemCard: React.FC<{
    item: any;
    isDark: boolean;
    onSave: (data: any) => Promise<void>;
}> = ({ item, isDark, onSave }) => {
    const [localItem, setLocalItem] = useState({ ...item });
    const [isSaving, setIsSaving] = useState(false);
    const [isDirty, setIsDirty] = useState(false);

    const handleChange = (field: string, value: any) => {
        setLocalItem((prev: any) => ({ ...prev, [field]: value }));
        setIsDirty(true);
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await onSave({
                item_id: localItem.item_id,
                is_visible: localItem.is_visible ? 1 : 0,
                show_price: localItem.show_price ? 1 : 0,
                show_qty: localItem.show_qty ? 1 : 0,
                override_price_default: localItem.override_price_default,
                override_qty_default: localItem.override_qty_default,
                display_order: localItem.display_order
            });
            setIsDirty(false);
            toast.success(`${localItem.description} updated`);
        } catch (err: any) {
            toast.error("Failed to update");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <motion.div
            layout
            className={`p-6 rounded-3xl border transition-all ${isDark ? 'bg-gray-800 border-gray-700 hover:border-blue-500/50' : 'bg-white border-gray-100 hover:border-blue-200 shadow-xl shadow-gray-200/50'}`}
        >
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <FiGrid className={`text-xl ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                </div>
                <div className="flex flex-col items-end">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-lg ${isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                        {localItem.stock_number}
                    </span>
                    <div className="mt-2 flex items-center gap-2 text-xs font-semibold">
                        <span className={localItem.is_visible ? 'text-green-500' : 'text-red-500'}>
                            {localItem.is_visible ? 'In Catalog' : 'Hidden'}
                        </span>
                        <div 
                            onClick={() => handleChange('is_visible', !localItem.is_visible)}
                            className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${localItem.is_visible ? 'bg-green-500' : 'bg-gray-400'}`}
                        >
                            <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-all ${localItem.is_visible ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                    </div>
                </div>
            </div>

            <h3 className={`text-lg font-bold leading-tight mb-6 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                {localItem.description}
            </h3>

            <div className="space-y-6">
                {/* Price Section */}
                <div className={`p-4 rounded-2xl ${isDark ? 'bg-gray-900/50' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-3">
                        <label className="flex items-center gap-2 text-sm font-bold opacity-70">
                            <FiEye className="text-blue-500" />
                            Show Price
                        </label>
                        <div 
                            onClick={() => handleChange('show_price', !localItem.show_price)}
                            className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${localItem.show_price ? 'bg-blue-500' : 'bg-gray-400'}`}
                        >
                            <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-all ${localItem.show_price ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                    </div>
                    {localItem.show_price && (
                        <div className="relative mt-2">
                            <FiDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="number"
                                placeholder={`Base: ${localItem.price}`}
                                value={localItem.override_price_default || ''}
                                onChange={(e) => handleChange('override_price_default', e.target.value)}
                                className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm border outline-none
                                    ${isDark ? 'bg-gray-800 border-gray-700 text-white focus:border-blue-500' : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'}`}
                            />
                        </div>
                    )}
                </div>

                {/* Availability Section */}
                <div className={`p-4 rounded-2xl ${isDark ? 'bg-gray-900/50' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-2">
                        <label className="flex items-center gap-2 text-sm font-bold opacity-70">
                            <FiPackage className="text-purple-500" />
                            Show Quantity
                        </label>
                        <div 
                            onClick={() => handleChange('show_qty', !localItem.show_qty)}
                            className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${localItem.show_qty ? 'bg-purple-500' : 'bg-gray-400'}`}
                        >
                            <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-all ${localItem.show_qty ? 'translate-x-5' : 'translate-x-0'}`} />
                        </div>
                    </div>
                    
                    <div className="flex items-center justify-between mb-3 text-[10px] font-bold uppercase tracking-wider opacity-60 px-1">
                        <span>System Stock</span>
                        <span className={localItem.system_qty > 0 ? 'text-green-500' : 'text-red-500'}>
                            {localItem.system_qty || 0} Units
                        </span>
                    </div>

                    {localItem.show_qty && (
                        <div className="relative mt-2">
                            <FiPackage className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="number"
                                placeholder={`Override Quantity`}
                                value={localItem.override_qty_default || ''}
                                onChange={(e) => handleChange('override_qty_default', e.target.value)}
                                className={`w-full pl-10 pr-4 py-2 rounded-xl text-sm border outline-none
                                    ${isDark ? 'bg-gray-800 border-gray-700 text-white focus:border-blue-500' : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500'}`}
                            />
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-6 flex justify-between items-center">
                <div className="flex items-center gap-2 text-xs opacity-50">
                    <FiInfo />
                    Order # {localItem.display_order}
                </div>
                <button
                    disabled={!isDirty || isSaving}
                    onClick={handleSave}
                    className={`flex items-center gap-2 px-6 py-2 rounded-2xl font-bold transition-all
                        ${!isDirty 
                            ? (isDark ? 'bg-gray-700/50 text-gray-500' : 'bg-gray-100 text-gray-400') 
                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95'
                        }`}
                >
                    {isSaving ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full" />
                    ) : (
                        <>
                            <FiSave />
                            Save
                        </>
                    )}
                </button>
            </div>
        </motion.div>
    );
};

const PriceRules: React.FC = () => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await crmService.getCatalog();
            setRows(Array.isArray(data) ? data : []);
        } catch (err: any) {
            toast.error("Failed to fetch catalog data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const filteredRows = useMemo(() => {
        return rows.filter(r => 
            (r.description?.toLowerCase() || '').includes(search.toLowerCase()) ||
            (r.stock_number?.toLowerCase() || '').includes(search.toLowerCase())
        );
    }, [rows, search]);

    const handleUpdate = async (payload: any) => {
        await crmService.updateCatalogItem(payload);
    };

    return (
        <div className={`p-6 min-h-full flex flex-col ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                <div>
                    <h1 className={`text-3xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>Catalog Rules</h1>
                    <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>Customize how products appear to your customers.</p>
                </div>

                <div className="relative w-full md:w-80">
                    <FiSearch className={`absolute left-4 top-1/2 -translate-y-1/2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                    <input
                        type="text"
                        placeholder="Search SKU or Name..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={`w-full pl-12 pr-4 py-3 rounded-2xl border outline-none transition-all
                            ${isDark 
                                ? 'bg-gray-800 border-gray-700 text-white focus:border-blue-500' 
                                : 'bg-white border-gray-200 text-gray-900 focus:border-blue-500 shadow-xl shadow-gray-200/50'
                            }`}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-auto pr-2 custom-scrollbar">
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className={`h-80 rounded-3xl animate-pulse ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`} />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-20">
                        <AnimatePresence>
                            {filteredRows.map(item => (
                                <CatalogItemCard 
                                    key={item.id} 
                                    item={item} 
                                    isDark={isDark} 
                                    onSave={handleUpdate} 
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}

                {!loading && filteredRows.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 opacity-30">
                        <FiAlertCircle size={64} className="mb-4" />
                        <h3 className="text-xl font-bold">No Items Found</h3>
                        <p>Adjust your search to find products.</p>
                    </div>
                )}
            </div>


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

export default PriceRules;


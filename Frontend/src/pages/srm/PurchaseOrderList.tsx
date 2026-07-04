import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { srmService } from '../../services/srmService';
import { motion } from 'framer-motion';
import {
    FiPlus,
    FiSearch,
    FiFileText,
    FiTruck,
    FiCalendar,
    FiEye,
    FiCheckCircle,
    FiClock,
    FiAlertCircle
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const PurchaseOrderList: React.FC = () => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();

    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const data = await srmService.getPurchaseOrders();
            setOrders(data);
        } catch (err) {
            toast.error("Failed to load purchase orders");
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'draft': return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
            case 'sent': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
            case 'approved': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
            case 'received': return 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20';
            case 'cancelled': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
            default: return 'bg-slate-500/10 text-slate-500';
        }
    };

    const filteredOrders = orders.filter(o => 
        o.po_number.toLowerCase().includes(search.toLowerCase()) ||
        o.supplier_name.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className={`min-h-screen p-8 ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black tracking-tight flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-500/20">
                            <FiFileText />
                        </div>
                        Purchase Orders
                    </h1>
                    <p className={`mt-2 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Manage and track procurement orders with suppliers.
                    </p>
                </div>

                <button
                    onClick={() => navigate('/srm/pos/create')}
                    className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-[0.15em] shadow-xl shadow-indigo-500/30 hover:bg-indigo-700 transition-all active:scale-95"
                >
                    <FiPlus size={20} /> New Purchase Order
                </button>
            </div>

            <div className="relative max-w-xl mb-8">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
                <input
                    type="text"
                    placeholder="Search by PO# or Supplier..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className={`w-full pl-12 pr-6 py-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-900 border-slate-800 focus:border-indigo-500' : 'bg-white border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'}`}
                />
            </div>

            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map(i => (
                        <div key={i} className={`h-48 rounded-[2.5rem] animate-pulse ${isDark ? 'bg-slate-900' : 'bg-slate-200'}`} />
                    ))}
                </div>
            ) : filteredOrders.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredOrders.map((order, idx) => (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            key={order.id}
                            className={`group p-8 rounded-[2.5rem] border transition-all duration-300 hover:shadow-2xl ${isDark ? 'bg-slate-900/50 border-slate-800 hover:border-indigo-500/50' : 'bg-white border-slate-100 hover:border-indigo-200 shadow-sm'}`}
                        >
                            <div className="flex justify-between items-start mb-6">
                                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(order.status)}`}>
                                    {order.status}
                                </span>
                                <div className="text-right">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Order Date</span>
                                    <span className="text-xs font-black">{new Date(order.order_date).toLocaleDateString()}</span>
                                </div>
                            </div>

                            <h3 className="text-xl font-black mb-2 flex items-center gap-2 group-hover:text-indigo-500 transition-colors">
                                {order.po_number}
                            </h3>
                            
                            <div className="flex items-center gap-3 mb-6">
                                <div className="p-2 rounded-lg bg-slate-500/10 text-slate-400">
                                    <FiTruck size={14} />
                                </div>
                                <span className="font-bold text-sm truncate">{order.supplier_name}</span>
                            </div>

                            <div className="pt-6 border-t border-dashed border-slate-800/50 flex justify-between items-end">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Total Value</span>
                                    <span className="text-lg font-black text-indigo-400">LKR {order.total_amount.toLocaleString()}</span>
                                </div>
                                <button className={`p-3 rounded-xl transition-all ${isDark ? 'bg-slate-800 text-slate-400 hover:text-white' : 'bg-slate-50 text-slate-400 hover:bg-white hover:shadow-md'}`}>
                                    <FiEye size={18} />
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-32 opacity-20 text-center">
                    <FiFileText size={100} className="mb-6" />
                    <p className="text-3xl font-black uppercase tracking-[0.2em]">No Orders Found</p>
                    <p className="mt-2 font-bold">Start by creating a new purchase order or converting a request.</p>
                </div>
            )}
        </div>
    );
};

export default PurchaseOrderList;


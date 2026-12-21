import React, { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { srmService } from '../../services/srmService';
import { motion } from 'framer-motion';
import {
    FiPackage,
    FiClock,
    FiCheckCircle,
    FiXCircle,
    FiFileText,
    FiCalendar
} from 'react-icons/fi';
import toast from 'react-hot-toast';

const SupplierOffers: React.FC = () => {
    const { currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';

    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRequests();
    }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const data = await srmService.getRequests();
            setRequests(data);
        } catch (err: any) {
            toast.error("Failed to load your requests");
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
            case 'approved': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
            case 'rejected': return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
            case 'converted': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
            default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'pending': return <FiClock />;
            case 'approved': return <FiCheckCircle />;
            case 'rejected': return <FiXCircle />;
            case 'converted': return <FiCheckCircle />;
            default: return <FiFileText />;
        }
    };

    return (
        <div className={`min-h-screen p-6 ${isDark ? 'bg-gray-900' : 'bg-gray-50'}`}>
            <header className="mb-10">
                <h1 className={`text-4xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>My Supply Quotes</h1>
                <p className={`text-sm mt-2 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Track and manage your submitted procurement offers.</p>
            </header>

            {loading ? (
                <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                        <div key={i} className={`h-24 rounded-3xl animate-pulse ${isDark ? 'bg-gray-800' : 'bg-gray-200'}`} />
                    ))}
                </div>
            ) : requests.length > 0 ? (
                <div className="grid grid-cols-1 gap-6">
                    {requests.map((request, index) => (
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            key={request.id}
                            className={`p-6 rounded-[2rem] border transition-all hover:shadow-xl ${isDark ? 'bg-gray-800/40 border-slate-700/50' : 'bg-white border-slate-100 shadow-sm'}`}
                        >
                            <div className="flex flex-col md:flex-row justify-between gap-6">
                                <div className="flex items-start gap-6">
                                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 text-indigo-500`}>
                                        <FiPackage />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-3 mb-1">
                                            <h3 className={`text-lg font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Request {request.request_number}</h3>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5 ${getStatusColor(request.status)}`}>
                                                {getStatusIcon(request.status)}
                                                {request.status}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-4 text-xs font-bold text-slate-500 uppercase tracking-widest">
                                            <span className="flex items-center gap-1"><FiCalendar /> {new Date(request.created_at).toLocaleDateString()}</span>
                                            <span className="flex items-center gap-1"><FiPackage /> {request.items?.length || 0} Items</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-8 px-6 border-l border-dashed border-slate-700/30">
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">Total Valuation</span>
                                        <span className={`text-2xl font-black ${isDark ? 'text-white' : 'text-blue-600'}`}>{formatMoney(request.total_amount)}</span>
                                    </div>
                                    <button className={`p-4 rounded-2xl transition-all active:scale-95 ${isDark ? 'bg-slate-700/50 text-slate-400 hover:text-white' : 'bg-slate-50 text-slate-500 hover:bg-white hover:shadow-md'}`}>
                                        <FiFileText size={20} />
                                    </button>
                                </div>
                            </div>

                            {request.notes && (
                                <div className={`mt-6 p-4 rounded-2xl text-xs font-medium italic ${isDark ? 'bg-slate-900/50 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                                    "{request.notes}"
                                </div>
                            )}

                            <div className="mt-6 flex flex-wrap gap-2">
                                {request.items?.slice(0, 3).map((item: any, idx: number) => (
                                    <span key={idx} className={`px-3 py-1.5 rounded-lg text-[9px] font-black tracking-widest uppercase ${isDark ? 'bg-white/5 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                        {item.description} (x{item.quantity})
                                    </span>
                                ))}
                                {request.items?.length > 3 && (
                                    <span className="px-3 py-1.5 rounded-lg text-[9px] font-black tracking-widest uppercase bg-blue-500/10 text-blue-500">
                                        +{request.items.length - 3} More
                                    </span>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-32 opacity-20 text-center">
                    <FiFileText size={80} className="mb-6" />
                    <p className="text-2xl font-black uppercase tracking-[0.2em]">No Quotes Found</p>
                    <p className="text-sm mt-2">Browse the procurement catalog to start bidding.</p>
                </div>
            )}
        </div>
    );
};

export default SupplierOffers;


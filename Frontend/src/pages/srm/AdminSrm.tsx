import React, { useEffect, useState, useMemo } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { srmService } from '../../services/srmService';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiSearch,
    FiCheck,
    FiX,
    FiEye,
    FiPackage,
    FiTruck,
    FiSettings,
    FiList,
    FiArrowRight,
    FiAlertCircle,
    FiPlus,
    FiChevronRight,
    FiFileText
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const AdminSrm: React.FC = () => {
    const { currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<'catalog' | 'requests' | 'pos'>('catalog');
    const [catalogItems, setCatalogItems] = useState<any[]>([]);
    const [requests, setRequests] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [selectedRequest, setSelectedRequest] = useState<any>(null);
    const [showModal, setShowModal] = useState(false);
    const [processingPo, setProcessingPo] = useState(false);

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'catalog') {
                const data = await srmService.getCatalog();
                setCatalogItems(data);
            } else {
                const data = await srmService.getRequests();
                setRequests(data);
            }
        } catch (err: any) {
            toast.error(`Failed to load ${activeTab}`);
        } finally {
            setLoading(false);
        }
    };

    const toggleVisibility = async (item: any) => {
        try {
            const newVal = item.is_visible === 1 ? 0 : 1;
            await srmService.updateCatalogItem({
                item_id: item.id,
                is_visible: newVal
            });
            setCatalogItems(prev => prev.map(i => i.id === item.id ? { ...i, is_visible: newVal } : i));
            toast.success(`${item.description} visibility updated`);
        } catch (err) {
            toast.error("Failed to update visibility");
        }
    };

    const viewRequestDetails = async (request: any) => {
        try {
            const details = await srmService.getRequestDetails(request.id);
            setSelectedRequest(details);
            setShowModal(true);
        } catch (err) {
            toast.error("Failed to load request details");
        }
    };

    const convertToPO = async (id: number) => {
        setProcessingPo(true);
        try {
            const res = await srmService.convertRequestToPO(id);
            toast.success(`Purchase Order ${res.poNumber} created successfully!`);
            setShowModal(false);
            fetchData(); // Refresh list
        } catch (err: any) {
            toast.error(err.message || "Failed to convert to PO");
        } finally {
            setProcessingPo(false);
        }
    };

    const filteredCatalog = useMemo(() => {
        return catalogItems.filter(i => 
            i.description.toLowerCase().includes(search.toLowerCase()) || 
            i.stock_number.toLowerCase().includes(search.toLowerCase())
        );
    }, [catalogItems, search]);

    return (
        <div className={`min-h-screen p-8 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                <div>
                    <h1 className="text-4xl font-black tracking-tight">SRM Management</h1>
                    <p className={`mt-2 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Manage supplier portal catalog and process procurement requests.
                    </p>
                </div>

                <div className={`flex p-1.5 rounded-2xl ${isDark ? 'bg-slate-800' : 'bg-white shadow-sm border border-slate-200'}`}>
                    <button
                        onClick={() => setActiveTab('catalog')}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${activeTab === 'catalog' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:text-indigo-400'}`}
                    >
                        <FiSettings /> Catalog Control
                    </button>
                    <button
                        onClick={() => setActiveTab('requests')}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all ${activeTab === 'requests' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:text-indigo-400'}`}
                    >
                        <FiList /> Supplier Requests
                    </button>
                    <button
                        onClick={() => navigate('/srm/pos')}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all text-slate-400 hover:text-indigo-400`}
                    >
                        <FiFileText /> Purchase Orders
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            {activeTab === 'catalog' && (
                <div className="relative max-w-xl mb-8">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
                    <input
                        type="text"
                        placeholder="Search stock items..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className={`w-full pl-12 pr-6 py-4 rounded-2xl outline-none border transition-all ${isDark ? 'bg-slate-800 border-slate-700 focus:border-indigo-500' : 'bg-white border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10'}`}
                    />
                </div>
            )}

            {/* Content */}
            <div className="relative">
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className={`h-48 rounded-3xl animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
                        ))}
                    </div>
                ) : activeTab === 'catalog' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filteredCatalog.map((item, idx) => (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                key={item.id}
                                className={`group p-6 rounded-[2rem] border transition-all duration-300 hover:shadow-xl ${isDark ? 'bg-slate-800/50 border-slate-700/50 hover:border-indigo-500/50' : 'bg-white border-slate-100 hover:border-indigo-200'}`}
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <div className={`p-3 rounded-2xl bg-indigo-500/10 text-indigo-500`}>
                                        <FiPackage size={24} />
                                    </div>
                                    <button
                                        onClick={() => toggleVisibility(item)}
                                        className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${item.is_visible === 1 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}
                                    >
                                        {item.is_visible === 1 ? 'Visible' : 'Hidden'}
                                    </button>
                                </div>
                                <h3 className="font-black text-lg mb-1 truncate">{item.description}</h3>
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6">{item.stock_number}</p>
                                
                                <div className="flex items-center justify-between pt-4 border-t border-dashed border-slate-700/30">
                                    <div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase block">System Qty</span>
                                        <span className="font-black text-indigo-400">{item.system_qty}</span>
                                    </div>
                                    <button 
                                        onClick={() => toggleVisibility(item)}
                                        className={`p-2 rounded-xl transition-all ${item.is_visible === 1 ? 'text-rose-500 hover:bg-rose-500/10' : 'text-emerald-500 hover:bg-emerald-500/10'}`}
                                    >
                                        {item.is_visible === 1 ? <FiX size={20} title="Hide from Suppliers" /> : <FiCheck size={20} title="Show to Suppliers" />}
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-[2rem] border border-slate-700/30">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className={`${isDark ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
                                    <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Request #</th>
                                    <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Supplier</th>
                                    <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Date</th>
                                    <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Amount</th>
                                    <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Status</th>
                                    <th className="p-6 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/30">
                                {requests.map((req) => (
                                    <tr key={req.id} className={`transition-colors ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-indigo-50/30'}`}>
                                        <td className="p-6 font-black text-indigo-400">{req.request_number}</td>
                                        <td className="p-6 font-bold">{req.supplier_name}</td>
                                        <td className="p-6 text-sm text-slate-500">{new Date(req.created_at).toLocaleDateString()}</td>
                                        <td className="p-6 font-black">{formatMoney(req.total_amount)}</td>
                                        <td className="p-6">
                                            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                                req.status === 'Converted' ? 'bg-emerald-500/10 text-emerald-500' : 
                                                req.status === 'Pending' ? 'bg-orange-500/10 text-orange-500' : 'bg-slate-500/10 text-slate-400'
                                            }`}>
                                                {req.status}
                                            </span>
                                        </td>
                                        <td className="p-6">
                                            <button 
                                                onClick={() => viewRequestDetails(req)}
                                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600/10 text-indigo-400 rounded-xl font-bold text-xs hover:bg-indigo-600 hover:text-white transition-all"
                                            >
                                                <FiEye /> View Details
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Request Details Modal */}
            <AnimatePresence>
                {showModal && selectedRequest && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowModal(false)}
                            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className={`relative w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-[3rem] shadow-2xl ${isDark ? 'bg-slate-900 border border-slate-700' : 'bg-white'}`}
                        >
                            <div className="p-8 border-b border-slate-700/30 flex justify-between items-center bg-gradient-to-r from-indigo-600 to-blue-600 text-white">
                                <div>
                                    <h2 className="text-3xl font-black tracking-tight">{selectedRequest.request_number}</h2>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70">Supplier Procurement Request</p>
                                </div>
                                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                                    <FiX size={28} />
                                </button>
                            </div>

                            <div className="p-8 overflow-y-auto max-h-[calc(90vh-200px)]">
                                <div className="grid grid-cols-2 gap-10 mb-10">
                                    <div>
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                                            <FiTruck className="text-indigo-500" /> Supplier Information
                                        </h4>
                                        <p className="text-xl font-black">{selectedRequest.supplier_name}</p>
                                        <p className="text-sm text-slate-500 mt-1">Submitted on {new Date(selectedRequest.created_at).toLocaleString()}</p>
                                    </div>
                                    <div>
                                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                                            <FiAlertCircle className="text-indigo-500" /> Request Status
                                        </h4>
                                        <p className="text-xl font-black text-orange-500 uppercase tracking-tight">{selectedRequest.status}</p>
                                        {selectedRequest.notes && (
                                            <p className="text-sm text-slate-500 mt-2 italic">"{selectedRequest.notes}"</p>
                                        )}
                                    </div>
                                </div>

                                <div className="rounded-3xl border border-slate-700/30 overflow-hidden mb-10">
                                    <table className="w-full text-left">
                                        <thead className={isDark ? 'bg-slate-800' : 'bg-slate-50'}>
                                            <tr>
                                                <th className="p-5 text-[10px] font-black uppercase tracking-widest text-slate-500">Item Details</th>
                                                <th className="p-5 text-[10px] font-black uppercase tracking-widest text-slate-500 text-center">Qty</th>
                                                <th className="p-5 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Unit Price</th>
                                                <th className="p-5 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/30">
                                            {selectedRequest.items.map((item: any) => (
                                                <tr key={item.id}>
                                                    <td className="p-5">
                                                        <p className="font-black">{item.description}</p>
                                                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{item.stock_number}</p>
                                                    </td>
                                                    <td className="p-5 text-center font-black">{item.quantity}</td>
                                                    <td className="p-5 text-right font-bold text-slate-400">{item.unit_price.toLocaleString()}</td>
                                                    <td className="p-5 text-right font-black text-indigo-400">{item.total_price.toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className={`p-8 border-t border-slate-700/30 flex justify-between items-center ${isDark ? 'bg-slate-800/50' : 'bg-slate-50'}`}>
                                <div>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Grand Total Value</span>
                                    <span className="text-3xl font-black text-indigo-400">{formatMoney(selectedRequest.total_amount)}</span>
                                </div>
                                {selectedRequest.status === 'Pending' && (
                                    <div className="flex gap-4">
                                        <button 
                                            disabled={processingPo}
                                            onClick={() => convertToPO(selectedRequest.id)}
                                            className="px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black uppercase tracking-[0.15em] shadow-xl shadow-indigo-500/30 transition-all flex items-center gap-3 disabled:opacity-50"
                                        >
                                            {processingPo ? 'Processing...' : (
                                                <>
                                                    Convert to PO
                                                    <FiArrowRight size={20} />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                                {selectedRequest.status === 'Converted' && (
                                    <div className="flex items-center gap-3 text-emerald-500 font-black uppercase tracking-widest">
                                        <FiCheck size={24} /> Already Converted
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AdminSrm;


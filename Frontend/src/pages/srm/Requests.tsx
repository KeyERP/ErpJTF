import React, { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { srmService } from '../../services/srmService';
import { useAuth } from '../../contexts/AuthContext';
import SalesDataTable from '../../components/subcomponents/sales/SalesDataTable';
import {
    FiCheckCircle,
    FiXCircle,
    FiEye,
    FiRepeat,
    FiClock,
    FiCheck,
    FiX,
    FiFileText,
    FiBox,
    FiArrowRight
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const columns = [
    { id: 'request_number', label: 'PR Number', type: 'string' as const },
    { id: 'supplier_name', label: 'Supplier', type: 'string' as const },
    { id: 'status', label: 'Status', type: 'string' as const },
    { id: 'total_amount', label: 'Total Amount', type: 'number' as const, align: 'right' as const },
    { id: 'created_at', label: 'Date', type: 'date' as const },
];

const Requests: React.FC = () => {
    const { currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const { isAdmin } = useAuth();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<any>(null);
    const [showDetail, setShowDetail] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await srmService.getRequests();
            setRows(data);
        } catch (err: any) {
            toast.error("Failed to fetch requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleStatusUpdate = async (id: number, status: string) => {
        try {
            await srmService.updateRequestStatus(id, status);
            toast.success(`Request marked as ${status}`);
            fetchData();
            if (showDetail) setShowDetail(false);
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const handleConvert = async (id: number) => {
        try {
            await srmService.convertRequestToPO(id);
            toast.success("Successfully converted to Purchase Order");
            fetchData();
            if (showDetail) setShowDetail(false);
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const viewDetails = async (request: any) => {
        try {
            const fullData = await srmService.getRequestDetails(request.id);
            setSelectedRequest(fullData);
            setShowDetail(true);
        } catch (err: any) {
            toast.error("Failed to load details");
        }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'Approved': return 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400';
            case 'Rejected': return 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400';
            case 'Converted': return 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400';
            case 'Pending':
            case 'Submitted': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-400';
            default: return 'bg-gray-100 text-gray-700 dark:bg-gray-500/10 dark:text-gray-400';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'Approved': return <FiCheckCircle />;
            case 'Rejected': return <FiXCircle />;
            case 'Converted': return <FiCheckCircle />;
            case 'Pending':
            case 'Submitted': return <FiClock />;
            default: return <FiFileText />;
        }
    };

    return (
        <div className="p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Purchase Requests</h1>
                    <p className={`${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Manage and track your orders.</p>
                </div>
            </div>

            <div className="flex-1 overflow-hidden">
                <SalesDataTable
                    title="Purchase Requests"
                    columns={columns}
                    rows={rows.map(r => ({
                        ...r,
                        org_status: r.status,
                        status: (
                            <span className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold w-fit ${getStatusStyle(r.status)}`}>
                                {getStatusIcon(r.status)}
                                {r.status}
                            </span>
                        )
                    }))}
                    loading={loading}
                    onRefresh={fetchData}
                    renderRowActions={(row) => (
                        <div className="flex gap-2">
                            <button
                                onClick={(e) => { e.stopPropagation(); viewDetails(row); }}
                                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                                title="View Details"
                            >
                                <FiEye className="w-4 h-4" />
                            </button>

                            {isAdmin && (row.org_status === 'Submitted' || row.org_status === 'Pending') && (
                                <>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleStatusUpdate(Number(row.id), 'Approved'); }}
                                        className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-all font-bold text-xs"
                                        title="Approve"
                                    >
                                        <FiCheck className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleStatusUpdate(Number(row.id), 'Rejected'); }}
                                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-all font-bold text-xs"
                                        title="Reject"
                                    >
                                        <FiX className="w-4 h-4" />
                                    </button>
                                </>
                            )}

                            {isAdmin && row.org_status === 'Approved' && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleConvert(Number(row.id)); }}
                                    className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all font-bold text-xs"
                                    title="Convert to Sales Order"
                                >
                                    <FiRepeat className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    )}
                />
            </div>

            {/* Detail Modal */}
            <AnimatePresence>
                {showDetail && selectedRequest && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowDetail(false)}
                            className="absolute inset-0 bg-black/40 backdrop-blur-xl"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0, y: 30 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.95, opacity: 0, y: 30 }}
                            className={`relative w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl transition-all duration-500
                            ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100'}
                            `}
                        >
                            <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                                <div>
                                    <h3 className="text-2xl font-black tracking-tight">Purchase Request</h3>
                                    <p className="opacity-80 text-[11px] font-bold uppercase tracking-[0.2em] mt-1">{selectedRequest.request_number}</p>
                                </div>
                                <button onClick={() => setShowDetail(false)} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all hover:rotate-90">
                                    <FiX size={24} />
                                </button>
                            </div>

                            <div className="p-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                                    <div className={`p-6 rounded-[2rem] border transition-all ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-slate-50 border-slate-100'}`}>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Request Status</p>
                                        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider ${getStatusStyle(selectedRequest.status)}`}>
                                            {getStatusIcon(selectedRequest.status)}
                                            {selectedRequest.status}
                                        </div>
                                    </div>
                                    <div className={`p-6 rounded-[2rem] border transition-all ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-slate-50 border-slate-100'}`}>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total Valuation</p>
                                        <p className={`text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            {formatMoney(selectedRequest.total_amount)}
                                        </p>
                                    </div>
                                </div>

                                <div className="mb-6 flex justify-between items-center">
                                    <h4 className={`text-[11px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Itemized Selection</h4>
                                    <span className={`px-3 py-1 rounded-lg text-[10px] font-bold ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                                        {selectedRequest.items.length} Items Selected
                                    </span>
                                </div>

                                <div className="space-y-3">
                                    {selectedRequest.items.map((item: any, idx: number) => (
                                        <div key={idx} className={`group p-5 rounded-[1.5rem] border flex justify-between items-center transition-all hover:border-blue-500/30
                                        ${isDark ? 'bg-gray-800/30 border-gray-800' : 'bg-white border-slate-100 shadow-sm'}
                                        `}>
                                            <div className="flex gap-4 items-center">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-colors
                                                ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500'}
                                                `}>
                                                    <FiBox />
                                                </div>
                                                <div>
                                                    <p className={`font-black text-sm tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{item.description || `Item #${item.item_id}`}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-slate-500">Qty: {Math.round(item.quantity)}</span>
                                                        <span className="text-[10px] text-slate-400">× {formatMoney(item.final_price || item.quoted_price)}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-black text-blue-600 tracking-tight">{formatMoney(item.quantity * (item.final_price || item.quoted_price))}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="p-8 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row justify-end gap-4 bg-slate-50/50 dark:bg-slate-900/50">
                                {isAdmin && (selectedRequest.status === 'Submitted' || selectedRequest.status === 'Pending') && (
                                    <>
                                        <button
                                            onClick={() => handleStatusUpdate(Number(selectedRequest.id), 'Approved')}
                                            className="px-8 py-4 rounded-[1.25rem] bg-emerald-600 text-white font-black text-xs uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-500/30 transition-all active:scale-95"
                                        >
                                            Approve Request
                                        </button>
                                        <button
                                            onClick={() => handleStatusUpdate(Number(selectedRequest.id), 'Rejected')}
                                            className="px-8 py-4 rounded-[1.25rem] bg-rose-600 text-white font-black text-xs uppercase tracking-widest hover:bg-rose-700 transition-all active:scale-95"
                                        >
                                            Reject
                                        </button>
                                    </>
                                )}
                                {isAdmin && selectedRequest.status === 'Approved' && (
                                    <button
                                        onClick={() => handleConvert(Number(selectedRequest.id))}
                                        className="px-8 py-4 rounded-[1.25rem] bg-blue-600 text-white font-black text-xs uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all active:scale-95 flex items-center gap-2"
                                    >
                                        <FiRepeat />
                                        Generate Sales Order
                                    </button>
                                )}
                                <button
                                    onClick={() => setShowDetail(false)}
                                    className={`px-8 py-4 rounded-[1.25rem] font-black text-xs uppercase tracking-widest transition-all active:scale-95
                                    ${isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}
                                    `}
                                >
                                    Close Window
                                </button>
                            </div>
                        </motion.div>
                    </div>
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

export default Requests;


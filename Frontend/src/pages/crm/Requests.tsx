import React, { useEffect, useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { crmService } from '../../services/crmService';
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
    FiFileText
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const columns = [
    { id: 'request_number', label: 'PR Number', type: 'string' as const },
    { id: 'customer_name', label: 'Customer', type: 'string' as const },
    { id: 'status', label: 'Status', type: 'string' as const },
    { id: 'total_amount', label: 'Total Amount', type: 'number' as const, align: 'right' as const },
    { id: 'created_at', label: 'Date', type: 'date' as const },
];

const Requests: React.FC = () => {
    const { currentTheme } = useTheme();
    const { isAdmin } = useAuth();
    const isDark = currentTheme === 'theme_dark_pro';

    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<any>(null);
    const [showDetail, setShowDetail] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const data = await crmService.getRequests();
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
            await crmService.updateRequestStatus(id, status);
            toast.success(`Request ${status}`);
            fetchData();
            if (showDetail) setShowDetail(false);
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const handleConvert = async (id: number) => {
        try {
            const res = await crmService.convertRequestToOrder(id);
            toast.success(`Converted to Order: ${res.invoiceNumber}`);
            fetchData();
            if (showDetail) setShowDetail(false);
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const viewDetails = async (request: any) => {
        try {
            const fullData = await crmService.getRequestById(request.id);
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
            case 'Submitted': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/10 dark:text-yellow-400';
            default: return 'bg-gray-100 text-gray-700 dark:bg-gray-500/10 dark:text-gray-400';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'Approved': return <FiCheckCircle />;
            case 'Rejected': return <FiXCircle />;
            case 'Converted': return <FiCheckCircle />;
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
                    columns={columns}
                    rows={rows.map(r => ({
                        ...r,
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

                            {isAdmin && row.org_status === 'Submitted' && (
                                <>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleStatusUpdate(row.id, 'Approved'); }}
                                        className="p-2 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-all"
                                        title="Approve"
                                    >
                                        <FiCheck className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleStatusUpdate(row.id, 'Rejected'); }}
                                        className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-all"
                                        title="Reject"
                                    >
                                        <FiX className="w-4 h-4" />
                                    </button>
                                </>
                            )}

                            {isAdmin && row.org_status === 'Approved' && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleConvert(row.id); }}
                                    className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all"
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
                            className="absolute inset-0 bg-black/60 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className={`relative w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white'}`}
                        >
                            <div className="p-6 border-b flex justify-between items-center bg-blue-600 text-white">
                                <div>
                                    <h3 className="text-xl font-bold">Request Details</h3>
                                    <p className="opacity-70 text-sm">{selectedRequest.request_number}</p>
                                </div>
                                <button onClick={() => setShowDetail(false)} className="p-2 hover:bg-white/10 rounded-xl">
                                    <FiX size={24} />
                                </button>
                            </div>

                            <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                <div className="grid grid-cols-2 gap-6 mb-8">
                                    <div className={`p-4 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Status</p>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusStyle(selectedRequest.status)}`}>
                                            {selectedRequest.status}
                                        </span>
                                    </div>
                                    <div className={`p-4 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Total Amount</p>
                                        <p className={`text-xl font-black ${isDark ? 'text-white' : 'text-gray-900'}`}>${parseFloat(selectedRequest.total_amount).toFixed(2)}</p>
                                    </div>
                                </div>

                                <h4 className={`text-sm font-bold uppercase tracking-widest mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Items</h4>
                                <div className="space-y-3">
                                    {selectedRequest.items.map((item: any, idx: number) => (
                                        <div key={idx} className={`p-4 rounded-2xl border flex justify-between items-center ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
                                            <div>
                                                <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.description || `Item #${item.item_id}`}</p>
                                                <p className="text-xs text-gray-500">Qty: {parseFloat(item.quantity).toFixed(0)} × ${parseFloat(item.final_price || item.quoted_price).toFixed(2)}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-bold text-blue-600">${(item.quantity * (item.final_price || item.quoted_price)).toFixed(2)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="p-6 border-t flex justify-end gap-3">
                                {isAdmin && selectedRequest.status === 'Submitted' && (
                                    <>
                                        <button
                                            onClick={() => handleStatusUpdate(Number(selectedRequest.id), 'Approved')}
                                            className="px-6 py-2.5 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 transition-all"
                                        >
                                            Approve Request
                                        </button>
                                        <button
                                            onClick={() => handleStatusUpdate(Number(selectedRequest.id), 'Rejected')}
                                            className="px-6 py-2.5 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 transition-all"
                                        >
                                            Reject
                                        </button>
                                    </>
                                )}
                                {isAdmin && selectedRequest.status === 'Approved' && (
                                    <button
                                        onClick={() => handleConvert(Number(selectedRequest.id))}
                                        className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-all"
                                    >
                                        Convert to Sales Order
                                    </button>
                                )}
                                <button
                                    onClick={() => setShowDetail(false)}
                                    className={`px-6 py-2.5 rounded-xl font-bold ${isDark ? 'bg-gray-800 text-white hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                                >
                                    Close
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

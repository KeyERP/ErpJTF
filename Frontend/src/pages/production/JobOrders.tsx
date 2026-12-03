import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import DocumentViewModal from '../../components/production/DocumentViewModal';

const JobOrders: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [jobOrders, setJobOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [selectedDocId, setSelectedDocId] = useState<number | null>(null);

    const handleViewDocument = (id: number) => {
        setSelectedDocId(id);
        setViewModalOpen(true);
    };

    const fetchJobOrders = async () => {
        try {
            const response = await authenticatedFetch('/api/production/job-orders');
            const data = await response.json();
            setJobOrders(data);
        } catch (error) {
            toast.error("Failed to fetch job orders");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchJobOrders();
    }, []);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1 }
    };

    return (
        <motion.div
            className={`p-6 space-y-6 min-h-screen ${theme.mainBg}`}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <div className="flex justify-between items-center">
                <div>
                    <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
                        Job <span className="text-blue-600 dark:text-blue-400">Orders</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>Record stock items input to the production plant</p>
                </div>
                <button
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20 font-semibold"
                    onClick={() => navigate('/production/job-orders/create')}
                >
                    <FiPlus /> Create New JO
                </button>
            </div>

            <motion.div variants={itemVariants} className={`rounded-2xl border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-sm`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`text-xs uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="px-6 py-4 font-semibold">JO Number</th>
                                <th className="px-6 py-4 font-semibold">Finished Good Item</th>
                                <th className="px-6 py-4 font-semibold">Quantity</th>
                                <th className="px-6 py-4 font-semibold">Weight</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold">Created At</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center">
                                        <div className="flex justify-center flex-col items-center gap-2">
                                            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                            <span className={theme.textSecondary}>Loading Job Orders...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : jobOrders.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-500">No Job Orders found.</td>
                                </tr>
                            ) : (
                                jobOrders.map((jo) => (
                                    <tr key={jo.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer">
                                        <td className="px-6 py-4 font-bold text-blue-600 dark:text-blue-400 group-hover:underline" onClick={() => handleViewDocument(jo.id)}>{jo.jo_number}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{jo.item_name}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{jo.quantity} {jo.uom}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{jo.weight ? `${jo.weight} kg` : '-'}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                jo.status === 'Completed' ? 'bg-green-500/10 text-green-500' :
                                                jo.status === 'In Progress' ? 'bg-blue-500/10 text-blue-500' :
                                                'bg-gray-500/10 text-gray-500'
                                            }`}>
                                                {jo.status}
                                            </span>
                                        </td>
                                        <td className={`px-6 py-4 text-xs ${theme.textSecondary}`}>{new Date(jo.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(`/production/fgrn/create?jo_id=${jo.id}`);
                                                }}
                                                className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs rounded-lg transition-colors inline-flex items-center gap-1"
                                            >
                                                Receive Goods (FGRN) ➔
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </motion.div>

            {viewModalOpen && (
                <DocumentViewModal
                    isOpen={viewModalOpen}
                    onClose={() => setViewModalOpen(false)}
                    documentType="job-orders"
                    documentId={selectedDocId}
                />
            )}
        </motion.div>
    );
};

export default JobOrders;

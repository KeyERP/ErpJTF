import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import DocumentViewModal from '../../components/production/DocumentViewModal';

const FGRN: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [fgrns, setFgrns] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [selectedDocId, setSelectedDocId] = useState<number | null>(null);

    const handleViewDocument = (id: number) => {
        setSelectedDocId(id);
        setViewModalOpen(true);
    };

    const fetchFgrns = async () => {
        try {
            const response = await authenticatedFetch('/api/production/fgrns');
            const data = await response.json();
            setFgrns(data);
        } catch (error) {
            toast.error("Failed to fetch FGRNs");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFgrns();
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
                        Finished Goods <span className="text-green-600 dark:text-green-400">Received (FGRN)</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>Received finished goods (Coil pipes) back into warehouse stock</p>
                </div>
                <button
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors shadow-lg shadow-green-500/20 font-semibold"
                    onClick={() => navigate('/production/fgrn/create')}
                >
                    <FiPlus /> New FGRN
                </button>
            </div>

            <motion.div variants={itemVariants} className={`rounded-2xl border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-sm`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`text-xs uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="px-6 py-4 font-semibold">FGRN Number</th>
                                <th className="px-6 py-4 font-semibold">Internal Issue (IID)</th>
                                <th className="px-6 py-4 font-semibold">Job Order</th>
                                <th className="px-6 py-4 font-semibold">Batch No</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold">Created At</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-10 text-center">
                                        <div className="flex justify-center flex-col items-center gap-2">
                                            <div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                                            <span className={theme.textSecondary}>Loading FGRNs...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : fgrns.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-10 text-center text-gray-500">No FGRNs found.</td>
                                </tr>
                            ) : (
                                fgrns.map((fgrn) => (
                                    <tr key={fgrn.id} className={`hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer`}>
                                        <td className="px-6 py-4 font-bold text-green-600 dark:text-green-400 group-hover:underline" onClick={() => handleViewDocument(fgrn.id)}>{fgrn.fgrn_number}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{fgrn.iid_number || 'N/A'}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{fgrn.jo_number || 'N/A'}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{fgrn.batch_no || '-'}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500`}>
                                                {fgrn.status}
                                            </span>
                                        </td>
                                        <td className={`px-6 py-4 text-xs ${theme.textSecondary}`}>{new Date(fgrn.created_at).toLocaleDateString()}</td>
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
                    documentType="fgrns"
                    documentId={selectedDocId}
                />
            )}
        </motion.div>
    );
};

export default FGRN;

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import DocumentViewModal from '../../components/production/DocumentViewModal';

const InternalIssues: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [selectedDocId, setSelectedDocId] = useState<number | null>(null);

    const handleViewDocument = (id: number) => {
        setSelectedDocId(id);
        setViewModalOpen(true);
    };

    const fetchIssues = async () => {
        try {
            const response = await authenticatedFetch('/api/production/internal-issues');
            const data = await response.json();
            setIssues(data);
        } catch (error) {
            toast.error("Failed to fetch internal issues");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIssues();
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
                        Internal <span className="text-red-600 dark:text-red-400">Issues (IID)</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>Issue materials to production floor</p>
                </div>
                <button
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-500/20 font-semibold"
                    onClick={() => navigate('/production/internal-issues/create')}
                >
                    <FiPlus /> New IID
                </button>
            </div>

            <motion.div variants={itemVariants} className={`rounded-2xl border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-sm`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`text-xs uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="px-6 py-4 font-semibold">IID Number</th>
                                <th className="px-6 py-4 font-semibold">MR Number</th>
                                <th className="px-6 py-4 font-semibold">Job Order</th>
                                <th className="px-6 py-4 font-semibold">Issued To</th>
                                <th className="px-6 py-4 font-semibold">Issued Date</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center">
                                        <div className="flex justify-center flex-col items-center gap-2">
                                            <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                                            <span className={theme.textSecondary}>Loading Internal Issues...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : issues.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-500">No Internal Issues found.</td>
                                </tr>
                            ) : (
                                issues.map((iid) => (
                                    <tr key={iid.id} className={`hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer`}>
                                        <td className="px-6 py-4 font-bold text-red-600 dark:text-red-400 group-hover:underline" onClick={() => handleViewDocument(iid.id)}>{iid.iid_number}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{iid.mr_number || 'N/A'}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{iid.jo_number || 'N/A'}</td>
                                        <td className={`px-6 py-4 ${theme.textPrimary}`}>{iid.issued_to || '-'}</td>
                                        <td className={`px-6 py-4 text-xs ${theme.textSecondary}`}>{iid.issued_date ? new Date(iid.issued_date).toLocaleDateString() : new Date(iid.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500`}>
                                                {iid.status}
                                            </span>
                                        </td>
                                        <td className={`px-6 py-4 text-xs ${theme.textSecondary}`}>{new Date(iid.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(`/production/fgrn/create?iid_id=${iid.id}`);
                                                }}
                                                className="text-red-600 hover:text-red-700 font-bold text-sm flex items-center gap-1 ml-auto"
                                            >
                                                Receive Goods (FGRN)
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
                    documentType="internal-issues"
                    documentId={selectedDocId}
                />
            )}
        </motion.div>
    );
};

export default InternalIssues;


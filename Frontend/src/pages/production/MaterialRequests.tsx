import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import DocumentViewModal from '../../components/production/DocumentViewModal';

const MaterialRequests: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();
    const [mrs, setMrs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewModalOpen, setViewModalOpen] = useState(false);
    const [selectedDocId, setSelectedDocId] = useState<number | null>(null);

    const handleViewDocument = (id: number) => {
        setSelectedDocId(id);
        setViewModalOpen(true);
    };

    const fetchMrs = async () => {
        try {
            const response = await authenticatedFetch('/api/production/material-requests');
            const data = await response.json();
            setMrs(data);
        } catch (error) {
            toast.error("Failed to fetch material requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMrs();
    }, []);

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1 }
    };

    const getForecastRef = (remarks?: string) => {
        if (!remarks) return null;
        const match = remarks.match(/(FCREQ-\d+)/i);
        return match ? match[1] : null;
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
                        Material <span className="text-orange-600 dark:text-orange-400">Requests</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>Request raw materials based on demand forecast requirements</p>
                </div>
                <button
                    className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-xl hover:bg-orange-700 transition-colors shadow-lg shadow-orange-500/20 font-semibold"
                    onClick={() => navigate('/production/material-requests/create')}
                >
                    <FiPlus /> New MR
                </button>
            </div>

            <motion.div variants={itemVariants} className={`rounded-2xl border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-sm`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`text-xs uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="px-6 py-4 font-semibold">MR Number</th>
                                <th className="px-6 py-4 font-semibold">Demand Forecast Ref</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                                <th className="px-6 py-4 font-semibold">Created At</th>
                                <th className="px-6 py-4 font-semibold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center">
                                        <div className="flex justify-center flex-col items-center gap-2">
                                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                                            <span className={theme.textSecondary}>Loading Material Requests...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : mrs.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center text-gray-500">No Material Requests found.</td>
                                </tr>
                            ) : (
                                mrs.map((mr) => {
                                    const forecastRef = getForecastRef(mr.remarks);
                                    return (
                                        <tr key={mr.id} className={`hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer`}>
                                            <td className="px-6 py-4 font-bold text-orange-600 dark:text-orange-400 group-hover:underline" onClick={() => handleViewDocument(mr.id)}>
                                                {mr.mr_number}
                                            </td>
                                            <td className={`px-6 py-4 ${theme.textPrimary}`}>
                                                {mr.jo_number ? (
                                                    <span>{mr.jo_number}</span>
                                                ) : forecastRef ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-800">
                                                        Forecast Ref: {forecastRef}
                                                    </span>
                                                ) : (
                                                    'N/A'
                                                )}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                    mr.status === 'Approved' ? 'bg-green-500/10 text-green-500' :
                                                    mr.status === 'Draft' ? 'bg-gray-500/10 text-gray-500' :
                                                    'bg-blue-500/10 text-blue-500'
                                                }`}>
                                                    {mr.status}
                                                </span>
                                            </td>
                                            <td className={`px-6 py-4 text-xs ${theme.textSecondary}`}>{new Date(mr.created_at).toLocaleDateString()}</td>
                                            <td className="px-6 py-4 text-right">
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`/production/internal-issues/create?mr_id=${mr.id}`);
                                                    }}
                                                    className="px-3 py-1.5 bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 font-bold text-xs rounded-lg transition-colors inline-flex items-center gap-1"
                                                >
                                                    Issue Materials ➔
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </motion.div>

            {viewModalOpen && (
                <DocumentViewModal
                    isOpen={viewModalOpen}
                    onClose={() => setViewModalOpen(false)}
                    documentType="material-requests"
                    documentId={selectedDocId}
                />
            )}
        </motion.div>
    );
};

export default MaterialRequests;

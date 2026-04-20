import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import { FiPlus, FiEye, FiCheckCircle, FiClock, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Issues: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    
    // Pagination State
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0
    });

    const fetchIssues = async (page = 1) => {
        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/inventory/issue?page=${page}&limit=${pagination.limit}`);
            if (res.ok) {
                const result = await res.json();
                // Handling both paginated and non-paginated formats for safety
                if (result.data) {
                    setIssues(result.data);
                    setPagination(result.meta);
                } else {
                    setIssues(Array.isArray(result) ? result : result.data || []);
                }
            }
        } catch (err) {
            toast.error("Failed to fetch issues");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchIssues(pagination.page);
    }, [pagination.page]);

    const getStatusBadge = (status: number) => {
        switch (status) {
            case 1: return <span className="px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"><FiClock /> Draft</span>;
            case 2: return <span className="px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"><FiCheckCircle /> Approved</span>;
            default: return <span className="px-2 py-1 rounded-full text-xs font-bold w-fit bg-gray-50 text-gray-600 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700">Unknown</span>;
        }
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= pagination.totalPages) {
            setPagination(prev => ({ ...prev, page: newPage }));
        }
    };

    const handlePageChange = (newPage: number) => {
        if (newPage >= 1 && newPage <= pagination.totalPages) {
            setPagination(prev => ({ ...prev, page: newPage }));
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>Material Issues (Dispatch)</h1>
                    <p className={isDark ? 'text-gray-400' : 'text-gray-500'}>Track and manage material flow out of warehouses.</p>
                </div>
                <button
                    onClick={() => navigate('/inventory/issues/create')}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 shadow-lg transition-all"
                >
                    <FiPlus /> New Issue
                </button>
            </div>

            <div className={`rounded-xl shadow-md overflow-hidden border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`${isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-50 text-gray-600'} text-sm font-medium uppercase`}>
                            <tr>
                                <th className="px-6 py-4">Issue #</th>
                                <th className="px-6 py-4">Request #</th>
                                <th className="px-6 py-4">Date</th>
                                <th className="px-6 py-4">Transaction Type</th>
                                <th className="px-6 py-4">Location</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-gray-100'}`}>
                            {loading ? (
                                <tr><td colSpan={7} className="px-6 py-10 text-center opacity-50">Loading issues...</td></tr>
                            ) : issues.length === 0 ? (
                                <tr><td colSpan={7} className="px-6 py-10 text-center opacity-50">No material issues found.</td></tr>
                            ) : issues.map((issue) => (
                                <tr key={issue.id} className={`hover:bg-opacity-50 transition-colors ${isDark ? 'hover:bg-gray-800 text-white' : 'hover:bg-gray-50 text-gray-900'}`}>
                                    <td className="px-6 py-4 font-mono font-bold text-blue-500 cursor-pointer">{issue.issue_number}</td>
                                    <td className="px-6 py-4 font-mono">{issue.request_number || '-'}</td>
                                    <td className="px-6 py-4">{new Date(issue.issue_date).toLocaleDateString()}</td>
                                    <td className="px-6 py-4"><span className="uppercase text-xs font-semibold">{issue.issue_type}</span></td>
                                    <td className="px-6 py-4">{issue.warehouse_name || `WH-${issue.warehouse_id}`}</td>
                                    <td className="px-6 py-4">{getStatusBadge(issue.status)}</td>
                                    <td className="px-6 py-4 text-right">
                                        <button
                                            onClick={() => navigate(`/inventory/issues/${issue.id}`)}
                                            className="p-2 text-gray-500 hover:text-blue-500 transition-colors"
                                        >
                                            <FiEye size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {!loading && pagination.totalPages > 1 && (
                    <div className={`px-6 py-4 border-t ${isDark ? 'border-gray-800 bg-gray-900/50' : 'border-gray-100 bg-gray-50/50'} flex items-center justify-between`}>
                        <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            Showing <span className="font-medium">{((pagination.page - 1) * pagination.limit) + 1}</span> to <span className="font-medium">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of <span className="font-medium">{pagination.total}</span> results
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handlePageChange(pagination.page - 1)}
                                disabled={pagination.page === 1}
                                className={`p-2 rounded-lg border transition-all ${isDark ? 'border-gray-700 hover:bg-gray-800 disabled:opacity-20' : 'border-gray-200 hover:bg-white disabled:opacity-50'} disabled:cursor-not-allowed`}
                            >
                                <FiChevronLeft />
                            </button>
                            {[...Array(pagination.totalPages)].map((_, i) => (
                                <button
                                    key={i + 1}
                                    onClick={() => handlePageChange(i + 1)}
                                    className={`w-10 h-10 rounded-lg border text-sm font-medium transition-all ${pagination.page === i + 1 
                                        ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/30' 
                                        : isDark ? 'border-gray-700 hover:bg-gray-800 text-gray-400' : 'border-gray-200 hover:bg-white text-gray-600'}`}
                                >
                                    {i + 1}
                                </button>
                            ))}
                            <button
                                onClick={() => handlePageChange(pagination.page + 1)}
                                disabled={pagination.page === pagination.totalPages}
                                className={`p-2 rounded-lg border transition-all ${isDark ? 'border-gray-700 hover:bg-gray-800 disabled:opacity-20' : 'border-gray-200 hover:bg-white disabled:opacity-50'} disabled:cursor-not-allowed`}
                            >
                                <FiChevronRight />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Issues;

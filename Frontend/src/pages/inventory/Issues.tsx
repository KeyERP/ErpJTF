import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import { FiPlus, FiEye, FiCheckCircle, FiClock } from 'react-icons/fi';
import toast from 'react-hot-toast';

const Issues: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();
    const [issues, setIssues] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchIssues = async () => {
            try {
                const res = await authenticatedFetch('/api/inventory/issue');
                if (res.ok) {
                    const data = await res.json();
                    setIssues(Array.isArray(data) ? data : data.data || []);
                }
            } catch (err) {
                toast.error("Failed to fetch issues");
            } finally {
                setLoading(false);
            }
        };
        fetchIssues();
    }, []);

    const getStatusBadge = (status: number) => {
        switch (status) {
            case 1: return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs flex items-center gap-1 w-fit"><FiClock /> Draft</span>;
            case 2: return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs flex items-center gap-1 w-fit"><FiCheckCircle /> Approved</span>;
            default: return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs w-fit">Unknown</span>;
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
                            <tr><td colSpan={6} className="px-6 py-10 text-center opacity-50">Loading issues...</td></tr>
                        ) : issues.length === 0 ? (
                            <tr><td colSpan={6} className="px-6 py-10 text-center opacity-50">No material issues found.</td></tr>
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
        </div>
    );
};

export default Issues;

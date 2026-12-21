import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import { FiArrowLeft, FiPrinter, FiCheck, FiClock, FiCheckCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

const IssueDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [issue, setIssue] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [approving, setApproving] = useState(false);

    useEffect(() => {
        const fetchIssue = async () => {
            try {
                const res = await authenticatedFetch(`/api/inventory/issue/${id}`);
                if (res.ok) {
                    const data = await res.json();
                    setIssue(data);
                } else {
                    toast.error("Failed to load issue details");
                    navigate('/inventory/issues');
                }
            } catch (err) {
                toast.error("Network error loading issue");
                navigate('/inventory/issues');
            } finally {
                setLoading(false);
            }
        };
        fetchIssue();
    }, [id, navigate]);

    const handleApprove = async () => {
        setApproving(true);
        try {
            const res = await authenticatedFetch(`/api/inventory/issue/${id}/approve`, {
                method: 'POST'
            });
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || "Failed to approve stock movement");
            }
            toast.success("Material Issue Approved Successfully!");
            // Refresh
            setIssue({ ...issue, status: 2 });
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setApproving(false);
        }
    };

    if (loading) {
        return <div className={`min-h-screen p-6 ${theme.mainBg} flex justify-center items-center`}><div className="animate-pulse">Loading...</div></div>;
    }

    if (!issue) return null;

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/inventory/issues')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className={`text-2xl font-bold ${theme.headingText}`}>Issue Details: {issue.issue_number}</h1>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {new Date(issue.issue_date).toLocaleDateString()} | {issue.issue_type}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => window.print()} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all font-medium border ${isDark ? 'bg-gray-800 border-gray-700 text-white hover:bg-gray-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                        <FiPrinter size={18} /> Print
                    </button>
                    {issue.status === 1 && (
                        <button 
                            onClick={handleApprove} 
                            disabled={approving} 
                            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all font-bold shadow-lg shadow-blue-900/20"
                        >
                            <FiCheck size={18} /> {approving ? 'Approving...' : 'APPROVE & POST'}
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className={`p-6 rounded-xl shadow-md border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <h3 className={`text-xs font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>General Info</h3>
                    <div className="space-y-3">
                        <div>
                            <p className={`text-[10px] uppercase font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Status</p>
                            <p className="font-medium">
                                {issue.status === 1 ? <span className="text-yellow-600 flex items-center gap-1"><FiClock/> Draft</span> : <span className="text-emerald-500 flex items-center gap-1"><FiCheckCircle/> Approved</span>}
                            </p>
                        </div>
                        <div>
                            <p className={`text-[10px] uppercase font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Warehouse</p>
                            <p className={`font-medium ${theme.textPrimary}`}>{issue.warehouse_name || `WH-${issue.warehouse_id}`}</p>
                        </div>
                    </div>
                </div>

                <div className={`p-6 rounded-xl shadow-md border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'} md:col-span-2`}>
                    <h3 className={`text-xs font-bold uppercase tracking-wider mb-4 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Items List</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className={`${isDark ? 'text-gray-500 border-gray-800' : 'text-gray-400 border-gray-100'} text-xs uppercase font-bold border-b`}>
                                <tr>
                                    <th className="py-2">Item</th>
                                    <th className="py-2 text-right">Qty</th>
                                    <th className="py-2 pl-4">Location</th>
                                    <th className="py-2">Lot/Serial</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-gray-100'}`}>
                                {issue.items && issue.items.length > 0 ? issue.items.map((item: any, idx: number) => (
                                    <tr key={idx} className={`${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                        <td className="py-3 font-medium">{item.item_name}</td>
                                        <td className="py-3 text-right font-bold text-blue-500">{item.quantity} {item.uom}</td>
                                        <td className="py-3 pl-4">{item.location_id || 'N/A'}</td>
                                        <td className="py-3 text-sm">
                                            {item.lot_number && <div className="font-mono">Lot: {item.lot_number}</div>}
                                            {item.serial_number && <div className="font-mono opacity-70">SN: {item.serial_number}</div>}
                                            {!item.lot_number && !item.serial_number && <span className="opacity-50">-</span>}
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={4} className="py-4 text-center opacity-50">No items on this issue</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IssueDetail;


import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiTruck, FiPlus, FiArrowRight, FiInfo, FiBox, FiDollarSign } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';

const DistributionDashboard: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();

    const [distributors, setDistributors] = useState<any[]>([]);
    const [issues, setIssues] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const [distRes, issueRes] = await Promise.all([
                    authenticatedFetch('/api/distribution/distributors'),
                    authenticatedFetch('/api/distribution/issues')
                ]);
                
                if (distRes.ok) {
                    const distData = await distRes.json();
                    setDistributors(distData.data || []);
                }
                
                if (issueRes.ok) {
                    const issueData = await issueRes.json();
                    setIssues(issueData.data || []);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };
        loadDashboard();
    }, []);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-10 animate-in fade-in duration-1000 max-w-7xl mx-auto">
            {/* Header Section */}
            <div className={`p-8 rounded-[40px] border ${theme.cardBg} ${theme.borderColor} flex flex-col lg:flex-row gap-8 items-start lg:items-center justify-between shadow-2xl shadow-black/5`}>
                <div className="flex items-center gap-6">
                    <div className={`p-5 rounded-[24px] ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'} shadow-inner`}>
                        <FiTruck size={32} />
                    </div>
                    <div>
                        <h2 className={`text-3xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Distribution Management</h2>
                        <p className={`text-sm ${theme.textSecondary} font-bold opacity-60`}>Secondary sales tracking & distributor logistics</p>
                    </div>
                </div>
                <div className="flex gap-4 w-full lg:w-auto">
                    <button 
                        onClick={() => navigate('/distribution/transfer')}
                        className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest border-2 transition-all active:scale-95 ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-gray-100 hover:bg-gray-50 text-gray-700 shadow-xl'}`}
                    >
                        Transfer Stock
                    </button>
                    <button 
                        onClick={() => navigate('/distribution/issue')}
                        className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest bg-blue-600 text-white hover:bg-blue-700 shadow-2xl shadow-blue-500/40 transition-all active:scale-95"
                    >
                        <FiPlus /> New Issuance
                    </button>
                </div>
            </div>

            {/* Tactical Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                    { label: 'Active Distributors', val: distributors.length.toString(), icon: FiTruck, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                    { label: 'Secondary Transactions', val: issues.length.toString(), icon: FiBox, color: 'text-orange-500', bg: 'bg-orange-500/10' },
                    { label: 'Secondary Revenue', val: `Rs ${issues.reduce((acc, curr) => acc + Number(curr.total_amount || 0), 0).toLocaleString()}`, icon: FiDollarSign, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                ].map((stat, i) => (
                    <div key={i} className={`p-8 rounded-[32px] ${theme.cardBg} border ${theme.borderColor} shadow-xl relative overflow-hidden group hover:scale-[1.05] transition-all duration-500`}>
                        <div className={`absolute -right-4 -top-4 opacity-5 ${stat.color} group-hover:scale-150 transition-transform duration-700`}>
                            <stat.icon size={120} />
                        </div>
                        <div className="relative z-10">
                            <div className={`${stat.bg} ${stat.color} p-3 rounded-2xl w-fit mb-6 shadow-sm`}>
                                <stat.icon size={28} />
                            </div>
                            <p className={`text-[10px] font-black uppercase tracking-widest opacity-60 ${theme.textSecondary}`}>{stat.label}</p>
                            <h3 className={`text-4xl font-black mt-1 tracking-tighter ${theme.textPrimary}`}>{stat.val}</h3>
                        </div>
                    </div>
                ))}
            </div>

            {/* Distributor List */}
            <div className={`rounded-[40px] border ${theme.borderColor} overflow-hidden shadow-2xl shadow-black/10 ${theme.cardBg}`}>
                <div className="p-8 border-b border-inherit bg-slate-500/5 flex items-center justify-between">
                    <div>
                        <h3 className={`text-2xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Partner Network</h3>
                        <p className={`text-xs ${theme.textSecondary} font-bold opacity-50`}>Status overview of assigned external distributors</p>
                    </div>
                </div>

                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                    {distributors.length === 0 ? (
                        <div className="col-span-2 py-20 text-center opacity-40">
                             <FiInfo size={48} className="mx-auto mb-4" />
                             <p className="font-black uppercase tracking-widest">No distributors found</p>
                             <p className="text-xs mt-2">Assign a customer as a distributor to begin tracking shipments.</p>
                        </div>
                    ) : (
                        distributors.map((dist, i) => (
                            <div key={i} className={`p-6 rounded-3xl border ${theme.borderColor} bg-slate-500/5 hover:bg-blue-500/5 transition-all group cursor-pointer`}>
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <h4 className={`text-lg font-black tracking-tighter ${theme.textPrimary}`}>{dist.customer_name}</h4>
                                        <p className="text-[10px] font-bold opacity-50 uppercase tracking-widest">{dist.customer_code || 'No Code'}</p>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[9px] font-black uppercase tracking-widest">
                                        Active
                                    </span>
                                </div>
                                
                                <div className="flex items-center gap-4 mt-6">
                                    <div className="flex-1">
                                        <p className="text-[9px] font-black opacity-40 uppercase mb-1">Virtual Warehouse</p>
                                        <p className={`text-sm font-bold ${theme.textPrimary}`}>WH-ID: {dist.virtual_warehouse_id}</p>
                                    </div>
                                    <div className={`p-3 rounded-xl bg-slate-500/10 ${theme.textSecondary} group-hover:bg-blue-600 group-hover:text-white transition-all`}>
                                        <FiArrowRight size={20} />
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Recent Issues / Secondary Sales History */}
            <div className={`rounded-[40px] border ${theme.borderColor} overflow-hidden shadow-2xl shadow-black/10 ${theme.cardBg}`}>
                <div className="p-8 border-b border-inherit bg-slate-500/5">
                    <h3 className={`text-2xl font-black tracking-tighter uppercase ${theme.textPrimary}`}>Recent Secondary Sales</h3>
                    <p className={`text-xs ${theme.textSecondary} font-bold opacity-50`}>Tracking of goods issued by distributors to end-customers</p>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`${isDark ? 'bg-slate-900' : 'bg-gray-50'} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Issue No</th>
                                <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Distributor</th>
                                <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Customer</th>
                                <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60">Date</th>
                                <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60 text-right">Amount</th>
                                <th className="p-6 text-[10px] font-black uppercase tracking-widest opacity-60 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-inherit">
                            {issues.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="p-20 text-center opacity-40">
                                        <p className="font-black uppercase tracking-widest">No issues recorded yet</p>
                                    </td>
                                </tr>
                            ) : (
                                issues.map((issue, idx) => (
                                    <tr key={idx} className="hover:bg-blue-500/5 transition-all">
                                        <td className={`p-6 font-black ${theme.textPrimary}`}>{issue.issue_number}</td>
                                        <td className={`p-6 text-sm font-bold ${theme.textSecondary}`}>{issue.distributor_name}</td>
                                        <td className={`p-6 text-sm font-bold ${theme.textSecondary}`}>{issue.end_customer_name || 'Generic'}</td>
                                        <td className={`p-6 text-sm font-medium ${theme.textSecondary}`}>{new Date(issue.issue_date).toLocaleDateString()}</td>
                                        <td className={`p-6 text-right font-black ${theme.textPrimary}`}>Rs {Number(issue.total_amount || 0).toLocaleString()}</td>
                                        <td className="p-6 text-center">
                                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                                                issue.status === 3 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'
                                            }`}>
                                                {issue.status === 3 ? 'Invoiced' : 'Pending'}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DistributionDashboard;


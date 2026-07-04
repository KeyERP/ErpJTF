import React, { useState, useEffect } from 'react';
import { useTheme } from '../../contexts/ThemeContext';
import { demandForecastService } from '../../services/demandForecastService';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  FileText, 
  ChevronRight,
  Package,
  ArrowRight,
  ShieldCheck,
  ShoppingCart,
  Factory
} from 'lucide-react';
import toast from 'react-hot-toast';

const ForecastApprovals: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [requests, setRequests] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<any>(null);

    const fetchPendingRequests = async () => {
        setIsLoading(true);
        try {
            const res = await demandForecastService.getRequests();
            if (res.success) {
                // Filter only pending ones for this page
                setRequests(res.data.filter((r: any) => r.status === 'Pending'));
            }
        } catch (error) {
            toast.error("Failed to load pending requests");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPendingRequests();
    }, []);

    const handleApprove = async (requestId: number, type: 'Raw Material' | 'Procurement') => {
        setIsLoading(true);
        try {
            const res = await demandForecastService.approveRequest(requestId, type);
            if (res.success) {
                toast.success(`Request approved as ${type}`);
                fetchPendingRequests();
                setSelectedRequest(null);
            } else {
                toast.error(res.message || "Failed to approve request");
            }
        } catch (error) {
            toast.error("Error during approval process");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={`p-6 min-h-screen ${theme.mainBg} ${theme.textPrimary}`}>
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight">Forecast Approvals</h1>
                <p className="opacity-70 mt-1 text-sm">Process pending forecast requests and route them to Production or Procurement.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* List of Pending Requests */}
                <div className="lg:col-span-1 space-y-4">
                    <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
                        <Clock size={20} className="text-amber-500" />
                        Pending Queue ({requests.length})
                    </h2>
                    
                    {isLoading && requests.length === 0 ? (
                        <div className="animate-pulse space-y-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className={`h-24 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-slate-100'}`}></div>
                            ))}
                        </div>
                    ) : requests.length > 0 ? (
                        requests.map(req => (
                            <div 
                                key={req.id}
                                onClick={() => setSelectedRequest(req)}
                                className={`p-5 rounded-2xl border cursor-pointer transition-all duration-200 group relative ${
                                    selectedRequest?.id === req.id 
                                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg ring-4 ring-indigo-500/10' 
                                    : `${isDark ? 'bg-gray-800 border-gray-700 hover:border-gray-600' : 'bg-white border-slate-200 hover:border-indigo-300 shadow-sm'}`
                                }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-sm tracking-wide">{req.request_number}</span>
                                    <ChevronRight size={16} className={`${selectedRequest?.id === req.id ? 'translate-x-1' : 'opacity-0 group-hover:opacity-100 transition-all'}`} />
                                </div>
                                <div className={`text-sm ${selectedRequest?.id === req.id ? 'text-indigo-100' : 'opacity-70'}`}>
                                    {req.user_name}
                                </div>
                                <div className="mt-4 flex items-center gap-2 text-xs font-medium uppercase tracking-tighter opacity-60">
                                    <FileText size={12} />
                                    {new Date(req.created_at).toLocaleDateString()}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className={`p-12 text-center rounded-2xl border border-dashed ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-slate-50 border-slate-200'}`}>
                            <ShieldCheck className="mx-auto mb-2 opacity-20" size={48} />
                            <p className="opacity-40 text-sm">No requests pending approval.</p>
                        </div>
                    )}
                </div>

                {/* Detail & Action View */}
                <div className="lg:col-span-2">
                    {selectedRequest ? (
                        <div className={`rounded-3xl border animate-in zoom-in-95 duration-300 overflow-hidden ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-slate-200 shadow-xl'}`}>
                            {/* Detail Header */}
                            <div className="p-8 border-b border-slate-100/10 bg-gradient-to-br from-indigo-600 to-violet-700 text-white">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <div className="text-xs uppercase tracking-[0.2em] font-black opacity-60 mb-1">Processing Request</div>
                                        <h3 className="text-3xl font-black">{selectedRequest.request_number}</h3>
                                    </div>
                                    <span className="bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest border border-white/20">
                                        Pending Approval
                                    </span>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-8">
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold uppercase opacity-50">Requested By</div>
                                        <div className="font-semibold flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                                                {selectedRequest.user_name[0]}
                                            </div>
                                            {selectedRequest.user_name}
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold uppercase opacity-50">Submission Date</div>
                                        <div className="font-semibold text-sm">
                                            {new Date(selectedRequest.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="p-8 space-y-8">
                                {/* Justification Section */}
                                <div className={`p-5 rounded-2xl border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-slate-50 border-slate-100'}`}>
                                    <div className="text-[10px] font-black uppercase text-indigo-500 mb-2 tracking-widest">Justification / Reason</div>
                                    <p className="text-sm leading-relaxed font-medium">
                                        {selectedRequest.justification || "No justification provided."}
                                    </p>
                                    {selectedRequest.notes && (
                                        <div className="mt-4 pt-4 border-t border-slate-200/10">
                                            <div className="text-[10px] font-black uppercase text-slate-400 mb-1 tracking-widest">Planner Notes</div>
                                            <p className="text-xs italic opacity-70">"{selectedRequest.notes}"</p>
                                        </div>
                                    )}
                                </div>

                                {/* Items Placeholder - Normally we'd fetch items here, but for brevity using Header info */}
                                <div>
                                    <div className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest flex items-center gap-2">
                                        <Package size={14} />
                                        Resource Allocation Decision
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <button 
                                            onClick={() => handleApprove(selectedRequest.id, 'Raw Material')}
                                            disabled={isLoading}
                                            className={`p-6 rounded-3xl border-2 transition-all group relative overflow-hidden flex flex-col items-center text-center gap-4 ${
                                                isDark 
                                                ? 'bg-gray-900/50 border-gray-700 hover:border-emerald-500/50 hover:bg-emerald-500/5' 
                                                : 'bg-white border-slate-100 hover:border-emerald-500/50 hover:bg-emerald-50 shadow-sm'
                                            }`}
                                        >
                                            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                                <Factory size={28} />
                                            </div>
                                            <div>
                                                <div className="font-black text-lg">Production Track</div>
                                                <div className="text-xs opacity-50 mt-1 px-4">Generate a Material Request for internal production.</div>
                                            </div>
                                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <CheckCircle className="text-emerald-500" size={20} />
                                            </div>
                                        </button>

                                        <button 
                                            onClick={() => handleApprove(selectedRequest.id, 'Procurement')}
                                            disabled={isLoading}
                                            className={`p-6 rounded-3xl border-2 transition-all group relative overflow-hidden flex flex-col items-center text-center gap-4 ${
                                                isDark 
                                                ? 'bg-gray-900/50 border-gray-700 hover:border-blue-500/50 hover:bg-blue-500/5' 
                                                : 'bg-white border-slate-100 hover:border-blue-500/50 hover:bg-blue-50 shadow-sm'
                                            }`}
                                        >
                                            <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                                <ShoppingCart size={28} />
                                            </div>
                                            <div>
                                                <div className="font-black text-lg">Procurement Track</div>
                                                <div className="text-xs opacity-50 mt-1 px-4">Generate an SRM request for external purchasing.</div>
                                            </div>
                                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <CheckCircle className="text-blue-500" size={20} />
                                            </div>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className={`h-full flex flex-col items-center justify-center p-12 rounded-3xl border border-dashed ${isDark ? 'bg-gray-800/30 border-gray-700' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-6">
                                <ArrowRight className="text-slate-300" size={32} />
                            </div>
                            <h3 className="text-xl font-bold opacity-40">Select a request from the queue to process</h3>
                            <p className="text-sm opacity-30 mt-2">Pick a pending forecast request to review and approve.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ForecastApprovals;


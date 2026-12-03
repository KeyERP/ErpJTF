import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { demandForecastService } from '../../services/demandForecastService';
import { 
  CheckCircle, 
  Clock, 
  FileText, 
  ChevronRight,
  Package,
  ArrowRight,
  ShieldCheck,
  ShoppingCart,
  Factory,
  Check,
  ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

const ForecastApprovals: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [allRequests, setAllRequests] = useState<any[]>([]);
    const [filterTab, setFilterTab] = useState<'pending' | 'approved' | 'all'>('pending');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState<any>(null);
    const [requestDetails, setRequestDetails] = useState<any>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    const fetchRequests = async () => {
        setIsLoading(true);
        try {
            const res = await demandForecastService.getRequests();
            if (res.success) {
                const list = res.data || [];
                setAllRequests(list);
            }
        } catch (error) {
            toast.error("Failed to load forecast requests");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const pendingRequests = allRequests.filter(r => r.status === 'Pending');
    const approvedRequests = allRequests.filter(r => r.status === 'Approved');
    const displayedRequests = filterTab === 'pending'
        ? pendingRequests
        : filterTab === 'approved'
            ? approvedRequests
            : allRequests;

    const handleSelectRequest = async (req: any) => {
        setSelectedRequest(req);
        setLoadingDetails(true);
        try {
            const res = await demandForecastService.getRequestById(req.id);
            if (res.success && res.data) {
                setRequestDetails(res.data);
            } else {
                setRequestDetails(req);
            }
        } catch (err) {
            setRequestDetails(req);
        } finally {
            setLoadingDetails(false);
        }
    };

    const handleApprove = async (requestId: number, type: 'Raw Material' | 'Procurement') => {
        setIsLoading(true);
        try {
            const res = await demandForecastService.approveRequest(requestId, type);
            if (res.success) {
                toast.success(`Request approved as ${type}`);
                await fetchRequests();
                setSelectedRequest(null);
                setRequestDetails(null);

                // Navigate directly to destination page with forecast parameters
                if (type === 'Raw Material') {
                    navigate(`/production/material-requests/create?forecast_id=${requestId}`);
                } else {
                    navigate(`/srm/pos/create?forecast_id=${requestId}&srm_id=${res.linkedId || ''}`);
                }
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
                {/* List of Requests Column */}
                <div className="lg:col-span-1 space-y-4">
                    {/* Tab Navigation */}
                    <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-200/60 dark:bg-gray-800 border border-slate-200 dark:border-gray-700">
                        <button
                            type="button"
                            onClick={() => {
                                setFilterTab('pending');
                                setSelectedRequest(null);
                                setRequestDetails(null);
                            }}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                filterTab === 'pending'
                                    ? 'bg-white dark:bg-gray-900 text-indigo-600 dark:text-indigo-400 shadow-md'
                                    : 'opacity-70 hover:opacity-100 text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            Pending ({pendingRequests.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setFilterTab('approved');
                                setSelectedRequest(null);
                                setRequestDetails(null);
                            }}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                filterTab === 'approved'
                                    ? 'bg-white dark:bg-gray-900 text-emerald-600 dark:text-emerald-400 shadow-md'
                                    : 'opacity-70 hover:opacity-100 text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            Approved ({approvedRequests.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setFilterTab('all');
                                setSelectedRequest(null);
                                setRequestDetails(null);
                            }}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                filterTab === 'all'
                                    ? 'bg-white dark:bg-gray-900 text-slate-900 dark:text-white shadow-md'
                                    : 'opacity-70 hover:opacity-100 text-slate-700 dark:text-slate-300'
                            }`}
                        >
                            All ({allRequests.length})
                        </button>
                    </div>

                    <h2 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2 mb-2">
                        {filterTab === 'pending' ? (
                            <>
                                <Clock size={16} className="text-amber-500" />
                                Pending Queue ({pendingRequests.length})
                            </>
                        ) : filterTab === 'approved' ? (
                            <>
                                <CheckCircle size={16} className="text-emerald-500" />
                                Approved Forecasts ({approvedRequests.length})
                            </>
                        ) : (
                            <>
                                <FileText size={16} className="text-indigo-500" />
                                All Forecast Requests ({allRequests.length})
                            </>
                        )}
                    </h2>
                    
                    {isLoading && displayedRequests.length === 0 ? (
                        <div className="animate-pulse space-y-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className={`h-24 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-slate-100'}`}></div>
                            ))}
                        </div>
                    ) : displayedRequests.length > 0 ? (
                        displayedRequests.map(req => {
                            const isSelected = selectedRequest?.id === req.id;
                            const isApproved = req.status === 'Approved';
                            return (
                                <div 
                                    key={req.id}
                                    onClick={() => handleSelectRequest(req)}
                                    className={`p-5 rounded-2xl border cursor-pointer transition-all duration-200 group relative ${
                                        isSelected 
                                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg ring-4 ring-indigo-500/10' 
                                        : `${isDark ? 'bg-gray-800 border-gray-700 hover:border-gray-600' : 'bg-white border-slate-200 hover:border-indigo-300 shadow-sm'}`
                                    }`}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm tracking-wide">{req.request_number}</span>
                                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                                                isSelected 
                                                    ? 'bg-white/20 text-white' 
                                                    : isApproved 
                                                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                                                        : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                            }`}>
                                                {req.status}
                                            </span>
                                        </div>
                                        <ChevronRight size={16} className={`${isSelected ? 'translate-x-1' : 'opacity-0 group-hover:opacity-100 transition-all'}`} />
                                    </div>
                                    <div className={`text-sm ${isSelected ? 'text-indigo-100' : 'opacity-70'}`}>
                                        {req.user_name || 'Forecast Planner'}
                                    </div>

                                    {/* Tracking Tag */}
                                    {req.approved_request_type && (
                                        <div className="mt-2">
                                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold ${
                                                isSelected 
                                                    ? 'bg-white/20 text-white' 
                                                    : req.approved_request_type === 'Procurement' 
                                                        ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' 
                                                        : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                            }`}>
                                                {req.approved_request_type === 'Procurement' ? <ShoppingCart size={10} /> : <Factory size={10} />}
                                                {req.approved_request_type} Track
                                            </span>
                                        </div>
                                    )}

                                    <div className="mt-3 flex items-center gap-2 text-xs font-medium uppercase tracking-tighter opacity-60">
                                        <FileText size={12} />
                                        {new Date(req.created_at).toLocaleDateString()}
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className={`p-12 text-center rounded-2xl border border-dashed ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-slate-50 border-slate-200'}`}>
                            <ShieldCheck className="mx-auto mb-2 opacity-20" size={48} />
                            <p className="opacity-40 text-sm font-semibold">
                                {filterTab === 'pending' ? 'No pending requests in queue.' : 'No records found.'}
                            </p>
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
                                        <div className="text-xs uppercase tracking-[0.2em] font-black opacity-60 mb-1">
                                            {selectedRequest.status === 'Approved' ? 'Approved Request' : 'Processing Request'}
                                        </div>
                                        <h3 className="text-3xl font-black">{selectedRequest.request_number}</h3>
                                    </div>
                                    <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border ${
                                        selectedRequest.status === 'Approved'
                                            ? 'bg-emerald-500 text-white border-emerald-400'
                                            : 'bg-white/20 backdrop-blur-md text-white border-white/20'
                                    }`}>
                                        {selectedRequest.status === 'Approved' ? 'Approved' : 'Pending Approval'}
                                    </span>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-8">
                                    <div className="space-y-1">
                                        <div className="text-[10px] font-bold uppercase opacity-50">Requested By</div>
                                        <div className="font-semibold flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                                                {selectedRequest.user_name?.[0] || 'U'}
                                            </div>
                                            {selectedRequest.user_name || 'Forecast Planner'}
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

                                {/* Items Table */}
                                <div>
                                    <div className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest flex items-center gap-2">
                                        <Package size={14} />
                                        Requested Items List
                                    </div>

                                    {loadingDetails ? (
                                        <div className="py-6 text-center text-sm opacity-50">Loading requested items...</div>
                                    ) : requestDetails?.items && requestDetails.items.length > 0 ? (
                                        <div className={`rounded-2xl border overflow-hidden ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-slate-50 border-slate-200'}`}>
                                            <table className="w-full text-left text-xs">
                                                <thead>
                                                    <tr className={`border-b font-bold uppercase ${isDark ? 'border-gray-700 text-gray-400 bg-gray-800' : 'border-slate-200 text-slate-500 bg-slate-100'}`}>
                                                        <th className="p-3">Item Code</th>
                                                        <th className="p-3">Description</th>
                                                        <th className="p-3">Qty</th>
                                                        <th className="p-3">UOM</th>
                                                    </tr>
                                                </thead>
                                                <tbody className={`divide-y ${isDark ? 'divide-gray-800' : 'divide-slate-200'}`}>
                                                    {requestDetails.items.map((it: any, idx: number) => (
                                                        <tr key={idx}>
                                                            <td className="p-3 font-mono font-semibold">{it.stock_number || 'N/A'}</td>
                                                            <td className="p-3 font-medium">{it.description || it.item_name}</td>
                                                            <td className="p-3 font-bold text-indigo-600 dark:text-indigo-400">{it.quantity}</td>
                                                            <td className="p-3 opacity-70">{it.unit || it.uom || 'PCS'}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="text-xs opacity-50 italic py-2">No detailed item list attached.</div>
                                    )}
                                </div>

                                {/* Actions / Routing Section */}
                                <div>
                                    {selectedRequest.status === 'Approved' ? (
                                        /* Already Approved - Show Next Steps Execution */
                                        <div>
                                            <div className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest flex items-center gap-2">
                                                <CheckCircle size={14} className="text-emerald-500" />
                                                Routing Execution & Next Steps
                                            </div>

                                            {selectedRequest.approved_request_type === 'Procurement' || selectedRequest.linked_document_type === 'Procurement Request' ? (
                                                <div className={`p-6 rounded-3xl border-2 ${isDark ? 'bg-blue-950/20 border-blue-800/80 text-blue-200' : 'bg-blue-50 border-blue-200 text-blue-900'}`}>
                                                    <div className="flex items-center gap-4 mb-5">
                                                        <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
                                                            <ShoppingCart size={28} />
                                                        </div>
                                                        <div>
                                                            <span className="text-[10px] font-black uppercase tracking-wider text-blue-500 dark:text-blue-400 block">
                                                                Approved &bull; Procurement Track
                                                            </span>
                                                            <h3 className="text-xl font-black">Create Purchase Order</h3>
                                                            <p className="text-xs opacity-75 mt-0.5">
                                                                Generate or resume the official Purchase Order with these pre-filled items.
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-3 flex-wrap">
                                                        <button
                                                            onClick={() => navigate(`/srm/pos/create?forecast_id=${selectedRequest.id}&srm_id=${selectedRequest.linked_document_id || ''}`)}
                                                            className="flex items-center gap-2 px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                                                        >
                                                            <ShoppingCart size={16} /> Proceed to Create Purchase Order
                                                        </button>
                                                        <button
                                                            onClick={() => navigate('/srm/pos')}
                                                            className={`flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider border transition-all ${
                                                                isDark ? 'bg-gray-900 border-gray-700 text-gray-300 hover:bg-gray-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                                            }`}
                                                        >
                                                            <ExternalLink size={16} /> View All Purchase Orders
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className={`p-6 rounded-3xl border-2 ${isDark ? 'bg-emerald-950/20 border-emerald-800/80 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                                                    <div className="flex items-center gap-4 mb-5">
                                                        <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                                                            <Factory size={28} />
                                                        </div>
                                                        <div>
                                                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-500 dark:text-emerald-400 block">
                                                                Approved &bull; Production Track
                                                            </span>
                                                            <h3 className="text-xl font-black">Generate Material Request</h3>
                                                            <p className="text-xs opacity-75 mt-0.5">
                                                                Create the Material Request for internal manufacturing execution.
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <button
                                                        onClick={() => navigate(`/production/material-requests/create?forecast_id=${selectedRequest.id}`)}
                                                        className="flex items-center gap-2 px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                                                    >
                                                        <Factory size={16} /> Create Material Request
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        /* Pending Approval - Routing Decision Buttons */
                                        <div>
                                            <div className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest flex items-center gap-2">
                                                <Package size={14} />
                                                Approval Routing Decision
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
                                                        <div className="text-xs opacity-50 mt-1 px-4">Generate Material Request for internal production.</div>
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
                                                        <div className="text-xs opacity-50 mt-1 px-4">Generate Purchase Order / SRM request for purchasing.</div>
                                                    </div>
                                                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <CheckCircle className="text-blue-500" size={20} />
                                                    </div>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className={`h-full flex flex-col items-center justify-center p-12 rounded-3xl border border-dashed ${isDark ? 'bg-gray-800/30 border-gray-700' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-6">
                                <ArrowRight className="text-slate-300" size={32} />
                            </div>
                            <h3 className="text-xl font-bold opacity-40">Select a request from the queue to process</h3>
                            <p className="text-sm opacity-30 mt-2">Pick a pending or approved forecast request to review and route.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ForecastApprovals;

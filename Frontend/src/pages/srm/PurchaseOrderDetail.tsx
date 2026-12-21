import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useAuth } from '../../contexts/AuthContext';
import { srmService } from '../../services/srmService';
import { motion } from 'framer-motion';
import {
    FiArrowLeft,
    FiPrinter,
    FiFileText,
    FiTruck,
    FiCalendar,
    FiCheckCircle,
    FiCheck,
    FiClock,
    FiAlertCircle,
    FiXCircle,
    FiBox,
    FiLayers,
    FiCornerDownRight,
    FiTag,
    FiDownload
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { generatePurchaseOrderPDF } from '../../utils/generatePurchaseOrderPDF';

function numberToWords(num: number): string {
    if (!num || isNaN(num) || num <= 0) return 'Zero';
    const a = [
        '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
        'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
    ];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const inWords = (n: number): string => {
        if (n < 20) return a[n];
        const digit = n % 10;
        if (n < 100) return b[Math.floor(n / 10)] + (digit ? '-' + a[digit] : ' ');
        if (n < 1000) return a[Math.floor(n / 100)] + 'Hundred ' + (n % 100 === 0 ? '' : 'and ' + inWords(n % 100));
        if (n < 1000000) return inWords(Math.floor(n / 1000)) + 'Thousand ' + (n % 1000 !== 0 ? inWords(n % 1000) : '');
        if (n < 1000000000) return inWords(Math.floor(n / 1000000)) + 'Million ' + (n % 1000000 !== 0 ? inWords(n % 1000000) : '');
        return inWords(Math.floor(n / 1000000000)) + 'Billion ' + (n % 1000000000 !== 0 ? inWords(n % 1000000000) : '');
    };

    return inWords(Math.floor(num)).trim();
}

const PurchaseOrderDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { currentTheme } = useTheme();
    const { formatMoney } = useCurrency();
    const { isAdmin, isSupplier } = useAuth();
    const isDark = currentTheme === 'theme_dark_pro';

    const [order, setOrder] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);

    useEffect(() => {
        if (id) {
            fetchOrderDetails(Number(id));
        }
    }, [id]);

    const fetchOrderDetails = async (orderId: number) => {
        setLoading(true);
        try {
            const data = await srmService.getPODetails(orderId);
            setOrder(data);
        } catch (err: any) {
            toast.error(err.message || 'Failed to load purchase order details');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (newStatus: string) => {
        if (!order) return;
        setUpdatingStatus(true);
        try {
            await srmService.updatePurchaseOrderStatus(order.id, newStatus);
            toast.success(`Purchase Order marked as ${newStatus}`);
            setOrder({ ...order, status: newStatus });
        } catch (err: any) {
            toast.error(err.message || 'Failed to update status');
        } finally {
            setUpdatingStatus(false);
        }
    };

    const handleDownloadPdf = async () => {
        if (!order) return;
        setDownloadingPdf(true);
        try {
            await generatePurchaseOrderPDF(order);
            toast.success(`Purchase Order ${order.po_number} downloaded!`);
        } catch (err: any) {
            console.error('Error generating PDF:', err);
            toast.error('Failed to generate PDF');
        } finally {
            setDownloadingPdf(false);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'draft':
                return {
                    bg: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
                    icon: <FiClock className="mr-1" />
                };
            case 'sent':
                return {
                    bg: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
                    icon: <FiClock className="mr-1" />
                };
            case 'approved':
                return {
                    bg: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
                    icon: <FiCheckCircle className="mr-1" />
                };
            case 'received':
                return {
                    bg: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
                    icon: <FiCheck className="mr-1" />
                };
            case 'cancelled':
                return {
                    bg: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
                    icon: <FiXCircle className="mr-1" />
                };
            default:
                return {
                    bg: 'bg-slate-500/10 text-slate-500 border-slate-500/20',
                    icon: <FiAlertCircle className="mr-1" />
                };
        }
    };

    if (loading) {
        return (
            <div className={`min-h-screen p-8 flex flex-col justify-center items-center ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
                <p className="font-bold text-slate-400 uppercase tracking-widest text-sm">Loading Purchase Order...</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className={`min-h-screen p-8 flex flex-col justify-center items-center text-center ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
                <FiAlertCircle size={48} className="text-rose-500 mb-4" />
                <h2 className="text-2xl font-black mb-2">Purchase Order Not Found</h2>
                <p className="text-slate-400 mb-6">The requested purchase order could not be located or has been removed.</p>
                <button
                    onClick={() => navigate('/srm/pos')}
                    className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all"
                >
                    <FiArrowLeft /> Back to Purchase Orders
                </button>
            </div>
        );
    }

    const statusStyle = getStatusBadge(order.status);
    const totalQty = order.items?.reduce((sum: number, it: any) => sum + Number(it.quantity || 0), 0) || order.total_qty || 0;
    const amountInWords = numberToWords(order.total_amount);

    return (
        <>
            {/* Embedded Print CSS to guarantee formal document layout */}
            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 10mm 12mm 12mm 12mm !important;
                    }
                    body, html, #root {
                        background: #ffffff !important;
                        color: #000000 !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
                    }
                    aside, nav, header, button, .no-print {
                        display: none !important;
                    }
                    .po-screen-view {
                        display: none !important;
                    }
                    .po-print-view {
                        display: block !important;
                        visibility: visible !important;
                        width: 100% !important;
                        background: #ffffff !important;
                        color: #000000 !important;
                    }
                    .po-print-table th {
                        background-color: #1e293b !important;
                        color: #ffffff !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    .po-print-table tr:nth-child(even) {
                        background-color: #f8fafc !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    .po-print-border {
                        border-color: #cbd5e1 !important;
                    }
                }
            `}</style>

            {/* ========================================================= */}
            {/* 1. SCREEN VIEW (Interactive Dashboard - Hidden on Print) */}
            {/* ========================================================= */}
            <div className={`po-screen-view print:hidden min-h-screen p-6 md:p-10 ${isDark ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>
                {/* Top Navigation & Actions */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/srm/pos')}
                            className={`p-3 rounded-2xl border transition-all ${isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300' : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 shadow-sm'}`}
                            title="Back to Purchase Orders"
                        >
                            <FiArrowLeft size={20} />
                        </button>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-3xl font-black tracking-tight">{order.po_number}</h1>
                                <span className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${statusStyle.bg}`}>
                                    {statusStyle.icon}
                                    {order.status}
                                </span>
                                {order.forecast_reference && (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/30">
                                        <FiTag size={12} /> Forecast Ref: {order.forecast_reference}
                                    </span>
                                )}
                            </div>
                            <p className={`text-xs font-semibold mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Procurement order for <span className="font-bold text-indigo-500">{order.supplier_name}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                        {/* Status Changer (for Admin) */}
                        {isAdmin && (
                            <div className="relative inline-block">
                                <select
                                    disabled={updatingStatus}
                                    value={order.status}
                                    onChange={(e) => handleStatusUpdate(e.target.value)}
                                    className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer outline-none ${isDark ? 'bg-slate-900 border-slate-800 text-white hover:border-indigo-500' : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-500 shadow-sm'}`}
                                >
                                    <option value="Draft">Status: Draft</option>
                                    <option value="Sent">Status: Sent</option>
                                    <option value="Approved">Status: Approved</option>
                                    <option value="Received">Status: Received</option>
                                    <option value="Cancelled">Status: Cancelled</option>
                                </select>
                            </div>
                        )}

                        <button
                            disabled={downloadingPdf}
                            onClick={handleDownloadPdf}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs border transition-all shadow-sm ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'} ${downloadingPdf ? 'opacity-70 cursor-not-allowed' : ''}`}
                            title="Download Purchase Order as PDF"
                        >
                            <FiDownload size={16} className={downloadingPdf ? 'animate-bounce' : ''} />
                            {downloadingPdf ? 'Generating...' : 'Download PDF'}
                        </button>

                        <button
                            onClick={() => window.print()}
                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs border transition-all shadow-sm ${isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
                        >
                            <FiPrinter size={16} /> Print PO
                        </button>

                        {/* If PO is Draft, allow Admin to send to Supplier Portal */}
                        {isAdmin && order.status === 'Draft' && (
                            <button
                                disabled={updatingStatus}
                                onClick={() => handleStatusUpdate('Sent')}
                                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                            >
                                <FiTruck size={16} /> Send to Supplier Portal
                            </button>
                        )}

                        {/* If user is Supplier and status is Sent, allow Supplier to Confirm & Accept */}
                        {isSupplier && (order.status === 'Sent' || order.status === 'Draft') && (
                            <button
                                disabled={updatingStatus}
                                onClick={() => handleStatusUpdate('Approved')}
                                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                            >
                                <FiCheckCircle size={16} /> Confirm & Accept Order
                            </button>
                        )}

                        {/* Receive in GRN only available after supplier confirmed/approved */}
                        {isAdmin && (order.status === 'Approved' || order.status === 'Received') && (
                            <button
                                onClick={() => navigate(`/inventory/grn/create?po_id=${order.id}`)}
                                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-indigo-500/20 active:scale-95 transition-all"
                            >
                                <FiCornerDownRight size={16} /> Receive in GRN
                            </button>
                        )}
                    </div>
                </div>

                {/* Information Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {/* Supplier Information Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 }}
                        className={`p-6 rounded-[2rem] border ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-500">
                                <FiTruck size={20} />
                            </div>
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Supplier</span>
                                <h3 className="text-lg font-black">{order.supplier_name}</h3>
                            </div>
                        </div>
                        <div className="space-y-2 text-xs border-t border-dashed border-slate-800/40 pt-3">
                            {order.supplier_code && (
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Supplier Code:</span>
                                    <span className="font-bold">{order.supplier_code}</span>
                                </div>
                            )}
                            {order.supplier_email && (
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Email:</span>
                                    <span className="font-semibold truncate max-w-[180px]">{order.supplier_email}</span>
                                </div>
                            )}
                            <div className="flex justify-between">
                                <span className="text-slate-400">Supplier ID:</span>
                                <span className="font-mono text-slate-400">#{order.supplier_id}</span>
                            </div>
                        </div>
                    </motion.div>

                    {/* Timeline & Dates Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className={`p-6 rounded-[2rem] border ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500">
                                <FiCalendar size={20} />
                            </div>
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Schedule</span>
                                <h3 className="text-lg font-black">Dates & Timeline</h3>
                            </div>
                        </div>
                        <div className="space-y-2 text-xs border-t border-dashed border-slate-800/40 pt-3">
                            <div className="flex justify-between">
                                <span className="text-slate-400">Order Date:</span>
                                <span className="font-bold">{new Date(order.order_date).toLocaleDateString()}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Expected Delivery:</span>
                                <span className="font-bold">
                                    {order.expected_date ? new Date(order.expected_date).toLocaleDateString() : 'Immediate / Not Specified'}
                                </span>
                            </div>
                            {order.created_at && (
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Created:</span>
                                    <span className="text-slate-400">{new Date(order.created_at).toLocaleString()}</span>
                                </div>
                            )}
                        </div>
                    </motion.div>

                    {/* Financial Summary Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                        className={`p-6 rounded-[2rem] border ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500">
                                <FiLayers size={20} />
                            </div>
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Financial Summary</span>
                                <h3 className="text-lg font-black text-indigo-500">{formatMoney(order.total_amount)}</h3>
                            </div>
                        </div>
                        <div className="space-y-2 text-xs border-t border-dashed border-slate-800/40 pt-3">
                            <div className="flex justify-between">
                                <span className="text-slate-400">Line Items:</span>
                                <span className="font-bold">{order.items?.length || 0} Products</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Total Units:</span>
                                <span className="font-bold">{totalQty} Units</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-400">Payment Status:</span>
                                <span className="font-bold text-amber-500">Unsettled</span>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Items Table Card */}
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className={`rounded-[2rem] border overflow-hidden mb-8 ${isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}
                >
                    <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500">
                                <FiBox size={18} />
                            </div>
                            <div>
                                <h3 className="text-lg font-black">Ordered Line Items</h3>
                                <p className="text-xs text-slate-400">List of stock items and quantities included in this purchase order</p>
                            </div>
                        </div>
                        <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                            {order.items?.length || 0} Items
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className={`text-xs uppercase tracking-wider border-b ${isDark ? 'bg-slate-950/50 text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                <tr>
                                    <th className="py-4 px-6 font-black">#</th>
                                    <th className="py-4 px-6 font-black">Stock Code</th>
                                    <th className="py-4 px-6 font-black">Description</th>
                                    <th className="py-4 px-6 font-black text-right">Quantity</th>
                                    <th className="py-4 px-6 font-black">Unit (UOM)</th>
                                    <th className="py-4 px-6 font-black text-right">Unit Price</th>
                                    <th className="py-4 px-6 font-black text-right">Total Price</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                                {order.items && order.items.length > 0 ? (
                                    order.items.map((item: any, idx: number) => {
                                        const lineTotal = Number(item.total_price) || (Number(item.quantity) * Number(item.unit_price)) || 0;
                                        return (
                                            <tr
                                                key={item.id || idx}
                                                className={`transition-colors ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'}`}
                                            >
                                                <td className="py-4 px-6 font-mono text-xs text-slate-400">{idx + 1}</td>
                                                <td className="py-4 px-6 font-mono text-xs font-bold text-indigo-500">
                                                    {item.stock_number || `ITEM-${item.item_id}`}
                                                </td>
                                                <td className="py-4 px-6 font-semibold">
                                                    {item.description || 'Stock Item'}
                                                </td>
                                                <td className="py-4 px-6 text-right font-black text-slate-900 dark:text-white">
                                                    {item.quantity}
                                                </td>
                                                <td className="py-4 px-6 text-slate-400 text-xs">
                                                    {item.unit || 'pcs'}
                                                </td>
                                                <td className="py-4 px-6 text-right font-mono">
                                                    {formatMoney(item.unit_price)}
                                                </td>
                                                <td className="py-4 px-6 text-right font-black text-indigo-500 dark:text-indigo-400">
                                                    {formatMoney(lineTotal)}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400">
                                            No items recorded for this purchase order.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                            <tfoot className={`font-black border-t-2 ${isDark ? 'bg-slate-950/60 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}>
                                <tr>
                                    <td colSpan={3} className="py-5 px-6 uppercase tracking-wider text-xs">Total Summary</td>
                                    <td className="py-5 px-6 text-right text-indigo-500">{totalQty} Units</td>
                                    <td colSpan={2} className="py-5 px-6 text-right uppercase tracking-wider text-xs">Gross Valuation:</td>
                                    <td className="py-5 px-6 text-right text-xl text-indigo-600 dark:text-indigo-400">{formatMoney(order.total_amount)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </motion.div>

                {/* Notes Section */}
                {order.notes && (
                    <div className={`p-6 rounded-[2rem] border mb-8 ${isDark ? 'bg-slate-900/40 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-sm'}`}>
                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Order Notes & Instructions</h4>
                        <p className="text-sm font-medium whitespace-pre-wrap">{order.notes}</p>
                    </div>
                )}
            </div>

            {/* ========================================================= */}
            {/* 2. DEDICATED PRINT DOCUMENT (Visible ONLY when printing)  */}
            {/* ========================================================= */}
            <div className="po-print-view hidden print:block text-slate-900 bg-white font-sans text-[11px] leading-relaxed">
                {/* Document Header */}
                <div className="border-b-2 border-slate-900 pb-5 mb-5">
                    <div className="flex justify-between items-start">
                        {/* Company Details */}
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <div className="w-8 h-8 rounded-lg bg-indigo-700 text-white flex items-center justify-center font-black text-sm">
                                    VIS
                                </div>
                                <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                                    VIS ERP SYSTEM
                                </h1>
                            </div>
                            <p className="text-[12px] font-bold text-slate-700">VIS Manufacturing & Logistics Ltd</p>
                            <p className="text-[10px] text-slate-500">Corporate Headquarters, Industrial Zone 4, Colombo, Sri Lanka</p>
                            <p className="text-[10px] text-slate-500">Tel: +94 11 234 5678 | Email: procurement@viserp.com | Web: www.viserp.com</p>
                            <p className="text-[10px] text-slate-500">Business Registration / VAT No: PV-9874523-A</p>
                        </div>

                        {/* Title & Document Meta */}
                        <div className="text-right">
                            <div className="inline-block bg-slate-900 text-white px-5 py-1.5 rounded font-black text-lg tracking-widest uppercase mb-2">
                                PURCHASE ORDER
                            </div>
                            <table className="text-right text-[11px] ml-auto">
                                <tbody>
                                    <tr>
                                        <td className="text-slate-500 font-semibold pr-3 py-0.5">PO Number:</td>
                                        <td className="font-black text-indigo-700 text-[13px]">{order.po_number}</td>
                                    </tr>
                                    <tr>
                                        <td className="text-slate-500 font-semibold pr-3 py-0.5">PO Date:</td>
                                        <td className="font-bold">{new Date(order.order_date).toLocaleDateString()}</td>
                                    </tr>
                                    <tr>
                                        <td className="text-slate-500 font-semibold pr-3 py-0.5">Expected Delivery:</td>
                                        <td className="font-bold">
                                            {order.expected_date ? new Date(order.expected_date).toLocaleDateString() : 'Immediate'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td className="text-slate-500 font-semibold pr-3 py-0.5">Order Status:</td>
                                        <td className="font-bold uppercase">{order.status}</td>
                                    </tr>
                                    {order.forecast_reference && (
                                        <tr>
                                            <td className="text-slate-500 font-semibold pr-3 py-0.5">Forecast Ref:</td>
                                            <td className="font-bold text-indigo-600">{order.forecast_reference}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* Vendor & Ship To Information Boxes */}
                <div className="grid grid-cols-2 gap-4 mb-5">
                    {/* Vendor Box */}
                    <div className="border border-slate-300 rounded p-3 bg-slate-50/50">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
                            VENDOR / SUPPLIER DETAILS
                        </div>
                        <h3 className="text-sm font-black text-slate-900 mb-1">{order.supplier_name}</h3>
                        <div className="space-y-0.5 text-[10px] text-slate-700">
                            {order.supplier_code && (
                                <p><span className="text-slate-500">Supplier Code:</span> <span className="font-bold">{order.supplier_code}</span></p>
                            )}
                            {order.supplier_email && (
                                <p><span className="text-slate-500">Email:</span> {order.supplier_email}</p>
                            )}
                            <p><span className="text-slate-500">Vendor Reference ID:</span> #{order.supplier_id}</p>
                            <p><span className="text-slate-500">Address:</span> Registered Commercial Address, Industrial Supply Unit</p>
                        </div>
                    </div>

                    {/* Ship To Box */}
                    <div className="border border-slate-300 rounded p-3 bg-slate-50/50">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1 mb-2">
                            SHIP TO / DELIVERY DESTINATION
                        </div>
                        <h3 className="text-sm font-black text-slate-900 mb-1">VIS ERP Central Inbound Warehouse</h3>
                        <div className="space-y-0.5 text-[10px] text-slate-700">
                            <p><span className="text-slate-500">Attention:</span> Goods Receiving & Inward QA Department</p>
                            <p><span className="text-slate-500">Delivery Gate:</span> Dock #3, Main Logistics Terminal</p>
                            <p><span className="text-slate-500">Address:</span> Industrial Zone Sector 4, Colombo, Sri Lanka</p>
                            <p><span className="text-slate-500">Receiving Contact:</span> +94 11 234 5679 (logistics@viserp.com)</p>
                        </div>
                    </div>
                </div>

                {/* Line Items Table */}
                <div className="mb-5">
                    <table className="po-print-table w-full border-collapse border border-slate-300 text-[11px]">
                        <thead>
                            <tr className="bg-slate-800 text-white text-[10px] uppercase font-bold tracking-wider">
                                <th className="border border-slate-400 py-2 px-2 text-center w-8">#</th>
                                <th className="border border-slate-400 py-2 px-3 text-left w-24">Item Code</th>
                                <th className="border border-slate-400 py-2 px-3 text-left">Description & Specifications</th>
                                <th className="border border-slate-400 py-2 px-2 text-right w-16">Qty</th>
                                <th className="border border-slate-400 py-2 px-2 text-center w-14">UOM</th>
                                <th className="border border-slate-400 py-2 px-3 text-right w-24">Unit Price</th>
                                <th className="border border-slate-400 py-2 px-3 text-right w-28">Total Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.items && order.items.length > 0 ? (
                                order.items.map((item: any, idx: number) => {
                                    const lineTotal = Number(item.total_price) || (Number(item.quantity) * Number(item.unit_price)) || 0;
                                    return (
                                        <tr key={item.id || idx} className="border-b border-slate-200">
                                            <td className="border-r border-slate-300 py-2 px-2 text-center font-mono text-slate-500">{idx + 1}</td>
                                            <td className="border-r border-slate-300 py-2 px-3 font-mono font-bold text-slate-800">
                                                {item.stock_number || `ITEM-${item.item_id}`}
                                            </td>
                                            <td className="border-r border-slate-300 py-2 px-3 font-semibold text-slate-900">
                                                {item.description || 'Stock Item'}
                                            </td>
                                            <td className="border-r border-slate-300 py-2 px-2 text-right font-black text-slate-900">
                                                {item.quantity}
                                            </td>
                                            <td className="border-r border-slate-300 py-2 px-2 text-center text-slate-600">
                                                {item.unit || 'pcs'}
                                            </td>
                                            <td className="border-r border-slate-300 py-2 px-3 text-right font-mono">
                                                {formatMoney(item.unit_price)}
                                            </td>
                                            <td className="py-2 px-3 text-right font-black font-mono text-slate-900">
                                                {formatMoney(lineTotal)}
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={7} className="py-6 text-center text-slate-400 italic">
                                        No items recorded for this purchase order.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Financial Summary & Notes Split */}
                <div className="grid grid-cols-12 gap-4 mb-6">
                    {/* Left: Notes & Words */}
                    <div className="col-span-7 flex flex-col justify-between">
                        <div>
                            {/* Amount in words */}
                            <div className="border border-slate-300 rounded p-2.5 mb-3 bg-slate-50/50">
                                <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-0.5">
                                    Amount in Words:
                                </span>
                                <p className="text-[11px] font-bold text-slate-800 italic">
                                    {amountInWords} Rupees Only
                                </p>
                            </div>

                            {/* Order Notes */}
                            <div className="border border-slate-300 rounded p-2.5 bg-slate-50/50">
                                <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block mb-0.5">
                                    Special Notes & Delivery Instructions:
                                </span>
                                <p className="text-[10px] text-slate-700 whitespace-pre-wrap">
                                    {order.notes || 'Please ensure consignment is accompanied by standard commercial invoice, packing slip, and inspection certificate.'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right: Calculations Table */}
                    <div className="col-span-5">
                        <table className="w-full text-[11px] border border-slate-300 rounded overflow-hidden">
                            <tbody>
                                <tr className="border-b border-slate-200">
                                    <td className="py-1.5 px-3 text-slate-600">Total Ordered Items:</td>
                                    <td className="py-1.5 px-3 text-right font-bold">{order.items?.length || 0} Line Items</td>
                                </tr>
                                <tr className="border-b border-slate-200">
                                    <td className="py-1.5 px-3 text-slate-600">Total Quantity:</td>
                                    <td className="py-1.5 px-3 text-right font-bold">{totalQty} Units</td>
                                </tr>
                                <tr className="border-b border-slate-200">
                                    <td className="py-1.5 px-3 text-slate-600">Subtotal:</td>
                                    <td className="py-1.5 px-3 text-right font-mono font-bold">{formatMoney(order.total_amount)}</td>
                                </tr>
                                <tr className="border-b border-slate-200">
                                    <td className="py-1.5 px-3 text-slate-600">Taxes & Levies:</td>
                                    <td className="py-1.5 px-3 text-right font-bold text-slate-500">Included</td>
                                </tr>
                                <tr className="bg-slate-900 text-white font-black">
                                    <td className="py-2.5 px-3 uppercase text-[11px] tracking-wider">Grand Total:</td>
                                    <td className="py-2.5 px-3 text-right text-[14px] font-mono">{formatMoney(order.total_amount)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Terms & Conditions */}
                <div className="border border-slate-300 rounded p-2.5 mb-6 text-[9px] text-slate-600 bg-slate-50/30">
                    <span className="font-bold text-slate-800 uppercase block mb-1">Standard Purchase Order Terms:</span>
                    <ol className="list-decimal pl-4 space-y-0.5 leading-normal">
                        <li>All goods supplied must conform strictly to the technical specifications, standards, and quantities referenced herein.</li>
                        <li>Please quote the PO Number ({order.po_number}) on all dispatch notes, invoices, and shipping packages.</li>
                        <li>Goods delivered are subject to physical inspection, verification, and acceptance by the VIS Quality Assurance team.</li>
                        <li>Payment settlement will be executed in accordance with agreed commercial credit terms upon successful GRN validation.</li>
                    </ol>
                </div>

                {/* Signatures & Authorizations */}
                <div className="pt-4 border-t-2 border-slate-300">
                    <div className="grid grid-cols-3 gap-8 text-center">
                        <div>
                            <div className="h-14 border-b border-dashed border-slate-500 mb-1.5"></div>
                            <p className="font-bold text-[11px] text-slate-900">Prepared By</p>
                            <p className="text-[9px] text-slate-500">Procurement Officer / Buyer</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">Date: {new Date().toLocaleDateString()}</p>
                        </div>
                        <div>
                            <div className="h-14 border-b border-dashed border-slate-500 mb-1.5"></div>
                            <p className="font-bold text-[11px] text-slate-900">Approved By</p>
                            <p className="text-[9px] text-slate-500">Head of Supply Chain / Finance</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">Authorized Signature</p>
                        </div>
                        <div>
                            <div className="h-14 border-b border-dashed border-slate-500 mb-1.5"></div>
                            <p className="font-bold text-[11px] text-slate-900">Supplier Acceptance</p>
                            <p className="text-[9px] text-slate-500">Authorized Signatory & Stamp</p>
                            <p className="text-[9px] text-slate-400 mt-0.5">Date: ____ / ____ / 2026</p>
                        </div>
                    </div>
                </div>

                {/* Footer Note */}
                <div className="mt-6 pt-2 border-t border-slate-200 text-center text-[8px] text-slate-400 uppercase tracking-widest">
                    This is an official computer-generated document issued by VIS ERP System • Document Ref: {order.po_number}
                </div>
            </div>
        </>
    );
};

export default PurchaseOrderDetail;

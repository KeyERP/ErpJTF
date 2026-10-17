import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/layout/ThemeToggle';
import CurrencyDevSwitcher from '../components/layout/CurrencyDevSwitcher';
import { useCurrency } from '../contexts/CurrencyContext';
import { useAuth } from '../contexts/AuthContext';
import {
  FiTrendingUp, FiDollarSign,
  FiAlertCircle, FiShoppingBag, FiTruck, FiStar, FiShoppingCart, FiArrowRight, FiDownload, FiEye
} from 'react-icons/fi';
import { authenticatedFetch } from '../utils/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addStandardHeader } from '@/utils/pdfHeader';
import { formatDate } from '@/utils/dateUtils';
import numberToWords from '@/utils/AmountInWords';
import { useNavigate } from 'react-router-dom';

const DashboardCard = ({ title, icon: Icon, children, className = '' }: any) => {
  const { theme } = useTheme();
  return (
    <div className={`${theme.cardBg} p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 border ${theme.borderColor} ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-semibold ${theme.textPrimary}`}>{title}</h3>
        {Icon && <Icon className="text-xl text-blue-500" />}
      </div>
      {children}
    </div>
  );
};

const CustomerDashboard = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();
    const [invoices, setInvoices] = React.useState<any[]>([]);
    const [loading, setLoading] = React.useState(true);

    const fetchInvoices = async () => {
        try {
            const res = await authenticatedFetch('/api/sales/invoices/my-invoices');
            if (res.ok) {
                const data = await res.json();
                setInvoices(data.data || []);
            }
        } catch (err) {
            console.error("Failed to fetch invoices");
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        fetchInvoices();
    }, []);

    const generatePDF = async (invoice: any, download = true) => {
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${invoice.id}`);
            if (!res.ok) throw new Error("Failed to load full invoice details");
            const data = await res.json();

            const doc = new jsPDF('p', 'mm', 'a4');
            const invDateFormatted = formatDate(data.invoice_date);
            const startY = await addStandardHeader(doc, {
                docType: data.invoice_type || 'Invoice',
                docNumber: data.invoice_number,
                date: invDateFormatted,
                customerName: data.customer_name,
                grandTotal: Number(data.grand_total).toFixed(2)
            });

            doc.setFontSize(10);
            doc.text(`Invoice #: ${data.invoice_number}`, 14, startY);
            doc.text(`Date: ${invDateFormatted}`, 14, startY + 5);

            const tableColumn = ["Item", "Qty", "Unit", "Price", "Total"];
            const tableRows = (data.items || []).map((item: any) => [
                item.item_name,
                item.quantity,
                item.uom,
                Number(item.price).toFixed(2),
                Number(item.total).toFixed(2)
            ]);

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: startY + 15,
                theme: 'grid',
                styles: { fontSize: 8 },
                headStyles: { fillColor: [33, 150, 243] }
            });

            const finalY = (doc as any).lastAutoTable.finalY || (startY + 25);
            doc.text(`Total: LKR ${Number(data.grand_total).toLocaleString()}`, 140, finalY + 10);
            doc.setFontSize(8);
            doc.text(`( ${numberToWords(data.grand_total)} )`, 14, finalY + 10);

            if (download) {
                doc.save(`Invoice_${data.invoice_number}.pdf`);
                toast.success("Downloading invoice...");
            } else {
                return doc.output('bloburl');
            }
        } catch (err: any) {
            toast.error(err.message);
        }
    };

    const handleViewPreview = async (invoice: any) => {
        const url = await generatePDF(invoice, false);
        if (url) {
            window.open(url, '_blank');
        }
    };

    const activeInvoicesTotal = invoices.reduce((sum, inv) => sum + (inv.status === 2 ? Number(inv.grand_total) : 0), 0);
    const notifications = invoices.filter(inv => {
        const date = new Date(inv.created_at);
        const now = new Date();
        return (now.getTime() - date.getTime()) < (24 * 60 * 60 * 1000); // Created in last 24h
    });

    return (
        <div className="space-y-6">
            <AnimatePresence>
                {notifications.length > 0 && (
                    <motion.div
                        initial={{ y: -24, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -16, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                        className="relative overflow-hidden"
                        style={{
                            borderRadius: '20px',
                            padding: '1.5px',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6, #06b6d4)',
                        }}
                    >
                        <div
                            className="relative overflow-hidden flex items-center gap-5 px-5 py-4"
                            style={{
                                borderRadius: '18.5px',
                                background: isDark
                                    ? 'linear-gradient(135deg, #0f1729 0%, #131c35 60%, #140f2a 100%)'
                                    : 'linear-gradient(135deg, #f0f4ff 0%, #f5f0ff 100%)',
                            }}
                        >
                            <motion.div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background: isDark
                                        ? 'linear-gradient(110deg, transparent 35%, rgba(99,102,241,0.07) 50%, transparent 65%)'
                                        : 'linear-gradient(110deg, transparent 35%, rgba(99,102,241,0.06) 50%, transparent 65%)',
                                }}
                                animate={{ x: ['-100%', '200%'] }}
                                transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 4, ease: 'easeInOut' }}
                            />

                            <div
                                className="absolute left-0 top-0 bottom-0 w-32 pointer-events-none"
                                style={{
                                    background: 'radial-gradient(ellipse at left center, rgba(99,102,241,0.15) 0%, transparent 70%)',
                                }}
                            />

                            <div className="relative flex-shrink-0">
                                <motion.div
                                    className="absolute inset-0 rounded-full"
                                    style={{
                                        margin: '-6px',
                                        border: '1.5px dashed rgba(139,92,246,0.5)',
                                        borderRadius: '50%',
                                    }}
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                                />
                                <div
                                    className="relative w-12 h-12 flex items-center justify-center shadow-lg"
                                    style={{
                                        borderRadius: '14px',
                                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                        boxShadow: '0 4px 20px rgba(99,102,241,0.45)',
                                    }}
                                >
                                    <motion.svg
                                        width="22" height="22" viewBox="0 0 24 24"
                                        fill="none" stroke="white" strokeWidth="2"
                                        strokeLinecap="round" strokeLinejoin="round"
                                        animate={{ scale: [1, 1.12, 1] }}
                                        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                                    >
                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                        <polyline points="14 2 14 8 20 8" />
                                        <line x1="16" y1="13" x2="8" y2="13" />
                                        <line x1="16" y1="17" x2="8" y2="17" />
                                        <polyline points="10 9 9 9 8 9" />
                                    </motion.svg>
                                </div>
                                <motion.span
                                    className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full"
                                    style={{ background: '#22d3ee', border: '2px solid', borderColor: isDark ? '#0f1729' : '#f0f4ff' }}
                                    animate={{ scale: [1, 1.5, 1], opacity: [1, 0.5, 1] }}
                                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                                />
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p
                                        className="text-sm font-bold tracking-tight"
                                        style={{ color: isDark ? '#e0e7ff' : '#1e1b4b' }}
                                    >
                                        New Invoice Ready
                                    </p>
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ type: 'spring', stiffness: 400, damping: 18, delay: 0.3 }}
                                        className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest rounded-full"
                                        style={{
                                            background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                                            color: '#fff',
                                            boxShadow: '0 2px 8px rgba(99,102,241,0.4)',
                                        }}
                                    >
                                        <span
                                            className="w-1.5 h-1.5 rounded-full bg-cyan-300 inline-block"
                                            style={{ boxShadow: '0 0 4px #22d3ee' }}
                                        />
                                        {notifications.length} New
                                    </motion.span>
                                </div>
                                <p
                                    className="text-xs mt-0.5 truncate"
                                    style={{ color: isDark ? 'rgba(165,180,252,0.7)' : 'rgba(79,70,229,0.7)' }}
                                >
                                    {notifications.length} billing document{notifications.length > 1 ? 's' : ''} generated and awaiting your review.
                                </p>
                            </div>

                            <motion.button
                                onClick={() => handleViewPreview(notifications[0])}
                                whileHover="hover"
                                whileTap={{ scale: 0.96 }}
                                className="relative flex-shrink-0 flex items-center gap-2 overflow-hidden"
                                style={{
                                    padding: '9px 20px',
                                    borderRadius: '12px',
                                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                                    color: '#fff',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    letterSpacing: '0.03em',
                                    boxShadow: '0 4px 18px rgba(99,102,241,0.5)',
                                    border: '1px solid rgba(255,255,255,0.2)',
                                }}
                            >
                                <motion.span
                                    className="absolute inset-0 pointer-events-none"
                                    style={{
                                        background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.15) 50%, transparent 70%)',
                                    }}
                                    variants={{ hover: { x: ['-100%', '200%'] } }}
                                    transition={{ duration: 0.6 }}
                                />
                                <FiEye size={13} />
                                <span>View Invoice</span>
                                <motion.span
                                    variants={{ hover: { x: 3 } }}
                                    transition={{ type: 'spring', stiffness: 300 }}
                                    className="inline-flex"
                                >
                                    <FiArrowRight size={13} />
                                </motion.span>
                            </motion.button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-10 -mt-10 group-hover:scale-110 transition-transform duration-500" />
                    <p className="text-purple-100 text-sm">Total Requests</p>
                    <h3 className="text-3xl font-bold mt-1">{invoices.length}</h3>
                    <div className="mt-4 flex items-center text-sm text-purple-100 tracking-tight"><FiShoppingBag className="mr-2" /> Sync with backend active</div>
                </div>
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-10 -mt-10 group-hover:scale-110 transition-transform duration-500" />
                    <p className="text-emerald-100 text-sm">Loyalty Points</p>
                    <h3 className="text-3xl font-bold mt-1">2,450</h3>
                    <div className="mt-4 flex items-center text-sm text-emerald-100"><FiStar className="mr-2" /> Platinum Member Benefits</div>
                </div>
                <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mr-10 -mt-10 group-hover:scale-110 transition-transform duration-500" />
                    <p className="text-amber-100 text-sm">Payable Amount</p>
                    <h3 className="text-3xl font-bold mt-1">LKR {activeInvoicesTotal.toLocaleString()}</h3>
                    <div className="mt-4 flex items-center text-sm text-amber-100"><FiDollarSign className="mr-2" /> Unpaid balances summary</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DashboardCard title="My Billing History" icon={FiShoppingBag}>
                    <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-20 opacity-30">
                                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent animate-spin rounded-full mb-4" />
                                <p className="italic">Loading documents...</p>
                            </div>
                        ) : invoices.length === 0 ? (
                            <div className="text-center py-20 opacity-30 italic">
                                <FiAlertCircle size={48} className="mx-auto mb-4" />
                                <p>No billing documents found.</p>
                            </div>
                        ) : (
                            invoices.map((inv, i) => (
                                <div key={i} className={`group flex justify-between items-center p-5 rounded-2xl border transition-all hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/5 ${isDark ? 'bg-gray-800/50 border-gray-700' : 'bg-white border-slate-100 shadow-sm'}`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-colors ${isDark ? 'bg-slate-800 text-slate-400 group-hover:text-blue-400' : 'bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500'}`}>
                                            <FiDollarSign />
                                        </div>
                                        <div>
                                            <p className={`font-black tracking-tight ${theme.textPrimary}`}>{inv.invoice_number}</p>
                                            <p className={`text-[10px] font-bold uppercase tracking-widest ${theme.textSecondary}`}>
                                                {inv.invoice_date?.slice(0, 10)} • LKR {Number(inv.grand_total).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleViewPreview(inv)}
                                            className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-blue-600 hover:text-white rounded-xl transition-all active:scale-95"
                                            title="View Preview"
                                        >
                                            <FiEye size={16} />
                                        </button>
                                        <button
                                            onClick={() => generatePDF(inv, true)}
                                            className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-xl transition-all active:scale-95"
                                            title="Download PDF"
                                        >
                                            <FiDownload size={16} />
                                        </button>
                                        <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center ${inv.status === 2 ? 'bg-green-100 dark:bg-green-500/10 text-green-700 dark:text-green-400' : 'bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}>
                                            {inv.status === 2 ? 'Posted' : 'Draft'}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </DashboardCard>

                <motion.div
                    whileHover={{ scale: 1.01 }}
                    className={`p-8 rounded-3xl border ${theme.borderColor} ${theme.cardBg} flex flex-col justify-between relative overflow-hidden group`}
                >
                    <div className="absolute -top-12 -right-12 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl group-hover:bg-blue-500/10 transition-colors" />

                    <div className="relative z-10">
                        <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white mb-6 shadow-xl shadow-blue-500/30">
                            <FiShoppingCart size={32} />
                        </div>
                        <h3 className={`text-2xl font-black mb-3 ${theme.headingText}`}>Request New Products</h3>
                        <p className={`text-base ${theme.textSecondary} max-w-sm leading-relaxed mb-8`}>
                            Browse our internal catalog for exclusive items and request custom quote pricing for your business needs.
                        </p>
                    </div>

                    <div className="relative z-10">
                        <button
                            onClick={() => navigate('/crm/catalog')}
                            className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/25 active:scale-95 flex items-center gap-3"
                        >
                            Enter Product Catalog
                            <FiArrowRight />
                        </button>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

const SupplierDashboard = () => {
    const { theme } = useTheme();
    const { formatMoney } = useCurrency();
    const navigate = useNavigate();
    const [pos, setPos] = React.useState<any[]>([]);
    const [loading, setLoading] = React.useState(true);

    const fetchPOs = async () => {
        try {
            const res = await authenticatedFetch('/api/srm/pos');
            if (res.ok) {
                const data = await res.json();
                setPos(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error("Failed to fetch purchase orders", err);
        } finally {
            setLoading(false);
        }
    };

    React.useEffect(() => {
        fetchPOs();
    }, []);

    const pendingConfirmationCount = pos.filter(p => p.status === 'Sent' || p.status === 'Draft').length;
    const confirmedCount = pos.filter(p => p.status === 'Approved' || p.status === 'Confirmed').length;
    const totalPOValue = pos.reduce((sum, p) => sum + Number(p.total_amount || 0), 0);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-r from-rose-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
                    <p className="text-rose-100 text-sm">Purchase Orders</p>
                    <h3 className="text-3xl font-bold mt-1">{pos.length}</h3>
                    <div className="mt-4 flex items-center text-sm text-rose-100"><FiShoppingCart className="mr-2" /> {pendingConfirmationCount} awaiting review</div>
                </div>
                <div className="bg-gradient-to-r from-blue-500 to-cyan-600 rounded-2xl p-6 text-white shadow-lg">
                    <p className="text-blue-100 text-sm">Total Orders Value</p>
                    <h3 className="text-3xl font-bold mt-1">{formatMoney(totalPOValue)}</h3>
                    <div className="mt-4 flex items-center text-sm text-blue-100"><FiDollarSign className="mr-2" /> {confirmedCount} confirmed orders</div>
                </div>
                <div className="bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
                    <p className="text-violet-100 text-sm">Performance Score</p>
                    <h3 className="text-3xl font-bold mt-1">98%</h3>
                    <div className="mt-4 flex items-center text-sm text-violet-100"><FiTrendingUp className="mr-2" /> Top Rated Supplier</div>
                </div>
            </div>

            <DashboardCard title="My Purchase Orders" icon={FiShoppingBag}>
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-16 opacity-40">
                            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent animate-spin rounded-full mb-3" />
                            <p className="text-sm">Loading purchase orders...</p>
                        </div>
                    ) : pos.length === 0 ? (
                        <div className="text-center py-16 opacity-40 italic">
                            <FiAlertCircle size={40} className="mx-auto mb-3" />
                            <p className="text-sm">No purchase orders found.</p>
                        </div>
                    ) : (
                        pos.map((po, i) => (
                            <div key={i} className={`flex justify-between items-center p-4 rounded-xl border ${theme.borderColor} hover:border-blue-500/40 transition-all`}>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className={`font-bold ${theme.textPrimary}`}>{po.po_number}</p>
                                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                            po.status === 'Approved' || po.status === 'Confirmed' ? 'bg-green-100 text-green-700' :
                                            po.status === 'Received' ? 'bg-blue-100 text-blue-700' :
                                            'bg-amber-100 text-amber-700'
                                        }`}>
                                            {po.status === 'Approved' || po.status === 'Confirmed' ? 'Confirmed' : po.status}
                                        </span>
                                    </div>
                                    <p className={`text-xs ${theme.textSecondary} mt-0.5`}>
                                        {po.created_at ? formatDate(po.created_at) : 'N/A'} • {po.items?.length || 0} items • {formatMoney(Number(po.total_amount || 0))}
                                    </p>
                                </div>
                                <button
                                    onClick={() => navigate(`/srm/pos/${po.id}`)}
                                    className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-600 font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5"
                                >
                                    <FiEye size={14} />
                                    <span>View PO</span>
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </DashboardCard>

            <motion.div
                whileHover={{ scale: 1.01 }}
                className={`p-8 rounded-3xl border ${theme.borderColor} ${theme.cardBg} flex flex-col justify-between relative overflow-hidden group`}
            >
                <div className="absolute -top-12 -right-12 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl group-hover:bg-orange-500/10 transition-colors" />

                <div className="relative z-10">
                    <div className="w-16 h-16 rounded-2xl bg-orange-600 flex items-center justify-center text-white mb-6 shadow-xl shadow-orange-500/30">
                        <FiTruck size={32} />
                    </div>
                    <h3 className={`text-2xl font-black mb-3 ${theme.headingText}`}>Procurement Opportunities</h3>
                    <p className={`text-base ${theme.textSecondary} max-w-sm leading-relaxed mb-8`}>
                        Browse our current material requirements and submit your competitive supply quotes to our procurement team.
                    </p>
                </div>

                <div className="relative z-10 flex gap-4">
                    <button
                        onClick={() => navigate('/srm/catalog')}
                        className="px-8 py-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-orange-500/25 active:scale-95 flex items-center gap-3"
                    >
                        Enter Procurement Catalog
                        <FiArrowRight />
                    </button>
                    <button
                        onClick={() => navigate('/srm/pos')}
                        className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/25 active:scale-95 flex items-center gap-3"
                    >
                        All Purchase Orders
                        <FiArrowRight />
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

const ClientDashboard: React.FC = () => {
    const { theme } = useTheme();
    const { user, isCustomer, isSupplier } = useAuth();

    return (
        <motion.div
            className={`p-6 space-y-6 min-h-screen ${theme.mainBg}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
        >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
                        Welcome back, <span className="text-blue-600 dark:text-blue-400">{user?.name}</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>
                        {isCustomer ? 'Your customer portal overview' : isSupplier ? 'Your supplier portal overview' : 'Client side portal overview'}
                    </p>
                </div>

                <div className={`hidden md:flex items-center gap-4 p-1.5 rounded-2xl border transition-all duration-300 ${theme.cardBg} ${theme.borderColor}`}>
                    <CurrencyDevSwitcher />
                    <ThemeToggle />
                    <div className="h-10 px-4 flex items-center rounded-xl text-sm font-semibold border border-transparent">
                        {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                </div>
            </div>

            {isCustomer ? (
                <CustomerDashboard />
            ) : isSupplier ? (
                <SupplierDashboard />
            ) : (
                <div className="text-center py-20">
                    <FiAlertCircle className="mx-auto text-4xl text-gray-400 mb-4" />
                    <p className="text-gray-500">Dashboard not available for your role.</p>
                </div>
            )}
        </motion.div>
    );
};

export default ClientDashboard;


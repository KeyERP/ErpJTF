import React, { useState, useRef } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { FiPrinter, FiMail, FiCalendar, FiSearch, FiFileText, FiPackage, FiArrowLeft } from 'react-icons/fi';
import EmailReportModal from '../../components/EmailReportModal';

// ── Types ─────────────────────────────────────────────────────────────────────
interface MRSItem {
    sNo: string;
    description: string;
    qty: number;
    unit?: string;
}

interface MRSEntry {
    id: number;
    mrsNo: string;
    customer: string;
    invoiceNo: string;
    doNo: string;
    location: string;
    items: MRSItem[];
}

// ── Sample data (mirrors physical MRS form structure) ─────────────────────────
const SAMPLE_MRS_DATA: MRSEntry[] = [
    {
        id: 1,
        mrsNo: 'MRS-2024-001',
        customer: 'AL MASOOD CONTRACTING',
        invoiceNo: 'INV-2024-0312',
        doNo: 'DO-2024-0101',
        location: 'WAREHOUSE A',
        items: [
            { sNo: 'ITM-001', description: 'STEEL PIPE 2" SCH 40 GI', qty: 12, unit: 'PCS' },
            { sNo: 'ITM-002', description: 'GATE VALVE 2" PN16', qty: 4, unit: 'NOS' },
            { sNo: 'ITM-003', description: 'ELBOW 90° 2" GI THREADED', qty: 8, unit: 'PCS' },
        ],
    },
    {
        id: 2,
        mrsNo: 'MRS-2024-002',
        customer: 'NATIONAL PETROLEUM CO.',
        invoiceNo: 'INV-2024-0315',
        doNo: 'DO-2024-0105',
        location: 'WAREHOUSE B',
        items: [
            { sNo: 'ITM-004', description: 'CABLE TRAY 100MM × 50MM × 2.5MM', qty: 20, unit: 'MTR' },
            { sNo: 'ITM-005', description: 'CONDUIT PIPE PVC 25MM', qty: 50, unit: 'MTR' },
        ],
    },
    {
        id: 3,
        mrsNo: 'MRS-2024-003',
        customer: 'GULF ENGINEERING SERVICES',
        invoiceNo: 'INV-2024-0320',
        doNo: 'DO-2024-0110',
        location: 'YARD STORE',
        items: [
            { sNo: 'ITM-006', description: 'ANGLE IRON 50×50×5MM', qty: 100, unit: 'KG' },
            { sNo: 'ITM-007', description: 'FLAT BAR 50×6MM MS', qty: 75, unit: 'KG' },
            { sNo: 'ITM-008', description: 'SQUARE HOLLOW SECTION 50×50×3MM', qty: 30, unit: 'MTR' },
            { sNo: 'ITM-009', description: 'WELDING ELECTRODE 3.2MM E7018', qty: 5, unit: 'PKT' },
        ],
    },
    {
        id: 4,
        mrsNo: 'MRS-2024-004',
        customer: 'ARABIAN CONSTRUCTION CO.',
        invoiceNo: 'INV-2024-0328',
        doNo: 'DO-2024-0118',
        location: 'SITE STORE',
        items: [
            { sNo: 'ITM-010', description: 'REINFORCEMENT BAR Y16 DEFORMED', qty: 500, unit: 'KG' },
            { sNo: 'ITM-011', description: 'REINFORCEMENT BAR Y12 DEFORMED', qty: 350, unit: 'KG' },
        ],
    },
    {
        id: 5,
        mrsNo: 'MRS-2024-005',
        customer: 'DELTA TECHNICAL SERVICES',
        invoiceNo: 'INV-2024-0335',
        doNo: 'DO-2024-0125',
        location: 'WAREHOUSE A',
        items: [
            { sNo: 'ITM-012', description: 'BALL VALVE SS304 1/2" FULL BORE', qty: 6, unit: 'NOS' },
            { sNo: 'ITM-013', description: 'PRESSURE GAUGE 0-10 BAR 63MM', qty: 3, unit: 'NOS' },
            { sNo: 'ITM-014', description: 'REDUCING BUSHING 1" × 1/2" GI', qty: 10, unit: 'PCS' },
        ],
    },
];

// ── Component ─────────────────────────────────────────────────────────────────
const MRSReport: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const printRef = useRef<HTMLDivElement>(null);

    const [dateRange, setDateRange] = useState({
        start: '2024-01-01',
        end: new Date().toISOString().slice(0, 10),
    });
    const [search, setSearch] = useState('');
    const [emailModalOpen, setEmailModalOpen] = useState(false);
    const navigate = useNavigate();

    const reportDate = new Date().toLocaleDateString('en-GB', {
        day: '2-digit', month: 'long', year: 'numeric',
    });

    // Filter data
    const filtered = SAMPLE_MRS_DATA.filter(entry => {
        const q = search.toLowerCase();
        return (
            !q ||
            entry.mrsNo.toLowerCase().includes(q) ||
            entry.customer.toLowerCase().includes(q) ||
            entry.invoiceNo.toLowerCase().includes(q) ||
            entry.doNo.toLowerCase().includes(q)
        );
    });

    // Grand total qty across all entries
    const grandTotalQty = filtered.reduce(
        (sum, e) => sum + e.items.reduce((s, i) => s + i.qty, 0),
        0,
    );

    // ── Print handler ──────────────────────────────────────────────────────────
    const handlePrint = () => {
        const printContent = printRef.current?.innerHTML;
        if (!printContent) return;
        const win = window.open('', '_blank', 'width=1000,height=700');
        if (!win) return;
        win.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>MRS Date-Wise Report</title>
                <style>
                    * { margin:0; padding:0; box-sizing:border-box; }
                    body { font-family: Arial, sans-serif; font-size: 11px; color: #000; background:#fff; }
                    .report-wrapper { padding: 16px 20px; }
                    /* Header */
                    .report-header { text-align:center; margin-bottom: 12px; }
                    .report-header .company { font-size:15px; font-weight:800; letter-spacing:1px; text-transform:uppercase; }
                    .report-header .title { font-size:13px; font-weight:700; margin-top:3px; text-decoration:underline; text-transform:uppercase; letter-spacing:.5px; }
                    .report-meta { display:flex; justify-content:space-between; font-size:10px; margin-bottom:10px; }
                    /* Table */
                    table { width:100%; border-collapse:collapse; }
                    th { background:#1e3a5f; color:#fff; font-size:10px; font-weight:700; padding:5px 7px; border:1px solid #1e3a5f; text-align:center; text-transform:uppercase; letter-spacing:.3px; }
                    td { padding:4px 7px; border:1px solid #999; font-size:10px; vertical-align:middle; }
                    .td-no { text-align:center; width:40px; font-weight:700; }
                    .td-mrs { text-align:center; width:110px; font-weight:600; color:#1e3a5f; }
                    .td-customer { text-align:left; font-weight:600; }
                    .td-inv { text-align:center; width:110px; }
                    .td-do  { text-align:center; width:100px; }
                    .td-loc { text-align:center; width:90px; }
                    .td-sno { text-align:center; width:90px; }
                    .td-desc { text-align:left; }
                    .td-qty { text-align:center; width:55px; font-weight:700; }
                    .item-row td { background:#fafafa; }
                    .item-row:nth-child(odd) td { background:#f4f7fb; }
                    .grand-total td { background:#1e3a5f; color:#fff; font-weight:700; font-size:11px; }
                    .section-divider td { background:#dbeafe; font-weight:700; font-size:10px; color:#1e3a5f; padding: 3px 7px; }
                    @page { size:A4 landscape; margin:12mm; }
                </style>
            </head>
            <body>
                <div class="report-wrapper">
                    ${printContent}
                </div>
            </body>
            </html>
        `);
        win.document.close();
        win.focus();
        setTimeout(() => { win.print(); win.close(); }, 500);
    };

    // ── Row counter (sequential across filtered list) ─────────────────────────
    let rowCounter = 0;

    // ── Card background style ─────────────────────────────────────────────────
    const cardBg = isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white border-gray-200';
    const inputCls = `rounded-xl border px-3 py-2 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400'}`;

    return (
        <div className="space-y-6">

            {/* ── Toolbar ──────────────────────────────────────────────────── */}
            <div className={`p-4 rounded-2xl border ${cardBg} shadow-sm`}>
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Icon + Title */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className={`p-2 rounded-2xl ${isDark ? 'bg-slate-700/70 hover:bg-slate-700 text-slate-100' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'} transition-all`}
                            title="Back"
                        >
                            <FiArrowLeft size={18} />
                        </button>
                        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-900/30">
                            <FiFileText size={20} className="text-white" />
                        </div>
                        <div>
                            <h2 className={`text-lg font-bold ${theme.textPrimary}`}>MRS Date-Wise Report</h2>
                            <p className={`text-xs ${theme.textSecondary}`}>Material Return Summary — Grouped by Date</p>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-wrap items-center gap-3 md:justify-end">
                        {/* Date Pickers */}
                        <div className="flex items-center gap-2">
                            <FiCalendar size={15} className={theme.textSecondary} />
                            <input type="date" value={dateRange.start}
                                onChange={e => setDateRange(p => ({ ...p, start: e.target.value }))}
                                className={inputCls} />
                            <span className={`text-xs ${theme.textSecondary}`}>to</span>
                            <input type="date" value={dateRange.end}
                                onChange={e => setDateRange(p => ({ ...p, end: e.target.value }))}
                                className={inputCls} />
                        </div>

                        {/* Search */}
                        <div className="relative">
                            <FiSearch size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${theme.textSecondary}`} />
                            <input
                                type="text"
                                placeholder="Search MRS / Customer…"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className={`${inputCls} pl-8 w-52`}
                            />
                        </div>

                        {/* Action buttons */}
                        <button
                            onClick={handlePrint}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all hover:scale-105 active:scale-95 shadow-md shadow-blue-900/20"
                        >
                            <FiPrinter size={16} /> Print
                        </button>
                        <button
                            onClick={() => setEmailModalOpen(true)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition-all hover:scale-105 active:scale-95 ${isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                        >
                            <FiMail size={16} /> Email
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Summary Cards ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Total MRS', value: filtered.length, color: 'blue', icon: FiFileText },
                    { label: 'Total Items', value: filtered.reduce((s, e) => s + e.items.length, 0), color: 'purple', icon: FiPackage },
                    { label: 'Total Qty', value: grandTotalQty, color: 'emerald', icon: FiPackage },
                    { label: 'Customers', value: new Set(filtered.map(e => e.customer)).size, color: 'amber', icon: FiSearch },
                ].map(c => (
                    <div key={c.label} className={`p-4 rounded-2xl border ${cardBg} shadow-sm flex items-center gap-3`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-${c.color}-500/15`}>
                            <c.icon size={18} className={`text-${c.color}-500`} />
                        </div>
                        <div>
                            <p className={`text-xs font-medium ${theme.textSecondary}`}>{c.label}</p>
                            <p className={`text-xl font-bold ${theme.textPrimary}`}>{c.value.toLocaleString()}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Report Table (screen + print) ──────────────────────────────── */}
            <div className={`rounded-2xl border ${cardBg} shadow-sm overflow-hidden`}>

                {/* Printable area ─────────────────────────────────────────── */}
                <div ref={printRef}>

                    {/* Print Header */}
                    <div className="report-header" style={{ display: 'none' }}>
                        <div className="company">VIS ERP SYSTEM</div>
                        <div className="title">MRS Date-Wise Report</div>
                    </div>
                    <div className="report-meta" style={{ display: 'none' }}>
                        <span>Date: {reportDate}</span>
                        <span>Period: {dateRange.start} — {dateRange.end}</span>
                        <span>Total MRS: {filtered.length}</span>
                    </div>

                    {/* Screen header for report area */}
                    <div className={`px-6 py-4 border-b ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-gray-100 bg-gray-50/80'}`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className={`text-xs font-semibold uppercase tracking-widest ${theme.textSecondary} mb-0.5`}>VIS ERP SYSTEM</p>
                                <h3 className={`text-base font-bold ${theme.textPrimary} underline`}>MRS DATE-WISE REPORT</h3>
                            </div>
                            <div className={`text-right text-xs ${theme.textSecondary}`}>
                                <p>Report Date: <span className="font-semibold">{reportDate}</span></p>
                                <p>Period: <span className="font-semibold">{dateRange.start} — {dateRange.end}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            {/* Head */}
                            <thead>
                                <tr className="bg-[#1e3a5f] text-white uppercase text-[10px] tracking-wider">
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-10">No.</th>
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-28">MRS No</th>
                                    <th className="py-3 px-3 text-left   border border-[#2d4e7a]">Customer</th>
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-32">Invoice No</th>
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-28">D/O No</th>
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-28">Location</th>
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-24">S/No</th>
                                    <th className="py-3 px-3 text-left   border border-[#2d4e7a]">Description (Items)</th>
                                    <th className="py-3 px-3 text-center border border-[#2d4e7a] w-14">Qty</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className={`py-10 text-center text-sm ${theme.textSecondary}`}>
                                            No MRS records found.
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((entry, eIdx) => {
                                        rowCounter++;
                                        const isEven = eIdx % 2 === 0;
                                        const sectionBg = isDark
                                            ? (isEven ? 'bg-slate-800/70' : 'bg-slate-800/40')
                                            : (isEven ? 'bg-blue-50/40' : 'bg-white');
                                        const itemBgBase = isDark
                                            ? (isEven ? 'bg-slate-800/50' : 'bg-slate-700/30')
                                            : (isEven ? 'bg-white' : 'bg-gray-50/60');

                                        return entry.items.map((item, iIdx) => {
                                            const isFirstItem = iIdx === 0;
                                            const totalRows = entry.items.length;
                                            const entryTotalQty = entry.items.reduce((s, i) => s + i.qty, 0);

                                            return (
                                                <React.Fragment key={`${entry.id}-${iIdx}`}>
                                                    <tr className={`${itemBgBase} border-b ${isDark ? 'border-slate-700/50' : 'border-gray-100'} hover:bg-blue-50/30 transition-colors`}>
                                                        {/* Merged cells: rowspan for parent fields */}
                                                        {isFirstItem && (
                                                            <>
                                                                <td
                                                                    rowSpan={totalRows}
                                                                    className={`text-center px-3 py-2 font-bold border-r ${isDark ? 'border-slate-700/50 text-slate-200' : 'border-gray-200 text-gray-800'} align-middle text-sm`}
                                                                >
                                                                    {rowCounter}
                                                                </td>
                                                                <td
                                                                    rowSpan={totalRows}
                                                                    className={`text-center px-3 py-2 font-semibold border-r ${isDark ? 'border-slate-700/50 text-blue-400' : 'border-gray-200 text-blue-700'} align-middle`}
                                                                >
                                                                    {entry.mrsNo}
                                                                </td>
                                                                <td
                                                                    rowSpan={totalRows}
                                                                    className={`px-3 py-2 font-semibold border-r ${isDark ? 'border-slate-700/50 text-slate-100' : 'border-gray-200 text-gray-800'} align-middle max-w-[180px]`}
                                                                >
                                                                    {entry.customer}
                                                                </td>
                                                                <td
                                                                    rowSpan={totalRows}
                                                                    className={`text-center px-3 py-2 border-r ${isDark ? 'border-slate-700/50 text-slate-300' : 'border-gray-200 text-gray-600'} align-middle`}
                                                                >
                                                                    {entry.invoiceNo}
                                                                </td>
                                                                <td
                                                                    rowSpan={totalRows}
                                                                    className={`text-center px-3 py-2 border-r ${isDark ? 'border-slate-700/50 text-slate-300' : 'border-gray-200 text-gray-600'} align-middle`}
                                                                >
                                                                    {entry.doNo}
                                                                </td>
                                                                <td
                                                                    rowSpan={totalRows}
                                                                    className={`text-center px-3 py-2 border-r ${isDark ? 'border-slate-700/50 text-slate-300' : 'border-gray-200 text-gray-600'} align-middle`}
                                                                >
                                                                    {entry.location}
                                                                </td>
                                                            </>
                                                        )}
                                                        {/* Item-level cells */}
                                                        <td className={`text-center px-3 py-1.5 border-r ${isDark ? 'border-slate-700/50 text-slate-400' : 'border-gray-200 text-gray-500'} font-mono text-[11px]`}>
                                                            {item.sNo}
                                                        </td>
                                                        <td className={`px-3 py-1.5 border-r ${isDark ? 'border-slate-700/50 text-slate-200' : 'border-gray-200 text-gray-700'}`}>
                                                            {item.description}
                                                            {item.unit && (
                                                                <span className={`ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded ${isDark ? 'bg-slate-600 text-slate-300' : 'bg-gray-100 text-gray-500'}`}>
                                                                    {item.unit}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className={`text-center px-3 py-1.5 font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                                            {item.qty}
                                                        </td>
                                                    </tr>

                                                    {/* Sub-total row per MRS entry */}
                                                    {iIdx === totalRows - 1 && (
                                                        <tr className={`${isDark ? 'bg-slate-700/60 text-slate-300' : 'bg-blue-100/70 text-blue-900'} text-[10px] font-semibold`}>
                                                            <td colSpan={6} />
                                                            <td colSpan={2} className={`px-3 py-1.5 text-right border-t ${isDark ? 'border-slate-600' : 'border-blue-200'}`}>
                                                                Sub-total ({entry.items.length} items):
                                                            </td>
                                                            <td className={`text-center px-3 py-1.5 border-t ${isDark ? 'border-slate-600' : 'border-blue-200'} font-bold`}>
                                                                {entryTotalQty}
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        });
                                    })
                                )}

                                {/* Grand Total */}
                                {filtered.length > 0 && (
                                    <tr className="bg-[#1e3a5f] text-white font-bold text-xs">
                                        <td colSpan={6} className="px-3 py-3" />
                                        <td colSpan={2} className="px-3 py-3 text-right uppercase tracking-wide">
                                            Grand Total ({filtered.length} MRS, {filtered.reduce((s, e) => s + e.items.length, 0)} Items):
                                        </td>
                                        <td className="px-3 py-3 text-center text-base">{grandTotalQty}</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Print footer (hidden on screen) */}
                    <div className="print-footer" style={{ display: 'none', marginTop: 16, fontSize: 9, color: '#666', textAlign: 'center' }}>
                        Generated by VIS ERP System — {reportDate} — Confidential
                    </div>
                </div>
            </div>

            {/* Print-specific styles injected into the host document */}
            <style>{`
                @media print {
                    body > *:not(#print-portal) { display: none !important; }
                    .report-header, .report-meta, .print-footer { display: block !important; }
                }
            `}</style>

            {/* Email Modal */}
            <EmailReportModal
                isOpen={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                domain="mrs"
                reportType="datewise"
                filters={{
                    startDate: dateRange.start,
                    endDate: dateRange.end,
                }}
            />
        </div>
    );
};

export default MRSReport;



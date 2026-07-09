import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import {
    FiPrinter, FiMail, FiCalendar, FiSearch, FiRefreshCw,
    FiActivity, FiArrowUpRight, FiArrowDownRight, FiBox, FiArrowLeft
} from 'react-icons/fi';
import EmailReportModal from '../../components/EmailReportModal';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

// ── Types ─────────────────────────────────────────────────────────────────────
interface TxnRow {
    date: string;
    doc_no: string;
    transaction_type: string;   // ISSUE | GRN | ADJUSTMENT
    transaction_name: string;   // stock_location_issued | stock_grn_received | …
    txn_direction: string;      // deduct | add | adjust
    quantity: number;
    lot_number?: string;
    serial_number?: string;
    item_name: string;
    stock_no: string;
    uom: string;
    warehouse_name: string;
    location_code: string;
    // computed
    balance?: number;
}

interface StockItem {
    id: number | string;
    description: string;
    stock_number?: string;
    uom?: string;
    unit_of_measure?: string;
}

interface Location {
    id: number | string;
    location_code: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt = (d: string) => {
    try {
        const dt = new Date(d);
        if (isNaN(dt.getTime())) return d;
        // "2025-05-14 12:07:44" format
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())} `
            + `${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;
    } catch { return d; }
};

// ── Sample fallback data ───────────────────────────────────────────────────────
const SAMPLE_DATA: TxnRow[] = [
    { date: '2025-05-14T12:07:44', doc_no: 'SLC001649', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-14T12:09:09', doc_no: 'SLC001651', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-15T11:06:33', doc_no: 'SLC001654', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-15T11:12:30', doc_no: 'SLC001656', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-15T11:15:36', doc_no: 'SLC001657', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -252, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-15T11:17:14', doc_no: 'SLC001658', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-15T11:20:38', doc_no: 'SLC001659', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-16T10:04:47', doc_no: 'SLC001664', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-16T10:06:12', doc_no: 'SLC001665', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
    { date: '2025-05-16T12:17:22', doc_no: 'SLC001667', transaction_type: 'ISSUE', transaction_name: 'stock_location_issued', txn_direction: 'deduct', quantity: -504, item_name: 'GI Rectangular Tube, 100 x 50 x 1.6 MM, Janatha', stock_no: 'GRJ0516', uom: 'Bar/Kg', warehouse_name: 'Main', location_code: 'JTF' },
];

// ── Component ─────────────────────────────────────────────────────────────────
const StockTransactionReport: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const printRef = useRef<HTMLDivElement>(null);

    const [items, setItems] = useState<StockItem[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [selectedItem, setSelectedItem] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');
    const [dateRange, setDateRange] = useState({ start: '', end: '' });

    const [rows, setRows] = useState<TxnRow[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [usingSample, setUsingSample] = useState(false);
    const [emailModalOpen, setEmailModalOpen] = useState(false);
    const navigate = useNavigate();

    const LIMIT = 50;

    const reportDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

    // ── Fetch metadata ────────────────────────────────────────────────────────
    useEffect(() => {
        (async () => {
            try {
                const [iRes, lRes] = await Promise.all([
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/master/locations'),
                ]);
                if (iRes.ok) { const d = await iRes.json(); setItems(Array.isArray(d) ? d : d.data || []); }
                if (lRes.ok) { const d = await lRes.json(); setLocations(Array.isArray(d) ? d : d.data || []); }
            } catch { /* metadata optional */ }
        })();
    }, []);

    // ── Fetch transactions ────────────────────────────────────────────────────
    const fetchData = useCallback(async (pg: number = 1) => {
        setLoading(true);
        setUsingSample(false);
        try {
            const q = new URLSearchParams({
                startDate: dateRange.start,
                endDate: dateRange.end,
                itemId: selectedItem,
                locationId: selectedLocation,
                page: pg.toString(),
                limit: LIMIT.toString(),
            });
            const res = await authenticatedFetch(`/api/reports/inventory/activity_history?${q}`);
            if (res.ok) {
                const json = await res.json();
                const data: TxnRow[] = json.data || [];
                setTotalCount(json.meta?.total ?? json.total ?? data.length);
                // Compute running balance
                let bal = 0;
                const withBal = data.map(r => { bal += Number(r.quantity); return { ...r, balance: bal }; });
                setRows(withBal);
                if (withBal.length === 0) { setUsingSample(true); setRows(addBalance(SAMPLE_DATA)); }
            } else {
                setUsingSample(true); setRows(addBalance(SAMPLE_DATA));
            }
        } catch {
            setUsingSample(true); setRows(addBalance(SAMPLE_DATA));
        } finally {
            setLoading(false);
        }
    }, [dateRange, selectedItem, selectedLocation]);

    function addBalance(data: TxnRow[]) {
        let bal = 0;
        return data.map(r => { bal += Number(r.quantity); return { ...r, balance: bal }; });
    }

    useEffect(() => { fetchData(1); setPage(1); }, []); // initial load with sample

    const handleSearch = () => { setPage(1); fetchData(1); };

    // ── Derived header info from first row ───────────────────────────────────
    const firstRow = rows[0];
    const headerStockNo    = firstRow?.stock_no    || '—';
    const headerDesc       = firstRow?.item_name   || '—';
    const headerUom        = firstRow?.uom         || '—';
    const headerLocation   = firstRow?.location_code || firstRow?.warehouse_name || '—';

    // ── Print ────────────────────────────────────────────────────────────────
    const handlePrint = () => {
        const content = printRef.current?.innerHTML;
        if (!content) return;
        const win = window.open('', '_blank', 'width=1100,height=750');
        if (!win) return;
        win.document.write(`<!DOCTYPE html><html><head><title>Item-wise Transaction History Report</title>
        <style>
            *{margin:0;padding:0;box-sizing:border-box}
            body{font-family:Arial,sans-serif;font-size:11px;color:#000;background:#fff;padding:20px}
            .rpt-title{font-size:16px;font-weight:800;margin-bottom:12px}
            .rpt-info{display:grid;grid-template-columns:1fr 1fr auto auto;gap:4px 24px;margin-bottom:14px;font-size:11px}
            .rpt-info .lbl{font-weight:700;color:#333}
            .rpt-info .val{color:#000}
            .rpt-info .right{text-align:right}
            hr{border:none;border-top:1px solid #000;margin-bottom:10px}
            table{width:100%;border-collapse:collapse}
            thead tr th{border-bottom:2px solid #000;padding:4px 6px;text-align:left;font-size:10px;font-weight:700}
            thead tr th.r{text-align:right}
            tbody tr td{padding:3px 6px;font-size:10px;vertical-align:top;border-bottom:1px solid #e0e0e0}
            tbody tr td.r{text-align:right;font-variant-numeric:tabular-nums}
            tbody tr td.neg{color:#cc0000}
            tbody tr td.pos{color:#006600}
            .grand{font-weight:700;background:#f0f0f0}
            @page{size:A4 landscape;margin:12mm}
        </style></head><body>${content}</body></html>`);
        win.document.close();
        setTimeout(() => { win.print(); win.close(); }, 400);
    };

    // ── Styles helpers ───────────────────────────────────────────────────────
    const card  = isDark ? 'bg-slate-800/60 border-slate-700/50' : 'bg-white border-gray-200';
    const input = `rounded-xl border px-3 py-2 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${isDark ? 'bg-slate-700 border-slate-600 text-white placeholder-slate-400' : 'bg-white border-gray-200 text-gray-800'}`;

    const totalPages = Math.ceil(totalCount / LIMIT);

    return (
        <div className="space-y-5">

            {/* ── Filter toolbar ───────────────────────────────────────── */}
            <div className={`p-5 rounded-2xl border ${card} shadow-sm`}>
                <div className="flex flex-col md:flex-row md:items-end gap-4 flex-wrap">

                    {/* Title */}
                    <div className="flex items-center gap-3 mr-2">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className={`p-2 rounded-2xl ${isDark ? 'bg-slate-700/70 hover:bg-slate-700 text-slate-100' : 'bg-slate-100 hover:bg-slate-200 text-slate-900'} transition-all`}
                            title="Back"
                        >
                            <FiArrowLeft size={18} />
                        </button>
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md">
                            <FiActivity size={19} className="text-white" />
                        </div>
                        <div>
                            <h2 className={`text-base font-bold ${theme.textPrimary}`}>Stock Item-Wise Transaction History</h2>
                            <p className={`text-xs ${theme.textSecondary}`}>Item-wise transaction log with running balance</p>
                        </div>
                    </div>

                    {/* Stock Item */}
                    <div className="flex flex-col gap-1">
                        <label className={`text-[10px] font-bold uppercase tracking-wider ${theme.textSecondary}`}>Stock Item</label>
                        <select value={selectedItem} onChange={e => setSelectedItem(e.target.value)} className={`${input} w-52`}>
                            <option value="">All Items</option>
                            {items.map(i => <option key={i.id} value={i.id}>{i.stock_number ? `[${i.stock_number}] ` : ''}{i.description}</option>)}
                        </select>
                    </div>

                    {/* Location */}
                    <div className="flex flex-col gap-1">
                        <label className={`text-[10px] font-bold uppercase tracking-wider ${theme.textSecondary}`}>Location</label>
                        <select value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)} className={`${input} w-36`}>
                            <option value="">All Locations</option>
                            {locations.map(l => <option key={l.id} value={l.id}>{l.location_code}</option>)}
                        </select>
                    </div>

                    {/* Dates */}
                    <div className="flex items-end gap-2">
                        <div className="flex flex-col gap-1">
                            <label className={`text-[10px] font-bold uppercase tracking-wider ${theme.textSecondary}`}>From</label>
                            <input type="date" value={dateRange.start} onChange={e => setDateRange(p => ({ ...p, start: e.target.value }))} className={input} />
                        </div>
                        <div className="flex flex-col gap-1">
                            <label className={`text-[10px] font-bold uppercase tracking-wider ${theme.textSecondary}`}>To</label>
                            <input type="date" value={dateRange.end} onChange={e => setDateRange(p => ({ ...p, end: e.target.value }))} className={input} />
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-end gap-2 ml-auto">
                        <button onClick={handleSearch} disabled={loading}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-all hover:scale-105 active:scale-95 disabled:opacity-50 shadow-md shadow-indigo-900/20">
                            <FiSearch size={15} className={loading ? 'animate-spin' : ''} />
                            {loading ? 'Loading…' : 'Search'}
                        </button>
                        <button onClick={handlePrint}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all hover:scale-105 active:scale-95 shadow-md shadow-blue-900/20">
                            <FiPrinter size={15} /> Print
                        </button>
                        <button onClick={() => setEmailModalOpen(true)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold transition-all hover:scale-105 active:scale-95 ${isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>
                            <FiMail size={15} /> Email
                        </button>
                    </div>
                </div>

                {usingSample && (
                    <p className="mt-3 text-xs text-amber-500 font-semibold flex items-center gap-1">
                        ⚠ Showing sample data — connect to backend or select an item to load real transactions.
                    </p>
                )}
            </div>

            {/* ── Summary cards ────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: 'Transactions', value: totalCount || rows.length, icon: FiActivity, color: 'indigo' },
                    { label: 'Total Issued', value: Math.abs(rows.filter(r => r.txn_direction === 'deduct').reduce((s, r) => s + r.quantity, 0)), icon: FiArrowDownRight, color: 'rose' },
                    { label: 'Total Received', value: rows.filter(r => r.txn_direction === 'add').reduce((s, r) => s + r.quantity, 0), icon: FiArrowUpRight, color: 'emerald' },
                    { label: 'Running Balance', value: rows.length ? (rows[rows.length - 1].balance ?? 0) : 0, icon: FiBox, color: 'blue' },
                ].map(c => (
                    <div key={c.label} className={`p-4 rounded-2xl border ${card} shadow-sm flex items-center gap-3`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-${c.color}-500/15`}>
                            <c.icon size={18} className={`text-${c.color}-500`} />
                        </div>
                        <div>
                            <p className={`text-xs font-medium ${theme.textSecondary}`}>{c.label}</p>
                            <p className={`text-xl font-bold ${theme.textPrimary}`}>{Number(c.value).toLocaleString()}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Report table ─────────────────────────────────────────── */}
            <div className={`rounded-2xl border ${card} shadow-sm overflow-hidden`}>

                {/* ── Printable wrapper ─────────────────────────────────── */}
                <div ref={printRef}>

                    {/* Report title */}
                    <div className={`px-6 py-5 border-b ${isDark ? 'border-slate-700 bg-slate-800/80' : 'border-gray-100 bg-gray-50/70'}`}>
                        <h3 className={`text-base font-black ${theme.textPrimary} mb-3`} style={{ fontSize: 16 }}>
                            Item-wise Transaction History Report
                        </h3>
                        <hr className={`mb-3 ${isDark ? 'border-slate-600' : 'border-gray-300'}`} />

                        {/* Item header: Stock No | Description | U/M | Location */}
                        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-x-8 gap-y-1 text-xs">
                            <span className={`font-bold ${theme.textSecondary}`}>Stock No</span>
                            <span className={`font-bold ${theme.textSecondary}`}>Description</span>
                            <span className={`font-bold text-right ${theme.textSecondary}`}>U/M</span>
                            <span className={`font-bold text-right ${theme.textSecondary}`}>Location</span>

                            <span className={`font-semibold text-indigo-500`}>{headerStockNo}</span>
                            <span className={`${theme.textPrimary} font-medium`}>{headerDesc}</span>
                            <span className={`text-right ${theme.textPrimary} font-medium`}>{headerUom}</span>
                            <span className={`text-right ${theme.textPrimary} font-medium`}>{headerLocation}</span>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className={`${isDark ? 'bg-slate-800/60 text-slate-300' : 'bg-gray-50 text-gray-600'} text-[10px] font-bold uppercase tracking-wide border-b ${isDark ? 'border-slate-700' : 'border-gray-200'}`}>
                                    <th className="px-3 py-3 text-center w-10">#</th>
                                    <th className="px-3 py-3 text-left w-40">Transaction Date</th>
                                    <th className="px-3 py-3 text-left">Transaction Name</th>
                                    <th className="px-3 py-3 text-left w-28">Transaction Type</th>
                                    <th className="px-3 py-3 text-left w-28">Reference</th>
                                    <th className="px-3 py-3 text-right w-20">Qty</th>
                                    <th className="px-3 py-3 text-right w-24">Balance</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan={7} className={`py-12 text-center text-sm ${theme.textSecondary}`}>
                                            <div className="flex items-center justify-center gap-2">
                                                <FiRefreshCw size={16} className="animate-spin text-indigo-500" />
                                                Loading transactions…
                                            </div>
                                        </td>
                                    </tr>
                                ) : rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className={`py-12 text-center text-sm ${theme.textSecondary}`}>
                                            No transactions found for the selected criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row, idx) => {
                                        const isDeduct = row.txn_direction === 'deduct';
                                        const isAdd    = row.txn_direction === 'add';
                                        const rowBg = isDark
                                            ? (idx % 2 === 0 ? 'bg-slate-800/40' : 'bg-slate-800/20')
                                            : (idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/60');

                                        return (
                                            <tr key={idx}
                                                className={`${rowBg} border-b ${isDark ? 'border-slate-700/40' : 'border-gray-100'} hover:bg-indigo-50/20 transition-colors`}>
                                                {/* # */}
                                                <td className={`px-3 py-2 text-center font-bold ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                                                    {(page - 1) * LIMIT + idx + 1}
                                                </td>
                                                {/* Transaction Date */}
                                                <td className={`px-3 py-2 font-mono text-[11px] ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>
                                                    {fmt(row.date)}
                                                </td>
                                                {/* Transaction Name */}
                                                <td className={`px-3 py-2 ${isDark ? 'text-slate-300' : 'text-gray-700'}`}>
                                                    {row.transaction_name}
                                                </td>
                                                {/* Transaction Type */}
                                                <td className="px-3 py-2">
                                                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold
                                                        ${isDeduct ? (isDark ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-50 text-rose-700 border border-rose-200') :
                                                          isAdd    ? (isDark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-700 border border-emerald-200') :
                                                                     (isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-50 text-amber-700 border border-amber-200')}`}>
                                                        {row.txn_direction}
                                                    </span>
                                                </td>
                                                {/* Reference */}
                                                <td className={`px-3 py-2 font-semibold ${isDark ? 'text-indigo-400' : 'text-indigo-700'}`}>
                                                    {row.doc_no || '—'}
                                                </td>
                                                {/* Qty */}
                                                <td className={`px-3 py-2 text-right font-bold tabular-nums
                                                    ${isDeduct ? (isDark ? 'text-rose-400' : 'text-rose-600') :
                                                      isAdd    ? (isDark ? 'text-emerald-400' : 'text-emerald-700') :
                                                                 (isDark ? 'text-amber-400' : 'text-amber-700')}`}>
                                                    {Number(row.quantity).toFixed(2)}
                                                </td>
                                                {/* Balance */}
                                                <td className={`px-3 py-2 text-right font-black tabular-nums text-[12px]
                                                    ${(row.balance ?? 0) < 0 ? (isDark ? 'text-rose-400' : 'text-rose-600') :
                                                      (row.balance ?? 0) > 0 ? (isDark ? 'text-emerald-400' : 'text-emerald-700') :
                                                                               (isDark ? 'text-slate-400' : 'text-gray-500')}`}>
                                                    {Number(row.balance ?? 0).toFixed(0)}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}

                                {/* Grand total row */}
                                {rows.length > 0 && (
                                    <tr className="bg-[#1e3a5f] text-white text-xs font-bold">
                                        <td colSpan={5} className="px-3 py-3 text-right uppercase tracking-wide">
                                            Total ({rows.length} transactions):
                                        </td>
                                        <td className="px-3 py-3 text-right tabular-nums">
                                            {rows.reduce((s, r) => s + Number(r.quantity), 0).toFixed(2)}
                                        </td>
                                        <td className="px-3 py-3 text-right tabular-nums text-base">
                                            {Number(rows[rows.length - 1]?.balance ?? 0).toFixed(0)}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Print footer */}
                    <div style={{ display: 'none', marginTop: 16, fontSize: 9, color: '#666', textAlign: 'center' }}
                        className="print-footer">
                        Generated by VIS ERP System — {reportDate} — Confidential
                    </div>
                </div>

                {/* ── Pagination ────────────────────────────────────────── */}
                {totalPages > 1 && (
                    <div className={`px-5 py-3 border-t ${isDark ? 'border-slate-700' : 'border-gray-100'} flex items-center justify-between`}>
                        <p className={`text-xs font-semibold ${theme.textSecondary}`}>
                            Showing {(page - 1) * LIMIT + 1}–{Math.min(page * LIMIT, totalCount)} of {totalCount}
                        </p>
                        <div className="flex gap-2">
                            <button onClick={() => { setPage(p => p - 1); fetchData(page - 1); }} disabled={page === 1}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all disabled:opacity-30 ${isDark ? 'border-slate-700 hover:bg-slate-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                                ← Prev
                            </button>
                            <span className={`px-3 py-1.5 rounded-lg text-xs font-black ${isDark ? 'bg-slate-700 text-indigo-400' : 'bg-indigo-50 text-indigo-700'}`}>
                                {page} / {totalPages}
                            </span>
                            <button onClick={() => { setPage(p => p + 1); fetchData(page + 1); }} disabled={page >= totalPages}
                                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all disabled:opacity-30 ${isDark ? 'border-slate-700 hover:bg-slate-700' : 'border-gray-200 hover:bg-gray-50'}`}>
                                Next →
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Email modal */}
            <EmailReportModal
                isOpen={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                domain="inventory"
                reportType="activity_history"
                filters={{ startDate: dateRange.start, endDate: dateRange.end, itemId: selectedItem, locationId: selectedLocation }}
            />
        </div>
    );
};

export default StockTransactionReport;



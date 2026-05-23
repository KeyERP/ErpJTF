import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { demandDistributionService } from '../../services/demandDistributionService';
import {
  Truck,
  Package,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  RefreshCw,
  ArrowRight,
  XCircle,
  ReceiptText,
  ClipboardList,
} from 'lucide-react';
import toast from 'react-hot-toast';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface PipelineItem {
  id: number;
  request_number: string;
  request_status: string;
  request_date: string;
  user_name: string;
  user_id: number;
  notes: string;
  created_at: string;
  stage: string;
  items: { stock_number: string; item_description: string; uom: string; quantity: number }[];
  delivery_orders: {
    id: number;
    do_number: string;
    do_date: string;
    do_status: number;
    invoices: { id: number; invoice_number: string; invoice_date: string; grand_total: number; delivery_status: string }[];
  }[];
  direct_invoices: { id: number; invoice_number: string; invoice_date: string; grand_total: number }[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
const STAGE_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode; step: number }> = {
  pending:    { label: 'Pending',    step: 0, color: 'text-slate-400',  icon: <Clock      size={14} /> },
  approved:   { label: 'Approved',   step: 1, color: 'text-blue-500',   icon: <CheckCircle2 size={14} /> },
  processing: { label: 'Processing', step: 2, color: 'text-amber-500',  icon: <Package    size={14} /> },
  do_created: { label: 'DO Created', step: 3, color: 'text-indigo-500', icon: <Truck      size={14} /> },
  invoiced:   { label: 'Invoiced',   step: 4, color: 'text-violet-500', icon: <ReceiptText size={14} /> },
  delivered:  { label: 'Delivered',  step: 5, color: 'text-emerald-500', icon: <CheckCircle2 size={14} /> },
  rejected:   { label: 'Rejected',   step: -1, color: 'text-red-500',   icon: <XCircle    size={14} /> },
};

const PIPELINE_STEPS = ['approved', 'processing', 'do_created', 'invoiced', 'delivered'];

function StageBadge({ stage }: { stage: string }) {
  const cfg = STAGE_CONFIG[stage] || STAGE_CONFIG.pending;
  const bg: Record<string, string> = {
    pending:    'bg-slate-100 text-slate-600 border-slate-200',
    approved:   'bg-blue-50 text-blue-700 border-blue-200',
    processing: 'bg-amber-50 text-amber-700 border-amber-200',
    do_created: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    invoiced:   'bg-violet-50 text-violet-700 border-violet-200',
    delivered:  'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected:   'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${bg[stage] || bg.pending}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function PipelineStepBar({ stage }: { stage: string }) {
  const currentStep = STAGE_CONFIG[stage]?.step ?? 0;
  return (
    <div className="flex items-center gap-0 mt-3">
      {PIPELINE_STEPS.map((s, i) => {
        const cfg = STAGE_CONFIG[s];
        const done = cfg.step <= currentStep && stage !== 'rejected';
        const active = s === stage;
        return (
          <React.Fragment key={s}>
            <div className="flex flex-col items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs border-2 transition-all
                ${done
                  ? active
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-emerald-500 border-emerald-500 text-white'
                  : 'bg-white border-slate-300 text-slate-400'}`}>
                {done && !active ? <CheckCircle2 size={12} /> : <span>{i + 1}</span>}
              </div>
              <span className={`text-[9px] mt-0.5 font-medium whitespace-nowrap hidden md:block ${done ? 'text-slate-600' : 'text-slate-400'}`}>
                {cfg.label}
              </span>
            </div>
            {i < PIPELINE_STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 rounded transition-all ${done && cfg.step < currentStep ? 'bg-emerald-400' : 'bg-slate-200'}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────
const DistributionTracking: React.FC = () => {
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<PipelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('all');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  const fetchPipeline = useCallback(async () => {
    setLoading(true);
    try {
      const res = await demandDistributionService.getTrackingPipeline();
      if (res.success) setPipeline(res.data);
      else toast.error('Failed to load tracking data');
    } catch {
      toast.error('Failed to load tracking data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPipeline(); }, [fetchPipeline]);

  const toggleExpand = (id: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ── Filtered list ──
  const filtered = pipeline.filter(r => {
    const matchSearch =
      !search ||
      r.request_number.toLowerCase().includes(search.toLowerCase()) ||
      r.user_name.toLowerCase().includes(search.toLowerCase());
    const matchStage = filterStage === 'all' || r.stage === filterStage;
    return matchSearch && matchStage;
  });

  // ── Summary counts ──
  const counts = pipeline.reduce<Record<string, number>>((acc, r) => {
    acc[r.stage] = (acc[r.stage] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Distribution & Tracking</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Full pipeline: Demand Request → Delivery Order → Invoice → Delivered
          </p>
        </div>
        <button
          onClick={fetchPipeline}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl transition-all shadow-md font-medium text-sm"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { stage: 'approved',   label: 'Awaiting DO',   colorClass: 'from-blue-500 to-blue-600' },
          { stage: 'processing', label: 'Packing',       colorClass: 'from-amber-400 to-amber-500' },
          { stage: 'do_created', label: 'DO Created',    colorClass: 'from-indigo-500 to-indigo-600' },
          { stage: 'invoiced',   label: 'Invoiced',      colorClass: 'from-violet-500 to-violet-600' },
          { stage: 'delivered',  label: 'Delivered',     colorClass: 'from-emerald-500 to-emerald-600' },
        ].map(({ stage, label, colorClass }) => (
          <button
            key={stage}
            onClick={() => setFilterStage(prev => prev === stage ? 'all' : stage)}
            className={`bg-gradient-to-br ${colorClass} p-4 rounded-2xl text-white shadow-lg text-left transition-all hover:scale-105 active:scale-95 ${filterStage === stage ? 'ring-4 ring-white/50' : ''}`}
          >
            <p className="text-white/80 text-xs font-semibold uppercase tracking-wider">{label}</p>
            <p className="text-3xl font-bold mt-1">{counts[stage] || 0}</p>
          </button>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search by request number or user…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          value={filterStage}
          onChange={e => setFilterStage(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="all">All Stages</option>
          {Object.entries(STAGE_CONFIG).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </div>

      {/* ── Pipeline Cards ── */}
      <div className="space-y-3">
        {loading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 animate-pulse">
              <div className="h-4 bg-slate-100 rounded w-1/4 mb-3" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <ClipboardList className="mx-auto mb-3 opacity-20" size={56} />
            <p className="text-lg font-medium">No records match your filter</p>
            <p className="text-sm mt-1">Try changing the search or stage filter</p>
          </div>
        ) : (
          filtered.map(req => {
            const isOpen = expanded.has(req.id);
            const hasDO = req.delivery_orders.length > 0;
            const allInvoices = [
              ...req.delivery_orders.flatMap(d => d.invoices),
              ...req.direct_invoices
            ];
            const hasInvoice = allInvoices.length > 0;

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
              >
                {/* ── Card Header ── */}
                <div className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    {/* Left info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-bold text-slate-900 font-mono">{req.request_number}</span>
                        <StageBadge stage={req.stage} />
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        <span className="font-medium text-slate-700">{req.user_name}</span>
                        {' · '}
                        {new Date(req.request_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </p>
                      {req.notes && (
                        <p className="text-xs text-slate-400 mt-1 italic truncate">{req.notes}</p>
                      )}
                      {/* Pipeline progress bar */}
                      {req.stage !== 'rejected' && <PipelineStepBar stage={req.stage} />}
                    </div>

                    {/* Right: action buttons */}
                    <div className="flex flex-col gap-2 items-end shrink-0">
                      {/* Generate DO button — show when Approved or Processing but no DO yet */}
                      {(req.stage === 'approved' || (req.stage === 'processing' && !hasDO)) && (
                        <button
                          onClick={() => navigate(`/sales/delivery-orders/new?demand_request_id=${req.id}`)}
                          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-all shadow-sm whitespace-nowrap"
                        >
                          <Truck size={13} /> Create Delivery Order
                        </button>
                      )}

                      {/* Create Invoice button — show when DO exists but no invoice yet */}
                      {hasDO && !hasInvoice && (
                        <button
                          onClick={() => navigate(`/sales/invoice/new?do_id=${req.delivery_orders[0].id}`)}
                          className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold px-3 py-2 rounded-lg transition-all shadow-sm whitespace-nowrap"
                        >
                          <ReceiptText size={13} /> Create Invoice
                        </button>
                      )}

                      {/* Expand / collapse */}
                      <button
                        onClick={() => toggleExpand(req.id)}
                        className="flex items-center gap-1 text-slate-400 hover:text-slate-700 text-xs font-medium px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {isOpen ? 'Collapse' : 'Details'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* ── Expanded Detail ── */}
                {isOpen && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4 space-y-4">

                    {/* Items */}
                    {req.items.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <Package size={12} /> Requested Items
                        </p>
                        <div className="overflow-x-auto rounded-xl border border-slate-200">
                          <table className="w-full text-sm">
                            <thead className="bg-slate-100 text-slate-500 text-xs uppercase font-semibold">
                              <tr>
                                <th className="px-4 py-2 text-left">Stock #</th>
                                <th className="px-4 py-2 text-left">Description</th>
                                <th className="px-4 py-2 text-left">UOM</th>
                                <th className="px-4 py-2 text-right">Qty</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {req.items.map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/60">
                                  <td className="px-4 py-2 font-mono text-indigo-600 text-xs font-semibold">{item.stock_number}</td>
                                  <td className="px-4 py-2 text-slate-800">{item.item_description}</td>
                                  <td className="px-4 py-2 text-slate-500">{item.uom}</td>
                                  <td className="px-4 py-2 text-right font-bold text-slate-900">{item.quantity}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Document Chain */}
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <FileText size={12} /> Document Chain
                      </p>
                      <div className="flex flex-col md:flex-row gap-3 items-start">

                        {/* Demand Request node */}
                        <div className="flex-1 bg-white border border-blue-200 rounded-xl p-3 text-xs">
                          <p className="font-bold text-blue-700 flex items-center gap-1.5 mb-1">
                            <ClipboardList size={12} /> Demand Request
                          </p>
                          <p className="font-mono text-slate-700">{req.request_number}</p>
                          <StageBadge stage={req.stage} />
                        </div>

                        <ArrowRight size={16} className="text-slate-300 mt-4 hidden md:block shrink-0" />

                        {/* Delivery Orders node */}
                        <div className="flex-1 space-y-2">
                          {hasDO ? req.delivery_orders.map(d => (
                            <div key={d.id} className="bg-white border border-indigo-200 rounded-xl p-3 text-xs">
                              <p className="font-bold text-indigo-700 flex items-center gap-1.5 mb-1">
                                <Truck size={12} /> Delivery Order
                              </p>
                              <button
                                onClick={() => navigate(`/sales/delivery-orders/${d.id}`)}
                                className="font-mono text-indigo-600 hover:underline font-semibold"
                              >
                                {d.do_number}
                              </button>
                              <p className="text-slate-400 mt-0.5">{new Date(d.do_date).toLocaleDateString()}</p>
                            </div>
                          )) : (
                            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-3 text-xs text-slate-400 text-center">
                              <Truck size={14} className="mx-auto mb-1 opacity-40" />
                              No Delivery Order yet
                              {(req.stage === 'approved' || req.stage === 'processing') && (
                                <button
                                  onClick={() => navigate(`/sales/delivery-orders/new?demand_request_id=${req.id}`)}
                                  className="mt-2 flex items-center justify-center gap-1 w-full text-indigo-600 hover:text-indigo-800 font-semibold"
                                >
                                  <Plus size={11} /> Create DO
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <ArrowRight size={16} className="text-slate-300 mt-4 hidden md:block shrink-0" />

                        {/* Invoices node */}
                        <div className="flex-1 space-y-2">
                          {hasInvoice ? allInvoices.map(inv => (
                            <div key={inv.id} className="bg-white border border-violet-200 rounded-xl p-3 text-xs">
                              <p className="font-bold text-violet-700 flex items-center gap-1.5 mb-1">
                                <ReceiptText size={12} /> Invoice
                              </p>
                              <button
                                onClick={() => navigate(`/sales/invoice/${inv.id}`)}
                                className="font-mono text-violet-600 hover:underline font-semibold"
                              >
                                {inv.invoice_number}
                              </button>
                              <p className="text-slate-400 mt-0.5">{new Date(inv.invoice_date).toLocaleDateString()}</p>
                              {inv.grand_total != null && (
                                <p className="text-emerald-600 font-bold mt-0.5">Rs. {Number(inv.grand_total).toLocaleString()}</p>
                              )}
                            </div>
                          )) : (
                            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-3 text-xs text-slate-400 text-center">
                              <ReceiptText size={14} className="mx-auto mb-1 opacity-40" />
                              No Invoice yet
                              {hasDO && (
                                <button
                                  onClick={() => navigate(`/sales/invoice/new?do_id=${req.delivery_orders[0].id}`)}
                                  className="mt-2 flex items-center justify-center gap-1 w-full text-violet-600 hover:text-violet-800 font-semibold"
                                >
                                  <Plus size={11} /> Create Invoice
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <ArrowRight size={16} className="text-slate-300 mt-4 hidden md:block shrink-0" />

                        {/* Final status node */}
                        <div className={`flex-1 rounded-xl p-3 text-xs border text-center ${
                          req.stage === 'delivered'
                            ? 'bg-emerald-50 border-emerald-200'
                            : 'bg-white border-dashed border-slate-300'
                        }`}>
                          <CheckCircle2
                            size={22}
                            className={`mx-auto mb-1 ${req.stage === 'delivered' ? 'text-emerald-500' : 'text-slate-300'}`}
                          />
                          <p className={`font-bold ${req.stage === 'delivered' ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {req.stage === 'delivered' ? 'Delivered ✓' : 'Pending Delivery'}
                          </p>
                        </div>

                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default DistributionTracking;

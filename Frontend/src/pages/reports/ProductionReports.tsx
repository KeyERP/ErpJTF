import React, { useEffect, useMemo, useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import {
  FiCalendar,
  FiRefreshCw,
  FiCrosshair,
  FiLayers,
  FiCheckCircle,
  FiClock,
  FiDownload,
  FiSearch,
  FiFilter,
  FiCpu,
  FiBox,
  FiArrowUpRight,
  FiActivity,
  FiFileText,
  FiPrinter,
  FiTruck,
  FiShare2,
  FiGitCommit,
  FiShield,
  FiExternalLink,
  FiChevronRight,
  FiChevronDown,
  FiCheck,
  FiX,
  FiEye,
  FiGrid,
  FiList
} from 'react-icons/fi';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

const STATUS_COLORS: Record<string, string> = {
  Completed: '#10B981',
  Closed: '#059669',
  'In Progress': '#3B82F6',
  Pending: '#F59E0B',
  Draft: '#8B5CF6',
  Issued: '#6366F1',
  Received: '#10B981',
  Cancelled: '#EF4444'
};

const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#6366F1'];

function formatSerial(sn: any): string {
  if (!sn) return '-';
  if (typeof sn === 'string') {
    if (sn.startsWith('[') || sn.startsWith('{')) {
      try {
        const parsed = JSON.parse(sn);
        if (Array.isArray(parsed)) {
          const serials = parsed.map((p: any) => p.serial_no || p.serial || (typeof p === 'string' ? p : '')).filter(Boolean);
          if (serials.length > 3) {
            return `${serials[0]} - ${serials[serials.length - 1]} (${serials.length} pcs)`;
          }
          return serials.join(', ');
        } else if (parsed && typeof parsed === 'object') {
          return parsed.serial_no || parsed.serial || JSON.stringify(parsed);
        }
      } catch (e) {
        // Fallback for truncated JSON strings like [{"lot_no":"MOT_1","serial_no":"SUM_0001"}...
        const regex = /"serial_no"\s*:\s*"([^"]+)"/g;
        const matches: string[] = [];
        let match;
        while ((match = regex.exec(sn)) !== null) {
          matches.push(match[1]);
        }
        if (matches.length > 0) {
          if (matches.length > 3) {
            return `${matches[0]} - ${matches[matches.length - 1]} (${matches.length}+ pcs)`;
          }
          return matches.join(', ');
        }
      }
    }
    return sn;
  }
  return String(sn);
}

interface ProductionReportsProps {
  defaultSubTab?: string;
}

export default function ProductionReports({ defaultSubTab }: ProductionReportsProps = {}) {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  // Filters & State
  const [activeSubTab, setActiveSubTab] = useState<'job_orders' | 'fgrn' | 'conversions' | 'material_requests' | 'traceability'>(
    (defaultSubTab as any) || 'job_orders'
  );

  useEffect(() => {
    if (defaultSubTab && ['job_orders', 'fgrn', 'conversions', 'material_requests', 'traceability'].includes(defaultSubTab)) {
      setActiveSubTab(defaultSubTab as any);
    }
  }, [defaultSubTab]);

  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Data states
  const [summaryData, setSummaryData] = useState<any>({
    kpis: {
      total_jobs: 0,
      completed_jobs: 0,
      active_jobs: 0,
      total_produced: 0,
      total_conversions: 0,
      total_mrs: 0
    },
    trend: [],
    status_distribution: []
  });

  const [jobOrders, setJobOrders] = useState<any[]>([]);
  const [fgrnList, setFgrnList] = useState<any[]>([]);
  const [conversionList, setConversionList] = useState<any[]>([]);
  const [expandedConversions, setExpandedConversions] = useState<Record<number, boolean>>({});
  const [conversionViewMode, setConversionViewMode] = useState<'batches' | 'slits'>('batches');
  const [materialRequests, setMaterialRequests] = useState<any[]>([]);
  const [traceabilityList, setTraceabilityList] = useState<any[]>([]);
  const [selectedTraceRecord, setSelectedTraceRecord] = useState<any | null>(null);
  const [traceViewMode, setTraceViewMode] = useState<'cards' | 'table'>('cards');

  // Fetch Summary & Reports
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        startDate: dateRange.start,
        endDate: dateRange.end,
        status: statusFilter
      }).toString();

      const [sumRes, joRes, fgrnRes, convRes, mrRes, traceRes] = await Promise.all([
        authenticatedFetch(`/api/reports/production/summary?${queryParams}`),
        authenticatedFetch(`/api/reports/production/job_orders?${queryParams}`),
        authenticatedFetch(`/api/reports/production/fgrn_output?${queryParams}`),
        authenticatedFetch(`/api/reports/production/conversions?${queryParams}`),
        authenticatedFetch(`/api/reports/production/material_requests?${queryParams}`),
        authenticatedFetch(`/api/reports/production/traceability?${queryParams}&query=${encodeURIComponent(searchQuery)}`)
      ]);

      if (sumRes.ok) {
        const sumResult = await sumRes.json();
        setSummaryData(sumResult.data || sumResult);
      }
      if (joRes.ok) {
        const joResult = await joRes.json();
        setJobOrders(Array.isArray(joResult) ? joResult : joResult.data || []);
      }
      if (fgrnRes.ok) {
        const fgrnResult = await fgrnRes.json();
        setFgrnList(Array.isArray(fgrnResult) ? fgrnResult : fgrnResult.data || []);
      }
      if (convRes.ok) {
        const convResult = await convRes.json();
        setConversionList(Array.isArray(convResult) ? convResult : convResult.data || []);
      }
      if (mrRes.ok) {
        const mrResult = await mrRes.json();
        setMaterialRequests(Array.isArray(mrResult) ? mrResult : mrResult.data || []);
      }
      if (traceRes.ok) {
        const traceResult = await traceRes.json();
        setTraceabilityList(Array.isArray(traceResult) ? traceResult : traceResult.data || []);
      }
    } catch (err: any) {
      console.error('Failed to load production reports:', err);
      toast.error('Failed to load production reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [dateRange, statusFilter]);

  // Filtered lists based on search
  const filteredJobOrders = useMemo(() => {
    if (!searchQuery.trim()) return jobOrders;
    const q = searchQuery.toLowerCase();
    return jobOrders.filter(j => 
      (j.jo_number && j.jo_number.toLowerCase().includes(q)) ||
      (j.item_name && j.item_name.toLowerCase().includes(q)) ||
      (j.stock_number && j.stock_number.toLowerCase().includes(q)) ||
      (j.reference_no && j.reference_no.toLowerCase().includes(q))
    );
  }, [jobOrders, searchQuery]);

  const filteredFGRNs = useMemo(() => {
    if (!searchQuery.trim()) return fgrnList;
    const q = searchQuery.toLowerCase();
    return fgrnList.filter(f => 
      (f.fgrn_number && f.fgrn_number.toLowerCase().includes(q)) ||
      (f.jo_number && f.jo_number.toLowerCase().includes(q)) ||
      (f.item_name && f.item_name.toLowerCase().includes(q)) ||
      (f.lot_no && f.lot_no.toLowerCase().includes(q))
    );
  }, [fgrnList, searchQuery]);

  const filteredConversions = useMemo(() => {
    if (!searchQuery.trim()) return conversionList;
    const q = searchQuery.toLowerCase();
    return conversionList.filter(c => 
      (c.conversion_number && c.conversion_number.toLowerCase().includes(q)) ||
      (c.source_stock_number && c.source_stock_number.toLowerCase().includes(q)) ||
      (c.source_description && c.source_description.toLowerCase().includes(q)) ||
      (c.source_original_serial && c.source_original_serial.toLowerCase().includes(q)) ||
      (c.source_transformed_serial && c.source_transformed_serial.toLowerCase().includes(q)) ||
      (c.grn_number && c.grn_number.toLowerCase().includes(q)) ||
      (c.supplier_name && c.supplier_name.toLowerCase().includes(q)) ||
      (c.iid_number && c.iid_number.toLowerCase().includes(q)) ||
      (c.items && c.items.some((it: any) =>
        (it.stock_number && it.stock_number.toLowerCase().includes(q)) ||
        (it.serial_number && it.serial_number.toLowerCase().includes(q)) ||
        (it.jst_number && it.jst_number.toLowerCase().includes(q)) ||
        (it.description && it.description.toLowerCase().includes(q))
      ))
    );
  }, [conversionList, searchQuery]);

  // Flattened collection of all individual slitted stock items across conversions
  const allSlittedItems = useMemo(() => {
    const list: any[] = [];
    conversionList.forEach(c => {
      (c.items || []).forEach((slit: any) => {
        list.push({
          ...slit,
          parentConversion: c
        });
      });
    });
    return list;
  }, [conversionList]);

  const filteredSlittedItems = useMemo(() => {
    if (!searchQuery.trim()) return allSlittedItems;
    const q = searchQuery.toLowerCase();
    return allSlittedItems.filter(s =>
      (s.stock_number && s.stock_number.toLowerCase().includes(q)) ||
      (s.serial_number && s.serial_number.toLowerCase().includes(q)) ||
      (s.jst_number && s.jst_number.toLowerCase().includes(q)) ||
      (s.description && s.description.toLowerCase().includes(q)) ||
      (s.lot_number && s.lot_number.toLowerCase().includes(q)) ||
      (s.parentConversion?.conversion_number && s.parentConversion.conversion_number.toLowerCase().includes(q)) ||
      (s.parentConversion?.source_stock_number && s.parentConversion.source_stock_number.toLowerCase().includes(q)) ||
      (s.parentConversion?.source_original_serial && s.parentConversion.source_original_serial.toLowerCase().includes(q)) ||
      (s.parentConversion?.grn_number && s.parentConversion.grn_number.toLowerCase().includes(q)) ||
      (s.parentConversion?.supplier_name && s.parentConversion.supplier_name.toLowerCase().includes(q))
    );
  }, [allSlittedItems, searchQuery]);

  const filteredMaterialRequests = useMemo(() => {
    if (!searchQuery.trim()) return materialRequests;
    const q = searchQuery.toLowerCase();
    return materialRequests.filter(m => 
      (m.mr_number && m.mr_number.toLowerCase().includes(q)) ||
      (m.jo_number && m.jo_number.toLowerCase().includes(q)) ||
      (m.remarks && m.remarks.toLowerCase().includes(q))
    );
  }, [materialRequests, searchQuery]);

  const filteredTraceability = useMemo(() => {
    if (!searchQuery.trim()) return traceabilityList;
    const q = searchQuery.toLowerCase();
    return traceabilityList.filter(t => 
      (t.batch_no && t.batch_no.toLowerCase().includes(q)) ||
      (t.fg_item_name && t.fg_item_name.toLowerCase().includes(q)) ||
      (t.fg_stock_number && t.fg_stock_number.toLowerCase().includes(q)) ||
      (t.fg_serial_no && formatSerial(t.fg_serial_no).toLowerCase().includes(q)) ||
      (t.fgrn_number && t.fgrn_number.toLowerCase().includes(q)) ||
      (t.jo_number && t.jo_number.toLowerCase().includes(q)) ||
      (t.iid_number && t.iid_number.toLowerCase().includes(q)) ||
      (t.conversion_number && t.conversion_number.toLowerCase().includes(q)) ||
      (t.raw_serial_number && t.raw_serial_number.toLowerCase().includes(q)) ||
      (t.source_transformed_serial && t.source_transformed_serial.toLowerCase().includes(q)) ||
      (t.grn_number && t.grn_number.toLowerCase().includes(q)) ||
      (t.po_number && t.po_number.toLowerCase().includes(q)) ||
      (t.supplier_name && t.supplier_name.toLowerCase().includes(q)) ||
      (t.do_number && t.do_number.toLowerCase().includes(q)) ||
      (t.customer_name && t.customer_name.toLowerCase().includes(q)) ||
      (t.invoice_number && t.invoice_number.toLowerCase().includes(q))
    );
  }, [traceabilityList, searchQuery]);

  // KPIs
  const kpis = summaryData.kpis || {};
  const totalJobs = Number(kpis.total_jobs || 0);
  const completedJobs = Number(kpis.completed_jobs || 0);
  const activeJobs = Number(kpis.active_jobs || 0);
  const totalProduced = Number(kpis.total_produced || 0);
  const totalConversions = Number(kpis.total_conversions || 0);
  const totalMRs = Number(kpis.total_mrs || 0);

  const completionRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;

  // Chart data
  const trendData = (summaryData.trend || []).map((t: any) => ({
    period: t.period,
    total_qty: Number(t.total_quantity || 0),
    order_count: Number(t.order_count || 0),
    completed: Number(t.completed_orders || 0)
  }));

  const pieData = (summaryData.status_distribution || []).map((s: any) => ({
    name: s.status || 'Draft',
    value: Number(s.count || 0)
  }));

  // Generate Official Traceability & Conformance Certificate (PDF)
  const handleGenerateCertificate = async (rec: any) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const now = new Date();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Top colored bar
      doc.setFillColor(16, 185, 129); // Emerald
      doc.rect(0, 0, pageWidth, 5, 'F');

      // System Header & Logo
      try {
        const logoUrl = '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
          doc.addImage(img, 'PNG', 14, 12, 14, 14);
        }
      } catch (e) {}

      // Title & Certificate Number
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('VIS ERP PRODUCTION INTELLIGENCE', 32, 18);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129);
      doc.text('CERTIFICATE OF BIDIRECTIONAL TRACEABILITY & CONFORMANCE', 32, 24);

      // Certificate Meta
      const certId = `TRC-${rec.batch_no || 'LOT'}-${String(rec.fgrn_id || 1).padStart(4, '0')}`;
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Certificate No: ${certId}`, pageWidth - 14, 16, { align: 'right' });
      doc.text(`Issue Date: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, pageWidth - 14, 21, { align: 'right' });
      doc.text(`Verification Status: VERIFIED LIFECYCLE AUDIT`, pageWidth - 14, 26, { align: 'right' });

      // Divider
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(14, 30, pageWidth - 14, 30);

      // Section 1: Finished Product Profile
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('1. FINISHED PRODUCT IDENTIFICATION', 14, 36);

      autoTable(doc, {
        startY: 39,
        margin: { left: 14, right: 14 },
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
        body: [
          [
            { content: 'Product Description:', styles: { fontStyle: 'bold' } },
            rec.fg_item_name || 'Manufactured Item',
            { content: 'Finished Batch No:', styles: { fontStyle: 'bold' } },
            rec.batch_no || '-'
          ],
          [
            { content: 'Stock Code:', styles: { fontStyle: 'bold' } },
            rec.fg_stock_number || '-',
            { content: 'FG Serial / Barcode:', styles: { fontStyle: 'bold' } },
            formatSerial(rec.fg_serial_no)
          ],
          [
            { content: 'Produced Quantity:', styles: { fontStyle: 'bold' } },
            `${rec.quantity_produced} ${rec.fg_uom}`,
            { content: 'Warehouse Facility:', styles: { fontStyle: 'bold' } },
            rec.fgrn_warehouse_name || '-'
          ],
          [
            { content: 'FGRN Document:', styles: { fontStyle: 'bold' } },
            rec.fgrn_number || '-',
            { content: 'Manufacture Date:', styles: { fontStyle: 'bold' } },
            rec.fgrn_date ? rec.fgrn_date.split(' ')[0] : '-'
          ]
        ]
      });

      // Section 2: Complete 6-Stage Manufacturing Journey
      let curY = (doc as any).lastAutoTable.finalY + 7;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('2. BIDIRECTIONAL LIFECYCLE AUDIT MILESTONES', 14, curY);

      autoTable(doc, {
        startY: curY + 3,
        margin: { left: 14, right: 14 },
        theme: 'striped',
        styles: { fontSize: 7.5, cellPadding: 2.5, textColor: [30, 41, 59] },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        head: [['STAGE', 'MILESTONE NAME', 'DOCUMENT REF', 'KEY SERIAL / IDENTIFIER', 'OPERATIONAL DETAILS']],
        body: [
          [
            'STAGE 1',
            'Inbound Raw Material',
            rec.grn_number
              ? `GRN: ${rec.grn_number}\nPO: ${rec.po_number || '-'}`
              : 'Direct Inventory\nGRN: N/A',
            rec.raw_serial_number
              ? `Mother Coil: ${rec.raw_serial_number}\nLot: ${rec.raw_lot_number || '-'}`
              : 'Lot: Standard\nSerial: N/A',
            rec.supplier_name
              ? `Supplier: ${rec.supplier_name}\nReceived Wt: ${rec.raw_received_weight || '-'} Kg`
              : 'Internal Stock\nWeight: Standard'
          ],
          [
            'STAGE 2',
            'Slitting & Conversion',
            rec.conversion_number
              ? `Doc: ${rec.conversion_number}\nDate: ${rec.conversion_date ? rec.conversion_date.split(' ')[0] : '-'}`
              : 'Direct Material\n(No Slitting Required)',
            rec.conversion_number
              ? `Transformed S/N: ${rec.source_transformed_serial || '-'}\nInput Wt: ${rec.source_weight || '-'} Kg`
              : 'Direct Assembly\nInput: Factory Stock',
            rec.conversion_number
              ? `Slits Output: ${rec.total_output_weight || '-'} Kg\nScrap Trim: ${rec.scrap_weight || '-'} Kg\nYield: ${rec.yield_percentage}%`
              : 'Yield: 100.0%\nScrap: 0.00 Kg'
          ],
          [
            'STAGE 3',
            'Material Issuance',
            `IID: ${rec.iid_number || '-'}\nMR: ${rec.mr_number || '-'}`,
            `Issued To: ${rec.issued_to || '-'}`,
            `Issue Date: ${rec.issued_date ? rec.issued_date.split(' ')[0] : '-'}\nPlant Allocation: Verified`
          ],
          [
            'STAGE 4',
            'Machine Assembly / JO',
            `JO: ${rec.jo_number || '-'}\nStatus: ${rec.jo_status || 'Draft'}`,
            `Ref Doc: ${rec.jo_reference_no || '-'}`,
            `Planned: ${rec.jo_quantity} ${rec.jo_uom}\nTimeline: ${rec.jo_start_date || '-'} to ${rec.jo_end_date && rec.jo_end_date !== '0000-00-00' ? rec.jo_end_date : 'Open'}`
          ],
          [
            'STAGE 5',
            'Finished Goods Packaging',
            `FGRN: ${rec.fgrn_number || '-'}\nStatus: ${rec.fgrn_status || 'Received'}`,
            `Batch: ${rec.batch_no || '-'}\nFG S/N: ${formatSerial(rec.fg_serial_no)}`,
            `Yielded: ${rec.quantity_produced} ${rec.fg_uom}\nWarehouse: ${rec.fgrn_warehouse_name || '-'}`
          ],
          [
            'STAGE 6',
            'Customer Dispatch',
            rec.do_number
              ? `DO: ${rec.do_number}\nInvoice: ${rec.invoice_number || '-'}`
              : 'Status: In Warehouse\nPending Dispatch',
            rec.do_number
              ? `Vehicle: ${rec.vehicle_number || '-'}\nReceiver: ${rec.receiver_name || '-'}`
              : `Facility: ${rec.fgrn_warehouse_name || '-'}\nAllocation: Available Stock`,
            rec.do_number
              ? `Customer: ${rec.customer_name || '-'}\nInv Amount: LKR ${Number(rec.invoice_amount || 0).toLocaleString()}`
              : 'Customer: Unallocated\nAmount: N/A'
          ]
        ]
      });

      // Section 3: Compliance Declaration & Sign-offs
      curY = (doc as any).lastAutoTable.finalY + 7;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('3. COMPLIANCE & VERIFICATION DECLARATION', 14, curY);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const declText = `This document certifies that the aforementioned manufactured batch has been audited through the VIS ERP Production Planning & Control engine. All upstream raw material receipts, intermediate coil slittings, and downstream customer dispatches have been reconciled with full bidirectional traceability under standard manufacturing controls.`;
      doc.text(declText, 14, curY + 5, { maxWidth: pageWidth - 28 });

      // Sign-off boxes
      const signY = curY + 16;
      autoTable(doc, {
        startY: signY,
        margin: { left: 14, right: 14 },
        theme: 'plain',
        styles: { fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59] },
        body: [
          [
            '_____________________________________\nQuality Assurance Officer\nSignature & Stamp',
            '_____________________________________\nPlant Operations Manager\nProduction Verification',
            '_____________________________________\nInventory & Dispatch Controller\nWarehouse Release'
          ]
        ]
      });

      // Footer
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text('VIS ERP SYSTEM • Confidential Production & Planning Audit Certificate • ISO 9001 Compliant Traceability Flow', 14, pageHeight - 8);
      doc.text(`Page 1 of 1`, pageWidth - 14, pageHeight - 8, { align: 'right' });

      doc.save(`Traceability_Certificate_${rec.batch_no || 'Batch'}_${now.toISOString().split('T')[0]}.pdf`);
      toast.success('Traceability Certificate generated successfully!');
    } catch (err: any) {
      console.error('Certificate error:', err);
      toast.error('Failed to generate Traceability Certificate');
    }
  };

  // Generate Individual Slitted Stock Traceability Certificate (PDF)
  const handleGenerateSlitCertificate = async (slit: any, conv: any) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const now = new Date();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Top colored bar - Cyan theme for Slitted Material
      doc.setFillColor(6, 182, 212); // Cyan
      doc.rect(0, 0, pageWidth, 5, 'F');

      // Logo
      try {
        const logoUrl = '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
          doc.addImage(img, 'PNG', 14, 12, 14, 14);
        }
      } catch (e) {}

      // Title & Certificate Number
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text('VIS ERP PRODUCTION INTELLIGENCE', 32, 18);

      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(6, 182, 212);
      doc.text('CERTIFICATE OF SLITTED STOCK GENEALOGY & TRACEABILITY', 32, 24);

      // Certificate Meta
      const certId = `TRC-SLIT-${slit.stock_number || 'SLIT'}-${conv.conversion_number || 'SC'}`;
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Certificate No: ${certId}`, pageWidth - 14, 16, { align: 'right' });
      doc.text(`Issue Date: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, pageWidth - 14, 21, { align: 'right' });
      doc.text(`Status: VERIFIED SLIT STOCK ITEM`, pageWidth - 14, 26, { align: 'right' });

      // Divider
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(14, 30, pageWidth - 14, 30);

      // Section 1: Slitted Stock Identification
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('1. INDIVIDUAL SLITTED STOCK IDENTIFICATION', 14, 36);

      autoTable(doc, {
        startY: 39,
        margin: { left: 14, right: 14 },
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
        body: [
          [
            { content: 'Slitted Stock Number:', styles: { fontStyle: 'bold' } },
            slit.stock_number || '-',
            { content: 'Slit Unit Description:', styles: { fontStyle: 'bold' } },
            slit.description || '-'
          ],
          [
            { content: 'Extended Serial No:', styles: { fontStyle: 'bold' } },
            slit.serial_number || '-',
            { content: 'Converted JST Number:', styles: { fontStyle: 'bold' } },
            slit.jst_number || '-'
          ],
          [
            { content: 'Net Slit Weight / Qty:', styles: { fontStyle: 'bold' } },
            `${slit.weight || '0.00'} ${slit.uom || conv.source_uom || 'Each'}`,
            { content: 'Assigned Lot Number:', styles: { fontStyle: 'bold' } },
            slit.lot_number || conv.source_lot_number || '-'
          ],
          [
            { content: 'Current Stock Item ID:', styles: { fontStyle: 'bold' } },
            slit.created_stock_item_id ? `#${slit.created_stock_item_id}` : 'Registered',
            { content: 'Warehouse Facility:', styles: { fontStyle: 'bold' } },
            conv.warehouse_name || 'Main Warehouse'
          ]
        ]
      });

      // Section 2: Upstream Material Lineage & Inbound GRN
      let curY = (doc as any).lastAutoTable.finalY + 7;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('2. UPSTREAM MOTHER MATERIAL & SOURCING GENEALOGY', 14, curY);

      autoTable(doc, {
        startY: curY + 3,
        margin: { left: 14, right: 14 },
        theme: 'striped',
        styles: { fontSize: 7.5, cellPadding: 2.5, textColor: [30, 41, 59] },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
        head: [['TRACE STAGE', 'GENEALOGY ENTITY', 'DOCUMENT / IDENTIFIER', 'SPECIFICATIONS & YIELD']],
        body: [
          [
            'STAGE 1',
            'Inbound Procurement',
            `GRN: ${conv.grn_number || '-'}\nPO: ${conv.po_number || '-'}`,
            `Supplier: ${conv.supplier_name || 'Verified Supplier'}\nGRN Date: ${conv.grn_date ? conv.grn_date.split(' ')[0] : (conv.conversion_date ? conv.conversion_date.split(' ')[0] : '-')}`
          ],
          [
            'STAGE 2',
            'Mother Coil / Raw Stock',
            `Stock No: ${conv.source_stock_number || '-'}\nMother S/N: ${conv.source_original_serial || '-'}`,
            `Input Weight: ${conv.source_weight || '0.00'} ${conv.source_uom || 'Each'}\nDescription: ${conv.source_description || '-'}`
          ],
          [
            'STAGE 3',
            'Conversion & Slitting Execution',
            `Doc: ${conv.conversion_number || '-'}\nDate: ${conv.conversion_date ? conv.conversion_date.split(' ')[0] : '-'}`,
            `Total Slits Produced: ${conv.split_count || '1'} Slits\nOutput: ${conv.total_output_weight} | Scrap: ${conv.scrap_weight} ${conv.source_uom}`
          ],
          [
            'STAGE 4',
            'Downstream Shopfloor Issuance',
            `Linked IID: ${conv.iid_number || 'In Warehouse'}\nRef: ${conv.conversion_number}`,
            `Status: ${conv.status || 'Active'}\nAllocation: Production Floor / Slitting Line`
          ]
        ]
      });

      // Section 3: Compliance Declaration & Sign-offs
      curY = (doc as any).lastAutoTable.finalY + 7;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text('3. QUALITY ASSURANCE & CONFORMANCE DECLARATION', 14, curY);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      const declText = `This document certifies that slitted stock item ${slit.stock_number} (Serial: ${slit.serial_number || slit.jst_number}) was precisely cut and converted from mother coil ${conv.source_stock_number} (S/N: ${conv.source_original_serial}) under document ${conv.conversion_number}. Upstream raw material origins have been authenticated with complete bidirectional trace conformance.`;
      doc.text(declText, 14, curY + 5, { maxWidth: pageWidth - 28 });

      // Sign-off boxes
      const signY = curY + 16;
      autoTable(doc, {
        startY: signY,
        margin: { left: 14, right: 14 },
        theme: 'plain',
        styles: { fontSize: 7, cellPadding: 2, textColor: [71, 85, 105] },
        body: [
          [
            '_____________________________________\nSlitting Line Machine Operator\nProduction Verification',
            '_____________________________________\nQuality Control Officer\nDimensional & Weight Conformance',
            '_____________________________________\nInventory Store Controller\nStock Allocation & Receipt'
          ]
        ]
      });

      // Footer
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text('VIS ERP SYSTEM • Slitted Stock Item Traceability Certificate • ISO 9001 Compliant', 14, pageHeight - 8);
      doc.text(`Generated: ${now.toLocaleDateString()}`, pageWidth - 14, pageHeight - 8, { align: 'right' });

      doc.save(`Slit_Traceability_${slit.stock_number || 'Item'}_${now.toISOString().split('T')[0]}.pdf`);
      toast.success(`Traceability Certificate for ${slit.stock_number} downloaded!`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to generate Slit Traceability Certificate');
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    let rows: any[] = [];
    let filename = `production_report_${activeSubTab}_${new Date().toISOString().split('T')[0]}.csv`;

    if (activeSubTab === 'job_orders') {
      rows = filteredJobOrders.map(j => ({
        'JO Number': j.jo_number,
        'Stock Number': j.stock_number || '-',
        'Item Description': j.item_name || '-',
        'Demand Source': j.demand_source || '-',
        'Reference': j.reference_no || '-',
        'Target Qty': j.quantity,
        'Produced Qty': j.produced_quantity || 0,
        'UOM': j.uom,
        'Status': j.status,
        'Start Date': j.start_date || '-',
        'End Date': j.end_date || '-',
        'Created Date': j.created_at ? new Date(j.created_at).toLocaleDateString() : '-'
      }));
    } else if (activeSubTab === 'fgrn') {
      rows = filteredFGRNs.map(f => ({
        'FGRN Number': f.fgrn_number,
        'Job Order': f.jo_number || '-',
        'Item Description': f.item_name || '-',
        'Batch No': f.batch_no || '-',
        'Lot No': f.lot_no || '-',
        'Produced Qty': f.quantity_produced,
        'UOM': f.uom || 'Pcs',
        'Status': f.status,
        'Remarks': f.remarks || '-',
        'Date': f.created_at ? new Date(f.created_at).toLocaleDateString() : '-'
      }));
    } else if (activeSubTab === 'conversions') {
      rows = filteredConversions.map(c => ({
        'Conversion Number': c.conversion_number,
        'Date': c.conversion_date || '-',
        'Warehouse': c.warehouse_name || '-',
        'Mother Stock': c.source_stock_number,
        'Description': c.source_description,
        'Mother S/N': c.source_original_serial || '-',
        'Transformed S/N': c.source_transformed_serial || '-',
        'Slits Created': c.split_count,
        'Input Weight': `${c.source_weight} ${c.source_uom}`,
        'Output Weight': `${c.total_output_weight} ${c.source_uom}`,
        'Scrap Weight': `${c.scrap_weight} ${c.source_uom}`,
        'Status': c.status,
        'IID Ref': c.iid_number || '-'
      }));
    } else if (activeSubTab === 'traceability') {
      rows = filteredTraceability.map(t => ({
        'Batch / Lot No': t.batch_no || '-',
        'Finished Product': t.fg_item_name || '-',
        'Stock Code': t.fg_stock_number || '-',
        'Produced Qty': `${t.quantity_produced} ${t.fg_uom}`,
        'FG Serial No': formatSerial(t.fg_serial_no),
        'FGRN Number': t.fgrn_number || '-',
        'Warehouse': t.fgrn_warehouse_name || '-',
        'Job Order': t.jo_number || '-',
        'JO Status': t.jo_status || '-',
        'IID Number': t.iid_number || '-',
        'Issued Date': t.issued_date ? t.issued_date.split(' ')[0] : '-',
        'Issued To': t.issued_to || '-',
        'MR Number': t.mr_number || '-',
        'Conversion Doc': t.conversion_number || '-',
        'Mother Coil S/N': t.raw_serial_number || '-',
        'Mother Coil Wt (Kg)': t.raw_received_weight || '-',
        'Slitted JST S/N': t.source_transformed_serial || '-',
        'Slits Output Wt (Kg)': t.total_output_weight || '-',
        'Scrap Wt (Kg)': t.scrap_weight || '-',
        'Slitting Yield %': `${t.yield_percentage}%`,
        'Raw Material GRN': t.grn_number || '-',
        'Inbound PO': t.po_number || '-',
        'Supplier': t.supplier_name || '-',
        'Delivery Order': t.do_number || '-',
        'Customer': t.customer_name || '-',
        'Vehicle': t.vehicle_number || '-',
        'Invoice No': t.invoice_number || '-'
      }));
    } else {
      rows = filteredMaterialRequests.map(m => ({
        'MR Number': m.mr_number,
        'Job Order': m.jo_number || '-',
        'Item Count': m.total_items,
        'Requested Qty': m.requested_qty,
        'Issued Qty': m.issued_qty,
        'Status': m.status,
        'Remarks': m.remarks || '-',
        'Date': m.created_at ? new Date(m.created_at).toLocaleDateString() : '-'
      }));
    }

    if (!rows.length) {
      toast.error('No records available to export');
      return;
    }

    const headers = Object.keys(rows[0]).join(',');
    const csvContent = [headers, ...rows.map(r => Object.values(r).map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Report exported to CSV successfully');
  };

  // Export to PDF
  const handleExportPDF = async () => {
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const now = new Date();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Top colored bar
      doc.setFillColor(29, 78, 216);
      doc.rect(0, 0, pageWidth, 4, 'F');

      // Logo
      try {
        const logoUrl = '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
          doc.addImage(img, 'PNG', 14, 10, 15, 15);
        }
      } catch (e) {}

      // Brand Title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(29, 78, 216);
      doc.text('VIS ERP SYSTEM', 33, 17);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(51, 65, 85);
      const tabTitle = activeSubTab === 'job_orders' ? 'JOB ORDERS & PLANNING REPORT'
        : activeSubTab === 'fgrn' ? 'FINISHED GOODS RECEIPTS (FGRN) REPORT'
        : activeSubTab === 'conversions' ? 'STOCK CONVERSIONS & SLITTING YIELD REPORT'
        : activeSubTab === 'traceability' ? 'BIDIRECTIONAL LIFECYCLE TRACEABILITY AUDIT REPORT'
        : 'MATERIAL ALLOCATION & REQUESTS REPORT';
      doc.text(tabTitle, 33, 23);

      // Meta Info Top Right
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, pageWidth - 14, 14, { align: 'right' });
      doc.text(`Date Range: ${dateRange.start || 'All Time'} to ${dateRange.end || 'Present'}`, pageWidth - 14, 19, { align: 'right' });
      doc.text(`Status Filter: ${statusFilter.toUpperCase()}`, pageWidth - 14, 24, { align: 'right' });

      // Horizontal Divider
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(14, 28, pageWidth - 14, 28);

      // KPI Summary Strip
      autoTable(doc, {
        startY: 31,
        margin: { left: 14, right: 14 },
        theme: 'plain',
        styles: { fontSize: 8.5, cellPadding: 2, textColor: [30, 41, 59] },
        body: [
          [
            `Total Job Orders: ${totalJobs} (${activeJobs} Active, ${completedJobs} Done)`,
            `Completion Rate: ${completionRate}%`,
            `Total FGRN Output: ${totalProduced.toLocaleString()} units`,
            `Stock Conversions: ${totalConversions}`,
            `Material Requests: ${totalMRs}`
          ]
        ],
        bodyStyles: { fontStyle: 'bold', fillColor: [241, 245, 249], textColor: [30, 41, 59] }
      });

      const tableStartY = (doc as any).lastAutoTable.finalY + 4;

      // Table data
      let head: string[][] = [];
      let body: any[][] = [];

      if (activeSubTab === 'job_orders') {
        head = [['JO NUMBER', 'STOCK NO', 'ITEM DESCRIPTION', 'TARGET QTY', 'PRODUCED', 'PROGRESS', 'REFERENCE', 'START / END', 'STATUS']];
        body = filteredJobOrders.map(j => {
          const target = Number(j.quantity || 0);
          const produced = Number(j.produced_quantity || 0);
          const pct = target > 0 ? Math.min(100, Math.round((produced / target) * 100)) : 0;
          return [
            j.jo_number || '-',
            j.stock_number || '-',
            j.item_name || '-',
            `${target} ${j.uom || ''}`,
            `${produced} ${j.uom || ''}`,
            `${pct}%`,
            j.reference_no || '-',
            `${j.start_date || '-'} / ${j.end_date && j.end_date !== '0000-00-00' ? j.end_date : 'Open'}`,
            j.status || 'Draft'
          ];
        });
      } else if (activeSubTab === 'fgrn') {
        head = [['FGRN NUMBER', 'JOB ORDER', 'ITEM DESCRIPTION', 'PRODUCED QTY', 'LOT NO', 'SERIAL / BARCODE', 'STATUS', 'RECEIVED DATE']];
        body = filteredFGRNs.map(f => [
          f.fgrn_number || '-',
          f.jo_number || '-',
          f.item_name || 'Manufactured Item',
          `${Number(f.quantity_produced || 0)} ${f.uom || 'Pcs'}`,
          f.lot_no || '-',
          f.serial_no || '-',
          f.status || 'Received',
          f.created_at ? new Date(f.created_at).toLocaleDateString() : '-'
        ]);
      } else if (activeSubTab === 'conversions') {
        head = [['CONVERSION #', 'DATE', 'WAREHOUSE', 'MOTHER STOCK', 'MOTHER S/N', 'TRANSFORMED S/N', 'SLITS', 'OUTPUT WT', 'SCRAP', 'STATUS', 'LINKED IID']];
        body = filteredConversions.map(c => [
          c.conversion_number || '-',
          c.conversion_date || '-',
          c.warehouse_name || '-',
          c.source_stock_number || '-',
          c.source_original_serial || '-',
          c.source_transformed_serial || '-',
          c.split_count || 0,
          `${c.total_output_weight || 0} ${c.source_uom || ''}`,
          `${c.scrap_weight || 0} ${c.source_uom || ''}`,
          c.status || '-',
          c.iid_number || '-'
        ]);
      } else if (activeSubTab === 'traceability') {
        head = [['BATCH / LOT', 'FINISHED PRODUCT', 'PRODUCED', 'FGRN / JO', 'IID #', 'MOTHER COIL S/N', 'SLIT JST S/N', 'GRN & SUPPLIER', 'DISPATCH & DO']];
        body = filteredTraceability.map(t => [
          t.batch_no || '-',
          t.fg_item_name || '-',
          `${t.quantity_produced || 0} ${t.fg_uom || ''}`,
          `${t.fgrn_number || '-'}\n${t.jo_number || '-'}`,
          t.iid_number || '-',
          `${t.raw_serial_number || '-'}\n(${t.raw_received_weight || '-'} Kg)`,
          `${t.source_transformed_serial || '-'}\n(Yield: ${t.yield_percentage}%)`,
          `GRN: ${t.grn_number || '-'}\n${t.supplier_name || '-'}`,
          `DO: ${t.do_number || '-'}\n${t.customer_name || '-'}`
        ]);
      } else {
        head = [['MR NUMBER', 'JOB ORDER', 'ITEMS COUNT', 'REQUESTED QTY', 'ISSUED QTY', 'FULFILLMENT', 'STATUS', 'REMARKS', 'CREATED DATE']];
        body = filteredMaterialRequests.map(m => {
          const req = Number(m.requested_qty || 0);
          const iss = Number(m.issued_qty || 0);
          const pct = req > 0 ? Math.min(100, Math.round((iss / req) * 100)) : 0;
          return [
            m.mr_number || '-',
            m.jo_number || '-',
            m.total_items || 0,
            req,
            iss,
            `${pct}%`,
            m.status || 'Draft',
            m.remarks || '-',
            m.created_at ? new Date(m.created_at).toLocaleDateString() : '-'
          ];
        });
      }

      autoTable(doc, {
        startY: tableStartY,
        margin: { left: 14, right: 14 },
        head: head,
        body: body,
        theme: 'grid',
        headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] },
        didDrawPage: (dataArg: any) => {
          const pageStr = `Page ${dataArg.pageNumber} of ${doc.getNumberOfPages()}`;
          doc.setFontSize(8);
          doc.setTextColor(148, 163, 184);
          doc.text(pageStr, pageWidth - 14, pageHeight - 6, { align: 'right' });
          doc.text('VIS ERP SYSTEM © 2026 • Confidential Production Intelligence', 14, pageHeight - 6);
        }
      });

      doc.save(`Production_Planning_${activeSubTab}_${now.toISOString().split('T')[0]}.pdf`);
      toast.success('Production Report exported to PDF successfully!');
    } catch (err: any) {
      console.error('PDF Export error:', err);
      toast.error('Failed to generate PDF export');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Top Filter and Actions Bar */}
      <div className={`p-6 rounded-3xl border shadow-sm backdrop-blur-sm ${theme.cardBg} ${theme.borderColor}`}>
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <FiCalendar className="text-blue-500" />
              <input
                type="date"
                value={dateRange.start}
                onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className={`text-xs px-3 py-2 rounded-xl border outline-none font-medium ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-slate-800'}`}
                placeholder="From date"
              />
              <span className={theme.textSecondary}>to</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className={`text-xs px-3 py-2 rounded-xl border outline-none font-medium ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-slate-800'}`}
                placeholder="To date"
              />
            </div>

            <div className="flex items-center gap-2">
              <FiFilter className="text-blue-500 text-xs" />
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className={`text-xs px-3 py-2 rounded-xl border outline-none font-medium ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-slate-800'}`}
              >
                <option value="all">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            {(dateRange.start || dateRange.end || statusFilter !== 'all') && (
              <button
                onClick={() => {
                  setDateRange({ start: '', end: '' });
                  setStatusFilter('all');
                }}
                className="text-xs text-blue-500 hover:underline font-semibold"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Export Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={fetchAllData}
              disabled={loading}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-100 text-slate-600'}`}
              title="Refresh Data"
            >
              <FiRefreshCw className={loading ? 'animate-spin text-blue-500' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* PDF Export Button */}
            <button
              onClick={handleExportPDF}
              className="px-4 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-rose-500/20 transition-all active:scale-95"
              title="Export formatted PDF report"
            >
              <FiFileText size={14} />
              <span>Export PDF</span>
            </button>

            {/* CSV / Excel Export Button */}
            <button
              onClick={handleExportCSV}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all active:scale-95"
              title="Export data to CSV spreadsheet"
            >
              <FiDownload size={14} />
              <span>Export CSV</span>
            </button>

            {/* Print Button */}
            <button
              onClick={() => window.print()}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-200 hover:bg-slate-100 text-slate-600'}`}
              title="Print Report"
            >
              <FiPrinter size={14} />
              <span className="hidden sm:inline">Print</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Card 1: Job Orders */}
        <div className={`p-5 rounded-2xl border shadow-sm ${theme.cardBg} ${theme.borderColor} relative overflow-hidden group hover:-translate-y-1 transition-all duration-300`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Total Job Orders</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <FiCrosshair size={16} />
            </div>
          </div>
          <div className={`text-2xl font-black ${theme.headingText}`}>{totalJobs}</div>
          <p className="text-[11px] text-blue-500 font-semibold mt-1">
            {activeJobs} Active • {completedJobs} Done
          </p>
        </div>

        {/* Card 2: Completed Orders */}
        <div className={`p-5 rounded-2xl border shadow-sm ${theme.cardBg} ${theme.borderColor} relative overflow-hidden group hover:-translate-y-1 transition-all duration-300`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Completion Rate</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <FiCheckCircle size={16} />
            </div>
          </div>
          <div className={`text-2xl font-black text-emerald-500`}>{completionRate}%</div>
          <p className={`text-[11px] ${theme.textSecondary} font-medium mt-1`}>
            {completedJobs} of {totalJobs} orders fulfilled
          </p>
        </div>

        {/* Card 3: In Progress */}
        <div className={`p-5 rounded-2xl border shadow-sm ${theme.cardBg} ${theme.borderColor} relative overflow-hidden group hover:-translate-y-1 transition-all duration-300`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-amber-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Active Orders</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <FiClock size={16} />
            </div>
          </div>
          <div className={`text-2xl font-black text-amber-500`}>{activeJobs}</div>
          <p className={`text-[11px] ${theme.textSecondary} font-medium mt-1`}>Currently on factory floor</p>
        </div>

        {/* Card 4: Output Quantity */}
        <div className={`p-5 rounded-2xl border shadow-sm ${theme.cardBg} ${theme.borderColor} relative overflow-hidden group hover:-translate-y-1 transition-all duration-300`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-violet-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>FGRN Output</span>
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-500 flex items-center justify-center">
              <FiBox size={16} />
            </div>
          </div>
          <div className={`text-2xl font-black ${theme.headingText}`}>
            {totalProduced.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 1 })}
          </div>
          <p className="text-[11px] text-violet-500 font-semibold mt-1">Finished Goods produced</p>
        </div>

        {/* Card 5: Stock Conversions */}
        <div className={`p-5 rounded-2xl border shadow-sm ${theme.cardBg} ${theme.borderColor} relative overflow-hidden group hover:-translate-y-1 transition-all duration-300`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-cyan-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Stock Conversions</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <FiLayers size={16} />
            </div>
          </div>
          <div className={`text-2xl font-black text-cyan-500`}>{totalConversions}</div>
          <p className={`text-[11px] ${theme.textSecondary} font-medium mt-1`}>Mother coil slittings</p>
        </div>

        {/* Card 6: Material Requests */}
        <div className={`p-5 rounded-2xl border shadow-sm ${theme.cardBg} ${theme.borderColor} relative overflow-hidden group hover:-translate-y-1 transition-all duration-300`}>
          <div className="absolute top-0 right-0 w-20 h-20 bg-pink-500/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />
          <div className="flex items-center justify-between mb-3">
            <span className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>Material Requests</span>
            <div className="w-8 h-8 rounded-lg bg-pink-500/10 text-pink-500 flex items-center justify-center">
              <FiActivity size={16} />
            </div>
          </div>
          <div className={`text-2xl font-black text-pink-500`}>{totalMRs}</div>
          <p className={`text-[11px] ${theme.textSecondary} font-medium mt-1`}>Raw material allocations</p>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart */}
        <div className={`lg:col-span-2 p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor}`}>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className={`text-base font-bold ${theme.headingText}`}>Production Output & Order Trend</h3>
              <p className={`text-xs ${theme.textSecondary}`}>Planned production volume vs completed jobs over time</p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 font-semibold font-mono">
              Last {trendData.length} Intervals
            </span>
          </div>

          <div className="h-64 w-full">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorQty" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} opacity={0.5} />
                  <XAxis dataKey="period" stroke={isDark ? '#94A3B8' : '#64748B'} fontSize={11} />
                  <YAxis stroke={isDark ? '#94A3B8' : '#64748B'} fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '0.75rem',
                      fontSize: '12px'
                    }}
                  />
                  <Area type="monotone" dataKey="total_qty" name="Target Qty" stroke="#3B82F6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorQty)" />
                  <Area type="monotone" dataKey="order_count" name="Order Count" stroke="#10B981" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No trend records available</div>
            )}
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className={`p-6 rounded-3xl border shadow-sm ${theme.cardBg} ${theme.borderColor} flex flex-col`}>
          <div className="mb-4">
            <h3 className={`text-base font-bold ${theme.headingText}`}>Job Order Status Breakdown</h3>
            <p className={`text-xs ${theme.textSecondary}`}>Current operational state of orders</p>
          </div>

          <div className="h-64 w-full flex-1 flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.name] || PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: '0.75rem',
                      fontSize: '12px'
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    formatter={(val) => <span className={`text-xs font-semibold ${theme.textPrimary}`}>{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-sm text-slate-400">No status records found</div>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Tab Detailed Reports Table */}
      <div className={`rounded-3xl border shadow-sm overflow-hidden ${theme.cardBg} ${theme.borderColor}`}>
        {/* Navigation Tabs Header */}
        <div className={`p-4 border-b flex flex-wrap items-center justify-between gap-4 ${theme.borderColor}`}>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'job_orders', label: 'Job Orders & Planning', count: filteredJobOrders.length, icon: FiCrosshair },
              { id: 'fgrn', label: 'Finished Goods (FGRN)', count: filteredFGRNs.length, icon: FiBox },
              { id: 'conversions', label: 'Stock Conversions / Slits', count: filteredConversions.length, icon: FiLayers },
              { id: 'material_requests', label: 'Material Requests (MR)', count: filteredMaterialRequests.length, icon: FiActivity },
              { id: 'traceability', label: 'Traceability Audit', count: filteredTraceability.length, icon: FiGitCommit }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                  activeSubTab === tab.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : `${theme.textSecondary} hover:bg-slate-100 dark:hover:bg-slate-800`
                }`}
              >
                <tab.icon size={14} />
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  activeSubTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* View Toggle & Search Box */}
          <div className="flex items-center gap-3">
            {activeSubTab === 'traceability' && (
              <div className={`flex items-center p-1 rounded-xl border ${theme.borderColor} ${isDark ? 'bg-slate-800' : 'bg-gray-100'}`}>
                <button
                  type="button"
                  onClick={() => setTraceViewMode('cards')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    traceViewMode === 'cards'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : `${theme.textSecondary} hover:text-slate-900 dark:hover:text-white`
                  }`}
                  title="Lifecycle Journey Cards"
                >
                  <FiGrid size={13} />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTraceViewMode('table')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    traceViewMode === 'table'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : `${theme.textSecondary} hover:text-slate-900 dark:hover:text-white`
                  }`}
                  title="Audit Matrix Table"
                >
                  <FiList size={13} />
                  <span>Matrix</span>
                </button>
              </div>
            )}

            <div className="relative min-w-[240px]">
              <FiSearch className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-xs ${theme.textSecondary}`} />
              <input
                type="text"
                placeholder={activeSubTab === 'traceability' ? "Search batch, serial, JO, GRN, customer..." : "Search by ID, item, serial..."}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs border outline-none ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-gray-50 border-gray-200 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Tab 1: Job Orders Table */}
        {activeSubTab === 'job_orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b text-xs font-bold uppercase tracking-wider ${theme.borderColor} ${theme.textSecondary}`}>
                <tr>
                  <th className="px-5 py-3.5">JO Number</th>
                  <th className="px-5 py-3.5">Stock No</th>
                  <th className="px-5 py-3.5">Item Description</th>
                  <th className="px-5 py-3.5 text-right">Target Qty</th>
                  <th className="px-5 py-3.5 text-right">Produced Qty</th>
                  <th className="px-5 py-3.5">Fulfillment</th>
                  <th className="px-5 py-3.5">Reference Doc</th>
                  <th className="px-5 py-3.5">Start / End Date</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme.borderColor}`}>
                {filteredJobOrders.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center text-slate-400 font-medium">
                      No Job Orders found matching the criteria.
                    </td>
                  </tr>
                ) : (
                  filteredJobOrders.map(jo => {
                    const target = Number(jo.quantity || 0);
                    const produced = Number(jo.produced_quantity || 0);
                    const pct = target > 0 ? Math.min(100, Math.round((produced / target) * 100)) : 0;

                    return (
                      <tr key={jo.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                          {jo.jo_number}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {jo.stock_number || '-'}
                        </td>
                        <td className={`px-5 py-3.5 font-medium ${theme.textPrimary}`}>
                          {jo.item_name || 'N/A'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                          {target} {jo.uom}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {produced} {jo.uom}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="w-28 flex items-center gap-2">
                            <div className="flex-1 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-blue-500' : 'bg-slate-400'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono font-semibold">{pct}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                          {jo.reference_no || '-'}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 font-medium">
                          {jo.start_date ? new Date(jo.start_date).toLocaleDateString() : '-'} → {jo.end_date && jo.end_date !== '0000-00-00' ? new Date(jo.end_date).toLocaleDateString() : 'Open'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            jo.status === 'Completed' || jo.status === 'Closed'
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : jo.status === 'In Progress'
                              ? 'bg-blue-500/10 text-blue-500'
                              : 'bg-purple-500/10 text-purple-500'
                          }`}>
                            {jo.status || 'Draft'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Finished Goods Receipts (FGRN) */}
        {activeSubTab === 'fgrn' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b text-xs font-bold uppercase tracking-wider ${theme.borderColor} ${theme.textSecondary}`}>
                <tr>
                  <th className="px-5 py-3.5">FGRN Number</th>
                  <th className="px-5 py-3.5">Job Order</th>
                  <th className="px-5 py-3.5">Item Description</th>
                  <th className="px-5 py-3.5 text-right">Produced Qty</th>
                  <th className="px-5 py-3.5">Lot No</th>
                  <th className="px-5 py-3.5">Serial / Barcode</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Received Date</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme.borderColor}`}>
                {filteredFGRNs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-slate-400 font-medium">
                      No Finished Goods Receipt Notes found.
                    </td>
                  </tr>
                ) : (
                  filteredFGRNs.map(fg => (
                    <tr key={fg.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-violet-600 dark:text-violet-400">
                        {fg.fgrn_number}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-500">
                        {fg.jo_number || '-'}
                      </td>
                      <td className={`px-5 py-3.5 font-medium ${theme.textPrimary}`}>
                        {fg.item_name || 'Manufactured Item'}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {Number(fg.quantity_produced || 0)} {fg.uom || 'Pcs'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        {fg.lot_no || '-'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500 max-w-xs truncate">
                        {fg.serial_no || '-'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500">
                          {fg.status || 'Received'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 font-medium">
                        {fg.created_at ? new Date(fg.created_at).toLocaleDateString() : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Stock Conversions / Slits */}
        {activeSubTab === 'conversions' && (
          <div className="space-y-4">
            {/* View Mode Switcher & Stats Strip */}
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/30' : 'bg-slate-50'}`}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConversionViewMode('batches')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    conversionViewMode === 'batches'
                      ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-500/20'
                      : `bg-white dark:bg-slate-800 ${theme.textSecondary} hover:bg-slate-100 dark:hover:bg-slate-700`
                  }`}
                >
                  <FiLayers size={13} />
                  Conversion Batches ({filteredConversions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setConversionViewMode('slits')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    conversionViewMode === 'slits'
                      ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-500/20'
                      : `bg-white dark:bg-slate-800 ${theme.textSecondary} hover:bg-slate-100 dark:hover:bg-slate-700`
                  }`}
                >
                  <FiBox size={13} />
                  Individual Slitted Stock Items ({filteredSlittedItems.length})
                </button>
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>Each slitted item is tracked as an individual stock item with its own unique stock number and serial genealogy.</span>
              </div>
            </div>

            {conversionViewMode === 'batches' ? (
              /* Batches View (with expandable child slitted items) */
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b text-xs font-bold uppercase tracking-wider ${theme.borderColor} ${theme.textSecondary}`}>
                    <tr>
                      <th className="w-8 px-3 py-3.5 text-center"></th>
                      <th className="px-5 py-3.5">Conversion #</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Warehouse</th>
                      <th className="px-5 py-3.5">Mother Stock Number</th>
                      <th className="px-5 py-3.5">Mother Serial</th>
                      <th className="px-5 py-3.5">Transformed Serial</th>
                      <th className="px-5 py-3.5 text-center">Slits Count</th>
                      <th className="px-5 py-3.5 text-right">Output Weight</th>
                      <th className="px-5 py-3.5 text-right">Scrap Loss</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Linked IID</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme.borderColor}`}>
                    {filteredConversions.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="px-5 py-12 text-center text-slate-400 font-medium">
                          No Stock Conversion records found.
                        </td>
                      </tr>
                    ) : (
                      filteredConversions.map(conv => {
                        const isExpanded = !!expandedConversions[conv.id];
                        const childItems = conv.items || [];

                        return (
                          <React.Fragment key={conv.id}>
                            <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                              <td className="px-3 py-3.5 text-center">
                                {childItems.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedConversions(prev => ({ ...prev, [conv.id]: !prev[conv.id] }))}
                                    className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 transition-colors"
                                    title={isExpanded ? 'Collapse Slitted Items' : 'Expand Slitted Items'}
                                  >
                                    {isExpanded ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />}
                                  </button>
                                )}
                              </td>
                              <td className="px-5 py-3.5 font-mono font-bold text-cyan-600 dark:text-cyan-400">
                                <div className="flex items-center gap-1.5">
                                  <span>{conv.conversion_number}</span>
                                  {childItems.length > 0 && (
                                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-semibold">
                                      {childItems.length} Slits
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-xs text-slate-500 font-medium">
                                {conv.conversion_date ? new Date(conv.conversion_date).toLocaleDateString() : '-'}
                              </td>
                              <td className="px-5 py-3.5 font-medium text-slate-700 dark:text-slate-300">
                                {conv.warehouse_name || 'Main Warehouse'}
                              </td>
                              <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 dark:text-white">
                                {conv.source_stock_number}
                              </td>
                              <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                                {conv.source_original_serial || '-'}
                              </td>
                              <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                                {conv.source_transformed_serial || '-'}
                              </td>
                              <td className="px-5 py-3.5 text-center font-bold text-slate-800 dark:text-slate-200">
                                {conv.split_count}
                              </td>
                              <td className="px-5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                {conv.total_output_weight} {conv.source_uom}
                              </td>
                              <td className="px-5 py-3.5 text-right font-semibold text-rose-500">
                                {conv.scrap_weight} {conv.source_uom}
                              </td>
                              <td className="px-5 py-3.5">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  conv.status === 'Issued to IID'
                                    ? 'bg-blue-500/10 text-blue-500'
                                    : 'bg-emerald-500/10 text-emerald-500'
                                }`}>
                                  {conv.status}
                                </span>
                              </td>
                              <td className="px-5 py-3.5 font-mono text-xs font-bold text-indigo-500">
                                {conv.iid_number || '-'}
                              </td>
                            </tr>

                            {/* Nested Expandable Slitted Items Row */}
                            {isExpanded && (
                              <tr className={`${isDark ? 'bg-slate-900/60' : 'bg-slate-50/80'}`}>
                                <td colSpan={12} className="px-6 py-4">
                                  <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <h5 className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 flex items-center gap-2">
                                        <FiLayers size={13} />
                                        Individual Slitted Stock Items for {conv.conversion_number} ({childItems.length} Produced)
                                      </h5>
                                      <span className="text-[11px] text-slate-400">
                                        Mother Coil: <strong>{conv.source_stock_number}</strong> (S/N: {conv.source_original_serial})
                                      </span>
                                    </div>
                                    <div className="overflow-x-auto rounded-xl border border-cyan-500/20">
                                      <table className="w-full text-left text-xs whitespace-nowrap bg-white dark:bg-slate-800/80">
                                        <thead className="bg-cyan-500/10 text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">
                                          <tr>
                                            <th className="px-4 py-2.5">Slit #</th>
                                            <th className="px-4 py-2.5">Slitted Stock Code</th>
                                            <th className="px-4 py-2.5">Description</th>
                                            <th className="px-4 py-2.5">Extended Serial (S/N)</th>
                                            <th className="px-4 py-2.5">Converted JST Code</th>
                                            <th className="px-4 py-2.5 text-right">Net Weight</th>
                                            <th className="px-4 py-2.5">Lot No</th>
                                            <th className="px-4 py-2.5 text-center">Traceability Certificate</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                                          {childItems.map((item: any, idx: number) => (
                                            <tr key={item.id || idx} className="hover:bg-cyan-50/40 dark:hover:bg-slate-700/40 transition-colors">
                                              <td className="px-4 py-2.5 font-bold text-slate-400">#{item.item_index || idx + 1}</td>
                                              <td className="px-4 py-2.5 font-mono font-bold text-cyan-700 dark:text-cyan-300">
                                                {item.stock_number}
                                              </td>
                                              <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                                                {item.description}
                                              </td>
                                              <td className="px-4 py-2.5 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                                                {item.serial_number || '-'}
                                              </td>
                                              <td className="px-4 py-2.5 font-mono font-bold text-blue-600 dark:text-blue-400">
                                                {item.jst_number || '-'}
                                              </td>
                                              <td className="px-4 py-2.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                                                {item.weight} {item.uom || conv.source_uom || 'Each'}
                                              </td>
                                              <td className="px-4 py-2.5 font-mono text-slate-500">
                                                {item.lot_number || '-'}
                                              </td>
                                              <td className="px-4 py-2.5 text-center">
                                                <button
                                                  type="button"
                                                  onClick={() => handleGenerateSlitCertificate(item, conv)}
                                                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white flex items-center gap-1.5 shadow-sm transition-all mx-auto active:scale-95"
                                                  title={`Download Traceability Certificate for ${item.stock_number}`}
                                                >
                                                  <FiPrinter size={12} />
                                                  Slit Certificate (PDF)
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Dedicated Slits Flattened View (Every slitted stock item is a traceable row) */
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b text-xs font-bold uppercase tracking-wider ${theme.borderColor} ${theme.textSecondary}`}>
                    <tr>
                      <th className="px-5 py-3.5">Slitted Stock No</th>
                      <th className="px-5 py-3.5">Slit Description</th>
                      <th className="px-5 py-3.5">Converted JST Code</th>
                      <th className="px-5 py-3.5">Slit Serial (S/N)</th>
                      <th className="px-5 py-3.5 text-right">Slit Weight</th>
                      <th className="px-5 py-3.5">Mother Coil (Origin)</th>
                      <th className="px-5 py-3.5">Inbound GRN & Supplier</th>
                      <th className="px-5 py-3.5">Conversion Doc</th>
                      <th className="px-5 py-3.5">Shopfloor Status</th>
                      <th className="px-5 py-3.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme.borderColor}`}>
                    {filteredSlittedItems.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-5 py-12 text-center text-slate-400 font-medium">
                          No Slitted Stock Items found.
                        </td>
                      </tr>
                    ) : (
                      filteredSlittedItems.map((slit, idx) => {
                        const parent = slit.parentConversion || {};
                        return (
                          <tr key={`${slit.id}-${idx}`} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="px-5 py-3.5 font-mono font-bold text-cyan-600 dark:text-cyan-400">
                              {slit.stock_number}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300 max-w-xs truncate">
                              {slit.description}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                              {slit.jst_number || '-'}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {slit.serial_number || '-'}
                            </td>
                            <td className="px-5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                              {slit.weight} {slit.uom || parent.source_uom || 'Each'}
                            </td>
                            <td className="px-5 py-3.5 text-xs font-mono">
                              <div className="font-bold text-slate-800 dark:text-white">{parent.source_stock_number}</div>
                              <div className="text-[11px] text-slate-400">S/N: {parent.source_original_serial || '-'}</div>
                            </td>
                            <td className="px-5 py-3.5 text-xs">
                              <div className="font-semibold text-slate-800 dark:text-slate-200">{parent.supplier_name || 'Standard Inventory'}</div>
                              <div className="font-mono text-[11px] text-slate-400">{parent.grn_number || 'Direct Stock'}</div>
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs font-bold text-cyan-600 dark:text-cyan-400">
                              {parent.conversion_number}
                            </td>
                            <td className="px-5 py-3.5">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                parent.status === 'Issued to IID'
                                  ? 'bg-blue-500/10 text-blue-500'
                                  : 'bg-emerald-500/10 text-emerald-500'
                              }`}>
                                {parent.status || 'Active'}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <button
                                type="button"
                                onClick={() => handleGenerateSlitCertificate(slit, parent)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white flex items-center gap-1.5 shadow-sm transition-all mx-auto active:scale-95"
                                title={`Download Official Traceability Certificate for ${slit.stock_number}`}
                              >
                                <FiPrinter size={13} />
                                Trace Certificate (PDF)
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Material Requests */}
        {activeSubTab === 'material_requests' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b text-xs font-bold uppercase tracking-wider ${theme.borderColor} ${theme.textSecondary}`}>
                <tr>
                  <th className="px-5 py-3.5">MR Number</th>
                  <th className="px-5 py-3.5">Job Order</th>
                  <th className="px-5 py-3.5 text-center">Items Count</th>
                  <th className="px-5 py-3.5 text-right">Requested Qty</th>
                  <th className="px-5 py-3.5 text-right">Issued Qty</th>
                  <th className="px-5 py-3.5">Fulfillment Rate</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Remarks</th>
                  <th className="px-5 py-3.5">Created Date</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme.borderColor}`}>
                {filteredMaterialRequests.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-12 text-center text-slate-400 font-medium">
                      No Material Requests found.
                    </td>
                  </tr>
                ) : (
                  filteredMaterialRequests.map(mr => {
                    const req = Number(mr.requested_qty || 0);
                    const iss = Number(mr.issued_qty || 0);
                    const pct = req > 0 ? Math.min(100, Math.round((iss / req) * 100)) : 0;

                    return (
                      <tr key={mr.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3.5 font-mono font-bold text-pink-600 dark:text-pink-400">
                          {mr.mr_number}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-500">
                          {mr.jo_number || '-'}
                        </td>
                        <td className="px-5 py-3.5 text-center font-bold text-slate-800 dark:text-slate-200">
                          {mr.total_items}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                          {req}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {iss}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="w-28 flex items-center gap-2">
                            <div className="flex-1 bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-blue-500' : 'bg-slate-400'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono font-semibold">{pct}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            mr.status === 'Completed' || pct >= 100
                              ? 'bg-emerald-500/10 text-emerald-500'
                              : 'bg-purple-500/10 text-purple-500'
                          }`}>
                            {mr.status || 'Draft'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 max-w-xs truncate">
                          {mr.remarks || '-'}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 font-medium">
                          {mr.created_at ? new Date(mr.created_at).toLocaleDateString() : '-'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 5: Traceability Audit */}
        {activeSubTab === 'traceability' && (
          <div className="p-6 space-y-6">
            {/* 6-Stage Milestone Pipeline Ribbon */}
            <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/40' : 'bg-slate-50'}`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                <div>
                  <h4 className={`text-sm font-extrabold ${theme.headingText} flex items-center gap-2`}>
                    <FiGitCommit className="text-emerald-500" />
                    Bidirectional Lifecycle Audit Pipeline
                  </h4>
                  <p className={`text-xs ${theme.textSecondary}`}>
                    Full chronological reconciliation connecting upstream raw materials, intermediate processing, shop floor assembly, and customer fulfillment.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-full font-bold bg-emerald-500/10 text-emerald-500 font-mono">
                    {filteredTraceability.length} Traced Chains
                  </span>
                </div>
              </div>

              {/* Visual 6 Milestones Stepper Header */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/60">
                {[
                  { step: '01', title: 'Inbound Raw Material', desc: 'Supplier PO & Coil GRN', color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                  { step: '02', title: 'Slitting / Conversion', desc: 'JST Slits & Scrap Trim', color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
                  { step: '03', title: 'Factory Issuance', desc: 'MR & Internal Issue (IID)', color: 'text-rose-500', bg: 'bg-rose-500/10' },
                  { step: '04', title: 'Machine Assembly', desc: 'Job Order Execution', color: 'text-amber-500', bg: 'bg-amber-500/10' },
                  { step: '05', title: 'Final Packaging', desc: 'FGRN Batch & FG Serial', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                  { step: '06', title: 'Customer Dispatch', desc: 'DO, Vehicle & Invoice', color: 'text-blue-500', bg: 'bg-blue-500/10' }
                ].map((st, idx) => (
                  <div key={idx} className={`p-2.5 rounded-xl border ${theme.borderColor} ${isDark ? 'bg-slate-800' : 'bg-white'} flex flex-col justify-between`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-[10px] font-black font-mono px-1.5 py-0.5 rounded ${st.bg} ${st.color}`}>
                        {st.step}
                      </span>
                      <FiChevronRight className="text-slate-400 text-xs" />
                    </div>
                    <div>
                      <div className={`text-xs font-bold leading-tight ${theme.textPrimary}`}>{st.title}</div>
                      <div className={`text-[10px] ${theme.textSecondary} truncate`}>{st.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Empty State */}
            {filteredTraceability.length === 0 ? (
              <div className="py-16 text-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-3">
                  <FiGitCommit size={28} />
                </div>
                <h4 className={`text-base font-bold ${theme.headingText}`}>No Traceability Records Found</h4>
                <p className={`text-xs ${theme.textSecondary} max-w-md mx-auto mt-1`}>
                  No finished goods match your search or filter parameters. Try clearing filters or searching by a specific Batch No, FG Serial, Mother Coil S/N, or Delivery Order.
                </p>
              </div>
            ) : traceViewMode === 'cards' ? (
              /* Cards View */
              <div className="space-y-6">
                {filteredTraceability.map((trc, idx) => (
                  <div
                    key={`${trc.fgrn_id}-${trc.fg_item_id || idx}`}
                    className={`rounded-2xl border p-5 shadow-sm transition-all hover:shadow-md ${theme.cardBg} ${theme.borderColor} relative overflow-hidden`}
                  >
                    {/* Top Glow Accent */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-emerald-500 to-blue-500" />

                    {/* Card Summary Header */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="px-3 py-1 rounded-xl text-xs font-black bg-emerald-500 text-white shadow-sm flex items-center gap-1.5 font-mono">
                          <FiBox size={13} />
                          BATCH: {trc.batch_no || 'LOT-STD'}
                        </span>
                        <div>
                          <h3 className={`text-base font-bold ${theme.headingText} flex items-center gap-2`}>
                            {trc.fg_item_name}
                            <span className="text-xs font-mono text-slate-400 font-normal">({trc.fg_stock_number})</span>
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-0.5">
                            <span>Produced: <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">{trc.quantity_produced} {trc.fg_uom}</strong></span>
                            <span>•</span>
                            <span>Warehouse: <strong>{trc.fgrn_warehouse_name}</strong></span>
                            <span>•</span>
                            <span>Mfg Date: <strong>{trc.fgrn_date ? trc.fgrn_date.split(' ')[0] : '-'}</strong></span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start lg:self-auto">
                        <button
                          type="button"
                          onClick={() => setSelectedTraceRecord(trc)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors"
                        >
                          <FiEye size={13} />
                          Audit Dossier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGenerateCertificate(trc)}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm transition-all shadow-emerald-500/20 active:scale-95"
                        >
                          <FiPrinter size={13} />
                          Certificate (PDF)
                        </button>
                      </div>
                    </div>

                    {/* 6-Stage Interactive Milestone Stepper Flow */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-4">
                      {/* Milestone 1: Raw Inbound */}
                      <div className={`p-3.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 flex flex-col justify-between`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">1. Inbound Coil</span>
                            <FiTruck className="text-indigo-500 text-xs" />
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{trc.supplier_name || 'Standard Inventory'}</div>
                            <div className="text-[11px] text-slate-500 font-mono">PO: {trc.po_number || '-'}</div>
                            <div className="text-[11px] text-slate-500 font-mono">GRN: {trc.grn_number || 'Direct Stock'}</div>
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-indigo-500/20 flex items-center justify-between text-[11px]">
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 font-semibold">{trc.raw_serial_number || 'Standard'}</span>
                          <span className="font-bold text-slate-700 dark:text-slate-300">{trc.raw_received_weight ? `${trc.raw_received_weight} Kg` : '-'}</span>
                        </div>
                      </div>

                      {/* Milestone 2: Slitting Transformation */}
                      <div className={`p-3.5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 flex flex-col justify-between`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase text-cyan-500 tracking-wider">2. Slit Processing</span>
                            <FiLayers className="text-cyan-500 text-xs" />
                          </div>
                          {trc.conversion_number ? (
                            <div className="space-y-1 text-xs">
                              <div className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">{trc.conversion_number}</div>
                              <div className="text-[11px] text-slate-500 font-mono truncate">JST S/N: {trc.source_transformed_serial || '-'}</div>
                              <div className="text-[11px] text-slate-500">Output: {trc.total_output_weight} Kg</div>
                            </div>
                          ) : (
                            <div className="space-y-1 text-xs">
                              <div className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">Direct Material</div>
                              <div className="text-[11px] text-slate-500">No Slitting Needed</div>
                              <div className="text-[11px] text-slate-500">Factory Assembly</div>
                            </div>
                          )}
                        </div>
                        <div className="mt-3 pt-2 border-t border-cyan-500/20">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="text-slate-500 text-[10px]">Yield</span>
                            <span className="font-bold text-cyan-600 dark:text-cyan-400 font-mono">{trc.conversion_number ? `${trc.yield_percentage}%` : '100%'}</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${Math.min(100, Number(trc.yield_percentage || 100))}%` }} />
                          </div>
                        </div>
                      </div>

                      {/* Milestone 3: Floor Issuance */}
                      <div className={`p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 flex flex-col justify-between`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase text-rose-500 tracking-wider">3. Floor Issue</span>
                            <FiArrowUpRight className="text-rose-500 text-xs" />
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="font-mono font-bold text-rose-600 dark:text-rose-400">{trc.iid_number || '-'}</div>
                            <div className="text-[11px] text-slate-500 font-mono">MR: {trc.mr_number || '-'}</div>
                            <div className="text-[11px] text-slate-500 truncate" title={trc.issued_to}>{trc.issued_to || 'Plant Floor'}</div>
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-rose-500/20 text-[11px] text-slate-500 font-medium">
                          Date: {trc.issued_date ? trc.issued_date.split(' ')[0] : '-'}
                        </div>
                      </div>

                      {/* Milestone 4: Job Order Assembly */}
                      <div className={`p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 flex flex-col justify-between`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase text-amber-500 tracking-wider">4. Job Order</span>
                            <FiCrosshair className="text-amber-500 text-xs" />
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="font-mono font-bold text-amber-600 dark:text-amber-400">{trc.jo_number || '-'}</div>
                            <div className="text-[11px] text-slate-500">Planned: {trc.jo_quantity} {trc.jo_uom}</div>
                            <div className="text-[11px] text-slate-500 font-mono">Ref: {trc.jo_reference_no || '-'}</div>
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-amber-500/20 flex items-center justify-between">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            trc.jo_status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                          }`}>
                            {trc.jo_status}
                          </span>
                        </div>
                      </div>

                      {/* Milestone 5: Finished Good FGRN */}
                      <div className={`p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex flex-col justify-between`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase text-emerald-600 tracking-wider">5. Final Output</span>
                            <FiCheckCircle className="text-emerald-500 text-xs" />
                          </div>
                          <div className="space-y-1 text-xs">
                            <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{trc.fgrn_number}</div>
                            <div className="text-[11px] text-slate-500 truncate" title={formatSerial(trc.fg_serial_no)}>
                              FG S/N: {formatSerial(trc.fg_serial_no)}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                              {trc.quantity_produced} {trc.fg_uom}
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-emerald-500/20 flex items-center justify-between">
                          <span className="text-[10px] font-bold text-emerald-600">{trc.fgrn_status}</span>
                          <span className="text-[10px] text-slate-400">{trc.fgrn_warehouse_name}</span>
                        </div>
                      </div>

                      {/* Milestone 6: Dispatch & Invoicing */}
                      <div className={`p-3.5 rounded-xl border border-blue-500/20 bg-blue-500/5 flex flex-col justify-between`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-black uppercase text-blue-500 tracking-wider">6. Dispatch</span>
                            <FiShare2 className="text-blue-500 text-xs" />
                          </div>
                          {trc.do_number ? (
                            <div className="space-y-1 text-xs">
                              <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">{trc.customer_name}</div>
                              <div className="text-[11px] text-slate-500 font-mono">DO: {trc.do_number}</div>
                              <div className="text-[11px] text-slate-500 font-mono">Inv: {trc.invoice_number || '-'}</div>
                            </div>
                          ) : (
                            <div className="space-y-1 text-xs">
                              <div className="font-semibold text-amber-600 dark:text-amber-400">In Warehouse Stock</div>
                              <div className="text-[11px] text-slate-500">Not Dispatched Yet</div>
                              <div className="text-[11px] text-slate-400 font-mono">Pending Sales Order</div>
                            </div>
                          )}
                        </div>
                        <div className="mt-3 pt-2 border-t border-blue-500/20 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400 text-[10px]">{trc.do_number ? (trc.vehicle_number || '-') : 'In Stock'}</span>
                          <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">
                            {trc.do_number ? `LKR ${Number(trc.invoice_amount || 0).toLocaleString()}` : '-'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Table View */
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b text-xs font-bold uppercase tracking-wider ${theme.borderColor} ${theme.textSecondary}`}>
                    <tr>
                      <th className="px-5 py-3.5">Batch / Lot</th>
                      <th className="px-5 py-3.5">Finished Product</th>
                      <th className="px-5 py-3.5 text-right">Produced Qty</th>
                      <th className="px-5 py-3.5">FGRN & JO</th>
                      <th className="px-5 py-3.5">IID No</th>
                      <th className="px-5 py-3.5">Mother Coil S/N</th>
                      <th className="px-5 py-3.5">Slitted JST S/N</th>
                      <th className="px-5 py-3.5">Raw GRN & Supplier</th>
                      <th className="px-5 py-3.5">Outbound Dispatch</th>
                      <th className="px-5 py-3.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${theme.borderColor}`}>
                    {filteredTraceability.map((trc, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3.5">
                          <span className="px-2 py-0.5 rounded font-mono text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {trc.batch_no || 'LOT-STD'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className={`font-semibold ${theme.textPrimary}`}>{trc.fg_item_name}</div>
                          <div className="text-[11px] font-mono text-slate-400">{trc.fg_stock_number}</div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-900 dark:text-white">
                          {trc.quantity_produced} {trc.fg_uom}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          <div className="font-semibold text-emerald-600 dark:text-emerald-400">{trc.fgrn_number}</div>
                          <div className="text-amber-600 dark:text-amber-400">{trc.jo_number}</div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-rose-500">
                          {trc.iid_number}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          <div className="font-bold text-indigo-600 dark:text-indigo-400">{trc.raw_serial_number || 'Direct'}</div>
                          <div className="text-[11px] text-slate-400">{trc.raw_received_weight ? `${trc.raw_received_weight} Kg` : '-'}</div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          <div className="font-bold text-cyan-600 dark:text-cyan-400">{trc.source_transformed_serial || 'Direct'}</div>
                          <div className="text-[11px] text-emerald-500 font-semibold">Yield: {trc.conversion_number ? `${trc.yield_percentage}%` : '100%'}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{trc.supplier_name || 'Standard Inventory'}</div>
                          <div className="font-mono text-[11px] text-slate-400">{trc.grn_number || 'Direct Stock'}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {trc.do_number ? (
                            <>
                              <div className="font-semibold text-slate-800 dark:text-slate-200">{trc.customer_name}</div>
                              <div className="font-mono text-[11px] text-blue-500">DO: {trc.do_number}</div>
                            </>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400">
                              In Stock / Unallocated
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedTraceRecord(trc)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                              title="Inspect Full Audit Dossier"
                            >
                              <FiEye size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleGenerateCertificate(trc)}
                              className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                              title="Download Traceability Certificate"
                            >
                              <FiPrinter size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Detailed Traceability Audit Dossier Modal */}
      {selectedTraceRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className={`w-full max-w-4xl rounded-3xl border shadow-2xl overflow-hidden ${theme.cardBg} ${theme.borderColor} my-8`}>
            {/* Modal Header */}
            <div className="p-6 border-b flex items-center justify-between bg-gradient-to-r from-slate-900 to-blue-950 text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-bold shadow-lg">
                  <FiGitCommit size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                    Traceability Audit Dossier
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold">
                      {selectedTraceRecord.batch_no}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Comprehensive bidirectional manufacturing genealogy & dispatch reconciliation
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateCertificate(selectedTraceRecord)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-2 shadow-md transition-all active:scale-95"
                >
                  <FiPrinter size={14} />
                  Download Certificate (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTraceRecord(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Product Profile Strip */}
              <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/40' : 'bg-slate-50'}`}>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Product Name</span>
                    <div className="font-bold text-slate-800 dark:text-white mt-0.5">{selectedTraceRecord.fg_item_name}</div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Stock Code</span>
                    <div className="font-mono font-semibold text-slate-800 dark:text-white mt-0.5">{selectedTraceRecord.fg_stock_number}</div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Batch Quantity</span>
                    <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {selectedTraceRecord.quantity_produced} {selectedTraceRecord.fg_uom}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Storage Facility</span>
                    <div className="font-semibold text-slate-800 dark:text-white mt-0.5">{selectedTraceRecord.fgrn_warehouse_name}</div>
                  </div>
                </div>
              </div>

              {/* 6 Lifecycle Milestone Detail Blocks */}
              <div className="space-y-4">
                <h4 className={`text-xs font-black uppercase tracking-wider ${theme.textSecondary}`}>
                  Complete Milestone Genealogy
                </h4>

                {/* Milestone 1: Raw Material Inbound */}
                <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/20' : 'bg-white'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold text-xs">1</span>
                    <h5 className="font-bold text-sm text-indigo-600 dark:text-indigo-400">Inbound Raw Material Receipt</h5>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">Supplier Name</span>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{selectedTraceRecord.supplier_name}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">PO Number & GRN</span>
                      <div className="font-mono font-semibold">{selectedTraceRecord.po_number || '-'} / {selectedTraceRecord.grn_number}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Mother Coil S/N & Lot</span>
                      <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {selectedTraceRecord.raw_serial_number} ({selectedTraceRecord.raw_lot_number || '-'})
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Received Weight</span>
                      <div className="font-bold">{selectedTraceRecord.raw_received_weight} Kg</div>
                    </div>
                  </div>
                </div>

                {/* Milestone 2: Slitting / Conversion */}
                <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/20' : 'bg-white'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-cyan-500/10 text-cyan-500 flex items-center justify-center font-bold text-xs">2</span>
                    <h5 className="font-bold text-sm text-cyan-600 dark:text-cyan-400">Intermediate Coil Slitting & Yield</h5>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">Conversion Document</span>
                      <div className="font-mono font-semibold">{selectedTraceRecord.conversion_number || 'SC-00001'}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Transformed Slit S/N</span>
                      <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
                        {selectedTraceRecord.source_transformed_serial || '-'}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Output Slits vs Scrap</span>
                      <div>Output: <strong>{selectedTraceRecord.total_output_weight} Kg</strong> | Scrap: <strong>{selectedTraceRecord.scrap_weight} Kg</strong></div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Slitting Yield %</span>
                      <div className="font-mono font-black text-emerald-500">{selectedTraceRecord.yield_percentage}%</div>
                    </div>
                  </div>
                </div>

                {/* Milestone 3: Material Issuance */}
                <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/20' : 'bg-white'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold text-xs">3</span>
                    <h5 className="font-bold text-sm text-rose-600 dark:text-rose-400">Shop-Floor Material Issuance</h5>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">Internal Issue (IID)</span>
                      <div className="font-mono font-bold text-rose-600 dark:text-rose-400">{selectedTraceRecord.iid_number}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Material Request (MR)</span>
                      <div className="font-mono font-semibold">{selectedTraceRecord.mr_number || '-'}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Issued Destination / Floor</span>
                      <div className="font-medium truncate">{selectedTraceRecord.issued_to}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Issue Date</span>
                      <div>{selectedTraceRecord.issued_date ? selectedTraceRecord.issued_date.split(' ')[0] : '-'}</div>
                    </div>
                  </div>
                </div>

                {/* Milestone 4: Job Order */}
                <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/20' : 'bg-white'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-xs">4</span>
                    <h5 className="font-bold text-sm text-amber-600 dark:text-amber-400">Machine Assembly & Job Order</h5>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">Job Order No</span>
                      <div className="font-mono font-bold text-amber-600 dark:text-amber-400">{selectedTraceRecord.jo_number}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Planned Quantity</span>
                      <div className="font-bold">{selectedTraceRecord.jo_quantity} {selectedTraceRecord.jo_uom}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Execution Status</span>
                      <div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-500">
                          {selectedTraceRecord.jo_status}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Timeline</span>
                      <div className="font-mono text-[11px]">
                        {selectedTraceRecord.jo_start_date || '-'} ➔ {selectedTraceRecord.jo_end_date && selectedTraceRecord.jo_end_date !== '0000-00-00' ? selectedTraceRecord.jo_end_date : 'Open'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Milestone 5: Finished Good FGRN */}
                <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/20' : 'bg-white'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-xs">5</span>
                    <h5 className="font-bold text-sm text-emerald-600 dark:text-emerald-400">Final Packaging & FGRN Output</h5>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px]">FGRN Number</span>
                      <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{selectedTraceRecord.fgrn_number}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Batch / Lot No</span>
                      <div className="font-mono font-black text-emerald-600 dark:text-emerald-400">{selectedTraceRecord.batch_no}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Finished Good Serial No</span>
                      <div className="font-mono text-xs">{formatSerial(selectedTraceRecord.fg_serial_no)}</div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px]">Verified Produced Qty</span>
                      <div className="font-bold">{selectedTraceRecord.quantity_produced} {selectedTraceRecord.fg_uom}</div>
                    </div>
                  </div>
                </div>

                {/* Milestone 6: Customer Dispatch */}
                <div className={`p-4 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-800/20' : 'bg-white'}`}>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs">6</span>
                    <h5 className="font-bold text-sm text-blue-600 dark:text-blue-400">Customer Dispatch & Outbound Sales</h5>
                  </div>
                  {selectedTraceRecord.do_number ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 text-[11px]">Customer Name</span>
                        <div className="font-bold text-slate-800 dark:text-white">{selectedTraceRecord.customer_name}</div>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[11px]">Delivery Order (DO)</span>
                        <div className="font-mono font-bold text-blue-600 dark:text-blue-400">{selectedTraceRecord.do_number}</div>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[11px]">Logistics Vehicle</span>
                        <div className="font-semibold">{selectedTraceRecord.vehicle_number || '-'}</div>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[11px]">Sales Invoice & Amount</span>
                        <div>
                          <span className="font-mono font-semibold">{selectedTraceRecord.invoice_number || '-'}</span> • <span className="font-bold text-blue-600">LKR {Number(selectedTraceRecord.invoice_amount || 0).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 text-[11px]">Inventory Status</span>
                        <div className="font-bold text-amber-600 dark:text-amber-400">In Warehouse Stock</div>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[11px]">Dispatch Reference</span>
                        <div className="font-mono text-slate-500">Pending Customer Order</div>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[11px]">Storage Facility</span>
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{selectedTraceRecord.fgrn_warehouse_name || 'Main Warehouse'}</div>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[11px]">Sales Allocation</span>
                        <div className="text-slate-500">Available for Dispatch</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className={`p-4 border-t flex items-center justify-between ${theme.borderColor} bg-slate-50 dark:bg-slate-800/50`}>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <FiShield className="text-emerald-500" />
                <span>Audited via VIS ERP PP/PPC Module • Complete Bidirectional Conformance</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTraceRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 transition-colors"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

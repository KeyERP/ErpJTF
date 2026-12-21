import jsPDF from 'jspdf';
import numberToWords from './AmountInWords';
import { formatDate } from './dateUtils';
import { formatMoney } from '../contexts/CurrencyContext';

export interface RetailThermalInvoiceItem {
  item_name: string;
  stock_number?: string;
  quantity: number;
  unit_price: number;
  discount?: number;
  total: number;
}

export interface RetailThermalInvoiceData {
  invoice_number: string;
  invoice_date: string;
  invoice_time?: string;
  customer_name?: string;
  customer_phone?: string;
  items: RetailThermalInvoiceItem[];
  subtotal: number;
  discount_amount?: number;
  tax_amount?: number;
  tax_rate?: number;
  grand_total: number;
  payment_method?: string;
  cash_tendered?: number;
  change_amount?: number;
  cashier_name?: string;
  terminal_id?: string;
  company?: {
    name?: string;
    address?: string;
    tel?: string;
    vat_no?: string;
    tin?: string;
  };
}

const DEFAULT_COMPANY = {
  name: 'VIS ERP RETAIL STORE',
  address: 'Main Street, Colombo, Sri Lanka',
  tel: '011 2345678',
  vat_no: '174022291 - 7000',
};

function fmtDate(value?: string): string {
  if (!value) return formatDate(new Date());
  return formatDate(value);
}

function fmtTime(value?: string): string {
  if (value) return value;
  const now = new Date();
  return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

/**
 * Generates a high-contrast monochrome 4-inch (101.6mm width) thermal receipt PDF
 * specifically designed for retail sales thermal printers.
 */
export async function generateRetailThermalInvoice(data: RetailThermalInvoiceData): Promise<jsPDF> {
  const paperWidth = 101.6; // 4 inches in mm
  const margin = 4; // 4 mm left and right margins
  const topMargin = 4; // 4 mm top margin
  const bottomMargin = 4; // 4 mm bottom margin
  const contentWidth = paperWidth - margin * 2; // 93.6 mm

  // Calculate dynamic receipt height based on item count and detail rows
  const headerHeight = 45;
  const metaHeight = 25;
  const tableHeaderHeight = 10;
  const itemRowHeight = 10; // per item
  const itemsTotalHeight = Math.max(1, data.items.length) * itemRowHeight;
  const summaryHeight = 55;
  const footerHeight = 35;

  const estimatedHeight = topMargin + headerHeight + metaHeight + tableHeaderHeight + itemsTotalHeight + summaryHeight + footerHeight + bottomMargin;
  const pageHeight = Math.max(180, Math.ceil(estimatedHeight));

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [paperWidth, pageHeight]
  });

  // Monochrome black ink settings for thermal print heads
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);

  let currentY = topMargin;

  // ── 1. STORE HEADER ──────────────────────────────────────────────────────────
  const company = { ...DEFAULT_COMPANY, ...(data.company || {}) };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(company.name.toUpperCase(), paperWidth / 2, currentY, { align: 'center' });
  currentY += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(company.address, paperWidth / 2, currentY, { align: 'center' });
  currentY += 5;
  doc.text(`TEL: ${company.tel} | VAT NO: ${company.vat_no}`, paperWidth / 2, currentY, { align: 'center' });
  currentY += 6;

  // Receipt Title Box
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('*** RETAIL TAX INVOICE ***', paperWidth / 2, currentY, { align: 'center' });
  currentY += 6;

  // Dashed Separator Line
  const drawDashedLine = (y: number) => {
    doc.setLineDashPattern([1, 1], 0);
    doc.line(margin, y, paperWidth - margin, y);
    doc.setLineDashPattern([], 0); // reset to solid
  };

  drawDashedLine(currentY);
  currentY += 5;

  // ── 2. METADATA SECTION ──────────────────────────────────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);

  doc.setFont('helvetica', 'bold');
  doc.text('INV NO :', margin, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(data.invoice_number, margin + 18, currentY);

  doc.setFont('helvetica', 'bold');
  doc.text('DATE:', paperWidth - margin - 35, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(fmtDate(data.invoice_date), paperWidth - margin, currentY, { align: 'right' });
  currentY += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.text('CASHIER:', margin, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(data.cashier_name || 'POS Cashier', margin + 18, currentY);

  doc.setFont('helvetica', 'bold');
  doc.text('TIME:', paperWidth - margin - 35, currentY);
  doc.setFont('helvetica', 'normal');
  doc.text(fmtTime(data.invoice_time), paperWidth - margin, currentY, { align: 'right' });
  currentY += 5.5;

  doc.setFont('helvetica', 'bold');
  doc.text('CUST  :', margin, currentY);
  doc.setFont('helvetica', 'normal');
  const custName = data.customer_name || 'Walk-in Customer';
  const custPhone = data.customer_phone ? ` (${data.customer_phone})` : '';
  doc.text(`${custName}${custPhone}`, margin + 18, currentY);
  currentY += 5.5;

  drawDashedLine(currentY);
  currentY += 5;

  // ── 3. ITEMS TABLE HEADER ────────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('ITEM DESCRIPTION', margin, currentY);
  doc.text('QTY', margin + 46, currentY, { align: 'right' });
  doc.text('PRICE', margin + 68, currentY, { align: 'right' });
  doc.text('TOTAL', paperWidth - margin, currentY, { align: 'right' });
  currentY += 4;

  doc.setLineWidth(0.4);
  doc.line(margin, currentY, paperWidth - margin, currentY);
  currentY += 5;

  // ── 4. ITEM LIST ─────────────────────────────────────────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  data.items.forEach((item) => {
    const sku = item.stock_number ? `[${item.stock_number}] ` : '';
    const fullItemTitle = `${sku}${item.item_name}`;

    // Truncate/wrap item title if too long to prevent table overlap
    const splitTitle = doc.splitTextToSize(fullItemTitle, 40);
    
    // Print item name
    doc.text(splitTitle[0], margin, currentY);

    // Qty, Unit Price, Total
    doc.text(String(Math.round(item.quantity)), margin + 46, currentY, { align: 'right' });
    doc.text(item.unit_price.toFixed(2), margin + 68, currentY, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(item.total.toFixed(2), paperWidth - margin, currentY, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    currentY += 5.5;

    // If item title wrapped to 2nd line
    if (splitTitle.length > 1) {
      doc.text(splitTitle[1], margin + 2, currentY);
      currentY += 5.5;
    }
  });

  currentY += 2;
  drawDashedLine(currentY);
  currentY += 5;

  // ── 5. FINANCIAL SUMMARY ─────────────────────────────────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);

  const drawSummaryRow = (label: string, value: string, isBold = false) => {
    if (isBold) doc.setFont('helvetica', 'bold');
    else doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(label, margin + 15, currentY);
    doc.text(value, paperWidth - margin, currentY, { align: 'right' });
    currentY += 5.5;
  };

  drawSummaryRow('SUBTOTAL :', formatMoney(data.subtotal));

  if (data.discount_amount && data.discount_amount > 0) {
    drawSummaryRow('DISCOUNT :', `-${formatMoney(data.discount_amount)}`);
  }

  if (data.tax_amount && data.tax_amount > 0) {
    const taxLabel = data.tax_rate ? `VAT (${data.tax_rate}%) :` : 'VAT :';
    drawSummaryRow(taxLabel, formatMoney(data.tax_amount));
  }

  doc.setLineWidth(0.4);
  doc.line(margin + 15, currentY, paperWidth - margin, currentY);
  currentY += 5;

  // GRAND TOTAL (Emphasized Large Bold)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('GRAND TOTAL :', margin + 10, currentY);
  doc.text(formatMoney(data.grand_total), paperWidth - margin, currentY, { align: 'right' });
  currentY += 7;

  doc.setLineWidth(0.4);
  doc.line(margin + 10, currentY, paperWidth - margin, currentY);
  currentY += 5;

  // PAYMENT DETAILS
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'normal');
  drawSummaryRow('PAYMENT METHOD :', data.payment_method || 'Cash');

  if (data.payment_method === 'Cash' && data.cash_tendered) {
    drawSummaryRow('CASH TENDERED  :', formatMoney(data.cash_tendered));
    const change = data.change_amount || (data.cash_tendered > data.grand_total ? data.cash_tendered - data.grand_total : 0);
    drawSummaryRow('CHANGE DUE     :', formatMoney(change), true);
  }

  currentY += 2;
  drawDashedLine(currentY);
  currentY += 6;

  // ── 6. FOOTER & TEAR-OFF NOTICE ─────────────────────────────────────────────
  const totalQty = data.items.reduce((acc, item) => acc + item.quantity, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`TOTAL ITEMS SOLD: ${totalQty}`, paperWidth / 2, currentY, { align: 'center' });
  currentY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Thank you for your purchase!', paperWidth / 2, currentY, { align: 'center' });
  currentY += 5;
  doc.text('Goods sold are returnable within 7 days with valid receipt.', paperWidth / 2, currentY, { align: 'center' });
  currentY += 5;

  doc.setFontSize(8.5);
  doc.text('*** Powered by VIS ERP System - Retail POS ***', paperWidth / 2, currentY, { align: 'center' });
  currentY += 6;

  // Paper Tear Indicator Line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('- - - - - - - - - - CUT HERE - - - - - - - - - -', paperWidth / 2, currentY, { align: 'center' });

  return doc;
}

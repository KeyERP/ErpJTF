import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { FiX, FiMail, FiDownload, FiTruck, FiPrinter, FiCopy } from 'react-icons/fi';
import EditLogisticsModal from './common/EditLogisticsModal';
import { authenticatedFetch } from '../utils/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { addStandardHeader } from '../utils/pdfHeader';
import { generateInvoicePDF, formatSalesPerson, type InvoicePDFData } from '../utils/generateInvoicePDF';
import { generatePrePrintedInvoice } from '../utils/generatePrePrintedInvoice';
import { generatePrePrintedDeliveryOrder } from '../utils/generatePrePrintedDeliveryOrder';
import { generatePrePrintedCreditNote } from '../utils/generatePrePrintedCreditNote';
import { generateDotMatrixInvoice } from '../utils/generateDotMatrixInvoice';
import { generateDotMatrixDeliveryOrder } from '../utils/generateDotMatrixDeliveryOrder';
import { generateDotMatrixCreditNote } from '../utils/generateDotMatrixCreditNote';
import { generateDotMatrixSalesOrder } from '../utils/generateDotMatrixSalesOrder';
import { generateDotMatrixDispatchNote } from '../utils/generateDotMatrixDispatchNote';
import { generateDotMatrixReturnNote } from '../utils/generateDotMatrixReturnNote';
import { formatDate, formatDateTime } from '../utils/dateUtils';
import { calculateInvoiceStatus } from '../utils/invoiceStatus';
import numberToWords from '../utils/AmountInWords';

interface DocumentViewerModalProps {
    isOpen: boolean;
    onClose: () => void;
    docType: 'Invoice' | 'Proforma Invoice' | 'Delivery Order' | 'Balance Order' | 'Material Return' | 'Return Note' | 'Credit Note' | 'Dispatch Note' | 'GRN' | 'Stock Adjustment' | 'Stock Transfer' | 'Sales Order' | 'Stock Location Change';
    docId: number | string;
}

export default function DocumentViewerModal({ isOpen, onClose, docType, docId }: DocumentViewerModalProps) {
    const { theme, currentTheme } = useTheme();
    const { formatMoney: formatCurrency } = useCurrency();
    const isDark = currentTheme === 'theme_dark_pro';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [sendingEmail, setSendingEmail] = useState(false);
    const [printFormat, setPrintFormat] = useState<'design' | 'preprinted' | 'dotmatrix'>('design');
    const [editLogisticsOpen, setEditLogisticsOpen] = useState(false);

    useEffect(() => {
        if (isOpen && docId) {
            fetchDocument();
            if (docType === 'Sales Order') {
                setPrintFormat('dotmatrix');
            } else {
                setPrintFormat('design');
            }
        }
    }, [isOpen, docId, docType]);

    const fetchDocument = async () => {
        setLoading(true);
        try {
            let endpoint = '';
            switch (docType) {
                case 'Invoice': endpoint = `/api/sales/invoices/${docId}`; break;
                case 'Proforma Invoice': endpoint = `/api/sales/proforma-invoices/${docId}`; break;
                case 'Delivery Order': endpoint = `/api/sales/delivery-orders/${docId}`; break;
                case 'Balance Order': endpoint = `/api/sales/balance-orders/${docId}`; break;
                case 'Material Return': endpoint = `/api/sales/material-returns/${docId}`; break;
                case 'Credit Note': endpoint = `/api/sales/credit-notes/${docId}`; break;
                case 'Dispatch Note': endpoint = `/api/sales/dispatch-notes/${docId}`; break;
                case 'Return Note': endpoint = `/api/sales/return-notes/${docId}`; break;
                case 'GRN': endpoint = `/api/inventory/grn/${docId}`; break;
                case 'Stock Adjustment': endpoint = `/api/inventory/adjustment/${docId}`; break;
                case 'Stock Transfer':
                case 'Stock Location Change': endpoint = `/api/inventory/transfer/${docId}`; break;
                case 'Sales Order': endpoint = `/api/sales/sales-orders/${docId}`; break;
            }

            const res = await authenticatedFetch(endpoint);
            if (!res.ok) throw new Error("Document not found");
            const result = await res.json();
            setData(result.data || result);
        } catch (err: any) {
            toast.error(err.message);
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const mapToInvoicePDFData = (raw: any): InvoicePDFData => ({
        invoice_number: raw.proforma_number || raw.invoice_number,
        invoice_date: raw.proforma_date || raw.invoice_date,
        invoice_type: raw.invoice_type === 'Tax Invoice' ? 'Tax Invoice' : 'Non-Tax Invoice',
        isProforma: docType === 'Proforma Invoice',
        valid_until: raw.valid_until,
        date_of_delivery: raw.date_of_delivery,
        place_of_supply: raw.place_of_supply,
        additionalInfo: raw.additional_info || raw.additional_information || raw.remarks || '',
        customer: {
            name: raw.customer_name || 'N/A',
            address: raw.customer_address,
            email: raw.customer_email,
            tel: raw.customer_tel,
            tin: raw.purchaser_tin || raw.customer_tin,
        },
        supplier: raw.supplier_tin ? { tin: raw.supplier_tin } : undefined,
        items: (raw.items || []).map((item: any) => ({
            item_name: item.item_name || item.item_id,
            stock_number: item.stock_number,
            uom: item.uom,
            quantity: Number(item.quantity) || 0,
            unit_price: Number(item.unit_price ?? item.price) || 0,
            discount_percentage: Number(item.discount_percentage) || 0,
            total: Number(item.total_price ?? item.total) || 0,
        })),
        subTotal: Number(raw.sub_total) || 0,
        discountAmount: Number(raw.discount) || 0,
        includeVat: raw.include_vat !== 0 && raw.include_vat !== false,
        vatAmount: Number(raw.vat_amount) || 0,
        appliedTaxes: (raw.applied_taxes || []).map((t: any) => ({
            tax_name: t.tax_name,
            tax_rate: Number(t.tax_rate) || 0,
            tax_amount: Number(t.tax_amount) || 0,
        })),
        grandTotal: Number(raw.grand_total) || 0,
        paymentMode: raw.payment_mode,
        salesCode: raw.salesperson_emp_no || raw.sales_code || '',
        salesmanCode: raw.salesperson_name || raw.salesman_code || '',
        preparedBy: raw.created_by_name || raw.creator_name || raw.created_by_username || (raw.created_by && raw.created_by !== 0 ? `User #${raw.created_by}` : 'System'),
        preparedAt: formatDateTime(new Date()),
    });

    const generatePDF = async (shouldSave = true) => {
        if (!data) return null;

        if (docType === 'Dispatch Note') {
            if (printFormat === 'dotmatrix') {
                const doc = await generateDotMatrixDispatchNote(data);
                if (shouldSave) doc.save(`DispatchNote_${docId}.pdf`);
                return doc;
            } else {
                const doc = new jsPDF('l', 'mm', 'a5');
                await generateDispatchNoteFormat(doc, data);
                if (shouldSave) doc.save(`DispatchNote_${docId}.pdf`);
                return doc;
            }
        }

        if (docType === 'Return Note') {
            if (printFormat === 'dotmatrix') {
                const doc = await generateDotMatrixReturnNote(data);
                if (shouldSave) doc.save(`ReturnNote_${docId}.pdf`);
                return doc;
            } else {
                const doc = new jsPDF('l', 'mm', 'a5');
                await generateReturnNoteFormat(doc, data);
                if (shouldSave) doc.save(`ReturnNote_${docId}.pdf`);
                return doc;
            }
        }

        if (docType === 'Proforma Invoice') {
            const pdfData = mapToInvoicePDFData(data);
            const doc = await generateDotMatrixInvoice(pdfData);
            if (shouldSave) doc.save(`ProformaInvoice_${data.proforma_number || docId}.pdf`);
            return doc;
        }

        if (docType === 'Invoice') {
            const pdfData = mapToInvoicePDFData(data);
            const doc = printFormat === 'preprinted' 
                ? await generatePrePrintedInvoice(pdfData) 
                : printFormat === 'dotmatrix'
                ? await generateDotMatrixInvoice(pdfData)
                : await generateInvoicePDF(pdfData);
            if (shouldSave) doc.save(`Invoice_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Delivery Order' && printFormat === 'preprinted') {
            const doc = await generatePrePrintedDeliveryOrder(data);
            if (shouldSave) doc.save(`DeliveryOrder_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Delivery Order' && printFormat === 'dotmatrix') {
            const doc = await generateDotMatrixDeliveryOrder(data);
            if (shouldSave) doc.save(`DeliveryOrder_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Credit Note' && printFormat === 'preprinted') {
            const doc = await generatePrePrintedCreditNote(data);
            if (shouldSave) doc.save(`CreditNote_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Credit Note' && printFormat === 'dotmatrix') {
            const doc = await generateDotMatrixCreditNote(data);
            if (shouldSave) doc.save(`CreditNote_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Sales Order') {
            const doc = await generateDotMatrixSalesOrder(data);
            if (shouldSave) doc.save(`SalesOrder_${docId}.pdf`);
            return doc;
        }

        if (docType === 'GRN') {
            const doc = new jsPDF('l', 'mm', 'a5');
            await generateGRNFormat(doc, data);
            if (shouldSave) doc.save(`GRN_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Material Return') {
            const doc = new jsPDF('l', 'mm', 'a5');
            await generateMaterialReturnFormat(doc, data);
            if (shouldSave) doc.save(`MaterialReturn_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Credit Note') {
            const doc = new jsPDF('l', 'mm', 'a5');
            await generateCreditNoteFormat(doc, data);
            if (shouldSave) doc.save(`CreditNote_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Delivery Order') {
            const doc = new jsPDF('l', 'mm', 'a5');
            await generateDeliveryOrderFormat(doc, data);
            if (shouldSave) doc.save(`DeliveryOrder_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change') {
            const doc = new jsPDF('l', 'mm', 'a5');
            await generateStockTransferFormat(doc, data);
            if (shouldSave) doc.save(`StockTransfer_${docId}.pdf`);
            return doc;
        }

        const doc = docType === 'Balance Order' ? new jsPDF('p', 'mm', 'a5') : new jsPDF('p', 'mm', 'a4');

        // Use the modern "Janatha Style" format for all documents except Balance Orders
        // isDark is ignored for PDF generation to ensure print-friendly output
        if (docType === 'Balance Order') {
            await generateBalanceOrderFormat(doc, data);
        } else {
            await generateModernFormat(doc, data, false);
        }


        if (shouldSave) {
            doc.save(`${docType}_${docId}.pdf`);
        }
        return doc;
    };

    const handleDirectPrint = async () => {
        try {
            const doc = await generatePDF(false);
            if (doc) {
                doc.autoPrint();
                const blobUrl = doc.output('bloburl');
                window.open(blobUrl, '_blank');
            }
        } catch (err: any) {
            toast.error("Failed to prepare document for printing: " + (err.message || ''));
        }
    };

    const qtyToWords = (num: number): string => {
        const single = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
        const double = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
        const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
        
        const n = Math.floor(Math.abs(num));
        if (n === 0) return "zero";
        if (n < 10) return single[n];
        if (n < 20) return double[n - 10];
        if (n < 100) {
            return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? "-" + single[n % 10] : "");
        }
        return String(n); // fallback
    };

    const generateDispatchNoteFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
        const pageHeight = doc.internal.pageSize.getHeight(); // 148mm
        const startX = 6;
        const startY = 6;
        const cardWidth = pageWidth - (startX * 2);           // 198mm
        const cardHeight = 126;                               // 126mm (bottom at 132mm)

        const primaryBlue: [number, number, number] = [29, 78, 216];
        const slateText: [number, number, number] = [30, 41, 59];
        const mutedText: [number, number, number] = [100, 116, 139];

        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        const items = data.items || [];
        const itemsPerPage = 7;
        const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));
        const totalDispatchedQty = items.reduce((sum: number, it: any) => sum + (Number(it.quantity || 0) || 0), 0);

        const getDispatchStatusInfo = (status: any) => {
            const s = String(status ?? '').toLowerCase();
            if (s === 'fulfilled' || s === 'delivered') return { text: 'FULFILLED', color: [16, 185, 129] };
            if (s === 'partial') return { text: 'PARTIAL', color: [217, 119, 6] };
            if (s === 'cancelled') return { text: 'CANCELLED', color: [220, 38, 38] };
            return { text: 'OPEN / ACTIVE', color: [37, 99, 235] };
        };

        const statusInfo = getDispatchStatusInfo(data.status);
        const dnNoStr = String(data.dn_number || (data.id ? `DN-${String(data.id).padStart(6, '0')}` : 'AUTO-GEN'));
        const dnDateStr = formatDate(data.dn_date || data.created_at || new Date());
        const whName = data.warehouse_name 
            ? (data.warehouse_code ? `${data.warehouse_name} (${data.warehouse_code})` : data.warehouse_name)
            : (data.warehouse_location || '-');

        for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
            if (pageIdx > 0) {
                doc.addPage([210, 148], 'landscape');
            }

            const pageItems = items.slice(pageIdx * itemsPerPage, (pageIdx + 1) * itemsPerPage);

            // 1. Draw outer boundary box
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.3);
            doc.rect(startX, startY, cardWidth, cardHeight);

            // ── TOP HEADER SECTION (Height = 22mm, Y = 6 to 28) ──────────────
            const headerHeight = 22;
            const headerDividerX = startX + 118; // 124mm
            doc.line(headerDividerX, startY, headerDividerX, startY + headerHeight);
            doc.line(startX, startY + headerHeight, startX + cardWidth, startY + headerHeight);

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
                    doc.addImage(img, 'PNG', startX + 3, startY + 2.5, 12, 12);
                }
            } catch (e) { }

            // Company Title & Info
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(13);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('VIS ERP SYSTEM', startX + 17, startY + 6.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(60, 60, 60);
            doc.text('ENTERPRISE RESOURCE PLANNING SYSTEM', startX + 17, startY + 10.2);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('Pallegodawatta Industrial Village, Meegama Road, Mathugama, Sri Lanka', startX + 17, startY + 13.8);
            doc.text('Tel: +94-773732310  •  E-mail: sales@vis-erp.lk  •  VAT NO: 174022291-7000', startX + 17, startY + 17.5);

            // Header Right: Title Pill & Sub-info
            const badgeW = 74;
            const badgeH = 7.5;
            const badgeX = headerDividerX + (cardWidth - 118 - badgeW) / 2;
            doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.roundedRect(badgeX, startY + 2.2, badgeW, badgeH, 1.2, 1.2, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.5);
            doc.setTextColor(255, 255, 255);
            doc.text('DISPATCH NOTE', badgeX + badgeW / 2, startY + 7.2, { align: 'center' });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(71, 85, 105);
            doc.text('ISO 9001: 2015 CERTIFIED', startX + cardWidth - 4, startY + 13.5, { align: 'right' });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('INTERNAL WAREHOUSE DISPATCH', startX + cardWidth - 4, startY + 18, { align: 'right' });

            // ── METADATA SECTION (Height = 16mm, Y = 28 to 44) ───────────────
            const metaSecY = startY + headerHeight; // 28mm
            const metaSecH = 16;
            const metaDividerX = startX + 99; // 105mm
            doc.line(metaDividerX, metaSecY, metaDividerX, metaSecY + metaSecH);
            doc.line(startX, metaSecY + metaSecH, startX + cardWidth, metaSecY + metaSecH);

            // Left Box: Dispatched To / Employee
            doc.setFillColor(248, 250, 252);
            doc.rect(startX, metaSecY, 99, 4, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DISPATCHED TO / SALES PERSON / AGENT', startX + 3, metaSecY + 2.8);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Issued To  :', startX + 3, metaSecY + 7.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.employee_name || 'N/A'), startX + 21, metaSecY + 7.5, { maxWidth: 75 });

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Contact    :', startX + 3, metaSecY + 11.2);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.employee_phone || data.customer_tel || '-'), startX + 21, metaSecY + 11.2, { maxWidth: 75 });

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Remarks    :', startX + 3, metaSecY + 14.8);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text(String(data.remarks || 'Warehouse internal stock dispatch'), startX + 21, metaSecY + 14.8, { maxWidth: 75 });

            // Right Box: Dispatch Reference & Warehouse
            doc.setFillColor(248, 250, 252);
            doc.rect(metaDividerX, metaSecY, 99, 4, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DISPATCH REFERENCE & ORIGIN WAREHOUSE', metaDividerX + 3, metaSecY + 2.8);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DN No.     :', metaDividerX + 3, metaSecY + 7.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(dnNoStr, metaDividerX + 21, metaSecY + 7.5);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Date :', metaDividerX + 57, metaSecY + 7.5);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(dnDateStr, metaDividerX + 67, metaSecY + 7.5);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Warehouse  :', metaDividerX + 3, metaSecY + 11.2);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(whName, metaDividerX + 21, metaSecY + 11.2, { maxWidth: 75 });

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Status     :', metaDividerX + 3, metaSecY + 14.8);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(statusInfo.color[0], statusInfo.color[1], statusInfo.color[2]);
            doc.text(statusInfo.text, metaDividerX + 21, metaSecY + 14.8);

            // ── TABLE HEADER (Height = 6.5mm, Y = 44 to 50.5) ─────────────────
            const tblHeaderY = metaSecY + metaSecH; // 44mm
            const tblHeaderH = 6.5;

            // Column widths (Total = 198mm):
            // No: 10, Stock No: 26, Description: 74, U/M: 14, Dispatched: 26, Delivered: 24, Balance: 24
            const cNoW = 10, cStockW = 26, cDescW = 74, cUMW = 14, cDispW = 26, cDelivW = 24, cBalW = 24;
            const cNoX    = startX;
            const cStockX = cNoX + cNoW;
            const cDescX  = cStockX + cStockW;
            const cUMX    = cDescX + cDescW;
            const cDispX  = cUMX + cUMW;
            const cDelivX = cDispX + cDispW;
            const cBalX   = cDelivX + cDelivW;

            doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.rect(startX, tblHeaderY, cardWidth, tblHeaderH, 'F');

            // Dividers in header
            doc.setDrawColor(255, 255, 255);
            doc.setLineWidth(0.2);
            [cStockX, cDescX, cUMX, cDispX, cDelivX, cBalX].forEach(x => {
                doc.line(x, tblHeaderY, x, tblHeaderY + tblHeaderH);
            });

            // Header labels
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(255, 255, 255);
            const hMid = tblHeaderY + 4.3;
            doc.text('No.', cNoX + cNoW / 2, hMid, { align: 'center' });
            doc.text('Stock No.', cStockX + cStockW / 2, hMid, { align: 'center' });
            doc.text('Description of Goods', cDescX + 3, hMid);
            doc.text('U/M', cUMX + cUMW / 2, hMid, { align: 'center' });
            doc.text('Dispatched Qty', cDispX + cDispW - 2, hMid, { align: 'right' });
            doc.text('Delivered Qty', cDelivX + cDelivW - 2, hMid, { align: 'right' });
            doc.text('Balance Qty', cBalX + cBalW - 2, hMid, { align: 'right' });

            // ── TABLE BODY (Height = 44mm, Y = 50.5 to 94.5, 7 rows) ───────────
            const numRows = 7;
            const rowH = 6.28;
            const tblBodyY = tblHeaderY + tblHeaderH; // 50.5mm
            const tblBodyH = numRows * rowH;          // ~44mm

            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.15);
            doc.rect(startX, tblBodyY, cardWidth, tblBodyH);

            // Vertical divider lines
            [cStockX, cDescX, cUMX, cDispX, cDelivX, cBalX].forEach(x => {
                doc.line(x, tblBodyY, x, tblBodyY + tblBodyH);
            });

            // Watermark
            doc.saveGraphicsState();
            try {
                doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
                doc.setFontSize(36);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text('VIS ERP', startX + cardWidth / 2, tblBodyY + tblBodyH / 2 + 3, { align: 'center', angle: 12 });
            } catch (_) {}
            doc.restoreGraphicsState();

            // Horizontal row lines
            for (let i = 1; i <= numRows; i++) {
                doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.setLineWidth(0.1);
                doc.line(startX, tblBodyY + i * rowH, startX + cardWidth, tblBodyY + i * rowH);
            }

            // Fill rows
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);

            for (let idx = 0; idx < numRows; idx++) {
                const item = pageItems[idx];
                const ry = tblBodyY + idx * rowH + rowH - 2.0;

                if (item) {
                    const dispQty = Number(item.quantity || 0);
                    const delivQty = Number(item.delivered_qty || 0);
                    const retQty = Number(item.returned_qty || 0);
                    const balQty = item.pending_qty !== undefined ? Number(item.pending_qty) : Math.max(0, dispQty - delivQty - retQty);

                    // Row number
                    doc.text(String(pageIdx * itemsPerPage + idx + 1), cNoX + cNoW / 2, ry, { align: 'center' });
                    // Stock number
                    doc.setFont('helvetica', 'bold');
                    doc.text(String(item.stock_number || item.stock_no || item.item_code || '-'), cStockX + cStockW / 2, ry, { align: 'center' });
                    // Item description
                    doc.setFont('helvetica', 'normal');
                    const descLines = doc.splitTextToSize(String(item.item_name || item.description || item.item_id || ''), cDescW - 6);
                    doc.text(descLines[0] || '', cDescX + 3, ry);
                    // U/M
                    doc.text(String(item.uom || item.unit || '-'), cUMX + cUMW / 2, ry, { align: 'center' });
                    // Dispatched Qty
                    doc.setFont('helvetica', 'bold');
                    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                    doc.text(String(Math.round(dispQty)), cDispX + cDispW - 2, ry, { align: 'right' });
                    // Delivered Qty
                    doc.setFont('helvetica', 'normal');
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                    doc.text(String(Math.round(delivQty)), cDelivX + cDelivW - 2, ry, { align: 'right' });
                    // Balance Qty
                    doc.setFont('helvetica', 'bold');
                    doc.setTextColor(balQty > 0 ? primaryBlue[0] : slateText[0], balQty > 0 ? primaryBlue[1] : slateText[1], balQty > 0 ? primaryBlue[2] : slateText[2]);
                    doc.text(String(Math.round(balQty)), cBalX + cBalW - 2, ry, { align: 'right' });
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                }
            }

            // ── SUMMARY METRICS BAR (Height = 7mm, Y = 94.5 to 101.5) ─────────
            const summaryY = tblBodyY + tblBodyH; // ~94.5mm
            const summaryH = 7;
            doc.setFillColor(241, 245, 249);
            doc.rect(startX, summaryY, cardWidth, summaryH, 'F');
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.2);
            doc.rect(startX, summaryY, cardWidth, summaryH, 'S');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`Total Line Items : ${items.length}`, startX + 3, summaryY + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text(`Total Dispatched Quantity : ${Math.round(totalDispatchedQty)} ${items[0]?.uom || 'Units'}`, startX + 70, summaryY + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('Official Internal Warehouse Stock Dispatch Voucher', startX + cardWidth - 3, summaryY + 4.5, { align: 'right' });

            // ── FOOTER & SIGNATURES SECTION (Height = 24.5mm, Y = 101.5 to 126) ─
            const sigSecY = summaryY + summaryH; // ~101.5mm
            const sigSecH = cardHeight - (sigSecY - startY); // 24.5mm
            doc.rect(startX, sigSecY, cardWidth, sigSecH);

            const sigW = cardWidth / 4; // 49.5mm each
            for (let s = 1; s < 4; s++) {
                doc.line(startX + s * sigW, sigSecY, startX + s * sigW, sigSecY + sigSecH);
            }

            const sigTitles = [
                'PREPARED BY',
                'CHECKED BY (STOREKEEPER)',
                'ISSUED / DISPATCHED BY',
                'RECEIVED BY (SALES / CARRIER)'
            ];

            const sigSubLabels = [
                'Staff / System Sign & Date',
                'Verification Sign & Date',
                'Warehouse Officer Sign & Date',
                'Recipient Name, Sign & Date'
            ];

            sigTitles.forEach((title, sIdx) => {
                const sx = startX + sIdx * sigW;

                // Box top title strip
                doc.setFillColor(248, 250, 252);
                doc.rect(sx, sigSecY, sigW, 4, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.5);
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text(title, sx + sigW / 2, sigSecY + 2.8, { align: 'center' });

                if (sIdx === 0) {
                    const prepUser = data.created_by_name || (data.created_by ? `User #${data.created_by}` : 'System');
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(6.2);
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                    doc.text(`By: ${prepUser}`, sx + 3, sigSecY + 8);
                    doc.text(`Date: ${dnDateStr}`, sx + 3, sigSecY + 11.5);
                }

                // Dotted signature line
                const lineY = sigSecY + 17;
                drawDottedLine(doc, sx + 5, lineY, sx + sigW - 5);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(6);
                doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
                doc.text(sigSubLabels[sIdx], sx + sigW / 2, lineY + 4, { align: 'center' });
            });

            // ── AUDIT FOOTER (Below outer card, Y = 135mm) ────────────────────
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('VIS ERP SYSTEM • Quality Management ISO 9001: 2015 • Hotline: +94-773732310 • sales@vis-erp.lk', startX + 2, startY + cardHeight + 4.5);
            doc.text(`Page ${pageIdx + 1} of ${totalPages} • Format: A5 Landscape`, startX + cardWidth - 2, startY + cardHeight + 4.5, { align: 'right' });
        }
    };

    const generateReturnNoteFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
        const pageHeight = doc.internal.pageSize.getHeight(); // 148mm
        const startX = 6;
        const startY = 6;
        const cardWidth = pageWidth - (startX * 2);           // 198mm
        const cardHeight = 126;                               // 126mm (bottom at 132mm)

        const primaryBlue: [number, number, number] = [29, 78, 216];
        const slateText: [number, number, number] = [30, 41, 59];
        const mutedText: [number, number, number] = [100, 116, 139];

        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        const items = data.items || [];
        const itemsPerPage = 7;
        const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));
        const totalReturnedQty = items.reduce((sum: number, it: any) => sum + (Number(it.quantity || 0) || 0), 0);

        const rnNoStr = String(data.rn_number || (data.id ? `RN-${String(data.id).padStart(6, '0')}` : 'AUTO-GEN'));
        const rnDateStr = formatDate(data.rn_date || data.created_at || new Date());
        const dnRefStr = String(data.dispatch_note_number || (data.dispatch_note_id ? `DN-#${data.dispatch_note_id}` : '-'));
        const dnDateStr = data.dispatch_note_date ? formatDate(data.dispatch_note_date) : '-';
        const whName = data.warehouse_name 
            ? (data.warehouse_code ? `${data.warehouse_name} (${data.warehouse_code})` : data.warehouse_name)
            : (data.warehouse_location || '-');

        for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
            if (pageIdx > 0) {
                doc.addPage([210, 148], 'landscape');
            }

            const pageItems = items.slice(pageIdx * itemsPerPage, (pageIdx + 1) * itemsPerPage);

            // 1. Draw outer boundary box
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.3);
            doc.rect(startX, startY, cardWidth, cardHeight);

            // ── TOP HEADER SECTION (Height = 22mm, Y = 6 to 28) ──────────────
            const headerHeight = 22;
            const headerDividerX = startX + 118; // 124mm
            doc.line(headerDividerX, startY, headerDividerX, startY + headerHeight);
            doc.line(startX, startY + headerHeight, startX + cardWidth, startY + headerHeight);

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
                    doc.addImage(img, 'PNG', startX + 3, startY + 2.5, 12, 12);
                }
            } catch (e) { }

            // Company Title & Info
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(13);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('VIS ERP SYSTEM', startX + 17, startY + 6.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(60, 60, 60);
            doc.text('ENTERPRISE RESOURCE PLANNING SYSTEM', startX + 17, startY + 10.2);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('Pallegodawatta Industrial Village, Meegama Road, Mathugama, Sri Lanka', startX + 17, startY + 13.8);
            doc.text('Tel: +94-773732310  •  E-mail: sales@vis-erp.lk  •  VAT NO: 174022291-7000', startX + 17, startY + 17.5);

            // Header Right: Title Pill & Sub-info
            const badgeW = 74;
            const badgeH = 7.5;
            const badgeX = headerDividerX + (cardWidth - 118 - badgeW) / 2;
            doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.roundedRect(badgeX, startY + 2.2, badgeW, badgeH, 1.2, 1.2, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.5);
            doc.setTextColor(255, 255, 255);
            doc.text('RETURN NOTE', badgeX + badgeW / 2, startY + 7.2, { align: 'center' });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.5);
            doc.setTextColor(71, 85, 105);
            doc.text('ISO 9001: 2015 CERTIFIED', startX + cardWidth - 4, startY + 13.5, { align: 'right' });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('GOODS RETURN TO WAREHOUSE', startX + cardWidth - 4, startY + 18, { align: 'right' });

            // ── METADATA SECTION (Height = 16mm, Y = 28 to 44) ───────────────
            const metaSecY = startY + headerHeight; // 28mm
            const metaSecH = 16;
            const metaDividerX = startX + 99; // 105mm
            doc.line(metaDividerX, metaSecY, metaDividerX, metaSecY + metaSecH);
            doc.line(startX, metaSecY + metaSecH, startX + cardWidth, metaSecY + metaSecH);

            // Left Box: Returned By & Reason
            doc.setFillColor(248, 250, 252);
            doc.rect(startX, metaSecY, 99, 4, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('RETURNED BY / IN-CHARGE PERSON', startX + 3, metaSecY + 2.8);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Returned By :', startX + 3, metaSecY + 7.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.employee_name || 'N/A'), startX + 22, metaSecY + 7.5, { maxWidth: 74 });

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Contact Tel  :', startX + 3, metaSecY + 11.2);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.employee_tel || data.employee_phone || data.customer_tel || '-'), startX + 22, metaSecY + 11.2, { maxWidth: 74 });

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Reason/Note  :', startX + 3, metaSecY + 14.8);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text(String(data.remarks || 'Undelivered goods returned to warehouse'), startX + 22, metaSecY + 14.8, { maxWidth: 74 });

            // Right Box: Return Document Reference & Warehouse
            doc.setFillColor(248, 250, 252);
            doc.rect(metaDividerX, metaSecY, 99, 4, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.8);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('RETURN DOCUMENT & REFERENCE DETAILS', metaDividerX + 3, metaSecY + 2.8);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('RN Number   :', metaDividerX + 3, metaSecY + 7.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(rnNoStr, metaDividerX + 22, metaSecY + 7.5);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Date :', metaDividerX + 57, metaSecY + 7.5);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(rnDateStr, metaDividerX + 67, metaSecY + 7.5);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Ref. DN No. :', metaDividerX + 3, metaSecY + 11.2);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text(dnRefStr, metaDividerX + 22, metaSecY + 11.2);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DN Date :', metaDividerX + 57, metaSecY + 11.2);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(dnDateStr, metaDividerX + 71, metaSecY + 11.2);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('Returned To :', metaDividerX + 3, metaSecY + 14.8);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(whName, metaDividerX + 22, metaSecY + 14.8, { maxWidth: 74 });

            // ── TABLE HEADER (Height = 6.5mm, Y = 44 to 50.5) ─────────────────
            const tblHeaderY = metaSecY + metaSecH; // 44mm
            const tblHeaderH = 6.5;

            // Column widths (Total = 198mm):
            // No: 10, Stock No: 26, Description: 78, U/M: 14, Dispatched: 25, Returned: 25, Condition: 20
            const cNoW = 10, cStockW = 26, cDescW = 78, cUMW = 14, cOrigW = 25, cRetW = 25, cCondW = 20;
            const cNoX    = startX;
            const cStockX = cNoX + cNoW;
            const cDescX  = cStockX + cStockW;
            const cUMX    = cDescX + cDescW;
            const cOrigX  = cUMX + cUMW;
            const cRetX   = cOrigX + cOrigW;
            const cCondX  = cRetX + cRetW;

            doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.rect(startX, tblHeaderY, cardWidth, tblHeaderH, 'F');

            // Dividers in header
            doc.setDrawColor(255, 255, 255);
            doc.setLineWidth(0.2);
            [cStockX, cDescX, cUMX, cOrigX, cRetX, cCondX].forEach(x => {
                doc.line(x, tblHeaderY, x, tblHeaderY + tblHeaderH);
            });

            // Header labels
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(255, 255, 255);
            const hMid = tblHeaderY + 4.3;
            doc.text('No.', cNoX + cNoW / 2, hMid, { align: 'center' });
            doc.text('Stock No.', cStockX + cStockW / 2, hMid, { align: 'center' });
            doc.text('Description of Returned Goods', cDescX + 3, hMid);
            doc.text('U/M', cUMX + cUMW / 2, hMid, { align: 'center' });
            doc.text('Dispatched Qty', cOrigX + cOrigW - 2, hMid, { align: 'right' });
            doc.text('Returned Qty', cRetX + cRetW - 2, hMid, { align: 'right' });
            doc.text('Condition', cCondX + cCondW / 2, hMid, { align: 'center' });

            // ── TABLE BODY (Height = 44mm, Y = 50.5 to 94.5, 7 rows) ───────────
            const numRows = 7;
            const rowH = 6.28;
            const tblBodyY = tblHeaderY + tblHeaderH; // 50.5mm
            const tblBodyH = numRows * rowH;          // ~44mm

            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.15);
            doc.rect(startX, tblBodyY, cardWidth, tblBodyH);

            // Vertical divider lines
            [cStockX, cDescX, cUMX, cOrigX, cRetX, cCondX].forEach(x => {
                doc.line(x, tblBodyY, x, tblBodyY + tblBodyH);
            });

            // Watermark
            doc.saveGraphicsState();
            try {
                doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
                doc.setFontSize(36);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text('RETURN', startX + cardWidth / 2, tblBodyY + tblBodyH / 2 + 3, { align: 'center', angle: 12 });
            } catch (_) {}
            doc.restoreGraphicsState();

            // Horizontal row lines
            for (let i = 1; i <= numRows; i++) {
                doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.setLineWidth(0.1);
                doc.line(startX, tblBodyY + i * rowH, startX + cardWidth, tblBodyY + i * rowH);
            }

            // Fill rows
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);

            for (let idx = 0; idx < numRows; idx++) {
                const item = pageItems[idx];
                const ry = tblBodyY + idx * rowH + rowH - 2.0;

                if (item) {
                    const dispQty = Number(item.dispatched_qty || 0);
                    const retQty = Number(item.quantity || 0);
                    const condition = item.remarks || item.condition || 'Good / Intact';

                    // Row number
                    doc.text(String(pageIdx * itemsPerPage + idx + 1), cNoX + cNoW / 2, ry, { align: 'center' });
                    // Stock number
                    doc.setFont('helvetica', 'bold');
                    doc.text(String(item.stock_number || item.stock_no || item.item_code || '-'), cStockX + cStockW / 2, ry, { align: 'center' });
                    // Item description
                    doc.setFont('helvetica', 'normal');
                    const descLines = doc.splitTextToSize(String(item.item_name || item.description || item.item_id || ''), cDescW - 6);
                    doc.text(descLines[0] || '', cDescX + 3, ry);
                    // U/M
                    doc.text(String(item.uom || item.unit || '-'), cUMX + cUMW / 2, ry, { align: 'center' });
                    // Dispatched Qty
                    doc.setFont('helvetica', 'normal');
                    doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
                    doc.text(dispQty > 0 ? String(Math.round(dispQty)) : '-', cOrigX + cOrigW - 2, ry, { align: 'right' });
                    // Returned Qty
                    doc.setFont('helvetica', 'bold');
                    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                    doc.text(String(Math.round(retQty)), cRetX + cRetW - 2, ry, { align: 'right' });
                    // Condition
                    doc.setFont('helvetica', 'normal');
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                    doc.text(condition, cCondX + cCondW / 2, ry, { align: 'center' });
                }
            }

            // ── SUMMARY METRICS BAR (Height = 7mm, Y = 94.5 to 101.5) ─────────
            const summaryY = tblBodyY + tblBodyH; // ~94.5mm
            const summaryH = 7;
            doc.setFillColor(241, 245, 249);
            doc.rect(startX, summaryY, cardWidth, summaryH, 'F');
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.2);
            doc.rect(startX, summaryY, cardWidth, summaryH, 'S');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`Total Line Items : ${items.length}`, startX + 3, summaryY + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text(`Total Returned Quantity : ${Math.round(totalReturnedQty)} ${items[0]?.uom || 'Units'}`, startX + 70, summaryY + 4.5);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(6.2);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('Inventory Restock & Return Authorization Voucher', startX + cardWidth - 3, summaryY + 4.5, { align: 'right' });

            // ── FOOTER & SIGNATURES SECTION (Height = 24.5mm, Y = 101.5 to 126) ─
            const sigSecY = summaryY + summaryH; // ~101.5mm
            const sigSecH = cardHeight - (sigSecY - startY); // 24.5mm
            doc.rect(startX, sigSecY, cardWidth, sigSecH);

            const sigW = cardWidth / 4; // 49.5mm each
            for (let s = 1; s < 4; s++) {
                doc.line(startX + s * sigW, sigSecY, startX + s * sigW, sigSecY + sigSecH);
            }

            const sigTitles = [
                'RETURNED BY (SALES / CARRIER)',
                'INSPECTED & QC VERIFIED BY',
                'STORE RECEIVED BY',
                'AUTHORIZED BY (WH MANAGER)'
            ];

            const sigSubLabels = [
                'Person Returning Sign & Date',
                'Condition Verified Sign & Date',
                'Storekeeper Receipt Sign & Date',
                'Warehouse Manager Sign & Date'
            ];

            sigTitles.forEach((title, sIdx) => {
                const sx = startX + sIdx * sigW;

                // Box top title strip
                doc.setFillColor(248, 250, 252);
                doc.rect(sx, sigSecY, sigW, 4, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.5);
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text(title, sx + sigW / 2, sigSecY + 2.8, { align: 'center' });

                if (sIdx === 0) {
                    const retUser = data.employee_name || 'In-Charge';
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(6.2);
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                    doc.text(`By: ${retUser}`, sx + 3, sigSecY + 8);
                    doc.text(`Date: ${rnDateStr}`, sx + 3, sigSecY + 11.5);
                }

                // Dotted signature line
                const lineY = sigSecY + 17;
                drawDottedLine(doc, sx + 5, lineY, sx + sigW - 5);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(6);
                doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
                doc.text(sigSubLabels[sIdx], sx + sigW / 2, lineY + 4, { align: 'center' });
            });

            // ── AUDIT FOOTER (Below outer card, Y = 135mm) ────────────────────
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('VIS ERP SYSTEM • Quality Management ISO 9001: 2015 • Hotline: +94-773732310 • sales@vis-erp.lk', startX + 2, startY + cardHeight + 4.5);
            doc.text(`Page ${pageIdx + 1} of ${totalPages} • Format: A5 Landscape`, startX + cardWidth - 2, startY + cardHeight + 4.5, { align: 'right' });
        }
    };

    const generateBalanceOrderFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const startX = 6;
        const startY = 12;
        const cardWidth = pageWidth - (startX * 2); // 136mm
        const cardHeight = pageHeight - startY - 6; // 192mm

        // Draw dotted line utility
        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        // 1. Draw outer boundary box
        const primaryBlue = [29, 78, 216]; // Invoice blue
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, startY, cardWidth, cardHeight);

        // Title "Balance Order"
        doc.setFont("helvetica", "bold");
        doc.setFontSize(15);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Balance Order", startX + cardWidth / 2, startY - 4, { align: 'center' });

        // Header inside card - use invoice logo
        try {
            const logoUrl = '/IT_logo.png';
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', startX + 5, startY + 2.5, 9, 9);
            }
        } catch (e) { }

        // Company title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VIS ERP SYSTEM", startX + 16, startY + 8.5);

        // Location Box on the right
        const locW = 35;
        const locH = 10.5;
        const locX = startX + cardWidth - locW;
        const locY = startY;
        doc.rect(locX, locY, locW, locH);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(100, 116, 139);
        doc.text("Location", locX + locW / 2, locY + 3.2, { align: 'center' });
        doc.line(locX, locY + 4.8, locX + locW, locY + 4.8);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        const locDisplay = String(data.warehouse_name || data.location_name || data.location || data.warehouse_code || '-');
        doc.text(locDisplay, locX + locW / 2, locY + 8.8, { align: 'center', maxWidth: locW - 2 });

        // Date in the middle right (shifted left so it doesn't overlap the Location box)
        const dateStr = formatDate(data.bo_date || new Date());
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(30, 41, 59);
        doc.text("Date:", locX - 34, startY + 8.8);
        doc.setFont("helvetica", "normal");
        doc.text(dateStr, locX - 25, startY + 8.8);
        drawDottedLine(doc, locX - 26, startY + 9.5, locX - 4);

        // Horizontal line under header
        doc.line(startX, startY + 12.5, startX + cardWidth, startY + 12.5);

        // 4. M/s (Customer name) Row
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("M/s:", startX + 4, startY + 17.5);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.customer_name || 'N/A'), startX + 13, startY + 17.5);
        drawDottedLine(doc, startX + 12, startY + 18.5, startX + cardWidth - 4);

        // Horizontal line under Customer Row
        doc.line(startX, startY + 21.5, startX + cardWidth, startY + 21.5);

        // 5. Invoice No. and O/No (Delivery Order No) Row
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("Invoice No.", startX + 4, startY + 26);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.invoice_number || 'N/A'), startX + 23, startY + 26);
        drawDottedLine(doc, startX + 22, startY + 27, startX + cardWidth / 2 - 2);

        doc.setFont("helvetica", "bold");
        doc.text("O/No.", startX + cardWidth / 2 + 2, startY + 26);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.do_number || data.do_no || data.delivery_order_number || 'N/A'), startX + cardWidth / 2 + 13, startY + 26);
        drawDottedLine(doc, startX + cardWidth / 2 + 12, startY + 27, startX + cardWidth - 4);

        // Horizontal line under B.No & O/No
        doc.line(startX, startY + 30, startX + cardWidth, startY + 30);

        // 6. Grid Table
        // Column Boundaries
        const colNoWidth = 10;
        const colQtyWidth = 30;
        const colDescWidth = cardWidth - colNoWidth - colQtyWidth;

        const col1X = startX;
        const col2X = startX + colNoWidth;
        const col3X = startX + colNoWidth + colDescWidth;

        // Draw Table Header
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("No.", col1X + colNoWidth / 2, startY + 33.8, { align: 'center' });
        doc.text("Description", col2X + colDescWidth / 2, startY + 33.8, { align: 'center' });
        doc.text("Qty.", col3X + colQtyWidth / 2, startY + 33.8, { align: 'center' });

        // Line under table header
        doc.line(startX, startY + 35, startX + cardWidth, startY + 35);

        // Draw vertical columns lines
        const tableBottomY = startY + 125;
        doc.line(col2X, startY + 30, col2X, tableBottomY);
        doc.line(col3X, startY + 30, col3X, tableBottomY);

        // Draw Watermark inside description table
        doc.saveGraphicsState();
        try {
            doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
            doc.setFontSize(55);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(30, 41, 59);
            doc.text("VIS", col2X + colDescWidth / 2, startY + 80, { align: 'center', angle: 25 });
        } catch (e) {}
        doc.restoreGraphicsState();

        // Table Rows (height 6mm each, total 15 rows)
        const rowHeight = 6.0;
        const numRows = 15;
        for (let i = 1; i <= numRows; i++) {
            const currentLineY = startY + 35 + (i * rowHeight);
            doc.line(startX, currentLineY, startX + cardWidth, currentLineY);
        }

        // Draw items
        let currentRowIdx = 0;
        const items = data.items || [];
        items.forEach((item: any, idx: number) => {
            if (currentRowIdx >= numRows - 2) return; // avoid table overflow

            const y1 = startY + 35 + (currentRowIdx * rowHeight) + 4.2;
            const y2 = y1 + rowHeight;
            const y3 = y2 + rowHeight;

            const stockNo = String(
                item.stock_number || 
                item.stock_no || 
                item.stock_code || 
                item.item_code || 
                (isNaN(Number(item.item_id)) && item.item_id !== item.item_name ? item.item_id : '') || 
                ''
            ).trim();

            // Row 1: Item Index and Description (Word representation of quantity + Stock No + Name)
            doc.setFont("helvetica", "bold");
            doc.setFontSize(8);
            doc.setTextColor(30, 41, 59);
            doc.text(String(idx + 1).padStart(2, '0'), col1X + colNoWidth / 2, y1, { align: 'center' });

            const rawItemName = String(item.item_name || item.item_id || '').trim();
            const alreadyHasStock = stockNo && rawItemName.toLowerCase().includes(stockNo.toLowerCase());
            const descTitle = (stockNo && !alreadyHasStock)
                ? `${stockNo} - ${rawItemName}`
                : rawItemName;

            doc.setFont("helvetica", "normal");
            doc.text(descTitle, col2X + 2.5, y1, { maxWidth: colDescWidth - 4 });

            // Row 2: Qty display details e.g. 3 x 38000
            const formattedQty = String(Math.round(item.quantity));
            const formattedPrice = Number(item.price || 0).toFixed(2);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(30, 41, 59);
            doc.text(`${formattedQty} x ${formattedPrice}`, col3X + colQtyWidth - 2.5, y2, { align: 'right' });

            // Row 2: Stock Number & UOM subtitle in Description column
            const descSubparts: string[] = [];
            if (stockNo) descSubparts.push(`Stock No: ${stockNo}`);
            if (item.uom) descSubparts.push(`UOM: ${item.uom}`);

            if (descSubparts.length > 0) {
                doc.setFontSize(7.5);
                doc.setTextColor(100, 116, 139);
                doc.text(descSubparts.join('    |    '), col2X + 5, y2, { maxWidth: colDescWidth - 8 });
                doc.setTextColor(30, 41, 59);
                doc.setFontSize(8);
            }

            // Row 3: Total display details e.g. Rs. 2000.00/=
            const formattedTotal = Number(item.total || 0).toFixed(2);
            doc.setFont("helvetica", "bold");
            doc.text(`Rs. ${formattedTotal}/=`, col3X + colQtyWidth - 2.5, y3, { align: 'right' });

            currentRowIdx += 3;
        });

        // 7. Reason Row
        const reasonY = tableBottomY + 4.5;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("Reason:", startX + 4, reasonY);
        drawDottedLine(doc, startX + 17, reasonY + 0.8, startX + cardWidth - 4);

        // Horizontal line under Reason
        doc.line(startX, tableBottomY + 8.5, startX + cardWidth, tableBottomY + 8.5);

        // 8. Order Valid 10 Days Bar
        const barY = tableBottomY + 8.5;
        const barH = 5.5;
        doc.setFillColor(30, 41, 59);
        doc.rect(startX, barY, cardWidth, barH, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text("Order Valid 10 Days", startX + cardWidth / 2, barY + 3.8, { align: 'center' });

        // 9. Signatures Row
        const sigAreaY = barY + barH;
        const sigLineY = sigAreaY + 14;
        const sigTextY = sigLineY + 3.5;
        doc.setTextColor(30, 41, 59);

        // Issued By
        drawDottedLine(doc, startX + 4, sigLineY, startX + 38);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("Issued by", startX + 21, sigTextY, { align: 'center' });

        // Approved By
        drawDottedLine(doc, startX + 42, sigLineY, startX + 76);
        doc.text("Approved by", startX + 59, sigTextY, { align: 'center' });

        // Received By Box - Prints the Balance Order Number
        doc.text("Received by", startX + 107, sigLineY - 7.5, { align: 'center' });
        const recBoxX = startX + 90;
        const recBoxY = sigLineY - 6;
        const recBoxW = 34;
        const recBoxH = 8.5;
        doc.rect(recBoxX, recBoxY, recBoxW, recBoxH);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        const boDisplayNo = data.bo_number || (data.id ? `BO-${String(data.id).padStart(4, '0')}` : 'N/A');
        doc.text(boDisplayNo, recBoxX + recBoxW / 2, recBoxY + 5.8, { align: 'center' });

        // 10. Office use only section
        const sepY = sigTextY + 3.5;
        doc.setLineWidth(0.3);
        doc.line(startX, sepY, startX + cardWidth, sepY);

        // Badge: Office Use Only
        const badgeY = sepY + 2.5;
        doc.setFillColor(30, 41, 59);
        doc.rect(startX + 4, badgeY, 22, 3.8, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Office use only :", startX + 15, badgeY + 2.7, { align: 'center' });

        // Date in office use
        doc.setTextColor(30, 41, 59);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("Date :", startX + cardWidth - 36, badgeY + 2.8);
        drawDottedLine(doc, startX + cardWidth - 28, badgeY + 3.2, startX + cardWidth - 4);

        // Credit Note No or Second D.O No
        const officeDetailsY = badgeY + 8;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("Credit Note No:", startX + 4, officeDetailsY);
        doc.rect(startX + 26, officeDetailsY - 3, 18, 4.2);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.text(String(data.credit_note_no || ''), startX + 35, officeDetailsY + 0.2, { align: 'center' });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("or Second D.O.No:", startX + 48, officeDetailsY);
        doc.rect(startX + 76, officeDetailsY - 3, 18, 4.2);

        // Bottom signatures
        const bottomSigLineY = officeDetailsY + 9;
        const bottomSigTextY = bottomSigLineY + 3;

        drawDottedLine(doc, startX + 4, bottomSigLineY, startX + 38);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("Prepared by", startX + 21, bottomSigTextY, { align: 'center' });

        drawDottedLine(doc, startX + 44, bottomSigLineY, startX + 78);
        doc.text("Checked by", startX + 61, bottomSigTextY, { align: 'center' });

        drawDottedLine(doc, startX + 84, bottomSigLineY, startX + cardWidth - 4);
        doc.text("Approved by", startX + 84 + (cardWidth - 4 - 84) / 2, bottomSigTextY, { align: 'center' });
    };

    interface ItemTrackingInfo {
        lotNumbers: string[];
        primaryLot: string;
        serialNumbers: string[];
        batches: Array<{
            batch_number: string;
            quantity: number | string;
            expiry_date?: string;
            serials: string[];
        }>;
        hasTracking: boolean;
    }

    const extractItemTracking = (item: any): ItemTrackingInfo => {
        const rawBatches = Array.isArray(item?.batches) ? item.batches : [];
        
        // Extract unique lot numbers
        const lotsSet = new Set<string>();
        if (item?.lot_number && String(item.lot_number).trim()) lotsSet.add(String(item.lot_number).trim());
        if (item?.batch_number && String(item.batch_number).trim()) lotsSet.add(String(item.batch_number).trim());
        rawBatches.forEach((b: any) => {
            if (b?.batch_number && String(b.batch_number).trim()) {
                lotsSet.add(String(b.batch_number).trim());
            }
        });
        const lotNumbers = Array.from(lotsSet);

        // Extract all serials
        const serialsSet = new Set<string>();
        rawBatches.forEach((b: any) => {
            if (Array.isArray(b?.serials)) {
                b.serials.forEach((s: any) => {
                    const sn = typeof s === 'string' ? s : s?.serial_number;
                    if (sn && String(sn).trim()) serialsSet.add(String(sn).trim());
                });
            }
        });
        if (item?.serial_number && String(item.serial_number).trim()) {
            String(item.serial_number)
                .split(/[\n,;]+/)
                .map(s => s.trim())
                .filter(Boolean)
                .forEach(s => serialsSet.add(s));
        }
        const serialNumbers = Array.from(serialsSet);

        // Normalize batches list for reporting
        let batches = rawBatches.map((b: any) => ({
            batch_number: String(b?.batch_number || item?.lot_number || 'DEFAULT').trim(),
            quantity: b?.quantity ?? item?.received_qty ?? item?.quantity ?? 1,
            expiry_date: b?.expiry_date || item?.expiry_date || '',
            serials: Array.isArray(b?.serials) 
                ? b.serials.map((s: any) => typeof s === 'string' ? s : s?.serial_number).filter(Boolean) 
                : []
        }));

        if (batches.length === 0 && (lotNumbers.length > 0 || serialNumbers.length > 0)) {
            batches = [{
                batch_number: lotNumbers[0] || 'N/A',
                quantity: item?.received_qty ?? item?.quantity ?? 1,
                expiry_date: item?.expiry_date || '',
                serials: serialNumbers
            }];
        }

        return {
            lotNumbers,
            primaryLot: lotNumbers[0] || '',
            serialNumbers,
            batches,
            hasTracking: lotNumbers.length > 0 || serialNumbers.length > 0 || batches.length > 0
        };
    };

    const generateGRNFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
        const pageHeight = doc.internal.pageSize.getHeight(); // 148mm
        const startX = 6;
        const startY = 6;
        const cardWidth = pageWidth - (startX * 2);           // 198mm
        const cardHeight = pageHeight - (startY * 2);          // 136mm

        const primaryBlue = [29, 78, 216]; // VIS ERP theme blue
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);

        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        // 1. Draw outer boundary rect
        doc.rect(startX, startY, cardWidth, cardHeight);

        // Header Section (Height = 22mm)
        const headerHeight = 22;
        // Exactly connected vertical line (131mm)
        const headerDividerX = startX + 125; // 131mm
        doc.line(headerDividerX, startY, headerDividerX, startY + headerHeight);
        doc.line(startX, startY + headerHeight, startX + cardWidth, startY + headerHeight);

        // ── TOP LEFT: COMPANY & LOGO ─────────────────────────────────────────────
        try {
            const logoUrl = '/IT_logo.png';
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', startX + 3, startY + 2.5, 11, 11);
            }
        } catch (e) { }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VIS ERP", startX + 17, startY + 8);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(40, 40, 40);
        doc.text("GOODS RECEIVED NOTE", startX + 17, startY + 14);

        // ── TOP RIGHT: DOC NO & LOCATION BOXES ──────────────────────────────────
        const docNoStr = String(data.grn_number || (data.id ? `C ${data.id}` : ''));
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);

        doc.text("DOC NO", headerDividerX + 4, startY + 9);
        doc.rect(headerDividerX + 22, startY + 4, 38, 7);
        doc.setFontSize(9);
        doc.text(docNoStr, headerDividerX + 41, startY + 8.8, { align: 'center' });

        const locStr = String(data.warehouse_code || data.warehouse_name || data.location || '');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("LOC", headerDividerX + 4, startY + 18);
        doc.rect(headerDividerX + 22, startY + 13, 38, 7);
        doc.setFontSize(9);
        doc.text(locStr, headerDividerX + 41, startY + 17.8, { align: 'center' });

        // ── METADATA SECTION ───────────────────────────────────────────────────
        const metaTopY = startY + headerHeight; // Y = 28mm
        const metaH = 18;
        const rowH = 6;

        doc.line(startX, metaTopY + metaH, startX + cardWidth, metaTopY + metaH);

        // Divider lines for rows
        doc.line(startX, metaTopY + rowH, startX + cardWidth, metaTopY + rowH);
        doc.line(startX, metaTopY + (rowH * 2), startX + cardWidth, metaTopY + (rowH * 2));

        // Column X position connected continuously with header (131mm)
        const metaCol2X = headerDividerX;
        doc.line(metaCol2X, metaTopY, metaCol2X, metaTopY + (rowH * 2));

        doc.setFontSize(7.5);
        // Row 1
        doc.setFont("helvetica", "bold");
        doc.text("SUPPLIER", startX + 2, metaTopY + 4.2);
        doc.setFont("helvetica", "normal");
        doc.text(`: ${data.supplier_name || ''}`, startX + 32, metaTopY + 4.2);

        doc.setFont("helvetica", "bold");
        doc.text("ARRIVED DATE", metaCol2X + 2, metaTopY + 4.2);
        doc.setFont("helvetica", "normal");
        doc.text(`: ${formatDate(data.arrived_date || data.grn_date || data.created_at)}`, metaCol2X + 28, metaTopY + 4.2);

        // Row 2
        doc.setFont("helvetica", "bold");
        doc.text("IMP NO", startX + 2, metaTopY + rowH + 4.2);
        doc.setFont("helvetica", "normal");
        doc.text(`: ${data.imp_no || data.po_number || data.lc_number || ''}`, startX + 32, metaTopY + rowH + 4.2);

        doc.setFont("helvetica", "bold");
        doc.text("DOCUMENT DATE", metaCol2X + 2, metaTopY + rowH + 4.2);
        doc.setFont("helvetica", "normal");
        doc.text(`: ${formatDate(data.document_date || data.grn_date || data.created_at)}`, metaCol2X + 28, metaTopY + rowH + 4.2);

        // Row 3
        doc.setFont("helvetica", "bold");
        doc.text("NO. OF CONTAINERS", startX + 2, metaTopY + (rowH * 2) + 4.2);
        doc.setFont("helvetica", "normal");
        doc.text(`: ${data.no_of_containers || data.containers || ''}`, startX + 32, metaTopY + (rowH * 2) + 4.2);

        // ── TABLE GRID SECTION ───────────────────────────────────────────────────
        const tableTopY = metaTopY + metaH; // Y = 46mm
        const tableHeaderH = 6;
        const numRows = 9;
        const gridRowH = 5.8;
        const tableBodyH = numRows * gridRowH; // 52.2mm
        const tableBottomY = tableTopY + tableHeaderH + tableBodyH; // Y = 104.2mm

        // Column Widths (Total Width = 198 mm)
        const cNoW = 8;
        const cStockW = 25;
        const cDescW = 60;
        const cUomW = 12;
        const cUnitWtW = 18;
        const cOrdQtyW = 18;
        const cRecQtyW = 18;
        const cRecWtW = 19;
        const cRemarksW = 20;

        const cNoX = startX;
        const cStockX = cNoX + cNoW;
        const cDescX = cStockX + cStockW;
        const cUomX = cDescX + cDescW;
        const cUnitWtX = cUomX + cUomW;
        const cOrdQtyX = cUnitWtX + cUnitWtW;
        const cRecQtyX = cOrdQtyX + cOrdQtyW;
        const cRecWtX = cRecQtyX + cRecQtyW;
        const cRemarksX = cRecWtX + cRecWtW;

        // Table Header fill
        doc.setFillColor(240, 245, 255);
        doc.rect(startX, tableTopY, cardWidth, tableHeaderH, 'F');
        doc.line(startX, tableTopY + tableHeaderH, startX + cardWidth, tableTopY + tableHeaderH);

        // Vertical column dividers
        [cStockX, cDescX, cUomX, cUnitWtX, cOrdQtyX, cRecQtyX, cRecWtX, cRemarksX].forEach(x => {
            doc.line(x, tableTopY, x, tableBottomY);
        });

        // Table Header Text
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        const hMidY = tableTopY + 4.2;

        doc.text("NO", cNoX + cNoW / 2, hMidY, { align: 'center' });
        doc.text("STOCK NO", cStockX + cStockW / 2, hMidY, { align: 'center' });
        doc.text("DESCRIPTION", cDescX + cDescW / 2, hMidY, { align: 'center' });
        doc.text("U/M", cUomX + cUomW / 2, hMidY, { align: 'center' });
        doc.text("UNIT WEIGHT", cUnitWtX + cUnitWtW / 2, hMidY, { align: 'center' });
        doc.text("ORD QTY", cOrdQtyX + cOrdQtyW / 2, hMidY, { align: 'center' });
        doc.text("REC QTY", cRecQtyX + cRecQtyW / 2, hMidY, { align: 'center' });
        doc.text("REC WEIGHT", cRecWtX + cRecWtW / 2, hMidY, { align: 'center' });
        doc.text("REMARKS", cRemarksX + cRemarksW / 2, hMidY, { align: 'center' });

        // Horizontal Row lines inside Table
        for (let i = 1; i <= numRows; i++) {
            const lineY = tableTopY + tableHeaderH + (i * gridRowH);
            doc.line(startX, lineY, startX + cardWidth, lineY);
        }

        // Populate Table Items
        const items = data.items || [];
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);

        let totalRecWeight = 0;

        for (let i = 0; i < numRows; i++) {
            const item = items[i];
            const rowTopY = tableTopY + tableHeaderH + (i * gridRowH);
            const ry = rowTopY + 4.1;

            // Row No
            doc.setFont("helvetica", "bold");
            doc.setFontSize(7.5);
            doc.setTextColor(30, 41, 59);
            doc.text(String(i + 1), cNoX + cNoW / 2, ry, { align: 'center' });

            if (item) {
                const tracking = extractItemTracking(item);

                doc.setFont("helvetica", "normal");
                // Stock No
                doc.text(String(item.stock_number || item.stock_no || item.item_code || ''), cStockX + 1.5, ry);

                // Description & Lot Number
                const descStr = String(item.item_name || item.description || item.item_id || '');
                if (tracking.primaryLot) {
                    const truncatedDesc = descStr.length > 32 ? descStr.substring(0, 30) + '...' : descStr;
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.8);
                    doc.text(truncatedDesc, cDescX + 1.5, rowTopY + 2.5);

                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(5.2);
                    doc.setTextColor(71, 85, 105);
                    const expStr = item.expiry_date ? ` (Exp: ${formatDate(item.expiry_date)})` : '';
                    const lotStr = `Lot: ${tracking.lotNumbers.join(', ')}${expStr}`;
                    const truncLot = lotStr.length > 40 ? lotStr.substring(0, 38) + '..' : lotStr;
                    doc.text(truncLot, cDescX + 1.5, rowTopY + 4.9);
                    doc.setTextColor(30, 41, 59);
                } else {
                    const truncatedDesc = descStr.length > 36 ? descStr.substring(0, 34) + '...' : descStr;
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7.5);
                    doc.text(truncatedDesc, cDescX + 1.5, ry);
                }

                // UOM
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7.5);
                doc.text(String(item.uom || 'Bar'), cUomX + cUomW / 2, ry, { align: 'center' });

                // Unit Weight
                if (item.unit_weight) doc.text(String(item.unit_weight), cUnitWtX + cUnitWtW - 1.5, ry, { align: 'right' });

                // Ord Qty
                const ordQtyVal = item.ordered_qty ?? item.quantity;
                if (ordQtyVal) doc.text(String(ordQtyVal), cOrdQtyX + cOrdQtyW - 1.5, ry, { align: 'right' });

                // Rec Qty
                const recQtyVal = item.received_qty ?? item.quantity;
                if (recQtyVal) doc.text(String(recQtyVal), cRecQtyX + cRecQtyW - 1.5, ry, { align: 'right' });

                // Rec Weight
                const itemRecWt = item.rec_weight ?? item.total_weight ?? ((Number(recQtyVal || 0) * Number(item.unit_weight || 0)) || null);
                if (itemRecWt !== null && itemRecWt !== undefined && itemRecWt !== '') {
                    doc.text(String(itemRecWt), cRecWtX + cRecWtW - 1.5, ry, { align: 'right' });
                    totalRecWeight += Number(itemRecWt) || 0;
                }

                // Remarks / Serial numbers column
                if (tracking.serialNumbers.length > 0) {
                    if (tracking.serialNumbers.length === 1) {
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(5.6);
                        const snStr = `SN: ${tracking.serialNumbers[0]}`;
                        const truncSn = snStr.length > 13 ? snStr.substring(0, 12) + '..' : snStr;
                        doc.text(truncSn, cRemarksX + cRemarksW / 2, rowTopY + 2.4, { align: 'center' });

                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(4.8);
                        doc.text(item.remarks ? String(item.remarks).substring(0, 12) : '(See Spec)', cRemarksX + cRemarksW / 2, rowTopY + 4.8, { align: 'center' });
                    } else {
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(5.6);
                        doc.text(`${tracking.serialNumbers.length} Serials`, cRemarksX + cRemarksW / 2, rowTopY + 2.4, { align: 'center' });

                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(4.8);
                        doc.text('(See Annex)', cRemarksX + cRemarksW / 2, rowTopY + 4.8, { align: 'center' });
                    }
                } else if (item.remarks) {
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7);
                    doc.text(String(item.remarks), cRemarksX + cRemarksW / 2, ry, { align: 'center' });
                } else if (tracking.primaryLot) {
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.2);
                    const lotRemarks = `Lot: ${tracking.primaryLot}`;
                    doc.text(lotRemarks.length > 13 ? lotRemarks.substring(0, 12) + '..' : lotRemarks, cRemarksX + cRemarksW / 2, ry, { align: 'center' });
                }
            }
        }

        // ── FOOTER / APPROVAL SECTION ───────────────────────────────────────────
        const footerStartY = tableBottomY; // Y = 104.2mm
        const totalWeightRowH = 5.5;

        // Total Rec Weight Row: text right aligned to left line of REC WEIGHT column
        doc.line(startX, footerStartY + totalWeightRowH, startX + cardWidth, footerStartY + totalWeightRowH);
        doc.line(cRecWtX, footerStartY, cRecWtX, footerStartY + totalWeightRowH);
        doc.line(cRecWtX + cRecWtW, footerStartY, cRecWtX + cRecWtW, footerStartY + totalWeightRowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.text("TOTAL REC WEIGHT", cRecWtX - 2, footerStartY + 4.1, { align: 'right' });
        doc.text(totalRecWeight > 0 ? totalRecWeight.toFixed(2) : (data.total_rec_weight || ''), cRecWtX + cRecWtW - 1.5, footerStartY + 4.1, { align: 'right' });

        // Signature Blocks Y start
        const sigStartY = footerStartY + totalWeightRowH; // Y = 109.7mm

        // Vertical dividers for signature blocks
        const sigCol1W = 68;
        const sigCol2W = 65;
        const sigCol1X = startX + sigCol1W; // 74 mm
        const sigCol2X = sigCol1X + sigCol2W; // 139 mm

        doc.line(sigCol1X, sigStartY, sigCol1X, startY + cardHeight);
        doc.line(sigCol2X, sigStartY, sigCol2X, startY + cardHeight);

        // Box 1 (Left): RECEIVED BY / SIGNATURE / PREPARED BY / COUNTING STAFFS
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.text("RECEIVED BY :", startX + 2, sigStartY + 4);
        if (data.receiver_name) {
            doc.setFont("helvetica", "normal");
            doc.text(data.receiver_name, startX + 24, sigStartY + 4);
        } else {
            drawDottedLine(doc, startX + 24, sigStartY + 4.8, sigCol1X - 3);
        }

        // Increased vertical space between RECEIVED BY line and SIGNATURE line (8mm gap)
        doc.setFont("helvetica", "bold");
        doc.text("SIGNATURE :", startX + 2, sigStartY + 12);
        drawDottedLine(doc, startX + 22, sigStartY + 12.8, sigCol1X - 3);

        doc.setFont("helvetica", "bold");
        doc.text("PREPARED BY :", startX + 2, sigStartY + 18);
        if (data.prepared_by || data.created_by_name) {
            doc.setFont("helvetica", "normal");
            doc.text(String(data.prepared_by || data.created_by_name), startX + 26, sigStartY + 18);
        } else {
            drawDottedLine(doc, startX + 26, sigStartY + 18.8, sigCol1X - 3);
        }

        doc.setFont("helvetica", "bold");
        doc.text("COUNTING STAFFS :", startX + 2, sigStartY + 23);
        if (data.counting_staffs) {
            doc.setFont("helvetica", "normal");
            doc.text(String(data.counting_staffs), startX + 32, sigStartY + 23);
        } else {
            drawDottedLine(doc, startX + 32, sigStartY + 23.8, sigCol1X - 3);
        }

        // Box 2 (Middle): CHECKED BY IMPORTS -> NAME -> SIGNATURE -> DATE -> increased space -> Officer in Charge signature line & text
        const box2CenterX = sigCol1X + (sigCol2W / 2); // 106.5 mm
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.text("CHECKED BY IMPORTS", box2CenterX, sigStartY + 3.8, { align: 'center' });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("NAME :", sigCol1X + 2, sigStartY + 8);
        if (data.checked_by) {
            doc.setFont("helvetica", "normal");
            doc.text(String(data.checked_by), sigCol1X + 15, sigStartY + 8);
        } else {
            drawDottedLine(doc, sigCol1X + 15, sigStartY + 8.8, sigCol2X - 3);
        }

        doc.setFont("helvetica", "bold");
        doc.text("SIGNATURE :", sigCol1X + 2, sigStartY + 11.8);
        drawDottedLine(doc, sigCol1X + 22, sigStartY + 12.6, sigCol2X - 3);

        doc.setFont("helvetica", "bold");
        doc.text("DATE :", sigCol1X + 2, sigStartY + 15.6);
        drawDottedLine(doc, sigCol1X + 14, sigStartY + 16.4, sigCol2X - 3);

        // Increased space after DATE line before Officer in charge signature dotted line (6.6mm gap)
        drawDottedLine(doc, sigCol1X + 4, sigStartY + 22.2, sigCol2X - 4);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.text("OFFICER IN - CHARGE (IMPORTS)", box2CenterX, sigStartY + 25, { align: 'center' });

        // Box 3 (Right): MANAGING PARTNER on line 1, (APPROVAL) on line 2 below the signature dotted line
        const box3CenterX = sigCol2X + ((startX + cardWidth - sigCol2X) / 2); // 171.5 mm
        drawDottedLine(doc, sigCol2X + 4, sigStartY + 20.2, startX + cardWidth - 4);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("MANAGING PARTNER", box3CenterX, sigStartY + 22.8, { align: 'center' });
        doc.setFontSize(6.5);
        doc.text("(APPROVAL)", box3CenterX, sigStartY + 25.2, { align: 'center' });

        // ── ANNEXURE / SPECIFICATION SHEET FOR LOT & SERIAL NUMBERS ─────────────
        const trackedItems = items.map((item: any, idx: number) => ({
            ...item,
            _tracking: extractItemTracking(item),
            _originalIndex: idx + 1
        })).filter((item: any) => item._tracking.hasTracking);

        if (trackedItems.length > 0) {
            // Draw annexure notice on Page 1 footer
            doc.setFont("helvetica", "italic");
            doc.setFontSize(6.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text("* Complete Lot Numbers & Serial Numbers specification detailed on attached Annexure Sheet (Page 2)", startX + 2, startY + cardHeight - 0.8);

            // Now generate Page 2 (and subsequent pages if serial count is large)
            let annexPage = 2;
            doc.addPage([210, 148], 'landscape');

            const drawAnnexPageHeader = (pageNumber: number) => {
                doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.setLineWidth(0.3);
                doc.rect(startX, startY, cardWidth, cardHeight);

                // Top Header banner
                doc.setFillColor(240, 245, 255);
                doc.rect(startX, startY, cardWidth, 18, 'F');
                doc.line(startX, startY + 18, startX + cardWidth, startY + 18);

                // Logo or VIS ERP
                doc.setFont("helvetica", "bold");
                doc.setFontSize(12);
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text("VIS ERP", startX + 4, startY + 6.5);

                doc.setFont("helvetica", "bold");
                doc.setFontSize(9);
                doc.setTextColor(30, 41, 59);
                doc.text("GOODS RECEIVED NOTE - LOT & SERIAL SPECIFICATION SHEET", startX + 4, startY + 12);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(7);
                doc.setTextColor(100, 116, 139);
                doc.text(`ANNEXURE TO GRN: ${docNoStr} | PO: ${data.imp_no || data.po_number || 'N/A'}`, startX + 4, startY + 16);

                // Top Right reference block
                const refBoxX = startX + 115;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.5);
                doc.setTextColor(30, 41, 59);
                doc.text(`GRN DOC NO:`, refBoxX, startY + 6);
                doc.setFont("helvetica", "normal");
                doc.text(docNoStr, refBoxX + 25, startY + 6);

                doc.setFont("helvetica", "bold");
                doc.text(`SUPPLIER:`, refBoxX, startY + 11);
                doc.setFont("helvetica", "normal");
                const suppName = String(data.supplier_name || 'N/A');
                doc.text(suppName.length > 25 ? suppName.slice(0, 23) + '..' : suppName, refBoxX + 25, startY + 11);

                doc.setFont("helvetica", "bold");
                doc.text(`LOCATION:`, refBoxX, startY + 16);
                doc.setFont("helvetica", "normal");
                doc.text(String(locStr || 'N/A'), refBoxX + 25, startY + 16);
            };

            drawAnnexPageHeader(annexPage);

            let currentY = startY + 22; // Start below header
            const maxY = startY + cardHeight - 20; // Leave 20mm for footer signatures

            for (const tItem of trackedItems) {
                const tracking = tItem._tracking;
                const stockNo = String(tItem.stock_number || tItem.stock_no || tItem.item_code || '');
                const itemName = String(tItem.item_name || tItem.description || `Item #${tItem.item_id}`);
                const recQty = tItem.received_qty ?? tItem.quantity ?? 0;
                const uom = tItem.uom || 'Unit';

                // Check if item banner fits
                if (currentY + 12 > maxY) {
                    annexPage++;
                    doc.addPage([210, 148], 'landscape');
                    drawAnnexPageHeader(annexPage);
                    currentY = startY + 22;
                }

                // Item Header Strip
                doc.setFillColor(224, 231, 255); // indigo-100
                doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.rect(startX + 2, currentY, cardWidth - 4, 5.5, 'FD');

                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.5);
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text(`ITEM #${tItem._originalIndex}: ${stockNo ? `[${stockNo}] ` : ''}${itemName}`, startX + 4, currentY + 3.8);

                doc.setFont("helvetica", "bold");
                doc.setFontSize(7);
                doc.setTextColor(30, 41, 59);
                doc.text(`Total Received: ${recQty} ${uom}`, startX + cardWidth - 6, currentY + 3.8, { align: 'right' });

                currentY += 7;

                // Batches
                for (const b of tracking.batches) {
                    if (currentY + 10 > maxY) {
                        annexPage++;
                        doc.addPage([210, 148], 'landscape');
                        drawAnnexPageHeader(annexPage);
                        currentY = startY + 22;
                    }

                    // Batch info bar
                    doc.setFillColor(248, 250, 252);
                    doc.setDrawColor(203, 213, 225);
                    doc.rect(startX + 3, currentY, cardWidth - 6, 4.8, 'FD');

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7);
                    doc.setTextColor(30, 41, 59);
                    doc.text(`Lot / Batch #: ${b.batch_number}`, startX + 5, currentY + 3.4);

                    doc.setFont("helvetica", "normal");
                    doc.text(`Batch Qty: ${b.quantity} ${uom}`, startX + 58, currentY + 3.4);
                    doc.text(`Expiry: ${b.expiry_date ? formatDate(b.expiry_date) : 'N/A'}`, startX + 100, currentY + 3.4);
                    doc.text(`Serials Count: ${b.serials.length} S/N`, startX + 145, currentY + 3.4);

                    currentY += 6;

                    // If serials exist, render multi-column grid
                    if (b.serials && b.serials.length > 0) {
                        const cols = 4;
                        const colW = (cardWidth - 8) / cols; // ~47.5mm
                        const rowH = 3.6;

                        for (let sIdx = 0; sIdx < b.serials.length; sIdx++) {
                            const cIdx = sIdx % cols;
                            if (cIdx === 0 && sIdx > 0) {
                                currentY += rowH;
                            }

                            // Check overflow
                            if (currentY + rowH > maxY) {
                                annexPage++;
                                doc.addPage([210, 148], 'landscape');
                                drawAnnexPageHeader(annexPage);
                                currentY = startY + 22;
                            }

                            const cellX = startX + 4 + (cIdx * colW);
                            const cellY = currentY;

                            // Serial box
                            doc.setFillColor(241, 245, 249);
                            doc.setDrawColor(226, 232, 240);
                            doc.rect(cellX, cellY, colW - 1.5, rowH - 0.4, 'FD');

                            doc.setFont("helvetica", "bold");
                            doc.setFontSize(5.8);
                            doc.setTextColor(100, 116, 139);
                            doc.text(String(sIdx + 1).padStart(2, '0') + '.', cellX + 1.5, cellY + 2.4);

                            doc.setFont("courier", "bold");
                            doc.setFontSize(6.2);
                            doc.setTextColor(15, 23, 42);
                            const serialStr = String(b.serials[sIdx]);
                            const truncSerial = serialStr.length > 18 ? serialStr.substring(0, 17) + '..' : serialStr;
                            doc.text(truncSerial, cellX + 7, cellY + 2.4);
                        }

                        currentY += rowH + 2.5; // spacing after serials grid
                    } else {
                        currentY += 1.5;
                    }
                }

                currentY += 2; // Spacing after item
            }

            // Draw Annexure Signature Blocks at the bottom of the last annex page
            const annexSigY = startY + cardHeight - 16;
            const sigWidth = (cardWidth - 8) / 3;

            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.line(startX, annexSigY, startX + cardWidth, annexSigY);

            // Col 1: Storekeeper
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);
            doc.setTextColor(30, 41, 59);
            doc.text("SCANNED & VERIFIED BY (STOREKEEPER)", startX + 4, annexSigY + 3.8);
            drawDottedLine(doc, startX + 4, annexSigY + 10, startX + sigWidth - 4);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6);
            doc.text(`Name: ${data.receiver_name || data.counting_staffs || ''}`, startX + 4, annexSigY + 13.5);

            // Col 2: Quality Check
            const col2X = startX + sigWidth + 4;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);
            doc.text("QUALITY / INSPECTION IN-CHARGE", col2X, annexSigY + 3.8);
            drawDottedLine(doc, col2X, annexSigY + 10, col2X + sigWidth - 8);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6);
            doc.text(`Checked: ${data.checked_by || ''}`, col2X, annexSigY + 13.5);

            // Col 3: Store Manager
            const col3X = startX + (sigWidth * 2) + 4;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);
            doc.text("AUTHORIZED STORE IN-CHARGE", col3X, annexSigY + 3.8);
            drawDottedLine(doc, col3X, annexSigY + 10, startX + cardWidth - 4);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6);
            doc.text("Approval Signature & Date", col3X, annexSigY + 13.5);
        }

        // Apply page numbers to all generated pages
        const totalPages = doc.getNumberOfPages();
        for (let p = 1; p <= totalPages; p++) {
            doc.setPage(p);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6);
            doc.setTextColor(100, 116, 139);
            doc.text(`Page ${p} of ${totalPages}`, startX + cardWidth - 2, startY + cardHeight + 3.5, { align: 'right' });
        }
    };

    const generateMaterialReturnFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
        const pageHeight = doc.internal.pageSize.getHeight(); // 148mm
        const startX = 6;
        const startY = 6;
        const cardWidth = pageWidth - (startX * 2);           // 198mm
        const cardHeight = pageHeight - (startY * 2);          // 136mm

        const primaryBlue = [29, 78, 216]; // VIS ERP theme blue
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);

        // Draw dotted line utility
        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        // 1. Draw outer boundary rect (Full Card Height = 136mm, bottom line at Y = 142mm)
        doc.rect(startX, startY, cardWidth, cardHeight);

        // Vertical divider for Header top section
        const headerDividerX = 110;
        const headerHeight = 28;
        doc.line(headerDividerX, startY, headerDividerX, startY + headerHeight);

        // ── TOP LEFT: COMPANY DETAILS ───────────────────────────────────────────
        try {
            const logoUrl = '/IT_logo.png';
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', startX + 3, startY + 2.5, 10, 10);
            }
        } catch (e) { }

        // Company Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VIS ERP SYSTEM", startX + 15, startY + 7.5);

        // Subtitle / Address / Contact
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(60, 60, 60);
        doc.text("ENTERPRISE RESOURCE PLANNING SYSTEM", startX + 15, startY + 11.2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.2);
        doc.setTextColor(80, 80, 80);
        doc.text("Pallegodawatta Industrial Village, Meegama Road, Mathugama.", startX + 15, startY + 14.8);
        doc.text("Tel: 034 2293569, 034 2293591 Fax: 034 2293569", startX + 15, startY + 18.0);

        // Dark Badge: MATERIAL RETURN TO SUPPLY
        const badgeH = 6;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(startX, startY + 22, headerDividerX - startX, badgeH, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.text("MATERIAL RETURN TO SUPPLY", startX + (headerDividerX - startX) / 2, startY + 22 + 4.3, { align: 'center' });

        // ── TOP RIGHT: DOCUMENT METADATA ────────────────────────────────────────
        // (NOTE: SCD badge removed per request)
        doc.setTextColor(30, 41, 59);
        const dateVal = formatDate(data.return_date || data.created_at || new Date());

        // Date
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("Date:", headerDividerX + 3, startY + 8);
        doc.setFont("helvetica", "normal");
        doc.text(dateVal, headerDividerX + 13, startY + 8);
        drawDottedLine(doc, headerDividerX + 12, startY + 8.8, headerDividerX + 46);

        // Doc No (MRS No)
        const docNoStr = String(data.return_number || (data.id ? `SLR-${String(data.id).padStart(6, '0')}` : 'N/A'));
        doc.setFont("helvetica", "bold");
        doc.text("Doc. No.", headerDividerX + 48, startY + 8);
        doc.rect(headerDividerX + 62, startY + 4, 30, 6);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text(docNoStr, headerDividerX + 77, startY + 8.2, { align: 'center' });

        // Bill No (Invoice No)
        const billNoStr = String(data.invoice_number || 'N/A');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("Bill No :", headerDividerX + 3, startY + 16);
        doc.setFont("helvetica", "normal");
        doc.text(billNoStr, headerDividerX + 17, startY + 16);
        drawDottedLine(doc, headerDividerX + 16, startY + 16.8, headerDividerX + 46);

        // Returning Location (Loc - Warehouse where customer returns stock)
        const returnLocStr = String(data.warehouse_code || data.warehouse_name || 'N/A');
        doc.setFont("helvetica", "bold");
        doc.text("Loc :", headerDividerX + 48, startY + 16);
        doc.setFont("helvetica", "normal");
        doc.text(returnLocStr, headerDividerX + 58, startY + 16);
        drawDottedLine(doc, headerDividerX + 57, startY + 16.8, startX + cardWidth - 3);

        // M/s (Customer Name)
        doc.setFont("helvetica", "bold");
        doc.text("M/s:", headerDividerX + 3, startY + 24);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.customer_name || 'N/A'), headerDividerX + 12, startY + 24);
        drawDottedLine(doc, headerDividerX + 11, startY + 24.8, startX + cardWidth - 3);

        // Horizontal Line below Header Section
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.line(startX, startY + headerHeight, startX + cardWidth, startY + headerHeight);

        // ── TABLE GRID SECTION ───────────────────────────────────────────────────
        const tableTopY = startY + headerHeight; // Y = 34mm
        const tableHeaderH = 6.5;
        const numRows = 9;
        const rowH = 6.4;
        const tableBodyH = numRows * rowH; // 57.6mm
        const tableBottomY = tableTopY + tableHeaderH + tableBodyH; // Y = 98.1mm

        // Column Widths (Total Width = 198 mm)
        const cNoW = 10;
        const cStockW = 30;
        const cDescW = 98;
        const cUomW = 16;
        const cIssuedW = 22;
        const cReceivedW = 22;

        const cNoX = startX;
        const cStockX = cNoX + cNoW;
        const cDescX = cStockX + cStockW;
        const cUomX = cDescX + cDescW;
        const cIssuedX = cUomX + cUomW;
        const cReceivedX = cIssuedX + cIssuedW;

        // Table Header fill
        doc.setFillColor(240, 245, 255);
        doc.rect(startX, tableTopY, cardWidth, tableHeaderH, 'F');
        doc.line(startX, tableTopY + tableHeaderH, startX + cardWidth, tableTopY + tableHeaderH);

        // Vertical column dividers
        [cStockX, cDescX, cUomX, cIssuedX, cReceivedX].forEach(x => {
            doc.line(x, tableTopY, x, tableBottomY);
        });

        // Table Header Text
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        const hMidY = tableTopY + 4.5;

        doc.text("L/No.", cNoX + cNoW / 2, hMidY, { align: 'center' });
        doc.text("STOCK NO", cStockX + cStockW / 2, hMidY, { align: 'center' });
        doc.text("DESCRIPTION", cDescX + cDescW / 2, hMidY, { align: 'center' });
        doc.text("U/M", cUomX + cUomW / 2, hMidY, { align: 'center' });
        doc.text("ISSUED QTY", cIssuedX + cIssuedW / 2, hMidY, { align: 'center' });
        doc.text("RECEIVED QTY", cReceivedX + cReceivedW / 2, hMidY, { align: 'center' });

        // Watermark inside Table
        doc.saveGraphicsState();
        try {
            doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
            doc.setFontSize(55);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(30, 41, 59);
            doc.text("VIS", cDescX + cDescW / 2, tableTopY + 36, { align: 'center', angle: 20 });
        } catch (e) {}
        doc.restoreGraphicsState();

        // Horizontal Row lines inside Table
        for (let i = 1; i <= numRows; i++) {
            const lineY = tableTopY + tableHeaderH + (i * rowH);
            doc.line(startX, lineY, startX + cardWidth, lineY);
        }

        // Populate Table Items
        const items = data.items || [];
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(30, 41, 59);

        items.slice(0, numRows).forEach((item: any, idx: number) => {
            const ry = tableTopY + tableHeaderH + (idx * rowH) + 4.5;

            // Line No
            doc.setFont("helvetica", "bold");
            doc.text(String(idx + 1).padStart(2, '0'), cNoX + cNoW / 2, ry, { align: 'center' });

            // Stock No
            doc.setFont("helvetica", "normal");
            doc.text(String(item.stock_number || item.stock_no || ''), cStockX + cStockW / 2, ry, { align: 'center' });

            // Description
            const descStr = String(item.item_name || item.description || item.item_id || '');
            const qtyWord = item.quantity ? qtyToWords(item.quantity) : '';
            const fullDesc = qtyWord ? `(${qtyWord}) ${descStr}` : descStr;
            doc.text(doc.splitTextToSize(fullDesc, cDescW - 3)[0], cDescX + 2, ry);

            // U/M
            doc.text(String(item.uom || ''), cUomX + cUomW / 2, ry, { align: 'center' });

            // Issued Qty
            const issuedQty = Math.round(Number(item.issued_qty ?? item.quantity) || 0);
            doc.text(String(issuedQty), cIssuedX + cIssuedW / 2, ry, { align: 'center' });

            // Received Qty
            const receivedQty = Math.round(Number(item.received_qty ?? item.quantity) || 0);
            doc.setFont("helvetica", "bold");
            doc.text(String(receivedQty), cReceivedX + cReceivedW / 2, ry, { align: 'center' });
        });

        // Horizontal line under Table
        doc.line(startX, tableBottomY, startX + cardWidth, tableBottomY);

        // ── BOTTOM METADATA ROW ───────────────────────────────────────────────
        const metaY = tableBottomY; // Y = 98.1mm
        const metaH = 8.4;
        const metaBottomY = metaY + metaH; // Y = 106.5mm

        doc.rect(startX, metaY, cardWidth, metaH);

        const mCol1W = 66;
        const mCol2W = 66;
        const mCol1X = startX;
        const mCol2X = mCol1X + mCol1W;
        const mCol3X = mCol2X + mCol2W;

        doc.line(mCol2X, metaY, mCol2X, metaBottomY);
        doc.line(mCol3X, metaY, mCol3X, metaBottomY);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);

        // Issued Date (from DO do_date)
        doc.text("ISSUED DATE:", mCol1X + 3, metaY + 5.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const issuedDateStr = formatDate(data.do_date || data.issued_date || data.return_date || new Date());
        doc.text(issuedDateStr, mCol1X + 27, metaY + 5.5);

        // D/O Number (from DO do_number)
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("D/O : NO:", mCol2X + 3, metaY + 5.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.do_number || 'N/A'), mCol2X + 21, metaY + 5.5);

        // Issued Location (from DO warehouse code / issued_warehouse_code)
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("ISSU LOC :", mCol3X + 3, metaY + 5.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.issued_warehouse_code || data.issued_warehouse_name || 'N/A'), mCol3X + 21, metaY + 5.5);

        // ── BOTTOM SIGNATURES & REMARKS SECTION ─────────────────────────────
        const sigSecY = metaBottomY; // Y = 106.5mm
        const cardBottomY = startY + cardHeight; // Y = 142mm
        const colDividerX = 110;

        doc.line(colDividerX, sigSecY, colDividerX, cardBottomY); // vertical divider

        // LEFT COLUMN (Received, Approved, Payment badge)
        const leftX = startX + 4;

        // Received
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text("RECEIVED", leftX, sigSecY + 9);
        drawDottedLine(doc, leftX + 19, sigSecY + 9.8, colDividerX - 4);

        // Approved
        doc.text("APPROVED", leftX, sigSecY + 20);
        drawDottedLine(doc, leftX + 20, sigSecY + 20.8, colDividerX - 4);

        // Payment Order Badge at Bottom Left (stretched to bottom of card box)
        const payBadgeY = sigSecY + 27.5;
        const payBadgeW = colDividerX - startX - 4;
        const payBadgeH = cardBottomY - payBadgeY - 1; // approx 7mm height
        doc.setFillColor(30, 41, 59);
        doc.rect(startX + 2, payBadgeY, payBadgeW, payBadgeH, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.8);
        doc.setTextColor(255, 255, 255);
        doc.text("PLEASE PRODUCE THIS ORDER FOR PAYMENT", startX + 2 + payBadgeW / 2, payBadgeY + payBadgeH / 2 + 1.2, { align: 'center' });

        // RIGHT COLUMN (Checked, Lorry No, Reason)
        const rightX = colDividerX + 4;

        // Checked
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 41, 59);
        doc.text("CHECKED", rightX, sigSecY + 9);
        doc.text(":", rightX + 24, sigSecY + 9);
        drawDottedLine(doc, rightX + 26, sigSecY + 9.8, startX + cardWidth - 3);

        // Lorry No (Vehicle No)
        doc.text("LORRY NO", rightX, sigSecY + 20);
        doc.text(":", rightX + 24, sigSecY + 20);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.vehicle_number || ''), rightX + 28, sigSecY + 20);
        drawDottedLine(doc, rightX + 26, sigSecY + 20.8, startX + cardWidth - 3);

        // Reason
        doc.setFont("helvetica", "bold");
        doc.text("REASON", rightX, sigSecY + 30);
        doc.text(":", rightX + 24, sigSecY + 30);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.remarks || data.reason || ''), rightX + 28, sigSecY + 30);
        drawDottedLine(doc, rightX + 26, sigSecY + 30.8, startX + cardWidth - 3);
    };

    const generateDeliveryOrderFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();  // 210mm
        const primaryBlue = [29, 78, 216];
        const marginL = 7;
        const marginR = 7;
        const cardX = marginL;
        const cardW = pageWidth - marginL - marginR; // 196mm

        // ── HEADER ────────────────────────────────────────────────────────────
        // Logo
        try {
            const img = new Image();
            img.src = '/IT_logo.png';
            await new Promise(r => { img.onload = r; img.onerror = r; });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', cardX, 5, 14, 14);
            }
        } catch (_) {}

        // Company name & subtitle
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('VIS ERP SYSTEM', cardX + 17, 10);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(80, 80, 80);
        doc.text('ENTERPRISE RESOURCE PLANNING SYSTEM', cardX + 17, 14);
        doc.text('Pallegodawatta Industrial Village, Meegama Road, Mathugama, Sri Lanka', cardX + 17, 17.5);
        doc.text('Tel: +94-773732310   E-mail: sales@vis-erp.lk   VAT NO: 174022291-7000', cardX + 17, 21);

        // "DELIVERY ORDER" badge top-right
        const badgeW = 42;
        const badgeH = 8;
        const badgeX = cardX + cardW - badgeW;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.roundedRect(badgeX, 5, badgeW, badgeH, 1.5, 1.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text('DELIVERY ORDER', badgeX + badgeW / 2, 10.5, { align: 'center' });

        // Thin blue separator under header
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.4);
        doc.line(cardX, 23.5, cardX + cardW, 23.5);

        // ── CARD BODY ─────────────────────────────────────────────────────────
        const cardY = 25.5;
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);

        // ── ROW 1: M/S ────────────────────────────────────────────────────────
        const row1H = 6.5;
        doc.rect(cardX, cardY, cardW, row1H);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('M/S.', cardX + 2, cardY + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_name || 'N/A'), cardX + 12, cardY + 4.5, { maxWidth: cardW - 16 });

        // ── ROW 2: Invoice Date | Invoice No | D.O. No | Location ────────────
        const row2Y = cardY + row1H;
        const row2H = 6.5;
        doc.rect(cardX, row2Y, cardW, row2H);

        // Column widths: 46 + 54 + 50 + 46 = 196mm
        const col2aW = 46, col2bW = 54, col2cW = 50;
        const col2bX = cardX + col2aW;
        const col2cX = col2bX + col2bW;
        const col2dX = col2cX + col2cW;

        doc.line(col2bX, row2Y, col2bX, row2Y + row2H);
        doc.line(col2cX, row2Y, col2cX, row2Y + row2H);
        doc.line(col2dX, row2Y, col2dX, row2Y + row2H);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Invoice Date :', cardX + 2, row2Y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        const invDate = formatDate(data.do_date || data.invoice_date);
        doc.text(invDate || '-', cardX + 22, row2Y + 4.5, { maxWidth: 22 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Invoice No. :', col2bX + 2, row2Y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.invoice_number || '-'), col2bX + 20, row2Y + 4.5, { maxWidth: 32 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('D.O. No. :', col2cX + 2, row2Y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.do_number || '-'), col2cX + 18, row2Y + 4.5, { maxWidth: 30 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Location :', col2dX + 2, row2Y + 4.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        const doLocation = data.warehouse_name 
            ? (data.warehouse_code ? `${data.warehouse_name} (${data.warehouse_code})` : data.warehouse_name)
            : (data.location_name || data.location || data.warehouse_code || '-');
        doc.text(String(doLocation), col2dX + 17, row2Y + 4.5, { maxWidth: 28 });

        // ── TABLE HEADER ROW ──────────────────────────────────────────────────
        const tblHeaderY = row2Y + row2H;
        const tblHeaderH = 7.5;

        // Column widths: 10 + 22 + 70 + 14 + 26 + 26 + 28 = 196mm
        const cNoW = 10, cStockW = 22, cDescW = 70, cUMW = 14, cOrderedW = 26, cIssuedW = 26, cBalanceW = 28;
        const cNoX    = cardX;
        const cStockX = cNoX    + cNoW;
        const cDescX  = cStockX + cStockW;
        const cUMX    = cDescX  + cDescW;
        const cOrdX   = cUMX    + cUMW;
        const cIssX   = cOrdX   + cOrderedW;
        const cBalX   = cIssX   + cIssuedW;

        // Header fill
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, tblHeaderY, cardW, tblHeaderH, 'F');

        // Vertical dividers in header
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.2);
        [cStockX, cDescX, cUMX, cOrdX, cIssX, cBalX].forEach(x => {
            doc.line(x, tblHeaderY, x, tblHeaderY + tblHeaderH);
        });

        // Header text
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        const hMid = tblHeaderY + tblHeaderH / 2 + 1.2;
        doc.text('No.', cNoX + cNoW / 2, hMid, { align: 'center' });
        doc.text('Stock No.', cStockX + cStockW / 2, hMid, { align: 'center' });
        doc.text('Description', cDescX + cDescW / 2, hMid, { align: 'center' });
        doc.text('U/M', cUMX + cUMW / 2, hMid, { align: 'center' });
        doc.text('Ordered Qty.', cOrdX + cOrderedW / 2, hMid, { align: 'center' });
        doc.text('Issued Qty.', cIssX + cIssuedW / 2, hMid, { align: 'center' });
        doc.text('Balance Qty.', cBalX + cBalanceW / 2, hMid, { align: 'center' });

        // ── TABLE BODY ────────────────────────────────────────────────────────
        const numRows = 8;
        const rowH = 6;
        const tblBodyY = tblHeaderY + tblHeaderH;
        const tblBodyH = numRows * rowH;

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.15);

        // Outer rect for whole body
        doc.rect(cardX, tblBodyY, cardW, tblBodyH);

        // Vertical column lines through body
        [cStockX, cDescX, cUMX, cOrdX, cIssX, cBalX].forEach(x => {
            doc.line(x, tblBodyY, x, tblBodyY + tblBodyH);
        });

        // Watermark
        doc.saveGraphicsState();
        try {
            doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
            doc.setFontSize(45);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('VIS', cardX + cardW / 2, tblBodyY + tblBodyH / 2, { align: 'center', angle: 15 });
        } catch (_) {}
        doc.restoreGraphicsState();

        // Row horizontal lines
        for (let i = 1; i <= numRows; i++) {
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.1);
            doc.line(cardX, tblBodyY + i * rowH, cardX + cardW, tblBodyY + i * rowH);
        }

        // Items
        const items = data.items || [];
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);
        items.slice(0, numRows).forEach((item: any, idx: number) => {
            const ry = tblBodyY + idx * rowH + rowH - 1.8;
            const orderedQty = Number(item.ordered_qty || item.quantity || 0);
            const issuedQty  = Number(item.issued_qty  || item.quantity || 0);
            const balanceQty = Math.max(0, orderedQty - issuedQty);

            doc.text(String(idx + 1), cNoX + cNoW / 2, ry, { align: 'center' });
            doc.text(String(item.stock_number || item.stock_no || '-'), cStockX + cStockW / 2, ry, { align: 'center' });
            const descLines = doc.splitTextToSize(String(item.item_name || item.item_id || item.description || ''), cDescW - 4);
            doc.text(descLines[0] || '', cDescX + 2, ry);
            doc.text(String(item.uom || item.unit || '-'), cUMX + cUMW / 2, ry, { align: 'center' });
            doc.text(String(Math.round(orderedQty)), cOrdX + cOrderedW - 2, ry, { align: 'right' });
            doc.text(String(Math.round(issuedQty)),  cIssX + cIssuedW - 2,  ry, { align: 'right' });
            doc.text(String(Math.round(balanceQty)), cBalX + cBalanceW - 2, ry, { align: 'right' });
        });

        // ── FOOTER ROW 1: ORDER VALID | Bo.No | Vehicle ───────────────────────
        const foot1Y = tblBodyY + tblBodyH;
        const foot1H = 7.5;
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(cardX, foot1Y, cardW, foot1H);

        // "ORDER VALID 10 DAYS" badge
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, foot1Y, 44, foot1H, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        doc.text('ORDER VALID 10 DAYS', cardX + 22, foot1Y + 4.8, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Bo. No. :', cardX + 48, foot1Y + 4.8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.bo_number || '-'), cardX + 64, foot1Y + 4.8, { maxWidth: 46 });

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.line(cardX + 115, foot1Y, cardX + 115, foot1Y + foot1H);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Vehicle No. :', cardX + 118, foot1Y + 4.8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.vehicle_number || '-'), cardX + 140, foot1Y + 4.8, { maxWidth: 52 });

        // ── FOOTER ROW 2: Signatures ──────────────────────────────────────────
        const foot2Y = foot1Y + foot1H;
        const foot2H = 15;
        doc.rect(cardX, foot2Y, cardW, foot2H);

        const sigLabels = ['Prepared by', 'Approved by', 'Issued by', 'Received by'];
        const sigCount = sigLabels.length;
        const userSlotW = 36;
        const sigSlotW = (cardW - userSlotW) / sigCount; // 160 / 4 = 40mm each
        const sigLineY = foot2Y + 8;
        const sigTextY = sigLineY + 3.8;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.25);

        sigLabels.forEach((label, i) => {
            const slotStartX = cardX + i * sigSlotW;
            doc.line(slotStartX + 4, sigLineY, slotStartX + sigSlotW - 4, sigLineY);
            doc.text(label, slotStartX + sigSlotW / 2, sigTextY, { align: 'center' });
        });

        // User ID & Time slot
        const lastSlotX = cardX + sigCount * sigSlotW;
        doc.line(lastSlotX, foot2Y, lastSlotX, foot2Y + foot2H);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('User ID :', lastSlotX + 2, foot2Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.creator_name || data.created_by_name || data.created_by_username || (data.created_by && data.created_by !== 0 ? `User #${data.created_by}` : '1')), lastSlotX + 16, foot2Y + 5, { maxWidth: 18 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Time :', lastSlotX + 2, foot2Y + 11);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        const timeVal = data.time ? new Date(data.time).toLocaleTimeString() : new Date().toLocaleTimeString();
        doc.text(timeVal, lastSlotX + 14, foot2Y + 11, { maxWidth: 20 });

        // Bottom blue bar
        const bottomBarY = foot2Y + foot2H;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, bottomBarY, cardW, 5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text('+94-773732310   |   sales@vis-erp.lk   |   vis-erp.lk', cardX + cardW / 2, bottomBarY + 3.5, { align: 'center' });
    };

    const generateCreditNoteFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();  // 210mm
        const primaryBlue = [29, 78, 216];
        const marginL = 7;
        const marginR = 7;
        const cardX = marginL;
        const cardW = pageWidth - marginL - marginR; // 196mm

        // ── HEADER ────────────────────────────────────────────────────────────
        // Logo
        try {
            const img = new Image();
            img.src = '/IT_logo.png';
            await new Promise(r => { img.onload = r; img.onerror = r; });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', cardX, 5, 14, 14);
            }
        } catch (_) {}

        // Company name & subtitle
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(15);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('VIS ERP SYSTEM', cardX + 17, 10);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(80, 80, 80);
        doc.text('ENTERPRISE RESOURCE PLANNING SYSTEM', cardX + 17, 14);
        doc.text('Pallegodawatta Industrial Village, Meegama Road, Mathugama, Sri Lanka', cardX + 17, 17.5);
        doc.text('Tel: +94-773732310   E-mail: sales@vis-erp.lk   VAT NO: 174022291-7000', cardX + 17, 21);

        // "CREDIT NOTE" badge top-right
        const badgeW = 38;
        const badgeH = 8;
        const badgeX = cardX + cardW - badgeW;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.roundedRect(badgeX, 5, badgeW, badgeH, 1.5, 1.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text('CREDIT NOTE', badgeX + badgeW / 2, 10.5, { align: 'center' });

        // Thin blue separator under header
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.4);
        doc.line(cardX, 23.5, cardX + cardW, 23.5);

        // ── METADATA BOX (MATCHING PREPRINTED & DOT-MATRIX ALIGNMENT) ───────────
        const cardY = 25.5;
        const cardH = 24;
        const leftBoxW = 122;
        const rightBoxW = cardW - leftBoxW; // 74mm
        const rightBoxX = cardX + leftBoxW;

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);

        // Outer box
        doc.rect(cardX, cardY, cardW, cardH);

        // Divider between Left and Right sections
        doc.line(rightBoxX, cardY, rightBoxX, cardY + cardH);

        // ── LEFT SECTION: Client & Invoice Info (3 rows of 8mm) ────────────────
        doc.line(cardX, cardY + 8, rightBoxX, cardY + 8);
        doc.line(cardX, cardY + 16, rightBoxX, cardY + 16);

        // Row 1: M/S
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('M/S :', cardX + 2, cardY + 5.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_name || 'N/A'), cardX + 13, cardY + 5.2, { maxWidth: leftBoxW - 16 });

        // Row 2: VAT Reg No & SVAT No
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('VAT Reg No :', cardX + 2, cardY + 13.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_tin || data.purchaser_tin || '-'), cardX + 23, cardY + 13.2, { maxWidth: 36 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('SVAT No :', cardX + 62, cardY + 13.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_svat || '-'), cardX + 78, cardY + 13.2, { maxWidth: 42 });

        // Row 3: Invoice Date & Invoice No
        const invDate = formatDate(data.linked_invoice_date || data.invoice_date);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Invoice Date :', cardX + 2, cardY + 21.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(invDate || '-', cardX + 23, cardY + 21.2, { maxWidth: 36 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Invoice No :', cardX + 62, cardY + 21.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.linked_invoice_number || data.invoice_no || '-'), cardX + 80, cardY + 21.2, { maxWidth: 40 });

        // ── RIGHT SECTION: Credit Note Metadata Table (4 rows of 6mm) ──────────
        const rRowH = 6;
        const rLabelW = 32;
        const rValX = rightBoxX + rLabelW;

        // Vertical divider between label and value in right box
        doc.line(rValX, cardY, rValX, cardY + cardH);

        // Horizontal dividers
        doc.line(rightBoxX, cardY + rRowH, cardX + cardW, cardY + rRowH);
        doc.line(rightBoxX, cardY + rRowH * 2, cardX + cardW, cardY + rRowH * 2);
        doc.line(rightBoxX, cardY + rRowH * 3, cardX + cardW, cardY + rRowH * 3);

        doc.setFontSize(7.5);

        // Row 1: Credit Note No.
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Credit Note No.', rightBoxX + 2, cardY + 4.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.credit_note_no || 'N/A'), rValX + 2, cardY + 4.2, { maxWidth: rightBoxW - rLabelW - 4 });

        // Row 2: Credit Note Date
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Credit Note Date', rightBoxX + 2, cardY + rRowH + 4.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(formatDate(data.credit_note_date || data.created_at) || '-', rValX + 2, cardY + rRowH + 4.2, { maxWidth: rightBoxW - rLabelW - 4 });

        // Row 3: Hand Chit Date
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Hand Chit Date', rightBoxX + 2, cardY + rRowH * 2 + 4.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(formatDate(data.hand_chit_date) || '-', rValX + 2, cardY + rRowH * 2 + 4.2, { maxWidth: rightBoxW - rLabelW - 4 });

        // Row 4: Less Invoice No.
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Less Invoice No.', rightBoxX + 2, cardY + rRowH * 3 + 4.2);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.less_invoice_no || '-'), rValX + 2, cardY + rRowH * 3 + 4.2, { maxWidth: rightBoxW - rLabelW - 4 });

        // ── TABLE HEADER ROW (MATCHING PREPRINTED & DOT-MATRIX COLUMNS) ────────
        const tblHeaderY = cardY + cardH; // 49.5mm
        const tblHeaderH = 7.5;

        // Columns: 10 + 26 + 14 + 60 + 22 + 22 + 20 + 22 = 196mm
        const cNoW = 10, cRefDocW = 26, cQtyW = 14, cDescW = 60, cRateW = 22, cSalesValW = 22, cVatW = 20, cTotW = 22;
        const cNoX      = cardX;
        const cRefDocX  = cNoX + cNoW;
        const cQtyX     = cRefDocX + cRefDocW;
        const cDescX    = cQtyX + cQtyW;
        const cRateX    = cDescX + cDescW;
        const cSalesValX = cRateX + cRateW;
        const cVatX     = cSalesValX + cSalesValW;
        const cTotX     = cVatX + cVatW;

        // Header fill
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, tblHeaderY, cardW, tblHeaderH, 'F');

        // Vertical dividers in header
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.2);
        [cRefDocX, cQtyX, cDescX, cRateX, cSalesValX, cVatX, cTotX].forEach(x => {
            doc.line(x, tblHeaderY, x, tblHeaderY + tblHeaderH);
        });

        // Header text
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(255, 255, 255);
        const hMid = tblHeaderY + tblHeaderH / 2 + 1.2;
        doc.text('No.', cNoX + cNoW / 2, hMid, { align: 'center' });
        doc.text('Ref Doc', cRefDocX + cRefDocW / 2, hMid, { align: 'center' });
        doc.text('Qty', cQtyX + cQtyW / 2, hMid, { align: 'center' });
        doc.text('Item Description', cDescX + cDescW / 2, hMid, { align: 'center' });
        doc.text('U/Rate', cRateX + cRateW / 2, hMid, { align: 'center' });
        doc.text('Sales Val', cSalesValX + cSalesValW / 2, hMid, { align: 'center' });
        doc.text('VAT/SVAT', cVatX + cVatW / 2, hMid, { align: 'center' });
        doc.text('Total', cTotX + cTotW / 2, hMid, { align: 'center' });

        // ── TABLE BODY ────────────────────────────────────────────────────────
        const numRows = 8;
        const rowH = 5.8;
        const tblBodyY = tblHeaderY + tblHeaderH;
        const tblBodyH = numRows * rowH;

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.15);

        // Outer rect for whole body
        doc.rect(cardX, tblBodyY, cardW, tblBodyH);

        // Vertical column lines through body
        [cRefDocX, cQtyX, cDescX, cRateX, cSalesValX, cVatX, cTotX].forEach(x => {
            doc.line(x, tblBodyY, x, tblBodyY + tblBodyH);
        });

        // Watermark
        doc.saveGraphicsState();
        try {
            doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
            doc.setFontSize(45);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('VIS', cardX + cardW / 2, tblBodyY + tblBodyH / 2, { align: 'center', angle: 15 });
        } catch (_) {}
        doc.restoreGraphicsState();

        // Row horizontal lines
        for (let i = 1; i <= numRows; i++) {
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.1);
            doc.line(cardX, tblBodyY + i * rowH, cardX + cardW, tblBodyY + i * rowH);
        }

        const getRefDocNo = (item: any) => {
            const raw = item?.reference_no || item?.ref_doc_no || data.reference_no || '-';
            if (typeof raw === 'string' && raw.includes(':')) {
                return raw.split(':').pop()?.trim() || raw;
            }
            return String(raw);
        };

        // Items
        const items = data.items || [];
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(30, 41, 59);

        items.slice(0, numRows).forEach((item: any, idx: number) => {
            const ry = tblBodyY + idx * rowH + rowH - 1.8;
            const qty = Number(item.quantity) || 0;
            const price = Number(item.price || item.unit_price) || 0;
            const salesVal = item.sales_value !== undefined ? Number(item.sales_value) : (qty * price);
            const vatVal = item.vat !== undefined ? Number(item.vat) : (salesVal * 0.18);
            const totalVal = item.total !== undefined ? Number(item.total) : (salesVal + vatVal);

            doc.text(String(idx + 1), cNoX + cNoW / 2, ry, { align: 'center' });
            doc.text(getRefDocNo(item), cRefDocX + cRefDocW / 2, ry, { align: 'center', maxWidth: cRefDocW - 2 });
            doc.text(String(Math.round(qty)), cQtyX + cQtyW - 2, ry, { align: 'right' });

            const descLines = doc.splitTextToSize(String(item.item_name || item.item_id || item.description || ''), cDescW - 4);
            doc.text(descLines[0] || '', cDescX + 2, ry);

            doc.text(price.toFixed(2), cRateX + cRateW - 2, ry, { align: 'right' });
            doc.text(salesVal.toFixed(2), cSalesValX + cSalesValW - 2, ry, { align: 'right' });
            doc.text(vatVal.toFixed(2), cVatX + cVatW - 2, ry, { align: 'right' });
            doc.text(totalVal.toFixed(2), cTotX + cTotW - 2, ry, { align: 'right' });
        });

        // ── GRAND TOTAL ONLY ROW ──────────────────────────────────────────────
        const totY = tblBodyY + tblBodyH;
        const totH = 7.5;

        const calcSubTotal = Number(data.sub_total) > 0 
            ? Number(data.sub_total) 
            : items.reduce((sum: number, it: any) => sum + (Number(it.sales_value) || (Number(it.quantity || 0) * Number(it.price || 0))), 0);
        const calcVatTotal = Number(data.vat_amount) > 0 
            ? Number(data.vat_amount) 
            : items.reduce((sum: number, it: any) => sum + (Number(it.vat) || ((Number(it.sales_value) || (Number(it.quantity || 0) * Number(it.price || 0))) * 0.18)), 0);
        const calcGrandTotal = Number(data.grand_total) > 0 
            ? Number(data.grand_total) 
            : (calcSubTotal + calcVatTotal);

        const gtBannerW = 86;
        const gtBannerX = cardX + cardW - gtBannerW;

        // Clean Grand Total banner on the right side directly beneath the table
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(gtBannerX, totY, gtBannerW, totH, 'F');
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(gtBannerX, totY, gtBannerW, totH, 'D');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text('GRAND TOTAL :', gtBannerX + 4, totY + 5.2);
        doc.text(`LKR ${calcGrandTotal.toFixed(2)}`, cardX + cardW - 4, totY + 5.2, { align: 'right' });

        // ── FOOTER ROW 2: Signatures & User ID ────────────────────────────────
        const footY = totY + totH + 2.5;
        const footH = 15;

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(cardX, footY, cardW, footH);

        const sigLabels = ['Checked by', 'Approved by', 'Prepared by', 'Customer Signature'];
        const sigCount = sigLabels.length;
        const userSlotW = 36;
        const sigSlotW = (cardW - userSlotW) / sigCount; // 160 / 4 = 40mm each
        const sigLineY = footY + 8;
        const sigTextY = sigLineY + 3.8;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);

        sigLabels.forEach((label, i) => {
            const slotStartX = cardX + i * sigSlotW;
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.25);
            doc.line(slotStartX + 4, sigLineY, slotStartX + sigSlotW - 4, sigLineY);
            doc.text(label, slotStartX + sigSlotW / 2, sigTextY, { align: 'center' });
        });

        // Signer names if available
        if (data.approved_by) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(30, 41, 59);
            doc.text(String(data.approved_by), cardX + sigSlotW + sigSlotW / 2, sigLineY - 1.5, { align: 'center', maxWidth: sigSlotW - 4 });
        }
        if (data.creator_name || data.created_by_name) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7);
            doc.setTextColor(30, 41, 59);
            doc.text(String(data.creator_name || data.created_by_name), cardX + 2 * sigSlotW + sigSlotW / 2, sigLineY - 1.5, { align: 'center', maxWidth: sigSlotW - 4 });
        }

        // User ID & Time slot
        const lastSlotX = cardX + sigCount * sigSlotW;
        doc.line(lastSlotX, footY, lastSlotX, footY + footH);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('User ID :', lastSlotX + 2, footY + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        const userIdStr = String(data.creator_name || data.created_by_name || data.created_by_username || (data.created_by && data.created_by !== 0 ? `User #${data.created_by}` : 'Admin'));
        doc.text(userIdStr, lastSlotX + 16, footY + 5, { maxWidth: 18 });

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Time :', lastSlotX + 2, footY + 11);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        const timeVal = data.time ? new Date(data.time).toLocaleTimeString() : new Date().toLocaleTimeString();
        doc.text(timeVal, lastSlotX + 14, footY + 11, { maxWidth: 20 });

        // ── BOTTOM BLUE BAR ───────────────────────────────────────────────────
        const bottomBarY = footY + footH;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, bottomBarY, cardW, 5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text('+94-773732310   |   sales@vis-erp.lk   |   vis-erp.lk', cardX + cardW / 2, bottomBarY + 3.5, { align: 'center' });
    };

    const generateStockTransferFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
        const pageHeight = doc.internal.pageSize.getHeight(); // 148mm
        const startX = 6;
        const startY = 6;
        const cardWidth = pageWidth - (startX * 2);           // 198mm
        const cardHeight = pageHeight - (startY * 2);          // 136mm

        const primaryBlue: [number, number, number] = [29, 78, 216]; // VIS ERP theme blue
        const headerLightBlue: [number, number, number] = [240, 245, 255];
        const slateText: [number, number, number] = [30, 41, 59];
        const mutedText: [number, number, number] = [100, 116, 139];

        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        const items = data.items || [];
        const itemsPerPage = 8;
        const totalPages = Math.max(1, Math.ceil(items.length / itemsPerPage));

        // Format status
        const getStatusInfo = (status: any) => {
            const s = String(status ?? '').toLowerCase();
            if (s === '1' || s === 'draft') return { text: 'DRAFT / PENDING DISPATCH', color: [217, 119, 6] }; // Amber
            if (s === '2' || s === 'in transit' || s === 'posted') return { text: 'IN TRANSIT', color: [37, 99, 235] }; // Blue
            if (s === '3' || s === 'received' || s === 'completed') return { text: 'RECEIVED & VERIFIED', color: [16, 185, 129] }; // Emerald
            return { text: (String(status || 'PROCESSED')).toUpperCase(), color: [71, 85, 105] };
        };

        const statusInfo = getStatusInfo(data.status);
        const docNoStr = String(data.transfer_number || (data.id ? `TRN-${String(data.id).padStart(6, '0')}` : 'N/A'));
        const dateStr = formatDate(data.transfer_date || data.date || data.created_at || new Date());

        for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
            if (pageIdx > 0) {
                doc.addPage([210, 148], 'landscape');
            }

            const pageItems = items.slice(pageIdx * itemsPerPage, (pageIdx + 1) * itemsPerPage);

            // 1. Draw outer boundary box
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.3);
            doc.rect(startX, startY, cardWidth, cardHeight);

            // ── TOP HEADER SECTION (Height = 24mm) ───────────────────────────
            const headerHeight = 24;
            const headerDividerX = startX + 118; // 124mm
            doc.line(headerDividerX, startY, headerDividerX, startY + headerHeight);
            doc.line(startX, startY + headerHeight, startX + cardWidth, startY + headerHeight);

            // Top Left: Logo & Company Information
            try {
                const logoUrl = '/IT_logo.png';
                const img = new Image();
                img.src = logoUrl;
                await new Promise((resolve) => {
                    img.onload = resolve;
                    img.onerror = resolve;
                });
                if (img.complete && img.naturalWidth > 0) {
                    doc.addImage(img, 'PNG', startX + 3, startY + 2.5, 12, 12);
                }
            } catch (e) { }

            // Company Title & Info
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(12.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('VIS ERP SYSTEM', startX + 18, startY + 6.8);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('Pallegodawatta Industrial Village, Meegama Road, Mathugama.', startX + 18, startY + 10.5);
            doc.text('Tel: +94 34 2293569 / +94 77 3732310 | Email: info@vis-erp.lk', startX + 18, startY + 14);

            // Left Banner: Document Title Pill
            const titleBadgeY = startY + 17.5;
            const titleBadgeH = 6.5;
            doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.rect(startX, titleBadgeY, headerDividerX - startX, titleBadgeH, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(255, 255, 255);
            doc.text('STOCK LOCATION CHANGE / TRANSFER NOTE', startX + (headerDividerX - startX) / 2, titleBadgeY + 4.5, { align: 'center' });

            // Top Right: Document Metadata & Status
            // TRANSFER NO Box
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('TRANSFER NO :', headerDividerX + 3, startY + 6.8);

            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.2);
            doc.rect(headerDividerX + 27, startY + 2.5, 49, 6);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(docNoStr, headerDividerX + 51.5, startY + 6.8, { align: 'center' });

            // DATE & BATCH
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DATE :', headerDividerX + 3, startY + 13.5);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(dateStr, headerDividerX + 14, startY + 13.5);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('BATCH :', headerDividerX + 41, startY + 13.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(109, 40, 217); // Purple
            doc.text(String(data.batch_number || 'N/A'), headerDividerX + 54, startY + 13.5, { maxWidth: 22 });

            // STATUS Pill Box
            const statusBoxY = startY + 17.5;
            const statusBoxH = 5.2;
            doc.setFillColor(241, 245, 249);
            doc.rect(headerDividerX + 3, statusBoxY, 73, statusBoxH, 'F');
            doc.setDrawColor(203, 213, 225);
            doc.rect(headerDividerX + 3, statusBoxY, 73, statusBoxH, 'S');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('STATUS :', headerDividerX + 5, statusBoxY + 3.7);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(statusInfo.color[0], statusInfo.color[1], statusInfo.color[2]);
            doc.text(statusInfo.text, headerDividerX + 22, statusBoxY + 3.7);

            // ── SOURCE & DESTINATION SECTION (Height = 18mm) ────────────────
            const locSecY = startY + headerHeight; // Y = 30mm
            const locSecH = 18;
            const locDividerX = startX + 99; // 105mm (half of 198mm)
            doc.line(locDividerX, locSecY, locDividerX, locSecY + locSecH);
            doc.line(startX, locSecY + locSecH, startX + cardWidth, locSecY + locSecH);

            // Left: SOURCE WAREHOUSE / LOCATION
            doc.setFillColor(248, 250, 252);
            doc.rect(startX, locSecY, 99, 4.5, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('SOURCE WAREHOUSE / DISPATCH LOCATION', startX + 3, locSecY + 3.2);

            const fromWhName = String(data.from_warehouse_name || (data.from_warehouse_id ? `Warehouse #${data.from_warehouse_id}` : 'Main Warehouse'));
            const fromWhCode = data.from_warehouse_code ? ` [${data.from_warehouse_code}]` : '';
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`${fromWhName}${fromWhCode}`, startX + 3, locSecY + 8.5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.5);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            const fromLocDesc = String(data.from_warehouse_location || data.supplier_address || 'Internal Warehouse Storage');
            doc.text(`Location: ${fromLocDesc}`, startX + 3, locSecY + 12.2, { maxWidth: 93 });

            const createdByStr = String(data.created_by_name || data.prepared_by || (data.created_by ? `User #${data.created_by}` : 'Warehouse Staff'));
            doc.text(`Dispatched By: ${createdByStr}`, startX + 3, locSecY + 15.8, { maxWidth: 93 });

            // Right: DESTINATION WAREHOUSE / LOCATION
            doc.setFillColor(248, 250, 252);
            doc.rect(locDividerX, locSecY, 99, 4.5, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DESTINATION WAREHOUSE / RECEIVING LOCATION', locDividerX + 3, locSecY + 3.2);

            const toWhName = String(data.to_warehouse_name || (data.to_warehouse_id ? `Warehouse #${data.to_warehouse_id}` : 'Destination Warehouse'));
            const toWhCode = data.to_warehouse_code ? ` [${data.to_warehouse_code}]` : '';
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`${toWhName}${toWhCode}`, locDividerX + 3, locSecY + 8.5);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.5);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            const toLocDesc = String(data.to_warehouse_location || data.customer_address || 'Target Storage Area');
            doc.text(`Location: ${toLocDesc}`, locDividerX + 3, locSecY + 12.2, { maxWidth: 93 });

            const receivedByStr = String(data.received_by_name || data.receiver_name || 'Pending Destination Sign-off');
            doc.text(`Receiving Staff: ${receivedByStr}`, locDividerX + 3, locSecY + 15.8, { maxWidth: 93 });

            // ── LOGISTICS & VEHICLE METADATA STRIP (Height = 6.5mm) ─────────
            const logSecY = locSecY + locSecH; // Y = 48mm
            const logSecH = 6.5;
            doc.setFillColor(headerLightBlue[0], headerLightBlue[1], headerLightBlue[2]);
            doc.rect(startX, logSecY, cardWidth, logSecH, 'F');
            doc.line(startX, logSecY + logSecH, startX + cardWidth, logSecY + logSecH);

            doc.setFontSize(6.8);
            // Lorry No
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('LORRY NO:', startX + 3, logSecY + 4.3);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.lorry_number || data.vehicle_number || '-'), startX + 18, logSecY + 4.3);

            // Lorry Size
            if (data.lorry_size) {
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
                doc.text(`(${data.lorry_size})`, startX + 38, logSecY + 4.3);
            }

            // Driver
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DRIVER:', startX + 58, logSecY + 4.3);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.driver_name || '-'), startX + 70, logSecY + 4.3, { maxWidth: 35 });

            // Transfer Purpose / Remarks
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('REMARKS / REASON:', startX + 110, logSecY + 4.3);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(String(data.remarks || 'Stock relocation / replenishment'), startX + 138, logSecY + 4.3, { maxWidth: 56 });

            // ── TABLE GRID SECTION (Height = 51.5mm) ─────────────────────────
            // Table Header: 6.5mm, 8 Rows: 45mm (5.625mm each)
            const tableTopY = logSecY + logSecH; // Y = 54.5mm
            const tableHeaderH = 6.5;
            const numGridRows = 8;
            const gridRowH = 5.625;
            const tableBodyH = numGridRows * gridRowH; // 45mm
            const tableBottomY = tableTopY + tableHeaderH + tableBodyH; // Y = 106mm

            // Column Widths (Sum = 198mm)
            const cNoW = 8;
            const cStockW = 24;
            const cDescW = 60;
            const cFromLocW = 26;
            const cToLocW = 26;
            const cUomW = 12;
            const cQtyW = 20;
            const cRemarksW = 22;

            const cNoX = startX;
            const cStockX = cNoX + cNoW;
            const cDescX = cStockX + cStockW;
            const cFromLocX = cDescX + cDescW;
            const cToLocX = cFromLocX + cFromLocW;
            const cUomX = cToLocX + cToLocW;
            const cQtyX = cUomX + cUomW;
            const cRemarksX = cQtyX + cQtyW;

            // Header Background & Line
            doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.rect(startX, tableTopY, cardWidth, tableHeaderH, 'F');
            doc.line(startX, tableTopY + tableHeaderH, startX + cardWidth, tableTopY + tableHeaderH);

            // Table Header Text
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(255, 255, 255);
            const hMidY = tableTopY + 4.5;

            doc.text('NO', cNoX + cNoW / 2, hMidY, { align: 'center' });
            doc.text('STOCK NO', cStockX + cStockW / 2, hMidY, { align: 'center' });
            doc.text('DESCRIPTION OF GOODS', cDescX + 3, hMidY);
            doc.text('FROM LOCATION', cFromLocX + cFromLocW / 2, hMidY, { align: 'center' });
            doc.text('TO LOCATION', cToLocX + cToLocW / 2, hMidY, { align: 'center' });
            doc.text('U/M', cUomX + cUomW / 2, hMidY, { align: 'center' });
            doc.text('TRANSFER QTY', cQtyX + cQtyW - 2, hMidY, { align: 'right' });
            doc.text('REMARKS', cRemarksX + cRemarksW / 2, hMidY, { align: 'center' });

            // Vertical divider lines through header & body
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.2);
            [cStockX, cDescX, cFromLocX, cToLocX, cUomX, cQtyX, cRemarksX].forEach((x) => {
                doc.line(x, tableTopY, x, tableBottomY);
            });

            // Table Body Background Watermark
            doc.saveGraphicsState();
            try {
                (doc as any).setGState(new (doc as any).GState({ opacity: 0.035 }));
                doc.setFontSize(36);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text('VIS ERP - STOCK TRANSFER', startX + cardWidth / 2, tableTopY + tableHeaderH + tableBodyH / 2, { align: 'center', angle: 12 });
            } catch (_) { }
            doc.restoreGraphicsState();

            // Horizontal grid lines
            for (let i = 1; i <= numGridRows; i++) {
                const lineY = tableTopY + tableHeaderH + i * gridRowH;
                doc.setDrawColor(226, 232, 240);
                doc.setLineWidth(0.15);
                doc.line(startX, lineY, startX + cardWidth, lineY);
            }

            // Populate page items
            for (let i = 0; i < numGridRows; i++) {
                const item = pageItems[i];
                const rowTopY = tableTopY + tableHeaderH + i * gridRowH;
                const ry = rowTopY + 3.8;
                const itemGlobalIdx = pageIdx * itemsPerPage + i + 1;

                if (item) {
                    const tracking = extractItemTracking(item);

                    // Row #
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.2);
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                    doc.text(String(itemGlobalIdx), cNoX + cNoW / 2, ry, { align: 'center' });

                    // Stock No
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.2);
                    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                    doc.text(String(item.stock_number || item.stock_no || item.item_code || '-'), cStockX + cStockW / 2, ry, { align: 'center', maxWidth: cStockW - 2 });

                    // Description of Goods (with lot/batch subtext if tracked)
                    const descStr = String(item.item_name || item.description || item.item_id || 'Item');
                    if (tracking.primaryLot || item.batch_number || item.lot_number) {
                        const batchNum = tracking.primaryLot || item.batch_number || item.lot_number;
                        const truncDesc = descStr.length > 34 ? descStr.substring(0, 32) + '..' : descStr;
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(6.8);
                        doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                        doc.text(truncDesc, cDescX + 2, rowTopY + 2.5);

                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(5.2);
                        doc.setTextColor(109, 40, 217);
                        doc.text(`Batch/Lot: ${batchNum}`, cDescX + 2, rowTopY + 4.8);
                    } else {
                        const truncDesc = descStr.length > 38 ? descStr.substring(0, 36) + '..' : descStr;
                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(7.2);
                        doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                        doc.text(truncDesc, cDescX + 2, ry);
                    }

                    // From Location / Bin
                    const fromLoc = String(item.from_location_code || item.from_location_name || data.from_warehouse_code || data.from_warehouse_name || '-');
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(6.8);
                    doc.setTextColor(slateText[0], slateText[1], slateText[2]);
                    doc.text(fromLoc, cFromLocX + cFromLocW / 2, ry, { align: 'center', maxWidth: cFromLocW - 2 });

                    // To Location / Bin
                    const toLoc = String(item.to_location_code || item.to_location_name || data.to_warehouse_code || data.to_warehouse_name || '-');
                    doc.text(toLoc, cToLocX + cToLocW / 2, ry, { align: 'center', maxWidth: cToLocW - 2 });

                    // U/M
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7.2);
                    doc.text(String(item.uom || item.unit || 'Kg'), cUomX + cUomW / 2, ry, { align: 'center' });

                    // Transfer Qty
                    const qtyVal = Number(item.quantity ?? item.ordered_qty ?? 0);
                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(7.8);
                    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                    doc.text(qtyVal.toLocaleString(), cQtyX + cQtyW - 2, ry, { align: 'right' });

                    // Remarks / Condition
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(6.2);
                    doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
                    const itemRemarks = String(item.remarks || item.serial_number || 'Good Condition');
                    doc.text(itemRemarks, cRemarksX + cRemarksW / 2, ry, { align: 'center', maxWidth: cRemarksW - 2 });
                }
            }

            // ── SUMMARY ROW (Height = 6mm) ───────────────────────────────────
            const summaryY = tableBottomY; // Y = 106mm
            const summaryH = 6;
            doc.setFillColor(248, 250, 252);
            doc.rect(startX, summaryY, cardWidth, summaryH, 'F');
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.3);
            doc.line(startX, summaryY, startX + cardWidth, summaryY);
            doc.line(startX, summaryY + summaryH, startX + cardWidth, summaryY + summaryH);

            // Total calculations
            const totalQtyAll = items.reduce((sum: number, it: any) => sum + (Number(it.quantity ?? it.ordered_qty ?? 0) || 0), 0);
            const totalPageQty = pageItems.reduce((sum: number, it: any) => sum + (Number(it.quantity ?? it.ordered_qty ?? 0) || 0), 0);

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text(`TOTAL ITEMS: ${items.length}`, startX + 3, summaryY + 4.2);

            if (totalPages > 1) {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
                doc.text(`(Page Qty: ${totalPageQty.toLocaleString()})`, startX + 45, summaryY + 4.2);
            }

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.5);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('TOTAL TRANSFER QUANTITY:', cQtyX - 4, summaryY + 4.2, { align: 'right' });

            doc.setFontSize(8.5);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`${totalQtyAll.toLocaleString()} ${items[0]?.uom || ''}`, cQtyX + cQtyW - 2, summaryY + 4.2, { align: 'right' });

            // ── FOOTER SIGNATURES SECTION (Height = 24mm) ───────────────────
            const footerY = summaryY + summaryH; // Y = 112mm
            const footerH = cardHeight - (footerY - startY); // 136 - 106 = 24mm (ends at Y = 142mm)
            const sigColW = cardWidth / 4; // 198 / 4 = 49.5mm each

            // Vertical dividers for the 4 signature columns
            [1, 2, 3].forEach((colIdx) => {
                doc.line(startX + colIdx * sigColW, footerY, startX + colIdx * sigColW, footerY + footerH);
            });

            // Column 1: DISPATCHED BY (Source Storekeeper)
            const col1X = startX;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('DISPATCHED BY (SOURCE)', col1X + 3, footerY + 4.2);
            drawDottedLine(doc, col1X + 3, footerY + 12.5, col1X + sigColW - 3);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`Name: ${createdByStr}`, col1X + 3, footerY + 16.5, { maxWidth: sigColW - 6 });
            doc.text(`Date: ${dateStr}`, col1X + 3, footerY + 20.2);

            // Column 2: TRANSPORTED BY (Driver / Carrier)
            const col2X = startX + sigColW;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('TRANSPORTED BY (DRIVER)', col2X + 3, footerY + 4.2);
            drawDottedLine(doc, col2X + 3, footerY + 12.5, col2X + sigColW - 3);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`Driver: ${data.driver_name || '-'}`, col2X + 3, footerY + 16.5, { maxWidth: sigColW - 6 });
            doc.text(`Vehicle: ${data.lorry_number || data.vehicle_number || '-'}`, col2X + 3, footerY + 20.2, { maxWidth: sigColW - 6 });

            // Column 3: RECEIVED BY (Destination Storekeeper)
            const col3X = startX + sigColW * 2;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('RECEIVED BY (DESTINATION)', col3X + 3, footerY + 4.2);
            drawDottedLine(doc, col3X + 3, footerY + 12.5, col3X + sigColW - 3);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text(`Name: ${receivedByStr}`, col3X + 3, footerY + 16.5, { maxWidth: sigColW - 6 });
            doc.text('Date: ____________________', col3X + 3, footerY + 20.2);

            // Column 4: AUTHORIZED BY (Warehouse Manager)
            const col4X = startX + sigColW * 3;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7);
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('AUTHORIZED IN-CHARGE', col4X + 3, footerY + 4.2);
            drawDottedLine(doc, col4X + 3, footerY + 12.5, col4X + sigColW - 3);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(6.2);
            doc.setTextColor(slateText[0], slateText[1], slateText[2]);
            doc.text('Approval Signature & Seal', col4X + 3, footerY + 16.5);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(statusInfo.color[0], statusInfo.color[1], statusInfo.color[2]);
            doc.text(`[ ${statusInfo.text} ]`, col4X + 3, footerY + 20.2, { maxWidth: sigColW - 6 });

            // ── OUTSIDE CARD FOOTER ──────────────────────────────────────────
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(5.8);
            doc.setTextColor(mutedText[0], mutedText[1], mutedText[2]);
            doc.text('VIS ERP SYSTEM • Quality Management ISO 9001: 2015 • Hotline: +94-773732310 • sales@vis-erp.lk', startX + 2, startY + cardHeight + 3.8);
            doc.text(`Page ${pageIdx + 1} of ${totalPages}`, startX + cardWidth - 2, startY + cardHeight + 3.8, { align: 'right' });
        }
    };

    const generateModernFormat = async (doc: jsPDF, data: any, isDark: boolean = false) => {

        const pageWidth = doc.internal.pageSize.getWidth();
        const startX = 14;
        let currentY = 15;

        // Colors
        const primaryBlue: [number, number, number] = [29, 78, 216];
        const headerLightBlue: [number, number, number] = [219, 234, 254];

        // Logo & Company Header
        try {
            const logoUrl = '/IT_logo.png';
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', startX, 10, 24, 24);
            }
        } catch (e) { }

        // Company Details (Center)
        doc.setFontSize(24);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VIS ERP SYSTEM", pageWidth / 2, 20, { align: 'center' });

        const showQr = docType !== 'Invoice';
        const isoVatX = showQr ? pageWidth - 42 : pageWidth - 14;

        // ISO & VAT (Top right)
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("ISO 9001: 2015", isoVatX, 16, { align: "right" });
        doc.text("VAT NO: 174022291 - 7000", isoVatX, 21, { align: "right" });

        // DATE and DOCUMENT NO Row values resolved early for QR
        const docNum = data.grn_number || data.invoice_number || data.do_number || data.bo_number || data.return_number || data.rn_number || data.credit_note_no || data.dn_number || data.adjustment_number || data.transfer_number || data.sales_order_number || 'N/A';
        const rawDocDate = data.grn_date || data.invoice_date || data.do_date || data.bo_date || data.return_date || data.rn_date || data.credit_note_date || data.dn_date || data.date || data.transfer_date || data.so_date || data.created_at;
        const docDate = formatDate(rawDocDate) || 'N/A';
        const purchaserName = data.customer_name || 'N/A';
        const displayGrandTotal = Number(data.grand_total || 0) > 0 ? Number(data.grand_total) : (data.items || []).reduce((s: number, i: any) => s + Number(i.total || i.total_price || 0), 0);

        // Generate and Add QR Code for non-invoice documents
        if (showQr) {
            try {
                let qrText = `DOCUMENT: ${docType}\n`;
                qrText += `NUMBER: ${docNum}\n`;
                qrText += `DATE: ${docDate}\n`;
                if (purchaserName) qrText += `CUSTOMER: ${purchaserName}\n`;
                if (displayGrandTotal !== undefined) qrText += `TOTAL: ${displayGrandTotal.toFixed(2)}\n`;
                qrText += `SYSTEM: VIS ERP SYSTEM`;

                const qrDataUrl = await QRCode.toDataURL(qrText, {
                    width: 200,
                    margin: 1,
                    color: {
                        dark: '#000000',
                        light: '#ffffff'
                    }
                });

                doc.addImage(qrDataUrl, 'PNG', pageWidth - 38, 8, 24, 24);
            } catch (e) {
                console.error("QR Generation Error", e);
            }
        }

        // Watermark
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
        doc.setFontSize(60);
        doc.setTextColor(200, 200, 200);
        doc.text("VIS ERP", pageWidth / 2, doc.internal.pageSize.getHeight() / 2, { align: 'center', angle: 45 });
        doc.restoreGraphicsState();

        currentY = 35;

        // DATE and DOCUMENT NO Row
        const docNumLabel = {
            'GRN': 'GRN NO',
            'Invoice': 'INVOICE NO',
            'Proforma Invoice': 'PROFORMA NO',
            'Delivery Order': 'DO NO',
            'Balance Order': 'BO NO',
            'Material Return': 'RETURN NO',
            'Return Note': 'RETURN NOTE NO',
            'Credit Note': 'CREDIT NOTE NO',
            'Dispatch Note': 'DN NO',
            'Stock Adjustment': 'ADJUSTMENT NO',
            'Stock Transfer': 'TRANSFER NO',
            'Stock Location Change': 'TRANSFER NO',
            'Sales Order': 'SO NO'
        }[docType] || 'DOCUMENT NO';

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, currentY, pageWidth - 28, 10);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 10);

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text(`DATE : ${docDate}`, startX + 2, currentY + 6);
        doc.text(`${docNumLabel} : ${docNum}`, pageWidth / 2 + 2, currentY + 6);

        currentY += 10;

        // Details Boxes (Supplier and Purchaser)
        const detailsHeight = 40;
        doc.rect(startX, currentY, pageWidth - 28, detailsHeight);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + detailsHeight);

        // Determine Left and Right details based on docType
        let leftDetails: any = {};
        let rightDetails: any = {};
        let leftTitle = "";
        let rightTitle = "";

        // Default Company Info
        const companyInfo = {
            tin: "174022291",
            name: "VIS ERP SYSTEM",
            address: "Main Street, Colombo, Sri Lanka",
            email: "info@vis-erp.lk",
            tel: "011 2345678"
        };

        if (docType === 'GRN' || docType === 'Stock Transfer' || docType === 'Stock Adjustment') {
            leftTitle = docType === 'GRN' ? "Supplier's Details" : "Source Details";
            leftDetails = {
                tin: data.supplier_tin || data.from_warehouse_tin || '174022291',
                name: data.supplier_name || data.from_warehouse_name || data.warehouse_name || 'N/A',
                address: data.supplier_address || companyInfo.address,
                email: data.supplier_email || companyInfo.email,
                tel: data.supplier_tel || companyInfo.tel
            };

            rightTitle = docType === 'GRN' ? "Warehouse Details" : "Destination Details";
            rightDetails = {
                tin: companyInfo.tin,
                name: data.warehouse_name || companyInfo.name,
                address: companyInfo.address,
                email: companyInfo.email,
                tel: companyInfo.tel
            };
        } else {
            leftTitle = "Supplier's Details";
            leftDetails = companyInfo;

            rightTitle = "Purchaser's Details";
            rightDetails = {
                tin: data.customer_tin || data.purchaser_tin || 'N/A',
                name: data.customer_name || 'N/A',
                address: data.customer_address || 'N/A',
                email: data.customer_email || 'N/A',
                tel: data.customer_tel || 'N/A'
            };
        }

        const drawDetailSection = (title: string, details: Record<string, string | undefined>, x: number, y: number) => {
            doc.setFontSize(8.5);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text(title, x + (pageWidth / 2 - startX) / 2, y + 4, { align: 'center' });

            const drawRow = (label: string, value: string | undefined, rowY: number) => {
                doc.setFont("helvetica", "bold");
                doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
                doc.text(label, x + 2, rowY);

                doc.setFont("helvetica", "normal");
                doc.setTextColor(30, 41, 59);
                const valLines = doc.splitTextToSize(`: ${value || 'N/A'}`, (pageWidth / 2 - startX) - 16);
                doc.text(valLines, x + 15, rowY);
                return rowY + (valLines.length * 4);
            };

            let nextY = y + 9;
            nextY = drawRow("TIN", details.tin, nextY);
            nextY = drawRow("Name", details.name, nextY);
            drawRow("Address", details.address, nextY);

            const emailTelY = y + detailsHeight - 8;
            drawRow("Email", details.email, emailTelY);
            drawRow("Tel No", details.tel, emailTelY + 5);
        };

        drawDetailSection(leftTitle, leftDetails, startX, currentY);
        drawDetailSection(rightTitle, rightDetails, pageWidth / 2, currentY);

        currentY += detailsHeight;

        // Delivery / Transport Info Row
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 8);
        doc.setFont("helvetica", "bold");
        if (docType === 'Stock Transfer') {
            const lorryStr = [data.lorry_number && `Lorry: ${data.lorry_number}`, data.lorry_size && `(${data.lorry_size})`].filter(Boolean).join(' ') || 'Lorry: -';
            const driverBatchStr = [data.driver_name && `Driver: ${data.driver_name}`, data.batch_number && `Batch: ${data.batch_number}`].filter(Boolean).join('  |  ') || 'Transport: Standard';
            doc.text(lorryStr, startX + 2, currentY + 5);
            doc.text(driverBatchStr, pageWidth / 2 + 2, currentY + 5);
        } else {
            const deliveryDateStr = formatDate(data.date_of_delivery || data.delivery_date || data.grn_date || data.invoice_date);
            doc.text(`Date of Delivery : ${deliveryDateStr}`, startX + 2, currentY + 5);
            doc.text(`Place of Supply : ${data.place_of_supply || 'N/A'}`, pageWidth / 2 + 2, currentY + 5);
        }

        currentY += 8;

        // Additional Information
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.text(`Additional Information if any : ${data.remarks || ''}`, startX + 2, currentY + 5);

        currentY += 10;

        // Table
        const tableColumn = docType === 'GRN' 
            ? ["Ref.", "Description of Goods", "U/M", "Received Qty", "Unit Rate", "Item Amount", "Item Dis.%", "Amount"]
            : ["Ref.", "Description of Goods", "U/M", "Order Qty", "Unit Rate", "Item Amount", "Item Dis.%", "Amount"];

        const tableRows = data.items?.map((item: any) => {
            const qty = Number(item.quantity ?? item.received_qty ?? item.ordered_qty ?? 0);
            const unitPrice = Number(item.unit_price ?? item.price ?? 0);
            const itemAmount = qty * unitPrice;
            const netAmount = Number(item.total_price ?? item.total ?? itemAmount);

            return [
                item.stock_number || '-',
                item.item_name || item.description || item.item_id || '-',
                item.uom || '-',
                Math.round(qty).toString(),
                unitPrice > 0 ? unitPrice.toFixed(2) : '-',
                itemAmount > 0 ? itemAmount.toFixed(2) : '-',
                item.discount_percentage ? Number(item.discount_percentage).toFixed(2) : '0.00',
                netAmount > 0 ? netAmount.toFixed(2) : '-'
            ];
        }) || [];

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: currentY,
            theme: 'grid',
            headStyles: {
                fillColor: headerLightBlue,
                textColor: primaryBlue,
                fontStyle: 'bold',
                lineColor: primaryBlue,
                lineWidth: 0.1,
                halign: 'center'
            },
            styles: {
                fontSize: 8,
                cellPadding: 2,
                textColor: [30, 41, 59],
                fillColor: [255, 255, 255],
                lineColor: primaryBlue,
                lineWidth: 0.1
            },
            columnStyles: {
                0: { cellWidth: 15 },
                1: { cellWidth: 'auto' },
                2: { cellWidth: 15, halign: 'center' },
                3: { cellWidth: 15, halign: 'right' },
                4: { cellWidth: 20, halign: 'right' },
                5: { cellWidth: 22, halign: 'right' },
                6: { cellWidth: 18, halign: 'right' },
                7: { cellWidth: 22, halign: 'right' }
            },
            margin: { left: startX, right: 14 }
        });

        currentY = (doc as any).lastAutoTable.finalY;

        // ── FOOTER SECTION ──────────────────────────────────────────────────
        // Calculate grand total from data (use saved value or compute from items)
        const savedGrandTotal = Number(data.grand_total || 0);
        const computedSubTotal = (data.items || []).reduce((s: number, i: any) => s + Number(i.total || i.total_price || 0), 0);
        const footerGrandTotal = savedGrandTotal > 0 ? savedGrandTotal : computedSubTotal;

        const footerStartY = Math.max(currentY + 5, doc.internal.pageSize.getHeight() - 65);
        const footerWidth = pageWidth - 28;

        // Outer footer box
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, footerStartY, footerWidth, 40);

        // ── ROW 1 : Cheques notice ──────────────────────────────────────────
        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(150, 150, 0);
        doc.text(
            `CHEQUES TO BE DRAWN IN FAVOUR OF "VIS ERP SYSTEM" AND CROSSED "A/C PAYEE" ONLY.`,
            startX + 2, footerStartY + 5
        );

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.line(startX, footerStartY + 7, pageWidth - 14, footerStartY + 7);

        // ── ROW 2 : Amount in Words (left) + Grand Total box (right) ────────
        // Grand Total box dimensions (right side, like Janatha sample)
        const gtBoxW = 72;
        const gtBoxH = 10;
        const gtBoxX = startX + footerWidth - gtBoxW;
        const gtBoxY = footerStartY + 8;

        // Grand Total label cell (blue background)
        const gtLabelW = 40;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(gtBoxX, gtBoxY, gtLabelW, gtBoxH, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Grand Total", gtBoxX + gtLabelW / 2, gtBoxY + 6.5, { align: 'center' });

        // Grand Total value cell (white background, blue border)
        const gtValueW = gtBoxW - gtLabelW;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(gtBoxX + gtLabelW, gtBoxY, gtValueW, gtBoxH, 'FD');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text(
            footerGrandTotal.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            gtBoxX + gtLabelW + gtValueW - 2,
            gtBoxY + 6.5,
            { align: 'right' }
        );

        // Amount in words (left of grand total row)
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        const amtWords = data.amount_in_words || '';
        const amtLines = doc.splitTextToSize(`AMOUNT IN WORDS: ${amtWords}`, gtBoxX - startX - 4);
        doc.text(amtLines, startX + 2, footerStartY + 13);

        // ── ROW 3 : Mode of Payment (left) ──────────────────────────────────
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(50, 50, 50);
        doc.text(`MODE OF PAYMENT: ${data.payment_mode || 'Credit'}`, startX + 2, footerStartY + 22);

        // Horizontal separator before bottom strip
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.line(startX, footerStartY + 28, pageWidth - 14, footerStartY + 28);

        // ── ROW 4 : User/Time | Sales Code | Approved By ────────────────────
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        doc.text(
            `USER ID & TIME: ${data.creator_name || data.created_by_name || data.created_by_username || (data.created_by && data.created_by !== 0 ? `User #${data.created_by}` : 'System')} ${new Date().toLocaleString()}`,
            startX + 2, footerStartY + 33
        );
        doc.text(`SALES CODE: ${formatSalesPerson(data.salesperson_emp_no || data.sales_code, data.salesperson_name || data.salesman_code)}`, startX + 72, footerStartY + 33);

        // Approved By signature (right-aligned)
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(40, 40, 40);
        doc.text("Approved by", pageWidth - 18, footerStartY + 38, { align: "right" });
        doc.setDrawColor(100, 100, 100);
        doc.setLineWidth(0.3);
        doc.line(pageWidth - 44, footerStartY + 35, pageWidth - 16, footerStartY + 35);

        // Bottom contact bar
        const bottomY = doc.internal.pageSize.getHeight() - 10;
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(1.5);
        doc.line(startX, bottomY - 5, pageWidth - 14, bottomY - 5);

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("+94-773732310", 40, bottomY);
        doc.text("+94-773732310", 110, bottomY);
        doc.text("sales@vis-erp.lk", 170, bottomY);
    };

    const handleEmail = async () => {
        setSendingEmail(true);
        try {
            const doc = await generatePDF(false);
            if (!doc) return;
            const pdfBase64 = doc.output('datauristring');

            let emailEndpoint = '';
            if (docType === 'Invoice') emailEndpoint = `/api/sales/invoices/${docId}/email`;
            else if (docType === 'Proforma Invoice') emailEndpoint = `/api/sales/proforma-invoices/${docId}/email`;
            else if (docType === 'Sales Order') emailEndpoint = `/api/sales/sales-orders/${docId}/email`;
            else if (docType === 'Delivery Order') emailEndpoint = `/api/sales/delivery-orders/${docId}/email`;
            else if (docType === 'Balance Order') emailEndpoint = `/api/sales/balance-orders/${docId}/email`;
            else if (docType === 'Credit Note') emailEndpoint = `/api/sales/credit-notes/${docId}/email`;

            if (!emailEndpoint) {
                toast.error("Email not yet implemented for this document type");
                return;
            }

            const res = await authenticatedFetch(emailEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pdfBase64 })
            });

            const result = await res.json().catch(() => ({}));
            if (res.ok && (result.ok !== false && result.success !== false)) {
                toast.success(result.message || "Email sent successfully!");
            } else {
                throw new Error(result.message || "Failed to send email");
            }
        } catch (err: any) {
            toast.error(err.message || "Error sending email");
        } finally {
            setSendingEmail(false);
        }
    };

    if (!isOpen) return null;

    const getStatusDisplay = (type: string, statusVal: any) => {
        let text = 'UNKNOWN';
        let colorClass = 'bg-gray-500/10 text-gray-500';

        if (type === 'GRN') {
            const normalized = String(statusVal).toLowerCase();
            if (statusVal === 1 || normalized === '1' || normalized === 'pending' || normalized === 'draft') {
                text = 'PENDING';
                colorClass = 'bg-yellow-500/10 text-yellow-500';
            } else if (statusVal === 2 || normalized === '2' || normalized === 'partial delivered' || normalized === 'partial_delivered') {
                text = 'PARTIAL DELIVERED';
                colorClass = 'bg-blue-500/10 text-blue-500';
            } else if (statusVal === 3 || normalized === '3' || normalized === 'delivered' || normalized === 'approved') {
                text = 'DELIVERED';
                colorClass = 'bg-green-500/10 text-green-500';
            } else {
                text = String(statusVal).toUpperCase();
            }
        } else if (type === 'Proforma Invoice') {
            const normalized = String(statusVal || 'Draft').toLowerCase();
            if (normalized === 'converted') {
                text = 'CONVERTED';
                colorClass = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
            } else if (normalized === 'sent') {
                text = 'SENT';
                colorClass = 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
            } else if (normalized === 'cancelled') {
                text = 'CANCELLED';
                colorClass = 'bg-red-500/10 text-red-600 dark:text-red-400';
            } else {
                text = 'DRAFT';
                colorClass = 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
            }
        } else {
            // Default for others
            if (statusVal === 1) {
                text = 'ACTIVE';
                colorClass = 'bg-green-500/10 text-green-500';
            } else {
                text = 'PENDING';
                colorClass = 'bg-yellow-500/10 text-yellow-500';
            }
        }

        return { text, colorClass };
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className={`w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl flex flex-col ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white'}`}>
                {/* Header */}
                <div className={`flex justify-between items-center p-6 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                    <div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h2 className={`text-xl font-bold ${theme.headingText}`}>{docType} Viewer</h2>
                            {docType === 'Invoice' && data && (() => {
                                const statusCalc = calculateInvoiceStatus(data);
                                return (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {statusCalc.isCancelled ? (
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-red-600 text-white">
                                                Cancelled
                                            </span>
                                        ) : (
                                            <>
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusCalc.fulfillment.colorClass}`}>
                                                    {statusCalc.fulfillment.label}
                                                </span>
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${statusCalc.payment.colorClass}`}>
                                                    {statusCalc.payment.status === 'Outstanding'
                                                        ? `Outstanding: ${formatCurrency(statusCalc.payment.outstandingAmount)}`
                                                        : statusCalc.payment.label}
                                                </span>
                                            </>
                                        )}
                                        {statusCalc.tags.filter(t => t.key !== 'CANCELLED').map(tag => (
                                            <span key={tag.key} className={`px-2 py-0.5 rounded text-[11px] font-bold ${tag.colorClass}`} title={tag.subtext}>
                                                🏷️ {tag.label}{tag.subtext ? ` (${tag.subtext})` : ''}
                                            </span>
                                        ))}
                                    </div>
                                );
                            })()}
                        </div>
                        <p className={`text-sm ${theme.textSecondary}`}>
                            {docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change' ? 'View, Print, or Download this document.' : 'View, Download, or Email this document.'}
                        </p>
                    </div>
                    <button onClick={onClose} className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors`}>
                        <FiX size={24} className={theme.textPrimary} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto p-8 custom-scrollbar">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    ) : data ? (
                        docType === 'GRN' ? (
                            <div className="border border-slate-300 rounded-xl p-6 bg-white text-slate-950 space-y-6 shadow-md">
                                {/* Top Header Card */}
                                <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                                    <div className="flex items-center gap-3">
                                        <img src="/IT_logo.png" alt="Logo" className="w-10 h-10 object-contain" />
                                        <div>
                                            <h1 className="text-2xl font-black text-blue-700 tracking-wide">VIS ERP</h1>
                                            <p className="text-xs font-black text-slate-800 uppercase tracking-wider">GOODS RECEIVED NOTE</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="border border-slate-300 bg-slate-50 px-4 py-2 rounded-xl text-right shadow-sm">
                                            <span className="text-[11px] text-slate-600 font-black block uppercase tracking-wider">DOC NO</span>
                                            <span className="text-base font-black text-slate-950">{data.grn_number || data.id || 'C 1177'}</span>
                                        </div>
                                        <div className="border border-slate-300 bg-slate-50 px-4 py-2 rounded-xl text-right shadow-sm">
                                            <span className="text-[11px] text-slate-600 font-black block uppercase tracking-wider">LOC / WAREHOUSE</span>
                                            <span className="text-base font-black text-slate-950">{data.warehouse_code || data.warehouse_name || data.location || '1177'}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Metadata Grid */}
                                <div className="grid grid-cols-3 gap-5 text-sm border border-slate-300 rounded-xl p-5 bg-slate-50/80 shadow-sm">
                                    <div>
                                        <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">SUPPLIER</p>
                                        <p className="font-bold text-base text-slate-950 mt-0.5">{data.supplier_name || (data.supplier_id ? `Supplier #${data.supplier_id}` : 'International Industries')}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">ARRIVED DATE</p>
                                        <p className="font-bold text-base text-slate-950 mt-0.5">{formatDate(data.arrived_date || data.grn_date || data.created_at)}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">DOCUMENT DATE</p>
                                        <p className="font-bold text-base text-slate-950 mt-0.5">{formatDate(data.document_date || data.grn_date || data.created_at)}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">IMP NO / REF</p>
                                        <p className="font-bold text-base text-slate-950 mt-0.5">{data.imp_no || data.po_number || data.lc_number || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">NO. OF CONTAINERS</p>
                                        <p className="font-bold text-base text-slate-950 mt-0.5">{data.no_of_containers || data.containers || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[11px] font-black text-slate-600 uppercase tracking-wider">STATUS</p>
                                        <div className="mt-0.5">
                                            {(() => {
                                                const { text, colorClass } = getStatusDisplay('GRN', data.status);
                                                return <span className={`inline-block px-3 py-1 rounded-full text-xs font-black tracking-wider ${colorClass}`}>{text}</span>;
                                            })()}
                                        </div>
                                    </div>
                                </div>

                                {/* Table */}
                                <div className="overflow-x-auto border border-slate-300 rounded-xl shadow-sm bg-white">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-slate-100 border-b border-slate-300 text-slate-900 font-black text-xs uppercase tracking-wider">
                                            <tr>
                                                <th className="px-3 py-2.5 text-center border-r border-slate-300 w-10">NO</th>
                                                <th className="px-3 py-2.5 border-r border-slate-300">Stock No</th>
                                                <th className="px-3 py-2.5 border-r border-slate-300">Description</th>
                                                <th className="px-3 py-2.5 text-center border-r border-slate-300">U/M</th>
                                                <th className="px-3 py-2.5 text-right border-r border-slate-300">Unit Wt</th>
                                                <th className="px-3 py-2.5 text-right border-r border-slate-300">Ord Qty</th>
                                                <th className="px-3 py-2.5 text-right border-r border-slate-300">Rec Qty</th>
                                                <th className="px-3 py-2.5 text-right border-r border-slate-300">Rec Wt</th>
                                                <th className="px-3 py-2.5 text-center">Remarks</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200 bg-white text-slate-950">
                                            {data.items?.map((item: any, idx: number) => {
                                                const tr = extractItemTracking(item);
                                                return (
                                                    <tr key={idx} className="hover:bg-slate-50">
                                                        <td className="px-3 py-2.5 text-center font-black border-r border-slate-200 text-slate-950">{idx + 1}</td>
                                                        <td className="px-3 py-2.5 font-mono font-bold text-xs border-r border-slate-200 text-slate-900">{item.stock_number || item.stock_no || item.item_code || '-'}</td>
                                                        <td className="px-3 py-2.5 font-bold border-r border-slate-200 text-slate-950">
                                                            <div>{item.item_name || item.description || item.item_id}</div>
                                                            {tr.lotNumbers.length > 0 && (
                                                                <div className="flex items-center gap-1.5 mt-1">
                                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                                                        Lot: {tr.lotNumbers.join(', ')}
                                                                    </span>
                                                                    {item.expiry_date && (
                                                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                                                            Exp: {formatDate(item.expiry_date)}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-center font-bold border-r border-slate-200 text-slate-900">{item.uom || 'Bar'}</td>
                                                        <td className="px-3 py-2.5 text-right font-semibold border-r border-slate-200 text-slate-900">{item.unit_weight ?? '-'}</td>
                                                        <td className="px-3 py-2.5 text-right font-bold border-r border-slate-200 text-slate-950">{item.ordered_qty ?? item.quantity}</td>
                                                        <td className="px-3 py-2.5 text-right font-black text-blue-700 border-r border-slate-200">{item.received_qty ?? item.quantity}</td>
                                                        <td className="px-3 py-2.5 text-right font-semibold border-r border-slate-200 text-slate-900">{item.rec_weight ?? '-'}</td>
                                                        <td className="px-3 py-2.5 text-center text-xs font-semibold text-slate-700">
                                                            {tr.serialNumbers.length > 0 ? (
                                                                <div className="flex flex-col items-center gap-0.5">
                                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                                                                        {tr.serialNumbers.length} Serial{tr.serialNumbers.length > 1 ? 's' : ''}
                                                                    </span>
                                                                    <span className="text-[10px] text-purple-600 font-medium">See Spec Below</span>
                                                                </div>
                                                            ) : item.remarks ? (
                                                                item.remarks
                                                            ) : tr.primaryLot ? (
                                                                <span className="text-[11px] font-mono font-bold text-blue-600">Lot: {tr.primaryLot}</span>
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Total Received Weight Bar */}
                                <div className="flex justify-between items-center px-5 py-3 bg-blue-50/80 rounded-xl border border-blue-200 shadow-sm">
                                    <span className="font-black text-xs uppercase tracking-wider text-slate-900">TOTAL REC WEIGHT</span>
                                    <span className="font-black text-base text-blue-700">
                                        {data.items?.reduce((s: number, i: any) => s + (Number(i.rec_weight ?? i.total_weight) || 0), 0) > 0
                                            ? data.items.reduce((s: number, i: any) => s + (Number(i.rec_weight ?? i.total_weight) || 0), 0).toFixed(2)
                                            : (data.total_rec_weight || '-')}
                                    </span>
                                </div>

                                {/* Lot & Serial Number Tracking Specification Section */}
                                {(() => {
                                    const tracked = (data.items || []).map((item: any, idx: number) => ({
                                        ...item,
                                        _tracking: extractItemTracking(item),
                                        _originalIndex: idx + 1
                                    })).filter((item: any) => item._tracking.hasTracking);

                                    if (tracked.length === 0) return null;

                                    return (
                                        <div className="border border-indigo-200 rounded-xl bg-gradient-to-br from-indigo-50/60 to-slate-50 p-5 space-y-4 shadow-sm">
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 pb-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-600 text-white text-xs font-black shadow-sm">
                                                        #
                                                    </span>
                                                    <div>
                                                        <h3 className="font-bold text-sm text-slate-900">Lot & Serial Number Tracking Specification</h3>
                                                        <p className="text-xs text-slate-500">Allocated lot numbers, batch quantities, and serialized items for this GRN</p>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-bold text-indigo-700 bg-indigo-100/90 px-3 py-1 rounded-full border border-indigo-200">
                                                    📄 Detailed on Annexure Sheet (Page 2)
                                                </span>
                                            </div>

                                            <div className="space-y-4">
                                                {tracked.map((tItem: any, idx: number) => {
                                                    const tr = tItem._tracking;
                                                    return (
                                                        <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                                                        Item #{tItem._originalIndex}
                                                                    </span>
                                                                    <span className="font-bold text-slate-900 text-sm">
                                                                        {tItem.item_name || tItem.description}
                                                                    </span>
                                                                    {tItem.stock_number && (
                                                                        <span className="text-xs text-slate-500 font-mono">
                                                                            ({tItem.stock_number})
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="text-xs font-semibold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
                                                                    Received: <strong className="text-slate-900">{tItem.received_qty ?? tItem.quantity}</strong> {tItem.uom || ''}
                                                                </span>
                                                            </div>

                                                            <div className="space-y-3">
                                                                {tr.batches.map((batch: any, bIdx: number) => (
                                                                    <div key={bIdx} className="bg-slate-50/70 border border-slate-200/80 rounded-lg p-3 space-y-2">
                                                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                                <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">Lot / Batch:</span>
                                                                                <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                                                                    {batch.batch_number}
                                                                                </span>
                                                                                {batch.expiry_date && (
                                                                                    <span className="text-slate-500">
                                                                                        Exp: <strong className="text-slate-700">{formatDate(batch.expiry_date)}</strong>
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <div className="flex items-center gap-3">
                                                                                <span className="text-slate-600">
                                                                                    Batch Qty: <strong className="text-slate-900">{batch.quantity}</strong>
                                                                                </span>
                                                                                <span className="text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                                                                                    {batch.serials.length} Serial Numbers
                                                                                </span>
                                                                            </div>
                                                                        </div>

                                                                        {batch.serials.length > 0 && (
                                                                            <div className="pt-1">
                                                                                <div className="flex items-center justify-between mb-1.5">
                                                                                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Serial Numbers List:</span>
                                                                                    <button
                                                                                        onClick={() => {
                                                                                            navigator.clipboard.writeText(batch.serials.join('\n'));
                                                                                            toast.success(`Copied ${batch.serials.length} serial numbers to clipboard!`);
                                                                                        }}
                                                                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                                                                                    >
                                                                                        <FiCopy size={12} /> Copy Serials
                                                                                    </button>
                                                                                </div>
                                                                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-48 overflow-y-auto p-2 bg-white rounded-md border border-slate-200 custom-scrollbar">
                                                                                    {batch.serials.map((sn: string, sIdx: number) => (
                                                                                        <div key={sIdx} className="flex items-center gap-1.5 font-mono text-[11px] px-2 py-1 rounded bg-slate-50 border border-slate-200 text-slate-800">
                                                                                            <span className="text-[10px] text-slate-400 font-sans">#{sIdx + 1}</span>
                                                                                            <span className="font-bold truncate" title={sn}>{sn}</span>
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        ) : (
                            <div className={`space-y-8 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                {/* Document Header */}
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <h1 className="text-3xl font-black text-blue-600">VIS ERP</h1>
                                        <p className="text-sm font-bold">Document Sequence Module</p>
                                    </div>
                                    <div className="text-right">
                                        <h2 className="text-xl font-bold uppercase">{docType}</h2>
                                        <p className="text-sm"># {data.proforma_number || data.sales_order_number || data.invoice_number || data.do_number || data.bo_number || data.return_number || data.credit_note_no || data.dn_number || data.grn_number || data.adjustment_number || data.transfer_number}</p>
                                        <p className="text-sm">Date: {formatDate(data.proforma_date || data.so_date || data.invoice_date || data.do_date || data.bo_date || data.return_date || data.credit_note_date || data.dn_date || data.grn_date || data.date || data.transfer_date || data.created_at)}</p>
                                        {docType === 'Proforma Invoice' && data.valid_until && (
                                            <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Valid Until: {formatDate(data.valid_until)}</p>
                                        )}
                                    </div>
                                </div>

                                {/* Option A: Invoice Status & Lifecycle Intelligence Bar */}
                                {docType === 'Invoice' && data && (() => {
                                    const statusCalc = calculateInvoiceStatus(data);
                                    return (
                                        <div className={`p-4 rounded-xl border transition-all ${
                                            isDark ? 'bg-gray-800/60 border-gray-700/60' : 'bg-slate-50 border-slate-200'
                                        }`}>
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200 dark:border-gray-700">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-xs font-black uppercase tracking-wider text-gray-500">Invoice Status:</span>
                                                    {statusCalc.isCancelled ? (
                                                        <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-600 text-white">
                                                            Cancelled
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wide ${statusCalc.fulfillment.colorClass}`}>
                                                                {statusCalc.fulfillment.label} ({statusCalc.fulfillment.deliveredQty} / {statusCalc.fulfillment.totalQty} Delivered)
                                                            </span>
                                                            <span className={`px-3 py-1 rounded-full text-xs font-black tracking-wide ${statusCalc.payment.colorClass}`}>
                                                                {statusCalc.payment.status === 'Outstanding' 
                                                                    ? `Outstanding: ${formatCurrency(statusCalc.payment.outstandingAmount)}` 
                                                                    : statusCalc.payment.label}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                                {statusCalc.tags.length > 0 && (
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        {statusCalc.tags.filter(t => t.key !== 'CANCELLED').map(tag => (
                                                            <span key={tag.key} className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${tag.colorClass}`}>
                                                                🏷️ {tag.label} {tag.subtext ? `• ${tag.subtext}` : ''}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Linked Document Summary Grid */}
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs">
                                                <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-white border-slate-200'}`}>
                                                    <span className="text-gray-400 font-semibold block text-[10px] uppercase">Delivery Progress</span>
                                                    <div className="flex justify-between items-baseline mt-1">
                                                        <span className="font-bold text-sm">{statusCalc.fulfillment.deliveredQty} / {statusCalc.fulfillment.totalQty}</span>
                                                        <span className="text-[11px] font-semibold text-blue-500">{statusCalc.fulfillment.percentage}%</span>
                                                    </div>
                                                    <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                                                        <div className="bg-blue-500 h-full rounded-full transition-all" style={{ width: `${statusCalc.fulfillment.percentage}%` }}></div>
                                                    </div>
                                                </div>

                                                <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-white border-slate-200'}`}>
                                                    <span className="text-gray-400 font-semibold block text-[10px] uppercase">Payment Balance</span>
                                                    <div className="mt-1 font-bold text-sm">
                                                        {formatCurrency(statusCalc.payment.outstandingAmount)}
                                                    </div>
                                                    <span className="text-[10px] text-gray-500 block mt-0.5">Paid: {formatCurrency(statusCalc.payment.totalPaid)}</span>
                                                </div>

                                                <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-white border-slate-200'}`}>
                                                    <span className="text-gray-400 font-semibold block text-[10px] uppercase">Balance Orders (B/O)</span>
                                                    <div className="mt-1 font-bold text-xs">
                                                        {data.balance_orders && data.balance_orders.length > 0 ? (
                                                            data.balance_orders.map((bo: any) => (
                                                                <span key={bo.id} className="block text-amber-500 font-semibold">
                                                                    {bo.bo_number} ({bo.status || 'Pending'})
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-gray-400 font-normal">No active B/O</span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-gray-900/50 border-gray-700' : 'bg-white border-slate-200'}`}>
                                                    <span className="text-gray-400 font-semibold block text-[10px] uppercase">Returns & Credits</span>
                                                    <div className="mt-1 font-bold text-xs space-y-1">
                                                        {data.credit_notes && data.credit_notes.length > 0 && data.credit_notes.map((cn: any) => (
                                                            <span key={cn.id} className="block text-indigo-500 font-semibold">
                                                                CN: {cn.credit_note_no} ({formatCurrency(cn.grand_total)})
                                                            </span>
                                                        ))}
                                                        {data.material_returns && data.material_returns.length > 0 && data.material_returns.map((mr: any) => (
                                                            <span key={mr.id} className="block text-orange-500 font-semibold">
                                                                MRS: {mr.return_number} {mr.remarks ? `(${mr.remarks})` : ''}
                                                            </span>
                                                        ))}
                                                        {(!data.credit_notes || data.credit_notes.length === 0) && (!data.material_returns || data.material_returns.length === 0) && (
                                                            <span className="text-gray-400 font-normal">None recorded</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()}

                                <hr className={isDark ? 'border-gray-800' : 'border-gray-100'} />

                                {/* Main Details */}
                                <div className="grid grid-cols-2 gap-8">
                                    <div>
                                        <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">
                                            {docType === 'Stock Transfer' ? 'Source Warehouse' : docType === 'Dispatch Note' ? 'Dispatched To / Sales Person' : docType === 'Return Note' ? 'Returned By / Sales Person' : 'Customer / Partner Details'}
                                        </p>
                                        <p className="text-lg font-bold text-blue-500">
                                            {docType === 'Stock Transfer'
                                                ? (data.from_warehouse_name || (data.from_warehouse_id ? `Warehouse #${data.from_warehouse_id}` : 'Source Warehouse'))
                                                : (docType === 'Dispatch Note' || docType === 'Return Note')
                                                ? (data.employee_name || 'N/A')
                                                : (data.customer_name || (data.customer_id ? `Customer #${data.customer_id}` : 'System Document'))}
                                        </p>
                                        {(docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change') ? (
                                            <>
                                                {data.to_warehouse_name && (
                                                    <p className="text-sm font-semibold mt-1 text-slate-800 dark:text-slate-200">
                                                        Destination: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{data.to_warehouse_name} {data.to_warehouse_code ? `(${data.to_warehouse_code})` : ''}</strong>
                                                    </p>
                                                )}
                                                {data.to_warehouse_location && <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Destination Address: {data.to_warehouse_location}</p>}
                                                {data.from_warehouse_location && <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Source Address: {data.from_warehouse_location}</p>}
                                                {data.remarks && <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Remarks: {data.remarks}</p>}
                                            </>
                                        ) : docType === 'Dispatch Note' ? (
                                            <>
                                                {data.employee_phone && <p className="text-sm font-medium">Contact: {data.employee_phone}</p>}
                                                {data.warehouse_name && <p className="text-sm font-medium">Origin Warehouse: <strong>{data.warehouse_name} {data.warehouse_code ? `(${data.warehouse_code})` : ''}</strong></p>}
                                                {data.remarks && <p className="text-sm font-medium">Remarks: {data.remarks}</p>}
                                            </>
                                        ) : docType === 'Return Note' ? (
                                            <>
                                                {(data.employee_tel || data.employee_phone) && <p className="text-sm font-medium">Contact: {data.employee_tel || data.employee_phone}</p>}
                                                {data.dispatch_note_number && <p className="text-sm font-medium">Ref Dispatch Note: <strong className="text-blue-600 dark:text-blue-400">{data.dispatch_note_number}</strong></p>}
                                                {data.warehouse_name && <p className="text-sm font-medium">Returned To Warehouse: <strong>{data.warehouse_name} {data.warehouse_code ? `(${data.warehouse_code})` : ''}</strong></p>}
                                                {data.remarks && <p className="text-sm font-medium">Reason: {data.remarks}</p>}
                                            </>
                                        ) : (
                                            <>
                                                {data.customer_address && <p className="text-sm">Address: {data.customer_address}</p>}
                                                {data.customer_email && <p className="text-sm">Email: {data.customer_email}</p>}
                                                {data.customer_tel && <p className="text-sm">Tel: {data.customer_tel}</p>}
                                                {data.remarks && <p className="text-sm">Remarks: {data.remarks}</p>}
                                            </>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Status / Delivery Details</p>
                                        {docType === 'Invoice' ? (() => {
                                            const statusCalc = calculateInvoiceStatus(data);
                                            return (
                                                <div className="flex flex-col items-end gap-1.5">
                                                    {statusCalc.isCancelled ? (
                                                        <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-600 text-white">
                                                            Cancelled
                                                        </span>
                                                    ) : (
                                                        <>
                                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusCalc.fulfillment.colorClass}`}>
                                                                {statusCalc.fulfillment.label}
                                                            </span>
                                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusCalc.payment.colorClass}`}>
                                                                {statusCalc.payment.status === 'Outstanding'
                                                                    ? `Outstanding: ${formatCurrency(statusCalc.payment.outstandingAmount)}`
                                                                    : statusCalc.payment.label}
                                                            </span>
                                                        </>
                                                    )}
                                                    {statusCalc.tags.filter(t => t.key !== 'CANCELLED').length > 0 && (
                                                        <div className="flex flex-wrap justify-end gap-1 mt-1">
                                                            {statusCalc.tags.filter(t => t.key !== 'CANCELLED').map(t => (
                                                                <span key={t.key} className={`px-2 py-0.5 rounded text-[10px] font-bold ${t.colorClass}`}>
                                                                    {t.label}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })() : (() => {
                                            const { text, colorClass } = getStatusDisplay(docType, data.status);
                                            return (
                                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${colorClass}`}>
                                                    {text}
                                                </span>
                                            );
                                        })()}
                                        {(docType === 'Invoice' || docType === 'Proforma Invoice') && (data.salesperson_emp_no || data.sales_code || data.salesperson_name || data.salesman_code) && (
                                            <p className="text-sm mt-2 font-medium">
                                                Sales Code: <strong className="font-mono text-blue-600 dark:text-blue-400">{formatSalesPerson(data.salesperson_emp_no || data.sales_code, data.salesperson_name || data.salesman_code)}</strong>
                                            </p>
                                        )}
                                        {(data.warehouse_name || data.warehouse_code) && (
                                            <p className="text-sm mt-2 font-medium">Warehouse: <strong>{data.warehouse_name ? `${data.warehouse_name}${data.warehouse_code ? ` (${data.warehouse_code})` : ''}` : data.warehouse_code}</strong></p>
                                        )}
                                        {data.invoice_number && docType === 'Sales Order' && <p className="text-sm mt-1 font-medium">Ref Invoice: <strong>{data.invoice_number}</strong></p>}
                                        {docType === 'Proforma Invoice' && data.converted_invoice_number && (
                                            <p className="text-sm mt-1 font-medium text-emerald-600 dark:text-emerald-400">Converted Invoice: <strong>{data.converted_invoice_number}</strong></p>
                                        )}
                                        {(data.lorry_number || data.vehicle_number) && (
                                            <p className="text-sm font-bold text-blue-600">
                                                {docType === 'Stock Transfer' ? 'Lorry No:' : 'Vehicle No:'} <strong>{data.lorry_number || data.vehicle_number}</strong>
                                            </p>
                                        )}
                                        {data.lorry_size && <p className="text-sm">Lorry Size: <strong>{data.lorry_size}</strong></p>}
                                        {data.driver_name && <p className="text-sm">Driver: <strong>{data.driver_name}</strong></p>}
                                        {data.batch_number && <p className="text-sm">Batch No: <strong className="font-mono text-purple-600 dark:text-purple-400">{data.batch_number}</strong></p>}
                                        {(data.nic_no || data.receiver_nic) && <p className="text-sm">Driver/Receiver NIC: <strong>{data.nic_no || data.receiver_nic}</strong></p>}
                                        {data.receiver_name && <p className="text-sm">Receiver: {data.receiver_name}</p>}
                                        {data.delivery_place && <p className="text-sm">Place of Delivery: {data.delivery_place}</p>}
                                        {data.delivery_address && <p className="text-sm">Delivery Address: {data.delivery_address}</p>}
                                        {data.delivery_date && <p className="text-sm">Delivery Date: {formatDate(data.delivery_date)}</p>}
                                    </div>
                                </div>

                                {/* Items Table */}
                                <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                                    <table className="w-full text-left">
                                        <thead className={isDark ? 'bg-gray-800 text-slate-200 border-b border-gray-700' : 'bg-slate-100 text-slate-800 border-b border-slate-200'}>
                                            <tr>
                                                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Item Name</th>
                                                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Stock No</th>
                                                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider">
                                                    {(docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change') ? 'From -> To Location' : 'Location / Warehouse'}
                                                </th>
                                                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-right">
                                                    {String(docType) === 'Sales Order' ? 'Order Qty' : String(docType) === 'Delivery Order' ? 'Delivered Qty' : String(docType) === 'GRN' ? 'Rcv Qty' : (docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change') ? 'Transfer Qty' : docType === 'Dispatch Note' ? 'Dispatched Qty' : docType === 'Return Note' ? 'Returned Qty' : 'Qty'}
                                                </th>
                                                <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-right">Unit</th>
                                                {docType !== 'Stock Transfer' && (docType as any) !== 'Stock Location Change' && docType !== 'Dispatch Note' && docType !== 'Return Note' && data.items?.[0]?.price !== undefined && <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-right">Price</th>}
                                                {docType !== 'Stock Transfer' && (docType as any) !== 'Stock Location Change' && docType !== 'Dispatch Note' && docType !== 'Return Note' && data.items?.[0]?.total !== undefined && <th className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-right">Total</th>}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                            {data.items?.map((item: any, idx: number) => {
                                                const isTransferDoc = docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change';
                                                const whDetail = isTransferDoc
                                                    ? `${item.from_location_code || item.from_location_name || data.from_warehouse_name || 'From WH'} -> ${item.to_location_code || item.to_location_name || data.to_warehouse_name || 'To WH'}`
                                                    : (item.warehouse_name || item.warehouse_code || item.location_name || item.location_code || data.warehouse_name || data.warehouse_code || data.location || '-');
                                                const qtyVal = item.quantity ?? item.ordered_qty ?? item.ordered_quantity;
                                                return (
                                                    <tr key={idx} className={isDark ? 'hover:bg-gray-800/40' : 'hover:bg-slate-50/80'}>
                                                        <td className="px-4 py-3 text-sm">
                                                            <div className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{item.item_name || item.description || item.item_id}</div>
                                                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                                                                {(item.batch_number || item.lot_number) && (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-900 border border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800">
                                                                        Batch: {item.batch_number || item.lot_number}
                                                                    </span>
                                                                )}
                                                                {item.serial_number && (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                                                                        S/N: {item.serial_number}
                                                                    </span>
                                                                )}
                                                                {item.part_number && (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 dark:bg-slate-800 dark:text-slate-200">
                                                                        Part: {item.part_number}
                                                                    </span>
                                                                )}
                                                                {item.model && (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300">
                                                                        Model: {item.model}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm">
                                                            <span className="inline-block font-mono font-bold text-xs px-2.5 py-1 rounded bg-blue-100 text-blue-900 border border-blue-300 dark:bg-blue-950/70 dark:text-blue-300 dark:border-blue-700 shadow-xs">
                                                                {item.stock_number || item.stock_no || item.item_code || '-'}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm">
                                                            {isTransferDoc ? (
                                                                <div className="flex items-center gap-1.5 flex-wrap text-xs">
                                                                    <span className={`font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 ${isDark ? 'text-slate-200' : 'text-slate-900'} border border-slate-200 dark:border-slate-700`}>
                                                                        {item.from_location_code || item.from_location_name || data.from_warehouse_name || 'Source'}
                                                                    </span>
                                                                    <span className="text-blue-600 dark:text-blue-400 font-black">➔</span>
                                                                    <span className="font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                                                        {item.to_location_code || item.to_location_name || data.to_warehouse_name || 'Destination'}
                                                                    </span>
                                                                </div>
                                                            ) : (
                                                                <span className={`font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{whDetail}</span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-sm text-right font-black text-blue-700 dark:text-blue-400">
                                                            {Number.isFinite(Number(qtyVal)) ? Math.round(Number(qtyVal)).toLocaleString() : (qtyVal ?? '-')}
                                                        </td>
                                                        <td className={`px-4 py-3 text-sm text-right font-bold ${isDark ? 'text-slate-300' : 'text-slate-800'}`}>
                                                            {item.uom || item.unit || '-'}
                                                        </td>
                                                        {!isTransferDoc && docType !== 'Dispatch Note' && docType !== 'Return Note' && item.price !== undefined && <td className="px-4 py-3 text-sm text-right">{Number(item.price).toFixed(2)}</td>}
                                                        {!isTransferDoc && docType !== 'Dispatch Note' && docType !== 'Return Note' && item.total !== undefined && <td className="px-4 py-3 text-sm text-right font-bold">{Number(item.total).toFixed(2)}</td>}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Totals / Stock Movement Summary */}
                                {(docType === 'Stock Transfer' || (docType as any) === 'Stock Location Change' || docType === 'Dispatch Note' || docType === 'Return Note') ? (
                                    <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isDark ? 'bg-gray-800/80 border-gray-700 text-gray-200' : 'bg-slate-50 border-slate-300 text-slate-900 shadow-xs'}`}>
                                        <div className="flex items-center gap-8 flex-wrap">
                                            <div>
                                                <span className={`text-xs uppercase font-bold block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Line Items</span>
                                                <span className={`text-xl font-black block mt-0.5 ${isDark ? 'text-white' : 'text-slate-950'}`}>{data.items?.length || 0} Items</span>
                                            </div>
                                            <div>
                                                <span className={`text-xs uppercase font-bold block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    {docType === 'Dispatch Note' ? 'Total Dispatched Qty' : docType === 'Return Note' ? 'Total Returned Qty' : 'Total Quantity Moved'}
                                                </span>
                                                <span className="text-xl font-black text-blue-700 dark:text-blue-400 block mt-0.5">
                                                    {(data.items || []).reduce((sum: number, it: any) => sum + (Number(it.quantity ?? it.ordered_qty ?? 0) || 0), 0).toLocaleString()} {data.items?.[0]?.uom || 'Units'}
                                                </span>
                                            </div>
                                            {docType === 'Return Note' && data.dispatch_note_number && (
                                                 <div>
                                                     <span className={`text-xs uppercase font-bold block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Ref Dispatch Note</span>
                                                     <span className="text-base font-mono font-black text-blue-600 dark:text-blue-400 block mt-0.5">{data.dispatch_note_number}</span>
                                                 </div>
                                            )}
                                            {data.batch_number && (
                                                 <div>
                                                     <span className={`text-xs uppercase font-bold block ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Batch Ref</span>
                                                     <span className="text-base font-mono font-black text-purple-800 dark:text-purple-400 block mt-0.5">{data.batch_number}</span>
                                                 </div>
                                            )}
                                        </div>
                                        <div className="text-right text-xs space-y-1">
                                            <span className="inline-block px-2.5 py-1 rounded bg-blue-100 text-blue-900 font-bold text-xs border border-blue-300">Format: A5 Landscape</span>
                                            <p className={`font-bold ${isDark ? 'text-slate-400' : 'text-slate-700'}`}>
                                                {docType === 'Dispatch Note' ? 'Includes warehouse dispatch, verification & recipient sign-off' : docType === 'Return Note' ? 'Includes return verification, QC check & store restock sign-off' : 'Includes dispatch, carrier & destination sign-off blocks'}
                                            </p>
                                        </div>
                                    </div>
                                ) : (() => {
                                    const calcSubTotal = data.sub_total !== undefined && data.sub_total !== null
                                        ? Number(data.sub_total)
                                        : (data.items || []).reduce((s: number, i: any) => s + (Number(i.sales_value) || (Number(i.quantity || 0) * Number(i.price || 0))), 0);
                                    const calcVat = data.vat_amount !== undefined && data.vat_amount !== null
                                        ? Number(data.vat_amount)
                                        : (data.items || []).reduce((s: number, i: any) => s + (Number(i.vat) || ((Number(i.sales_value) || (Number(i.quantity || 0) * Number(i.price || 0))) * 0.18)), 0);
                                    const calcGrandTotal = Number(data.grand_total) > 0
                                        ? Number(data.grand_total)
                                        : (calcSubTotal + calcVat);

                                    if (!calcGrandTotal && !calcSubTotal && !data.grand_total) return null;

                                    return (
                                        <div className="flex justify-end pt-4">
                                            <div className="w-72 space-y-2">
                                                {calcSubTotal > 0 && (
                                                    <div className="flex justify-between text-sm">
                                                        <span>Subtotal (Excluding VAT):</span>
                                                        <span className="font-medium">{calcSubTotal.toFixed(2)}</span>
                                                    </div>
                                                )}
                                                {(data.include_vat !== 0 && data.include_vat !== false && calcVat > 0) && (
                                                    <div className="flex justify-between text-sm">
                                                        <span>VAT (18%):</span>
                                                        <span className="font-medium">{calcVat.toFixed(2)}</span>
                                                    </div>
                                                )}
                                                {calcSubTotal > 0 && calcVat > 0 && (
                                                    <div className="flex justify-between text-sm font-semibold border-t pt-1">
                                                        <span>Net Total:</span>
                                                        <span>{(calcSubTotal + calcVat).toFixed(2)}</span>
                                                    </div>
                                                )}
                                                {data.discount > 0 && (
                                                    <div className="flex justify-between text-sm text-red-500">
                                                        <span>Discount:</span>
                                                        <span>-{Number(data.discount).toFixed(2)}</span>
                                                    </div>
                                                )}
                                                {data.applied_taxes?.map((tax: any, idx: number) => (
                                                    <div key={idx} className="flex justify-between text-sm">
                                                        <span>{tax.tax_name} ({tax.tax_rate}%):</span>
                                                        <span className="font-medium">{Number(tax.tax_amount).toFixed(2)}</span>
                                                    </div>
                                                ))}
                                                {calcGrandTotal > 0 && (
                                                    <div className="flex justify-between text-xl font-black text-blue-600 border-t pt-2">
                                                        <span>GRAND TOTAL</span>
                                                        <span>{calcGrandTotal.toFixed(2)}</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        )
                    ) : (
                        <div className="text-center py-12 text-gray-500">Document data unavailable.</div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className={`p-6 border-t flex items-center justify-end gap-3 ${isDark ? 'border-gray-800 bg-gray-900/50' : 'bg-gray-50'}`}>
                    {(docType === 'Invoice' || docType === 'Delivery Order' || docType === 'Credit Note' || docType === 'Sales Order' || docType === 'Dispatch Note' || docType === 'Return Note') && (
                        <select
                            value={printFormat}
                            onChange={(e) => setPrintFormat(e.target.value as 'design' | 'preprinted' | 'dotmatrix')}
                            className={`px-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-300 text-gray-700'}`}
                        >
                            {docType === 'Dispatch Note' ? (
                                <>
                                    <option value="design">Design Dispatch Note (A5 Landscape)</option>
                                    <option value="dotmatrix">Dot-Matrix Dispatch Note (Plain Portrait)</option>
                                </>
                            ) : docType === 'Return Note' ? (
                                <>
                                    <option value="design">Design Return Note (A5 Landscape)</option>
                                    <option value="dotmatrix">Dot-Matrix Return Note (Plain Portrait)</option>
                                </>
                            ) : docType !== 'Sales Order' ? (
                                <>
                                    <option value="design">
                                        {docType === 'Invoice' ? 'Design Invoice (A4)' : docType === 'Delivery Order' ? 'Design DO (A5 Landscape)' : 'Design Credit Note (A5 Landscape)'}
                                    </option>
                                    <option value="preprinted">
                                        {docType === 'Invoice' ? 'Pre-printed Invoice (Letter)' : docType === 'Delivery Order' ? 'Pre-printed DO (Custom)' : 'Pre-printed Credit Note (Custom)'}
                                    </option>
                                    <option value="dotmatrix">
                                        {docType === 'Invoice' ? 'Dot-Matrix Invoice (Letter Plain)' : docType === 'Delivery Order' ? 'Dot-Matrix DO (Custom Plain)' : 'Dot-Matrix Credit Note (Custom Plain)'}
                                    </option>
                                </>
                            ) : (
                                <option value="dotmatrix">Dot-Matrix Sales Order (Plain Letter)</option>
                            )}
                        </select>
                    )}
                    {(docType === 'Sales Order' || docType === 'Delivery Order') && (
                        <button
                            onClick={() => setEditLogisticsOpen(true)}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 text-white text-sm font-bold hover:bg-slate-900 transition-all shadow-lg shadow-slate-900/20 active:scale-95"
                        >
                            <FiTruck /> {docType === 'Delivery Order' ? 'Edit DO & Items' : 'Edit Logistics'}
                        </button>
                    )}
                    <button
                        onClick={handleDirectPrint}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 text-white text-sm font-bold hover:bg-slate-900 transition-all shadow-lg shadow-slate-900/20 active:scale-95"
                    >
                        <FiPrinter /> Print Document
                    </button>
                    <button
                        onClick={() => generatePDF()}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-500/20 active:scale-95"
                    >
                        <FiDownload /> Download PDF
                    </button>
                    {docType !== 'Stock Transfer' && (docType as any) !== 'Stock Location Change' && (
                        <button
                            onClick={handleEmail}
                            disabled={sendingEmail}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-50"
                        >
                            <FiMail /> {sendingEmail ? 'Sending...' : (docType === 'GRN' ? 'Email to Supplier' : 'Email to Customer')}
                        </button>
                    )}
                </div>
            </div>

            <EditLogisticsModal
                isOpen={editLogisticsOpen}
                onClose={() => setEditLogisticsOpen(false)}
                onSuccess={() => fetchDocument()}
                docType={docType as 'Sales Order' | 'Delivery Order'}
                docId={docId}
                initialData={data}
            />

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { 
                    background: ${isDark ? '#334155' : '#e2e8f0'}; 
                    border-radius: 10px; 
                }
            `}</style>
        </div>
    );
}


import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiPlus, FiTrash2, FiArrowLeft, FiX, FiCheck } from 'react-icons/fi';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import DocumentViewerModal from '@/components/DocumentViewerModal';
import { addStandardHeader } from '@/utils/pdfHeader';
import numberToWords from '@/utils/AmountInWords';

import { useAuth } from '@/contexts/AuthContext';
import QRCode from 'qrcode';

interface InvoiceItem {
    id?: number; // local temp id or db id
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
    price: number;
    discount_percentage: number;
    discount_amount: number;
    total: number;
}

const MEASURING_UNITS = ["Pcs", "Nos", "Kg", "Grams", "Box", "Packet", "Meter", "Feet", "Ltr", "Ml", "Each", "Set"];

const InvoiceCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const requestId = searchParams.get('requestId');
    const doIdParam = searchParams.get('do_id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [billTypes, setBillTypes] = useState<any[]>([]);
    const [viewerOpen, setViewerOpen] = useState(false);
    const [savedInvoiceId, setSavedInvoiceId] = useState<number | string | null>(null);
    const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);

    const [availableTaxes, setAvailableTaxes] = useState<any[]>([]);
    const [showTypeModal, setShowTypeModal] = useState(!editId); // Show only for new invoices

    // Form State
    const [formData, setFormData] = useState({
        customer_id: '' as string | number,
        invoice_date: new Date().toISOString().split('T')[0],
        invoice_number: '', // Backend handles this
        do_id: '' as string | number,
        dispatch_note_id: '' as string | number,
        ref_number: '',
        po_number: '',
        payment_terms: '',
        bill_type_id: '',
        status: 1,
        invoice_type: '' as 'Tax Invoice' | 'Non-Tax Invoice' | '',
        include_vat: true,
        discount_amount: 0,
        discount_percentage: 0,
        payment_mode: '',
        place_of_supply: '',
        date_of_delivery: '',
        purchaser_tin: '',
        supplier_tin: '174022291',
        amount_in_words: '',
        user_id_time: '',   // Admin-editable USER ID & TIME
        sales_code: '',     // Admin-editable Sales Code
        // Fields populated from backend when loading an existing invoice
        customer_name: '',
        customer_tin: '',
        customer_address: '',
        customer_email: '',
        customer_tel: '',
        remarks: '',
        creator_name: '',
    });

    const [appliedTaxes, setAppliedTaxes] = useState<any[]>([]);

    const [items, setItems] = useState<InvoiceItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 }
    ]);

    const [dispatchNotes, setDispatchNotes] = useState<any[]>([]);
    const [deliveryOrders, setDeliveryOrders] = useState<any[]>([]);


    // Load Masters
    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [custRes, stockRes, billRes, taxRes, dnRes, doRes] = await Promise.all([
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/sales/bill-types'),
                    authenticatedFetch('/api/master/tax-creations'),
                    authenticatedFetch('/api/sales/dispatch-notes'),
                    authenticatedFetch('/api/sales/delivery-orders')
                ]);


                if (custRes.ok) {
                    const data = await custRes.json();
                    setCustomers(Array.isArray(data) ? data : data.data || []);
                }
                if (stockRes.ok) {
                    const data = await stockRes.json();
                    setStockItems(Array.isArray(data) ? data : data.data || []);
                }
                if (billRes.ok) {
                    const data = await billRes.json();
                    setBillTypes(Array.isArray(data) ? data : data.data || []);
                }
                if (taxRes.ok) {
                    const data = await taxRes.json();
                    setAvailableTaxes(Array.isArray(data) ? data : data.data || []);
                }
                if (dnRes.ok) {
                    const data = await dnRes.json();
                    setDispatchNotes(Array.isArray(data) ? data : data.data || []);
                }
                if (doRes.ok) {
                    const data = await doRes.json();
                    setDeliveryOrders(Array.isArray(data) ? data : data.data || []);
                }
            } catch (err) {

                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    // Calculations
    const subTotal = items.reduce((sum, item) => sum + (item.total || 0), 0);
    const globalDiscount = formData.discount_amount > 0 ? Number(formData.discount_amount) : (subTotal * (Number(formData.discount_percentage) || 0) / 100);
    const taxableAmount = subTotal - globalDiscount;

    // VAT Logic (18%)
    const vatAmount = formData.include_vat ? (taxableAmount * 0.18) : 0;

    // Custom Taxes Logic
    const totalCustomTaxes = appliedTaxes.reduce((sum, tax) => sum + (taxableAmount * (Number(tax.tax_rate) || 0) / 100), 0);

    const grandTotal = taxableAmount + vatAmount + totalCustomTaxes;

    // Load from Dispatch Note
    const loadDNData = async (dnId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/dispatch-notes/${dnId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    dispatch_note_id: data.id,
                    do_id: '',
                    ref_number: `DN: ${data.dn_number}`
                }));

                const newItems: InvoiceItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    quantity: it.pending_qty,
                    uom: it.uom,
                    price: 0, // Need to fetch price or manual entry
                    discount_percentage: 0,
                    discount_amount: 0,
                    total: 0
                }));
                setItems(newItems);
                toast.success("Loaded items from Dispatch Note");
            }
        } catch (err) {
            toast.error("Failed to load dispatch note items");
        }
    };

    // Load from Delivery Order
    const loadDOData = async (doId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/delivery-orders/${doId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    do_id: data.id,
                    dispatch_note_id: '',
                    ref_number: `DO: ${data.do_number}`,
                    po_number: data.po_number || prev.po_number
                }));

                const newItems: InvoiceItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.item_name,
                    quantity: it.quantity,
                    uom: it.uom,
                    price: it.price || 0,
                    discount_percentage: it.discount_percentage || 0,
                    discount_amount: it.discount_amount || 0,
                    total: it.total || 0
                }));
                setItems(newItems);
                toast.success("Loaded items from Delivery Order");
            }
        } catch (err) {
            toast.error("Failed to load delivery order items");
        }
    };

    // Load from CRM Purchase Request
    const loadRequestData = async (reqId: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/crm/requests/${reqId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    customer_id: data.customer_id || prev.customer_id,
                    ref_number: `PR: ${data.request_number}`,
                    po_number: data.po_number || prev.po_number
                }));

                const newItems: InvoiceItem[] = data.items.map((it: any) => ({
                    item_id: it.item_id,
                    item_name: it.description || it.item_name,
                    quantity: it.quantity,
                    uom: it.uom || 'Pcs',
                    price: it.final_price || it.quoted_price || 0,
                    discount_percentage: 0,
                    discount_amount: 0,
                    total: (it.quantity * (it.final_price || it.quoted_price || 0))
                }));
                setItems(newItems);
                toast.success("Loaded items from Purchase Request");
            }
        } catch (err) {
            toast.error("Failed to load request data");
        }
    };
    const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
                item.price = Number(stockItem.cost_price) || 0;
            }
        } else {
            (item as any)[field] = value;
        }

        const qty = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        const discPct = Number(item.discount_percentage) || 0;

        item.discount_amount = (price * qty * discPct) / 100;
        item.total = (price * qty) - item.discount_amount;

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async (isPost = false) => {
        if (!formData.customer_id) {
            toast.error("Please select a customer");
            return;
        }

        // IRD Validation
        if (formData.invoice_type === 'Tax Invoice') {
            if (!formData.place_of_supply) { toast.error("Place of Supply is mandatory"); return; }
            if (!formData.payment_mode) { toast.error("Payment Mode is mandatory"); return; }
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: items.filter(i => i.item_id),
                applied_taxes: appliedTaxes,
                sub_total: subTotal,
                vat_amount: vatAmount,
                net_total: taxableAmount,
                grand_total: grandTotal,
                discount: globalDiscount,
                amount_in_words: numberToWords(grandTotal), // Generate here too
                category: 1,
                type: 1,
                crm_request_id: requestId
            };

            const url = editId ? `/api/sales/invoices/${editId}` : '/api/sales/invoices';
            const method = editId ? 'PUT' : 'POST';

            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to save");

            toast.success("Invoice Saved Successfully!");

            const newId = editId || resData.id;

            if (isPost && newId) {
                await handlePost(newId);
            } else if (!editId && resData.id) {
                setSavedInvoiceId(resData.id);
                setFormData(prev => ({ ...prev, invoice_number: resData.invoice_number || 'SAVED' }));
                // Redirect to edit mode if newly created so we can post it
                navigate(`/sales/invoices/create?id=${resData.id}`, { replace: true });
            }
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handlePost = async (id: string | number) => {
        if (!window.confirm("Are you sure you want to POST this invoice? \n\nThis action is IRREVERSIBLE. A Posted Tax Invoice is a legal document and cannot be edited or deleted.")) return;

        setLoading(true);
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${id}/post`, {
                method: 'POST'
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to post");

            toast.success("Invoice POSTED Successfully!");

            // Reload to update status
            await loadInvoice(id);

        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const loadInvoice = async (id: string | number) => {
        try {
            const res = await authenticatedFetch(`/api/sales/invoices/${id}`);
            if (res.ok) {
                const data = await res.json();
                setFormData({
                    ...data,
                    invoice_date: data.invoice_date?.slice(0, 10) || '',
                    date_of_delivery: data.date_of_delivery?.slice(0, 10) || '',
                    discount_percentage: Number(data.discount_percentage) || 0,
                    discount_amount: Number(data.discount_amount) || 0,
                });
                if (data.items) {
                    setItems(data.items.map((it: any) => ({
                        ...it,
                        quantity: Number(it.quantity) || 0,
                        price: Number(it.price) || 0,
                        discount_percentage: Number(it.discount_percentage) || 0,
                        discount_amount: Number(it.discount_amount) || 0,
                        total: Number(it.total) || 0
                    })));
                }
                if (data.applied_taxes) setAppliedTaxes(data.applied_taxes);
            }
        } catch (err) {
            toast.error("Failed to load invoice");
        }
    };

    // Initial Load for Edit, Request, or DO
    useEffect(() => {
        if (editId) {
            loadInvoice(editId);
        } else if (requestId) {
            loadRequestData(requestId);
        } else if (doIdParam) {
            loadDOData(doIdParam);
        }
    }, [editId, requestId, doIdParam]);

    const handlePrint = async () => {
        const doc = new jsPDF('p', 'mm', 'a4');
        const cust = customers.find(c => c.id == formData.customer_id);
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

        // ISO & VAT (Top right, shifted left for QR)
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("ISO 9001: 2015", pageWidth - 42, 16, { align: "right" });
        doc.text("VAT NO: 174022291 - 7000", pageWidth - 42, 21, { align: "right" });

        // DATE and DOCUMENT NO Row values resolved early for QR
        const docNum = formData.invoice_number || 'NEW';
        const docNumLabel = 'INVOICE NO';
        const docDate = formData.invoice_date || 'N/A';
        const purchaserName = formData.customer_name || cust?.customer_name || 'N/A';

        // Generate and Add QR Code
        try {
            let qrText = `DOCUMENT: Invoice\n`;
            qrText += `NUMBER: ${docNum}\n`;
            qrText += `DATE: ${docDate}\n`;
            if (purchaserName) qrText += `CUSTOMER: ${purchaserName}\n`;
            if (grandTotal !== undefined) qrText += `TOTAL: ${grandTotal.toFixed(2)}\n`;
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

        // Watermark
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
        doc.setFontSize(60);
        doc.setTextColor(200, 200, 200);
        doc.text("VIS ERP", pageWidth / 2, doc.internal.pageSize.getHeight() / 2, { align: 'center', angle: 45 });
        doc.restoreGraphicsState();

        currentY = 35;

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, currentY, pageWidth - 28, 10);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 10);

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text(`DATE : ${formData.invoice_date || 'N/A'}`, startX + 2, currentY + 6);
        doc.text(`${docNumLabel} : ${docNum}`, pageWidth / 2 + 2, currentY + 6);

        currentY += 10;

        // Details Boxes (Supplier and Purchaser)
        const detailsHeight = 40;
        doc.rect(startX, currentY, pageWidth - 28, detailsHeight);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + detailsHeight);

        // Default Company Info
        const companyInfo = {
            tin: "174022291",
            name: "VIS ERP SYSTEM",
            address: "Main Street, Colombo, Sri Lanka",
            email: "info@vis-erp.lk",
            tel: "011 2345678"
        };

        const leftTitle = "Supplier's Details";
        const leftDetails = { ...companyInfo, tin: formData.supplier_tin || companyInfo.tin };
        
        const rightTitle = "Purchaser's Details";
        const rightDetails = {
            tin: formData.purchaser_tin || formData.customer_tin || cust?.tin_number || '',
            name: formData.customer_name || cust?.customer_name || 'N/A',
            address: formData.customer_address || cust?.address || cust?.customer_address || 'N/A',
            email: formData.customer_email || cust?.email || cust?.customer_email || 'N/A',
            tel: formData.customer_tel || cust?.telephone || cust?.phone || cust?.customer_tel || 'N/A'
        };

        const drawDetailSection = (title: string, details: any, x: number, y: number) => {
            doc.setFontSize(8);
            doc.setFont("helvetica", "bold");
            doc.text(title, x + (pageWidth / 2 - startX) / 2, y + 4, { align: "center" });

            const subY = y + 9;
            const drawRow = (label: string, value: string, rowY: number) => {
                doc.setFont("helvetica", "bold");
                doc.text(label, x + 2, rowY);
                doc.setFont("helvetica", "normal");
                const valLines = doc.splitTextToSize(`: ${value || ''}`, (pageWidth / 2 - startX) - 16);
                doc.text(valLines, x + 15, rowY);
                return rowY + (valLines.length * 4);
            };

            let nextY = subY;
            nextY = drawRow("TIN", details.tin, nextY);
            nextY = drawRow("Name", details.name, nextY);
            nextY = drawRow("Address", details.address, nextY);

            const emailTelY = y + 30;
            drawRow("Email", details.email, emailTelY);
            drawRow("Tel No", details.tel, emailTelY + 5);
        };

        drawDetailSection(leftTitle, leftDetails, startX, currentY);
        drawDetailSection(rightTitle, rightDetails, pageWidth / 2, currentY);

        currentY += detailsHeight;

        // Delivery Info Row
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 8);
        doc.setFont("helvetica", "bold");
        doc.text(`Date of Delivery : ${formData.date_of_delivery || formData.invoice_date || ''}`, startX + 2, currentY + 5);
        doc.text(`Place of Supply : ${formData.place_of_supply || 'N/A'}`, pageWidth / 2 + 2, currentY + 5);

        currentY += 8;

        // Additional Information
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.text(`Additional Information if any : ${formData.remarks || ''}`, startX + 2, currentY + 5);

        currentY += 10;

        // Table
        const tableColumn = ["Ref.", "Description of Goods", "U/M", "Order Qty", "Unit Rate", "Item Amount", "Item Dis.%", "Amount"];
        const tableRows = items.filter(i => i.item_id).map((item: any) => {
            const stockItem = stockItems.find(s => s.id == item.item_id);
            return [
                stockItem?.stock_number || '-',
                item.item_name || item.item_id,
                item.uom || '-',
                item.quantity || '0',
                item.price ? Number(item.price).toFixed(2) : '-',
                (item.price && item.quantity) ? Number(item.price * item.quantity).toFixed(2) : '-',
                item.discount_percentage ? Number(item.discount_percentage).toFixed(2) : '0.00',
                item.total ? Number(item.total).toFixed(2) : '-'
            ];
        });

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
                textColor: [30, 41, 59] as [number, number, number],
                fillColor: [255, 255, 255] as [number, number, number],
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
        doc.text("Grand Total (Rs.)", gtBoxX + gtLabelW / 2, gtBoxY + 6.5, { align: 'center' });

        // Grand Total value cell (white background, blue border)
        const gtValueW = gtBoxW - gtLabelW;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(gtBoxX + gtLabelW, gtBoxY, gtValueW, gtBoxH, 'FD');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text(
            grandTotal.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            gtBoxX + gtLabelW + gtValueW - 2,
            gtBoxY + 6.5,
            { align: 'right' }
        );

        // Amount in words (left of grand total row)
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        const amtWords = numberToWords(grandTotal);
        const amtLines = doc.splitTextToSize(`AMOUNT IN WORDS: ${amtWords}`, gtBoxX - startX - 4);
        doc.text(amtLines, startX + 2, footerStartY + 13);

        // ── ROW 3 : Mode of Payment (left) ──────────────────────────────────
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(50, 50, 50);
        doc.text(`MODE OF PAYMENT: ${formData.payment_mode || 'Credit'}`, startX + 2, footerStartY + 22);

        // Horizontal separator before bottom strip
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.line(startX, footerStartY + 28, pageWidth - 14, footerStartY + 28);

        // ── ROW 4 : User/Time | Sales Code | Approved By ────────────────────
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        doc.text(
            `USER ID & TIME: ${formData.creator_name || formData.user_id_time || user?.name || 'ADMIN'} ${new Date().toLocaleString()}`,
            startX + 2, footerStartY + 33
        );
        doc.text(`SALES CODE: ${formData.sales_code || 'SC-001'}`, startX + 72, footerStartY + 33);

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

        doc.save(`Invoice_${formData.invoice_number || 'new'}.pdf`);

        if (editId) {
            const toastId = toast.loading("Sending invoice email with attachment...");
            try {
                const pdfBase64 = doc.output('datauristring');
                const mailRes = await authenticatedFetch(`/api/sales/invoices/${editId}/email`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ pdfBase64 })
                });
                if (mailRes.ok) toast.success("Email sent successfully", { id: toastId });
                else toast.error("Failed to send email", { id: toastId });
            } catch (error) {
                toast.error("Error sending email", { id: toastId });
            }
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>
                        {formData.invoice_type || 'Create'} Invoice 
                        {formData.invoice_number && <span className="ml-2 opacity-50 font-black">#{formData.invoice_number}</span>}
                    </h1>
                </div>
                <div className="flex gap-2">
                    {formData.status === 1 && (
                        <>
                            <button onClick={() => handleSave(false)} disabled={loading} className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50">
                                <FiSave /> Save Draft
                            </button>
                            <button onClick={() => handleSave(true)} disabled={loading || !editId} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-500/20">
                                <FiCheck /> POST INVOICE
                            </button>
                        </>
                    )}
                    {formData.status > 1 && (
                        <button onClick={handlePrint} className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 shadow-lg shadow-green-500/20">
                            <FiPrinter /> Print / PDF
                        </button>
                    )}
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Source Document (Optional)</label>
                    <div className="flex flex-col gap-2">
                        <select
                            value={String(formData.do_id || '')}
                            onChange={e => e.target.value ? loadDOData(e.target.value) : setFormData({ ...formData, do_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Delivery Order</option>
                            {deliveryOrders.map(d => (
                                <option key={d.id} value={d.id}>{d.do_number} (DO)</option>
                            ))}
                        </select>
                        <select
                            value={String(formData.dispatch_note_id || '')}
                            onChange={e => e.target.value ? loadDNData(e.target.value) : setFormData({ ...formData, dispatch_note_id: '' })}
                            className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Dispatch Note</option>
                            {dispatchNotes.map(dn => (
                                <option key={dn.id} value={dn.id}>{dn.dn_number} (DN)</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                    <select
                        value={String(formData.customer_id || '')}
                        onChange={e => {
                            const custId = e.target.value;
                            const cust = customers.find(c => c.id == custId);
                            setFormData({ 
                                ...formData, 
                                customer_id: custId,
                                purchaser_tin: cust?.tin_number || ''
                            });
                        }}
                        disabled={!!formData.do_id || !!requestId}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} ${(formData.do_id || requestId) ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        <option value="">Select Customer</option>
                        {customers.map(c => (
                            <option key={c.id} value={c.id}>
                                {c.customer_name} {c.customer_address_line1 ? `- ${c.customer_address_line1}` : ''} ({c.customer_code})
                            </option>
                        ))}
                    </select>
                    {formData.invoice_type === 'Tax Invoice' && (
                        <div className="mt-2">
                            <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Purchaser TIN</label>
                            <input
                                type="text"
                                value={formData.purchaser_tin || ''}
                                onChange={e => setFormData({ ...formData, purchaser_tin: e.target.value })}
                                placeholder="Enter TIN"
                                className={`w-full p-1 text-xs border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                            />
                        </div>
                    )}
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Date</label>
                    <input
                        type="date"
                        value={formData.invoice_date}
                        disabled={formData.status > 1}
                        onChange={e => setFormData({ ...formData, invoice_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                    />
                </div>

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bill Type</label>
                    <select
                        value={formData.bill_type_id}
                        disabled={formData.status > 1}
                        onChange={e => setFormData({ ...formData, bill_type_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                    >
                        <option value="">Select Bill Type</option>
                        {billTypes.map(b => (
                            <option key={b.id} value={b.id}>{b.billtype_description}</option>
                        ))}
                    </select>
                </div>

                {formData.invoice_type === 'Tax Invoice' && (
                    <>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}><span className="text-red-500">*</span> Place of Supply</label>
                            <input
                                type="text"
                                placeholder="e.g. Sri Lanka"
                                value={formData.place_of_supply || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, place_of_supply: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}><span className="text-red-500">*</span> Payment Mode</label>
                            <select
                                value={formData.payment_mode || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, payment_mode: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            >
                                <option value="">Select Mode</option>
                                <option value="Cash">Cash</option>
                                <option value="Cheque">Cheque</option>
                                <option value="Bank Transfer">Bank Transfer</option>
                                <option value="Credit Card">Credit Card</option>
                                <option value="Credit">Credit</option>
                            </select>
                        </div>
                        <div>
                            <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Date of Delivery</label>
                            <input
                                type="date"
                                value={formData.date_of_delivery || ''}
                                disabled={formData.status > 1}
                                onChange={e => setFormData({ ...formData, date_of_delivery: e.target.value })}
                                className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                            />
                        </div>
                    </>
                )}

                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Type</label>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setFormData({ ...formData, invoice_type: 'Tax Invoice' })}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Tax
                        </button>
                        <button
                            onClick={() => setFormData({ ...formData, invoice_type: 'Non-Tax Invoice' })}
                            className={`flex-1 py-1 px-3 rounded text-sm font-medium transition-all ${formData.invoice_type === 'Non-Tax Invoice' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                        >
                            Non-Tax
                        </button>
                    </div>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Supplier TIN</label>
                    <input
                        type="text"
                        value={formData.supplier_tin || ''}
                        onChange={e => setFormData({ ...formData, supplier_tin: e.target.value })}
                        placeholder="Company TIN"
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>PO Number</label>
                    <input
                        type="text"
                        value={formData.po_number || ''}
                        onChange={e => setFormData({ ...formData, po_number: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>

                {/* Admin-editable: USER ID & TIME */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        USER ID &amp; TIME
                        <span className="ml-1 text-xs text-amber-500 font-normal">(Admin)</span>
                    </label>
                    <input
                        type="text"
                        value={formData.user_id_time || ''}
                        onChange={e => setFormData({ ...formData, user_id_time: e.target.value })}
                        placeholder="e.g. ADM001 / 10:30 AM"
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                    <p className={`text-xs mt-1 ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Extract time is auto-stamped on PDF print.</p>
                </div>

                {/* Admin-editable: SALES CODE */}
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Sales Code
                        <span className="ml-1 text-xs text-amber-500 font-normal">(Admin)</span>
                    </label>
                    <input
                        type="text"
                        value={formData.sales_code || ''}
                        onChange={e => setFormData({ ...formData, sales_code: e.target.value })}
                        placeholder="e.g. SC-2026-001"
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Invoice Items</h3>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2 w-12">#</th>
                            <th className="py-2 min-w-[200px]">Item</th>
                            <th className="py-2 w-24">Qty</th>
                            <th className="py-2 w-24">Unit</th>
                            <th className="py-2 w-32">Price</th>
                            <th className="py-2 w-24">Disc %</th>
                            <th className="py-2 w-32 text-right">Total</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className={`border-b ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
                                <td className={`py-2 text-sm font-bold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                                    {index + 1}
                                </td>
                                <td className="py-2">
                                    <select
                                        value={item.item_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        disabled={formData.status > 1}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    >
                                        <option value="">Select Item</option>
                                        {stockItems.map(s => (
                                            <option key={s.id} value={s.id}>{s.description} ({s.stock_number})</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        min="1"
                                        value={item.quantity}
                                        disabled={formData.status > 1}
                                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className="py-2">
                                    <select
                                        value={item.uom}
                                        onChange={(e) => handleItemChange(index, 'uom', e.target.value)}
                                        disabled={formData.status > 1}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    >
                                        <option value="">Units</option>
                                        {[...new Set([...MEASURING_UNITS, item.uom])].filter(Boolean).map(u => (
                                            <option key={u} value={u}>{u}</option>
                                        ))}
                                    </select>
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        value={item.price}
                                        disabled={formData.status > 1}
                                        onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        value={item.discount_percentage}
                                        disabled={formData.status > 1}
                                        onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                                    />
                                </td>
                                <td className={`py-2 text-right font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {item.total.toFixed(2)}
                                </td>
                                <td className="py-2 text-center">
                                    {formData.status === 1 && (
                                        <button onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">
                                            <FiTrash2 />
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {formData.status === 1 && (
                    <button onClick={addItem} className={`mt-4 flex items-center gap-2 font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}>
                        <FiPlus /> Add Item
                    </button>
                )}
            </div>

            <div className="flex justify-end mt-6">
                <div className={`p-6 rounded-xl shadow-md w-full md:w-1/3 space-y-3 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Subtotal:</span>
                        <span className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{subTotal.toFixed(2)}</span>
                    </div>
                    <div className={`flex justify-between items-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Discount (%):</span>
                        <input
                            type="number"
                            value={formData.discount_percentage}
                            disabled={formData.status > 1}
                            onChange={e => setFormData({ ...formData, discount_percentage: Number(e.target.value) })}
                            className={`w-16 p-1 border rounded text-right ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'} disabled:opacity-50`}
                        />
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Discount Amt:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>{globalDiscount.toFixed(2)}</span>
                    </div>
                    <div className={`flex justify-between items-center ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>VAT (18%):</span>
                        <div className="flex items-center gap-2">
                            <span className="text-xs">{formData.include_vat ? 'Included' : 'Excluded'}</span>
                            <button
                                onClick={() => setFormData({ ...formData, include_vat: !formData.include_vat })}
                                className={`w-10 h-5 rounded-full transition-colors relative ${formData.include_vat ? 'bg-blue-600' : 'bg-gray-400'}`}
                            >
                                <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${formData.include_vat ? 'right-1' : 'left-1'}`} />
                            </button>
                        </div>
                    </div>

                    {formData.invoice_type === 'Tax Invoice' && (
                        <div className="space-y-3 border-t pt-3 mt-2">
                            <div className="flex justify-between items-center">
                                <span className={`text-sm font-semibold ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Applied Master Taxes:</span>
                                <button
                                    onClick={() => setIsTaxModalOpen(true)}
                                    className="text-xs bg-blue-600/10 text-blue-600 px-2 py-1 rounded hover:bg-blue-600 hover:text-white transition-all font-bold"
                                >
                                    Manage Taxes
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {appliedTaxes.length === 0 ? (
                                    <span className="text-xs text-gray-500 italic uppercase">No taxes applied</span>
                                ) : (
                                    appliedTaxes.map(tax => (
                                        <div key={tax.id} className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold transition-all ${isDark ? 'bg-blue-900/20 border-blue-500/30 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>
                                            <span>{tax.tax_name} ({tax.tax_rate}%)</span>
                                            <button onClick={() => setAppliedTaxes(appliedTaxes.filter(t => t.id !== tax.id))} className="hover:text-red-500">
                                                <FiX size={12} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            {appliedTaxes.length > 0 && (
                                <div className="space-y-1 pt-2">
                                    {appliedTaxes.map(tax => (
                                        <div key={tax.id} className="flex justify-between text-xs">
                                            <span className="text-gray-500">{tax.tax_name}:</span>
                                            <span className={`font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                                {(taxableAmount * (Number(tax.tax_rate) / 100)).toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className={`border-t pt-3 flex justify-end gap-10 text-xl font-bold ${isDark ? 'border-gray-700 text-blue-400' : 'border-gray-200 text-blue-600'}`}>
                        <span className="opacity-70">Grand Total:</span>
                        <span>{grandTotal.toFixed(2)}</span>
                    </div>

                    <div className="mt-2 text-right">
                        <span className="text-xs text-gray-500 block uppercase tracking-wide">Amount in Words</span>
                        <span className={`text-sm italic font-medium ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                            {numberToWords(grandTotal)}
                        </span>
                    </div>

                </div>
            </div>

            {/* Tax Selection Modal */}
            {isTaxModalOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`w-full max-w-lg p-0 rounded-2xl shadow-2xl overflow-hidden ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100'}`}>
                        <div className={`p-6 border-b flex justify-between items-center ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                            <div>
                                <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Manage Applied Taxes</h3>
                                <p className="text-xs text-gray-400 mt-1 uppercase font-bold tracking-wider">Select taxes from master module</p>
                            </div>
                            <button onClick={() => setIsTaxModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                                <FiX size={20} className={isDark ? 'text-white' : 'text-gray-900'} />
                            </button>
                        </div>

                        <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                            {availableTaxes.length === 0 ? (
                                <div className="text-center py-8 text-gray-500 italic">No taxes found in Master. Please create taxes in Master module first.</div>
                            ) : (
                                <div className="space-y-3">
                                    {availableTaxes.map(tax => {
                                        const isApplied = appliedTaxes.some(t => t.id === tax.id);
                                        return (
                                            <div
                                                key={tax.id}
                                                onClick={() => {
                                                    if (isApplied) setAppliedTaxes(appliedTaxes.filter(t => t.id !== tax.id));
                                                    else setAppliedTaxes([...appliedTaxes, tax]);
                                                }}
                                                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex justify-between items-center ${isApplied ? 'bg-blue-600/10 border-blue-600' : 'bg-transparent border-gray-100 dark:border-gray-800 hover:border-blue-600/50'}`}
                                            >
                                                <div>
                                                    <span className={`block font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{tax.tax_name}</span>
                                                    <span className="text-xs text-gray-500">{tax.tax_description || 'No description'}</span>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    <span className="text-lg font-black text-blue-600">{tax.tax_rate}%</span>
                                                    <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${isApplied ? 'bg-blue-600 border-blue-600 text-white' : 'bg-transparent border-gray-300'}`}>
                                                        {isApplied && <FiCheck size={14} />}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className={`p-6 border-t ${isDark ? 'border-gray-800 bg-gray-900/50' : 'bg-gray-50'}`}>
                            <button
                                onClick={() => setIsTaxModalOpen(false)}
                                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-[0.98]"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Invoice Type Selection Modal */}
            {showTypeModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className={`w-full max-w-md p-8 rounded-2xl shadow-2xl transform transition-all ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white border border-gray-100'}`}>
                        <div className="flex justify-between items-center mb-6">
                            <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>Select Invoice Type</h2>
                            <button
                                onClick={() => navigate('/sales/invoices')}
                                className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800 text-gray-400 hover:text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-700'}`}
                                title="Back to Invoices"
                            >
                                <FiX size={24} />
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            <button
                                onClick={() => {
                                    setFormData({ ...formData, invoice_type: 'Tax Invoice' });
                                    setShowTypeModal(false);
                                }}
                                className={`group p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-3 active:scale-95 ${isDark
                                        ? 'bg-blue-900/20 border-blue-600/30 hover:border-blue-600 hover:bg-blue-600'
                                        : 'bg-blue-600/5 border-blue-600/20 hover:border-blue-600 hover:bg-blue-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors">
                                    <span className="text-2xl font-bold">%</span>
                                </div>
                                <div className="text-center">
                                    <span className={`block text-lg font-bold group-hover:text-white ${isDark ? 'text-white' : 'text-gray-900'}`}>Tax Invoice</span>
                                    <span className={`text-sm group-hover:text-blue-100 italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Apply custom taxes from master</span>
                                </div>
                            </button>

                            <button
                                onClick={() => {
                                    setFormData({ ...formData, invoice_type: 'Non-Tax Invoice' });
                                    setShowTypeModal(false);
                                }}
                                className={`group p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-3 active:scale-95 ${isDark
                                        ? 'bg-gray-800 border-gray-700 hover:border-blue-600 hover:bg-blue-600'
                                        : 'bg-gray-50 border-gray-200 hover:border-blue-600 hover:bg-blue-600'
                                    }`}
                            >
                                <div className="w-12 h-12 rounded-full bg-gray-600 text-white flex items-center justify-center group-hover:bg-white group-hover:text-blue-600 transition-colors">
                                    <span className="text-2xl font-bold">📄</span>
                                </div>
                                <div className="text-center">
                                    <span className={`block text-lg font-bold group-hover:text-white ${isDark ? 'text-white' : 'text-gray-900'}`}>Non-Tax Invoice</span>
                                    <span className={`text-sm group-hover:text-blue-100 italic ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Standard invoice without extra taxes</span>
                                </div>
                            </button>
                        </div>
                        <p className="mt-6 text-xs text-center text-gray-400">Note: You can toggle VAT inclusion for both types in the summary section.</p>
                    </div>
                </div>
            )}

            {viewerOpen && savedInvoiceId && (
                <DocumentViewerModal
                    isOpen={viewerOpen}
                    onClose={() => {
                        setViewerOpen(false);
                        navigate('/sales/invoices');
                    }}
                    docType="Invoice"
                    docId={savedInvoiceId}
                />
            )}
        </div>
    );
};

export default InvoiceCreate;

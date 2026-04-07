import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiX, FiMail, FiDownload } from 'react-icons/fi';
import { authenticatedFetch } from '../utils/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { addStandardHeader } from '../utils/pdfHeader';

interface DocumentViewerModalProps {
    isOpen: boolean;
    onClose: () => void;
    docType: 'Invoice' | 'Delivery Order' | 'Balance Order' | 'Material Return' | 'Credit Note' | 'Dispatch Note' | 'GRN' | 'Stock Adjustment' | 'Stock Transfer';
    docId: number | string;
}

export default function DocumentViewerModal({ isOpen, onClose, docType, docId }: DocumentViewerModalProps) {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [sendingEmail, setSendingEmail] = useState(false);

    useEffect(() => {
        if (isOpen && docId) {
            fetchDocument();
        }
    }, [isOpen, docId]);

    const fetchDocument = async () => {
        setLoading(true);
        try {
            let endpoint = '';
            switch (docType) {
                case 'Invoice': endpoint = `/api/sales/invoices/${docId}`; break;
                case 'Delivery Order': endpoint = `/api/sales/delivery-orders/${docId}`; break;
                case 'Balance Order': endpoint = `/api/sales/balance-orders/${docId}`; break;
                case 'Material Return': endpoint = `/api/sales/material-returns/${docId}`; break;
                case 'Credit Note': endpoint = `/api/sales/credit-notes/${docId}`; break;
                case 'Dispatch Note': endpoint = `/api/sales/dispatch-notes/${docId}`; break;
                case 'GRN': endpoint = `/api/inventory/grn/${docId}`; break;
                case 'Stock Adjustment': endpoint = `/api/inventory/adjustment/${docId}`; break;
                case 'Stock Transfer': endpoint = `/api/inventory/transfer/${docId}`; break;
            }

            const res = await authenticatedFetch(endpoint);
            if (!res.ok) throw new Error("Document not found");
            const result = await res.json();
            setData(result);
        } catch (err: any) {
            toast.error(err.message);
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const generatePDF = async (shouldSave = true) => {
        if (!data) return null;
        const doc = new jsPDF('p', 'mm', 'a4');
        const isDark = currentTheme === 'theme_dark_pro';

        if (isDark) {
            doc.setFillColor(15, 23, 42); // slate-900 background
            doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
            doc.setTextColor(255, 255, 255);
        }

        // Standardized Header with QR
        const startY = await addStandardHeader(doc, {
            docType: docType,
            docNumber: data.invoice_number || data.do_number || data.bo_number || data.return_number || data.credit_note_no || data.dn_number || data.grn_number || data.adjustment_number || data.transfer_number || 'N/A',
            date: data.invoice_date || data.do_date || data.bo_date || data.return_date || data.credit_note_date || data.dn_date || data.grn_date || data.date || data.transfer_date || 'N/A',
            customerName: data.customer_id || data.supplier_id || data.warehouse_id || 'N/A',
            grandTotal: data.grand_total ? Number(data.grand_total).toFixed(2) : undefined
        }, isDark);

        // Basic Info Table
        const info = [
            [`ID:`, data.invoice_number || data.do_number || data.bo_number || data.return_number || data.credit_note_no || data.dn_number || data.grn_number || data.adjustment_number || data.transfer_number || 'N/A'],
            [`Date:`, data.invoice_date || data.do_date || data.bo_date || data.return_date || data.credit_note_date || data.dn_date || data.grn_date || data.date || data.transfer_date || 'N/A'],
            [`Ref/Partner:`, data.customer_id || data.supplier_id || data.warehouse_id || 'N/A']
        ];

        autoTable(doc, {
            body: info,
            startY: startY,
            theme: 'plain',
            styles: { 
                fontSize: 9, 
                textColor: isDark ? [200, 200, 200] : [0, 0, 0],
                fillColor: isDark ? [15, 23, 42] : [255, 255, 255]
            }
        });

        // Items Table
        if (data.items && data.items.length > 0) {
            const tableColumn = ["Item Name", "Stock No", "Rcv Qty", "UOM", "Price", "Total"];
            const tableRows = data.items.map((item: any) => [
                item.item_name || item.item_id,
                item.stock_number || '-',
                item.quantity,
                item.uom,
                item.price ? Number(item.price).toFixed(2) : '-',
                item.total ? Number(item.total).toFixed(2) : '-'
            ]);

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: (doc as any).lastAutoTable.finalY + 10,
                theme: 'grid',
                headStyles: { 
                    fillColor: isDark ? [30, 41, 59] : [33, 150, 243],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold'
                },
                styles: {
                    fontSize: 9,
                    cellPadding: 3,
                    textColor: isDark ? [226, 232, 240] : [30, 41, 59],
                    fillColor: isDark ? [15, 23, 42] : [255, 255, 255],
                    lineColor: isDark ? [51, 65, 85] : [200, 200, 200]
                },
                alternateRowStyles: {
                    fillColor: isDark ? [30, 41, 59] : [245, 245, 245]
                }
            });
        }

        const finalY = (doc as any).lastAutoTable.finalY + 10;
        let currentY = finalY;

        // Breakdown
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(isDark ? 200 : 100, isDark ? 200 : 100, isDark ? 200 : 100);


        doc.text(`Subtotal: ${Number(data.sub_total || 0).toFixed(2)}`, 14, currentY);
        currentY += 5;

        if (data.discount) {
            doc.text(`Discount: ${Number(data.discount).toFixed(2)}`, 14, currentY);
            currentY += 5;
        }

        if (data.include_vat !== 0) {
            doc.text(`VAT (18%): ${Number(data.vat_amount || 0).toFixed(2)}`, 14, currentY);
            currentY += 5;
        }

        if (data.applied_taxes && data.applied_taxes.length > 0) {
            data.applied_taxes.forEach((tax: any) => {
                doc.text(`${tax.tax_name} (${tax.tax_rate}%): ${Number(tax.tax_amount).toFixed(2)}`, 14, currentY);
                currentY += 5;
            });
        }

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(isDark ? 96 : 33, isDark ? 165 : 150, isDark ? 250 : 243); // Brighter blue in dark mode
        doc.text(`Grand Total: ${Number(data.grand_total).toFixed(2)}`, 14, currentY + 5);
        doc.setTextColor(isDark ? 255 : 0, isDark ? 255 : 0, isDark ? 255 : 0);

        if (shouldSave) {
            doc.save(`${docType}_${docId}.pdf`);
        }
        return doc;
    };

    const handleEmail = async () => {
        setSendingEmail(true);
        try {
            const doc = await generatePDF(false);
            if (!doc) return;
            const pdfBase64 = doc.output('datauristring');

            let emailEndpoint = '';
            if (docType === 'Invoice') emailEndpoint = `/api/sales/invoices/${docId}/email`;
            // Add other docType email endpoints if needed

            if (!emailEndpoint) {
                toast.error("Email not yet implemented for this document type");
                return;
            }

            const res = await authenticatedFetch(emailEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pdfBase64 })
            });

            if (res.ok) toast.success("Email sent successfully!");
            else throw new Error("Failed to send email");
        } catch (err: any) {
            toast.error(err.message);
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
                        <h2 className={`text-xl font-bold ${theme.headingText}`}>{docType} Viewer</h2>
                        <p className={`text-sm ${theme.textSecondary}`}>View, Download, or Email this document.</p>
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
                        <div className={`space-y-8 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            {/* Document Header */}
                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <h1 className="text-3xl font-black text-blue-600">VIS ERP</h1>
                                    <p className="text-sm font-bold">Document Sequence Module</p>
                                </div>
                                <div className="text-right">
                                    <h2 className="text-xl font-bold uppercase">{docType}</h2>
                                    <p className="text-sm"># {data.invoice_number || data.do_number || data.bo_number || data.return_number || data.credit_note_no || data.dn_number || data.grn_number || data.adjustment_number || data.transfer_number}</p>
                                    <p className="text-sm">Date: {data.invoice_date || data.do_date || data.bo_date || data.return_date || data.credit_note_date || data.dn_date || data.grn_date || data.date || data.transfer_date}</p>
                                </div>
                            </div>

                            <hr className={isDark ? 'border-gray-800' : 'border-gray-100'} />

                            {/* Main Details */}
                            <div className="grid grid-cols-2 gap-8">
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Partner / Reference</p>
                                    <p className="text-lg font-bold text-blue-500">{data.customer_id || data.supplier_id || data.warehouse_id || 'System Document'}</p>
                                    {data.po_number && <p className="text-sm">PO: {data.po_number}</p>}
                                    {data.remarks && <p className="text-sm">Remarks: {data.remarks}</p>}
                                    {data.reason_code && <p className="text-sm">Reason: {data.reason_code}</p>}
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Status</p>
                                    {(() => {
                                        const { text, colorClass } = getStatusDisplay(docType, data.status);
                                        return (
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${colorClass}`}>
                                                {text}
                                            </span>
                                        );
                                    })()}
                                </div>
                            </div>

                            {/* Items Table */}
                            <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
                                <table className="w-full text-left">
                                    <thead className={isDark ? 'bg-gray-800' : 'bg-gray-50'}>
                                        <tr>
                                            <th className="px-4 py-3 text-xs font-bold uppercase">Item Name</th>
                                            <th className="px-4 py-3 text-xs font-bold uppercase">Stock No</th>
                                            <th className="px-4 py-3 text-xs font-bold uppercase text-right">Rcv Qty</th>
                                            <th className="px-4 py-3 text-xs font-bold uppercase text-right">Unit</th>
                                            {data.items?.[0]?.price !== undefined && <th className="px-4 py-3 text-xs font-bold uppercase text-right">Price</th>}
                                            {data.items?.[0]?.total !== undefined && <th className="px-4 py-3 text-xs font-bold uppercase text-right">Total</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-gray-800">
                                        {data.items?.map((item: any, idx: number) => (
                                            <tr key={idx}>
                                                <td className="px-4 py-3 text-sm font-medium">{item.item_name || item.item_id}</td>
                                                <td className="px-4 py-3 text-sm text-gray-500">{item.stock_number || '-'}</td>
                                                <td className="px-4 py-3 text-sm text-right font-bold text-blue-600">{item.quantity}</td>
                                                <td className="px-4 py-3 text-sm text-right">{item.uom}</td>
                                                {item.price !== undefined && <td className="px-4 py-3 text-sm text-right">{Number(item.price).toFixed(2)}</td>}
                                                {item.total !== undefined && <td className="px-4 py-3 text-sm text-right font-bold">{Number(item.total).toFixed(2)}</td>}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Totals */}
                            {(data.grand_total || data.sub_total) && (
                                <div className="flex justify-end pt-4">
                                    <div className="w-72 space-y-2">
                                        {data.sub_total && (
                                            <div className="flex justify-between text-sm">
                                                <span>Subtotal:</span>
                                                <span className="font-medium">{Number(data.sub_total).toFixed(2)}</span>
                                            </div>
                                        )}
                                        {data.discount > 0 && (
                                            <div className="flex justify-between text-sm text-red-500">
                                                <span>Discount:</span>
                                                <span>-{Number(data.discount).toFixed(2)}</span>
                                            </div>
                                        )}
                                        {data.include_vat !== 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span>VAT (18%):</span>
                                                <span className="font-medium">{Number(data.vat_amount || 0).toFixed(2)}</span>
                                            </div>
                                        )}
                                        {data.applied_taxes?.map((tax: any, idx: number) => (
                                            <div key={idx} className="flex justify-between text-sm">
                                                <span>{tax.tax_name} ({tax.tax_rate}%):</span>
                                                <span className="font-medium">{Number(tax.tax_amount).toFixed(2)}</span>
                                            </div>
                                        ))}
                                        {data.grand_total && (
                                            <div className="flex justify-between text-xl font-black text-blue-600 border-t pt-2">
                                                <span>GRAND TOTAL</span>
                                                <span>{Number(data.grand_total).toFixed(2)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12 text-gray-500">Document data unavailable.</div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className={`p-6 border-t flex justify-end gap-3 ${isDark ? 'border-gray-800 bg-gray-900/50' : 'bg-gray-50'}`}>
                    <button
                        onClick={() => generatePDF()}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-500/20 active:scale-95"
                    >
                        <FiDownload /> Download PDF
                    </button>
                    <button
                        onClick={handleEmail}
                        disabled={sendingEmail}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-50"
                    >
                        <FiMail /> {sendingEmail ? 'Sending...' : 'Email to Customer'}
                    </button>
                </div>
            </div>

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

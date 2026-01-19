import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiPrinter, FiPlus, FiTrash2, FiArrowLeft } from 'react-icons/fi';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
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
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const editId = searchParams.get('id');
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [customers, setCustomers] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [billTypes, setBillTypes] = useState<any[]>([]);

    // Form State
    const [formData, setFormData] = useState({
        customer_id: '' as string | number,
        invoice_date: new Date().toISOString().split('T')[0],
        invoice_number: '', // Backend handles this
        ref_number: '',
        po_number: '',
        payment_terms: '',
        bill_type_id: '', // mapped to 'type' locally? User asked for Bill Types.
        status: 1,
        vat_rate: 18, // Default 18% as requested
        discount_amount: 0, // Global discount (amount)
        discount_percentage: 0, // Global discount (%)
    });

    const [items, setItems] = useState<InvoiceItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', price: 0, discount_percentage: 0, discount_amount: 0, total: 0 }
    ]);

    // Load Masters
    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [custRes, stockRes, billRes] = await Promise.all([
                    authenticatedFetch('/api/master/customers'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/sales/bill-types')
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
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    // Load Invoice if editing
    useEffect(() => {
        if (editId) {
            // Fetch invoice logic here if we support edit
            // For now, assuming create mode primarily as requested "create new invoice"
        }
    }, [editId]);

    // Calculations
    const subTotal = items.reduce((sum, item) => sum + (item.total || 0), 0);

    // Apply Global Discount
    // If user enters amount, use it. If %, calc amount.
    // We'll prioritize amount if both entered? or simplistic logic.
    // Let's say discount_amount is derived if % is entered.
    const globalDiscount = formData.discount_amount > 0 ? Number(formData.discount_amount) : (subTotal * (Number(formData.discount_percentage) || 0) / 100);

    const taxableAmount = subTotal - globalDiscount;
    const vatAmount = (taxableAmount * (Number(formData.vat_rate) || 0)) / 100;
    const grandTotal = taxableAmount + vatAmount;

    // Handlers
    const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        // If item selected, auto-fill details
        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
                item.price = Number(stockItem.cost_price) || 0; // Cost or selling? Usually selling. Using cost for now if selling not avail. Stock item has cost_price.
            }
        } else {
            (item as any)[field] = value;
        }

        // Recalculate Row Total
        const qty = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        const discPct = Number(item.discount_percentage) || 0;

        // Discount Amount per item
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

    const handleSave = async () => {
        if (!formData.customer_id) {
            toast.error("Please select a customer");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: items.filter(i => i.item_id), // Only valid items
                sub_total: subTotal,
                vat_amount: vatAmount,
                net_total: taxableAmount, // net before tax
                grand_total: grandTotal,
                discount: globalDiscount, // total global discount
                category: 1, // Default or select
                type: 1 // Default or select (Bill Type logic?)
            };

            // If editing
            const url = editId ? `/api/sales/invoices/${editId}` : '/api/sales/invoices';
            const method = editId ? 'PUT' : 'POST';

            const res = await authenticatedFetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) throw new Error(resData.message || "Failed to save");

            toast.success("Invoice Saved Successfully. Redirecting to Delivery Order...");

            // If created, update local ID for print/QR
            if (!editId && resData.id) {
                // Mandatory fulfillment: Redirect to DO creation for this invoice
                setTimeout(() => {
                    navigate(`/sales/delivery-orders?invoice_id=${resData.id}`);
                }, 1500);

                setFormData(prev => ({ ...prev, invoice_number: resData.invoice_number || 'SAVED' }));
            }

        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };


    const handlePrint = async () => {
        // A4 vs A5 logic
        const docSize = items.length <= 5 ? 'a5' : 'a4';
        const doc = new jsPDF(items.length > 20 ? 'p' : 'l', 'mm', docSize);

        // Company Logo (Left)
        try {
            const logoImg = new Image();
            logoImg.src = '/IT_logo.png';
            await new Promise((resolve) => {
                logoImg.onload = resolve;
                logoImg.onerror = resolve;
            });
            doc.addImage(logoImg, 'PNG', 14, 5, 20, 20);
        } catch (e) {
            console.error("Logo Error", e);
        }

        // Header
        doc.setFontSize(20);
        doc.text("VIS ERP SYSTEM", 40, 20);

        // QR Code (Right) with all items
        try {
            const cust = customers.find(c => c.id == formData.customer_id);

            // Build comprehensive QR content
            let qrText = `INVOICE: ${formData.invoice_number}\n`;
            qrText += `DATE: ${formData.invoice_date}\n`;
            qrText += `CUSTOMER: ${cust?.customer_name || 'N/A'}\n\n`;
            qrText += `--- ITEMS ---\n`;

            items.forEach((item, idx) => {
                if (item.item_id) {
                    qrText += `${idx + 1}. ${item.item_name}\n`;
                    qrText += `   Qty: ${item.quantity} ${item.uom} @ ${item.price.toFixed(2)}\n`;
                    qrText += `   Total: ${item.total.toFixed(2)}\n`;
                }
            });

            qrText += `\n--- SUMMARY ---\n`;
            qrText += `Subtotal: ${subTotal.toFixed(2)}\n`;
            qrText += `Discount: ${globalDiscount.toFixed(2)}\n`;
            qrText += `VAT (18%): ${vatAmount.toFixed(2)}\n`;
            qrText += `GRAND TOTAL: ${grandTotal.toFixed(2)}`;

            const qrDataUrl = await QRCode.toDataURL(qrText, {
                width: 300,
                margin: 1
            });
            const pageWidth = doc.internal.pageSize.width;
            doc.addImage(qrDataUrl, 'PNG', pageWidth - 35, 5, 30, 30);
        } catch (e) {
            console.error("QR Error", e);
        }

        doc.setFontSize(10);
        const cust = customers.find(c => c.id == formData.customer_id);
        doc.text(`Customer: ${cust?.customer_name || 'N/A'}`, 14, 30);
        doc.text(`Date: ${formData.invoice_date}`, 14, 35);
        doc.text(`Invoice #: ${formData.invoice_number}`, 14, 40);

        // Items Table
        const tableColumn = ["Item", "Qty", "Unit", "Price", "Disc %", "Total"];
        const tableRows = items.filter(i => i.item_id).map(item => [
            item.item_name,
            item.quantity,
            item.uom,
            item.price.toFixed(2),
            item.discount_percentage,
            item.total.toFixed(2)
        ]);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 50,
            theme: 'grid',
            styles: { fontSize: 8 },
        });

        // Footer Totals
        const finalY = (doc as any).lastAutoTable.finalY || 50;

        doc.text(`Subtotal: ${subTotal.toFixed(2)}`, 14, finalY + 10);
        doc.text(`Discount: ${globalDiscount.toFixed(2)}`, 14, finalY + 15);
        doc.text(`VAT (18%): ${vatAmount.toFixed(2)}`, 14, finalY + 20);
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 255);
        doc.text(`Grand Total: ${grandTotal.toFixed(2)}`, 14, finalY + 30);
        doc.setTextColor(0, 0, 0);

        // Bottom: User & Time
        doc.setFontSize(8);
        const userStr = "Generated by: User";
        const timeStr = new Date().toLocaleString();
        doc.text(`${userStr} - ${timeStr}`, 14, doc.internal.pageSize.height - 10);

        // Output
        doc.save(`Invoice_${formData.invoice_number || 'new'}.pdf`);

        // TRIGGER EMAIL
        if (editId) {
            const toastId = toast.loading("Sending invoice email with attachment...");
            try {
                // Get PDF as Data URI (Base64)
                const pdfBase64 = doc.output('datauristring');

                const mailRes = await authenticatedFetch(`/api/sales/invoices/${editId}/email`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ pdfBase64 })
                });

                if (mailRes.ok) {
                    toast.success("Email sent successfully", { id: toastId });
                } else {
                    toast.error("Failed to send email", { id: toastId });
                }
            } catch (error) {
                console.error("Email API Error:", error);
                toast.error("Error sending email", { id: toastId });
            }
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            {/* Header Actions */}
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/sales/invoices')} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}>
                        <FiArrowLeft size={24} className={isDark ? 'text-white' : 'text-gray-900'} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>Create Invoice</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-500/20">
                        <FiSave /> {loading ? 'Saving...' : 'Save Invoice'}
                    </button>
                    <button onClick={handlePrint} className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 shadow-lg shadow-green-500/20">
                        <FiPrinter /> Print / PDF
                    </button>
                </div>
            </div>

            {/* Info Card */}
            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Customer</label>
                    <select
                        value={String(formData.customer_id)}
                        onChange={e => setFormData({ ...formData, customer_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Customer</option>
                        {customers.map(c => (
                            <option key={c.id} value={c.id}>{c.customer_name} ({c.customer_code})</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Invoice Date</label>
                    <input
                        type="date"
                        value={formData.invoice_date}
                        onChange={e => setFormData({ ...formData, invoice_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>Bill Type</label>
                    <select
                        value={formData.bill_type_id}
                        onChange={e => setFormData({ ...formData, bill_type_id: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Bill Type</option>
                        {billTypes.map(b => (
                            <option key={b.id} value={b.id}>{b.billtype_description}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>PO Number</label>
                    <input
                        type="text"
                        value={formData.po_number}
                        onChange={e => setFormData({ ...formData, po_number: e.target.value })}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
            </div>

            {/* Items Table */}
            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className={`text-lg font-semibold mb-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>Invoice Items</h3>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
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
                                <td className="py-2">
                                    <select
                                        value={item.item_id}
                                        onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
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
                                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className="py-2">
                                    <select
                                        value={item.uom}
                                        onChange={(e) => handleItemChange(index, 'uom', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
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
                                        onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className="py-2">
                                    <input
                                        type="number"
                                        value={item.discount_percentage}
                                        onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)}
                                        className={`w-full p-2 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                    />
                                </td>
                                <td className={`py-2 text-right font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                                    {item.total.toFixed(2)}
                                </td>
                                <td className="py-2 text-center">
                                    <button onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">
                                        <FiTrash2 />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <button onClick={addItem} className={`mt-4 flex items-center gap-2 font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'}`}>
                    <FiPlus /> Add Item
                </button>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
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
                            onChange={e => setFormData({ ...formData, discount_percentage: Number(e.target.value) })}
                            className={`w-16 p-1 border rounded text-right ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>Discount Amt:</span>
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>{globalDiscount.toFixed(2)}</span>
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        <span>VAT (18%):</span>
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>{vatAmount.toFixed(2)}</span>
                    </div>
                    <div className={`border-t pt-3 flex justify-between text-xl font-bold ${isDark ? 'border-gray-700 text-blue-400' : 'border-gray-200 text-blue-600'}`}>
                        <span>Grand Total:</span>
                        <span>{grandTotal.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InvoiceCreate;

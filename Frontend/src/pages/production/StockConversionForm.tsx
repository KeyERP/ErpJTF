import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FiScissors, FiRepeat, FiCheckCircle, FiDownload, FiPrinter,
    FiArrowRight, FiPlus, FiTrash2, FiSearch, FiLayers, FiBox,
    FiInfo, FiFileText, FiClock, FiEye, FiExternalLink, FiChevronRight,
    FiAlertCircle
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useTheme } from '@/contexts/ThemeContext';
import { authenticatedFetch } from '@/utils/api';
import { formatDate } from '@/utils/dateUtils';
import { generateStockConversionPDF, type StockConversionPDFData } from '@/utils/generateStockConversionPDF';

interface AvailableStock {
    serial_number: string;
    item_id: number;
    stock_number: string;
    description: string;
    uom: string;
    weight: number;
    lot_number: string;
    grn_number: string;
    po_number: string;
    warehouse_id: number;
    warehouse_name: string;
    qty_on_hand?: number;
}

interface ConvertedChildItem {
    item_index: number;
    stock_number: string;
    description: string;
    uom: string;
    weight: number | string;
    serial_number: string;
    jst_number: string;
    lot_number: string;
}

export default function StockConversionForm() {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Available stocks from backend
    const [availableStocks, setAvailableStocks] = useState<AvailableStock[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filteredStocks, setFilteredStocks] = useState<AvailableStock[]>([]);
    const [selectedStock, setSelectedStock] = useState<AvailableStock | null>(null);

    // Conversion Configuration
    const [splitCount, setSplitCount] = useState<number>(4);
    const [extensionPattern, setExtensionPattern] = useState<'slash' | 'hyphen' | 'dot' | 'alpha'>('slash');
    const [prefixChange, setPrefixChange] = useState<string>('JST');
    const [transformedMotherSerial, setTransformedMotherSerial] = useState<string>('');
    const [remarks, setRemarks] = useState<string>('');

    // Converted Output Items
    const [childItems, setChildItems] = useState<ConvertedChildItem[]>([]);

    // Success Modal State
    const [successModalOpen, setSuccessModalOpen] = useState(false);
    const [completedConversion, setCompletedConversion] = useState<StockConversionPDFData | null>(null);

    // History state
    const [historyList, setHistoryList] = useState<any[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Fetch available stocks
    const fetchAvailableStocks = async (search?: string) => {
        setLoading(true);
        try {
            const queryParam = search && search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
            const res = await authenticatedFetch(`/api/production/stock-conversions/available-stocks${queryParam}`);
            if (res.ok) {
                const data = await res.json();
                setAvailableStocks(data);
                setFilteredStocks(data);
            }
        } catch (err) {
            console.error("Error fetching available stocks:", err);
            toast.error("Failed to load available inventory stocks");
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async () => {
        setHistoryLoading(true);
        try {
            const res = await authenticatedFetch('/api/production/stock-conversions');
            if (res.ok) {
                const data = await res.json();
                setHistoryList(data);
            }
        } catch (err) {
            console.error("Error fetching conversion history:", err);
        } finally {
            setHistoryLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'history') {
            fetchHistory();
        }
    }, [activeTab]);

    // Filter stocks by query - debounced server search and immediate client filtering
    useEffect(() => {
        if (!searchQuery.trim()) {
            fetchAvailableStocks();
            return;
        }

        // Fast local search on existing list
        const q = searchQuery.toLowerCase();
        const localMatches = availableStocks.filter(s =>
            (s.serial_number && s.serial_number.toLowerCase().includes(q)) ||
            (s.stock_number && s.stock_number.toLowerCase().includes(q)) ||
            (s.grn_number && s.grn_number.toLowerCase().includes(q)) ||
            (s.po_number && s.po_number.toLowerCase().includes(q)) ||
            (s.description && s.description.toLowerCase().includes(q))
        );
        if (localMatches.length > 0) {
            setFilteredStocks(localMatches);
        }

        // Debounced server search to query full database including all serials
        const timer = setTimeout(() => {
            fetchAvailableStocks(searchQuery);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Handle selecting a stock
    const handleSelectStock = (stock: AvailableStock) => {
        setSelectedStock(stock);

        // Transform serial prefix to JST (e.g. SCF001 -> JST001)
        const origSerial = stock.serial_number || stock.stock_number || 'STK001';
        let transformed = origSerial;
        if (origSerial.includes('-')) {
            const parts = origSerial.split('-');
            transformed = `${prefixChange}-${parts.slice(1).join('-')}`;
        } else {
            // Replace leading alphabet letters with JST
            transformed = origSerial.replace(/^[A-Za-z]+/, prefixChange);
            if (transformed === origSerial && !origSerial.startsWith(prefixChange)) {
                transformed = `${prefixChange}${origSerial}`;
            }
        }
        setTransformedMotherSerial(transformed);

        // Generate default child items
        generateChildItems(stock, transformed, splitCount, extensionPattern);
    };

    // Regenerate child items when split count, pattern, or transformed serial changes
    const generateChildItems = (
        stock: AvailableStock | null = selectedStock,
        mSerial: string = transformedMotherSerial,
        count: number = splitCount,
        pattern: string = extensionPattern
    ) => {
        if (!stock) return;

        const totalWeight = Number(stock.weight || stock.qty_on_hand || 1);
        const weightPerPiece = (totalWeight / Math.max(1, count)).toFixed(2);
        const origSerial = stock.serial_number || stock.stock_number || 'STK001';
        const newItems: ConvertedChildItem[] = [];

        for (let i = 1; i <= count; i++) {
            let suffix = `/${i}`;
            if (pattern === 'hyphen') suffix = `-${i}`;
            else if (pattern === 'dot') suffix = `.${i}`;
            else if (pattern === 'alpha') suffix = `/${String.fromCharCode(64 + i)}`;

            newItems.push({
                item_index: i,
                stock_number: `${stock.stock_number}${suffix}`,
                description: `Slitted Sheet #${i} of ${stock.stock_number} (${stock.description || ''})`.trim(),
                uom: stock.uom || 'Kg',
                weight: weightPerPiece,
                serial_number: `${origSerial}${suffix}`,
                jst_number: `${mSerial}${suffix}`,
                lot_number: stock.lot_number || ''
            });
        }

        setChildItems(newItems);
    };

    // Handle count change
    const handleCountChange = (newCount: number) => {
        const c = Math.max(1, Math.min(20, newCount));
        setSplitCount(c);
        if (selectedStock) {
            generateChildItems(selectedStock, transformedMotherSerial, c, extensionPattern);
        }
    };

    // Handle pattern change
    const handlePatternChange = (pattern: 'slash' | 'hyphen' | 'dot' | 'alpha') => {
        setExtensionPattern(pattern);
        if (selectedStock) {
            generateChildItems(selectedStock, transformedMotherSerial, splitCount, pattern);
        }
    };

    // Handle transformed mother serial change
    const handleTransformedSerialChange = (newSerial: string) => {
        setTransformedMotherSerial(newSerial);
        if (selectedStock) {
            generateChildItems(selectedStock, newSerial, splitCount, extensionPattern);
        }
    };

    // Update child item field
    const handleChildItemChange = (index: number, field: keyof ConvertedChildItem, value: any) => {
        const updated = [...childItems];
        updated[index] = { ...updated[index], [field]: value };
        setChildItems(updated);
    };

    // Equalize weights
    const handleEqualizeWeights = () => {
        if (!selectedStock || childItems.length === 0) return;
        const total = Number(selectedStock.weight || 0);
        const each = (total / childItems.length).toFixed(2);
        const updated = childItems.map(item => ({ ...item, weight: each }));
        setChildItems(updated);
        toast.success(`Distributed ${total} ${selectedStock.uom} equally across ${childItems.length} slits`);
    };

    // Add manual slit
    const handleAddManualSlit = () => {
        if (!selectedStock) return;
        const nextIdx = childItems.length + 1;
        const suffix = `/${nextIdx}`;
        const origSerial = selectedStock.serial_number || selectedStock.stock_number || 'STK001';
        setChildItems([
            ...childItems,
            {
                item_index: nextIdx,
                stock_number: `${selectedStock.stock_number}${suffix}`,
                description: `Slitted Sheet #${nextIdx} of ${selectedStock.stock_number}`,
                uom: selectedStock.uom || 'Kg',
                weight: '0.00',
                serial_number: `${origSerial}${suffix}`,
                jst_number: `${transformedMotherSerial}${suffix}`,
                lot_number: selectedStock.lot_number || ''
            }
        ]);
        setSplitCount(nextIdx);
    };

    // Remove slit
    const handleRemoveSlit = (index: number) => {
        if (childItems.length <= 1) {
            toast.error("At least one converted stock is required");
            return;
        }
        const updated = childItems.filter((_, i) => i !== index).map((item, i) => ({
            ...item,
            item_index: i + 1
        }));
        setChildItems(updated);
        setSplitCount(updated.length);
    };

    // Calculate totals and tally reconciliation
    const motherWeight = Number(selectedStock?.weight || 0);
    const totalOutputWeight = childItems.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
    const scrapWeight = Math.max(0, parseFloat((motherWeight - totalOutputWeight).toFixed(2)));
    const isOverweight = totalOutputWeight > motherWeight + 0.01;
    const isTallied = !isOverweight && Math.abs(motherWeight - (totalOutputWeight + scrapWeight)) <= 0.02;

    // Save Conversion
    const handleSubmit = async () => {
        if (!selectedStock) {
            toast.error("Please select a mother stock to convert");
            return;
        }

        if (childItems.length === 0) {
            toast.error("Please configure at least one output stock");
            return;
        }

        if (isOverweight) {
            toast.error(`Total output weight (${totalOutputWeight.toFixed(2)} ${selectedStock.uom}) exceeds Mother Coil weight (${motherWeight.toFixed(2)} ${selectedStock.uom})! Mother coil weight must strictly tally with slitted coils and scraps.`);
            return;
        }

        if (totalOutputWeight <= 0) {
            toast.error("Total slit weight must be greater than zero");
            return;
        }

        if (!isTallied) {
            toast.error(`Weight tally mismatch! Mother Coil weight (${motherWeight.toFixed(2)}) must tally with Slits (${totalOutputWeight.toFixed(2)}) + Scrap (${scrapWeight.toFixed(2)}).`);
            return;
        }

        // Validate items
        const invalidItem = childItems.find(i => !i.stock_number.trim() || !i.serial_number.trim() || !i.jst_number.trim());
        if (invalidItem) {
            toast.error("Every converted item must have a valid Stock Number, Serial Number, and JST Number");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                conversion_date: new Date().toISOString().slice(0, 10),
                warehouse_id: selectedStock.warehouse_id || 1,
                po_number: selectedStock.po_number || '',
                grn_number: selectedStock.grn_number || '',
                source_item_id: selectedStock.item_id,
                source_stock_number: selectedStock.stock_number,
                source_description: selectedStock.description,
                source_uom: selectedStock.uom,
                source_weight: motherWeight,
                source_original_serial: selectedStock.serial_number,
                source_transformed_serial: transformedMotherSerial,
                source_lot_number: selectedStock.lot_number,
                split_count: childItems.length,
                extension_pattern: extensionPattern,
                total_output_weight: totalOutputWeight,
                scrap_weight: scrapWeight,
                remarks,
                items: childItems
            };

            const res = await authenticatedFetch('/api/production/stock-conversions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save stock conversion");

            toast.success("Stock Conversion saved successfully!");

            const completedData: StockConversionPDFData = {
                id: data.id,
                conversion_number: data.conversion_number,
                conversion_date: payload.conversion_date,
                warehouse_name: selectedStock.warehouse_name,
                po_number: payload.po_number,
                grn_number: payload.grn_number,
                source_stock_number: payload.source_stock_number,
                source_description: payload.source_description,
                source_uom: payload.source_uom,
                source_weight: payload.source_weight,
                source_original_serial: payload.source_original_serial,
                source_transformed_serial: payload.source_transformed_serial,
                source_lot_number: payload.source_lot_number,
                split_count: payload.split_count,
                total_output_weight: payload.total_output_weight,
                scrap_weight: payload.scrap_weight,
                remarks: payload.remarks,
                items: childItems
            };

            setCompletedConversion(completedData);
            setSuccessModalOpen(true);
            fetchAvailableStocks();
        } catch (err: any) {
            toast.error(err.message || "Failed to process stock conversion");
        } finally {
            setSubmitting(false);
        }
    };

    // Download PDF
    const handleDownloadPDF = async (convData: StockConversionPDFData | null = completedConversion) => {
        if (!convData) return;
        try {
            await generateStockConversionPDF(convData, true);
            toast.success("Stock Conversion Form downloaded");
        } catch (e: any) {
            toast.error("Failed to generate PDF: " + e.message);
        }
    };

    // Print Form
    const handlePrintForm = async (convData: StockConversionPDFData | null = completedConversion) => {
        if (!convData) return;
        try {
            const doc = await generateStockConversionPDF(convData, false);
            doc.autoPrint();
            const blobUrl = doc.output('bloburl');
            window.open(blobUrl, '_blank');
        } catch (e: any) {
            toast.error("Failed to print form: " + e.message);
        }
    };

    // View Conversion Details from History
    const handleViewHistoryItem = async (id: number) => {
        try {
            const res = await authenticatedFetch(`/api/production/stock-conversions/${id}`);
            if (res.ok) {
                const data = await res.json();
                setCompletedConversion(data);
                setSuccessModalOpen(true);
            }
        } catch (e) {
            toast.error("Failed to fetch conversion details");
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-500/20">
                            <FiScissors size={22} />
                        </div>
                        <div>
                            <h1 className={`text-2xl font-black ${theme.headingText}`}>Stock Conversion Form</h1>
                            <p className={`text-xs ${theme.textSecondary}`}>
                                Slit & convert mother stocks with extended stock numbers, JST serial transformation, and traceability to IID
                            </p>
                        </div>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-2 p-1 bg-slate-200/60 dark:bg-slate-800 rounded-xl">
                    <button
                        onClick={() => setActiveTab('form')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'form'
                                ? 'bg-blue-600 text-white shadow-md'
                                : `${theme.textSecondary} hover:${theme.textPrimary}`
                            }`}
                    >
                        <FiRepeat size={14} /> New Conversion
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === 'history'
                                ? 'bg-blue-600 text-white shadow-md'
                                : `${theme.textSecondary} hover:${theme.textPrimary}`
                            }`}
                    >
                        <FiClock size={14} /> Conversion Logs
                    </button>
                </div>
            </div>

            {activeTab === 'form' ? (
                <div className="space-y-6">
                    {/* SECTION 1: Select Mother Stock */}
                    <div className={`p-6 rounded-2xl border shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                        <div className="flex items-center justify-between border-b pb-4 mb-5 border-slate-200 dark:border-slate-800">
                            <div className="flex items-center gap-2">
                                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 text-xs font-black">
                                    1
                                </span>
                                <h2 className={`text-base font-bold ${theme.headingText}`}>Select Mother Stock / Raw Material</h2>
                            </div>
                            <span className="text-xs text-slate-500 font-medium">
                                Search by Serial No, Stock No, GRN, or PO
                            </span>
                        </div>

                        {/* Search & Stock selector */}
                        <div className="space-y-4">
                            <div className="relative">
                                <FiSearch className="absolute left-3.5 top-3.5 text-slate-400" size={16} />
                                <input
                                    type="text"
                                    placeholder="Type Serial Number (e.g. SCF001), Stock No (e.g. CL07099), GRN Number, or PO..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                        }`}
                                />
                            </div>

                            {/* Dropdown / Selection List */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-56 overflow-y-auto pr-1">
                                {loading ? (
                                    <div className="col-span-full py-6 text-center text-xs text-slate-400">
                                        Loading inventory stocks...
                                    </div>
                                ) : filteredStocks.length === 0 ? (
                                    <div className="col-span-full py-6 text-center text-xs text-slate-400">
                                        No available stocks found matching search.
                                    </div>
                                ) : (
                                    filteredStocks.map((stock, sIdx) => {
                                        const isSelected = selectedStock?.serial_number === stock.serial_number && selectedStock?.stock_number === stock.stock_number;
                                        return (
                                            <div
                                                key={sIdx}
                                                onClick={() => handleSelectStock(stock)}
                                                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${isSelected
                                                        ? 'bg-blue-50/80 border-blue-500 ring-2 ring-blue-500/20 dark:bg-blue-900/20 dark:border-blue-500'
                                                        : isDark
                                                            ? 'bg-slate-800/60 border-slate-700 hover:border-slate-600 hover:bg-slate-800'
                                                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                                    }`}
                                            >
                                                <div className="flex justify-between items-start">
                                                    <div className="font-bold text-sm text-blue-600 dark:text-blue-400 font-mono">
                                                        {stock.stock_number}
                                                    </div>
                                                    {stock.serial_number ? (
                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono font-extrabold bg-purple-100 text-purple-950 border border-purple-300 shadow-sm dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-800">
                                                            S/N: {stock.serial_number}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                                            Stock: {Number(stock.qty_on_hand || 0).toFixed(0)} {stock.uom}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className={`text-xs mt-1 truncate ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                                    {stock.description}
                                                </div>
                                                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/50">
                                                    <span>GRN: <strong className="text-slate-700 dark:text-slate-300">{stock.grn_number || '-'}</strong></span>
                                                    <span>PO: <strong className="text-slate-700 dark:text-slate-300">{stock.po_number || '-'}</strong></span>
                                                    <span>Weight: <strong className="text-blue-600">{Number(stock.weight || 0).toFixed(2)} {stock.uom}</strong></span>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* Selected Mother Stock Summary Banner */}
                        {selectedStock && (
                            <div className="mt-5 p-4 rounded-xl bg-blue-50/60 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/40">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <div className="flex items-center gap-2">
                                        <FiCheckCircle className="text-emerald-500" size={18} />
                                        <span className="font-bold text-xs uppercase tracking-wider text-blue-900 dark:text-blue-300">Selected Mother Stock:</span>
                                        <span className="font-mono font-black text-sm text-blue-700 dark:text-blue-400">{selectedStock.stock_number}</span>
                                        {selectedStock.serial_number && (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-extrabold bg-purple-100 text-purple-950 border border-purple-300 dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-800">
                                                S/N: {selectedStock.serial_number}
                                            </span>
                                        )}
                                        <span className="text-xs text-slate-600 dark:text-slate-400">({selectedStock.description})</span>
                                    </div>
                                    <div className="flex items-center gap-4 text-xs">
                                        <span>PO: <strong className="text-slate-900 dark:text-white">{selectedStock.po_number || '-'}</strong></span>
                                        <span>GRN: <strong className="text-slate-900 dark:text-white">{selectedStock.grn_number || '-'}</strong></span>
                                        <span>Total Weight: <strong className="text-blue-600 dark:text-blue-400 font-bold">{Number(selectedStock.weight).toFixed(2)} {selectedStock.uom}</strong></span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* SECTION 2: Serial Transformation & Slit Configuration */}
                    {selectedStock && (
                        <div className={`p-6 rounded-2xl border shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                            <div className="flex items-center justify-between border-b pb-4 mb-5 border-slate-200 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 text-xs font-black">
                                        2
                                    </span>
                                    <h2 className={`text-base font-bold ${theme.headingText}`}>Serial Transformation & Slit Configuration</h2>
                                </div>
                                <span className="text-xs text-slate-500 font-medium">
                                    Converts serial character to JST before slitting
                                </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Prefix Transformation */}
                                <div>
                                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Transformed Serial Prefix
                                    </label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={prefixChange}
                                            onChange={(e) => {
                                                const p = e.target.value.toUpperCase();
                                                setPrefixChange(p);
                                                const orig = selectedStock.serial_number || 'SCF001';
                                                const transformed = orig.replace(/^[A-Za-z]+/, p);
                                                handleTransformedSerialChange(transformed);
                                            }}
                                            className={`w-28 p-2.5 rounded-xl border text-sm font-mono font-bold uppercase outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                                                }`}
                                        />
                                        <input
                                            type="text"
                                            value={transformedMotherSerial}
                                            onChange={(e) => handleTransformedSerialChange(e.target.value)}
                                            placeholder="Transformed Serial"
                                            className={`flex-1 p-2.5 rounded-xl border text-sm font-mono font-bold outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-slate-800 border-slate-700 text-emerald-400' : 'bg-white border-slate-300 text-emerald-600'
                                                }`}
                                        />
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                                        Original: <strong className="text-slate-700 dark:text-slate-200 font-mono font-bold">{selectedStock.serial_number}</strong> ➔ Pre-slit: <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{transformedMotherSerial}</strong>
                                    </p>
                                </div>

                                {/* Split count */}
                                <div>
                                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Number of Slits / Output Stocks
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleCountChange(splitCount - 1)}
                                            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white font-black text-base border border-slate-300 dark:border-slate-700 transition-colors"
                                        >
                                            -
                                        </button>
                                        <input
                                            type="number"
                                            min="1"
                                            max="20"
                                            value={splitCount}
                                            onChange={(e) => handleCountChange(parseInt(e.target.value) || 1)}
                                            className={`w-20 text-center p-2 rounded-xl border text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                                                }`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleCountChange(splitCount + 1)}
                                            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white font-black text-base border border-slate-300 dark:border-slate-700 transition-colors"
                                        >
                                            +
                                        </button>
                                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 ml-2">pieces</span>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                                        1 Mother Coil ➔ <strong className="text-slate-700 dark:text-slate-200">{splitCount}</strong> Production Stocks
                                    </p>
                                </div>

                                {/* Extension Pattern */}
                                <div>
                                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                        Extension Delimiter Pattern
                                    </label>
                                    <select
                                        value={extensionPattern}
                                        onChange={(e) => handlePatternChange(e.target.value as any)}
                                        className={`w-full p-2.5 rounded-xl border text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                                            }`}
                                    >
                                        <option value="slash">Slash: /{'{n}'} (e.g. {selectedStock.stock_number}/1, /2)</option>
                                        <option value="hyphen">Hyphen: -{'{n}'} (e.g. {selectedStock.stock_number}-1, -2)</option>
                                        <option value="dot">Dot: .{'{n}'} (e.g. {selectedStock.stock_number}.1, .2)</option>
                                        <option value="alpha">Letter: /{'{A}'} (e.g. {selectedStock.stock_number}/A, /B)</option>
                                    </select>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                                        Automatically extends Stock No, Original Serial No, and JST Serial No
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SECTION 3: Converted Items Table & Weight Reconciliation */}
                    {selectedStock && childItems.length > 0 && (
                        <div className={`p-6 rounded-2xl border shadow-sm space-y-4 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 border-slate-200 dark:border-slate-800">
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 text-xs font-black">
                                        3
                                    </span>
                                    <div>
                                        <h2 className={`text-base font-bold ${theme.headingText}`}>Converted Stocks Specification</h2>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Edit individual dimensions, weights, serial numbers, and JST numbers before converting</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleEqualizeWeights}
                                        className="px-3 py-1.5 rounded-lg border text-xs font-bold text-blue-600 border-blue-200 bg-blue-50/50 hover:bg-blue-100 transition-colors"
                                    >
                                        Auto-Distribute Weight
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleAddManualSlit}
                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm"
                                    >
                                        <FiPlus size={14} /> Add Slit
                                    </button>
                                </div>
                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold uppercase tracking-wider">
                                        <tr>
                                            <th className="py-3 px-3 text-center w-10">#</th>
                                            <th className="py-3 px-3 w-40">Extended Stock No</th>
                                            <th className="py-3 px-3 min-w-[180px]">Description</th>
                                            <th className="py-3 px-3 w-16 text-center">UOM</th>
                                            <th className="py-3 px-3 w-28 text-right">Slit Weight</th>
                                            <th className="py-3 px-3 w-44 font-mono">Extended Serial No</th>
                                            <th className="py-3 px-3 w-44 font-mono">Converted JST No</th>
                                            <th className="py-3 px-3 w-10 text-center"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                                        {childItems.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                                                <td className="py-2.5 px-3 text-center font-bold text-slate-500 dark:text-slate-400">
                                                    {idx + 1}
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    <input
                                                        type="text"
                                                        value={item.stock_number}
                                                        onChange={(e) => handleChildItemChange(idx, 'stock_number', e.target.value)}
                                                        className={`w-full p-2 rounded-lg border text-xs font-mono font-bold outline-none focus:ring-1 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-blue-400' : 'bg-white border-slate-200 text-blue-600'
                                                            }`}
                                                    />
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    <input
                                                        type="text"
                                                        value={item.description}
                                                        onChange={(e) => handleChildItemChange(idx, 'description', e.target.value)}
                                                        className={`w-full p-2 rounded-lg border text-xs outline-none focus:ring-1 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'
                                                            }`}
                                                    />
                                                </td>
                                                <td className="py-2.5 px-3 text-center">
                                                    <span className="font-bold text-slate-700 dark:text-slate-200">
                                                        {item.uom}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 px-3 text-right">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        value={item.weight}
                                                        onChange={(e) => handleChildItemChange(idx, 'weight', e.target.value)}
                                                        className={`w-full p-2 text-right rounded-lg border text-xs font-bold outline-none focus:ring-1 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                                                            }`}
                                                    />
                                                </td>
                                                {/* Extended Original Serial Number */}
                                                <td className="py-2.5 px-3 font-mono">
                                                    <input
                                                        type="text"
                                                        value={item.serial_number}
                                                        onChange={(e) => handleChildItemChange(idx, 'serial_number', e.target.value)}
                                                        placeholder="Extended Serial No"
                                                        className={`w-full p-2 rounded-lg border text-xs font-mono font-bold outline-none focus:ring-1 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-blue-300' : 'bg-white border-slate-200 text-blue-800'
                                                            }`}
                                                    />
                                                </td>
                                                {/* Converted JST Serial Number */}
                                                <td className="py-2.5 px-3 font-mono">
                                                    <input
                                                        type="text"
                                                        value={item.jst_number}
                                                        onChange={(e) => handleChildItemChange(idx, 'jst_number', e.target.value)}
                                                        placeholder="Converted JST No"
                                                        className={`w-full p-2 rounded-lg border text-xs font-mono font-bold outline-none focus:ring-1 focus:ring-blue-500 ${isDark ? 'bg-slate-800 border-slate-700 text-emerald-400' : 'bg-white border-slate-200 text-emerald-700'
                                                            }`}
                                                    />
                                                </td>
                                                <td className="py-2.5 px-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveSlit(idx)}
                                                        className="text-red-400 hover:text-red-600 transition-colors p-1"
                                                        title="Delete slit"
                                                    >
                                                        <FiTrash2 size={14} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Weight Reconciliation Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700">
                                <div className="flex items-center gap-6 text-xs flex-wrap">
                                    <div>
                                        <span className="text-slate-600 dark:text-slate-300 font-semibold block text-[11px] uppercase tracking-wider mb-0.5">Mother Coil Weight:</span>
                                        <span className="font-black text-sm text-slate-900 dark:text-white">
                                            {motherWeight.toFixed(2)} {selectedStock.uom}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-600 dark:text-slate-300 font-semibold block text-[11px] uppercase tracking-wider mb-0.5">Total Slit Output Weight:</span>
                                        <span className="font-black text-sm text-blue-600 dark:text-blue-400">
                                            {totalOutputWeight.toFixed(2)} {selectedStock.uom}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-600 dark:text-slate-300 font-semibold block text-[11px] uppercase tracking-wider mb-0.5">Scrap / Edge Trim Loss:</span>
                                        <span className={`font-black text-sm ${scrapWeight > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                            {scrapWeight.toFixed(2)} {selectedStock.uom}
                                        </span>
                                    </div>
                                    <div className="pl-4 border-l border-slate-300 dark:border-slate-700">
                                        <span className="text-slate-600 dark:text-slate-300 font-semibold block text-[11px] uppercase tracking-wider mb-0.5">Reconciliation Tally:</span>
                                        {isOverweight ? (
                                            <span className="inline-flex items-center gap-1 font-black text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1 rounded-md border border-rose-300 dark:border-rose-800">
                                                <FiAlertCircle size={13} /> Overweight by +{(totalOutputWeight - motherWeight).toFixed(2)} {selectedStock.uom}
                                            </span>
                                        ) : isTallied ? (
                                            <span className="inline-flex items-center gap-1 font-black text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-300 dark:border-emerald-700">
                                                <FiCheckCircle size={13} /> Mother Coil Tallied ({motherWeight.toFixed(2)} = {(totalOutputWeight + scrapWeight).toFixed(2)})
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 font-black text-xs text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 px-2.5 py-1 rounded-md border border-amber-300 dark:border-amber-700">
                                                <FiAlertCircle size={13} /> Tally Discrepancy
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                                        Next Step: <strong className="text-slate-900 dark:text-white font-bold">Issue to IID for Production</strong>
                                    </span>
                                </div>
                            </div>

                            {/* Remarks */}
                            <div>
                                <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                                    Conversion Remarks / Cutting Notes
                                </label>
                                <textarea
                                    rows={2}
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder="Enter operator notes, slit width details, or machine remarks..."
                                    className={`w-full p-2.5 rounded-xl border text-xs outline-none focus:ring-2 focus:ring-blue-500/50 ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                                        }`}
                                />
                            </div>

                            {/* Action Buttons */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setSelectedStock(null)}
                                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    <FiScissors size={15} /> {submitting ? 'Converting...' : 'Execute Stock Conversion'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                /* HISTORY TAB */
                <div className={`p-6 rounded-2xl border shadow-sm ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className={`text-base font-bold ${theme.headingText}`}>Stock Conversion History & Slit Logs</h2>
                        <button
                            onClick={fetchHistory}
                            className="text-xs font-bold text-blue-600 hover:underline"
                        >
                            Refresh Logs
                        </button>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold uppercase">
                                <tr>
                                    <th className="py-3 px-3">Conversion No</th>
                                    <th className="py-3 px-3">Date</th>
                                    <th className="py-3 px-3">Mother Stock</th>
                                    <th className="py-3 px-3">Original S/N</th>
                                    <th className="py-3 px-3">Transformed S/N (JST)</th>
                                    <th className="py-3 px-3 text-center">Output Slits</th>
                                    <th className="py-3 px-3 text-right">Mother Wt</th>
                                    <th className="py-3 px-3 text-right">Output Wt</th>
                                    <th className="py-3 px-3 text-center">Status</th>
                                    <th className="py-3 px-3 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {historyLoading ? (
                                    <tr>
                                        <td colSpan={10} className="py-8 text-center text-slate-400">Loading conversion history...</td>
                                    </tr>
                                ) : historyList.length === 0 ? (
                                    <tr>
                                        <td colSpan={10} className="py-8 text-center text-slate-400">No stock conversions recorded yet.</td>
                                    </tr>
                                ) : (
                                    historyList.map((row) => (
                                        <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <td className="py-3 px-3 font-mono font-bold text-blue-600">{row.conversion_number}</td>
                                            <td className="py-3 px-3">{formatDate(row.conversion_date)}</td>
                                            <td className="py-3 px-3 font-bold">{row.source_stock_number}</td>
                                            <td className="py-3 px-3 font-mono">{row.source_original_serial || '-'}</td>
                                            <td className="py-3 px-3 font-mono font-bold text-emerald-600">{row.source_transformed_serial || '-'}</td>
                                            <td className="py-3 px-3 text-center">
                                                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold">
                                                    {row.child_item_count || row.split_count} Slits
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-right font-medium">{Number(row.source_weight).toFixed(2)}</td>
                                            <td className="py-3 px-3 text-right font-bold text-blue-600">{Number(row.total_output_weight).toFixed(2)}</td>
                                            <td className="py-3 px-3 text-center">
                                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${row.status === 'Issued to IID'
                                                        ? 'bg-purple-100 text-purple-700 border border-purple-200'
                                                        : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                                    }`}>
                                                    {row.status}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-center">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <button
                                                        onClick={() => handleViewHistoryItem(row.id)}
                                                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                                                        title="View & Print Form"
                                                    >
                                                        <FiEye size={13} />
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/production/internal-issues/create?conversion_id=${row.id}`)}
                                                        className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                                                        title="Proceed to IID (Internal Issue)"
                                                    >
                                                        <FiArrowRight size={13} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* SUCCESS / PRINT MODAL */}
            <AnimatePresence>
                {successModalOpen && completedConversion && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className={`w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                                }`}
                        >
                            {/* Modal Header */}
                            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white text-center">
                                <div className="inline-flex p-3 rounded-full bg-white/20 backdrop-blur-md mb-2">
                                    <FiCheckCircle size={32} />
                                </div>
                                <h3 className="text-xl font-black">Stock Conversion Completed!</h3>
                                <p className="text-xs text-blue-100 mt-1">
                                    Document Sequence: <strong className="text-white font-mono">{completedConversion.conversion_number}</strong>
                                </p>
                            </div>

                            {/* Modal Body */}
                            <div className="p-6 space-y-4">
                                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Mother Stock:</span>
                                        <span className="font-bold font-mono">{completedConversion.source_stock_number}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Original Serial:</span>
                                        <span className="font-mono">{completedConversion.source_original_serial}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Transformed JST Serial:</span>
                                        <span className="font-mono font-bold text-emerald-600">{completedConversion.source_transformed_serial}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Converted Child Stocks:</span>
                                        <span className="font-bold text-blue-600">{completedConversion.items?.length || completedConversion.split_count} Slits Generated</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Total Output Weight:</span>
                                        <span className="font-bold">{Number(completedConversion.total_output_weight).toFixed(2)} {completedConversion.source_uom || 'Kg'}</span>
                                    </div>
                                </div>

                                <p className="text-xs text-slate-500 text-center">
                                    The converted stock numbers and JST serial numbers are now active in the system. You can download or print the conversion form, or directly proceed to <strong>IID (Internal Issue)</strong> to issue these stocks to the production line.
                                </p>

                                {/* Action Buttons */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                                    <button
                                        onClick={() => handleDownloadPDF(completedConversion)}
                                        className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-all shadow-md active:scale-95"
                                    >
                                        <FiDownload size={15} /> Download PDF
                                    </button>
                                    <button
                                        onClick={() => handlePrintForm(completedConversion)}
                                        className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all shadow-md active:scale-95"
                                    >
                                        <FiPrinter size={15} /> Print Form
                                    </button>
                                    <button
                                        onClick={() => {
                                            setSuccessModalOpen(false);
                                            navigate(`/production/internal-issues/create?conversion_id=${completedConversion.id}`);
                                        }}
                                        className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-md active:scale-95"
                                    >
                                        Proceed to IID <FiArrowRight size={15} />
                                    </button>
                                </div>

                                <div className="text-center pt-2">
                                    <button
                                        onClick={() => setSuccessModalOpen(false)}
                                        className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
                                    >
                                        Close Window
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

/*
En Moochava pechava 
    Per Sollum Azhagava
Enakulla Kalakura 
    Oxygen Alavava

Yar Ava Yar Ava 
    Nooothuku Noorava
Ava than En Avala...
*/

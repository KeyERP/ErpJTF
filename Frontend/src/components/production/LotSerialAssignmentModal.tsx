import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiZap, FiClipboard, FiCamera, FiList, FiTrash2, FiPlus, FiCheck, FiAlertTriangle } from 'react-icons/fi';
import toast from 'react-hot-toast';

export interface SerialItemUnit {
    lot_no: string;
    serial_no: string;
}

interface LotSerialAssignmentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (items: SerialItemUnit[], summaryLot: string, summarySerial: string) => void;
    stockNumber: string;
    description: string;
    targetQty: number;
    initialSerialItems?: SerialItemUnit[];
    initialLotNo?: string;
    initialSerialNo?: string;
    isDark: boolean;
}

export const LotSerialAssignmentModal: React.FC<LotSerialAssignmentModalProps> = ({
    isOpen,
    onClose,
    onSave,
    stockNumber,
    description,
    targetQty,
    initialSerialItems = [],
    initialLotNo = '',
    initialSerialNo = '',
    isDark
}) => {
    const [activeTab, setActiveTab] = useState<'range' | 'paste' | 'scanner' | 'list'>('range');
    const [serials, setSerials] = useState<SerialItemUnit[]>([]);
    
    // Auto Range Generator State
    const [rangeLotNo, setRangeLotNo] = useState(initialLotNo || '');
    const [prefix, setPrefix] = useState('SN-');
    const [startNum, setStartNum] = useState<number>(1001);
    const [padLength, setPadLength] = useState<number>(4);
    const [genCount, setGenCount] = useState<number>(targetQty || 1);

    // Bulk Paste State
    const [pasteLotNo, setPasteLotNo] = useState(initialLotNo || '');
    const [pasteText, setPasteText] = useState('');

    // Scanner State
    const [scanLotNo, setScanLotNo] = useState(initialLotNo || '');
    const [scanInput, setScanInput] = useState('');
    const scanInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            if (initialSerialItems && initialSerialItems.length > 0) {
                setSerials([...initialSerialItems]);
            } else if (initialLotNo || initialSerialNo) {
                if (initialSerialNo) {
                    setSerials([{ lot_no: initialLotNo, serial_no: initialSerialNo }]);
                }
            } else {
                setSerials([]);
            }
            setGenCount(targetQty || 1);
            if (initialLotNo) {
                setRangeLotNo(initialLotNo);
                setPasteLotNo(initialLotNo);
                setScanLotNo(initialLotNo);
            }
        }
    }, [isOpen, initialSerialItems, initialLotNo, initialSerialNo, targetQty]);

    useEffect(() => {
        if (activeTab === 'scanner' && scanInputRef.current) {
            scanInputRef.current.focus();
        }
    }, [activeTab]);

    if (!isOpen) return null;

    // 1. Auto Range Generator Logic
    const handleGenerateRange = () => {
        if (!rangeLotNo.trim()) {
            toast.error("Please specify a Lot Number for the range");
            return;
        }
        if (genCount <= 0) {
            toast.error("Generation count must be greater than 0");
            return;
        }

        const generated: SerialItemUnit[] = [];
        for (let i = 0; i < genCount; i++) {
            const num = (startNum + i).toString().padStart(padLength, '0');
            const sn = `${prefix}${num}`;
            generated.push({
                lot_no: rangeLotNo.trim(),
                serial_no: sn
            });
        }

        setSerials(generated);
        toast.success(`Successfully generated ${generated.length} serial numbers!`);
        setActiveTab('list');
    };

    // 2. Bulk Paste Logic
    const handleImportPaste = () => {
        if (!pasteText.trim()) {
            toast.error("Please paste serial numbers into the text area");
            return;
        }

        const lines = pasteText
            .split(/[\n,;]+/)
            .map(s => s.trim())
            .filter(Boolean);

        if (lines.length === 0) {
            toast.error("No valid serial numbers found");
            return;
        }

        const imported: SerialItemUnit[] = lines.map(line => {
            if (line.includes('\t') || line.includes('|')) {
                const parts = line.split(/[\t|]/).map(p => p.trim());
                return { lot_no: parts[0] || pasteLotNo || 'LOT-DEFAULT', serial_no: parts[1] || parts[0] };
            }
            return { lot_no: pasteLotNo.trim() || 'LOT-DEFAULT', serial_no: line };
        });

        setSerials(prev => [...prev, ...imported]);
        toast.success(`Imported ${imported.length} serial numbers!`);
        setPasteText('');
        setActiveTab('list');
    };

    // 3. Barcode Scanner Key Press Logic
    const handleScanKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && scanInput.trim()) {
            e.preventDefault();
            const scannedSn = scanInput.trim();
            const lot = scanLotNo.trim() || 'LOT-DEFAULT';

            if (serials.some(s => s.serial_no.toLowerCase() === scannedSn.toLowerCase())) {
                toast.error(`Serial number "${scannedSn}" already scanned!`, { icon: '⚠️' });
            } else {
                setSerials(prev => [...prev, { lot_no: lot, serial_no: scannedSn }]);
                toast.success(`Scanned: ${scannedSn}`, { duration: 1500 });
            }
            setScanInput('');
        }
    };

    // Manual Serial List Management
    const handleUpdateRow = (index: number, field: keyof SerialItemUnit, val: string) => {
        const copy = [...serials];
        copy[index][field] = val;
        setSerials(copy);
    };

    const handleRemoveRow = (index: number) => {
        setSerials(prev => prev.filter((_, i) => i !== index));
    };

    const handleAddManualRow = () => {
        const lastLot = serials.length > 0 ? serials[serials.length - 1].lot_no : (initialLotNo || '');
        setSerials(prev => [...prev, { lot_no: lastLot, serial_no: '' }]);
    };

    const handleSaveAndApply = () => {
        const validSerials = serials.filter(s => s.serial_no.trim() !== '');
        if (validSerials.length === 0) {
            toast.error("Please add at least one valid serial number");
            return;
        }

        const uniqueLots = Array.from(new Set(validSerials.map(s => s.lot_no).filter(Boolean)));
        const summaryLot = uniqueLots.length === 1 ? uniqueLots[0] : `${uniqueLots.length} Lots (${uniqueLots.join(', ')})`;

        let summarySerial = '';
        if (validSerials.length === 1) {
            summarySerial = validSerials[0].serial_no;
        } else {
            const first = validSerials[0].serial_no;
            const last = validSerials[validSerials.length - 1].serial_no;
            summarySerial = `${validSerials.length} Serials (${first} ... ${last})`;
        }

        onSave(validSerials, summaryLot, summarySerial);
        toast.success(`Recorded ${validSerials.length} serial numbers for item!`);
        onClose();
    };

    const isQtyMatched = serials.length === targetQty;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className={`w-full max-w-4xl rounded-2xl shadow-2xl border overflow-hidden flex flex-col max-h-[90vh] ${
                        isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-slate-900'
                    }`}
                >
                    {/* Header */}
                    <div className={`p-6 border-b flex justify-between items-start ${isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'}`}>
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-red-500/10 text-red-500 border border-red-500/20">
                                    {stockNumber || 'STOCK ITEM'}
                                </span>
                                <h2 className="text-xl font-bold">{description}</h2>
                            </div>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Target Issue Quantity: <span className="font-bold text-red-500">{targetQty} pcs</span> | Mandatory Lot & Serial Tracking
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-600'}`}
                        >
                            <FiX size={20} />
                        </button>
                    </div>

                    {/* Mode Navigation Tabs */}
                    <div className={`flex border-b text-xs font-semibold px-6 pt-3 gap-2 ${isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50/50'}`}>
                        <button
                            onClick={() => setActiveTab('range')}
                            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all ${
                                activeTab === 'range'
                                    ? 'border-red-500 text-red-500 font-bold'
                                    : 'border-transparent text-slate-400 hover:text-slate-300'
                            }`}
                        >
                            <FiZap size={16} /> ⚡ Auto Range Generator
                        </button>
                        <button
                            onClick={() => setActiveTab('paste')}
                            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all ${
                                activeTab === 'paste'
                                    ? 'border-red-500 text-red-500 font-bold'
                                    : 'border-transparent text-slate-400 hover:text-slate-300'
                            }`}
                        >
                            <FiClipboard size={16} /> 📋 Bulk Copy / Paste
                        </button>
                        <button
                            onClick={() => setActiveTab('scanner')}
                            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all ${
                                activeTab === 'scanner'
                                    ? 'border-red-500 text-red-500 font-bold'
                                    : 'border-transparent text-slate-400 hover:text-slate-300'
                            }`}
                        >
                            <FiCamera size={16} /> 📷 Barcode Scanner
                        </button>
                        <button
                            onClick={() => setActiveTab('list')}
                            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all ${
                                activeTab === 'list'
                                    ? 'border-red-500 text-red-500 font-bold'
                                    : 'border-transparent text-slate-400 hover:text-slate-300'
                            }`}
                        >
                            <FiList size={16} /> 📝 Configured List ({serials.length})
                        </button>
                    </div>

                    {/* Tab Content Body */}
                    <div className="p-6 overflow-y-auto flex-1">
                        {/* 1. AUTO RANGE GENERATOR */}
                        {activeTab === 'range' && (
                            <div className="space-y-5">
                                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs flex items-center gap-3">
                                    <FiZap size={24} className="shrink-0" />
                                    <span>
                                        Instantly generate sequential serial numbers for large batch issues (e.g., 100 pcs). Perfect for manufacturing batches sharing a common Lot Number.
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold mb-2">Lot Number (Mandatory)</label>
                                        <input
                                            type="text"
                                            value={rangeLotNo}
                                            onChange={e => setRangeLotNo(e.target.value)}
                                            placeholder="e.g. LOT-2026-09"
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                            }`}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-2">Serial Number Prefix</label>
                                        <input
                                            type="text"
                                            value={prefix}
                                            onChange={e => setPrefix(e.target.value)}
                                            placeholder="e.g. SN- or BATCH-"
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                            }`}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-2">Start Number</label>
                                        <input
                                            type="number"
                                            value={startNum}
                                            onChange={e => setStartNum(parseInt(e.target.value) || 1)}
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 text-sm ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                            }`}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-2">Number Padding (Digits)</label>
                                        <select
                                            value={padLength}
                                            onChange={e => setPadLength(parseInt(e.target.value))}
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 text-sm ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                            }`}
                                        >
                                            <option value={1}>No Zero Padding (1, 2, 3...)</option>
                                            <option value={3}>3 Digits (001, 002...)</option>
                                            <option value={4}>4 Digits (0001, 0002...)</option>
                                            <option value={6}>6 Digits (000001, 000002...)</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-2">
                                        <label className="block text-xs font-semibold mb-2">Quantity to Generate</label>
                                        <input
                                            type="number"
                                            value={genCount}
                                            onChange={e => setGenCount(parseInt(e.target.value) || 1)}
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 text-sm ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                            }`}
                                        />
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl border border-dashed flex justify-between items-center text-xs font-mono">
                                    <span>Preview Range:</span>
                                    <span className="font-bold text-emerald-400">
                                        {rangeLotNo || 'LOT-???'} | {prefix}{(startNum).toString().padStart(padLength, '0')} ... {prefix}{(startNum + Math.max(0, genCount - 1)).toString().padStart(padLength, '0')} ({genCount} pcs)
                                    </span>
                                </div>

                                <button
                                    onClick={handleGenerateRange}
                                    className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/20 flex items-center justify-center gap-2 transition-all"
                                >
                                    <FiZap size={18} /> GENERATE {genCount} SERIAL NUMBERS
                                </button>
                            </div>
                        )}

                        {/* 2. BULK COPY / PASTE */}
                        {activeTab === 'paste' && (
                            <div className="space-y-4">
                                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs">
                                    Copy and paste serial numbers directly from Excel, CSV, or Notepad (separated by line or comma).
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-2">Apply Shared Lot Number</label>
                                    <input
                                        type="text"
                                        value={pasteLotNo}
                                        onChange={e => setPasteLotNo(e.target.value)}
                                        placeholder="e.g. LOT-2026-09"
                                        className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm ${
                                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                        }`}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold mb-2">Paste Serial Numbers (100 lines)</label>
                                    <textarea
                                        rows={8}
                                        value={pasteText}
                                        onChange={e => setPasteText(e.target.value)}
                                        placeholder={`SN-1001\nSN-1002\nSN-1003\n...`}
                                        className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-mono text-xs ${
                                            isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                        }`}
                                    />
                                </div>
                                <button
                                    onClick={handleImportPaste}
                                    className="w-full py-3.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 transition-all"
                                >
                                    <FiClipboard size={18} /> IMPORT PASTED SERIALS
                                </button>
                            </div>
                        )}

                        {/* 3. BARCODE SCANNER */}
                        {activeTab === 'scanner' && (
                            <div className="space-y-4">
                                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-3">
                                    <FiCamera size={24} className="shrink-0" />
                                    <span>
                                        Ready for continuous scanning! Point your handheld barcode scanner at the product serial labels. Each scan automatically adds the item to the list.
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold mb-2">Active Lot Number</label>
                                        <input
                                            type="text"
                                            value={scanLotNo}
                                            onChange={e => setScanLotNo(e.target.value)}
                                            placeholder="e.g. LOT-2026-09"
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200'
                                            }`}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold mb-2">Scan Barcode / QR Code</label>
                                        <input
                                            ref={scanInputRef}
                                            type="text"
                                            value={scanInput}
                                            onChange={e => setScanInput(e.target.value)}
                                            onKeyDown={handleScanKeyDown}
                                            placeholder="Scan here & press Enter..."
                                            className={`w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-sm font-bold ring-2 ring-emerald-500/40 ${
                                                isDark ? 'bg-slate-800 border-slate-700 text-emerald-400' : 'bg-slate-50 border-slate-200 text-emerald-600'
                                            }`}
                                        />
                                    </div>
                                </div>
                                <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 text-center font-mono text-sm">
                                    Current Scanned Count: <span className="text-emerald-400 font-bold text-lg">{serials.length} / {targetQty}</span>
                                </div>
                            </div>
                        )}

                        {/* 4. CONFIGURED LIST TABLE */}
                        {activeTab === 'list' && (
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-xs font-semibold">Configured Serials ({serials.length} recorded)</span>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleAddManualRow}
                                            className="px-3 py-1.5 text-xs bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-1 font-semibold"
                                        >
                                            <FiPlus /> Add Single Serial
                                        </button>
                                        <button
                                            onClick={() => setSerials([])}
                                            className="px-3 py-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg flex items-center gap-1 font-semibold border border-red-500/20"
                                        >
                                            <FiTrash2 /> Clear All
                                        </button>
                                    </div>
                                </div>

                                <div className="border rounded-xl overflow-hidden max-h-[350px] overflow-y-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead className={`uppercase sticky top-0 font-bold ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                                            <tr>
                                                <th className="px-4 py-3 w-12 text-center">#</th>
                                                <th className="px-4 py-3">Lot Number</th>
                                                <th className="px-4 py-3">Unique Serial Number</th>
                                                <th className="px-4 py-3 w-16 text-center">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800">
                                            {serials.length === 0 ? (
                                                <tr>
                                                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                                                        No serial numbers added yet. Use Auto Generator or Paste mode above.
                                                    </td>
                                                </tr>
                                            ) : (
                                                serials.map((s, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-800/40">
                                                        <td className="px-4 py-2 font-mono text-center text-slate-500">{idx + 1}</td>
                                                        <td className="px-4 py-2">
                                                            <input
                                                                type="text"
                                                                value={s.lot_no}
                                                                onChange={e => handleUpdateRow(idx, 'lot_no', e.target.value)}
                                                                className={`w-full p-1.5 border rounded outline-none font-mono text-xs ${
                                                                    isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200'
                                                                }`}
                                                            />
                                                        </td>
                                                        <td className="px-4 py-2">
                                                            <input
                                                                type="text"
                                                                value={s.serial_no}
                                                                onChange={e => handleUpdateRow(idx, 'serial_no', e.target.value)}
                                                                className={`w-full p-1.5 border rounded outline-none font-mono text-xs font-semibold ${
                                                                    isDark ? 'bg-slate-800 border-slate-700 text-emerald-400' : 'bg-white border-slate-200 text-emerald-600'
                                                                }`}
                                                            />
                                                        </td>
                                                        <td className="px-4 py-2 text-center">
                                                            <button
                                                                onClick={() => handleRemoveRow(idx)}
                                                                className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded"
                                                            >
                                                                <FiTrash2 size={14} />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer Controls & Status */}
                    <div className={`p-4 border-t flex flex-col md:flex-row justify-between items-center gap-4 ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-200 bg-slate-50'}`}>
                        <div className="flex items-center gap-2">
                            <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                                isQtyMatched 
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}>
                                {isQtyMatched ? <FiCheck /> : <FiAlertTriangle />}
                                {serials.length} / {targetQty} Recorded
                            </span>
                            {!isQtyMatched && (
                                <span className="text-xs text-amber-400">
                                    (Issued quantity is {targetQty})
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={onClose}
                                className={`px-5 py-2.5 rounded-xl font-semibold text-xs transition-colors ${
                                    isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                                }`}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveAndApply}
                                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all"
                            >
                                <FiCheck size={16} /> SAVE & APPLY ({serials.length} SERIALS)
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    FiX, FiPlus, FiTrash2, FiCpu, FiHash, FiFileText, 
    FiUpload, FiZap, FiAlertCircle, FiCheckCircle 
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useTheme } from '@/contexts/ThemeContext';

interface BatchData {
    batch_number: string;
    quantity: number;
    expiry_date: string;
    serials: string[];
}

interface BatchSerialModalProps {
    isOpen: boolean;
    onClose: () => void;
    itemName: string;
    totalQuantity: number;
    initialBatches?: BatchData[];
    onSave: (batches: BatchData[]) => void;
}

const BatchSerialModal: React.FC<BatchSerialModalProps> = ({ 
    isOpen, onClose, itemName, totalQuantity, initialBatches, onSave 
}) => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [batches, setBatches] = useState<BatchData[]>(
        initialBatches && initialBatches.length > 0 
        ? initialBatches 
        : [{ batch_number: '', quantity: totalQuantity, expiry_date: '', serials: [] }]
    );
    const [activeBatchIndex, setActiveBatchIndex] = useState(0);
    const [entryMethod, setEntryMethod] = useState<'manual' | 'range' | 'csv'>('manual');

    // Range generation state
    const [rangePrefix, setRangePrefix] = useState('');
    const [rangeStart, setRangeStart] = useState(1);
    const [rangeEnd, setRangeEnd] = useState(1);

    // Manual entry state
    const [manualSerials, setManualSerials] = useState('');

    const currentBatch = batches[activeBatchIndex];

    useEffect(() => {
        if (currentBatch) {
            setManualSerials(currentBatch.serials.join('\n'));
        }
    }, [activeBatchIndex]);

    const handleAddBatch = () => {
        setBatches([...batches, { batch_number: '', quantity: 0, expiry_date: '', serials: [] }]);
        setActiveBatchIndex(batches.length);
    };

    const handleRemoveBatch = (index: number) => {
        if (batches.length > 1) {
            const newBatches = batches.filter((_, i) => i !== index);
            setBatches(newBatches);
            setActiveBatchIndex(Math.max(0, index - 1));
        }
    };

    const updateBatch = (index: number, field: keyof BatchData, value: any) => {
        const newBatches = [...batches];
        newBatches[index] = { ...newBatches[index], [field]: value };
        setBatches(newBatches);
    };

    const handleApplyManual = () => {
        const serials = manualSerials.split(/[\n,]/).map(s => s.trim()).filter(s => s !== '');
        updateBatch(activeBatchIndex, 'serials', serials);
        toast.success(`Applied ${serials.length} serial numbers`);
    };

    const handleGenerateRange = () => {
        const count = rangeEnd - rangeStart + 1;
        if (count <= 0) {
            toast.error("Invalid range");
            return;
        }
        if (count > 2000) {
            toast.error("Range too large (max 2000 at once)");
            return;
        }

        const newSerials: string[] = [];
        const padding = String(rangeEnd).length;
        for (let i = rangeStart; i <= rangeEnd; i++) {
            const sn = `${rangePrefix}${String(i).padStart(padding, '0')}`;
            newSerials.push(sn);
        }

        updateBatch(activeBatchIndex, 'serials', newSerials);
        setManualSerials(newSerials.join('\n'));
        toast.success(`Generated ${newSerials.length} serial numbers`);
    };

    const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            const serials = text.split(/[\r\n,]+/).map(s => s.trim()).filter(s => s !== '');
            updateBatch(activeBatchIndex, 'serials', serials);
            setManualSerials(serials.join('\n'));
            toast.success(`Uploaded ${serials.length} serial numbers`);
        };
        reader.readAsText(file);
    };

    const totalBatchQty = useMemo(() => batches.reduce((sum, b) => sum + Number(b.quantity || 0), 0), [batches]);
    const isValid = useMemo(() => {
        const qtyMatch = Math.abs(totalBatchQty - totalQuantity) < 0.01;
        const serialsMatch = batches.every(b => b.serials.length === Math.round(Number(b.quantity)));
        const batchNumbersFilled = batches.every(b => b.batch_number.trim() !== '');
        return qtyMatch && serialsMatch && batchNumbersFilled;
    }, [batches, totalBatchQty, totalQuantity]);

    const handleSave = () => {
        if (!isValid) {
            if (totalBatchQty !== totalQuantity) {
                toast.error(`Total batch quantity (${totalBatchQty}) must equal item quantity (${totalQuantity})`);
                return;
            }
            toast.error("Please ensure all batches have correct number of serials and batch numbers");
            return;
        }
        onSave(batches);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className={`absolute inset-0 ${isDark ? 'bg-slate-950/80' : 'bg-slate-900/40'} backdrop-blur-md`}
                />
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className={`relative w-full max-w-6xl max-h-[90vh] ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'} border rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col`}
                >
                    {/* Header */}
                    <div className={`p-6 border-b ${isDark ? 'border-slate-800 bg-gradient-to-r from-indigo-600/20 to-blue-600/20' : 'border-slate-200 bg-gradient-to-r from-indigo-50 to-blue-50'} flex justify-between items-center`}>
                        <div>
                            <h2 className="text-2xl font-black flex items-center gap-3">
                                <FiCpu className="text-indigo-600 dark:text-indigo-400" />
                                Batch & Serial Management
                            </h2>
                            <p className={`text-sm font-medium mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {itemName} • Total Required: <span className="text-indigo-600 dark:text-indigo-400 font-bold">{totalQuantity}</span>
                            </p>
                        </div>
                        <button onClick={onClose} className={`p-3 rounded-full transition-colors ${isDark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'}`}>
                            <FiX size={24} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
                        {/* Sidebar: Batch List */}
                        <div className={`w-full md:w-80 border-r ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50/50'} p-6 overflow-y-auto`}>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className={`text-xs font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Batches</h3>
                                <button onClick={handleAddBatch} className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors">
                                    <FiPlus size={20} />
                                </button>
                            </div>
                            <div className="space-y-3">
                                {batches.map((batch, idx) => (
                                    <div 
                                        key={idx}
                                        onClick={() => setActiveBatchIndex(idx)}
                                        className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                                            activeBatchIndex === idx 
                                            ? isDark 
                                                ? 'bg-indigo-600/10 border-indigo-500 shadow-lg shadow-indigo-500/10' 
                                                : 'bg-indigo-50 border-indigo-500 shadow-md shadow-indigo-500/10'
                                            : isDark 
                                                ? 'bg-slate-800/40 border-slate-700 hover:border-slate-500' 
                                                : 'bg-white border-slate-200 hover:border-slate-300'
                                        }`}
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Batch {idx + 1}</span>
                                            {batches.length > 1 && (
                                                <button onClick={(e) => { e.stopPropagation(); handleRemoveBatch(idx); }} className="text-rose-500 hover:text-rose-600">
                                                    <FiTrash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                        <div className={`text-sm font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{batch.batch_number || 'Unnamed Batch'}</div>
                                        <div className="flex justify-between items-center mt-2">
                                            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{batch.serials.length} / {batch.quantity} Serials</span>
                                            {batch.serials.length === Math.round(batch.quantity) && batch.quantity > 0 ? (
                                                <FiCheckCircle className="text-emerald-500" />
                                            ) : (
                                                <FiAlertCircle className="text-amber-500" />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className={`mt-8 p-4 rounded-2xl border ${isDark ? 'bg-slate-800/30 border-slate-700/50' : 'bg-slate-100/70 border-slate-200'}`}>
                                <div className="flex justify-between text-xs font-bold mb-1">
                                    <span className={`uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Total Assigned</span>
                                    <span className={totalBatchQty === totalQuantity ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-rose-400' : 'text-rose-600')}>
                                        {totalBatchQty} / {totalQuantity}
                                    </span>
                                </div>
                                <div className={`h-1.5 w-full ${isDark ? 'bg-slate-700' : 'bg-slate-200'} rounded-full overflow-hidden`}>
                                    <div 
                                        className={`h-full transition-all ${totalBatchQty === totalQuantity ? 'bg-emerald-500' : 'bg-indigo-500'}`} 
                                        style={{ width: `${Math.min(100, (totalBatchQty / totalQuantity) * 100)}%` }} 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Main Content: Current Batch Details */}
                        <div className={`flex-1 p-8 overflow-y-auto ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
                            {currentBatch ? (
                                <div className="max-w-3xl mx-auto space-y-8">
                                    {/* Batch Details Form */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div>
                                            <label className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'} mb-2 block`}>Batch / Lot Number</label>
                                            <input
                                                type="text"
                                                value={currentBatch.batch_number}
                                                onChange={(e) => updateBatch(activeBatchIndex, 'batch_number', e.target.value)}
                                                placeholder="e.g. BATCH-2024-001"
                                                className={`w-full ${isDark ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-xl px-4 py-3 focus:border-indigo-500 outline-none transition-all`}
                                            />
                                        </div>
                                        <div>
                                            <label className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'} mb-2 block`}>Quantity</label>
                                            <input
                                                type="number"
                                                value={currentBatch.quantity}
                                                onChange={(e) => updateBatch(activeBatchIndex, 'quantity', Number(e.target.value))}
                                                className={`w-full ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-xl px-4 py-3 focus:border-indigo-500 outline-none transition-all`}
                                            />
                                        </div>
                                        <div>
                                            <label className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'} mb-2 block`}>Expiry Date</label>
                                            <input
                                                type="date"
                                                value={currentBatch.expiry_date}
                                                onChange={(e) => updateBatch(activeBatchIndex, 'expiry_date', e.target.value)}
                                                className={`w-full ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'} border rounded-xl px-4 py-3 focus:border-indigo-500 outline-none transition-all`}
                                            />
                                        </div>
                                    </div>

                                    {/* Serial Entry Methods */}
                                    <div className={`border-t ${isDark ? 'border-slate-800' : 'border-slate-200'} pt-8`}>
                                        <div className={`flex gap-1 p-1 ${isDark ? 'bg-slate-800/50' : 'bg-slate-100'} rounded-2xl w-fit mb-6`}>
                                            {[
                                                { id: 'manual', icon: <FiFileText />, label: 'Manual List' },
                                                { id: 'range', icon: <FiZap />, label: 'Generate Range' },
                                                { id: 'csv', icon: <FiUpload />, label: 'Upload CSV' }
                                            ].map(method => (
                                                <button
                                                    key={method.id}
                                                    onClick={() => setEntryMethod(method.id as any)}
                                                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                                                        entryMethod === method.id 
                                                        ? 'bg-indigo-600 text-white shadow-lg' 
                                                        : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-900'
                                                    }`}
                                                >
                                                    {method.icon} {method.label}
                                                </button>
                                            ))}
                                        </div>

                                        {entryMethod === 'manual' && (
                                            <div className="space-y-4">
                                                <div className="relative">
                                                    <textarea
                                                        value={manualSerials}
                                                        onChange={(e) => setManualSerials(e.target.value)}
                                                        placeholder="Enter serial numbers separated by commas or new lines..."
                                                        className={`w-full h-64 ${isDark ? 'bg-slate-800/30 border-slate-700 text-white placeholder-slate-600' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-[2rem] p-6 focus:border-indigo-500 outline-none transition-all font-mono text-sm resize-none`}
                                                    />
                                                    <div className={`absolute bottom-4 right-6 text-[10px] font-bold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                                        {manualSerials.split(/[\n,]/).filter(s => s.trim()).length} serials detected
                                                    </div>
                                                </div>
                                                <button onClick={handleApplyManual} className={`px-8 py-3 ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'} rounded-xl text-xs font-black uppercase tracking-widest transition-all`}>
                                                    Apply Serials
                                                </button>
                                            </div>
                                        )}

                                        {entryMethod === 'range' && (
                                            <div className={`p-8 ${isDark ? 'bg-slate-800/30 border-slate-700' : 'bg-slate-50 border-slate-200'} border rounded-[2rem] grid grid-cols-1 md:grid-cols-3 gap-8`}>
                                                <div>
                                                    <label className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'} mb-2 block`}>Prefix</label>
                                                    <input
                                                        type="text"
                                                        value={rangePrefix}
                                                        onChange={(e) => setRangePrefix(e.target.value)}
                                                        placeholder="e.g. SN-"
                                                        className={`w-full ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl px-4 py-3 outline-none`}
                                                    />
                                                </div>
                                                <div>
                                                    <label className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'} mb-2 block`}>Start Number</label>
                                                    <input
                                                        type="number"
                                                        value={rangeStart}
                                                        onChange={(e) => setRangeStart(Number(e.target.value))}
                                                        className={`w-full ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl px-4 py-3 outline-none`}
                                                    />
                                                </div>
                                                <div>
                                                    <label className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'} mb-2 block`}>End Number</label>
                                                    <input
                                                        type="number"
                                                        value={rangeEnd}
                                                        onChange={(e) => setRangeEnd(Number(e.target.value))}
                                                        className={`w-full ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl px-4 py-3 outline-none`}
                                                    />
                                                </div>
                                                <div className="md:col-span-3 flex justify-between items-center">
                                                    <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>This will generate <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{Math.max(0, rangeEnd - rangeStart + 1)}</span> serial numbers.</p>
                                                    <button onClick={handleGenerateRange} className="px-10 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl shadow-indigo-500/20">
                                                        Generate & Apply
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {entryMethod === 'csv' && (
                                            <div className={`p-12 border-2 border-dashed ${isDark ? 'border-slate-700 bg-slate-800/10 hover:bg-slate-800/20' : 'border-slate-300 bg-slate-50/50 hover:bg-slate-100/50'} rounded-[2rem] flex flex-col items-center justify-center transition-all cursor-pointer relative group`}>
                                                <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                                                <FiUpload size={48} className={`mb-4 transition-colors ${isDark ? 'text-slate-600 group-hover:text-indigo-400' : 'text-slate-400 group-hover:text-indigo-600'}`} />
                                                <h4 className={`text-lg font-black mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Upload CSV or Text File</h4>
                                                <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>File should contain serial numbers separated by commas or new lines.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className={`flex flex-col items-center justify-center h-full ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                                    <FiHash size={64} className="mb-4 opacity-20" />
                                    <p className="font-bold">Select a batch to manage its serial numbers</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className={`p-8 border-t ${isDark ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-white/80'} backdrop-blur-md flex justify-between items-center`}>
                        <div className="flex gap-8">
                            <div className="flex flex-col">
                                <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Batch Consistency</span>
                                <span className={`text-sm font-bold ${totalBatchQty === totalQuantity ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-rose-400' : 'text-rose-600')}`}>
                                    {totalBatchQty === totalQuantity ? 'Quantities Match' : 'Mismatch in Quantities'}
                                </span>
                            </div>
                            <div className="flex flex-col">
                                <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Serials Verified</span>
                                <span className={`text-sm font-bold ${batches.every(b => b.serials.length === Math.round(Number(b.quantity))) ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-amber-400' : 'text-amber-600')}`}>
                                    {batches.every(b => b.serials.length === Math.round(Number(b.quantity))) ? 'All Valid' : 'Incomplete Serials'}
                                </span>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <button onClick={onClose} className={`px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${isDark ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
                                Cancel
                            </button>
                            <button 
                                onClick={handleSave}
                                className={`px-12 py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all ${
                                    isValid 
                                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-500/30' 
                                    : isDark ? 'bg-slate-800 text-slate-600 cursor-not-allowed' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                }`}
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default BatchSerialModal;



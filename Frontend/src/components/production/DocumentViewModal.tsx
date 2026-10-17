import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiPrinter, FiFileText } from 'react-icons/fi';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

import { generateProductionPDF } from '../../utils/generateProductionPDF';

interface DocumentViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    documentType: 'job-orders' | 'material-requests' | 'internal-issues' | 'fgrns';
    documentId: number | null;
}

const DocumentViewModal: React.FC<DocumentViewModalProps> = ({ isOpen, onClose, documentType, documentId }) => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const handlePrint = async () => {
        if (!data) return;
        try {
            const doc = await generateProductionPDF(documentType, data);
            const pdfBlob = doc.output('blob');
            const blobUrl = URL.createObjectURL(pdfBlob);
            window.open(blobUrl, '_blank');
        } catch (error) {
            console.error('Print Error:', error);
            toast.error('Failed to generate print document');
        }
    };

    useEffect(() => {
        const fetchDocument = async () => {
            if (!documentId || !isOpen) return;
            setLoading(true);
            try {
                let endpoint = `/api/production/${documentType}/${documentId}`;
                const response = await authenticatedFetch(endpoint);
                const result = await response.json();
                
                if (response.ok) {
                    setData(result);
                } else {
                    toast.error(result.error || 'Failed to fetch document details');
                }
            } catch (error) {
                toast.error('An error occurred while fetching document');
            } finally {
                setLoading(false);
            }
        };

        fetchDocument();
    }, [documentId, documentType, isOpen]);

    if (!isOpen) return null;

    const renderHeader = () => {
        let title = '';
        let docNumber = '';
        switch (documentType) {
            case 'job-orders':
                title = 'Job Order';
                docNumber = data?.jo_number;
                break;
            case 'material-requests':
                title = 'Material Request';
                docNumber = data?.mr_number;
                break;
            case 'internal-issues':
                title = 'Internal Issue Document';
                docNumber = data?.iid_number;
                break;
            case 'fgrns':
                title = 'Finished Goods Receipt Note';
                docNumber = data?.fgrn_number;
                break;
        }
        return (
            <div className={`flex justify-between items-center p-4 border-b ${theme.borderColor}`}>
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg">
                        <FiFileText size={20} />
                    </div>
                    <div>
                        <h2 className={`text-xl font-bold ${theme.textPrimary}`}>{title}</h2>
                        {docNumber && <p className={`text-sm ${theme.textSecondary} font-mono`}>{docNumber}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={handlePrint} 
                        className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${theme.textSecondary}`}
                        title="Print Document (A5 Landscape)"
                    >
                        <FiPrinter size={18} />
                    </button>
                    <button 
                        onClick={onClose} 
                        className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${theme.textSecondary}`}
                    >
                        <FiX size={20} />
                    </button>
                </div>
            </div>
        );
    };

    const renderProcessFlowBanner = () => {
        const steps = [
            { id: 'job-orders', label: '1. Job Order', active: documentType === 'job-orders' },
            { id: 'material-requests', label: '2. Material Request', active: documentType === 'material-requests' },
            { id: 'internal-issues', label: '3. Internal Issue (IID)', active: documentType === 'internal-issues' },
            { id: 'fgrns', label: '4. Finished Goods (FGRN)', active: documentType === 'fgrns' },
        ];

        return (
            <div className="mb-6 p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">Document Flow Process</div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    {steps.map((step, idx) => (
                        <React.Fragment key={step.id}>
                            <span className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                                step.active 
                                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 ring-2 ring-blue-400' 
                                    : 'bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600'
                            }`}>
                                {step.label}
                            </span>
                            {idx < steps.length - 1 && <span className="text-slate-400 font-bold">→</span>}
                        </React.Fragment>
                    ))}
                </div>
            </div>
        );
    };

    const renderDetails = () => {
        if (!data) return null;
        
        return (
            <div>
                {renderProcessFlowBanner()}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    {documentType === 'job-orders' && (
                        <>
                            <DetailItem label="Item" value={data.item_name} theme={theme} />
                            <DetailItem label="Quantity" value={`${data.quantity} ${data.uom}`} theme={theme} />
                            <DetailItem label="Weight" value={data.weight ? `${data.weight} kg` : '-'} theme={theme} />
                            <DetailItem label="Status" value={data.status} theme={theme} isBadge />
                            <DetailItem label="Demand Source" value={data.demand_source || '-'} theme={theme} />
                            <DetailItem label="Start Date" value={data.start_date ? new Date(data.start_date).toLocaleDateString() : '-'} theme={theme} />
                            <DetailItem label="End Date" value={data.end_date ? new Date(data.end_date).toLocaleDateString() : '-'} theme={theme} />
                            <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                        </>
                    )}
                    {documentType === 'material-requests' && (
                        <>
                            <DetailItem label="Reference Job Order" value={data.jo_number || '-'} theme={theme} />
                            <DetailItem label="Status" value={data.status} theme={theme} isBadge />
                            <DetailItem label="Remarks" value={data.remarks || '-'} theme={theme} />
                            <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                        </>
                    )}
                    {documentType === 'internal-issues' && (
                        <>
                            <DetailItem label="Reference Material Request" value={data.mr_number || '-'} theme={theme} />
                            <DetailItem label="Job Order" value={data.jo_number || '-'} theme={theme} />
                            <DetailItem label="Issued Date" value={data.issued_date ? new Date(data.issued_date).toLocaleDateString() : new Date(data.created_at).toLocaleDateString()} theme={theme} />
                            <DetailItem label="Issued To" value={data.issued_to || '-'} theme={theme} />
                            <DetailItem label="Issued From Warehouse" value={data.warehouse_name || '-'} theme={theme} />
                            <DetailItem label="Status" value={data.status} theme={theme} isBadge />
                            <DetailItem label="Remarks" value={data.remarks || '-'} theme={theme} />
                            <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                        </>
                    )}
                    {documentType === 'fgrns' && (
                        <>
                            <DetailItem label="Reference Internal Issue" value={data.iid_number || '-'} theme={theme} />
                            <DetailItem label="Job Order" value={data.jo_number || '-'} theme={theme} />
                            <DetailItem label="Batch No" value={data.batch_no || '-'} theme={theme} />
                            <DetailItem label="Status" value={data.status} theme={theme} isBadge />
                            <DetailItem label="Remarks" value={data.remarks || '-'} theme={theme} />
                            <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                        </>
                    )}
                </div>
            </div>
        );
    };

    const [selectedSerialItem, setSelectedSerialItem] = useState<any | null>(null);

    const renderItemsTable = () => {
        if (!data || !data.items || data.items.length === 0) return null;
        
        const hasStockNumber = data.items.some((i: any) => i.stock_number);
        const hasWeight = documentType !== 'internal-issues' && data.items.some((i: any) => i.weight !== undefined && i.weight !== null && i.weight !== '');
        const hasLotNo = data.items.some((i: any) => i.lot_no);
        const hasSerialNo = documentType === 'internal-issues' || data.items.some((i: any) => i.serial_no);
        const hasJstNo = documentType === 'internal-issues' || data.items.some((i: any) => i.jst_number);

        return (
            <div className="mt-4">
                <h3 className={`text-sm font-bold uppercase tracking-wider mb-3 ${theme.textSecondary}`}>Document Items</h3>
                <div className={`overflow-x-auto rounded-xl border ${theme.borderColor}`}>
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b ${theme.borderColor} ${theme.textSecondary}`}>
                            <tr>
                                {hasStockNumber && <th className="px-4 py-3 font-medium">Stock Number</th>}
                                <th className="px-4 py-3 font-medium">Item</th>
                                <th className="px-4 py-3 font-medium">UOM</th>
                                <th className="px-4 py-3 font-medium text-right">Quantity</th>
                                {hasWeight && <th className="px-4 py-3 font-medium text-right">Weight</th>}
                                {hasLotNo && <th className="px-4 py-3 font-medium">Lot No</th>}
                                {hasSerialNo && <th className="px-4 py-3 font-medium">Serial No</th>}
                                {hasJstNo && <th className="px-4 py-3 font-medium">JST Number</th>}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {data.items.map((item: any) => {
                                let serialsArr = item.serial_items;
                                if (!serialsArr && typeof item.serial_no === 'string' && item.serial_no.trim().startsWith('[')) {
                                    try { serialsArr = JSON.parse(item.serial_no); } catch(e){}
                                }
                                return (
                                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                                        {hasStockNumber && (
                                            <td className={`px-4 py-3 font-mono text-xs font-semibold ${theme.textPrimary}`}>
                                                {item.stock_number || '-'}
                                            </td>
                                        )}
                                        <td className={`px-4 py-3 ${theme.textPrimary}`}>{item.item_name || item.description}</td>
                                        <td className={`px-4 py-3 ${theme.textSecondary}`}>{item.uom}</td>
                                        <td className={`px-4 py-3 font-medium text-right ${theme.textPrimary}`}>{item.quantity_produced ?? item.quantity ?? item.quantity_issued ?? item.issued_quantity ?? '-'}</td>
                                        {hasWeight && <td className={`px-4 py-3 font-medium text-right ${theme.textPrimary}`}>{item.weight ? `${item.weight} kg` : '-'}</td>}
                                        {hasLotNo && <td className={`px-4 py-3 ${theme.textSecondary}`}>{item.lot_no || '-'}</td>}
                                        {hasSerialNo && (
                                            <td className={`px-4 py-3 ${theme.textSecondary}`}>
                                                {serialsArr && serialsArr.length > 0 ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedSerialItem({ ...item, serial_items: serialsArr })}
                                                        className="px-2.5 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 font-semibold font-mono text-xs rounded-lg border border-blue-500/20 flex items-center gap-1.5 transition-colors"
                                                    >
                                                        <span>🔍 {serialsArr.length} Serials</span>
                                                    </button>
                                                ) : (
                                                    item.serial_no || '-'
                                                )}
                                            </td>
                                        )}
                                        {hasJstNo && (
                                            <td className={`px-4 py-3 font-mono text-xs font-semibold ${item.jst_number ? 'text-blue-600 dark:text-blue-400' : theme.textSecondary}`}>
                                                {item.jst_number || '-'}
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* Serial Numbers Detail Modal */}
                {selectedSerialItem && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                        <div className={`w-full max-w-lg p-6 rounded-2xl shadow-2xl border ${isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-slate-900'}`}>
                            <div className="flex justify-between items-center mb-4">
                                <div>
                                    <h4 className="font-bold text-lg">{selectedSerialItem.item_name || selectedSerialItem.description}</h4>
                                    <p className="text-xs text-slate-400">Total Recorded Serials: {selectedSerialItem.serial_items?.length} units</p>
                                </div>
                                <button
                                    onClick={() => setSelectedSerialItem(null)}
                                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
                                >
                                    <FiX size={20} />
                                </button>
                            </div>
                            <div className="max-h-[350px] overflow-y-auto border rounded-xl divide-y border-slate-700 divide-slate-800 font-mono text-xs">
                                {selectedSerialItem.serial_items?.map((unit: any, idx: number) => (
                                    <div key={idx} className="p-2.5 flex justify-between items-center hover:bg-slate-800/40">
                                        <span className="text-slate-500">#{idx + 1}</span>
                                        <span className="text-slate-300">Lot: {unit.lot_no || selectedSerialItem.lot_no || 'N/A'}</span>
                                        <span className="font-bold text-emerald-400">{unit.serial_no}</span>
                                        {unit.jst_number && <span className="font-bold text-blue-400">JST: {unit.jst_number}</span>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                    onClick={onClose}
                />
                
                <motion.div
                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                    className={`relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden ${theme.cardBg} border ${theme.borderColor}`}
                >
                    {renderHeader()}
                    
                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-12 gap-3">
                                <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                <span className={theme.textSecondary}>Loading document details...</span>
                            </div>
                        ) : data ? (
                            <>
                                {renderDetails()}
                                {renderItemsTable()}
                            </>
                        ) : (
                            <div className="text-center py-12 text-gray-500">
                                Document not found or error loading.
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

const DetailItem = ({ label, value, theme, isBadge = false }: { label: string, value: string, theme: any, isBadge?: boolean }) => (
    <div className="flex flex-col gap-1">
        <span className={`text-xs font-semibold uppercase tracking-wider ${theme.textSecondary}`}>{label}</span>
        {isBadge ? (
            <div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-500`}>
                    {value}
                </span>
            </div>
        ) : (
            <span className={`font-medium ${theme.textPrimary}`}>{value}</span>
        )}
    </div>
);

export default DocumentViewModal;


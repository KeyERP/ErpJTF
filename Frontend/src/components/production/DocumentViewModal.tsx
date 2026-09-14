import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiPrinter, FiFileText } from 'react-icons/fi';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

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
                        onClick={() => window.print()} 
                        className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${theme.textSecondary}`}
                        title="Print Document"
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

    const renderDetails = () => {
        if (!data) return null;
        
        return (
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
                        <DetailItem label="Linked JO" value={data.jo_number || '-'} theme={theme} />
                        <DetailItem label="Forecast Ref" value={data.remarks?.match(/(FCREQ-\d+)/i)?.[1] || '-'} theme={theme} />
                        <DetailItem label="Status" value={data.status} theme={theme} isBadge />
                        <DetailItem label="Remarks" value={data.remarks || '-'} theme={theme} />
                        <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                    </>
                )}
                {documentType === 'internal-issues' && (
                    <>
                        <DetailItem label="Linked MR" value={data.mr_number || '-'} theme={theme} />
                        <DetailItem label="Linked JO" value={data.jo_number || '-'} theme={theme} />
                        <DetailItem label="Status" value={data.status} theme={theme} isBadge />
                        <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                    </>
                )}
                {documentType === 'fgrns' && (
                    <>
                        <DetailItem label="Linked JO" value={data.jo_number || '-'} theme={theme} />
                        <DetailItem label="Produced Qty" value={`${data.produced_quantity || 0}`} theme={theme} />
                        <DetailItem label="Weight" value={data.weight ? `${data.weight} kg` : '-'} theme={theme} />
                        <DetailItem label="Remarks" value={data.remarks || '-'} theme={theme} />
                        <DetailItem label="Created At" value={new Date(data.created_at).toLocaleDateString()} theme={theme} />
                    </>
                )}
            </div>
        );
    };

    const renderItemsTable = () => {
        if (!data || !data.items || data.items.length === 0) return null;
        
        return (
            <div className="mt-4">
                <h3 className={`text-sm font-bold uppercase tracking-wider mb-3 ${theme.textSecondary}`}>Document Items</h3>
                <div className={`overflow-x-auto rounded-xl border ${theme.borderColor}`}>
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className={`bg-gray-50 dark:bg-gray-800/50 border-b ${theme.borderColor} ${theme.textSecondary}`}>
                            <tr>
                                <th className="px-4 py-3 font-medium">Item</th>
                                <th className="px-4 py-3 font-medium">UOM</th>
                                <th className="px-4 py-3 font-medium text-right">Quantity</th>
                                {data.items.some((i: any) => i.weight !== undefined) && <th className="px-4 py-3 font-medium text-right">Weight</th>}
                                {data.items.some((i: any) => i.lot_no) && <th className="px-4 py-3 font-medium">Lot No</th>}
                                {data.items.some((i: any) => i.serial_no) && <th className="px-4 py-3 font-medium">Serial No</th>}
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {data.items.map((item: any) => (
                                <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors">
                                    <td className={`px-4 py-3 ${theme.textPrimary}`}>{item.item_name || item.description}</td>
                                    <td className={`px-4 py-3 ${theme.textSecondary}`}>{item.uom}</td>
                                    <td className={`px-4 py-3 font-medium text-right ${theme.textPrimary}`}>{item.quantity || item.quantity_issued || item.issued_quantity}</td>
                                    {item.weight !== undefined && <td className={`px-4 py-3 font-medium text-right ${theme.textPrimary}`}>{item.weight ? `${item.weight} kg` : '-'}</td>}
                                    {item.lot_no !== undefined && <td className={`px-4 py-3 ${theme.textSecondary}`}>{item.lot_no || '-'}</td>}
                                    {item.serial_no !== undefined && <td className={`px-4 py-3 ${theme.textSecondary}`}>{item.serial_no || '-'}</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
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


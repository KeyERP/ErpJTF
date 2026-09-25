import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { LotSerialAssignmentModal } from '../../components/production/LotSerialAssignmentModal';
import type { SerialItemUnit } from '../../components/production/LotSerialAssignmentModal';

interface FGRNItem {
    stock_item_id: number;
    description: string;
    uom: string;
    quantity_produced: number;
    weight: number | '';
    serial_no: string;
    lot_no: string;
    serial_items?: SerialItemUnit[];
}

const FGRNCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';
    const [searchParams] = useSearchParams();
    const preselectedIIDId = searchParams.get('iid_id');
    const preselectedJOId = searchParams.get('jo_id') || searchParams.get('job_order_id');

    const [loading, setLoading] = useState(false);
    const [internalIssues, setInternalIssues] = useState<any[]>([]);
    const [jobOrders, setJobOrders] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        job_order_id: '' as string | number,
        iid_id: '' as string | number,
        warehouse_id: '' as string | number,
        batch_no: '',
        remarks: ''
    });

    const [items, setItems] = useState<FGRNItem[]>([]);
    const [activeModalIndex, setActiveModalIndex] = useState<number | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [iidRes, joRes, whRes] = await Promise.all([
                    authenticatedFetch('/api/production/internal-issues'),
                    authenticatedFetch('/api/production/job-orders'),
                    authenticatedFetch('/api/master/warehouses')
                ]);
                
                let loadedJOs: any[] = [];
                let loadedIIDs: any[] = [];

                if (joRes.ok) {
                    loadedJOs = await joRes.json();
                    setJobOrders(loadedJOs);
                }
                if (iidRes.ok) {
                    loadedIIDs = await iidRes.json();
                    setInternalIssues(loadedIIDs);
                }
                if (whRes.ok) {
                    const data = await whRes.json();
                    setWarehouses(Array.isArray(data) ? data : data.data || []);
                }

                // Handle pre-selection if jo_id or iid_id is in URL
                if (preselectedJOId && loadedJOs.length > 0) {
                    const jo = loadedJOs.find((j: any) => j.id == preselectedJOId);
                    if (jo) {
                        handleJobOrderChange(preselectedJOId, loadedJOs);
                    }
                } else if (preselectedIIDId && loadedIIDs.length > 0) {
                    const iid = loadedIIDs.find((i: any) => i.id == preselectedIIDId);
                    if (iid) {
                        handleIIDChange(preselectedIIDId, loadedIIDs);
                    }
                }
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedJOId, preselectedIIDId]);

    const handleJobOrderChange = (joId: string | number, joList = jobOrders) => {
        const jo = joList.find(j => j.id == joId);
        if (jo) {
            setFormData(prev => ({
                ...prev,
                job_order_id: jo.id,
                remarks: `Received against Job Order: ${jo.jo_number}`
            }));

            setItems([{
                stock_item_id: jo.stock_item_id,
                description: jo.item_name || 'Finished Good Item',
                uom: jo.uom || 'Pcs',
                quantity_produced: jo.quantity || 1,
                weight: jo.weight || '',
                serial_no: '',
                lot_no: ''
            }]);
        }
    };

    const handleIIDChange = async (iidId: string, iidList = internalIssues) => {
        const iid = iidList.find(i => i.id == iidId);
        if (iid) {
            setFormData(prev => ({
                ...prev,
                iid_id: iid.id,
                remarks: `Received against Internal Issue: ${iid.iid_number}`
            }));

            // Fetch IID details to get linked Job Order info if available
            try {
                if (iid.job_order_id) {
                    const joRes = await authenticatedFetch(`/api/production/job-orders/${iid.job_order_id}`);
                    if (joRes.ok) {
                        const jo = await joRes.json();
                        setItems([{
                            stock_item_id: jo.stock_item_id,
                            description: jo.item_name || 'Finished Good',
                            uom: jo.uom || 'Pcs',
                            quantity_produced: jo.quantity || 1,
                            weight: jo.weight || '',
                            serial_no: '',
                            lot_no: ''
                        }]);
                        return;
                    }
                }
            } catch (err) {
                console.error("Failed to fetch JO details for IID:", err);
            }

            // Fallback items array from IID
            if (iid.items && iid.items.length > 0) {
                setItems(iid.items.map((item: any) => ({
                    stock_item_id: item.stock_item_id,
                    description: item.item_name || item.description,
                    uom: item.uom || 'Pcs',
                    quantity_produced: item.quantity_issued || 1,
                    weight: item.weight || '',
                    serial_no: item.serial_no || '',
                    lot_no: item.lot_no || ''
                })));
            }
        }
    };

    const handleItemChange = (index: number, field: keyof FGRNItem, value: any) => {
        const newItems = [...items];
        (newItems[index] as any)[field] = value;
        setItems(newItems);
    };

    const handleModalSave = (index: number, serialItems: SerialItemUnit[], summaryLot: string, summarySerial: string) => {
        const newItems = [...items];
        newItems[index].serial_items = serialItems;
        newItems[index].lot_no = summaryLot;
        newItems[index].serial_no = summarySerial;
        setItems(newItems);
    };

    const handleSave = async () => {
        if ((!formData.job_order_id && !formData.iid_id) || !formData.warehouse_id || items.length === 0) {
            toast.error("Please select a Job Order or Internal Issue and Warehouse");
            return;
        }

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/production/fgrns', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    items
                })
            });

            const result = await res.json();
            if (!res.ok) throw new Error(result.error || "Failed to create FGRN");

            toast.success("FGRN Created Successfully!");
            navigate('/production/fgrn');
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/production/fgrn')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Finished Goods Received Note (FGRN)</h1>
                </div>
                <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-xl hover:bg-green-700 disabled:opacity-50 shadow-lg shadow-green-500/20 font-semibold transition-all"
                >
                    <FiCheck /> RECEIVED GOODS
                </button>
            </div>

            <div className={`p-8 rounded-2xl shadow-xl grid grid-cols-1 md:grid-cols-2 gap-6 border mb-8 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="space-y-4">
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Job Order (Optional / Pre-selected)</label>
                        <SearchableSelect
                            options={jobOrders.map(jo => ({
                                value: jo.id,
                                label: jo.jo_number || `JO #${jo.id}`,
                                subLabel: jo.item_name ? `Item: ${jo.item_name}` : undefined
                            }))}
                            value={formData.job_order_id}
                            onChange={(val) => handleJobOrderChange(val)}
                            isDark={isDark}
                            placeholder="Type or select Job Order..."
                        />
                    </div>
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Internal Issue Document (IID)</label>
                        <SearchableSelect
                            options={internalIssues.map(iid => ({
                                value: iid.id,
                                label: iid.iid_number || `IID #${iid.id}`,
                                subLabel: iid.mr_number ? `MR: ${iid.mr_number}` : undefined
                            }))}
                            value={formData.iid_id}
                            onChange={(val) => handleIIDChange(val.toString())}
                            isDark={isDark}
                            placeholder="Type or select Internal Issue..."
                        />
                    </div>
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Receive Into Warehouse</label>
                        <select
                            value={formData.warehouse_id}
                            onChange={e => setFormData({ ...formData, warehouse_id: e.target.value })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        >
                            <option value="">Select Warehouse</option>
                            {warehouses.map(wh => <option key={wh.id} value={wh.id}>{wh.warehouse_name}</option>)}
                        </select>
                    </div>
                </div>
                <div className="space-y-4">
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Batch Number</label>
                        <input
                            type="text"
                            value={formData.batch_no}
                            onChange={e => setFormData({ ...formData, batch_no: e.target.value })}
                            placeholder="e.g. BATCH-2024-001"
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        />
                    </div>
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Remarks</label>
                        <input
                            type="text"
                            value={formData.remarks}
                            onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        />
                    </div>
                </div>
            </div>

            <div className={`rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} overflow-hidden shadow-xl`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`text-xs uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="px-6 py-4 font-bold">Finished Good Item</th>
                                <th className="px-6 py-4 font-bold">Produce Qty</th>
                                <th className="px-6 py-4 font-bold">Weight</th>
                                <th className="px-6 py-4 font-bold">UOM</th>
                                <th className="px-6 py-4 font-bold">Lot / Serial</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-10 text-center text-gray-500">Select an Internal Issue to fetch items.</td>
                                </tr>
                            ) : (
                                items.map((item, index) => (
                                    <tr key={index} className={`hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors`}>
                                        <td className={`px-6 py-4 font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.description}</td>
                                         <td className="px-6 py-4">
                                             <input 
                                                type="number" 
                                                value={item.quantity_produced} 
                                                onFocus={e => e.target.select()}
                                                onChange={e => handleItemChange(index, 'quantity_produced', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                                className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                             />
                                         </td>
                                         <td className="px-6 py-4">
                                             <input 
                                                type="number" 
                                                placeholder="Optional"
                                                value={item.weight} 
                                                onFocus={e => e.target.select()}
                                                onChange={e => handleItemChange(index, 'weight', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                                className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                             />
                                         </td>
                                        <td className={`px-6 py-4 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{item.uom}</td>
                                        <td className="px-6 py-4">
                                            <button
                                                type="button"
                                                onClick={() => setActiveModalIndex(index)}
                                                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all ${
                                                    item.serial_items && item.serial_items.length === item.quantity_produced
                                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                                                        : item.serial_items && item.serial_items.length > 0
                                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                                                        : isDark
                                                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                                                        : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                                                }`}
                                            >
                                                <span className="truncate max-w-[130px] font-mono text-[11px]">
                                                    {item.lot_no || item.serial_no ? `${item.lot_no || 'No Lot'} | ${item.serial_no || 'No Serial'}` : 'Configure Lot & Serials'}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    item.serial_items && item.serial_items.length === item.quantity_produced
                                                        ? 'bg-emerald-500 text-white'
                                                        : item.serial_items && item.serial_items.length > 0
                                                        ? 'bg-amber-500 text-white'
                                                        : 'bg-slate-600 text-slate-200'
                                                }`}>
                                                    {item.serial_items ? item.serial_items.length : (item.serial_no ? 1 : 0)} / {item.quantity_produced}
                                                </span>
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Lot & Serial Number Assignment Modal */}
            {activeModalIndex !== null && items[activeModalIndex] && (
                <LotSerialAssignmentModal
                    isOpen={activeModalIndex !== null}
                    onClose={() => setActiveModalIndex(null)}
                    onSave={(serials, summaryLot, summarySerial) => handleModalSave(activeModalIndex, serials, summaryLot, summarySerial)}
                    stockNumber="FINISHED GOOD"
                    description={items[activeModalIndex].description}
                    targetQty={items[activeModalIndex].quantity_produced}
                    initialSerialItems={items[activeModalIndex].serial_items}
                    initialLotNo={items[activeModalIndex].lot_no}
                    initialSerialNo={items[activeModalIndex].serial_no}
                    isDark={isDark}
                />
            )}
        </div>
    );
};

export default FGRNCreate;


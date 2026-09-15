import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';

interface FGRNItem {
    stock_item_id: number;
    description: string;
    uom: string;
    quantity_produced: number;
    weight: number | '';
    serial_no: string;
    lot_no: string;
}

const FGRNCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';
    const [searchParams] = useSearchParams();
    const preselectedIIDId = searchParams.get('iid_id');

    const [loading, setLoading] = useState(false);
    const [internalIssues, setInternalIssues] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        iid_id: '' as string | number,
        warehouse_id: '' as string | number,
        batch_no: '',
        remarks: ''
    });

    const [items, setItems] = useState<FGRNItem[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [iidRes, whRes] = await Promise.all([
                    authenticatedFetch('/api/production/internal-issues'),
                    authenticatedFetch('/api/master/warehouses')
                ]);
                if (iidRes.ok) {
                    const iidData = await iidRes.json();
                    setInternalIssues(iidData);

                    // Handle pre-selection if iid_id is in URL
                    if (preselectedIIDId) {
                        const iid = iidData.find((i: any) => i.id == preselectedIIDId);
                        if (iid) {
                            handleIIDChange(preselectedIIDId, iidData);
                        }
                    }
                }
                if (whRes.ok) {
                    const data = await whRes.json();
                    setWarehouses(Array.isArray(data) ? data : data.data || []);
                }
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedIIDId]);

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

    const handleSave = async () => {
        if (!formData.iid_id || !formData.warehouse_id || items.length === 0) {
            toast.error("Please select an Internal Issue and Warehouse");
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
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Internal Issue Document (IID)</label>
                        <select
                            value={formData.iid_id}
                            onChange={e => handleIIDChange(e.target.value)}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        >
                            <option value="">Select Internal Issue</option>
                            {internalIssues.map(iid => (
                                <option key={iid.id} value={iid.id}>
                                    {iid.iid_number} (MR: {iid.mr_number || 'N/A'})
                                </option>
                            ))}
                        </select>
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
                                               onChange={e => handleItemChange(index, 'quantity_produced', parseFloat(e.target.value))} 
                                               className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                        <td className="px-6 py-4">
                                            <input 
                                               type="number" 
                                               placeholder="Optional"
                                               value={item.weight} 
                                               onChange={e => handleItemChange(index, 'weight', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                               className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                        <td className={`px-6 py-4 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{item.uom}</td>
                                        <td className="px-6 py-4 space-y-2">
                                            <input 
                                               type="text" 
                                               value={item.lot_no} 
                                               onChange={e => handleItemChange(index, 'lot_no', e.target.value)} 
                                               placeholder="Lot#"
                                               className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                            <input 
                                               type="text" 
                                               value={item.serial_no} 
                                               onChange={e => handleItemChange(index, 'serial_no', e.target.value)} 
                                               placeholder="Serial#"
                                               className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default FGRNCreate;


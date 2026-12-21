import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { LotSerialAssignmentModal } from '../../components/production/LotSerialAssignmentModal';
import type { SerialItemUnit } from '../../components/production/LotSerialAssignmentModal';

interface IIDItem {
    mr_item_id: number | null;
    stock_item_id: number;
    stock_number?: string;
    description: string;
    uom: string;
    quantity_requested: number;
    quantity_issued: number;
    weight: number | '';
    serial_no: string;
    jst_number?: string;
    lot_no: string;
    serial_items?: SerialItemUnit[];
}

const InternalIssueCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';
    const [searchParams] = useSearchParams();
    const preselectedMRId = searchParams.get('mr_id');
    const preselectedConversionId = searchParams.get('conversion_id');

    const [loading, setLoading] = useState(false);
    const [mrs, setMrs] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [conversionDetails, setConversionDetails] = useState<any>(null);

    const [formData, setFormData] = useState({
        mr_id: '' as string | number,
        job_order_id: '' as string | number,
        warehouse_id: '' as string | number,
        issued_date: new Date().toISOString().split('T')[0],
        issued_to: '',
        remarks: ''
    });

    const [items, setItems] = useState<IIDItem[]>([]);
    const [activeModalIndex, setActiveModalIndex] = useState<number | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [mrRes, whRes] = await Promise.all([
                    authenticatedFetch('/api/production/material-requests'),
                    authenticatedFetch('/api/master/warehouses')
                ]);
                if (mrRes.ok) {
                    const mrData = await mrRes.json();
                    setMrs(mrData);
                    
                    // Handle pre-selection if mr_id is in URL
                    if (preselectedMRId) {
                        const mr = mrData.find((m: any) => m.id == preselectedMRId);
                        if (mr) {
                            handleMRChange(preselectedMRId, mrData);
                        }
                    }
                }
                if (whRes.ok) {
                    const data = await whRes.json();
                    setWarehouses(Array.isArray(data) ? data : data.data || []);
                }

                // Handle pre-selection from Stock Conversion
                if (preselectedConversionId) {
                    loadConversionData(preselectedConversionId);
                }
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedMRId, preselectedConversionId]);

    const loadConversionData = async (convId: string) => {
        try {
            const res = await authenticatedFetch(`/api/production/stock-conversions/${convId}`);
            if (res.ok) {
                const data = await res.json();
                setConversionDetails(data);
                setFormData(prev => ({
                    ...prev,
                    warehouse_id: data.warehouse_id || prev.warehouse_id || '',
                    issued_to: 'Production Floor (Slitting/Assembly)',
                    remarks: `IID for Converted Stocks #${data.conversion_number} (Mother: ${data.source_stock_number}, Transformed S/N: ${data.source_transformed_serial})`
                }));

                if (data.items && data.items.length > 0) {
                    setItems(data.items.map((ci: any) => ({
                        mr_item_id: null,
                        stock_item_id: ci.created_stock_item_id || ci.id,
                        stock_number: ci.stock_number,
                        description: ci.description || `Slit item from ${data.source_stock_number}`,
                        uom: ci.uom || 'Kg',
                        quantity_requested: 1,
                        quantity_issued: 1,
                        weight: ci.weight || '',
                        serial_no: ci.serial_number || '',
                        jst_number: ci.jst_number || '',
                        lot_no: ci.lot_number || data.source_lot_number || ''
                    })));
                    toast.success(`Loaded ${data.items.length} converted stocks from #${data.conversion_number}`);
                }
            }
        } catch (e) {
            console.error("Failed to load conversion details:", e);
        }
    };

    const handleMRChange = async (mrId: string, mrList = mrs) => {
        const mr = mrList.find(m => m.id == mrId);
        if (mr) {
            setFormData(prev => ({
                ...prev,
                mr_id: mr.id,
                job_order_id: mr.job_order_id,
                issued_to: prev.issued_to || (mr.jo_number ? `Job Order: ${mr.jo_number}` : 'Production Floor')
            }));

            // Fetch MR items
            try {
                const res = await authenticatedFetch(`/api/production/material-requests/${mr.id}`);
                const data = await res.json();
                if (data.items) {
                    setItems(data.items.map((item: any) => ({
                        mr_item_id: item.id,
                        stock_item_id: item.stock_item_id,
                        stock_number: item.stock_number || item.stock_no || 'N/A',
                        description: item.description,
                        uom: item.uom,
                        quantity_requested: item.quantity,
                        quantity_issued: (parseFloat(item.quantity) - parseFloat(item.issued_quantity || 0)),
                        weight: item.weight || '',
                        serial_no: item.serial_no || '',
                        lot_no: item.lot_no || ''
                    })));
                }
            } catch (err) {
                toast.error("Failed to fetch MR items");
            }
        }
    };

    const handleItemChange = (index: number, field: keyof IIDItem, value: any) => {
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
        if ((!formData.mr_id && !preselectedConversionId) || !formData.warehouse_id || items.length === 0) {
            toast.error("Please select a Material Request (or Stock Conversion) and Warehouse");
            return;
        }

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/production/internal-issues', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    mr_id: formData.mr_id ? Number(formData.mr_id) : null,
                    job_order_id: formData.job_order_id ? Number(formData.job_order_id) : null,
                    warehouse_id: formData.warehouse_id ? Number(formData.warehouse_id) : null,
                    items: items.filter(i => i.quantity_issued > 0).map(i => ({
                        ...i,
                        serial_no: i.serial_no,
                        jst_number: i.jst_number || null,
                        weight: i.weight ? parseFloat(String(i.weight)) : null
                    }))
                })
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.error || "Failed to create Internal Issue");
            }

            const savedIID = await res.json().catch(() => ({}));

            // If created against a Stock Conversion, mark conversion as Issued to IID
            if (preselectedConversionId) {
                await authenticatedFetch(`/api/production/stock-conversions/${preselectedConversionId}/status`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        status: 'Issued to IID',
                        iid_number: savedIID.iid_number || ''
                    })
                });
            }

            toast.success("Internal Issue Created Successfully!");
            navigate('/production/internal-issues');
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
                    <button onClick={() => navigate('/production/internal-issues')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Internal Issue (IID)</h1>
                        {conversionDetails && (
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                                Sourced from Stock Conversion #{conversionDetails.conversion_number} ({conversionDetails.source_stock_number})
                            </p>
                        )}
                    </div>
                </div>
                <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 bg-red-600 text-white px-6 py-2 rounded-xl hover:bg-red-700 disabled:opacity-50 shadow-lg shadow-red-500/20 font-semibold transition-all"
                >
                    <FiCheck /> ISSUE MATERIALS
                </button>
            </div>

            {conversionDetails && (
                <div className="mb-6 p-4 rounded-xl bg-blue-50 border border-blue-200 dark:bg-blue-950/20 dark:border-blue-900/40 flex items-center justify-between flex-wrap gap-2">
                    <div>
                        <span className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-wider block">Issuing Converted Stock to Production Floor:</span>
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                            Conversion #{conversionDetails.conversion_number} • Mother: {conversionDetails.source_stock_number} ({conversionDetails.items?.length || items.length} Slits)
                        </span>
                    </div>
                    <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                        Transformed S/N: {conversionDetails.source_transformed_serial}
                    </span>
                </div>
            )}

            <div className={`p-8 rounded-2xl shadow-xl grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 border mb-8 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div>
                    <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Material Request</label>
                    <SearchableSelect
                        options={mrs.map(mr => ({ value: mr.id, label: mr.mr_number || `MR #${mr.id}`, subLabel: mr.jo_number ? `JO: ${mr.jo_number}` : undefined }))}
                        value={formData.mr_id}
                        onChange={(val) => handleMRChange(val)}
                        isDark={isDark}
                        placeholder="Type or select MR..."
                    />
                </div>
                <div>
                    <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Issued Date</label>
                    <input
                        type="date"
                        value={formData.issued_date}
                        onChange={e => setFormData({ ...formData, issued_date: e.target.value })}
                        className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Issue From Warehouse</label>
                    <select
                        value={formData.warehouse_id}
                        onChange={e => setFormData({ ...formData, warehouse_id: e.target.value })}
                        className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    >
                        <option value="">Select Warehouse</option>
                        {warehouses.map(wh => <option key={wh.id} value={wh.id}>{wh.warehouse_name}</option>)}
                    </select>
                </div>
                <div>
                    <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Issued To (Factory / Dept / Location)</label>
                    <input
                        type="text"
                        placeholder="e.g. Factory Floor 1 / Assembly Dept"
                        value={formData.issued_to}
                        onChange={e => setFormData({ ...formData, issued_to: e.target.value })}
                        className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Remarks</label>
                    <input
                        type="text"
                        value={formData.remarks}
                        onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                        className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    />
                </div>
            </div>

            <div className={`rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'} overflow-hidden shadow-xl`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className={`text-xs uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor}`}>
                            <tr>
                                <th className="px-6 py-4 font-bold">Stock Number</th>
                                <th className="px-6 py-4 font-bold">Item Description</th>
                                <th className="px-6 py-4 font-bold">Requested Qty</th>
                                <th className="px-6 py-4 font-bold">Issue Qty</th>
                                <th className="px-6 py-4 font-bold">Weight</th>
                                <th className="px-6 py-4 font-bold">UOM</th>
                                <th className="px-6 py-4 font-bold">Lot / Serial</th>
                            </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderColor}`}>
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-10 text-center text-gray-500">Select a Material Request, items will appear here.</td>
                                </tr>
                            ) : (
                                items.map((item, index) => (
                                    <tr key={index} className={`hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors`}>
                                        <td className="px-6 py-4">
                                            <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200">
                                                {item.stock_number || 'N/A'}
                                            </span>
                                        </td>
                                        <td className={`px-6 py-4 ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.description}</td>
                                        <td className={`px-6 py-4 ${isDark ? 'text-slate-400' : 'text-gray-500'} font-medium`}>{item.quantity_requested}</td>
                                        <td className="px-6 py-4">
                                            <input 
                                               type="number" 
                                               value={item.quantity_issued} 
                                               onFocus={e => e.target.select()}
                                               onChange={e => handleItemChange(index, 'quantity_issued', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                               className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                        <td className="px-6 py-4">
                                            <input 
                                               type="number" 
                                               placeholder="Optional"
                                               value={item.weight} 
                                               onFocus={e => e.target.select()}
                                               onChange={e => handleItemChange(index, 'weight', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                               className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                        <td className={`px-6 py-4 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{item.uom}</td>
                                        <td className="px-6 py-4">
                                            <button
                                                type="button"
                                                onClick={() => setActiveModalIndex(index)}
                                                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all ${
                                                    item.serial_items && item.serial_items.length === item.quantity_issued
                                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                                                        : item.serial_items && item.serial_items.length > 0
                                                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                                                        : isDark
                                                        ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                                                        : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                                                }`}
                                            >
                                                <span className="truncate max-w-[130px] font-mono text-[11px]">
                                                    {item.jst_number ? `${item.serial_no || 'S/N'} | ${item.jst_number}` : (item.lot_no || item.serial_no ? `${item.lot_no || 'No Lot'} | ${item.serial_no || 'No Serial'}` : 'Configure Lot & Serials')}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                    item.serial_items && item.serial_items.length === item.quantity_issued
                                                        ? 'bg-emerald-500 text-white'
                                                        : item.serial_items && item.serial_items.length > 0
                                                        ? 'bg-amber-500 text-white'
                                                        : 'bg-slate-600 text-slate-200'
                                                }`}>
                                                    {item.serial_items ? item.serial_items.length : (item.serial_no ? 1 : 0)} / {item.quantity_issued}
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
                    stockNumber={items[activeModalIndex].stock_number || 'N/A'}
                    description={items[activeModalIndex].description}
                    targetQty={items[activeModalIndex].quantity_issued}
                    initialSerialItems={items[activeModalIndex].serial_items}
                    initialLotNo={items[activeModalIndex].lot_no}
                    initialSerialNo={items[activeModalIndex].serial_no}
                    isDark={isDark}
                />
            )}
        </div>
    );
};

export default InternalIssueCreate;


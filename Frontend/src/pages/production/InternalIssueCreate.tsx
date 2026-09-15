import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';

interface IIDItem {
    mr_item_id: number;
    stock_item_id: number;
    stock_number?: string;
    description: string;
    uom: string;
    quantity_requested: number;
    quantity_issued: number;
    weight: number | '';
    serial_no: string;
    lot_no: string;
}

const InternalIssueCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';
    const [searchParams] = useSearchParams();
    const preselectedMRId = searchParams.get('mr_id');

    const [loading, setLoading] = useState(false);
    const [mrs, setMrs] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        mr_id: '' as string | number,
        job_order_id: '' as string | number,
        warehouse_id: '' as string | number,
        issued_date: new Date().toISOString().split('T')[0],
        issued_to: '',
        remarks: ''
    });

    const [items, setItems] = useState<IIDItem[]>([]);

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
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedMRId]);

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

    const handleSave = async () => {
        if (!formData.mr_id || !formData.warehouse_id || items.length === 0) {
            toast.error("Please select a Material Request and Warehouse");
            return;
        }

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/production/internal-issues', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    items: items.filter(i => i.quantity_issued > 0)
                })
            });

            if (!res.ok) throw new Error("Failed to create Internal Issue");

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
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Internal Issue (IID)</h1>
                </div>
                <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 bg-red-600 text-white px-6 py-2 rounded-xl hover:bg-red-700 disabled:opacity-50 shadow-lg shadow-red-500/20 font-semibold transition-all"
                >
                    <FiCheck /> ISSUE MATERIALS
                </button>
            </div>

            <div className={`p-8 rounded-2xl shadow-xl grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 border mb-8 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div>
                    <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Material Request</label>
                    <select
                        value={formData.mr_id}
                        onChange={e => handleMRChange(e.target.value)}
                        className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-red-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    >
                        <option value="">Select MR</option>
                        {mrs.map(mr => <option key={mr.id} value={mr.id}>{mr.mr_number} (JO: {mr.jo_number})</option>)}
                    </select>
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
                                               onChange={e => handleItemChange(index, 'quantity_issued', parseFloat(e.target.value))} 
                                               className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                        <td className="px-6 py-4">
                                            <input 
                                               type="number" 
                                               placeholder="Optional"
                                               value={item.weight} 
                                               onChange={e => handleItemChange(index, 'weight', e.target.value === '' ? '' : parseFloat(e.target.value))} 
                                               className={`w-24 p-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                        </td>
                                        <td className={`px-6 py-4 ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>{item.uom}</td>
                                        <td className="px-6 py-4 space-y-2">
                                            <input 
                                               type="text" 
                                               value={item.lot_no} 
                                               onChange={e => handleItemChange(index, 'lot_no', e.target.value)} 
                                               placeholder="Lot#"
                                               className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
                                            />
                                            <input 
                                               type="text" 
                                               value={item.serial_no} 
                                               onChange={e => handleItemChange(index, 'serial_no', e.target.value)} 
                                               placeholder="Serial#"
                                               className={`w-full p-2 border rounded-lg focus:ring-2 focus:ring-red-500 outline-none text-xs ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}`} 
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

export default InternalIssueCreate;


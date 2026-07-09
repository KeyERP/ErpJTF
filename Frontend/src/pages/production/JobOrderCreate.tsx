import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';

const JobOrderCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';
    const [searchParams] = useSearchParams();
    const preselectedIIDId = searchParams.get('iid_id');

    const [loading, setLoading] = useState(false);
    const [stockItems, setStockItems] = useState<any[]>([]);

    const [formData, setFormData] = useState({
        demand_source: 'Manual',
        reference_no: '',
        iid_id: '' as string | number,
        stock_item_id: '' as string | number,
        quantity: 0,
        weight: '' as string | number,
        uom: '',
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        remarks: ''
    });

    const [iids, setIids] = useState<any[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [itemRes, iidRes] = await Promise.all([
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/production/internal-issues')
                ]);
                
                if (itemRes.ok) {
                    const data = await itemRes.json();
                    setStockItems(Array.isArray(data) ? data : data.data || []);
                }

                if (iidRes.ok) {
                    const iidData = await iidRes.json();
                    setIids(iidData);

                    // Handle pre-selection if iid_id is in URL
                    if (preselectedIIDId) {
                        const iid = iidData.find((i: any) => i.id == preselectedIIDId);
                        if (iid) {
                            setFormData(prev => ({ ...prev, demand_source: 'Forecast' }));
                            handleIIDChange(preselectedIIDId, iidData);
                        }
                    }
                }
            } catch (err) {
                toast.error("Failed to load data");
            }
        };
        fetchData();
    }, [preselectedIIDId]);

    const handleIIDChange = (iidId: string, iidList = iids) => {
        const iid = iidList.find(i => i.id == iidId);
        if (iid) {
            setFormData(prev => ({
                ...prev,
                iid_id: iid.id,
                reference_no: iid.iid_number,
                remarks: `Created from IID: ${iid.iid_number}`
            }));
        }
    };

    const handleItemChange = (itemId: string) => {
        const item = stockItems.find(s => s.id == itemId);
        if (item) {
            setFormData({
                ...formData,
                stock_item_id: item.id,
                uom: item.unit || ''
            });
        }
    };

    const handleSave = async () => {
        if (!formData.stock_item_id || formData.quantity <= 0) {
            toast.error("Please select an item and enter quantity");
            return;
        }

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/production/job-orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (!res.ok) throw new Error("Failed to create Job Order");

            toast.success("Job Order Created Successfully!");
            navigate('/production/job-orders');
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
                    <button onClick={() => navigate('/production/job-orders')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Job Order</h1>
                </div>
                <button 
                    onClick={handleSave} 
                    disabled={loading} 
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-xl hover:bg-blue-700 disabled:opacity-50 shadow-lg shadow-blue-500/20 transition-all font-semibold"
                >
                    <FiCheck /> CREATE JOB ORDER
                </button>
            </div>

            <div className={`p-8 rounded-2xl shadow-xl grid grid-cols-1 md:grid-cols-2 gap-8 border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                <div className="space-y-4">
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Demand Source</label>
                        <select
                            value={formData.demand_source}
                            onChange={e => setFormData({ ...formData, demand_source: e.target.value })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        >
                            <option value="Manual">Manual</option>
                            <option value="Sales Order">Sales Order</option>
                            <option value="Forecast">Forecast / IID</option>
                        </select>
                    </div>

                    {formData.demand_source === 'Forecast' && (
                        <div>
                            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Internal Issue (IID)</label>
                            <select
                                value={formData.iid_id}
                                onChange={e => handleIIDChange(e.target.value)}
                                className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            >
                                <option value="">Select IID</option>
                                {iids.map(iid => (
                                    <option key={iid.id} value={iid.id}>
                                        {iid.iid_number} (MR: {iid.mr_number})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Finished Good Item</label>
                        <select
                            value={formData.stock_item_id}
                            onChange={e => handleItemChange(e.target.value)}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        >
                            <option value="">Select Item</option>
                            {stockItems.map(s => <option key={s.id} value={s.id}>{s.description} ({s.stock_number})</option>)}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Quantity</label>
                            <input
                                type="number"
                                value={formData.quantity}
                                onChange={e => setFormData({ ...formData, quantity: parseFloat(e.target.value) })}
                                className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>UOM</label>
                            <input
                                type="text"
                                value={formData.uom}
                                readOnly
                                className={`w-full p-3 border rounded-xl bg-opacity-50 cursor-not-allowed ${isDark ? 'bg-slate-800 border-slate-700 text-slate-500' : 'bg-gray-100 border-gray-200 text-gray-500'}`}
                            />
                        </div>
                    </div>

                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Total Weight (Optional)</label>
                        <input
                            type="number"
                            value={formData.weight}
                            onChange={e => setFormData({ ...formData, weight: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Reference No</label>
                        <input
                            type="text"
                            value={formData.reference_no}
                            onChange={e => setFormData({ ...formData, reference_no: e.target.value })}
                            placeholder="e.g. Sales Order #"
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Start Date</label>
                            <input
                                type="date"
                                value={formData.start_date}
                                onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                                className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            />
                        </div>
                        <div>
                            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>End Date</label>
                            <input
                                type="date"
                                value={formData.end_date}
                                onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                                className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                            />
                        </div>
                    </div>

                    <div>
                        <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Remarks</label>
                        <textarea
                            value={formData.remarks}
                            onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                            rows={3}
                            className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JobOrderCreate;


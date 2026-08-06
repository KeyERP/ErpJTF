import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authenticatedFetch } from '../../utils/api';
import { useTheme } from '@/contexts/ThemeContext';
import toast from 'react-hot-toast';
import { FiSave, FiArrowLeft } from 'react-icons/fi';
import DocumentViewerModal from '@/components/DocumentViewerModal';

interface ReturnItem {
    item_id: number;
    item_name: string;
    stock_number?: string;
    quantity: number; // The returned quantity
    dispatched_qty: number; // The original dispatched quantity
    max_returnable: number; // quantity - already_returned
    uom: string;
}

const ReturnNoteCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [employees, setEmployees] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [dispatchNotes, setDispatchNotes] = useState<any[]>([]);
    const [savedId, setSavedId] = useState<number | string | null>(null);
    const [viewerOpen, setViewerOpen] = useState(false);

    const [formData, setFormData] = useState({
        dispatch_note_id: '' as string | number,
        employee_id: '' as string | number,
        warehouse_id: '' as string | number,
        rn_date: new Date().toISOString().split('T')[0],
        remarks: ''
    });

    const [items, setItems] = useState<ReturnItem[]>([]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [empRes, whRes, dnRes] = await Promise.all([
                    authenticatedFetch('/api/master/employees'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/sales/dispatch-notes')
                ]);

                if (empRes.ok) {
                    const data = await empRes.json();
                    setEmployees(Array.isArray(data) ? data : data.data || []);
                }
                if (whRes.ok) {
                    const data = await whRes.json();
                    setWarehouses(data.data || []);
                }
                if (dnRes.ok) {
                    const data = await dnRes.json();
                    setDispatchNotes(data.data || []);
                }
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    // Handle Dispatch Note selection
    const loadDNData = async (dnId: string | number) => {
        if (!dnId) {
            setFormData(prev => ({
                ...prev,
                dispatch_note_id: '',
                employee_id: '',
                warehouse_id: ''
            }));
            setItems([]);
            return;
        }

        try {
            const res = await authenticatedFetch(`/api/sales/dispatch-notes/${dnId}`);
            if (res.ok) {
                const data = await res.json();
                setFormData(prev => ({
                    ...prev,
                    dispatch_note_id: data.id,
                    employee_id: data.employee_id || '',
                    warehouse_id: data.warehouse_id || ''
                }));

                const mapped: ReturnItem[] = (data.items || []).map((it: any) => {
                    const alreadyReturned = Number(it.returned_qty || 0);
                    const qty = Number(it.quantity || 0);
                    return {
                        item_id: it.item_id,
                        item_name: it.item_name,
                        stock_number: it.stock_number,
                        dispatched_qty: qty,
                        max_returnable: Math.max(0, qty - alreadyReturned),
                        quantity: 0,
                        uom: it.uom || 'Pcs'
                    };
                });
                setItems(mapped);
                toast.success("Loaded items from Dispatch Note #" + data.dn_number);
            }
        } catch (err) {
            toast.error("Failed to load dispatch note items");
        }
    };

    // Auto load DN if provided in query param
    useEffect(() => {
        const dnId = searchParams.get('dn_id');
        if (dnId && dispatchNotes.length > 0) {
            loadDNData(dnId);
        }
    }, [searchParams, dispatchNotes]);

    // useEffect(()=>{
    //     const dnId = searchParams.get('dn_id');
    //     if (dnId && dispatchNotes.length >0){
    //         loadDNData(dnId);
    //     }
    // },[searchParams, dispatchNotes]);

    const handleSave = async () => {
        if (!formData.dispatch_note_id) {
            toast.error("Dispatch Note reference is required");
            return;
        }
        if (!formData.employee_id) {
            toast.error("Sales Person / Employee is required");
            return;
        }
        if (!formData.warehouse_id) {
            toast.error("Warehouse/Location is required");
            return;
        }

        const returnItems = items.filter(it => it.quantity > 0);
        if (returnItems.length === 0) {
            toast.error("Please add at least one item with return quantity > 0");
            return;
        }

        // Validate max returnable limits
        for (const item of returnItems) {
            if (item.quantity > item.max_returnable) {
                toast.error(`Return quantity for ${item.item_name} cannot exceed remaining dispatch balance of ${item.max_returnable}`);
                return;
            }
        }

        setLoading(true);
        try {
            const res = await authenticatedFetch('/api/sales/return-notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, items: returnItems })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to save return note");

            toast.success("Return Note Created Successfully!");
            setSavedId(data.id);
            setViewerOpen(true);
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
                    <button onClick={() => navigate('/sales/return-notes')} className={`p-2 rounded-full transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-200'}`}>
                        <FiArrowLeft size={24} className={isDark ? 'text-white' : 'text-gray-900'} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>Create Return Note</h1>
                </div>
                <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 shadow-lg shadow-blue-500/20 disabled:opacity-50">
                    <FiSave /> {loading ? 'Saving...' : 'Save Return Note'}
                </button>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-3 gap-6 border mb-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className="block text-sm font-medium mb-1">Select Dispatch Note</label>
                    <select
                        value={String(formData.dispatch_note_id)}
                        onChange={e => loadDNData(e.target.value)}
                        className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value="">Select Dispatch Note</option>
                        {dispatchNotes.map(dn => (
                            <option key={dn.id} value={dn.id}>
                                {dn.dn_number} ({dn.employee_name || 'No Employee'})
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Sales Person / Employee (M/s)</label>
                    <input
                        type="text"
                        value={employees.find(e => e.id == formData.employee_id)?.employee_fullname || "No Employee Selected"}
                        readOnly
                        className={`w-full p-2 border rounded-lg cursor-not-allowed ${isDark ? 'bg-gray-800 border-gray-700 text-gray-400' : 'bg-gray-100 border-gray-300 text-gray-600'}`}
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Return Date</label>
                    <input type="date" value={formData.rn_date} onChange={e => setFormData({ ...formData, rn_date: e.target.value })} className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Return Location (Warehouse)</label>
                    <input
                        type="text"
                        value={warehouses.find(w => w.id == formData.warehouse_id)?.warehouse_name || "No Warehouse Selected"}
                        readOnly
                        className={`w-full p-2 border rounded-lg cursor-not-allowed ${isDark ? 'bg-gray-800 border-gray-700 text-gray-400' : 'bg-gray-100 border-gray-300 text-gray-600'}`}
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-1">Remarks</label>
                    <input type="text" value={formData.remarks} onChange={e => setFormData({ ...formData, remarks: e.target.value })} className={`w-full p-2 border rounded-lg ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} placeholder="Reason for return..." />
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <h3 className="text-lg font-semibold mb-4">Return Items</h3>
                {items.length === 0 ? (
                    <p className="text-center py-6 text-gray-500">Please select a Dispatch Note above to load items.</p>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b text-sm">
                                <th className="py-2">Stock No</th>
                                <th className="py-2">Item Description</th>
                                <th className="py-2 w-32 text-center">Dispatched Qty</th>
                                <th className="py-2 w-32 text-center">Max Returnable</th>
                                <th className="py-2 w-32 text-center">Returned Qty</th>
                                <th className="py-2 w-32">UOM</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((it, idx) => (
                                <tr key={idx} className="border-b">
                                    <td className="py-2 font-medium">{it.stock_number || '-'}</td>
                                    <td className={`py-2 ${isDark ? 'text-gray-300' : 'text-gray-900'}`}>{it.item_name}</td>
                                    <td className="py-2 text-center font-bold text-gray-500">{it.dispatched_qty}</td>
                                    <td className="py-2 text-center font-bold text-red-500">{it.max_returnable}</td>
                                    <td className="py-2">
                                        <input
                                            type="number"
                                            min="0"
                                            max={it.max_returnable}
                                            value={it.quantity}
                                            onChange={e => {
                                                const newItems = [...items];
                                                newItems[idx].quantity = Number(e.target.value);
                                                setItems(newItems);
                                            }}
                                            className={`w-24 p-1 mx-auto text-center border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                                        />
                                    </td>
                                    <td className="py-2">{it.uom}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {viewerOpen && savedId && (
                <DocumentViewerModal isOpen={viewerOpen} onClose={() => { setViewerOpen(false); navigate(`/sales/return-notes?highlight=${savedId}`); }} docType="Return Note" docId={savedId} />
            )}
        </div>
    );
};

export default ReturnNoteCreate;
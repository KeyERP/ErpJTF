import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiSave, FiSend, FiPlus, FiTrash2 } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapStockItemsToOptions } from '../../utils/selectHelpers';

interface TransferItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
    batch_number?: string;
}

const TransferCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [fleets, setFleets] = useState<any[]>([]);
    const [sourceStockMap, setSourceStockMap] = useState<Record<number, number>>({});
    const [fetchingStock, setFetchingStock] = useState(false);

    const [formData, setFormData] = useState({
        from_warehouse_id: '' as string | number,
        to_warehouse_id: '' as string | number,
        transfer_date: new Date().toISOString().split('T')[0],
        lorry_number: '',
        lorry_size: '',
        driver_name: '',
        batch_number: '',
        remarks: '',
    });

    const [items, setItems] = useState<TransferItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', batch_number: '' }
    ]);

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [whRes, stockRes, fleetRes] = await Promise.all([
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/master/stock-items'),
                    authenticatedFetch('/api/master/fleet-registrations').catch(() => null)
                ]);

                if (whRes.ok) setWarehouses(await whRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (fleetRes && fleetRes.ok) {
                    const fData = await fleetRes.json();
                    setFleets(Array.isArray(fData) ? fData : fData.data || []);
                }
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, []);

    // Load available stock in source warehouse whenever from_warehouse_id changes
    useEffect(() => {
        if (!formData.from_warehouse_id) {
            setSourceStockMap({});
            return;
        }

        const fetchSourceStock = async () => {
            setFetchingStock(true);
            try {
                const res = await authenticatedFetch(`/api/inventory/balances?warehouse_id=${formData.from_warehouse_id}`);
                if (res.ok) {
                    const json = await res.json();
                    const list = json.data || (Array.isArray(json) ? json : []);
                    const map: Record<number, number> = {};
                    list.forEach((b: any) => {
                        const id = Number(b.item_id);
                        const avail = parseFloat(b.qty_available !== undefined ? b.qty_available : (b.qty_on_hand || 0) - (b.qty_reserved || 0));
                        map[id] = (map[id] || 0) + (isNaN(avail) ? 0 : avail);
                    });
                    setSourceStockMap(map);
                }
            } catch (err) {
                console.error("Error fetching source warehouse stock:", err);
            } finally {
                setFetchingStock(false);
            }
        };

        fetchSourceStock();
    }, [formData.from_warehouse_id]);

    const handleLorryChange = (val: string) => {
        const matched = fleets.find(f => 
            (f.fleet_registration_number && f.fleet_registration_number.toLowerCase() === val.toLowerCase()) ||
            (f.fleet_number && f.fleet_number.toLowerCase() === val.toLowerCase())
        );
        setFormData(prev => ({
            ...prev,
            lorry_number: val,
            lorry_size: matched?.loading_capacity ? `${matched.loading_capacity}` : prev.lorry_size
        }));
    };

    const handleItemChange = (index: number, field: keyof TransferItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
            }
        } else {
            (item as any)[field] = value;
        }

        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '', batch_number: formData.batch_number || '' }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleSave = async (isSend = false) => {
        // Validation
        if (!formData.from_warehouse_id || !formData.to_warehouse_id) {
            toast.error("Please select both source and destination warehouses");
            return;
        }

        if (String(formData.from_warehouse_id) === String(formData.to_warehouse_id)) {
            toast.error("Source and Destination warehouses cannot be the same");
            return;
        }

        const validItems = items.filter(i => i.item_id);
        if (validItems.length === 0) {
            toast.error("Please add at least one stock item to transfer");
            return;
        }

        const invalidQty = validItems.some(i => i.quantity <= 0);
        if (invalidQty) {
            toast.error("Transfer quantity must be greater than zero");
            return;
        }

        // Validate stock availability in source warehouse
        const fromWh = warehouses.find(w => String(w.id) === String(formData.from_warehouse_id));
        const fromWhName = fromWh ? fromWh.warehouse_name : 'the source warehouse';

        for (const item of validItems) {
            const avail = sourceStockMap[item.item_id as number] || 0;
            if (avail <= 0) {
                toast.error(`"${item.item_name}" has NO available stock in "${fromWhName}" (Available: 0).`);
                return;
            }
            if (item.quantity > avail) {
                toast.error(`Requested quantity for "${item.item_name}" (${item.quantity} ${item.uom}) exceeds available stock in "${fromWhName}" (${avail} ${item.uom}).`);
                return;
            }
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: validItems,
            };

            const res = await authenticatedFetch('/api/inventory/transfer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || data.error || "Failed to save Transfer");

            if (isSend && data.transferId) {
                const sendRes = await authenticatedFetch(`/api/inventory/transfer/${data.transferId}/send`, {
                    method: 'POST'
                });
                const sendData = await sendRes.json().catch(() => null);
                if (!sendRes.ok) throw new Error(sendData?.error || sendData?.message || "Saved as draft, but failed to send");
                toast.success("Transfer Sent Successfully!");
            } else {
                toast.success("Transfer Saved as Draft");
            }
            navigate('/inventory/transfers');
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    const stockItemOptions = stockItems.map(s => {
        const id = s.id;
        const code = s.stock_number || s.code || '';
        const description = s.description || s.name || `Item #${id}`;
        const uom = s.unit || s.uom || '';
        const avail = formData.from_warehouse_id ? (sourceStockMap[id] || 0) : null;

        let stockInfo = '';
        if (formData.from_warehouse_id) {
            stockInfo = avail! > 0 ? `Available: ${avail} ${uom}` : `Out of Stock (0 ${uom})`;
        }

        const detailsParts = [uom ? `UOM: ${uom}` : '', stockInfo, s.category_name || ''].filter(Boolean);

        return {
            value: id,
            label: description,
            subLabel: code ? String(code) : undefined,
            details: detailsParts.join(' | '),
            data: s
        };
    });

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/inventory/transfers')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Stock Transfer</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => handleSave(false)} disabled={loading} className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50">
                        <FiSave /> Save Draft
                    </button>
                    <button onClick={() => handleSave(true)} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                        <FiSend /> SEND TRANSFER
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md space-y-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                {/* Warehouse and Basic Transfer Info */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>From Warehouse <span className="text-red-500">*</span></label>
                        <select
                            value={formData.from_warehouse_id}
                            onChange={e => setFormData({ ...formData, from_warehouse_id: e.target.value })}
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Source</option>
                            {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>To Warehouse <span className="text-red-500">*</span></label>
                        <select
                            value={formData.to_warehouse_id}
                            onChange={e => setFormData({ ...formData, to_warehouse_id: e.target.value })}
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                            <option value="">Select Destination</option>
                            {warehouses.map(w => <option key={w.id} value={w.id}>{w.warehouse_name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Transfer Date <span className="text-red-500">*</span></label>
                        <input
                            type="date"
                            value={formData.transfer_date}
                            onChange={e => setFormData({ ...formData, transfer_date: e.target.value })}
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        >
                        </input>
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Remarks</label>
                        <input
                            type="text"
                            value={formData.remarks}
                            onChange={e => setFormData({ ...formData, remarks: e.target.value })}
                            placeholder="Optional remarks"
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    </div>
                </div>

                {/* Transport & Batch Details */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-gray-100 dark:border-gray-800">
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Lorry Number</label>
                        <input
                            type="text"
                            list="fleet-lorry-list"
                            value={formData.lorry_number}
                            onChange={e => handleLorryChange(e.target.value)}
                            placeholder="e.g. WP CAA-1234"
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                        <datalist id="fleet-lorry-list">
                            {fleets.map(f => (
                                <option key={f.id} value={f.fleet_registration_number || f.fleet_number}>
                                    {f.fleet_number ? `${f.fleet_number} - ${f.loading_capacity || ''}` : ''}
                                </option>
                            ))}
                        </datalist>
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Lorry Size</label>
                        <input
                            type="text"
                            value={formData.lorry_size}
                            onChange={e => setFormData({ ...formData, lorry_size: e.target.value })}
                            placeholder="e.g. 10 ft / 14 ft / 20 ft / 5 Ton"
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Driver Name</label>
                        <input
                            type="text"
                            value={formData.driver_name}
                            onChange={e => setFormData({ ...formData, driver_name: e.target.value })}
                            placeholder="e.g. Kamal Perera"
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    </div>
                    <div>
                        <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Batch Number (Optional)</label>
                        <input
                            type="text"
                            value={formData.batch_number}
                            onChange={e => setFormData({ ...formData, batch_number: e.target.value })}
                            placeholder="e.g. BT-2026-001"
                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                        />
                    </div>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <table className="w-full text-left">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2">Item</th>
                            <th className="py-2 w-48">Available in Source</th>
                            <th className="py-2 w-40">Batch Number (Optional)</th>
                            <th className="py-2 w-32">Qty</th>
                            <th className="py-2 w-24">Unit</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => {
                            const avail = item.item_id && formData.from_warehouse_id !== '' 
                                ? (sourceStockMap[item.item_id as number] || 0) 
                                : null;
                            const isOutOfStock = avail !== null && avail <= 0;
                            const isOverQty = avail !== null && avail > 0 && item.quantity > avail;

                            return (
                                <tr key={index} className="border-b border-gray-100 dark:border-gray-800">
                                    <td className="py-2 min-w-[220px]">
                                        <SearchableSelect
                                            options={stockItemOptions}
                                            value={item.item_id}
                                            onChange={(val) => handleItemChange(index, 'item_id', val)}
                                            isDark={isDark}
                                            small={true}
                                            placeholder="Type or select Item..."
                                        />
                                    </td>
                                    <td className="py-2">
                                        {!formData.from_warehouse_id ? (
                                            <span className="text-xs text-amber-500 font-medium italic">Select Source WH</span>
                                        ) : !item.item_id ? (
                                            <span className="text-xs text-gray-400 italic">Select item</span>
                                        ) : isOutOfStock ? (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20">
                                                0 {item.uom} (Out of Stock)
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
                                                {avail} {item.uom}
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-2">
                                        <input 
                                            type="text" 
                                            value={item.batch_number || ''} 
                                            onChange={e => handleItemChange(index, 'batch_number', e.target.value)} 
                                            placeholder={formData.batch_number || "Batch / Lot No"}
                                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                        />
                                    </td>
                                    <td className="py-2">
                                        <input 
                                            type="number" 
                                            min="1"
                                            value={item.quantity} 
                                            onChange={e => handleItemChange(index, 'quantity', e.target.value)} 
                                            className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${
                                                isOutOfStock || isOverQty 
                                                    ? 'border-rose-500 focus:ring-rose-500/50 bg-rose-50/20 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 font-bold' 
                                                    : isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                                            }`} 
                                        />
                                        {isOutOfStock ? (
                                            <p className="text-[10px] text-rose-500 font-bold mt-1">Out of Stock</p>
                                        ) : isOverQty ? (
                                            <p className="text-[10px] text-rose-500 font-bold mt-1">Max avail: {avail} {item.uom}</p>
                                        ) : null}
                                    </td>
                                    <td className="py-2">
                                        <input type="text" value={item.uom} readOnly className={`w-full p-2 bg-gray-50 border rounded ${isDark ? 'bg-gray-800 border-gray-700 text-gray-400' : 'bg-gray-50 border-gray-300 text-gray-500'}`} />
                                    </td>
                                    <td className="py-2 text-center text-red-500">
                                        <button onClick={() => removeItem(index)}><FiTrash2 /></button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <button onClick={addItem} className="mt-4 flex items-center gap-2 text-blue-600 font-medium">
                    <FiPlus /> Add Item
                </button>
            </div>
        </div>
    );
};

export default TransferCreate;


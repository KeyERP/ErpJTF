import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiSave, FiPlus, FiTrash2, FiLayers, FiList } from 'react-icons/fi';
import SearchableSelect from '../../components/common/SearchableSelect';
import { mapSuppliersToOptions, mapPurchaseOrdersToOptions, mapStockItemsToOptions } from '../../utils/selectHelpers';
import { srmService } from '../../services/srmService';
import BatchSerialModal from '../../components/inventory/BatchSerialModal';

interface BatchData {
    batch_number: string;
    quantity: number;
    expiry_date: string;
    serials: string[];
}

interface GRNItem {
    item_id: number | '';
    item_name: string;
    quantity: number;
    uom: string;
    unit_price: number;
    total_price: number;
    lot_number: string;
    serial_number: string;
    expiry_date: string;
    batches: BatchData[];
}

const GRNCreate: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [loading, setLoading] = useState(false);
    const [suppliers, setSuppliers] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);
    const [activePOs, setActivePOs] = useState<any[]>([]);
    const [selectedPoId, setSelectedPoId] = useState<string | number>('');

    // Modal state
    const [showBatchModal, setShowBatchModal] = useState(false);
    const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);

    const [formData, setFormData] = useState({
        supplier_id: '' as string | number,
        warehouse_id: '' as string | number,
        grn_date: new Date().toISOString().split('T')[0],
        po_number: '',
        status: 1, // 1: Draft, 2: Posted
    });

    const [items, setItems] = useState<GRNItem[]>([
        { item_id: '', item_name: '', quantity: 1, uom: '', unit_price: 0, total_price: 0, lot_number: '', serial_number: '', expiry_date: '', batches: [] }
    ]);

    const [searchParams] = useSearchParams();
    const poIdParam = searchParams.get('po_id');

    useEffect(() => {
        const fetchMasters = async () => {
            try {
                const [suppRes, whRes, stockRes] = await Promise.all([
                    authenticatedFetch('/api/master/suppliers'),
                    authenticatedFetch('/api/master/warehouses'),
                    authenticatedFetch('/api/master/stock-items'),
                ]);

                if (suppRes.ok) setSuppliers(await suppRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (whRes.ok) setWarehouses(await whRes.json().then(d => Array.isArray(d) ? d : d.data || []));
                if (stockRes.ok) setStockItems(await stockRes.json().then(d => Array.isArray(d) ? d : d.data || []));

                // Fetch initial active POs
                const pos = await srmService.getActivePOs();
                setActivePOs(pos);

                // If po_id was passed via query parameter, auto-load it
                if (poIdParam) {
                    await handlePoChange(poIdParam);
                }
            } catch (err) {
                toast.error("Failed to load master data");
            }
        };
        fetchMasters();
    }, [poIdParam]);

    const handleSupplierChange = async (supplierId: string | number) => {
        setFormData(prev => ({ ...prev, supplier_id: supplierId, po_number: '' }));
        setSelectedPoId('');
        try {
            const pos = await srmService.getActivePOs(Number(supplierId) || undefined);
            setActivePOs(pos);
        } catch (err) {
            toast.error("Failed to filter POs");
        }
    };

    const handlePoChange = async (poId: string | number) => {
        if (!poId) {
            setSelectedPoId('');
            setFormData(prev => ({ ...prev, po_number: '' }));
            return;
        }

        setSelectedPoId(poId);
        setLoading(true);
        try {
            const poDetails = await srmService.getPODetails(Number(poId));
            setFormData(prev => ({ 
                ...prev, 
                supplier_id: poDetails.supplier_id, 
                po_number: poDetails.po_number 
            }));

            // Ensure activePOs list includes this PO for select display
            setActivePOs(prev => {
                if (!prev.some(p => p.id == poDetails.id)) {
                    return [{
                        id: poDetails.id,
                        po_number: poDetails.po_number,
                        supplier_id: poDetails.supplier_id,
                        supplier_name: poDetails.supplier_name
                    }, ...prev];
                }
                return prev;
            });
            
            // Limit to max 9 items per GRN
            if (poDetails.items && poDetails.items.length > 9) {
                toast.error(`Selected PO contains ${poDetails.items.length} items. A maximum of 9 items are allowed per GRN, so only the first 9 items were loaded.`);
            }

            // Map PO items to GRN items (max 9)
            const newItems = (poDetails.items || []).slice(0, 9).map((item: any) => ({
                item_id: item.item_id,
                item_name: item.description || item.stock_number || `Item #${item.item_id}`,
                quantity: Number(item.quantity) || 0,
                uom: item.unit || 'pcs',
                unit_price: Number(item.unit_price) || 0,
                total_price: (Number(item.quantity) || 0) * (Number(item.unit_price) || 0),
                lot_number: '',
                serial_number: '',
                expiry_date: '',
                batches: []
            }));
            if (newItems.length > 0) {
                setItems(newItems);
            }
            toast.success(`Loaded items from PO ${poDetails.po_number}`);
        } catch (err) {
            toast.error("Failed to load PO details");
        } finally {
            setLoading(false);
        }
    };

    const handleItemChange = (index: number, field: keyof GRNItem, value: any) => {
        const newItems = [...items];
        const item = { ...newItems[index] };

        if (field === 'item_id') {
            const stockItem = stockItems.find(s => s.id == value);
            if (stockItem) {
                item.item_id = stockItem.id;
                item.item_name = stockItem.description || stockItem.stock_number;
                item.uom = stockItem.unit || '';
                item.unit_price = Number(stockItem.cost_price) || 0;
            }
        } else {
            (item as any)[field] = value;
        }

        item.total_price = (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
        newItems[index] = item;
        setItems(newItems);
    };

    const addItem = () => {
        if (items.length >= 9) {
            toast.error("A maximum of 9 items are allowed per GRN. You cannot add more items.");
            return;
        }
        setItems([...items, { item_id: '', item_name: '', quantity: 1, uom: '', unit_price: 0, total_price: 0, lot_number: '', serial_number: '', expiry_date: '', batches: [] }]);
    };

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index));
        }
    };

    const handleOpenBatchModal = (index: number) => {
        setActiveItemIndex(index);
        setShowBatchModal(true);
    };

    const handleSaveBatches = (batches: BatchData[]) => {
        if (activeItemIndex !== null) {
            const newItems = [...items];
            newItems[activeItemIndex].batches = batches;
            
            // Sync the first batch/serial to the main row for backward compatibility/quick view
            if (batches.length > 0) {
                newItems[activeItemIndex].lot_number = batches[0].batch_number;
                newItems[activeItemIndex].expiry_date = batches[0].expiry_date;
                if (batches[0].serials.length > 0) {
                    newItems[activeItemIndex].serial_number = batches[0].serials[0] + (batches[0].serials.length > 1 ? ` (+${batches[0].serials.length - 1} more)` : '');
                }
            }
            
            setItems(newItems);
            toast.success(`Updated batches for ${newItems[activeItemIndex].item_name}`);
        }
    };

    const handleSave = async () => {
        if (!formData.supplier_id || !formData.warehouse_id || !formData.po_number) {
            toast.error("Please select supplier, warehouse and a valid Purchase Order");
            return;
        }

        // Validate items
        const invalidItem = items.find(i => i.item_id && i.quantity > 0 && i.batches.length === 0);
        if (invalidItem) {
            toast.error(`Please configure batches/serials for ${invalidItem.item_name}`);
            return;
        }

        const validItems = items.filter(i => i.item_id && i.quantity > 0);

        if (validItems.length > 9) {
            toast.error("A maximum of 9 items are allowed per GRN.");
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                items: validItems,
                status: Number(formData.status)
            };

            const res = await authenticatedFetch('/api/inventory/grn', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed to save GRN");

            toast.success("GRN Saved Successfully!");
            navigate('/inventory/grn');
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
                    <button onClick={() => navigate('/inventory/grn')} className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        <FiArrowLeft size={24} />
                    </button>
                    <h1 className={`text-2xl font-bold ${theme.headingText}`}>New Goods Received Note</h1>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleSave} disabled={loading} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 shadow-lg">
                        <FiSave /> Save GRN
                    </button>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md grid grid-cols-1 md:grid-cols-5 gap-6 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Supplier <span className="text-red-500">*</span></label>
                    <SearchableSelect
                        options={mapSuppliersToOptions(suppliers)}
                        value={formData.supplier_id}
                        onChange={(val) => handleSupplierChange(val)}
                        isDark={isDark}
                        placeholder="Select Supplier..."
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Warehouse <span className="text-red-500">*</span></label>
                    <SearchableSelect
                        options={warehouses.map(w => ({ value: w.id, label: w.warehouse_name, subLabel: w.warehouse_code }))}
                        value={formData.warehouse_id}
                        onChange={val => setFormData({ ...formData, warehouse_id: val })}
                        isDark={isDark}
                        placeholder="Select Warehouse..."
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>GRN Date <span className="text-red-500">*</span></label>
                    <input
                        type="date"
                        value={formData.grn_date}
                        onChange={e => setFormData({ ...formData, grn_date: e.target.value })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Purchase Order <span className="text-red-500">*</span></label>
                    <SearchableSelect
                        options={mapPurchaseOrdersToOptions(activePOs)}
                        value={selectedPoId}
                        onChange={(val) => handlePoChange(val)}
                        isDark={isDark}
                        placeholder="Select Purchase Order..."
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Status <span className="text-red-500">*</span></label>
                    <select
                        value={formData.status}
                        onChange={e => setFormData({ ...formData, status: Number(e.target.value) })}
                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
                    >
                        <option value={1}>Pending</option>
                        <option value={2}>Partial Delivered</option>
                        <option value={3}>Delivered</option>
                    </select>
                </div>
            </div>

            <div className={`p-6 rounded-xl shadow-md overflow-x-auto border mt-6 ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                <table className="w-full text-left">
                    <thead>
                        <tr className={`border-b text-sm ${isDark ? 'border-gray-700 text-gray-400' : 'border-gray-200 text-gray-600'}`}>
                            <th className="py-2">Item</th>
                            <th className="py-2 w-24">Qty</th>
                            <th className="py-2 w-32">UOM</th>
                            <th className="py-2 w-48 text-center">Batches & Serials</th>
                            <th className="py-2 w-32">Price</th>
                            <th className="py-2 w-32 text-right">Total</th>
                            <th className="py-2 w-10"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index} className="border-b border-gray-100 dark:border-gray-800">
                                <td className="py-2 min-w-[220px]">
                                    <SearchableSelect
                                        options={mapStockItemsToOptions(stockItems)}
                                        value={item.item_id}
                                        onChange={(val) => handleItemChange(index, 'item_id', val)}
                                        isDark={isDark}
                                        small={true}
                                        placeholder="Type or select Item..."
                                    />
                                </td>
                                <td className="py-2">
                                    <input 
                                        type="number" 
                                        min="1"
                                        value={item.quantity} 
                                        onChange={e => handleItemChange(index, 'quantity', e.target.value)} 
                                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                    />
                                </td>
                                <td className="py-2 px-1">
                                    {item.uom ? (
                                        <div className={`
                                            inline-flex items-center justify-center w-full px-3 py-2 rounded-xl text-xs font-bold tracking-widest uppercase
                                            border transition-all duration-300 select-none
                                            ${isDark
                                                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300 shadow-[0_0_12px_rgba(99,102,241,0.15)]'
                                                : 'bg-indigo-50 border-indigo-200 text-indigo-600 shadow-sm'
                                            }
                                        `}>
                                            {item.uom}
                                        </div>
                                    ) : (
                                        <div className={`
                                            inline-flex items-center justify-center w-full px-3 py-2 rounded-xl text-xs font-medium
                                            border border-dashed transition-all duration-300 select-none
                                            ${isDark
                                                ? 'bg-gray-800/50 border-gray-600 text-gray-500'
                                                : 'bg-gray-50 border-gray-300 text-gray-400'
                                            }
                                        `}>
                                            —
                                        </div>
                                    )}
                                </td>
                                <td className="py-2 text-center">
                                    <button 
                                        onClick={() => handleOpenBatchModal(index)}
                                        className={`flex items-center gap-2 mx-auto px-4 py-2 rounded-xl text-xs font-bold transition-all ${item.batches.length > 0 ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 hover:bg-indigo-500 hover:text-white'}`}
                                    >
                                        <FiList />
                                        {item.batches.length > 0 ? `${item.batches.length} Batches Configured` : 'Manage Batches'}
                                    </button>
                                </td>
                                <td className="py-2">
                                    <input 
                                        type="number" 
                                        step="0.01"
                                        min="0"
                                        value={item.unit_price} 
                                        onChange={e => handleItemChange(index, 'unit_price', e.target.value)} 
                                        className={`w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500/50 transition-all ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'}`} 
                                    />
                                </td>
                                <td className="py-2 text-right font-medium">
                                    {(Number(item.total_price) || 0).toFixed(2)}
                                </td>
                                <td className="py-2 text-center text-red-500">
                                    <button onClick={() => removeItem(index)}><FiTrash2 /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="mt-4 flex items-center justify-between">
                    <button 
                        onClick={addItem} 
                        disabled={items.length >= 9}
                        className={`flex items-center gap-2 font-medium ${items.length >= 9 ? 'text-gray-400 cursor-not-allowed' : 'text-blue-600 hover:text-blue-700'}`}
                    >
                        <FiPlus /> Add Item
                    </button>
                    <span className={`text-xs font-semibold ${items.length >= 9 ? 'text-amber-500 font-bold' : isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Items: {items.length} / 9 {items.length >= 9 ? '(Maximum 9 rows reached)' : '(Max 9 items per GRN)'}
                    </span>
                </div>
            </div>

            {/* Batch & Serial Modal */}
            {activeItemIndex !== null && (
                <BatchSerialModal
                    isOpen={showBatchModal}
                    onClose={() => setShowBatchModal(false)}
                    itemName={items[activeItemIndex].item_name}
                    totalQuantity={items[activeItemIndex].quantity}
                    initialBatches={items[activeItemIndex].batches}
                    onSave={handleSaveBatches}
                />
            )}
        </div>
    );
};

export default GRNCreate;


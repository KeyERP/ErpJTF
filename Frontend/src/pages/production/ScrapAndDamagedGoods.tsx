import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    FiScissors, 
    FiAlertTriangle, 
    FiPlus, 
    FiSearch, 
    FiFilter, 
    FiTrash2, 
    FiEye, 
    FiRefreshCw, 
    FiCalendar, 
    FiLayers, 
    FiBox, 
    FiCheckCircle, 
    FiX, 
    FiFileText,
    FiActivity,
    FiTrendingDown,
    FiCheck
} from 'react-icons/fi';
import { useSearchParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { authenticatedFetch } from '../../utils/api';
import toast from 'react-hot-toast';

interface ScrapRecord {
    id: number;
    scrap_number: string;
    source_type: 'STOCK_CONVERSION' | 'PRODUCTION';
    stock_conversion_id?: number | null;
    conversion_number?: string | null;
    job_order_id?: number | null;
    jo_number?: string | null;
    batch_no?: string | null;
    source_reference?: string | null;
    item_id?: number | null;
    item_description?: string | null;
    scrap_type: string;
    scrap_weight: number | string;
    uom: string;
    warehouse_id?: number | null;
    warehouse_name?: string | null;
    scrap_date: string;
    disposition: string;
    recorded_by_name?: string | null;
    remarks?: string | null;
    created_at?: string;
    sc_code?: string;
    mother_coil_serial?: string;
    mother_coil_weight?: number | string;
}

interface DamagedGoodRecord {
    id: number;
    damage_number: string;
    job_order_id?: number | null;
    jo_number: string;
    batch_no: string;
    item_id?: number | null;
    item_description?: string | null;
    serial_no?: string | null;
    damaged_qty: number | string;
    damaged_weight?: number | string | null;
    uom: string;
    damage_reason: string;
    action_taken: string;
    warehouse_id?: number | null;
    warehouse_name?: string | null;
    damage_date: string;
    reported_by_name?: string | null;
    remarks?: string | null;
    created_at?: string;
}

interface StockConversionOption {
    id: number;
    conversion_number: string;
    conversion_date: string;
    source_stock_number: string;
    source_description: string;
    source_original_serial: string;
    source_weight: number | string;
    total_output_weight: number | string;
    registered_scrap_weight: number | string;
    logged_scrap_weight: number | string;
}

interface JobOrderOption {
    job_order_id: number;
    jo_number: string;
    demand_source?: string;
    reference_no?: string;
    stock_item_id?: number;
    item_code?: string;
    item_description?: string;
    planned_quantity?: number | string;
    uom?: string;
    status?: string;
    batches: string[];
}

export default function ScrapAndDamagedGoods() {
    const { theme, isDark } = useTheme();
    const [searchParams, setSearchParams] = useSearchParams();

    // Active Section: 'scraps' | 'damaged' | 'both'
    const sectionParam = searchParams.get('section');
    const [activeSection, setActiveSection] = useState<'scraps' | 'damaged' | 'both'>(
        sectionParam === 'damaged' ? 'damaged' : sectionParam === 'both' ? 'both' : 'scraps'
    );

    // Common Master Data
    const [warehouses, setWarehouses] = useState<any[]>([]);
    const [stockConversions, setStockConversions] = useState<StockConversionOption[]>([]);
    const [jobOrders, setJobOrders] = useState<JobOrderOption[]>([]);
    const [stockItems, setStockItems] = useState<any[]>([]);

    // Scraps State
    const [scrapsList, setScrapsList] = useState<ScrapRecord[]>([]);
    const [scrapsStats, setScrapsStats] = useState<any>({});
    const [scrapsLoading, setScrapsLoading] = useState(false);
    const [scrapSearch, setScrapSearch] = useState('');
    const [scrapSourceFilter, setScrapSourceFilter] = useState<'ALL' | 'STOCK_CONVERSION' | 'PRODUCTION'>('ALL');
    const [showScrapForm, setShowScrapForm] = useState(false);
    const [scrapSubmitting, setScrapSubmitting] = useState(false);

    // Scrap Form State
    const [scrapForm, setScrapForm] = useState({
        source_type: 'STOCK_CONVERSION' as 'STOCK_CONVERSION' | 'PRODUCTION',
        stock_conversion_id: '' as string | number,
        conversion_number: '',
        job_order_id: '' as string | number,
        jo_number: '',
        batch_no: '',
        source_reference: '',
        item_id: '' as string | number,
        item_description: '',
        scrap_type: 'Side Trimming (Edge Scrap)',
        scrap_weight: '',
        uom: 'Kg',
        warehouse_id: '' as string | number,
        scrap_date: new Date().toISOString().slice(0, 10),
        disposition: 'Recycle / Resell',
        remarks: ''
    });

    // Damaged Goods State
    const [damagedList, setDamagedList] = useState<DamagedGoodRecord[]>([]);
    const [damagedStats, setDamagedStats] = useState<any>({});
    const [damagedLoading, setDamagedLoading] = useState(false);
    const [damagedSearch, setDamagedSearch] = useState('');
    const [damagedActionFilter, setDamagedActionFilter] = useState('ALL');
    const [showDamagedForm, setShowDamagedForm] = useState(false);
    const [damagedSubmitting, setDamagedSubmitting] = useState(false);

    // Damaged Form State
    const [damagedForm, setDamagedForm] = useState({
        job_order_id: '' as string | number,
        jo_number: '',
        batch_no: '',
        item_id: '' as string | number,
        item_description: '',
        serial_no: '',
        damaged_qty: '',
        damaged_weight: '',
        uom: 'Pcs',
        damage_reason: 'Denting / Ovality Deformation',
        custom_reason: '',
        action_taken: 'Quarantine',
        warehouse_id: '' as string | number,
        damage_date: new Date().toISOString().slice(0, 10),
        remarks: ''
    });

    // Detail Modal State
    const [detailModal, setDetailModal] = useState<{
        isOpen: boolean;
        type: 'scrap' | 'damaged' | null;
        data: any;
    }>({ isOpen: false, type: null, data: null });

    // Sync section state with query param
    const handleSectionChange = (section: 'scraps' | 'damaged' | 'both') => {
        setActiveSection(section);
        setSearchParams({ section });
    };

    // Load Initial Data
    useEffect(() => {
        loadMasterData();
        fetchScrapsData();
        fetchDamagedData();
    }, []);

    const toArray = (data: any): any[] => {
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.data)) return data.data;
        if (Array.isArray(data?.rows)) return data.rows;
        return [];
    };

    const loadMasterData = async () => {
        try {
            const [whRes, convRes, joRes, itemsRes] = await Promise.all([
                authenticatedFetch('/api/master/warehouses'),
                authenticatedFetch('/api/production/scraps/conversions'),
                authenticatedFetch('/api/production/damaged-goods/job-orders'),
                authenticatedFetch('/api/master/stock-items')
            ]);

            if (whRes.ok) {
                const whJson = await whRes.json();
                setWarehouses(toArray(whJson));
            }
            if (convRes.ok) {
                const convJson = await convRes.json();
                setStockConversions(toArray(convJson));
            }
            if (joRes.ok) {
                const joJson = await joRes.json();
                setJobOrders(toArray(joJson));
            }
            if (itemsRes.ok) {
                const itemsJson = await itemsRes.json();
                setStockItems(toArray(itemsJson));
            }
        } catch (err) {
            console.error("Error loading master data:", err);
        }
    };

    const fetchScrapsData = async () => {
        setScrapsLoading(true);
        try {
            const [listRes, statsRes] = await Promise.all([
                authenticatedFetch('/api/production/scraps'),
                authenticatedFetch('/api/production/scraps/stats')
            ]);
            if (listRes.ok) {
                setScrapsList(toArray(await listRes.json()));
            }
            if (statsRes.ok) setScrapsStats(await statsRes.json());
        } catch (err) {
            console.error("Error fetching scraps:", err);
            toast.error("Failed to load scrap records");
        } finally {
            setScrapsLoading(false);
        }
    };

    const fetchDamagedData = async () => {
        setDamagedLoading(true);
        try {
            const [listRes, statsRes] = await Promise.all([
                authenticatedFetch('/api/production/damaged-goods'),
                authenticatedFetch('/api/production/damaged-goods/stats')
            ]);
            if (listRes.ok) {
                setDamagedList(toArray(await listRes.json()));
            }
            if (statsRes.ok) setDamagedStats(await statsRes.json());
        } catch (err) {
            console.error("Error fetching damaged goods:", err);
            toast.error("Failed to load damaged goods records");
        } finally {
            setDamagedLoading(false);
        }
    };

    // Auto-fill when selecting Stock Conversion for Scrap
    const handleSelectStockConversion = (conversionId: string) => {
        const selected = stockConversions.find(c => String(c.id) === conversionId);
        if (selected) {
            const motherWt = parseFloat(String(selected.source_weight || 0));
            const outWt = parseFloat(String(selected.total_output_weight || 0));
            const suggestedTrimWaste = Math.max(0, motherWt - outWt);

            setScrapForm(prev => ({
                ...prev,
                stock_conversion_id: selected.id,
                conversion_number: selected.conversion_number,
                source_reference: `Mother Coil: ${selected.source_original_serial || selected.source_stock_number}`,
                item_description: selected.source_description || `Mother Coil (${selected.source_stock_number})`,
                scrap_weight: prev.scrap_weight || (suggestedTrimWaste > 0 ? suggestedTrimWaste.toFixed(2) : ''),
                uom: 'Kg',
                scrap_type: 'Side Trimming (Edge Scrap)'
            }));
        } else {
            setScrapForm(prev => ({
                ...prev,
                stock_conversion_id: '',
                conversion_number: '',
                source_reference: '',
                item_description: ''
            }));
        }
    };

    // Auto-fill when selecting Job Order for Damaged Goods
    const handleSelectJobOrder = (joId: string) => {
        const selected = jobOrders.find(j => String(j.job_order_id) === joId);
        if (selected) {
            setDamagedForm(prev => ({
                ...prev,
                job_order_id: selected.job_order_id,
                jo_number: selected.jo_number,
                item_id: selected.stock_item_id || '',
                item_description: selected.item_description || `Job Order Item (${selected.item_code || ''})`,
                uom: selected.uom || 'Pcs',
                // Pre-fill first known batch if available and batch currently empty
                batch_no: prev.batch_no || (selected.batches && selected.batches.length > 0 ? selected.batches[0] : '')
            }));
        } else {
            setDamagedForm(prev => ({
                ...prev,
                job_order_id: '',
                jo_number: '',
                item_id: '',
                item_description: ''
            }));
        }
    };

    // Submit Scrap Entry
    const handleSaveScrap = async (e: React.FormEvent) => {
        e.preventDefault();
        const weight = parseFloat(scrapForm.scrap_weight);
        if (!weight || weight <= 0) {
            toast.error("Please enter a valid scrap weight greater than 0");
            return;
        }

        if (scrapForm.source_type === 'STOCK_CONVERSION' && !scrapForm.stock_conversion_id && !scrapForm.conversion_number) {
            toast.error("Please select or specify a Stock Conversion");
            return;
        }

        if (scrapForm.source_type === 'PRODUCTION' && !scrapForm.job_order_id && !scrapForm.jo_number && !scrapForm.source_reference) {
            toast.error("Please specify Job Order or Production line reference");
            return;
        }

        setScrapSubmitting(true);
        try {
            const payload = {
                source_type: scrapForm.source_type,
                stock_conversion_id: scrapForm.stock_conversion_id ? Number(scrapForm.stock_conversion_id) : null,
                conversion_number: scrapForm.conversion_number,
                job_order_id: scrapForm.job_order_id ? Number(scrapForm.job_order_id) : null,
                jo_number: scrapForm.jo_number,
                batch_no: scrapForm.batch_no,
                source_reference: scrapForm.source_reference,
                item_id: scrapForm.item_id ? Number(scrapForm.item_id) : null,
                item_description: scrapForm.item_description,
                scrap_type: scrapForm.scrap_type,
                scrap_weight: weight,
                uom: scrapForm.uom,
                warehouse_id: scrapForm.warehouse_id ? Number(scrapForm.warehouse_id) : null,
                scrap_date: scrapForm.scrap_date,
                disposition: scrapForm.disposition,
                remarks: scrapForm.remarks
            };

            const res = await authenticatedFetch('/api/production/scraps', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Failed to record scrap entry");
            }

            toast.success("Scrap details recorded successfully!");
            setShowScrapForm(false);
            setScrapForm({
                source_type: 'STOCK_CONVERSION',
                stock_conversion_id: '',
                conversion_number: '',
                job_order_id: '',
                jo_number: '',
                batch_no: '',
                source_reference: '',
                item_id: '',
                item_description: '',
                scrap_type: 'Side Trimming (Edge Scrap)',
                scrap_weight: '',
                uom: 'Kg',
                warehouse_id: '',
                scrap_date: new Date().toISOString().slice(0, 10),
                disposition: 'Recycle / Resell',
                remarks: ''
            });

            fetchScrapsData();
            loadMasterData();
        } catch (err: any) {
            toast.error(err.message || "Failed to record scrap");
        } finally {
            setScrapSubmitting(false);
        }
    };

    // Submit Damaged Goods Entry
    const handleSaveDamaged = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!damagedForm.job_order_id && !damagedForm.jo_number) {
            toast.error("Please enter or select which Job Order the goods belong to");
            return;
        }

        if (!damagedForm.batch_no.trim()) {
            toast.error("Please enter which production Batch the goods were damaged in");
            return;
        }

        const qty = parseFloat(damagedForm.damaged_qty);
        if (!qty || qty <= 0) {
            toast.error("Please enter a valid damaged quantity greater than 0");
            return;
        }

        const finalReason = damagedForm.damage_reason === 'Other' && damagedForm.custom_reason.trim()
            ? damagedForm.custom_reason.trim()
            : damagedForm.damage_reason;

        setDamagedSubmitting(true);
        try {
            const payload = {
                job_order_id: damagedForm.job_order_id ? Number(damagedForm.job_order_id) : null,
                jo_number: damagedForm.jo_number,
                batch_no: damagedForm.batch_no.trim(),
                item_id: damagedForm.item_id ? Number(damagedForm.item_id) : null,
                item_description: damagedForm.item_description,
                serial_no: damagedForm.serial_no || null,
                damaged_qty: qty,
                damaged_weight: damagedForm.damaged_weight ? parseFloat(damagedForm.damaged_weight) : null,
                uom: damagedForm.uom,
                damage_reason: finalReason,
                action_taken: damagedForm.action_taken,
                warehouse_id: damagedForm.warehouse_id ? Number(damagedForm.warehouse_id) : null,
                damage_date: damagedForm.damage_date,
                remarks: damagedForm.remarks
            };

            const res = await authenticatedFetch('/api/production/damaged-goods', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || "Failed to record damaged goods entry");
            }

            toast.success("Damaged goods registered successfully!");
            setShowDamagedForm(false);
            setDamagedForm({
                job_order_id: '',
                jo_number: '',
                batch_no: '',
                item_id: '',
                item_description: '',
                serial_no: '',
                damaged_qty: '',
                damaged_weight: '',
                uom: 'Pcs',
                damage_reason: 'Denting / Ovality Deformation',
                custom_reason: '',
                action_taken: 'Quarantine',
                warehouse_id: '',
                damage_date: new Date().toISOString().slice(0, 10),
                remarks: ''
            });

            fetchDamagedData();
        } catch (err: any) {
            toast.error(err.message || "Failed to record damaged goods");
        } finally {
            setDamagedSubmitting(false);
        }
    };

    // Delete Scrap
    const handleDeleteScrap = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this scrap record?")) return;
        try {
            const res = await authenticatedFetch(`/api/production/scraps/${id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success("Scrap record deleted");
                fetchScrapsData();
            } else {
                toast.error("Failed to delete scrap record");
            }
        } catch {
            toast.error("Failed to delete scrap record");
        }
    };

    // Delete Damaged Goods
    const handleDeleteDamaged = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this damaged goods record?")) return;
        try {
            const res = await authenticatedFetch(`/api/production/damaged-goods/${id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success("Damaged goods record deleted");
                fetchDamagedData();
            } else {
                toast.error("Failed to delete record");
            }
        } catch {
            toast.error("Failed to delete record");
        }
    };

    // Filtered Scraps List
    const filteredScraps = useMemo(() => {
        return scrapsList.filter(item => {
            const matchesSource = scrapSourceFilter === 'ALL' || item.source_type === scrapSourceFilter;
            const q = scrapSearch.toLowerCase().trim();
            const matchesSearch = !q || (
                (item.scrap_number && item.scrap_number.toLowerCase().includes(q)) ||
                (item.conversion_number && item.conversion_number.toLowerCase().includes(q)) ||
                (item.jo_number && item.jo_number.toLowerCase().includes(q)) ||
                (item.mother_coil_serial && item.mother_coil_serial.toLowerCase().includes(q)) ||
                (item.source_reference && item.source_reference.toLowerCase().includes(q)) ||
                (item.item_description && item.item_description.toLowerCase().includes(q)) ||
                (item.scrap_type && item.scrap_type.toLowerCase().includes(q))
            );
            return matchesSource && matchesSearch;
        });
    }, [scrapsList, scrapSourceFilter, scrapSearch]);

    // Filtered Damaged List
    const filteredDamaged = useMemo(() => {
        return damagedList.filter(item => {
            const matchesAction = damagedActionFilter === 'ALL' || item.action_taken === damagedActionFilter;
            const q = damagedSearch.toLowerCase().trim();
            const matchesSearch = !q || (
                (item.damage_number && item.damage_number.toLowerCase().includes(q)) ||
                (item.jo_number && item.jo_number.toLowerCase().includes(q)) ||
                (item.batch_no && item.batch_no.toLowerCase().includes(q)) ||
                (item.item_description && item.item_description.toLowerCase().includes(q)) ||
                (item.serial_no && item.serial_no.toLowerCase().includes(q)) ||
                (item.damage_reason && item.damage_reason.toLowerCase().includes(q))
            );
            return matchesAction && matchesSearch;
        });
    }, [damagedList, damagedActionFilter, damagedSearch]);

    return (
        <div className={`p-4 md:p-6 space-y-6 min-h-screen ${theme.mainBg}`}>
            {/* Header with Title and Mode Switcher */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-600 text-white shadow-md shadow-orange-500/20">
                            <FiScissors className="text-2xl" />
                        </div>
                        <div>
                            <h1 className={`text-2xl md:text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
                                Scrap & Damaged Goods <span className="text-blue-600 dark:text-blue-400">Management</span>
                            </h1>
                            <p className={`text-xs md:text-sm ${theme.textSecondary} mt-0.5`}>
                                Log side trimmed scraps from coil slitting, production scraps, and damaged finished goods by job order and batch.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Section Toggle Pill */}
                <div className={`inline-flex p-1.5 rounded-2xl border ${theme.borderColor} ${isDark ? 'bg-slate-900/80' : 'bg-slate-100'} shadow-sm self-start md:self-auto`}>
                    <button
                        onClick={() => handleSectionChange('scraps')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            activeSection === 'scraps'
                                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                                : `${theme.textSecondary} hover:${theme.textPrimary}`
                        }`}
                    >
                        <FiScissors className="text-sm" />
                        <span>1. Scraps & Side Trims</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeSection === 'scraps' ? 'bg-amber-700 text-amber-100' : 'bg-slate-200 dark:bg-slate-800'}`}>
                            {scrapsList.length}
                        </span>
                    </button>

                    <button
                        onClick={() => handleSectionChange('damaged')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                            activeSection === 'damaged'
                                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                                : `${theme.textSecondary} hover:${theme.textPrimary}`
                        }`}
                    >
                        <FiAlertTriangle className="text-sm" />
                        <span>2. Damaged Finished Goods</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeSection === 'damaged' ? 'bg-rose-700 text-rose-100' : 'bg-slate-200 dark:bg-slate-800'}`}>
                            {damagedList.length}
                        </span>
                    </button>

                    <button
                        onClick={() => handleSectionChange('both')}
                        className={`hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                            activeSection === 'both'
                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                : `${theme.textSecondary} hover:${theme.textPrimary}`
                        }`}
                    >
                        <FiLayers className="text-sm" />
                        <span>Dual View</span>
                    </button>
                </div>
            </div>

            {/* Quick Context Banner */}
            <div className={`p-4 rounded-2xl border ${isDark ? 'bg-blue-950/20 border-blue-800/40' : 'bg-blue-50/70 border-blue-200'} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs`}>
                <div className="flex items-center gap-3">
                    <span className="flex h-3 w-3 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                    </span>
                    <p className={`${isDark ? 'text-blue-300' : 'text-blue-900'} font-medium`}>
                        <strong className="font-bold">Edge Trims & Yield Tracking:</strong> Side trimmed coil pieces from stock slitting are automatically recorded with their measured weight. Damaged pipes in finished goods are linked directly to their production Job Order and Batch number.
                    </p>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                        onClick={() => { fetchScrapsData(); fetchDamagedData(); loadMasterData(); }}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} hover:opacity-80 transition-opacity font-semibold`}
                    >
                        <FiRefreshCw className="text-xs" /> Refresh
                    </button>
                </div>
            </div>

            {/* ========================================================================= */}
            {/* SECTION 1: SCRAP MANAGEMENT & SIDE TRIMMING DETAILS                        */}
            {/* ========================================================================= */}
            {(activeSection === 'scraps' || activeSection === 'both') && (
                <div className="space-y-6">
                    {/* Section 1 Header & Action */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-amber-500/20">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black">
                                1
                            </div>
                            <div>
                                <h2 className={`text-xl font-bold ${theme.textPrimary} flex items-center gap-2`}>
                                    Scrap Details <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">Slitting Trims & Production</span>
                                </h2>
                                <p className={`text-xs ${theme.textSecondary}`}>
                                    Enter measured scrap weight from Mother Coil side trimming (Stock Conversion) or Factory Floor manufacturing.
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowScrapForm(!showScrapForm)}
                            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-xl hover:from-amber-700 hover:to-orange-700 transition-all shadow-md shadow-amber-600/20 font-bold text-xs"
                        >
                            {showScrapForm ? <FiX className="text-base" /> : <FiPlus className="text-base" />}
                            {showScrapForm ? 'Close Scrap Form' : 'Enter New Scrap Weight'}
                        </button>
                    </div>

                    {/* Scrap KPI Summary Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Total Scrap Weight</span>
                                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                                    <FiActivity className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black ${theme.headingText}`}>
                                    {Number(scrapsStats.total_scrap_weight || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-normal text-amber-600">Kg</span>
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    ≈ {(Number(scrapsStats.total_scrap_weight || 0) / 1000).toFixed(3)} Metric Tons
                                </div>
                            </div>
                        </div>

                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Side Trim / Slitting Scraps</span>
                                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                                    <FiScissors className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black text-blue-600 dark:text-blue-400`}>
                                    {Number(scrapsStats.slitting_scrap_weight || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-normal">Kg</span>
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    {scrapsStats.slitting_entries_count || 0} conversion batches trimmed
                                </div>
                            </div>
                        </div>

                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Production Floor Scraps</span>
                                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
                                    <FiBox className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black text-purple-600 dark:text-purple-400`}>
                                    {Number(scrapsStats.production_scrap_weight || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-normal">Kg</span>
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    {scrapsStats.production_entries_count || 0} production mill entries
                                </div>
                            </div>
                        </div>

                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Total Scrap Records</span>
                                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                                    <FiCheckCircle className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black ${theme.headingText}`}>
                                    {scrapsStats.total_entries || 0}
                                </div>
                                <div className={`text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5 font-medium`}>
                                    100% Accounted in yield
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Expandable Scrap Form */}
                    <AnimatePresence>
                        {showScrapForm && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                            >
                                <div className={`p-5 md:p-6 rounded-3xl border-2 border-amber-500/30 ${theme.cardBg} shadow-xl relative`}>
                                    <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
                                        <div>
                                            <h3 className={`text-lg font-extrabold ${theme.headingText}`}>
                                                Record Scrap Entry
                                            </h3>
                                            <p className={`text-xs ${theme.textSecondary}`}>
                                                Focus strictly on measured scrap weight (Kg) from side trimming or production run.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowScrapForm(false)}
                                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600"
                                        >
                                            <FiX />
                                        </button>
                                    </div>

                                    <form onSubmit={handleSaveScrap} className="mt-5 space-y-5">
                                        {/* Source Type Selector */}
                                        <div>
                                            <label className={`block text-xs font-bold uppercase tracking-wider ${theme.textSecondary} mb-2`}>
                                                Scrap Origin / Source Process <span className="text-rose-500">*</span>
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setScrapForm({ ...scrapForm, source_type: 'STOCK_CONVERSION', scrap_type: 'Side Trimming (Edge Scrap)' })}
                                                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                                                        scrapForm.source_type === 'STOCK_CONVERSION'
                                                            ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200 shadow-md ring-2 ring-amber-500/20'
                                                            : `${theme.borderColor} hover:border-gray-400 dark:hover:border-gray-600`
                                                    }`}
                                                >
                                                    <div className={`p-2 rounded-xl ${scrapForm.source_type === 'STOCK_CONVERSION' ? 'bg-amber-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'}`}>
                                                        <FiScissors className="text-lg" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-sm">Side Trimming / Slitting</div>
                                                        <div className="text-xs opacity-80 mt-0.5">Mother coil edge trims cut to make edges linear & sharp</div>
                                                    </div>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setScrapForm({ ...scrapForm, source_type: 'PRODUCTION', scrap_type: 'Pipe Cut Scrap' })}
                                                    className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                                                        scrapForm.source_type === 'PRODUCTION'
                                                            ? 'border-purple-500 bg-purple-500/10 text-purple-900 dark:text-purple-200 shadow-md ring-2 ring-purple-500/20'
                                                            : `${theme.borderColor} hover:border-gray-400 dark:hover:border-gray-600`
                                                    }`}
                                                >
                                                    <div className={`p-2 rounded-xl ${scrapForm.source_type === 'PRODUCTION' ? 'bg-purple-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'}`}>
                                                        <FiBox className="text-lg" />
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-sm">Production Line Run</div>
                                                        <div className="text-xs opacity-80 mt-0.5">Factory floor tube mill cuts, end cuts, or start-up strips</div>
                                                    </div>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Source-specific Linkages */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {scrapForm.source_type === 'STOCK_CONVERSION' ? (
                                                <div className="md:col-span-2">
                                                    <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                        Select Stock Conversion (Mother Coil) <span className="text-rose-500">*</span>
                                                    </label>
                                                    <select
                                                        value={scrapForm.stock_conversion_id}
                                                        onChange={(e) => handleSelectStockConversion(e.target.value)}
                                                        className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none`}
                                                        required
                                                    >
                                                        <option value="">-- Choose Stock Conversion Record --</option>
                                                        {(stockConversions || []).map(conv => (
                                                            <option key={conv.id} value={conv.id}>
                                                                {conv.conversion_number} | Mother Serial: {conv.source_original_serial || conv.source_stock_number} | Weight: {conv.source_weight} Kg | Date: {conv.conversion_date}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <p className={`text-[11px] ${theme.textSecondary} mt-1`}>
                                                        Select the stock conversion from which this side trimmed scrap was produced.
                                                    </p>
                                                </div>
                                            ) : (
                                                <>
                                                    <div>
                                                        <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                            Job Order (Optional)
                                                        </label>
                                                        <select
                                                            value={scrapForm.job_order_id}
                                                            onChange={(e) => {
                                                                const jo = jobOrders.find(j => String(j.job_order_id) === e.target.value);
                                                                setScrapForm({
                                                                    ...scrapForm,
                                                                    job_order_id: e.target.value,
                                                                    jo_number: jo ? jo.jo_number : '',
                                                                    item_description: jo ? jo.item_description || '' : scrapForm.item_description
                                                                });
                                                            }}
                                                            className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-purple-500 outline-none`}
                                                        >
                                                            <option value="">-- Select Job Order (If known) --</option>
                                                            {(jobOrders || []).map(jo => (
                                                                <option key={jo.job_order_id} value={jo.job_order_id}>
                                                                    {jo.jo_number} - {jo.item_description || 'Production Item'}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>

                                                    <div>
                                                        <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                            Batch / Line Reference
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={scrapForm.batch_no}
                                                            onChange={(e) => setScrapForm({ ...scrapForm, batch_no: e.target.value })}
                                                            placeholder="e.g. BATCH-01 / Tube Mill Line 2"
                                                            className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-purple-500 outline-none`}
                                                        />
                                                    </div>
                                                </>
                                            )}

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Item / Material Description
                                                </label>
                                                <input
                                                    type="text"
                                                    value={scrapForm.item_description}
                                                    onChange={(e) => setScrapForm({ ...scrapForm, item_description: e.target.value })}
                                                    placeholder="e.g. HR / CR Steel Coil Slit Trim"
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                />
                                            </div>
                                        </div>

                                        {/* Main Scrap Inputs: Weight & Types */}
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                                            {/* WEIGHT INPUT - Main Focus */}
                                            <div className="md:col-span-2">
                                                <label className={`block text-xs font-extrabold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-1.5`}>
                                                    Scrap Weight (Main Focus) <span className="text-rose-500">*</span>
                                                </label>
                                                <div className="flex items-center gap-2">
                                                    <div className="relative flex-1">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0.01"
                                                            required
                                                            value={scrapForm.scrap_weight}
                                                            onChange={(e) => setScrapForm({ ...scrapForm, scrap_weight: e.target.value })}
                                                            placeholder="0.00"
                                                            className={`w-full p-3 rounded-xl border-2 border-amber-500 text-lg font-black ${theme.cardBg} text-amber-600 dark:text-amber-300 focus:outline-none focus:ring-4 focus:ring-amber-500/20`}
                                                        />
                                                    </div>
                                                    <select
                                                        value={scrapForm.uom}
                                                        onChange={(e) => setScrapForm({ ...scrapForm, uom: e.target.value })}
                                                        className={`p-3 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-bold`}
                                                    >
                                                        <option value="Kg">Kg</option>
                                                        <option value="MT">MT (Tons)</option>
                                                        <option value="g">Grams</option>
                                                    </select>
                                                </div>
                                                <p className={`text-[11px] ${theme.textSecondary} mt-1`}>
                                                    Enter exact measured scale weight of the side trims or scrap material.
                                                </p>
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Scrap Classification
                                                </label>
                                                <select
                                                    value={scrapForm.scrap_type}
                                                    onChange={(e) => setScrapForm({ ...scrapForm, scrap_type: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none`}
                                                >
                                                    <option value="Side Trimming (Edge Scrap)">Side Trimming (Edge Scrap)</option>
                                                    <option value="Slit End Cut">Slit End Cut</option>
                                                    <option value="Pipe Cut Scrap">Pipe Cut Scrap</option>
                                                    <option value="Mill Start-up Strip">Mill Start-up Strip</option>
                                                    <option value="Defective Coil Segment">Defective Coil Segment</option>
                                                    <option value="Off-Spec Slit Strip">Off-Spec Slit Strip</option>
                                                    <option value="Floor Sweep Scrap">Floor Sweep Scrap</option>
                                                    <option value="Other Scrap">Other Scrap</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Destination Scrap Yard / Bin
                                                </label>
                                                <select
                                                    value={scrapForm.warehouse_id}
                                                    onChange={(e) => setScrapForm({ ...scrapForm, warehouse_id: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none`}
                                                >
                                                    <option value="">-- Choose Warehouse / Bin --</option>
                                                    {(warehouses || []).map(wh => (
                                                        <option key={wh.id} value={wh.id}>
                                                            {wh.warehouse_name} ({wh.warehouse_code || 'WH'})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* Date, Disposition & Remarks */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Date Recorded
                                                </label>
                                                <input
                                                    type="date"
                                                    value={scrapForm.scrap_date}
                                                    onChange={(e) => setScrapForm({ ...scrapForm, scrap_date: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none`}
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Planned Disposition
                                                </label>
                                                <select
                                                    value={scrapForm.disposition}
                                                    onChange={(e) => setScrapForm({ ...scrapForm, disposition: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none`}
                                                >
                                                    <option value="Recycle / Resell">Recycle / Resell to Scrap Merchant</option>
                                                    <option value="Internal Re-melt">Internal Re-melt / Re-process</option>
                                                    <option value="Scrap Yard Storage">Scrap Yard Storage</option>
                                                    <option value="Disposed / Written Off">Disposed / Written Off</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Remarks / Slitter Operator Notes
                                                </label>
                                                <input
                                                    type="text"
                                                    value={scrapForm.remarks}
                                                    onChange={(e) => setScrapForm({ ...scrapForm, remarks: e.target.value })}
                                                    placeholder="e.g. Slitter Blade 2 side trimmed cleanly, 20mm edge trim"
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                />
                                            </div>
                                        </div>

                                        {/* Submit & Cancel */}
                                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                                            <button
                                                type="button"
                                                onClick={() => setShowScrapForm(false)}
                                                className={`px-4 py-2.5 rounded-xl border ${theme.borderColor} text-xs font-bold hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors`}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={scrapSubmitting}
                                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-lg shadow-amber-600/30 transition-all disabled:opacity-50"
                                            >
                                                {scrapSubmitting ? (
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                ) : (
                                                    <FiCheck className="text-base" />
                                                )}
                                                Save Scrap Entry
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Scraps Data Table */}
                    <div className={`rounded-3xl border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-sm`}>
                        {/* Table Controls */}
                        <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800">
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-64">
                                    <FiSearch className="absolute left-3 top-3 text-gray-400 text-xs" />
                                    <input
                                        type="text"
                                        placeholder="Search scraps by ref, serial, type..."
                                        value={scrapSearch}
                                        onChange={(e) => setScrapSearch(e.target.value)}
                                        className={`w-full pl-8 pr-3 py-1.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs outline-none`}
                                    />
                                </div>

                                <div className="flex items-center gap-1 text-xs">
                                    <button
                                        onClick={() => setScrapSourceFilter('ALL')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            scrapSourceFilter === 'ALL'
                                                ? 'bg-amber-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        All ({scrapsList.length})
                                    </button>
                                    <button
                                        onClick={() => setScrapSourceFilter('STOCK_CONVERSION')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            scrapSourceFilter === 'STOCK_CONVERSION'
                                                ? 'bg-blue-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        Slitting / Side Trims
                                    </button>
                                    <button
                                        onClick={() => setScrapSourceFilter('PRODUCTION')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            scrapSourceFilter === 'PRODUCTION'
                                                ? 'bg-purple-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        Production Floor
                                    </button>
                                </div>
                            </div>

                            <span className={`text-xs ${theme.textSecondary}`}>
                                Showing {filteredScraps.length} scrap entries
                            </span>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className={`uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor} bg-slate-50/50 dark:bg-slate-900/50`}>
                                    <tr>
                                        <th className="px-5 py-3.5 font-bold">Scrap Ref</th>
                                        <th className="px-5 py-3.5 font-bold">Date</th>
                                        <th className="px-5 py-3.5 font-bold">Process Source</th>
                                        <th className="px-5 py-3.5 font-bold">Reference / Mother Coil</th>
                                        <th className="px-5 py-3.5 font-bold">Scrap Type</th>
                                        <th className="px-5 py-3.5 font-extrabold text-amber-600 dark:text-amber-400">Scrap Weight (Kg)</th>
                                        <th className="px-5 py-3.5 font-bold">Location</th>
                                        <th className="px-5 py-3.5 font-bold">Disposition</th>
                                        <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className={`divide-y ${theme.borderColor}`}>
                                    {scrapsLoading ? (
                                        <tr>
                                            <td colSpan={9} className="px-5 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <div className="w-7 h-7 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                                                    <span className={`text-xs ${theme.textSecondary}`}>Loading scrap records...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : filteredScraps.length === 0 ? (
                                        <tr>
                                            <td colSpan={9} className="px-5 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <div className="p-3 rounded-full bg-amber-500/10 text-amber-500">
                                                        <FiScissors className="text-2xl" />
                                                    </div>
                                                    <p className={`font-bold ${theme.textPrimary}`}>No scrap entries found</p>
                                                    <p className={`text-xs ${theme.textSecondary}`}>
                                                        Click "Enter New Scrap Weight" above to record side trims or production scraps.
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredScraps.map(item => (
                                            <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                                                <td className="px-5 py-3 font-bold text-amber-600 dark:text-amber-400">
                                                    {item.scrap_number}
                                                </td>
                                                <td className="px-5 py-3 font-medium whitespace-nowrap">
                                                    {item.scrap_date}
                                                </td>
                                                <td className="px-5 py-3">
                                                    {item.source_type === 'STOCK_CONVERSION' ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                                            <FiScissors className="text-[10px]" /> Side Trimming / Slit
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                                                            <FiBox className="text-[10px]" /> Production Mill
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <div className="font-semibold">{item.conversion_number || item.jo_number || item.source_reference || 'N/A'}</div>
                                                    {item.mother_coil_serial && (
                                                        <div className={`text-[10px] ${theme.textSecondary}`}>Coil: {item.mother_coil_serial}</div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3 font-medium">
                                                    {item.scrap_type}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-xl font-black text-xs bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                                                        {Number(item.scrap_weight).toFixed(2)} {item.uom}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3 text-gray-500">
                                                    {item.warehouse_name || 'Main Scrap Bin'}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span className="inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                                        {item.disposition}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => setDetailModal({ isOpen: true, type: 'scrap', data: item })}
                                                            className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 transition-colors"
                                                            title="View Details"
                                                        >
                                                            <FiEye />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteScrap(item.id)}
                                                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 transition-colors"
                                                            title="Delete Scrap"
                                                        >
                                                            <FiTrash2 />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* SECTION 2: DAMAGED FINISHED GOODS MANAGEMENT                               */}
            {/* ========================================================================= */}
            {(activeSection === 'damaged' || activeSection === 'both') && (
                <div className="space-y-6 pt-4">
                    {/* Section 2 Header & Action */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-rose-500/20">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-black">
                                2
                            </div>
                            <div>
                                <h2 className={`text-xl font-bold ${theme.textPrimary} flex items-center gap-2`}>
                                    Damaged Finished Goods <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">Job Order & Batch Linkage</span>
                                </h2>
                                <p className={`text-xs ${theme.textSecondary}`}>
                                    Record damaged finished goods specifying which job order and which production batch the goods were damaged.
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowDamagedForm(!showDamagedForm)}
                            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-rose-600 to-red-600 text-white rounded-xl hover:from-rose-700 hover:to-red-700 transition-all shadow-md shadow-rose-600/20 font-bold text-xs"
                        >
                            {showDamagedForm ? <FiX className="text-base" /> : <FiPlus className="text-base" />}
                            {showDamagedForm ? 'Close Damaged Goods Form' : 'Enter Damaged Finished Goods'}
                        </button>
                    </div>

                    {/* Damaged Goods KPI Summary Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Total Damaged Items</span>
                                <div className="p-2 rounded-xl bg-rose-500/10 text-rose-500">
                                    <FiAlertTriangle className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black text-rose-600 dark:text-rose-400`}>
                                    {Number(damagedStats.summary?.total_damaged_qty || 0).toLocaleString()} <span className="text-xs font-normal">Pcs</span>
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    {damagedStats.summary?.total_entries || 0} damage incidents reported
                                </div>
                            </div>
                        </div>

                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Damaged Weight</span>
                                <div className="p-2 rounded-xl bg-orange-500/10 text-orange-500">
                                    <FiTrendingDown className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black ${theme.headingText}`}>
                                    {Number(damagedStats.summary?.total_damaged_weight || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs font-normal text-orange-600">Kg</span>
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    Finished product tonnage lost
                                </div>
                            </div>
                        </div>

                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Under Quarantine</span>
                                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
                                    <FiLayers className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black text-amber-600 dark:text-amber-400`}>
                                    {damagedStats.summary?.quarantined_count || 0}
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    Awaiting QC decision
                                </div>
                            </div>
                        </div>

                        <div className={`p-4 rounded-2xl border ${theme.borderColor} ${theme.cardBg} relative overflow-hidden`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Rework / Secondary</span>
                                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                                    <FiRefreshCw className="text-base" />
                                </div>
                            </div>
                            <div className="mt-2">
                                <div className={`text-2xl font-black text-blue-600 dark:text-blue-400`}>
                                    {(damagedStats.summary?.rework_count || 0) + (damagedStats.summary?.downgraded_count || 0)}
                                </div>
                                <div className={`text-[11px] ${theme.textSecondary} mt-0.5`}>
                                    Recoverable / B-Grade stock
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Expandable Damaged Goods Form */}
                    <AnimatePresence>
                        {showDamagedForm && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                            >
                                <div className={`p-5 md:p-6 rounded-3xl border-2 border-rose-500/30 ${theme.cardBg} shadow-xl relative`}>
                                    <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
                                        <div>
                                            <h3 className={`text-lg font-extrabold ${theme.headingText}`}>
                                                Record Damaged Finished Goods
                                            </h3>
                                            <p className={`text-xs ${theme.textSecondary}`}>
                                                Specify the Job Order and production Batch in which the finished goods were damaged.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowDamagedForm(false)}
                                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600"
                                        >
                                            <FiX />
                                        </button>
                                    </div>

                                    <form onSubmit={handleSaveDamaged} className="mt-5 space-y-5">
                                        {/* Mandatory Job Order & Batch Selection */}
                                        <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20">
                                            <div className="flex items-center gap-2 mb-3">
                                                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-rose-600 text-white">
                                                    Required
                                                </span>
                                                <h4 className="font-bold text-xs text-rose-700 dark:text-rose-400">
                                                    Production Origin (Job Order & Batch in Production)
                                                </h4>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {/* Job Order */}
                                                <div>
                                                    <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                        Job Order <span className="text-rose-500">*</span>
                                                    </label>
                                                    <select
                                                        value={damagedForm.job_order_id}
                                                        onChange={(e) => handleSelectJobOrder(e.target.value)}
                                                        className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-semibold focus:ring-2 focus:ring-rose-500 outline-none`}
                                                        required
                                                    >
                                                        <option value="">-- Select Job Order --</option>
                                                        {(jobOrders || []).map(jo => (
                                                            <option key={jo.job_order_id} value={jo.job_order_id}>
                                                                {jo.jo_number} | {jo.item_description || 'Product'} | Target: {jo.planned_quantity} {jo.uom || 'Pcs'}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <p className={`text-[11px] ${theme.textSecondary} mt-1`}>
                                                        Select the job order under which the batch was produced.
                                                    </p>
                                                </div>

                                                {/* Production Batch */}
                                                <div>
                                                    <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                        Production Batch Number <span className="text-rose-500">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={damagedForm.batch_no}
                                                        onChange={(e) => setDamagedForm({ ...damagedForm, batch_no: e.target.value })}
                                                        placeholder="e.g. BATCH-2026-001 or LOT-04"
                                                        className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-semibold focus:ring-2 focus:ring-rose-500 outline-none`}
                                                        required
                                                    />

                                                    {/* Quick Batch Suggestions for Selected JO */}
                                                    {damagedForm.job_order_id && (() => {
                                                        const jo = jobOrders.find(j => String(j.job_order_id) === String(damagedForm.job_order_id));
                                                        if (jo && jo.batches && jo.batches.length > 0) {
                                                            return (
                                                                <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                                                    <span className={`text-[10px] ${theme.textSecondary}`}>Known batches:</span>
                                                                    {(jo.batches || []).map(b => (
                                                                        <button
                                                                            type="button"
                                                                            key={b}
                                                                            onClick={() => setDamagedForm(prev => ({ ...prev, batch_no: b }))}
                                                                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                                                                                damagedForm.batch_no === b
                                                                                    ? 'bg-rose-600 text-white border-rose-600'
                                                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                                                            }`}
                                                                        >
                                                                            {b}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    })()}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Product Details & Serial */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="md:col-span-2">
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Finished Good Product Description
                                                </label>
                                                <input
                                                    type="text"
                                                    value={damagedForm.item_description}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, item_description: e.target.value })}
                                                    placeholder="e.g. 50mm GI Pipe 6m Length"
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                />
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Pipe Serial No. (If Serialized)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={damagedForm.serial_no}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, serial_no: e.target.value })}
                                                    placeholder="e.g. SN-2026-PIPE-09"
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                />
                                            </div>
                                        </div>

                                        {/* Quantity, Weight, Defect Reason & Action Taken */}
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                            <div>
                                                <label className={`block text-xs font-extrabold text-rose-700 dark:text-rose-400 mb-1.5`}>
                                                    Damaged Quantity <span className="text-rose-500">*</span>
                                                </label>
                                                <div className="flex items-center gap-1.5">
                                                    <input
                                                        type="number"
                                                        step="1"
                                                        min="1"
                                                        required
                                                        value={damagedForm.damaged_qty}
                                                        onChange={(e) => setDamagedForm({ ...damagedForm, damaged_qty: e.target.value })}
                                                        placeholder="1"
                                                        className={`w-full p-2.5 rounded-xl border-2 border-rose-500 text-sm font-bold ${theme.cardBg} text-rose-600 dark:text-rose-300 focus:outline-none`}
                                                    />
                                                    <span className={`px-2.5 py-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-bold`}>
                                                        {damagedForm.uom}
                                                    </span>
                                                </div>
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Total Weight (Kg) (Optional)
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    value={damagedForm.damaged_weight}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, damaged_weight: e.target.value })}
                                                    placeholder="e.g. 45.50"
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                />
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Defect Reason <span className="text-rose-500">*</span>
                                                </label>
                                                <select
                                                    value={damagedForm.damage_reason}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, damage_reason: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-semibold focus:ring-2 focus:ring-rose-500 outline-none`}
                                                >
                                                    <option value="Denting / Ovality Deformation">Denting / Ovality Deformation</option>
                                                    <option value="Weld Seam Defect / Leak">Weld Seam Defect / Leak</option>
                                                    <option value="Deep Surface Scratch / Gouge">Deep Surface Scratch / Gouge</option>
                                                    <option value="Wall Thickness Out of Spec">Wall Thickness Out of Spec</option>
                                                    <option value="Coating / Paint / Galvanizing Flaw">Coating / Paint / Galvanizing Flaw</option>
                                                    <option value="Handling / Crane Damage">Handling / Crane Damage</option>
                                                    <option value="Cutting Burr / End Flaw">Cutting Burr / End Flaw</option>
                                                    <option value="Other">Other Defect</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Action / Disposition
                                                </label>
                                                <select
                                                    value={damagedForm.action_taken}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, action_taken: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-semibold focus:ring-2 focus:ring-rose-500 outline-none`}
                                                >
                                                    <option value="Quarantine">Quarantine for QC Inspection</option>
                                                    <option value="Rework">Rework / Straightening</option>
                                                    <option value="Downgraded">Downgrade to Secondary (B-Grade)</option>
                                                    <option value="Scrapped">Cut & Move to Scrap Yard</option>
                                                </select>
                                            </div>
                                        </div>

                                        {/* If custom defect reason selected */}
                                        {damagedForm.damage_reason === 'Other' && (
                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Describe Specific Defect
                                                </label>
                                                <input
                                                    type="text"
                                                    value={damagedForm.custom_reason}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, custom_reason: e.target.value })}
                                                    placeholder="Specify what went wrong with this finished good..."
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                    required
                                                />
                                            </div>
                                        )}

                                        {/* Warehouse, Date & Remarks */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Quarantine / Storage Warehouse
                                                </label>
                                                <select
                                                    value={damagedForm.warehouse_id}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, warehouse_id: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-rose-500 outline-none`}
                                                >
                                                    <option value="">-- Select Warehouse --</option>
                                                    {(warehouses || []).map(wh => (
                                                        <option key={wh.id} value={wh.id}>
                                                            {wh.warehouse_name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Incident Date
                                                </label>
                                                <input
                                                    type="date"
                                                    value={damagedForm.damage_date}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, damage_date: e.target.value })}
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium focus:ring-2 focus:ring-rose-500 outline-none`}
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className={`block text-xs font-bold ${theme.textSecondary} mb-1.5`}>
                                                    Notes / Inspection Remarks
                                                </label>
                                                <input
                                                    type="text"
                                                    value={damagedForm.remarks}
                                                    onChange={(e) => setDamagedForm({ ...damagedForm, remarks: e.target.value })}
                                                    placeholder="e.g. 2 pipes bent during bundle stacking"
                                                    className={`w-full p-2.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs font-medium outline-none`}
                                                />
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                                            <button
                                                type="button"
                                                onClick={() => setShowDamagedForm(false)}
                                                className={`px-4 py-2.5 rounded-xl border ${theme.borderColor} text-xs font-bold hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors`}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={damagedSubmitting}
                                                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
                                            >
                                                {damagedSubmitting ? (
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                ) : (
                                                    <FiCheck className="text-base" />
                                                )}
                                                Register Damaged Goods
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Damaged Goods Data Table */}
                    <div className={`rounded-3xl border ${theme.borderColor} ${theme.cardBg} overflow-hidden shadow-sm`}>
                        {/* Table Controls */}
                        <div className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800">
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-64">
                                    <FiSearch className="absolute left-3 top-3 text-gray-400 text-xs" />
                                    <input
                                        type="text"
                                        placeholder="Search by JO, batch, serial, reason..."
                                        value={damagedSearch}
                                        onChange={(e) => setDamagedSearch(e.target.value)}
                                        className={`w-full pl-8 pr-3 py-1.5 rounded-xl border ${theme.borderColor} ${theme.cardBg} text-xs outline-none`}
                                    />
                                </div>

                                <div className="flex items-center gap-1 text-xs">
                                    <button
                                        onClick={() => setDamagedActionFilter('ALL')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            damagedActionFilter === 'ALL'
                                                ? 'bg-rose-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        All ({damagedList.length})
                                    </button>
                                    <button
                                        onClick={() => setDamagedActionFilter('Quarantine')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            damagedActionFilter === 'Quarantine'
                                                ? 'bg-amber-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        Quarantine
                                    </button>
                                    <button
                                        onClick={() => setDamagedActionFilter('Rework')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            damagedActionFilter === 'Rework'
                                                ? 'bg-blue-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        Rework
                                    </button>
                                    <button
                                        onClick={() => setDamagedActionFilter('Scrapped')}
                                        className={`px-3 py-1.5 rounded-xl font-semibold transition-all ${
                                            damagedActionFilter === 'Scrapped'
                                                ? 'bg-red-600 text-white'
                                                : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        Scrapped
                                    </button>
                                </div>
                            </div>

                            <span className={`text-xs ${theme.textSecondary}`}>
                                Showing {filteredDamaged.length} damaged entries
                            </span>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className={`uppercase tracking-wider ${theme.textSecondary} border-b ${theme.borderColor} bg-slate-50/50 dark:bg-slate-900/50`}>
                                    <tr>
                                        <th className="px-5 py-3.5 font-bold">Damage Ref</th>
                                        <th className="px-5 py-3.5 font-bold">Date</th>
                                        <th className="px-5 py-3.5 font-bold">Job Order #</th>
                                        <th className="px-5 py-3.5 font-extrabold text-rose-600 dark:text-rose-400">Batch #</th>
                                        <th className="px-5 py-3.5 font-bold">Finished Product</th>
                                        <th className="px-5 py-3.5 font-bold">Damaged Qty</th>
                                        <th className="px-5 py-3.5 font-bold">Defect Reason</th>
                                        <th className="px-5 py-3.5 font-bold">Action / Status</th>
                                        <th className="px-5 py-3.5 font-bold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className={`divide-y ${theme.borderColor}`}>
                                    {damagedLoading ? (
                                        <tr>
                                            <td colSpan={9} className="px-5 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <div className="w-7 h-7 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
                                                    <span className={`text-xs ${theme.textSecondary}`}>Loading damaged goods...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : filteredDamaged.length === 0 ? (
                                        <tr>
                                            <td colSpan={9} className="px-5 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <div className="p-3 rounded-full bg-rose-500/10 text-rose-500">
                                                        <FiAlertTriangle className="text-2xl" />
                                                    </div>
                                                    <p className={`font-bold ${theme.textPrimary}`}>No damaged goods records found</p>
                                                    <p className={`text-xs ${theme.textSecondary}`}>
                                                        Click "Enter Damaged Finished Goods" above to log damages by job order and batch.
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredDamaged.map(item => (
                                            <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                                                <td className="px-5 py-3 font-bold text-rose-600 dark:text-rose-400">
                                                    {item.damage_number}
                                                </td>
                                                <td className="px-5 py-3 font-medium whitespace-nowrap">
                                                    {item.damage_date}
                                                </td>
                                                <td className="px-5 py-3 font-bold">
                                                    <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                                        {item.jo_number || 'JO-N/A'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20">
                                                        {item.batch_no}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3">
                                                    <div className="font-semibold">{item.item_description || 'Finished Good'}</div>
                                                    {item.serial_no && (
                                                        <div className={`text-[10px] ${theme.textSecondary}`}>SN: {item.serial_no}</div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <div className="font-black text-rose-600 dark:text-rose-400">
                                                        {item.damaged_qty} {item.uom}
                                                    </div>
                                                    {item.damaged_weight && (
                                                        <div className={`text-[10px] ${theme.textSecondary}`}>
                                                            {Number(item.damaged_weight).toFixed(2)} Kg
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span className="inline-block px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                                                        {item.damage_reason}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                                        item.action_taken === 'Quarantine'
                                                            ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                                                            : item.action_taken === 'Rework'
                                                            ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                                                            : item.action_taken === 'Scrapped'
                                                            ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                                                            : 'bg-gray-500/10 text-gray-600 border border-gray-500/20'
                                                    }`}>
                                                        {item.action_taken}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => setDetailModal({ isOpen: true, type: 'damaged', data: item })}
                                                            className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 transition-colors"
                                                            title="View Details"
                                                        >
                                                            <FiEye />
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteDamaged(item.id)}
                                                            className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/30 text-rose-600 dark:text-rose-400 transition-colors"
                                                            title="Delete Record"
                                                        >
                                                            <FiTrash2 />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ========================================================================= */}
            {/* DETAIL MODAL FOR SCRAP OR DAMAGED GOODS                                   */}
            {/* ========================================================================= */}
            {detailModal.isOpen && detailModal.data && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`w-full max-w-lg rounded-3xl border ${theme.borderColor} ${theme.cardBg} shadow-2xl p-6 relative`}
                    >
                        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800">
                            <div className="flex items-center gap-3">
                                <div className={`p-2.5 rounded-xl ${detailModal.type === 'scrap' ? 'bg-amber-500/10 text-amber-500' : 'bg-rose-500/10 text-rose-500'}`}>
                                    {detailModal.type === 'scrap' ? <FiScissors className="text-xl" /> : <FiAlertTriangle className="text-xl" />}
                                </div>
                                <div>
                                    <h3 className={`text-base font-extrabold ${theme.headingText}`}>
                                        {detailModal.type === 'scrap' ? 'Scrap Record Details' : 'Damaged Goods Incident'}
                                    </h3>
                                    <p className={`text-xs ${theme.textSecondary}`}>
                                        Ref: {detailModal.data.scrap_number || detailModal.data.damage_number}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setDetailModal({ isOpen: false, type: null, data: null })}
                                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3 text-xs">
                            {detailModal.type === 'scrap' ? (
                                <>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Source Process:</span>
                                        <span className="font-bold">{detailModal.data.source_type === 'STOCK_CONVERSION' ? 'Mother Coil Side Trimming / Slitting' : 'Production Floor Run'}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Reference No:</span>
                                        <span className="font-bold">{detailModal.data.conversion_number || detailModal.data.jo_number || detailModal.data.source_reference || 'N/A'}</span>
                                    </div>
                                    {detailModal.data.mother_coil_serial && (
                                        <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                            <span className={theme.textSecondary}>Mother Coil Serial:</span>
                                            <span className="font-bold">{detailModal.data.mother_coil_serial}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Scrap Classification:</span>
                                        <span className="font-bold">{detailModal.data.scrap_type}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Scrap Weight:</span>
                                        <span className="font-black text-amber-600 text-sm">{Number(detailModal.data.scrap_weight).toFixed(2)} {detailModal.data.uom}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Destination Yard:</span>
                                        <span className="font-medium">{detailModal.data.warehouse_name || 'Main Scrap Bin'}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Disposition:</span>
                                        <span className="font-bold">{detailModal.data.disposition}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Date Logged:</span>
                                        <span className="font-medium">{detailModal.data.scrap_date}</span>
                                    </div>
                                    {detailModal.data.remarks && (
                                        <div className="py-1.5">
                                            <span className={`block ${theme.textSecondary} mb-1`}>Remarks:</span>
                                            <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 font-medium">
                                                {detailModal.data.remarks}
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Job Order Number:</span>
                                        <span className="font-bold text-blue-600">{detailModal.data.jo_number}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Production Batch:</span>
                                        <span className="font-black text-rose-600">{detailModal.data.batch_no}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Finished Good Item:</span>
                                        <span className="font-bold">{detailModal.data.item_description}</span>
                                    </div>
                                    {detailModal.data.serial_no && (
                                        <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                            <span className={theme.textSecondary}>Serial No:</span>
                                            <span className="font-bold">{detailModal.data.serial_no}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Damaged Quantity:</span>
                                        <span className="font-black text-rose-600 text-sm">{detailModal.data.damaged_qty} {detailModal.data.uom}</span>
                                    </div>
                                    {detailModal.data.damaged_weight && (
                                        <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                            <span className={theme.textSecondary}>Damaged Weight:</span>
                                            <span className="font-bold">{detailModal.data.damaged_weight} Kg</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Defect Reason:</span>
                                        <span className="font-bold">{detailModal.data.damage_reason}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Action Taken:</span>
                                        <span className="font-bold">{detailModal.data.action_taken}</span>
                                    </div>
                                    <div className="flex justify-between py-1.5 border-b border-gray-100 dark:border-gray-800">
                                        <span className={theme.textSecondary}>Date of Damage:</span>
                                        <span className="font-medium">{detailModal.data.damage_date}</span>
                                    </div>
                                    {detailModal.data.remarks && (
                                        <div className="py-1.5">
                                            <span className={`block ${theme.textSecondary} mb-1`}>Remarks:</span>
                                            <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 font-medium">
                                                {detailModal.data.remarks}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="mt-5 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-end">
                            <button
                                onClick={() => setDetailModal({ isOpen: false, type: null, data: null })}
                                className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs hover:opacity-90 transition-opacity"
                            >
                                Close
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </div>
    );
}

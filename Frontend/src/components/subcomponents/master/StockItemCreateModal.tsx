import React, { useState, useEffect, useMemo } from 'react';
import {
  FiX,
  FiBox,
  FiLayers,
  FiTag,
  FiHash,
  FiCheck,
  FiRefreshCw,
  FiAlertCircle,
  FiSettings,
  FiFileText,
  FiShield,
  FiCalendar,
  FiCpu
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useTheme } from '@/contexts/ThemeContext';
import { authenticatedFetch } from '@/utils/api';

const DEFAULT_UNITS = [
  'Pcs',
  'Nos',
  'Kg',
  'Grams',
  'Box',
  'Packet',
  'Meter',
  'Feet',
  'Ltr',
  'ml',
  'Each',
  'Set',
  'Roll',
  'Pair',
  'Drum',
  'Can',
];

interface StockItemCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (item: any) => void;
  initialData?: any;
  existingItems?: any[];
  preselectedGroup?: string;
  preselectedClass?: string;
  preselectedSubclass?: string;
}

export default function StockItemCreateModal({
  isOpen,
  onClose,
  onSaved,
  initialData,
  existingItems = [],
  preselectedGroup,
  preselectedClass,
  preselectedSubclass,
}: StockItemCreateModalProps) {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  // Builder vs Manual Entry mode
  const isEdit = !!initialData?.id;
  const [entryMode, setEntryMode] = useState<'fsg_builder' | 'manual'>('fsg_builder');
  const [activeTab, setActiveTab] = useState<'general' | 'specs' | 'storage'>('general');

  // Hierarchy master options
  const [groups, setGroups] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subclasses, setSubclasses] = useState<any[]>([]);
  const [loadingTaxonomy, setLoadingTaxonomy] = useState(false);
  const [fetchingSeq, setFetchingSeq] = useState(false);

  // FSG Generator segments
  const [formatTier, setFormatTier] = useState<'5' | '7' | '9' | '12'>('12');
  const [selectedGroupCode, setSelectedGroupCode] = useState<string>('');
  const [selectedClassCode, setSelectedClassCode] = useState<string>('');
  const [selectedSubclassCode, setSelectedSubclassCode] = useState<string>('');
  const [runningSeq, setRunningSeq] = useState<string>('0001');
  const [variantCode, setVariantCode] = useState<string>('00');
  const [manualStockNumber, setManualStockNumber] = useState<string>('');

  // Stock Item Fields
  const [formData, setFormData] = useState<Record<string, any>>({
    stock_number: '',
    description: '',
    unit: 'Pcs',
    cost_price: 0,
    low_selling_price: 0,
    barcode: '',
    keyword: '',
    group: '',
    group_name: '',
    class: '',
    class_name: '',
    serial_number: '',
    part_number: '',
    model: '',
    make: '',
    minimum_qty: 0,
    maximum_qty: 0,
    re_order_level: 0,
    substitute_stock_number: '',
    stock_items_status: 1,
    stock_item_grade: '',
    stock_item_chem_c: '',
    stock_item_chem_mn: '',
    stock_item_mech_ys: '',
    stock_item_mech_ts: '',
    stock_item_mech_el: '',
    stock_item_physical_weight: '',
    stock_item_physical_width: '',
    stock_item_physical_thickness: '',
    stock_item_date_of_mfr: '',
    stock_item_date_of_expiry: '',
    stock_item_special_ins: '',
    stock_item_storage_method: '',
    stock_item_handling_method: '',
    stock_item_inspection_required: 0,
  });

  const [submitting, setSubmitting] = useState(false);

  // Fetch standard taxonomy
  useEffect(() => {
    if (!isOpen) return;

    const loadTaxonomy = async () => {
      try {
        setLoadingTaxonomy(true);
        const [grpRes, clsRes, subRes] = await Promise.all([
          authenticatedFetch('/api/master/stock-item-groups'),
          authenticatedFetch('/api/master/stock-item-classes'),
          authenticatedFetch('/api/master/stock-item-subclasses'),
        ]);

        const grpData = grpRes.ok ? await grpRes.json().then((d) => d.data || d) : [];
        const clsData = clsRes.ok ? await clsRes.json().then((d) => d.data || d) : [];
        const subData = subRes.ok ? await subRes.json().then((d) => d.data || d) : [];

        setGroups(Array.isArray(grpData) ? grpData : []);
        setClasses(Array.isArray(clsData) ? clsData : []);
        setSubclasses(Array.isArray(subData) ? subData : []);
      } catch (err) {
        console.error('Failed to load taxonomy data:', err);
      } finally {
        setLoadingTaxonomy(false);
      }
    };

    loadTaxonomy();
  }, [isOpen]);

  // Initialize form data
  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setFormData({
        ...initialData,
        stock_items_status: initialData.stock_items_status ?? 1,
        cost_price: Number(initialData.cost_price) || 0,
        low_selling_price: Number(initialData.low_selling_price) || 0,
        stock_item_inspection_required: initialData.stock_item_inspection_required ? 1 : 0,
      });

      const sn = String(initialData.stock_number || '').trim().toUpperCase();
      setManualStockNumber(sn);

      // Detect format if matching FSG
      if (sn.length === 12) {
        setFormatTier('12');
        setSelectedGroupCode(sn.slice(0, 2));
        setSelectedClassCode(sn.slice(2, 4));
        setSelectedSubclassCode(sn.slice(4, 6));
        setRunningSeq(sn.slice(6, 10));
        setVariantCode(sn.slice(10, 12));
      } else if (sn.length === 9) {
        setFormatTier('9');
        setSelectedGroupCode(sn.slice(0, 2));
        setSelectedClassCode(sn.slice(2, 4));
        setSelectedSubclassCode(sn.slice(4, 6));
        setRunningSeq(sn.slice(6, 9));
      } else if (sn.length === 7) {
        setFormatTier('7');
        setSelectedGroupCode(sn.slice(0, 2));
        setSelectedClassCode(sn.slice(2, 4));
        setRunningSeq(sn.slice(4, 7));
      } else if (sn.length === 5) {
        setFormatTier('5');
        setRunningSeq(sn);
      } else {
        setEntryMode('manual');
      }
    } else {
      // Create mode
      const defaultGroup = preselectedGroup || (groups[0]?.group_code ?? '43');
      const defaultClass = preselectedClass || '01';
      const defaultSubclass = preselectedSubclass || '01';

      setSelectedGroupCode(defaultGroup);
      setSelectedClassCode(defaultClass);
      setSelectedSubclassCode(defaultSubclass);
      setFormatTier('12');
      setVariantCode('00');
      setEntryMode('fsg_builder');

      setFormData({
        stock_number: '',
        description: '',
        unit: 'Pcs',
        cost_price: 0,
        low_selling_price: 0,
        barcode: '',
        keyword: '',
        group: defaultGroup,
        group_name: '',
        class: defaultClass,
        class_name: '',
        serial_number: '',
        part_number: '',
        model: '',
        make: '',
        minimum_qty: 0,
        maximum_qty: 0,
        re_order_level: 0,
        substitute_stock_number: '',
        stock_items_status: 1,
        stock_item_grade: '',
        stock_item_chem_c: '',
        stock_item_chem_mn: '',
        stock_item_mech_ys: '',
        stock_item_mech_ts: '',
        stock_item_mech_el: '',
        stock_item_physical_weight: '',
        stock_item_physical_width: '',
        stock_item_physical_thickness: '',
        stock_item_date_of_mfr: '',
        stock_item_date_of_expiry: '',
        stock_item_special_ins: '',
        stock_item_storage_method: '',
        stock_item_handling_method: '',
        stock_item_inspection_required: 0,
      });
    }
  }, [isOpen, initialData, groups, preselectedGroup, preselectedClass, preselectedSubclass]);

  // Filtered classes by selected group
  const availableClasses = useMemo(() => {
    if (!selectedGroupCode) return [];
    return classes.filter((c) => String(c.group_code).toUpperCase() === selectedGroupCode.toUpperCase());
  }, [classes, selectedGroupCode]);

  // Filtered subclasses by selected group & class
  const availableSubclasses = useMemo(() => {
    if (!selectedGroupCode || !selectedClassCode) return [];
    return subclasses.filter(
      (s) =>
        String(s.group_code).toUpperCase() === selectedGroupCode.toUpperCase() &&
        String(s.class_code).toUpperCase() === selectedClassCode.toUpperCase()
    );
  }, [subclasses, selectedGroupCode, selectedClassCode]);

  // Auto-fetch next available sequence when classification changes in builder mode
  const fetchNextSequence = async () => {
    if (isEdit || entryMode === 'manual') return;

    try {
      setFetchingSeq(true);
      const params = new URLSearchParams({
        format: formatTier,
        group_code: selectedGroupCode || '12',
        class_code: selectedClassCode || '01',
        subclass_code: selectedSubclassCode || '01',
        variant: variantCode || '00',
      });

      const res = await authenticatedFetch(`/api/master/stock-items/next-sequence?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data?.running_number) {
          setRunningSeq(json.data.running_number);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch next sequence:', err);
    } finally {
      setFetchingSeq(false);
    }
  };

  useEffect(() => {
    if (isOpen && !isEdit && entryMode === 'fsg_builder') {
      fetchNextSequence();
    }
  }, [formatTier, selectedGroupCode, selectedClassCode, selectedSubclassCode, variantCode, entryMode, isOpen]);

  // Compute Active Stock Number
  const computedStockNumber = useMemo(() => {
    if (entryMode === 'manual') {
      return manualStockNumber.trim().toUpperCase();
    }

    const g = (selectedGroupCode || '00').padStart(2, '0').slice(0, 2);
    const c = (selectedClassCode || '00').padStart(2, '0').slice(0, 2);
    const s = (selectedSubclassCode || '00').padStart(2, '0').slice(0, 2);
    const v = (variantCode || '00').padStart(2, '0').slice(0, 2);

    if (formatTier === '5') {
      return (runningSeq || '00001').padStart(5, '0').slice(0, 5);
    }
    if (formatTier === '7') {
      const r = (runningSeq || '001').padStart(3, '0').slice(0, 3);
      return `${g}${c}${r}`;
    }
    if (formatTier === '9') {
      const r = (runningSeq || '001').padStart(3, '0').slice(0, 3);
      return `${g}${c}${s}${r}`;
    }
    // 12-digit master
    const r = (runningSeq || '0001').padStart(4, '0').slice(0, 4);
    return `${g}${c}${s}${r}${v}`;
  }, [entryMode, manualStockNumber, formatTier, selectedGroupCode, selectedClassCode, selectedSubclassCode, runningSeq, variantCode]);

  // Formatted display string
  const formattedDisplayString = useMemo(() => {
    const raw = computedStockNumber;
    if (raw.length === 12) {
      return `${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 10)}-${raw.slice(10, 12)}`;
    }
    if (raw.length === 9) {
      return `${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 9)}`;
    }
    if (raw.length === 7) {
      return `${raw.slice(0, 2)}-${raw.slice(2, 4)}-${raw.slice(4, 7)}`;
    }
    return raw;
  }, [computedStockNumber]);

  // Duplicate verification check
  const duplicateCheck = useMemo(() => {
    if (!computedStockNumber) return { isDuplicate: false, message: '' };
    const found = existingItems.find(
      (item) =>
        (!isEdit || String(item.id) !== String(initialData?.id)) &&
        String(item.stock_number || '').trim().toLowerCase() === computedStockNumber.toLowerCase()
    );
    if (found) {
      return { isDuplicate: true, message: `Stock Number '${computedStockNumber}' is already registered.` };
    }
    return { isDuplicate: false, message: '' };
  }, [computedStockNumber, existingItems, isEdit, initialData]);

  // Update Group & Class names in formData when selected
  useEffect(() => {
    const grpObj = groups.find((g) => String(g.group_code).toUpperCase() === selectedGroupCode.toUpperCase());
    const clsObj = classes.find(
      (c) =>
        String(c.group_code).toUpperCase() === selectedGroupCode.toUpperCase() &&
        String(c.class_code).toUpperCase() === selectedClassCode.toUpperCase()
    );

    setFormData((prev) => ({
      ...prev,
      group: selectedGroupCode,
      group_name: grpObj?.group_name || prev.group_name || '',
      class: selectedClassCode,
      class_name: clsObj?.class_name || prev.class_name || '',
    }));
  }, [selectedGroupCode, selectedClassCode, groups, classes]);

  if (!isOpen) return null;

  const handleFieldChange = (field: string, val: any) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const stockNum = computedStockNumber;
    if (!stockNum) {
      toast.error('Stock number is required.');
      return;
    }

    if (!/^[a-zA-Z0-9]+$/.test(stockNum)) {
      toast.error('Stock number must contain only alphanumeric characters (A-Z, 0-9).');
      return;
    }

    if (duplicateCheck.isDuplicate) {
      toast.error(duplicateCheck.message);
      return;
    }

    if (!formData.description?.trim()) {
      toast.error('Description is required.');
      return;
    }

    if (formData.cost_price === undefined || formData.cost_price === '' || Number(formData.cost_price) < 0) {
      toast.error('Valid Cost Price is required (0 or greater).');
      return;
    }

    if (formData.low_selling_price !== undefined && formData.low_selling_price !== '' && Number(formData.low_selling_price) < 0) {
      toast.error('Low Selling Price must be 0 or greater.');
      return;
    }

    // Min / Max Qty check
    const minQ = formData.minimum_qty !== '' && formData.minimum_qty !== null ? Number(formData.minimum_qty) : null;
    const maxQ = formData.maximum_qty !== '' && formData.maximum_qty !== null ? Number(formData.maximum_qty) : null;
    const reOrder = formData.re_order_level !== '' && formData.re_order_level !== null ? Number(formData.re_order_level) : null;

    if (minQ !== null && maxQ !== null && !isNaN(minQ) && !isNaN(maxQ)) {
      if (minQ >= maxQ && maxQ > 0) {
        toast.error('Minimum Quantity must be less than Maximum Quantity.');
        return;
      }
    }

    if (reOrder !== null && maxQ !== null && !isNaN(reOrder) && !isNaN(maxQ)) {
      if (reOrder <= maxQ && maxQ > 0) {
        toast.error('Re-order Level must be greater than Maximum Quantity.');
        return;
      }
    }

    // Dates check
    if (formData.stock_item_date_of_mfr && formData.stock_item_date_of_expiry) {
      const mfr = new Date(formData.stock_item_date_of_mfr).getTime();
      const exp = new Date(formData.stock_item_date_of_expiry).getTime();
      if (!isNaN(mfr) && !isNaN(exp) && exp - mfr < 86400000) {
        toast.error('Manufacture Date must be at least 1 day prior to Expiry Date.');
        return;
      }
    }

    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        stock_number: stockNum,
        group: selectedGroupCode || formData.group,
        class: selectedClassCode || formData.class,
        cost_price: Number(formData.cost_price) || 0,
        low_selling_price: Number(formData.low_selling_price) || 0,
        minimum_qty: Number(formData.minimum_qty) || 0,
        maximum_qty: Number(formData.maximum_qty) || 0,
        re_order_level: Number(formData.re_order_level) || 0,
        stock_items_status: Number(formData.stock_items_status) ?? 1,
        stock_item_inspection_required: Number(Boolean(formData.stock_item_inspection_required)),
        stock_item_date_of_mfr: formData.stock_item_date_of_mfr ? String(formData.stock_item_date_of_mfr).split('T')[0] : null,
        stock_item_date_of_expiry: formData.stock_item_date_of_expiry ? String(formData.stock_item_date_of_expiry).split('T')[0] : null,
      };

      const url = isEdit ? `/api/master/stock-items/${initialData.id}` : '/api/master/stock-items';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || json.error || 'Failed to save stock item');
      }

      const savedItem = json.data ?? json;
      toast.success(isEdit ? 'Stock Item updated successfully!' : 'Stock Item registered successfully!');
      onSaved(savedItem);
      onClose();
    } catch (err: any) {
      console.error('Stock Item Save Error:', err);
      toast.error(err.message || 'Failed to save stock item');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className={`w-full max-w-5xl rounded-3xl border shadow-2xl overflow-hidden my-8 flex flex-col max-h-[90vh] ${isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100 text-gray-900'
          }`}
      >
        {/* Modal Header */}
        <div
          className={`p-6 border-b flex items-center justify-between ${isDark ? 'bg-gray-900/90 border-gray-800' : 'bg-gray-50/80 border-gray-100'
            }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
              <FiBox className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black tracking-tight">
                  {isEdit ? 'Edit Stock Item' : 'New Stock Item Registration'}
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500 uppercase tracking-wider">
                  FSG Taxonomy Standard
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                Alphanumeric stock item generator with Federal Supply Group (FSG) compliance
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-100 hover:bg-gray-800 transition-colors"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {/* =========================================================================
              SECTION 1: SMART STOCK NUMBER GENERATOR & CLASSIFICATION PICKER
             ========================================================================= */}
          <div
            className={`p-5 rounded-2xl border ${isDark ? 'bg-gradient-to-br from-blue-950/40 to-indigo-950/20 border-blue-900/40' : 'bg-gradient-to-br from-blue-50/70 to-indigo-50/40 border-blue-100'
              }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-600 text-white">
                  <FiCpu className="w-4 h-4" />
                </span>
                <h3 className="text-xs font-black uppercase tracking-wider text-blue-500">
                  Stock Number Architecture
                </h3>
              </div>

              {/* Mode Toggle */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-gray-800/20 dark:bg-gray-800 border border-gray-700/50">
                <button
                  type="button"
                  onClick={() => setEntryMode('fsg_builder')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${entryMode === 'fsg_builder'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                  FSG Guided Builder
                </button>
                <button
                  type="button"
                  onClick={() => setEntryMode('manual')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${entryMode === 'manual'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                  Direct / Manual SKU
                </button>
              </div>
            </div>

            {/* Guided Builder Controls */}
            {entryMode === 'fsg_builder' ? (
              <div className="space-y-4">
                {/* Format Tier Selector */}
                <div>
                  <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                    1. Select Format Tier & Architecture Length
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      { id: '5', label: '5-Digit', code: 'XXXXX', sub: 'Flat Consumable' },
                      { id: '7', label: '7-Digit', code: 'GG-CC-RRR', sub: 'Standard Spares' },
                      { id: '9', label: '9-Digit', code: 'GG-CC-SS-RRR', sub: 'Engineering Sub-tier' },
                      { id: '12', label: '12-Digit Master', code: 'GG-CC-SS-RRRR-TT', sub: 'Enterprise Master SKU' },
                    ].map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setFormatTier(tier.id as any)}
                        className={`p-3 rounded-xl border text-left transition-all relative ${formatTier === tier.id
                            ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/20'
                            : isDark
                              ? 'bg-gray-900/70 border-gray-800 text-gray-300 hover:bg-gray-800'
                              : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs">{tier.label}</span>
                          {formatTier === tier.id && <FiCheck className="w-3.5 h-3.5 text-white" />}
                        </div>
                        <span className="block font-mono text-[10px] opacity-80 mt-0.5">{tier.code}</span>
                        <span className="block text-[9px] opacity-70 mt-1">{tier.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cascading Taxonomy Selectors (for 7, 9, 12 digit formats) */}
                {formatTier !== '5' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {/* Group GG */}
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1.5">
                        Group (GG)*
                      </label>
                      <select
                        value={selectedGroupCode}
                        onChange={(e) => {
                          const grpCode = e.target.value;
                          setSelectedGroupCode(grpCode);
                          const clsForGrp = classes.filter((c) => String(c.group_code).toUpperCase() === grpCode.toUpperCase());
                          const newCls = clsForGrp[0]?.class_code || '01';
                          setSelectedClassCode(newCls);
                          const subForCls = subclasses.filter(
                            (s) =>
                              String(s.group_code).toUpperCase() === grpCode.toUpperCase() &&
                              String(s.class_code).toUpperCase() === newCls.toUpperCase()
                          );
                          setSelectedSubclassCode(subForCls[0]?.subclass_code || '01');
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                      >
                        {groups.map((g) => (
                          <option key={g.group_code} value={g.group_code}>
                            [{g.group_code}] {g.group_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Class CC */}
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1.5">
                        Class (CC)*
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={selectedClassCode}
                          onChange={(e) => {
                            const clsCode = e.target.value;
                            setSelectedClassCode(clsCode);
                            const subForCls = subclasses.filter(
                              (s) =>
                                String(s.group_code).toUpperCase() === selectedGroupCode.toUpperCase() &&
                                String(s.class_code).toUpperCase() === clsCode.toUpperCase()
                            );
                            setSelectedSubclassCode(subForCls[0]?.subclass_code || '01');
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                            }`}
                        >
                          {availableClasses.length === 0 ? (
                            <option value={selectedClassCode || '01'}>[{selectedClassCode || '01'}] General Class</option>
                          ) : (
                            availableClasses.map((c) => (
                              <option key={c.class_code} value={c.class_code}>
                                [{c.class_code}] {c.class_name}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    </div>

                    {/* Subclass SS (for 9 and 12 digit) */}
                    {(formatTier === '9' || formatTier === '12') && (
                      <div>
                        <label className="block text-[11px] font-bold text-gray-400 mb-1.5">
                          Subclass (SS)*
                        </label>
                        <select
                          value={selectedSubclassCode}
                          onChange={(e) => setSelectedSubclassCode(e.target.value)}
                          className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                            }`}
                        >
                          {availableSubclasses.length === 0 ? (
                            <option value={selectedSubclassCode || '01'}>[{selectedSubclassCode || '01'}] Primary Subclass</option>
                          ) : (
                            availableSubclasses.map((s) => (
                              <option key={s.subclass_code} value={s.subclass_code}>
                                [{s.subclass_code}] {s.subclass_name}
                              </option>
                            ))
                          )}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Sequence & Variant Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-400 mb-1.5 flex items-center justify-between">
                      <span>Running Sequence ({formatTier === '12' ? 'RRRR' : formatTier === '5' ? 'XXXXX' : 'RRR'})</span>
                      {fetchingSeq && <FiRefreshCw className="animate-spin text-blue-500 w-3 h-3" />}
                    </label>
                    <input
                      type="text"
                      maxLength={formatTier === '12' ? 4 : formatTier === '5' ? 5 : 3}
                      value={runningSeq}
                      onChange={(e) => setRunningSeq(e.target.value.toUpperCase())}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono font-bold border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                        }`}
                    />
                  </div>

                  {formatTier === '12' && (
                    <div>
                      <label className="block text-[11px] font-bold text-gray-400 mb-1.5">
                        Variant / Substitute Code (TT)
                      </label>
                      <input
                        type="text"
                        maxLength={2}
                        placeholder="00 = OEM/Primary"
                        value={variantCode}
                        onChange={(e) => setVariantCode(e.target.value.toUpperCase())}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-mono font-bold border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">
                        `00` = Primary/OEM SKU, `01`–`ZZ` = Form-fit-function substitute
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Manual Input Mode */
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">
                    Manual Alphanumeric Stock Number*
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 430101000100 or STK001"
                    value={manualStockNumber}
                    onChange={(e) => setManualStockNumber(e.target.value.toUpperCase())}
                    className={`w-full px-4 py-3 rounded-xl text-base font-mono font-black border outline-none tracking-wider ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-white border-gray-300 text-gray-900'
                      }`}
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Accepts 5, 7, 9, 12 characters or custom alphanumeric identifier.
                  </p>
                </div>
              </div>
            )}

            {/* Live Stock Number Badge & Verification Ribbon */}
            <div
              className={`mt-4 p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${duplicateCheck.isDuplicate
                  ? 'bg-red-500/10 border-red-500/30 text-red-400'
                  : isDark
                    ? 'bg-gray-900/90 border-gray-800'
                    : 'bg-white border-gray-200'
                }`}
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                  Generated Stock Number (Storage / Display)
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="font-mono font-black text-lg tracking-wider text-blue-500">
                    {computedStockNumber || '—'}
                  </span>
                  <span className="font-mono text-xs text-gray-400">
                    ({formattedDisplayString || '—'})
                  </span>
                </div>
              </div>

              {duplicateCheck.isDuplicate ? (
                <span className="flex items-center gap-1.5 text-xs font-bold text-red-500 bg-red-500/10 px-3 py-1.5 rounded-lg border border-red-500/20">
                  <FiAlertCircle className="w-4 h-4" /> Duplicate Stock Number
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                  <FiCheck className="w-4 h-4" /> Valid Format ({computedStockNumber.length} Chars)
                </span>
              )}
            </div>
          </div>

          {/* =========================================================================
              SECTION 2: TABS (GENERAL, SPECS & QUALITY, STORAGE & HANDLING)
             ========================================================================= */}
          <div className="flex items-center gap-2 border-b border-gray-800">
            {[
              { id: 'general', label: 'Item Details & Pricing', icon: FiFileText },
              { id: 'specs', label: 'Technical & Chemical Specs', icon: FiSettings },
              { id: 'storage', label: 'Storage & Quality Control', icon: FiShield },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${isActive
                      ? 'border-blue-500 text-blue-500'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: GENERAL ITEM DETAILS */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Description*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Centrifugal High Pressure Water Pump 15HP"
                    value={formData.description || ''}
                    onChange={(e) => handleFieldChange('description', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Unit of Measure (UOM)*</label>
                  <select
                    value={formData.unit || 'Pcs'}
                    onChange={(e) => handleFieldChange('unit', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  >
                    {DEFAULT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Cost Price (LKR)*</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formData.cost_price ?? ''}
                    onChange={(e) => handleFieldChange('cost_price', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Low Selling Price (LKR)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="0.00"
                    value={formData.low_selling_price ?? ''}
                    onChange={(e) => handleFieldChange('low_selling_price', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Barcode</label>
                  <input
                    type="text"
                    placeholder="e.g. 893450912"
                    value={formData.barcode || ''}
                    onChange={(e) => handleFieldChange('barcode', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Search Keywords</label>
                  <input
                    type="text"
                    placeholder="e.g. pump, motor, cooling"
                    value={formData.keyword || ''}
                    onChange={(e) => handleFieldChange('keyword', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>

              {/* Thresholds */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Minimum Qty</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={formData.minimum_qty ?? ''}
                    onChange={(e) => handleFieldChange('minimum_qty', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Maximum Qty</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={formData.maximum_qty ?? ''}
                    onChange={(e) => handleFieldChange('maximum_qty', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Re-Order Level</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={formData.re_order_level ?? ''}
                    onChange={(e) => handleFieldChange('re_order_level', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Item Status</label>
                  <select
                    value={formData.stock_items_status ?? 1}
                    onChange={(e) => handleFieldChange('stock_items_status', Number(e.target.value))}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  >
                    <option value={1}>Active</option>
                    <option value={0}>Inactive</option>
                  </select>
                </div>
              </div>

              {/* Make & Equipment info */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Make / Brand</label>
                  <input
                    type="text"
                    placeholder="e.g. Grundfos"
                    value={formData.make || ''}
                    onChange={(e) => handleFieldChange('make', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Model</label>
                  <input
                    type="text"
                    placeholder="e.g. CR-15"
                    value={formData.model || ''}
                    onChange={(e) => handleFieldChange('model', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Part Number</label>
                  <input
                    type="text"
                    placeholder="e.g. PN-9908"
                    value={formData.part_number || ''}
                    onChange={(e) => handleFieldChange('part_number', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Serial Number</label>
                  <input
                    type="text"
                    placeholder="e.g. SN-4566"
                    value={formData.serial_number || ''}
                    onChange={(e) => handleFieldChange('serial_number', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TECHNICAL & CHEMICAL SPECS */}
          {activeTab === 'specs' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Item Grade</label>
                  <input
                    type="text"
                    placeholder="e.g. SS316 / Grade A"
                    value={formData.stock_item_grade || ''}
                    onChange={(e) => handleFieldChange('stock_item_grade', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Chemical C</label>
                  <input
                    type="text"
                    placeholder="Carbon %"
                    value={formData.stock_item_chem_c || ''}
                    onChange={(e) => handleFieldChange('stock_item_chem_c', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Chemical Mn</label>
                  <input
                    type="text"
                    placeholder="Manganese %"
                    value={formData.stock_item_chem_mn || ''}
                    onChange={(e) => handleFieldChange('stock_item_chem_mn', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Mechanical YS</label>
                  <input
                    type="text"
                    placeholder="Yield Strength"
                    value={formData.stock_item_mech_ys || ''}
                    onChange={(e) => handleFieldChange('stock_item_mech_ys', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Mechanical TS</label>
                  <input
                    type="text"
                    placeholder="Tensile Strength"
                    value={formData.stock_item_mech_ts || ''}
                    onChange={(e) => handleFieldChange('stock_item_mech_ts', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Mechanical EL</label>
                  <input
                    type="text"
                    placeholder="Elongation %"
                    value={formData.stock_item_mech_el || ''}
                    onChange={(e) => handleFieldChange('stock_item_mech_el', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Physical Weight (Kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.stock_item_physical_weight || ''}
                    onChange={(e) => handleFieldChange('stock_item_physical_weight', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Physical Width</label>
                  <input
                    type="text"
                    placeholder="e.g. 150mm"
                    value={formData.stock_item_physical_width || ''}
                    onChange={(e) => handleFieldChange('stock_item_physical_width', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Physical Thickness</label>
                  <input
                    type="text"
                    placeholder="e.g. 12mm"
                    value={formData.stock_item_physical_thickness || ''}
                    onChange={(e) => handleFieldChange('stock_item_physical_thickness', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STORAGE & QUALITY */}
          {activeTab === 'storage' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Manufacture Date</label>
                  <input
                    type="date"
                    value={formData.stock_item_date_of_mfr || ''}
                    onChange={(e) => handleFieldChange('stock_item_date_of_mfr', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Expiry Date</label>
                  <input
                    type="date"
                    value={formData.stock_item_date_of_expiry || ''}
                    onChange={(e) => handleFieldChange('stock_item_date_of_expiry', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Storage Method</label>
                  <input
                    type="text"
                    placeholder="e.g. Dry indoor, ambient temp"
                    value={formData.stock_item_storage_method || ''}
                    onChange={(e) => handleFieldChange('stock_item_storage_method', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Handling Method</label>
                  <input
                    type="text"
                    placeholder="e.g. Forklift, crane hoist"
                    value={formData.stock_item_handling_method || ''}
                    onChange={(e) => handleFieldChange('stock_item_handling_method', e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                      }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 mb-1.5">Special Instructions</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Keep upright, do not stack above 2 pallets"
                  value={formData.stock_item_special_ins || ''}
                  onChange={(e) => handleFieldChange('stock_item_special_ins', e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs border outline-none resize-none ${isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                    }`}
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="modal-inspection-req"
                  checked={!!formData.stock_item_inspection_required}
                  onChange={(e) => handleFieldChange('stock_item_inspection_required', e.target.checked ? 1 : 0)}
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />
                <label htmlFor="modal-inspection-req" className="text-xs font-bold text-gray-300 cursor-pointer">
                  Mandatory Quality Inspection Required on Receiving (GRN)
                </label>
              </div>
            </div>
          )}

          {/* Modal Footer */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-gray-200 transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || duplicateCheck.isDuplicate}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-lg shadow-blue-500/25 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {submitting ? <FiRefreshCw className="animate-spin w-4 h-4" /> : <FiCheck className="w-4 h-4" />}
              <span>{isEdit ? 'Save Changes' : 'Register Stock Item'}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  FiLayers,
  FiFolder,
  FiFolderPlus,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiSearch,
  FiChevronRight,
  FiBox,
  FiInfo,
  FiRefreshCw,
  FiCheck,
  FiX,
  FiArrowLeft,
  FiTag,
  FiHash,
  FiHelpCircle
} from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useTheme } from '@/contexts/ThemeContext';
import { authenticatedFetch } from '@/utils/api';
import ConfirmModal from '@/components/ConfirmModal';

interface StockGroup {
  id: number | string;
  group_code: string;
  group_name: string;
  description?: string;
  is_active?: number | boolean;
  classes?: StockClass[];
  classes_count?: number;
}

interface StockClass {
  id: number | string;
  group_id?: number | string;
  group_code: string;
  class_code: string;
  class_name: string;
  description?: string;
  is_active?: number | boolean;
  subclasses?: StockSubclass[];
  subclasses_count?: number;
}

interface StockSubclass {
  id: number | string;
  class_id?: number | string;
  group_code: string;
  class_code: string;
  subclass_code: string;
  subclass_name: string;
  description?: string;
  is_active?: number | boolean;
}

export default function StockGroupClassification() {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const navigate = useNavigate();

  // Data states
  const [treeData, setTreeData] = useState<StockGroup[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Selection states
  const [selectedGroup, setSelectedGroup] = useState<StockGroup | null>(null);
  const [selectedClass, setSelectedClass] = useState<StockClass | null>(null);
  const [selectedSubclass, setSelectedSubclass] = useState<StockSubclass | null>(null);

  // Search filter states
  const [groupSearch, setGroupSearch] = useState<string>('');
  const [classSearch, setClassSearch] = useState<string>('');
  const [subclassSearch, setSubclassSearch] = useState<string>('');

  // Modal states
  const [modalType, setModalType] = useState<'group' | 'class' | 'subclass' | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingItem, setEditingItem] = useState<any>(null);
  const [showCheatsheet, setShowCheatsheet] = useState<boolean>(false);

  // Modal Form inputs
  const [formGroupCode, setFormGroupCode] = useState<string>('');
  const [formGroupName, setFormGroupName] = useState<string>('');
  const [formClassCode, setFormClassCode] = useState<string>('');
  const [formClassName, setFormClassName] = useState<string>('');
  const [formSubclassCode, setFormSubclassCode] = useState<string>('');
  const [formSubclassName, setFormSubclassName] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Fetch full classification tree
  const fetchTree = async () => {
    try {
      setRefreshing(true);
      const res = await authenticatedFetch('/api/master/stock-item-groups/tree');
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const json = await res.json();
      const groups: StockGroup[] = Array.isArray(json) ? json : json.data || [];

      setTreeData(groups);

      // Keep active selection in sync if still present
      if (selectedGroup) {
        const updatedGrp = groups.find((g) => String(g.group_code) === String(selectedGroup.group_code));
        if (updatedGrp) {
          setSelectedGroup(updatedGrp);
          if (selectedClass) {
            const updatedCls = updatedGrp.classes?.find((c) => String(c.class_code) === String(selectedClass.class_code));
            if (updatedCls) {
              setSelectedClass(updatedCls);
              if (selectedSubclass) {
                const updatedSub = updatedCls.subclasses?.find((s) => String(s.subclass_code) === String(selectedSubclass.subclass_code));
                setSelectedSubclass(updatedSub || null);
              }
            } else {
              setSelectedClass(null);
              setSelectedSubclass(null);
            }
          }
        } else {
          setSelectedGroup(null);
          setSelectedClass(null);
          setSelectedSubclass(null);
        }
      } else if (groups.length > 0 && !selectedGroup) {
        // Auto-select first group for instant usability
        setSelectedGroup(groups[0]);
        if (groups[0].classes && groups[0].classes.length > 0) {
          setSelectedClass(groups[0].classes[0]);
          if (groups[0].classes[0].subclasses && groups[0].classes[0].subclasses.length > 0) {
            setSelectedSubclass(groups[0].classes[0].subclasses[0]);
          }
        }
      }
    } catch (err: any) {
      console.error('Failed to load stock group classification:', err);
      toast.error(err.message || 'Failed to load classifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, []);

  // Filtered lists
  const filteredGroups = useMemo(() => {
    const q = groupSearch.toLowerCase().trim();
    if (!q) return treeData;
    return treeData.filter(
      (g) =>
        g.group_code?.toLowerCase().includes(q) ||
        g.group_name?.toLowerCase().includes(q) ||
        g.description?.toLowerCase().includes(q)
    );
  }, [treeData, groupSearch]);

  const activeClasses = useMemo(() => {
    return selectedGroup?.classes || [];
  }, [selectedGroup]);

  const filteredClasses = useMemo(() => {
    const q = classSearch.toLowerCase().trim();
    if (!q) return activeClasses;
    return activeClasses.filter(
      (c) =>
        c.class_code?.toLowerCase().includes(q) ||
        c.class_name?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [activeClasses, classSearch]);

  const activeSubclasses = useMemo(() => {
    return selectedClass?.subclasses || [];
  }, [selectedClass]);

  const filteredSubclasses = useMemo(() => {
    const q = subclassSearch.toLowerCase().trim();
    if (!q) return activeSubclasses;
    return activeSubclasses.filter(
      (s) =>
        s.subclass_code?.toLowerCase().includes(q) ||
        s.subclass_name?.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
    );
  }, [activeSubclasses, subclassSearch]);

  // Overall statistics
  const stats = useMemo(() => {
    let totalClasses = 0;
    let totalSubclasses = 0;
    treeData.forEach((g) => {
      totalClasses += g.classes?.length || 0;
      g.classes?.forEach((c) => {
        totalSubclasses += c.subclasses?.length || 0;
      });
    });
    return {
      totalGroups: treeData.length,
      totalClasses,
      totalSubclasses,
    };
  }, [treeData]);

  // Open modals
  const handleOpenGroupModal = (mode: 'create' | 'edit', item?: StockGroup) => {
    setModalType('group');
    setModalMode(mode);
    setEditingItem(item || null);
    setFormGroupCode(item ? item.group_code : '');
    setFormGroupName(item ? item.group_name : '');
    setFormDescription(item?.description || '');
  };

  const handleOpenClassModal = (mode: 'create' | 'edit', item?: StockClass) => {
    if (!selectedGroup && mode === 'create') {
      toast.error('Please select a parent Group first.');
      return;
    }
    setModalType('class');
    setModalMode(mode);
    setEditingItem(item || null);
    setFormGroupCode(item ? item.group_code : selectedGroup?.group_code || '');
    setFormClassCode(item ? item.class_code : '');
    setFormClassName(item ? item.class_name : '');
    setFormDescription(item?.description || '');
  };

  const handleOpenSubclassModal = (mode: 'create' | 'edit', item?: StockSubclass) => {
    if ((!selectedGroup || !selectedClass) && mode === 'create') {
      toast.error('Please select a Group and Class first.');
      return;
    }
    setModalType('subclass');
    setModalMode(mode);
    setEditingItem(item || null);
    setFormGroupCode(item ? item.group_code : selectedGroup?.group_code || '');
    setFormClassCode(item ? item.class_code : selectedClass?.class_code || '');
    setFormSubclassCode(item ? item.subclass_code : '');
    setFormSubclassName(item ? item.subclass_name : '');
    setFormDescription(item?.description || '');
  };

  const handleCloseModal = () => {
    setModalType(null);
    setEditingItem(null);
    setFormGroupCode('');
    setFormGroupName('');
    setFormClassCode('');
    setFormClassName('');
    setFormSubclassCode('');
    setFormSubclassName('');
    setFormDescription('');
  };

  // Submit Modal
  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (modalType === 'group') {
        const cleanCode = formGroupCode.trim().toUpperCase();
        const cleanName = formGroupName.trim();
        if (!cleanCode || !cleanName) {
          toast.error('Group Code and Group Name are required.');
          setSubmitting(false);
          return;
        }

        const url = modalMode === 'edit' ? `/api/master/stock-item-groups/${editingItem.id}` : '/api/master/stock-item-groups';
        const method = modalMode === 'edit' ? 'PUT' : 'POST';

        const res = await authenticatedFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            group_code: cleanCode,
            group_name: cleanName,
            description: formDescription.trim(),
          }),
        });

        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to save Group');

        toast.success(modalMode === 'edit' ? 'Group updated successfully!' : 'New Group created!');
        handleCloseModal();
        await fetchTree();
      } else if (modalType === 'class') {
        const cleanGrp = (formGroupCode || selectedGroup?.group_code || '').trim().toUpperCase();
        const cleanCode = formClassCode.trim().toUpperCase();
        const cleanName = formClassName.trim();

        if (!cleanGrp || !cleanCode || !cleanName) {
          toast.error('Parent Group, Class Code, and Class Name are required.');
          setSubmitting(false);
          return;
        }

        const url = modalMode === 'edit' ? `/api/master/stock-item-classes/${editingItem.id}` : '/api/master/stock-item-classes';
        const method = modalMode === 'edit' ? 'PUT' : 'POST';

        const res = await authenticatedFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            group_code: cleanGrp,
            group_id: selectedGroup?.id,
            class_code: cleanCode,
            class_name: cleanName,
            description: formDescription.trim(),
          }),
        });

        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to save Class');

        toast.success(modalMode === 'edit' ? 'Class updated successfully!' : 'New Class created!');
        handleCloseModal();
        await fetchTree();
      } else if (modalType === 'subclass') {
        const cleanGrp = (formGroupCode || selectedGroup?.group_code || '').trim().toUpperCase();
        const cleanCls = (formClassCode || selectedClass?.class_code || '').trim().toUpperCase();
        const cleanCode = formSubclassCode.trim().toUpperCase();
        const cleanName = formSubclassName.trim();

        if (!cleanGrp || !cleanCls || !cleanCode || !cleanName) {
          toast.error('Parent Group, Class, Subclass Code, and Name are required.');
          setSubmitting(false);
          return;
        }

        const url = modalMode === 'edit' ? `/api/master/stock-item-subclasses/${editingItem.id}` : '/api/master/stock-item-subclasses';
        const method = modalMode === 'edit' ? 'PUT' : 'POST';

        const res = await authenticatedFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            group_code: cleanGrp,
            class_code: cleanCls,
            class_id: selectedClass?.id,
            subclass_code: cleanCode,
            subclass_name: cleanName,
            description: formDescription.trim(),
          }),
        });

        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to save Subclass');

        toast.success(modalMode === 'edit' ? 'Subclass updated successfully!' : 'New Subclass created!');
        handleCloseModal();
        await fetchTree();
      }
    } catch (err: any) {
      console.error('Classification Save Error:', err);
      toast.error(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  // Confirm Modal state for deletion
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'group' | 'class' | 'subclass' | null;
    target: any;
    loading: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: null,
    target: null,
    loading: false
  });

  // Delete handlers
  const handleDeleteGroup = (group: StockGroup, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Group',
      message: `Are you sure you want to delete Group [${group.group_code}] ${group.group_name}?`,
      type: 'group',
      target: group,
      loading: false
    });
  };

  const handleDeleteClass = (cls: StockClass, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Class',
      message: `Are you sure you want to delete Class [${cls.class_code}] ${cls.class_name}?`,
      type: 'class',
      target: cls,
      loading: false
    });
  };

  const handleDeleteSubclass = (sub: StockSubclass, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirm({
      isOpen: true,
      title: 'Delete Subclass',
      message: `Are you sure you want to delete Subclass [${sub.subclass_code}] ${sub.subclass_name}?`,
      type: 'subclass',
      target: sub,
      loading: false
    });
  };

  const executeDeleteClassification = async () => {
    const { type, target } = deleteConfirm;
    if (!type || !target) return;
    setDeleteConfirm(prev => ({ ...prev, loading: true }));
    try {
      let endpoint = '';
      if (type === 'group') endpoint = `/api/master/stock-item-groups/${target.id}`;
      else if (type === 'class') endpoint = `/api/master/stock-item-classes/${target.id}`;
      else if (type === 'subclass') endpoint = `/api/master/stock-item-subclasses/${target.id}`;

      const res = await authenticatedFetch(endpoint, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || `Failed to delete ${type}`);
      }
      toast.success(`${type.toUpperCase()} deleted successfully.`);
      setDeleteConfirm({ isOpen: false, title: '', message: '', type: null, target: null, loading: false });
      await fetchTree();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete');
      setDeleteConfirm(prev => ({ ...prev, loading: false }));
    }
  };

  // Quick navigation to create stock item with selected parameters
  const handleCreateStockItem = () => {
    const params = new URLSearchParams();
    params.set('new', 'true');
    if (selectedGroup?.group_code) params.set('group', selectedGroup.group_code);
    if (selectedClass?.class_code) params.set('class', selectedClass.class_code);
    if (selectedSubclass?.subclass_code) params.set('subclass', selectedSubclass.subclass_code);
    navigate(`/master/stock-item?${params.toString()}`);
  };

  // Preview calculator values
  const previewGG = selectedGroup?.group_code || '43';
  const previewCC = selectedClass?.class_code || '01';
  const previewSS = selectedSubclass?.subclass_code || '01';

  return (
    <div className={`p-6 space-y-6 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-500 mb-1">
            <Link to="/master/stock-item" className="hover:underline flex items-center gap-1">
              <FiBox className="w-3.5 h-3.5" /> Stock Management
            </Link>
            <FiChevronRight className="w-3.5 h-3.5" />
            <span>Group Classification Standard</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20">
              <FiLayers className="w-6 h-6" />
            </span>
            Stock Item Group Classification
          </h1>
          <p className={`text-xs mt-1 font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
            Federal Supply Group (FSG) Taxonomy & Alphanumeric Stock Numbering Hierarchy
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2.5">
          <button
            onClick={() => setShowCheatsheet(true)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              isDark
                ? 'bg-gray-800/80 border-gray-700 text-gray-300 hover:bg-gray-700'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm'
            }`}
          >
            <FiHelpCircle className="w-4 h-4 text-blue-500" />
            <span>FSG Standard Specs</span>
          </button>

          <button
            onClick={fetchTree}
            disabled={refreshing}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              isDark
                ? 'bg-gray-800/80 border-gray-700 text-gray-300 hover:bg-gray-700'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm'
            }`}
          >
            <FiRefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-500' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleCreateStockItem}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-lg shadow-blue-500/25 active:scale-95 transition-all"
          >
            <FiPlus className="w-4 h-4" />
            <span>Create Stock Item</span>
          </button>

          <Link
            to="/master/stock-item"
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
              isDark
                ? 'bg-gray-800 border-gray-700 text-gray-200 hover:bg-gray-700'
                : 'bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200 shadow-sm'
            }`}
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>Stock Registry</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className={`p-4 rounded-2xl border transition-all shadow-sm ${
            isDark ? 'bg-gray-900/60 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-500">Master Groups (GG)</p>
              <h3 className="text-2xl font-black mt-0.5">{stats.totalGroups}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 font-black">
              <FiFolder className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2 font-medium">Standard 2-digit FSG functional groups</p>
        </div>

        <div
          className={`p-4 rounded-2xl border transition-all shadow-sm ${
            isDark ? 'bg-gray-900/60 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-500">Group Classes (CC)</p>
              <h3 className="text-2xl font-black mt-0.5">{stats.totalClasses}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 font-black">
              <FiTag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2 font-medium">2-digit specific product families</p>
        </div>

        <div
          className={`p-4 rounded-2xl border transition-all shadow-sm ${
            isDark ? 'bg-gray-900/60 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">Group Subclasses (SS)</p>
              <h3 className="text-2xl font-black mt-0.5">{stats.totalSubclasses}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 font-black">
              <FiHash className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-2 font-medium">2-digit engineering sub-tiers</p>
        </div>
      </div>

      {/* Stock Numbering Live Simulator Banner */}
      <div
        className={`p-4 rounded-2xl border flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${
          isDark ? 'bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-purple-950/20 border-blue-900/50' : 'bg-gradient-to-r from-blue-50 via-indigo-50/50 to-purple-50/30 border-blue-100'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
            <FiBox className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-500">Live FSG Taxonomy Generator</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-500">
                Selected: {previewGG}-{previewCC}-{previewSS}
              </span>
            </div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5">
              {selectedGroup ? `[${selectedGroup.group_code}] ${selectedGroup.group_name}` : 'No group'}
              {selectedClass ? ` → [${selectedClass.class_code}] ${selectedClass.class_name}` : ''}
              {selectedSubclass ? ` → [${selectedSubclass.subclass_code}] ${selectedSubclass.subclass_name}` : ''}
            </p>
          </div>
        </div>

        {/* Live Formats Preview Grid */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className={`px-3 py-1.5 rounded-xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}>
            <span className="text-[10px] font-bold text-gray-400 block uppercase">7-Digit Spares</span>
            <span className="font-mono font-bold text-indigo-500">{previewGG}-{previewCC}-001</span>
          </div>

          <div className={`px-3 py-1.5 rounded-xl border ${isDark ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}>
            <span className="text-[10px] font-bold text-gray-400 block uppercase">9-Digit Assembly</span>
            <span className="font-mono font-bold text-blue-500">{previewGG}-{previewCC}-{previewSS}-001</span>
          </div>

          <div className={`px-3.5 py-1.5 rounded-xl border-2 border-blue-500/40 shadow-sm ${isDark ? 'bg-gray-900' : 'bg-white'}`}>
            <span className="text-[10px] font-black text-blue-500 block uppercase">12-Digit Master SKU</span>
            <span className="font-mono font-black text-blue-600 dark:text-blue-400">{previewGG}-{previewCC}-{previewSS}-0001-00</span>
          </div>
        </div>
      </div>

      {/* Main 3-Column Hierarchy Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* =========================================================================
            COLUMN 1: MASTER GROUPS (GG)
           ========================================================================= */}
        <div
          className={`rounded-2xl border flex flex-col h-[650px] shadow-sm ${
            isDark ? 'bg-gray-900/90 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          {/* Column Header */}
          <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold text-xs">
                  GG
                </span>
                <h3 className="font-bold text-sm">1. Groups</h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500">
                  {filteredGroups.length}
                </span>
              </div>

              <button
                onClick={() => handleOpenGroupModal('create')}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-all shadow-md shadow-blue-500/20 active:scale-95"
              >
                <FiPlus className="w-3.5 h-3.5" />
                <span>New Group</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search Group (e.g. 43, Pumps)..."
                value={groupSearch}
                onChange={(e) => setGroupSearch(e.target.value)}
                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none border transition-all ${
                  isDark
                    ? 'bg-gray-800/80 border-gray-700 text-white placeholder-gray-500 focus:border-blue-500'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500'
                }`}
              />
            </div>
          </div>

          {/* Group List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {loading ? (
              <div className="p-8 text-center text-xs text-gray-400 font-medium animate-pulse">
                Loading FSG groups...
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 font-medium">
                No groups found.
              </div>
            ) : (
              filteredGroups.map((group) => {
                const isSelected = selectedGroup?.group_code === group.group_code;
                const classCount = group.classes?.length || 0;

                return (
                  <motion.div
                    key={group.id || group.group_code}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => {
                      setSelectedGroup(group);
                      setSelectedClass(group.classes && group.classes.length > 0 ? group.classes[0] : null);
                      setSelectedSubclass(
                        group.classes && group.classes[0]?.subclasses && group.classes[0].subclasses.length > 0
                          ? group.classes[0].subclasses[0]
                          : null
                      );
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer group relative ${
                      isSelected
                        ? isDark
                          ? 'bg-blue-600/15 border-blue-500 shadow-md shadow-blue-500/10'
                          : 'bg-blue-50/80 border-blue-500 shadow-md shadow-blue-500/10'
                        : isDark
                        ? 'bg-gray-800/40 border-gray-800/80 hover:bg-gray-800 hover:border-gray-700'
                        : 'bg-gray-50/50 border-gray-200/70 hover:bg-gray-100/70 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`px-2 py-1 rounded-lg text-xs font-mono font-black ${
                            isSelected
                              ? 'bg-blue-600 text-white shadow-sm'
                              : isDark
                              ? 'bg-gray-800 text-blue-400'
                              : 'bg-gray-200 text-blue-600'
                          }`}
                        >
                          {group.group_code}
                        </span>
                        <div>
                          <h4 className={`text-xs font-bold leading-tight ${isSelected ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                            {group.group_name}
                          </h4>
                          {group.description && (
                            <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5 font-normal">
                              {group.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right metadata and actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            classCount > 0
                              ? 'bg-indigo-500/10 text-indigo-500 font-semibold'
                              : 'bg-gray-500/10 text-gray-400'
                          }`}
                        >
                          {classCount} {classCount === 1 ? 'class' : 'classes'}
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenGroupModal('edit', group);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-blue-500 transition-opacity"
                          title="Edit Group"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteGroup(group, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                          title="Delete Group"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* =========================================================================
            COLUMN 2: GROUP CLASSES (CC)
           ========================================================================= */}
        <div
          className={`rounded-2xl border flex flex-col h-[650px] shadow-sm ${
            isDark ? 'bg-gray-900/90 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          {/* Column Header */}
          <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold text-xs">
                  CC
                </span>
                <div>
                  <h3 className="font-bold text-sm">2. Classes</h3>
                  <p className="text-[10px] text-gray-400 font-medium">
                    {selectedGroup ? `Under Group [${selectedGroup.group_code}]` : 'Select a group'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleOpenClassModal('create')}
                disabled={!selectedGroup}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-indigo-500/20 active:scale-95"
              >
                <FiPlus className="w-3.5 h-3.5" />
                <span>New Class</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search Class (e.g. 01, Centrifugal)..."
                value={classSearch}
                onChange={(e) => setClassSearch(e.target.value)}
                disabled={!selectedGroup}
                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none border transition-all ${
                  isDark
                    ? 'bg-gray-800/80 border-gray-700 text-white placeholder-gray-500 focus:border-indigo-500 disabled:opacity-50'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-indigo-500 disabled:opacity-50'
                }`}
              />
            </div>
          </div>

          {/* Class List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {!selectedGroup ? (
              <div className="p-8 text-center text-xs text-gray-400 font-medium">
                Select a group on the left to view classes.
              </div>
            ) : filteredClasses.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 font-medium flex flex-col items-center gap-3">
                <FiTag className="w-8 h-8 opacity-30" />
                <span>No classes registered under Group [{selectedGroup.group_code}] yet.</span>
                <button
                  onClick={() => handleOpenClassModal('create')}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold hover:bg-indigo-600/20"
                >
                  + Add First Class
                </button>
              </div>
            ) : (
              filteredClasses.map((cls) => {
                const isSelected = selectedClass?.class_code === cls.class_code;
                const subCount = cls.subclasses?.length || 0;

                return (
                  <motion.div
                    key={cls.id || cls.class_code}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => {
                      setSelectedClass(cls);
                      setSelectedSubclass(cls.subclasses && cls.subclasses.length > 0 ? cls.subclasses[0] : null);
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer group relative ${
                      isSelected
                        ? isDark
                          ? 'bg-indigo-600/15 border-indigo-500 shadow-md shadow-indigo-500/10'
                          : 'bg-indigo-50/80 border-indigo-500 shadow-md shadow-indigo-500/10'
                        : isDark
                        ? 'bg-gray-800/40 border-gray-800/80 hover:bg-gray-800 hover:border-gray-700'
                        : 'bg-gray-50/50 border-gray-200/70 hover:bg-gray-100/70 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`px-2 py-1 rounded-lg text-xs font-mono font-black ${
                            isSelected
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : isDark
                              ? 'bg-gray-800 text-indigo-400'
                              : 'bg-gray-200 text-indigo-600'
                          }`}
                        >
                          {cls.class_code}
                        </span>
                        <div>
                          <h4 className={`text-xs font-bold leading-tight ${isSelected ? 'text-indigo-600 dark:text-indigo-400' : ''}`}>
                            {cls.class_name}
                          </h4>
                          {cls.description && (
                            <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5 font-normal">
                              {cls.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right metadata and actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            subCount > 0
                              ? 'bg-emerald-500/10 text-emerald-500 font-semibold'
                              : 'bg-gray-500/10 text-gray-400'
                          }`}
                        >
                          {subCount} {subCount === 1 ? 'subclass' : 'subclasses'}
                        </span>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenClassModal('edit', cls);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-indigo-500 transition-opacity"
                          title="Edit Class"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteClass(cls, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                          title="Delete Class"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* =========================================================================
            COLUMN 3: GROUP SUBCLASSES (SS)
           ========================================================================= */}
        <div
          className={`rounded-2xl border flex flex-col h-[650px] shadow-sm ${
            isDark ? 'bg-gray-900/90 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          {/* Column Header */}
          <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-xs">
                  SS
                </span>
                <div>
                  <h3 className="font-bold text-sm">3. Subclasses</h3>
                  <p className="text-[10px] text-gray-400 font-medium">
                    {selectedClass ? `Under [${selectedGroup?.group_code}-${selectedClass.class_code}]` : 'Select a class'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleOpenSubclassModal('create')}
                disabled={!selectedClass}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-emerald-500/20 active:scale-95"
              >
                <FiPlus className="w-3.5 h-3.5" />
                <span>New Subclass</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search Subclass (e.g. 01, High Pressure)..."
                value={subclassSearch}
                onChange={(e) => setSubclassSearch(e.target.value)}
                disabled={!selectedClass}
                className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs outline-none border transition-all ${
                  isDark
                    ? 'bg-gray-800/80 border-gray-700 text-white placeholder-gray-500 focus:border-emerald-500 disabled:opacity-50'
                    : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-emerald-500 disabled:opacity-50'
                }`}
              />
            </div>
          </div>

          {/* Subclass List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
            {!selectedClass ? (
              <div className="p-8 text-center text-xs text-gray-400 font-medium">
                Select a class in the middle column to view subclasses.
              </div>
            ) : filteredSubclasses.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400 font-medium flex flex-col items-center gap-3">
                <FiHash className="w-8 h-8 opacity-30" />
                <span>No subclasses under Class [{selectedClass.class_code}] yet.</span>
                <button
                  onClick={() => handleOpenSubclassModal('create')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-600/20"
                >
                  + Add First Subclass
                </button>
              </div>
            ) : (
              filteredSubclasses.map((sub) => {
                const isSelected = selectedSubclass?.subclass_code === sub.subclass_code;

                return (
                  <motion.div
                    key={sub.id || sub.subclass_code}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => setSelectedSubclass(sub)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer group relative ${
                      isSelected
                        ? isDark
                          ? 'bg-emerald-600/15 border-emerald-500 shadow-md shadow-emerald-500/10'
                          : 'bg-emerald-50/80 border-emerald-500 shadow-md shadow-emerald-500/10'
                        : isDark
                        ? 'bg-gray-800/40 border-gray-800/80 hover:bg-gray-800 hover:border-gray-700'
                        : 'bg-gray-50/50 border-gray-200/70 hover:bg-gray-100/70 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`px-2 py-1 rounded-lg text-xs font-mono font-black ${
                            isSelected
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : isDark
                              ? 'bg-gray-800 text-emerald-400'
                              : 'bg-gray-200 text-emerald-600'
                          }`}
                        >
                          {sub.subclass_code}
                        </span>
                        <div>
                          <h4 className={`text-xs font-bold leading-tight ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                            {sub.subclass_name}
                          </h4>
                          {sub.description && (
                            <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5 font-normal">
                              {sub.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenSubclassModal('edit', sub);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-emerald-500 transition-opacity"
                          title="Edit Subclass"
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteSubclass(sub, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                          title="Delete Subclass"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODAL: ADD / EDIT CLASSIFICATION (GROUP, CLASS, SUBCLASS)
         ========================================================================= */}
      <AnimatePresence>
        {modalType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${
                isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100 text-gray-900'
              }`}
            >
              <div className={`p-5 border-b flex items-center justify-between ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                    {modalType === 'group' ? <FiFolder /> : modalType === 'class' ? <FiTag /> : <FiHash />}
                  </div>
                  <div>
                    <h3 className="font-bold text-base">
                      {modalMode === 'create' ? 'Create New' : 'Edit'}{' '}
                      {modalType === 'group' ? 'Supply Group (GG)' : modalType === 'class' ? 'Group Class (CC)' : 'Group Subclass (SS)'}
                    </h3>
                    <p className="text-xs text-gray-400">
                      {modalType === 'group'
                        ? 'Master 2-character functional supply group'
                        : modalType === 'class'
                        ? `Belongs to Group [${formGroupCode || selectedGroup?.group_code}]`
                        : `Belongs to [${formGroupCode || selectedGroup?.group_code}-${formClassCode || selectedClass?.class_code}]`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCloseModal}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-100 hover:bg-gray-800 transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveModal} className="p-6 space-y-4">
                {modalType === 'group' && (
                  <>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Group Code (GG)*</label>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="e.g. 43"
                          value={formGroupCode}
                          onChange={(e) => setFormGroupCode(e.target.value.toUpperCase())}
                          required
                          className={`w-full px-3 py-2.5 rounded-xl text-sm font-mono font-bold border outline-none ${
                            isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Group Name*</label>
                        <input
                          type="text"
                          placeholder="e.g. Pumps and compressors"
                          value={formGroupName}
                          onChange={(e) => setFormGroupName(e.target.value)}
                          required
                          className={`w-full px-3 py-2.5 rounded-xl text-sm border outline-none ${
                            isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                    </div>
                  </>
                )}

                {modalType === 'class' && (
                  <>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Parent Group (GG)</label>
                        <input
                          type="text"
                          readOnly
                          value={formGroupCode || selectedGroup?.group_code || ''}
                          className={`w-full px-3 py-2.5 rounded-xl text-sm font-mono font-bold border outline-none opacity-70 ${
                            isDark ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-gray-100 border-gray-300 text-gray-600'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Class Code (CC)*</label>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="e.g. 01"
                          value={formClassCode}
                          onChange={(e) => setFormClassCode(e.target.value.toUpperCase())}
                          required
                          className={`w-full px-3 py-2.5 rounded-xl text-sm font-mono font-bold border outline-none ${
                            isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Class Name*</label>
                        <input
                          type="text"
                          placeholder="e.g. Centrifugal Pumps"
                          value={formClassName}
                          onChange={(e) => setFormClassName(e.target.value)}
                          required
                          className={`w-full px-3 py-2.5 rounded-xl text-sm border outline-none ${
                            isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                    </div>
                  </>
                )}

                {modalType === 'subclass' && (
                  <>
                    <div className="grid grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Group</label>
                        <input
                          type="text"
                          readOnly
                          value={formGroupCode || selectedGroup?.group_code || ''}
                          className={`w-full px-3 py-2.5 rounded-xl text-sm font-mono font-bold border outline-none opacity-70 ${
                            isDark ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-gray-100 border-gray-300 text-gray-600'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Class</label>
                        <input
                          type="text"
                          readOnly
                          value={formClassCode || selectedClass?.class_code || ''}
                          className={`w-full px-3 py-2.5 rounded-xl text-sm font-mono font-bold border outline-none opacity-70 ${
                            isDark ? 'bg-gray-800 border-gray-700 text-gray-300' : 'bg-gray-100 border-gray-300 text-gray-600'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Subclass (SS)*</label>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="e.g. 01"
                          value={formSubclassCode}
                          onChange={(e) => setFormSubclassCode(e.target.value.toUpperCase())}
                          required
                          className={`w-full px-3 py-2.5 rounded-xl text-sm font-mono font-bold border outline-none ${
                            isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 mb-1.5">Subclass Name*</label>
                        <input
                          type="text"
                          placeholder="e.g. High Pressure"
                          value={formSubclassName}
                          onChange={(e) => setFormSubclassName(e.target.value)}
                          required
                          className={`w-full px-3 py-2.5 rounded-xl text-sm border outline-none ${
                            isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-1.5">Description (Optional)</label>
                  <textarea
                    rows={3}
                    placeholder="Enter detailed description or notes..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl text-sm border outline-none resize-none ${
                      isDark ? 'bg-gray-800 border-gray-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800/50">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-50 transition-all"
                  >
                    {submitting ? <FiRefreshCw className="animate-spin" /> : <FiCheck />}
                    <span>{modalMode === 'create' ? 'Create Entity' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          CHEATSHEET DRAWER: FSG STANDARD DIRECTORY MODAL
         ========================================================================= */}
      <AnimatePresence>
        {showCheatsheet && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-4xl max-h-[85vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
                isDark ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-100 text-gray-900'
              }`}
            >
              {/* Cheatsheet Header */}
              <div className={`p-6 border-b flex items-center justify-between ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                <div>
                  <h3 className="text-lg font-black flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                      <FiInfo className="w-5 h-5" />
                    </span>
                    Federal Supply Group (FSG) Stock Numbering Standard
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Enterprise multi-tier alphanumeric numbering rules and standard group definitions
                  </p>
                </div>
                <button
                  onClick={() => setShowCheatsheet(false)}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-100 hover:bg-gray-800 transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              {/* Cheatsheet Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-xs">
                {/* 4 Formats table */}
                <div>
                  <h4 className="font-bold text-sm text-blue-500 mb-3 uppercase tracking-wider">
                    Architectural Rules & Length Tiers
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-gray-800/50 border-gray-700/60' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-black text-sm text-blue-400">5-Digit Format (`XXXXX`)</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">Flat</span>
                      </div>
                      <p className="text-gray-400 leading-relaxed">
                        Flat 5-character alphanumeric SKU. Used for raw consumables, fast-moving items, and unclassified bulk supplies.
                      </p>
                    </div>

                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-gray-800/50 border-gray-700/60' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-black text-sm text-indigo-400">7-Digit Format (`GGCCRRR`)</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400">2-Tier</span>
                      </div>
                      <p className="text-gray-400 leading-relaxed">
                        `GG` (2 Group) + `CC` (2 Class) + `RRR` (3 Running Sequence). Standard maintenance spares and general warehouse items.
                      </p>
                    </div>

                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-gray-800/50 border-gray-700/60' : 'bg-gray-50 border-gray-200'}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-black text-sm text-purple-400">9-Digit Format (`GGCCSSRRR`)</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">3-Tier</span>
                      </div>
                      <p className="text-gray-400 leading-relaxed">
                        `GG` (2 Group) + `CC` (2 Class) + `SS` (2 Subclass) + `RRR` (3 Running Sequence). Engineering assemblies and precision machinery.
                      </p>
                    </div>

                    <div className={`p-4 rounded-2xl border-2 border-blue-500/40 ${isDark ? 'bg-gray-800/80' : 'bg-blue-50/50'}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-black text-sm text-blue-500">12-Digit Master Format (`GGCCSSRRRRTT`)</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">Enterprise Master</span>
                      </div>
                      <p className="text-gray-400 leading-relaxed">
                        `GG` (2 Group) + `CC` (2 Class) + `SS` (2 Subclass) + `RRRR` (4 Running Seq) + `TT` (2 Variant/Substitute: `00` for Primary/OEM, `01`–`ZZ` for form-fit-function substitutes).
                      </p>
                    </div>
                  </div>
                </div>

                {/* Standard Group Directory Quick View */}
                <div>
                  <h4 className="font-bold text-sm text-blue-500 mb-3 uppercase tracking-wider">
                    Standard Federal Supply Group (FSG) Directory
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {treeData.map((g) => (
                      <div
                        key={g.group_code}
                        className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                          isDark ? 'bg-gray-800/30 border-gray-800' : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <span className="font-mono font-black text-blue-500 px-1.5 py-0.5 rounded bg-blue-500/10 text-[11px]">
                          {g.group_code}
                        </span>
                        <span className="font-medium text-[11px] truncate" title={g.group_name}>
                          {g.group_name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className={`p-4 border-t flex justify-end ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                <button
                  onClick={() => setShowCheatsheet(false)}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-md shadow-blue-500/20"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        title={deleteConfirm.title}
        message={deleteConfirm.message}
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        loading={deleteConfirm.loading}
        onConfirm={executeDeleteClassification}
        onCancel={() => setDeleteConfirm({ isOpen: false, title: '', message: '', type: null, target: null, loading: false })}
      />
    </div>
  );
}

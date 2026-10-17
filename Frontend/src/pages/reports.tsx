import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { FiTrendingUp, FiCrosshair, FiArchive, FiPieChart, FiArrowLeft, FiArrowRight, FiShoppingBag, FiUsers, FiPackage } from 'react-icons/fi';
import SalesReports from './reports/SalesReports';
import SupplyReports from './reports/SupplyReports';
import CustomerReports from './reports/CustomerReports';
import InventoryReports from './reports/InventoryReports';
import WarehouseReports from './reports/WarehouseReports';
import ProductionReports from './reports/ProductionReports';
import { motion } from 'framer-motion';

const Reports: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const subtabParam = searchParams.get('subtab') || undefined;
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  const tabs = [
    {
      id: 'sales',
      label: 'Sales Analytics',
      icon: FiTrendingUp,
      description: 'Revenue trends, top selling products, and detailed sales performance.',
      color: 'bg-blue-500',
      gradient: 'from-blue-500 to-blue-600'
    },
    {
      id: 'supply',
      label: 'Supply Activity',
      icon: FiShoppingBag,
      description: 'Supplier performance, recent purchases, and procurement volume.',
      color: 'bg-violet-500',
      gradient: 'from-violet-500 to-violet-600'
    },
    {
      id: 'customer',
      label: 'Customer Activity',
      icon: FiUsers,
      description: 'Top customers, spending habits, and account activity.',
      color: 'bg-pink-500',
      gradient: 'from-pink-500 to-pink-600'
    },
    {
      id: 'inventory',
      label: 'Inventory Control',
      icon: FiArchive,
      description: 'Current stock value, movement history, and item velocity auditing.',
      color: 'bg-emerald-500',
      gradient: 'from-emerald-500 to-emerald-600'
    },
    {
      id: 'warehouse',
      label: 'Warehouse (WMS)',
      icon: FiPackage,
      description: 'Warehouse stock movement, occupancy, and location analytics.',
      color: 'bg-cyan-500',
      gradient: 'from-cyan-500 to-teal-600'
    },
    {
      id: 'production',
      label: 'Production & Planning',
      icon: FiCrosshair,
      description: 'Job orders tracking, material requests, conversion yields, and FGRN output.',
      color: 'bg-amber-500',
      gradient: 'from-amber-500 to-orange-600'
    },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'sales':
        return <SalesReports />;
      case 'supply':
        return <SupplyReports />;
      case 'customer':
        return <CustomerReports />;
      case 'inventory':
        return <InventoryReports />;
      case 'warehouse':
        return <WarehouseReports />;
      case 'production':
        return <ProductionReports defaultSubTab={subtabParam} />;
      case 'overview':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {tabs.map((tab, index) => (
              <motion.div
                key={tab.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.08,
                  ease: [0.21, 0.45, 0.32, 0.9]
                }}
                onClick={() => setActiveTab(tab.id)}
                className={`group relative overflow-hidden rounded-3xl p-6 cursor-pointer border transition-all duration-500 hover:shadow-2xl hover:shadow-black/10 dark:hover:shadow-blue-500/5 hover:-translate-y-1.5 ${theme.cardBg} ${theme.borderColor} backdrop-blur-sm`}
              >
                {/* Visual Background Decoration */}
                <div className={`absolute -top-6 -right-6 w-32 h-32 bg-gradient-to-br ${tab.gradient} opacity-5 group-hover:opacity-20 rounded-full transition-all duration-700 blur-xl group-hover:scale-150`} />
                <div className={`absolute -bottom-10 -left-10 w-24 h-24 bg-gradient-to-tr ${tab.gradient} opacity-[0.02] group-hover:opacity-10 rounded-full transition-all duration-700 blur-2xl group-hover:scale-110`} />

                <div className="relative z-10 flex flex-col h-full">
                  <div className="mb-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tab.gradient} flex items-center justify-center text-white text-xl mb-4 shadow-lg shadow-blue-500/10 group-hover:rotate-6 transition-transform duration-500`}>
                      <tab.icon size={22} />
                    </div>
                    <h3 className={`text-lg font-black mb-2 tracking-tight ${theme.headingText} group-hover:text-blue-500 transition-colors duration-300`}>
                      {tab.label}
                    </h3>
                    <p className={`text-xs ${theme.textSecondary} leading-relaxed font-medium opacity-80 group-hover:opacity-100 transition-opacity`}>
                      {tab.description}
                    </p>
                  </div>

                  <div className="mt-auto pt-2 flex items-center gap-2">
                    <div className={`flex items-center gap-2 py-1.5 px-3 rounded-lg text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${isDark ? 'bg-slate-800 text-slate-400 group-hover:bg-blue-600 group-hover:text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-blue-600 group-hover:text-white'}`}>
                      <span>Explore</span>
                      <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center h-96 text-center animate-in fade-in zoom-in duration-500">
            <div className={`w-28 h-28 rounded-3xl mb-8 flex items-center justify-center ${isDark ? 'bg-slate-900 shadow-inner' : 'bg-slate-50 shadow-sm'}`}>
              <FiPieChart className="text-5xl text-blue-500/50 animate-pulse" />
            </div>
            <h3 className={`text-2xl font-black mb-3 tracking-tight ${theme.headingText}`}>Module in Pipeline</h3>
            <p className={`text-base ${theme.textSecondary} max-w-sm opacity-70`}>
              Our <span className="font-bold text-blue-500">{tabs.find(t => t.id === activeTab)?.label}</span> intelligence engine is currently being optimized.
            </p>
            <button
              onClick={() => setActiveTab('overview')}
              className="mt-8 py-3 px-8 rounded-2xl bg-blue-600 text-white font-bold text-sm shadow-lg shadow-blue-500/25 hover:bg-blue-700 active:scale-95 transition-all"
            >
              Back to Overview
            </button>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen ${theme.mainBg} flex items-start animate-in fade-in duration-700 no-scrollbar`}>
      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-12 overflow-x-hidden w-full max-w-7xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="flex items-start gap-6">
            {activeTab !== 'overview' && (
              <button
                onClick={() => setActiveTab('overview')}
                className={`
                        flex items-center justify-center p-3 rounded-2xl transition-all duration-300 shadow-md
                        bg-blue-600 text-white hover:bg-blue-700 hover:scale-110 active:scale-90
                    `}
                title="Return to Main Menu"
              >
                <FiArrowLeft size={24} />
              </button>
            )}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="h-1 w-8 bg-blue-600 rounded-full" />
                <span className="text-[10px] uppercase font-black tracking-[0.2em] text-blue-600">VIS ERP Reports Section</span>
              </div>
              <h1 className={`text-4xl md:text-5xl font-black tracking-tighter ${theme.headingText} mb-2`}>
                {activeTab === 'overview' ? 'Reports Overview' : tabs.find(t => t.id === activeTab)?.label}
              </h1>
              <p className={`text-base md:text-lg ${theme.textSecondary} font-medium opacity-70`}>
                {activeTab === 'overview'
                  ? 'Strategic intelligence and operational visibility at your fingertips.'
                  : `Detailed analysis for ${tabs.find(t => t.id === activeTab)?.label}`}
              </p>
            </div>
          </div>
        </header>

        <div className="relative">
          {renderContent()}
        </div>
      </main>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default Reports; 
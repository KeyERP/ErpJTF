import React, { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiTrendingUp, FiLayers, FiDollarSign, FiArchive, FiPieChart, FiGrid, FiArrowLeft, FiArrowRight, FiShoppingBag, FiUsers } from 'react-icons/fi';
import SalesReports from './reports/SalesReports';
import SupplyReports from './reports/SupplyReports';
import CustomerReports from './reports/CustomerReports';
import { motion } from 'framer-motion';

const Reports: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';
  const [activeTab, setActiveTab] = useState('overview');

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
      label: 'Inventory Valuation',
      icon: FiArchive,
      description: 'Current stock value, low stock alerts, and movement reports.',
      color: 'bg-emerald-500',
      gradient: 'from-emerald-500 to-emerald-600'
    },
    {
      id: 'finance',
      label: 'Financial Overview',
      icon: FiDollarSign,
      description: 'Profit & Loss, expense tracking, and financial health summaries.',
      color: 'bg-amber-500',
      gradient: 'from-amber-500 to-amber-600'
    },
    {
      id: 'audit',
      label: 'Audit Logs',
      icon: FiLayers,
      description: 'System-wide activity logs, user actions, and security events.',
      color: 'bg-orange-500',
      gradient: 'from-orange-500 to-orange-600'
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
      case 'overview':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tabs.map((tab, index) => (
              <motion.div
                key={tab.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => setActiveTab(tab.id)}
                className={`group relative overflow-hidden rounded-2xl p-6 cursor-pointer border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${theme.cardBg} ${theme.borderColor}`}
              >
                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${tab.gradient} opacity-5 group-hover:opacity-10 rounded-bl-full transition-all duration-500 group-hover:scale-110`} />

                <div className="relative z-10 flex flex-col h-full justify-between">
                  <div>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tab.gradient} flex items-center justify-center text-white text-xl mb-4 shadow-lg ring-1 ring-white/20`}>
                      <tab.icon />
                    </div>
                    <h3 className={`text-lg font-bold mb-2 ${theme.headingText}`}>{tab.label}</h3>
                    <p className={`text-sm ${theme.textSecondary} leading-relaxed`}>{tab.description}</p>
                  </div>

                  <div className={`mt-6 flex items-center justify-between text-xs font-semibold uppercase tracking-wider transition-colors duration-300 ${isDark ? 'text-slate-400 group-hover:text-white' : 'text-slate-500 group-hover:text-blue-600'}`}>
                    <span>View Report</span>
                    <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center h-96 text-center animate-in fade-in zoom-in duration-300">
            <div className={`w-20 h-20 rounded-full mb-6 flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>
              <FiPieChart className="text-4xl opacity-50" />
            </div>
            <h3 className={`text-xl font-bold mb-2 ${theme.textPrimary}`}>Coming Soon</h3>
            <p className={`text-base ${theme.textSecondary} max-w-sm`}>
              The <span className="font-semibold text-blue-500">{tabs.find(t => t.id === activeTab)?.label}</span> module is currently under development.
            </p>
            <button
              onClick={() => setActiveTab('overview')}
              className="mt-6 text-sm text-blue-500 hover:text-blue-600 hover:underline"
            >
              Return to Dashboard
            </button>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen ${theme.mainBg} flex items-start animate-in fade-in duration-500`}>
      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-8 overflow-x-hidden w-full max-w-7xl mx-auto">
        <header className="mb-8 border-b border-gray-200 dark:border-slate-800 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {activeTab !== 'overview' && (
              <button
                onClick={() => setActiveTab('overview')}
                className={`
                        flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 shadow-sm
                        bg-blue-600 text-white hover:bg-blue-700 active:scale-95
                    `}
                title="Go Back to All Reports"
              >
                <FiArrowLeft className="w-5 h-5" />
                <span>Back</span>
              </button>
            )}
            <div>
              <h1 className={`text-2xl font-bold ${theme.headingText}`}>
                {activeTab === 'overview' ? 'Reports Overview' : tabs.find(t => t.id === activeTab)?.label}
              </h1>
              <p className={`text-sm ${theme.textSecondary} mt-1`}>
                {activeTab === 'overview'
                  ? 'Monitor performance metrics and generate detailed reports.'
                  : 'Real-time analysis and historical data.'}
              </p>
            </div>
          </div>

          {activeTab !== 'overview' && (
            <div className="hidden md:block">
              {/* Placeholder for future specific report actions if needed */}
            </div>
          )}
        </header>

        <div className="relative min-h-[500px]">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Reports;
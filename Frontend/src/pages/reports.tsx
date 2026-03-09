import React, { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiTrendingUp, FiLayers, FiDollarSign, FiArchive, FiPieChart, FiGrid, FiArrowRight } from 'react-icons/fi';
import SalesReports from './reports/SalesReports';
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
      color: 'bg-violet-500',
      gradient: 'from-violet-500 to-violet-600'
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
      case 'overview':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            {tabs.map((tab, index) => (
              <motion.div
                key={tab.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => setActiveTab(tab.id)}
                className={`group relative overflow-hidden rounded-2xl p-6 cursor-pointer border transition-all duration-300 hover:shadow-xl ${theme.cardBg} ${theme.borderColor}`}
              >
                <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${tab.gradient} opacity-10 rounded-bl-full group-hover:scale-110 transition-transform duration-500`} />

                <div className="relative z-10 flex flex-col h-full justify-between">
                  <div>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tab.gradient} flex items-center justify-center text-white text-2xl mb-4 shadow-lg`}>
                      <tab.icon />
                    </div>
                    <h3 className={`text-xl font-bold mb-2 ${theme.headingText}`}>{tab.label}</h3>
                    <p className={`text-sm ${theme.textSecondary}`}>{tab.description}</p>
                  </div>

                  <div className={`mt-6 flex items-center gap-2 text-sm font-semibold transition-colors duration-300 ${isDark ? 'text-gray-300 group-hover:text-white' : 'text-gray-600 group-hover:text-blue-600'}`}>
                    View Report <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );
      default:
        return (
          <div className="flex flex-col items-center justify-center h-96 text-center">
            <div className={`w-16 h-16 rounded-3xl mb-4 flex items-center justify-center ${isDark ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'}`}>
              <FiPieChart className="text-3xl opacity-50" />
            </div>
            <h3 className={`text-lg font-bold ${theme.textPrimary}`}>Coming Soon</h3>
            <p className={`text-sm ${theme.textSecondary}`}>The {tabs.find(t => t.id === activeTab)?.label} module is currently under development.</p>
          </div>
        );
    }
  };

  return (
    <div className={`min-h-screen ${theme.mainBg} flex items-start`}>
      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-8 overflow-x-hidden w-full">
        <div className="max-w-7xl mx-auto">
          <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className={`text-2xl font-bold flex items-center gap-2 ${theme.headingText}`}>
                {activeTab !== 'overview' && (
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors mr-2`}
                    title="Back to Overview"
                  >
                    <FiArrowRight className="w-5 h-5 text-blue-600 rotate-180" />
                  </button>
                )}
                {activeTab === 'overview' ? 'Reports Overview' : tabs.find(t => t.id === activeTab)?.label}
              </h1>
              <p className={`text-sm ${theme.textSecondary} mt-1 ml-1`}>
                {activeTab === 'overview'
                  ? 'Select a module below to view detailed reports.'
                  : 'Real-time data and historical performance metrics.'}
              </p>
            </div>

            {activeTab !== 'overview' && (
              <button
                onClick={() => setActiveTab('overview')}
                className="text-sm text-blue-600 hover:underline flex items-center gap-1"
              >
                <FiGrid /> Back to Overview
              </button>
            )}
          </header>

          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Reports;
import React, { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiTrendingUp, FiShoppingBag, FiUsers, FiBox, FiRefreshCw, FiActivity } from 'react-icons/fi';
import SalesReports from './SalesReports';
import SupplyReports from './SupplyReports_Premium';
import CustomerReports from './CustomerReports_Premium';
import InventoryReports from './InventoryReports';
import DemandDistributionReports from './DemandDistributionReports';
import MRSReport from './MRSReport';
import StockTransactionReport from './StockTransactionReport';

const ReportsDashboard: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [activeTab, setActiveTab] = useState<'sales' | 'supply' | 'customer' | 'inventory' | 'demand' | 'mrs' | 'stock_txn'>('sales');

    const tabs = [
        { id: 'sales',     label: 'Sales Reports',      icon: FiTrendingUp },
        { id: 'inventory', label: 'Inventory Control',   icon: FiBox },
        { id: 'stock_txn', label: 'Stock Transactions',  icon: FiActivity },
        { id: 'supply',    label: 'Supply Activity',     icon: FiShoppingBag },
        { id: 'customer',  label: 'Customer Activity',   icon: FiUsers },
        { id: 'demand',    label: 'Demand Planning',     icon: FiTrendingUp },
        { id: 'mrs',       label: 'MRS Report',          icon: FiRefreshCw },
    ];

    return (
        <div className={`min-h-screen ${theme.mainBg} transition-colors duration-500`}>
            {/* Header Section */}
            <div className={`sticky top-0 z-30 ${isDark ? 'bg-slate-900/80' : 'bg-white/80'} border-b ${theme.borderColor} backdrop-blur-xl shadow-sm`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between py-4 gap-4">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => navigate(-1)}
                                className={`p-2.5 rounded-xl ${isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-gray-100 hover:bg-gray-200 text-gray-600'} transition-all duration-300 hover:scale-110 active:scale-95 group shadow-sm`}
                                title="Go Back"
                            >
                                <FiArrowLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                            </button>
                            <div>
                                <h1 className={`text-2xl font-extrabold tracking-tight ${theme.textPrimary}`}>
                                    Reports <span className="text-blue-500">&</span> Analytics
                                </h1>
                                <p className={`text-xs font-medium ${theme.textSecondary} opacity-70`}>Insights and performance monitoring</p>
                            </div>
                        </div>

                        {/* Modern Segmented Tabs */}
                        <div className={`flex p-1 gap-1 rounded-2xl ${isDark ? 'bg-slate-800/50' : 'bg-gray-100/80'} border ${theme.borderColor} w-full md:w-auto overflow-x-auto no-scrollbar`}>
                            {tabs.map(tab => {
                                const Icon = tab.icon;
                                const isActive = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id as any)}
                                        className={`
                                            flex items-center justify-center gap-2 py-2 px-5 rounded-xl font-semibold text-sm transition-all duration-300 whitespace-nowrap
                                            ${isActive
                                                ? (isDark ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'bg-white text-blue-600 shadow-md')
                                                : (isDark ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50' : 'text-gray-500 hover:text-gray-700 hover:bg-white/50')}
                                        `}
                                    >
                                        <Icon size={18} className={isActive ? 'animate-pulse' : ''} />
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area with elegant transition */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div key={activeTab} className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
                    {activeTab === 'sales'     && <SalesReports />}
                    {activeTab === 'inventory'  && <InventoryReports />}
                    {activeTab === 'stock_txn'  && <StockTransactionReport />}
                    {activeTab === 'supply'     && <SupplyReports />}
                    {activeTab === 'customer'   && <CustomerReports />}
                    {activeTab === 'demand'     && <DemandDistributionReports />}
                    {activeTab === 'mrs'        && <MRSReport />}
                </div>
            </main>

            {/* Custom Styles for no-scrollbar */}
            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};

export default ReportsDashboard;



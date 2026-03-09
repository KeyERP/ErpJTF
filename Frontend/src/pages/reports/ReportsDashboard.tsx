
import React, { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiTrendingUp, FiShoppingBag, FiUsers } from 'react-icons/fi';
import SalesReports from './SalesReports';
import SupplyReports from './SupplyReports';
import CustomerReports from './CustomerReports';

const ReportsDashboard: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const navigate = useNavigate();
    const isDark = currentTheme === 'theme_dark_pro';

    const [activeTab, setActiveTab] = useState<'sales' | 'supply' | 'customer'>('sales');

    const tabs = [
        { id: 'sales', label: 'Sales Reports', icon: FiTrendingUp },
        { id: 'supply', label: 'Supply Activity', icon: FiShoppingBag },
        { id: 'customer', label: 'Customer Activity', icon: FiUsers },
    ];

    return (
        <div className={`min-h-screen ${theme.bg} transition-colors duration-300`}>
            {/* Header Section */}
            <div className={`sticky top-0 z-10 ${theme.bg} border-b ${theme.borderColor} shadow-sm backdrop-blur-md bg-opacity-90`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-4">
                            {/* Small Professional Back Button */}
                            <button
                                onClick={() => navigate(-1)}
                                className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
                                title="Go Back"
                            >
                                <FiArrowLeft size={20} />
                            </button>
                            <h1 className={`text-xl font-bold ${theme.textPrimary}`}>Reports & Analytics</h1>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="flex space-x-8 mt-2 overflow-x-auto pb-px">
                        {tabs.map(tab => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as any)}
                                    className={`
                                        flex items-center gap-2 pb-3 px-1 border-b-2 font-medium text-sm transition-all duration-200 whitespace-nowrap
                                        ${isActive
                                            ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-slate-400 dark:hover:text-slate-300 dark:hover:border-slate-700'}
                                    `}
                                >
                                    <Icon size={16} />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {activeTab === 'sales' && <SalesReports />}
                {activeTab === 'supply' && <SupplyReports />}
                {activeTab === 'customer' && <CustomerReports />}
            </div>
        </div>
    );
};

export default ReportsDashboard;

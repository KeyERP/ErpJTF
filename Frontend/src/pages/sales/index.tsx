import React from 'react';
import { Link } from 'react-router-dom';
import { FiHome, FiFileText, FiCreditCard, FiDollarSign, FiSettings, FiList, FiPlusSquare, FiRefreshCw } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';

const Sales: React.FC = () => {
    const { theme, currentTheme } = useTheme();

    const modules = [
        { name: 'Invoices', path: '/sales/invoices', icon: <FiFileText />, color: 'bg-blue-500' },
        { name: 'Create Invoice', path: '/sales/invoices/create', icon: <FiPlusSquare />, color: 'bg-blue-600' },
        { name: 'Delivery Orders', path: '/sales/delivery-orders/list', icon: <FiList />, color: 'bg-green-600' },
        { name: 'Balance Orders', path: '/sales/balance-orders', icon: <FiList />, color: 'bg-yellow-600' },
        { name: 'Material Returns', path: '/sales/material-returns', icon: <FiRefreshCw />, color: 'bg-red-500' },
        { name: 'Customer Payments', path: '/sales/customer-payments', icon: <FiDollarSign />, color: 'bg-green-500' },
        { name: 'Credit Notes', path: '/sales/credit-notes', icon: <FiCreditCard />, color: 'bg-orange-500' },
        { name: 'Credit Limit Logs', path: '/sales/credit-limits', icon: <FiList />, color: 'bg-indigo-500' },
        { name: 'Bill Types', path: '/sales/bill-types', icon: <FiSettings />, color: 'bg-purple-500' },
    ];

    const isDark = currentTheme === 'theme_dark_pro' || theme.mainBg.includes('slate-900');

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                        <FiFileText className="text-white text-2xl" />
                    </div>
                    <h2 className={`text-2xl font-bold ${theme.headingText}`}>Sales Management</h2>
                </div>
                <Link to="/dashboard" className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Back to Dashboard">
                    <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {modules.map((mod) => (
                    <Link
                        key={mod.name}
                        to={mod.path}
                        className={`group relative overflow-hidden p-6 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}
                    >
                        <div className={`absolute top-0 right-0 w-32 h-32 transform translate-x-8 -translate-y-8 rounded-full opacity-5 group-hover:opacity-10 transition-opacity ${mod.color}`} />

                        <div className="relative flex items-center gap-4">
                            <div className={`p-4 rounded-xl text-white shadow-lg ${mod.color} group-hover:scale-110 transition-transform duration-300`}>
                                {React.cloneElement(mod.icon as any, { size: 24 })}
                            </div>
                            <div>
                                <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>{mod.name}</h3>
                                <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>Manage {mod.name.toLowerCase()}</p>
                            </div>
                        </div>

                        <div className="mt-4 flex justify-end">
                            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${isDark ? 'bg-gray-800 text-gray-300 group-hover:bg-blue-900/30 group-hover:text-blue-400' : 'bg-gray-50 text-gray-600 group-hover:bg-blue-50 group-hover:text-blue-600'} transition-colors`}>
                                Access Module &rarr;
                            </span>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
};

export default Sales;

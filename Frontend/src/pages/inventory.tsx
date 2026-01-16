import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { Link } from 'react-router-dom';
import { FiHome, FiBox } from 'react-icons/fi';

const Inventory: React.FC = () => {
    const { theme } = useTheme();

    return (
        <div className={`min-h-screen p-6 ${theme.mainBg}`}>
            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-600 rounded-2xl flex items-center justify-center shadow-lg shadow-green-500/20">
                        <FiBox className="text-white text-2xl" />
                    </div>
                    <h2 className={`text-2xl font-bold ${theme.headingText}`}>Inventory Management</h2>
                </div>
                <Link
                    to="/dashboard"
                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    title="Back to Dashboard"
                >
                    <FiHome className={`w-6 h-6 ${theme.textSecondary}`} />
                </Link>
            </div>

            <div className={`flex flex-col items-center justify-center h-96 ${theme.cardBg} rounded-2xl border ${theme.borderColor}`}>
                <FiBox className={`w-16 h-16 ${theme.textSecondary} mb-4`} />
                <h3 className={`text-xl font-bold ${theme.textPrimary}`}>Inventory Module</h3>
                <p className={`${theme.textSecondary} mt-2`}>This module is currently under development.</p>
            </div>
        </div>
    );
};

export default Inventory;

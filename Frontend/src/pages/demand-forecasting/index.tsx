import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { FiTrendingUp, FiBarChart2, FiTarget, FiActivity } from 'react-icons/fi';

const DemandForecasting: React.FC = () => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: { y: 0, opacity: 1 }
    };

    return (
        <motion.div
            className={`p-6 space-y-6 min-h-screen ${theme.mainBg}`}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <div className="flex justify-between items-center">
                <div>
                    <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
                        Demand <span className="text-blue-600 dark:text-blue-400">Forecasting</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>AI-powered predictive analytics for market demand</p>
                </div>
            </div>

            <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className={`p-8 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-4`}>
                    <div className="p-4 bg-blue-500/10 rounded-full text-blue-500">
                        <FiTrendingUp className="text-4xl" />
                    </div>
                    <h3 className={`text-xl font-bold ${theme.textPrimary}`}>Predictive Modeling</h3>
                    <p className={`text-sm ${theme.textSecondary}`}>Generating forecasts based on historical sales data and market trends.</p>
                    <div className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-semibold opacity-50 cursor-not-allowed">
                        Coming Soon
                    </div>
                </div>

                <div className={`p-8 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-4`}>
                    <div className="p-4 bg-purple-500/10 rounded-full text-purple-500">
                        <FiTarget className="text-4xl" />
                    </div>
                    <h3 className={`text-xl font-bold ${theme.textPrimary}`}>Seasonal Analysis</h3>
                    <p className={`text-sm ${theme.textSecondary}`}>Identifying cyclical patterns and peak demand periods throughout the year.</p>
                    <div className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-semibold opacity-50 cursor-not-allowed">
                        Coming Soon
                    </div>
                </div>

                <div className={`p-8 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-4`}>
                    <div className="p-4 bg-emerald-500/10 rounded-full text-emerald-500">
                        <FiBarChart2 className="text-4xl" />
                    </div>
                    <h3 className={`text-xl font-bold ${theme.textPrimary}`}>Demand Planner</h3>
                    <p className={`text-sm ${theme.textSecondary}`}>Collaborative planning tools to align supply with forecasted demand.</p>
                    <div className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-semibold opacity-50 cursor-not-allowed">
                        Coming Soon
                    </div>
                </div>
            </motion.div>

            <motion.div variants={itemVariants} className={`p-12 rounded-2xl border border-dashed ${theme.borderColor} flex flex-col items-center justify-center text-center space-y-4`}>
                <FiActivity className={`text-6xl ${isDark ? 'text-gray-700' : 'text-gray-300'}`} />
                <h2 className={`text-2xl font-bold ${theme.textPrimary}`}>Module Under Development</h2>
                <p className={`max-w-md ${theme.textSecondary}`}>
                    We are currently integrating advanced machine learning models to provide highly accurate demand predictions. This module will be available in the next major update.
                </p>
            </motion.div>
        </motion.div>
    );
};

export default DemandForecasting;

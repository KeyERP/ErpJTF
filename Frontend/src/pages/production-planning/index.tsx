import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { FiSettings, FiLayers, FiTruck, FiBox } from 'react-icons/fi';

const ProductionPlanning: React.FC = () => {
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
                        Production <span className="text-blue-600 dark:text-blue-400">& Planning</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>Streamline your manufacturing and resources</p>
                </div>
            </div>

            <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className={`p-6 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-3`}>
                    <div className="p-3 bg-blue-500/10 rounded-full text-blue-500">
                        <FiSettings className="text-3xl" />
                    </div>
                    <h3 className={`font-bold ${theme.textPrimary}`}>MPS</h3>
                    <p className={`text-xs ${theme.textSecondary}`}>Master Production Schedule for core products.</p>
                </div>

                <div className={`p-6 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-3`}>
                    <div className="p-3 bg-orange-500/10 rounded-full text-orange-500">
                        <FiLayers className="text-3xl" />
                    </div>
                    <h3 className={`font-bold ${theme.textPrimary}`}>MRP</h3>
                    <p className={`text-xs ${theme.textSecondary}`}>Material Requirements Planning and procurement.</p>
                </div>

                <div className={`p-6 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-3`}>
                    <div className="p-3 bg-indigo-500/10 rounded-full text-indigo-500">
                        <FiTruck className="text-3xl" />
                    </div>
                    <h3 className={`font-bold ${theme.textPrimary}`}>Supply Chain</h3>
                    <p className={`text-xs ${theme.textSecondary}`}>End-to-end supply chain synchronization.</p>
                </div>

                <div className={`p-6 rounded-2xl border ${theme.borderColor} ${theme.cardBg} flex flex-col items-center justify-center text-center space-y-3`}>
                    <div className="p-3 bg-rose-500/10 rounded-full text-rose-500">
                        <FiBox className="text-3xl" />
                    </div>
                    <h3 className={`font-bold ${theme.textPrimary}`}>Inventory Link</h3>
                    <p className={`text-xs ${theme.textSecondary}`}>Real-time production-to-inventory tracking.</p>
                </div>
            </motion.div>

            <motion.div variants={itemVariants} className={`p-16 rounded-3xl bg-gradient-to-br ${isDark ? 'from-slate-800 to-slate-900' : 'from-blue-50 to-indigo-50'} border ${theme.borderColor} relative overflow-hidden`}>
                <div className="relative z-10 flex flex-col items-center text-center max-w-2xl mx-auto space-y-6">
                    <div className="flex gap-4">
                        <div className="animate-bounce p-3 bg-white dark:bg-slate-700 rounded-2xl shadow-lg">🚀</div>
                    </div>
                    <h2 className={`text-4xl font-black ${theme.headingText}`}>Advanced Production Core</h2>
                    <p className={`text-lg ${theme.textSecondary}`}>
                        We are building a world-class production planning system featuring real-time resource allocation, automated scheduling, and deep integration with your inventory and sales modules.
                    </p>
                    <div className="flex gap-4">
                        <span className="px-6 py-2 bg-blue-600 text-white rounded-full font-bold shadow-xl shadow-blue-500/30">Coming Summer 2026</span>
                    </div>
                </div>

                {/* Abstract background shapes */}
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
                <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl"></div>
            </motion.div>
        </motion.div>
    );
};

export default ProductionPlanning;


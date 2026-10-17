import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { FiSettings, FiLayers, FiTruck, FiBox, FiArrowRight, FiPlusCircle } from 'react-icons/fi';

const ProductionPlanning: React.FC = () => {
    const { theme } = useTheme();
    const navigate = useNavigate();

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

    const modules = [
        {
            title: '1. Demand Forecast',
            desc: 'Create forecast entry for producing Coil pipes & manage entries.',
            route: '/demand-forecasting/entry',
            createRoute: '/demand-forecasting/entry/new',
            btnText: 'Forecast Entries',
            color: 'from-amber-500 to-orange-500'
        },
        {
            title: '2. Material Request / PO',
            desc: 'Select raw materials for Coil pipe production or issue procurement.',
            route: '/production/material-requests',
            createRoute: '/production/material-requests/create',
            btnText: 'Material Requests',
            color: 'from-blue-500 to-indigo-500'
        },
        {
            title: '3. Job Order',
            desc: 'Record input stock items & schedules before production plant run.',
            route: '/production/job-orders',
            createRoute: '/production/job-orders/create',
            btnText: 'Job Orders',
            color: 'from-indigo-500 to-purple-500'
        },
        {
            title: '4. Internal Issue (IID)',
            desc: 'Issue raw materials from warehouse to factory or production site.',
            route: '/production/internal-issues',
            createRoute: '/production/internal-issues/create',
            btnText: 'Internal Issues',
            color: 'from-rose-500 to-pink-500'
        },
        {
            title: '5. Finished Goods GRN',
            desc: 'Receive completed Coil pipes into warehouse stock after production.',
            route: '/production/fgrn',
            createRoute: '/production/fgrn/create',
            btnText: 'Finished Goods GRN',
            color: 'from-emerald-500 to-teal-500'
        },
        {
            title: '6. Scrap & Damaged Goods',
            desc: 'Log slitting side trim scraps, production floor scraps, and damaged finished goods by JO and batch.',
            route: '/production/scrap-damaged',
            createRoute: '/production/scrap-damaged',
            btnText: 'Scrap & Damaged Goods',
            color: 'from-amber-500 to-rose-600'
        },
        {
            title: '7. Traceability Audit',
            desc: 'End-to-end bidirectional audit: Raw Coil GRN ➔ Slitting ➔ IID ➔ Job Order ➔ FGRN ➔ Customer Dispatch.',
            route: '/reports?tab=production&subtab=traceability',
            createRoute: '/reports?tab=production&subtab=traceability',
            btnText: 'Traceability Audit',
            color: 'from-cyan-500 to-blue-600'
        }
    ];

    return (
        <motion.div
            className={`p-6 space-y-8 min-h-screen ${theme.mainBg}`}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <div className="flex justify-between items-center">
                <div>
                    <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
                        Production <span className="text-blue-600 dark:text-blue-400">& Planning Module</span>
                    </h1>
                    <p className={`text-sm ${theme.textSecondary} mt-1`}>
                        Complete document flow: Demand Forecast ➔ Material Request / PO ➔ Internal Issue ➔ Job Order ➔ Finished Goods GRN ➔ Scraps Tracking ➔ Traceability Audit
                    </p>
                </div>
            </div>

            {/* Module Overview Cards */}
            <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {modules.map((mod, i) => (
                    <div 
                        key={i} 
                        className={`p-6 rounded-3xl border ${theme.borderColor} ${theme.cardBg} flex flex-col justify-between space-y-4 hover:shadow-xl transition-all group`}
                    >
                        <div>
                            <div className={`w-10 h-10 rounded-2xl bg-gradient-to-tr ${mod.color} text-white flex items-center justify-center font-black text-sm mb-3 shadow-md`}>
                                {i + 1}
                            </div>
                            <h3 className={`font-bold text-lg ${theme.textPrimary}`}>{mod.title}</h3>
                            <p className={`text-xs ${theme.textSecondary} mt-2 leading-relaxed`}>{mod.desc}</p>
                        </div>

                        <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-2">
                            <button
                                onClick={() => navigate(mod.route)}
                                className="w-full flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                            >
                                <span>{mod.btnText}</span>
                                <FiArrowRight />
                            </button>
                            <button
                                onClick={() => navigate(mod.createRoute)}
                                className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white transition-colors"
                            >
                                <FiPlusCircle /> Create New
                            </button>
                        </div>
                    </div>
                ))}
            </motion.div>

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
        </motion.div>
    );
};

export default ProductionPlanning;

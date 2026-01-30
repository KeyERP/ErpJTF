// src/components/layout/ThemeToggle.tsx
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { FiSun, FiMoon } from 'react-icons/fi';

const ThemeToggle: React.FC = () => {
    const { currentTheme, toggleTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    return (
        <div
            className={`relative w-16 h-8 rounded-full cursor-pointer p-1 transition-colors duration-500 ease-in-out ${isDark ? 'bg-slate-700 ring-1 ring-slate-600' : 'bg-slate-200 ring-1 ring-slate-300'
                }`}
            onClick={toggleTheme}
            role="button"
            aria-label="Toggle Theme"
        >
            {/* Sliding Thumb with Icon Inside */}
            <motion.div
                layout
                className="h-6 w-6 bg-white rounded-full shadow-md z-20 relative flex items-center justify-center overflow-hidden"
                initial={false}
                animate={{
                    x: isDark ? 32 : 0,
                    rotate: isDark ? 360 : 0
                }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
                <AnimatePresence mode="wait" initial={false}>
                    {isDark ? (
                        <motion.div
                            key="moon"
                            initial={{ scale: 0, opacity: 0, rotate: 90 }}
                            animate={{ scale: 1, opacity: 1, rotate: 0 }}
                            exit={{ scale: 0, opacity: 0, rotate: -90 }}
                            transition={{ duration: 0.2 }}
                        >
                            <FiMoon className="text-blue-500 text-xs" />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="sun"
                            initial={{ scale: 0, opacity: 0, rotate: -90 }}
                            animate={{ scale: 1, opacity: 1, rotate: 0 }}
                            exit={{ scale: 0, opacity: 0, rotate: 90 }}
                            transition={{ duration: 0.2 }}
                        >
                            <FiSun className="text-amber-500 text-xs" />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default ThemeToggle;

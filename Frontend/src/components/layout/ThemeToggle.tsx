// src/components/layout/ThemeToggle.tsx
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { FiSun, FiMoon } from 'react-icons/fi';

const ThemeToggle: React.FC = () => {
    const { currentTheme, toggleTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    return (
        <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={toggleTheme}
            className={`relative p-3 rounded-xl flex items-center justify-center transition-all duration-500 overflow-hidden
        ${isDark
                    ? 'bg-gray-800/80 text-blue-400 border border-gray-700/50 shadow-[0_0_20px_rgba(59,130,246,0.15)]'
                    : 'bg-white/80 text-amber-500 border border-gray-200/50 shadow-[0_4px_12px_rgba(0,0,0,0.08)]'
                } backdrop-blur-md group`}
            aria-label="Toggle theme"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
            <div className="relative w-6 h-6 flex items-center justify-center z-10">
                <AnimatePresence mode="wait">
                    {isDark ? (
                        <motion.div
                            key="moon"
                            initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                            exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                            transition={{ duration: 0.3, ease: "anticipate" }}
                        >
                            <FiMoon className="w-5 h-5" />
                        </motion.div>
                    ) : (
                        <motion.div
                            key="sun"
                            initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                            exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                            transition={{ duration: 0.3, ease: "anticipate" }}
                        >
                            <FiSun className="w-5 h-5" />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Subtle background glow effect */}
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none
        ${isDark
                    ? 'bg-gradient-to-br from-blue-500/10 to-purple-500/10'
                    : 'bg-gradient-to-br from-amber-500/10 to-orange-500/10'
                }
      `} />
        </motion.button>
    );
};

export default ThemeToggle;

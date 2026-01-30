// src/components/layout/ThemeToggle.tsx
import React from 'react';
import { motion } from 'framer-motion';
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
            {/* Track Icons */}
            <div className="absolute inset-0 flex justify-between items-center px-2 text-xs">
                <FiSun className={`z-10 transition-colors duration-300 ${isDark ? 'text-slate-500' : 'text-amber-500'}`} />
                <FiMoon className={`z-10 transition-colors duration-300 ${isDark ? 'text-blue-400' : 'text-slate-400'}`} />
            </div>

            {/* Sliding Thumb */}
            <motion.div
                layout
                className="w-6 h-6 bg-white rounded-full shadow-md z-20 relative flex items-center justify-center"
                initial={false}
                animate={{ x: isDark ? 32 : 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
                {/* Thumb Icon (Optional, maybe just a clean dot or distinct color ring) */}
                <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${isDark ? 'bg-blue-500' : 'bg-amber-500'}`} />
            </motion.div>
        </div>
    );
};

export default ThemeToggle;

import React, { useState, useRef, useEffect } from 'react';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useTheme } from '../../contexts/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';
import { FiGlobe, FiChevronDown, FiSearch, FiCheck } from 'react-icons/fi';

interface CurrencyDevSwitcherProps {
  compact?: boolean;
}

const CurrencyDevSwitcher: React.FC<CurrencyDevSwitcherProps> = ({ compact = false }) => {
  const { currency, setCurrency, supportedCurrencies } = useCurrency();
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currencyList = Object.values(supportedCurrencies);

  const filteredCurrencies = currencyList.filter((c) =>
    c.code.toLowerCase().includes(search.toLowerCase()) ||
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.symbol.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all duration-200 shadow-sm ${
          isDark
            ? 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-700 text-slate-200'
            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
        }`}
        title="Development Currency Switcher"
      >
        <span className="text-base leading-none">{currency.flag}</span>
        <span className="font-bold tracking-wide">{currency.code}</span>
        {!compact && (
          <span className="opacity-75 font-normal hidden sm:inline">
            ({currency.symbol})
          </span>
        )}
        <FiChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className={`absolute right-0 mt-2 w-72 rounded-2xl shadow-2xl border z-50 overflow-hidden backdrop-blur-xl ${
              isDark
                ? 'bg-slate-900/95 border-slate-700/80 text-slate-100'
                : 'bg-white/95 border-slate-200 text-slate-800'
            }`}
          >
            {/* Header / Search */}
            <div className={`p-3 border-b ${isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50'}`}>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[10px] uppercase font-black tracking-wider opacity-60 flex items-center gap-1.5">
                  <FiGlobe className="w-3 h-3 text-blue-500" /> Base Currency Config (25)
                </span>
              </div>
              <div className="relative">
                <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
                <input
                  type="text"
                  placeholder="Search currency..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border outline-none transition-all ${
                    isDark
                      ? 'bg-slate-900 border-slate-700 text-slate-100 focus:border-blue-500'
                      : 'bg-white border-slate-200 text-slate-800 focus:border-blue-500'
                  }`}
                  autoFocus
                />
              </div>
            </div>

            {/* Currency List */}
            <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
              {filteredCurrencies.length === 0 ? (
                <div className="p-4 text-center text-xs opacity-50">No currency found</div>
              ) : (
                filteredCurrencies.map((item) => {
                  const isSelected = item.code === currency.code;
                  return (
                    <button
                      key={item.code}
                      onClick={() => {
                        setCurrency(item.code);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                        isSelected
                          ? isDark
                            ? 'bg-blue-600/20 text-blue-400 font-bold'
                            : 'bg-blue-50 text-blue-600 font-bold'
                          : isDark
                          ? 'hover:bg-slate-800/80 text-slate-300'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate pr-2">
                        <span className="text-base leading-none">{item.flag}</span>
                        <div className="text-left truncate">
                          <span className="font-bold">{item.code}</span>
                          <span className="opacity-70 ml-1.5 font-normal truncate">
                            - {item.name} ({item.symbol})
                          </span>
                        </div>
                      </div>
                      {isSelected && <FiCheck className="w-4 h-4 text-blue-500 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer info */}
            <div className={`px-3 py-2 border-t text-[10px] text-center font-medium opacity-60 ${
              isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50'
            }`}>
              Clicking updates all financial views real-time
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CurrencyDevSwitcher;

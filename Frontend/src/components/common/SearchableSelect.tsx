import React, { useState, useEffect, useRef, useMemo } from 'react';
import { FiSearch, FiChevronDown, FiX, FiCheck, FiPlus } from 'react-icons/fi';

export interface SelectOption {
    value: string | number;
    label: string;
    subLabel?: string;
    details?: string;
    disabled?: boolean;
    data?: any;
}

export interface SearchableSelectProps {
    options: SelectOption[];
    value: string | number | null | undefined;
    onChange: (value: any, option?: SelectOption) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    disabled?: boolean;
    required?: boolean;
    className?: string;
    isDark?: boolean;
    id?: string;
    name?: string;
    noOptionsText?: string;
    clearable?: boolean;
    small?: boolean;
    allowCustom?: boolean;
    customLabel?: string;
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
    options = [],
    value,
    onChange,
    placeholder = "Select an option...",
    searchPlaceholder = "Type to search...",
    disabled = false,
    required = false,
    className = "",
    isDark = false,
    id,
    name,
    noOptionsText = "No matching options found",
    clearable = true,
    small = false,
    allowCustom = false,
    customLabel,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [highlightedIndex, setHighlightedIndex] = useState(0);

    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    // Find selected option
    const selectedOption = useMemo(() => {
        if (value === undefined || value === null || value === "") return null;
        const found = options.find(opt => String(opt.value) === String(value));
        if (found) return found;
        if (allowCustom) {
            return {
                value,
                label: customLabel || String(value),
                subLabel: 'Custom'
            };
        }
        return null;
    }, [options, value, allowCustom, customLabel]);

    // Filter options based on search query
    const filteredOptions = useMemo(() => {
        if (!searchTerm.trim()) return options;
        const term = searchTerm.toLowerCase().trim();
        return options.filter(opt => {
            const labelMatch = opt.label?.toLowerCase().includes(term);
            const subLabelMatch = opt.subLabel?.toLowerCase().includes(term);
            const detailsMatch = opt.details?.toLowerCase().includes(term);
            const valueMatch = String(opt.value).toLowerCase().includes(term);
            return labelMatch || subLabelMatch || detailsMatch || valueMatch;
        });
    }, [options, searchTerm]);

    // Limit rendered items for performance (max 80)
    const MAX_VISIBLE_ITEMS = 80;
    const visibleOptions = useMemo(() => {
        return filteredOptions.slice(0, MAX_VISIBLE_ITEMS);
    }, [filteredOptions]);

    // Reset search & focus on open
    useEffect(() => {
        if (isOpen) {
            setSearchTerm("");
            setHighlightedIndex(0);
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 50);
        }
    }, [isOpen]);

    // Handle click outside to close dropdown
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Handle Keyboard Navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (disabled) return;

        if (!isOpen) {
            if (e.key === "Enter" || e.key === "ArrowDown" || e.key === " ") {
                e.preventDefault();
                setIsOpen(true);
            }
            return;
        }

        if (e.key === "Escape") {
            e.preventDefault();
            setIsOpen(false);
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightedIndex(prev => (prev < visibleOptions.length - 1 ? prev + 1 : 0));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightedIndex(prev => (prev > 0 ? prev - 1 : visibleOptions.length - 1));
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (visibleOptions[highlightedIndex] && !visibleOptions[highlightedIndex].disabled) {
                handleSelect(visibleOptions[highlightedIndex]);
            } else if (allowCustom && searchTerm.trim()) {
                handleSelect({
                    value: searchTerm.trim(),
                    label: searchTerm.trim(),
                    subLabel: 'Custom',
                    data: { isCustom: true }
                });
            }
        }
    };

    // Scroll highlighted item into view
    useEffect(() => {
        if (isOpen && listRef.current) {
            const highlightedElement = listRef.current.children[highlightedIndex] as HTMLElement;
            if (highlightedElement) {
                highlightedElement.scrollIntoView({ block: 'nearest' });
            }
        }
    }, [highlightedIndex, isOpen]);

    const handleSelect = (option: SelectOption) => {
        onChange(option.value, option);
        setIsOpen(false);
        setSearchTerm("");
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange("", undefined);
    };

    return (
        <div 
            ref={containerRef} 
            className={`relative w-full ${className}`}
            onKeyDown={handleKeyDown}
        >
            {/* Hidden Input for HTML Form compatibility */}
            <input 
                type="hidden" 
                id={id} 
                name={name} 
                value={value === undefined || value === null ? "" : String(value)} 
                required={required && (!value && value !== 0)}
            />

            {/* Trigger Button */}
            <div
                tabIndex={disabled ? -1 : 0}
                onClick={() => !disabled && setIsOpen(!isOpen)}
                title={selectedOption ? (selectedOption.subLabel ? `${selectedOption.label} (${selectedOption.subLabel})` : selectedOption.label) : undefined}
                className={`
                    w-full flex items-center justify-between cursor-pointer rounded-xl border transition-all duration-150 outline-none
                    ${small ? 'p-2 text-sm' : 'p-3 text-base'}
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-500 focus:ring-2 focus:ring-blue-500/50'}
                    ${isDark 
                        ? 'bg-slate-800 border-slate-700 text-white placeholder-slate-400' 
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'}
                    ${isOpen ? 'ring-2 ring-blue-500/50 border-blue-500' : ''}
                `}
            >
                <div 
                    className="flex items-center gap-2 overflow-hidden truncate"
                    title={selectedOption ? (selectedOption.subLabel ? `${selectedOption.label} (${selectedOption.subLabel})` : selectedOption.label) : undefined}
                >
                    {selectedOption ? (
                        <div className="truncate flex items-center gap-2">
                            <span 
                                className="font-medium text-base truncate"
                                title={selectedOption.label}
                            >
                                {selectedOption.label}
                            </span>
                            {selectedOption.subLabel && (
                                <span className={`text-xs px-2 py-0.5 rounded ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-gray-100 text-gray-600'} font-normal truncate`}>
                                    {selectedOption.subLabel}
                                </span>
                            )}
                        </div>
                    ) : (
                        <span className={isDark ? 'text-slate-400' : 'text-gray-400'}>{placeholder}</span>
                    )}
                </div>

                <div className="flex items-center gap-1.5 ml-2 shrink-0">
                    {clearable && selectedOption && !disabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className={`p-1 rounded-full hover:bg-gray-200 dark:hover:bg-slate-700 ${isDark ? 'text-slate-400 hover:text-white' : 'text-gray-400 hover:text-gray-700'} transition-colors`}
                            title="Clear selection"
                        >
                            <FiX size={small ? 14 : 16} />
                        </button>
                    )}
                    <FiChevronDown 
                        size={small ? 14 : 16} 
                        className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-500' : isDark ? 'text-slate-400' : 'text-gray-400'}`} 
                    />
                </div>
            </div>

            {/* Popover Menu */}
            {isOpen && (
                <div 
                    className={`
                        absolute left-0 right-0 z-50 mt-1 rounded-xl shadow-2xl border overflow-hidden transition-all animate-in fade-in slide-in-from-top-2 duration-150
                        ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-gray-200 text-gray-900'}
                    `}
                    style={{ minWidth: '280px' }}
                >
                    {/* Live Search Input Box */}
                    <div className={`p-3 border-b flex items-center gap-2.5 ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-100 bg-gray-50/90'}`}>
                        <FiSearch className={`shrink-0 ${isDark ? 'text-slate-400' : 'text-gray-400'}`} size={18} />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setHighlightedIndex(0);
                            }}
                            placeholder={searchPlaceholder}
                            className={`w-full text-base font-medium outline-none bg-transparent ${isDark ? 'text-white placeholder-slate-500' : 'text-gray-900 placeholder-gray-400'}`}
                            onClick={(e) => e.stopPropagation()}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm("")}
                                className={`text-sm p-1 rounded-full ${isDark ? 'text-slate-400 hover:text-white' : 'text-gray-400 hover:text-gray-700'}`}
                            >
                                <FiX size={16} />
                            </button>
                        )}
                    </div>

                    {/* Options List */}
                    <div 
                        ref={listRef}
                        className="max-h-72 overflow-y-auto divide-y divide-gray-100/10 custom-scrollbar"
                    >
                        {/* Custom Option when typing */}
                        {allowCustom && searchTerm.trim() && !options.some(opt => opt.label?.toLowerCase() === searchTerm.toLowerCase().trim()) && (
                            <div
                                onClick={() => handleSelect({
                                    value: searchTerm.trim(),
                                    label: searchTerm.trim(),
                                    subLabel: 'Custom',
                                    data: { isCustom: true }
                                })}
                                className={`
                                    p-3 flex items-center justify-between cursor-pointer transition-colors text-base border-b
                                    ${isDark 
                                        ? 'bg-blue-950/40 border-slate-800 hover:bg-blue-900/50 text-blue-400 font-semibold' 
                                        : 'bg-blue-50/80 border-blue-100 hover:bg-blue-100 text-blue-600 font-semibold'}
                                `}
                            >
                                <div className="flex items-center gap-2 overflow-hidden truncate">
                                    <FiPlus className="shrink-0 text-lg" />
                                    <span className="truncate">Use custom: "{searchTerm.trim()}"</span>
                                </div>
                                <span className="text-xs px-2 py-0.5 rounded font-mono shrink-0 bg-blue-500/20 text-blue-600 dark:text-blue-300 font-normal">
                                    Press Enter
                                </span>
                            </div>
                        )}

                        {visibleOptions.length === 0 ? (
                            (!allowCustom || !searchTerm.trim()) && (
                                <div className={`p-4 text-center text-sm ${isDark ? 'text-slate-500' : 'text-gray-400'}`}>
                                    {noOptionsText}
                                </div>
                            )
                        ) : (
                            visibleOptions.map((opt, idx) => {
                                const isSelected = String(opt.value) === String(value);
                                const isHighlighted = idx === highlightedIndex;

                                return (
                                    <div
                                        key={`${opt.value}-${idx}`}
                                        onClick={() => !opt.disabled && handleSelect(opt)}
                                        onMouseEnter={() => setHighlightedIndex(idx)}
                                        title={opt.label + (opt.subLabel ? ` (${opt.subLabel})` : '') + (opt.details ? ` - ${opt.details}` : '')}
                                        className={`
                                            p-3 flex items-center justify-between cursor-pointer transition-colors text-base
                                            ${opt.disabled ? 'opacity-40 cursor-not-allowed' : ''}
                                            ${isSelected 
                                                ? (isDark ? 'bg-blue-600/30 text-blue-400 font-semibold' : 'bg-blue-50 text-blue-600 font-semibold')
                                                : isHighlighted
                                                    ? (isDark ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-900')
                                                    : ''}
                                        `}
                                    >
                                        <div className="flex flex-col gap-1 overflow-hidden pr-2">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate text-base font-semibold">{opt.label}</span>
                                                {opt.subLabel && (
                                                    <span className={`px-2 py-0.5 text-xs rounded font-mono font-medium shrink-0 ${isDark ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-gray-200 text-gray-700'}`}>
                                                        {opt.subLabel}
                                                    </span>
                                                )}
                                            </div>
                                            {opt.details && (
                                                <span className={`text-xs font-medium truncate ${isDark ? 'text-slate-400' : 'text-gray-500'}`}>
                                                    {opt.details}
                                                </span>
                                            )}
                                        </div>

                                        {isSelected && (
                                            <FiCheck className="shrink-0 text-blue-500 ml-2" size={18} />
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Result Footer Indicator if dataset exceeds visible limit */}
                    {filteredOptions.length > MAX_VISIBLE_ITEMS && (
                        <div className={`px-3 py-2 text-xs font-semibold border-t text-center ${isDark ? 'border-slate-800 bg-slate-900 text-slate-400' : 'border-gray-100 bg-gray-50 text-gray-500'}`}>
                            Showing 80 of {filteredOptions.length} results. Type to refine search.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default SearchableSelect;

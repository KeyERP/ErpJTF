import { useState, useEffect } from "react";
import { FiX } from "react-icons/fi";
import { useTheme } from "../../../contexts/ThemeContext";

interface Column {
    id: string;
    label: string;
    type?: "string" | "number" | "date" | "boolean" | "enum" | "email" | "document";
    enumValues?: string[];
    options?: { label: string; value: any }[];
    required?: boolean;
    min?: number;
    max?: number;
    disabled?: boolean;
    readOnly?: boolean;
    defaultValue?: any;
    onValueChange?: (value: any, currentFormData: Record<string, any>) => Record<string, any>;
}

interface DynamicFormProps {
    columns: Column[];
    onClose: () => void;
    onSubmit: (data: Record<string, any>) => void;
    initialData?: Record<string, any> | null;
}

export default function SalesDynamicForm({ columns, onClose, onSubmit, initialData }: DynamicFormProps) {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [formData, setFormData] = useState<Record<string, any>>(() => {
        if (initialData) return initialData;
        const defaults: Record<string, any> = {};
        columns.forEach(col => {
            if (col.defaultValue !== undefined) {
                defaults[col.id] = col.defaultValue;
            }
        });
        return defaults;
    });
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (initialData) {
            setFormData(initialData);
        } else {
            const defaults: Record<string, any> = {};
            columns.forEach(col => {
                if (col.defaultValue !== undefined) {
                    defaults[col.id] = col.defaultValue;
                }
            });
            setFormData(defaults);
        }
    }, [initialData, columns]);

    const handleChange = (id: string, value: any) => {
        let updated = { ...formData, [id]: value };
        const col = columns.find(c => c.id === id);
        if (col && typeof col.onValueChange === 'function') {
            updated = col.onValueChange(value, updated);
        }
        setFormData(updated);

        // Clear error for this field when user starts typing
        if (errors[id]) {
            setErrors(prev => {
                const next = { ...prev };
                delete next[id];
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors: Record<string, string> = {};
        columns.forEach((col) => {
            const value = formData[col.id];

            // Required Check
            if (col.required && (value === undefined || value === null || value === "")) {
                newErrors[col.id] = `${col.label} is required`;
                return;
            }

            // Email Validation
            if (col.type === "email" && value !== undefined && value !== "") {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    newErrors[col.id] = `${col.label} must be a valid email address (missing @ or domain)`;
                }
            }

            // Numeric Validations
            if (col.type === "number" && value !== undefined && value !== "") {
                const num = Number(value);
                if (isNaN(num)) {
                    newErrors[col.id] = `${col.label} must be a number (integer)`;
                } else {
                    if (col.min !== undefined && num < col.min) {
                        newErrors[col.id] = `${col.label} must be at least ${col.min}`;
                    }
                    if (col.max !== undefined && num > col.max) {
                        newErrors[col.id] = `${col.label} must be at most ${col.max}`;
                    }
                }
            }
        });
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;
        onSubmit(formData);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            <div className={`rounded-xl shadow-2xl w-full max-w-md overflow-hidden border ${isDark ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>

                {/* Header */}
                <div className={`flex justify-between items-center px-6 py-4 border-b ${isDark ? 'border-gray-800 bg-gray-950' : 'border-gray-200 bg-gray-50'}`}>
                    <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>{initialData ? 'Edit Sales Entry' : 'Add New Sales Entry'}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        title="Close"
                        className={`transition-colors ${isDark ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        <FiX size={24} />
                    </button>
                </div>

                {/* Form Body */}
                <div className="p-6 max-h-[80vh] overflow-y-auto space-y-4 custom-scrollbar">
                    {columns.map((col, index) => (
                        <div key={col.id} className="flex flex-col gap-1">
                            <label htmlFor={`${col.id}-${index}`} className={`text-sm font-medium ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                                {col.label} {col.required && <span className="text-red-500">*</span>}
                            </label>

                            {/* Text / Number / Date */}
                            {!col.options && (!col.type || col.type === "string" || col.type === "number" || col.type === "date" || col.type === "email") && (
                                <input
                                    id={`${col.id}-${index}`}
                                    name={col.id}
                                    type={col.type === "number" ? "number" : col.type === "date" ? "date" : col.type === "email" ? "email" : "text"}
                                    placeholder={`Enter ${col.label}`}
                                    value={formData[col.id] !== undefined && formData[col.id] !== null ? formData[col.id] : ""}
                                    onChange={(e) => handleChange(col.id, e.target.value)}
                                    disabled={col.disabled}
                                    readOnly={col.readOnly}
                                    className={`border rounded-lg p-2 text-sm transition-all outline-none focus:ring-2
                                        ${col.disabled || col.readOnly ? (isDark ? 'bg-gray-800/60 opacity-80 cursor-not-allowed text-gray-300' : 'bg-gray-100 opacity-80 cursor-not-allowed text-gray-700') : (isDark ? 'bg-gray-800 placeholder-gray-500' : 'bg-white placeholder-gray-400')}
                                        ${theme.textPrimary}
                                        ${errors[col.id]
                                            ? "border-red-500 focus:ring-red-200"
                                            : isDark ? "border-gray-700 focus:ring-blue-500/50" : "border-gray-300 focus:ring-blue-500/20"
                                        }`}
                                    aria-label={col.label}
                                />
                            )}

                            {/* Boolean */}
                            {col.type === "boolean" && (
                                <select
                                    id={`${col.id}-${index}`}
                                    disabled={col.disabled}
                                    value={
                                        formData[col.id] === true || formData[col.id] === 1 || formData[col.id] === '1' || String(formData[col.id]).toLowerCase() === 'true'
                                            ? 'true'
                                            : formData[col.id] === false || formData[col.id] === 0 || formData[col.id] === '0' || String(formData[col.id]).toLowerCase() === 'false'
                                            ? 'false'
                                            : ''
                                    }
                                    onChange={(e) => handleChange(col.id, e.target.value === "" ? null : e.target.value === 'true' ? 1 : 0)}
                                    className={`border rounded-lg p-2 text-sm transition-all outline-none focus:ring-2
                    ${isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}
                    ${col.disabled ? 'opacity-70 cursor-not-allowed' : ''}
                    ${errors[col.id]
                                            ? "border-red-500 focus:ring-red-200"
                                            : isDark ? "border-gray-700 focus:ring-blue-500/50" : "border-gray-300 focus:ring-blue-500/20"
                                        }`}
                                    aria-label={col.label}
                                >
                                    <option value="">Select {col.label}</option>
                                    <option value="true">True</option>
                                    <option value="false">False</option>
                                </select>
                            )}

                            {/* Enum / Options */}
                            {(col.type === "enum" || !!col.options) && (
                                <select
                                    id={`${col.id}-${index}`}
                                    name={col.id}
                                    disabled={col.disabled}
                                    value={formData[col.id] || ""}
                                    onChange={(e) => handleChange(col.id, e.target.value)}
                                    className={`border rounded-lg p-2 text-sm transition-all outline-none focus:ring-2
                    ${isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}
                    ${col.disabled ? 'opacity-70 cursor-not-allowed' : ''}
                    ${errors[col.id]
                                            ? "border-red-500 focus:ring-red-200"
                                            : isDark ? "border-gray-700 focus:ring-blue-500/50" : "border-gray-300 focus:ring-blue-500/20"
                                        }`}
                                    aria-label={col.label}
                                >
                                    <option value="">Select {col.label}</option>
                                    {col.options ? (
                                        col.options.map((opt) => (
                                            <option key={String(opt.value)} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))
                                    ) : (
                                        col.enumValues?.map((v) => (
                                            <option key={v} value={v}>{v}</option>
                                        ))
                                    )}
                                </select>
                            )}

                            {/* Error Message */}
                            {errors[col.id] && (
                                <p className="text-red-500 text-[11px] mt-0.5 ml-1 font-medium animate-in fade-in slide-in-from-top-1">{errors[col.id]}</p>
                            )}
                        </div>
                    ))}
                </div>

                {/* Action Buttons */}
                <div className={`flex justify-end gap-3 px-6 py-4 border-t ${isDark ? 'border-gray-800 bg-gray-950' : 'border-gray-200 bg-gray-50'}`}>
                    <button
                        type="button"
                        className={`px-4 py-2 border rounded-lg transition-colors ${isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-700 hover:bg-gray-100'}`}
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className={`px-4 py-2 text-white rounded-lg transition-colors ${isDark ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                        onClick={handleSubmit}
                    >
                        {initialData ? 'Update' : 'Add'}
                    </button>
                </div>
            </div>
        </div>
    );
}

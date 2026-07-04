import { useState, useEffect } from "react";
import { FiX } from "react-icons/fi";
import { useTheme } from "../../../contexts/ThemeContext";

interface Column {
  id: string;
  label: string;
  type?: "string" | "integer" | "number" | "float" | "double" | "boolean" | "array" | "object" | "date" | "datetime" | "email" | "url" | "uuid" | "json" | "enum" | "password" | "phone" | "creditCard" | "ip" | "hexColor";
  enumValues?: string[];
  required?: boolean;
  optional?: boolean;
  nullable?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  options?: { label: string; value: any }[];
  creatable?: boolean; // if true + options present: renders text input with datalist (type-or-pick)
  onChangeHook?: (newValue: any, currentFormData: Record<string, any>) => Record<string, any>;
}

interface DynamicFormProps {
  columns: Column[];
  onClose: () => void;
  onSubmit: (data: Record<string, any>) => void;
  initialData?: Record<string, any> | null;
}

export default function DynamicForm({ columns, onClose, onSubmit, initialData }: DynamicFormProps) {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === "theme_dark_pro";
  const [formData, setFormData] = useState<Record<string, any>>(initialData || {});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({});
    }
  }, [initialData]);

  const handleChange = (id: string, value: any) => {
    setFormData(prev => {
      let next = { ...prev, [id]: value };
      const col = columns.find(c => c.id === id);
      if (col?.onChangeHook) {
        next = col.onChangeHook(value, next);
      }
      return next;
    });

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

      // Required Check (if not nullable or optional)
      if (col.required && !col.nullable && !col.optional && (value === undefined || value === null || value === "")) {
        newErrors[col.id] = `${col.label} is required`;
        return;
      }
      if (!value) return;

      const strVal = String(value);

      if (col.type === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(strVal)) newErrors[col.id] = `${col.label} must be a valid email`;
      } else if (col.type === "url") {
        try { new URL(strVal); } catch { newErrors[col.id] = `${col.label} must be a valid URL`; }
      } else if (col.type === "uuid") {
        if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(strVal)) newErrors[col.id] = `${col.label} must be a valid UUID`;
      } else if (col.type === "phone") {
        if (!/^\+?[0-9]{7,15}$/.test(strVal)) newErrors[col.id] = `${col.label} must be a valid phone number`;
      } else if (col.type === "creditCard") {
        if (!/^\d{13,19}$/.test(strVal.replace(/\s/g, ''))) newErrors[col.id] = `${col.label} must be a valid credit card`;
      } else if (col.type === "ip") {
        if (!/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(strVal)) newErrors[col.id] = `${col.label} must be a valid IPv4 address`;
      } else if (col.type === "hexColor") {
        if (!/^#([0-9a-fA-F]{3}){1,2}$/.test(strVal)) newErrors[col.id] = `${col.label} must be a valid Hex Color`;
      } else if (col.type === "json" || col.type === "object" || col.type === "array") {
        try { 
          const parsed = JSON.parse(strVal); 
          if (col.type === "array" && !Array.isArray(parsed)) newErrors[col.id] = `${col.label} must be a valid JSON array`;
          if (col.type === "object" && (typeof parsed !== "object" || Array.isArray(parsed))) newErrors[col.id] = `${col.label} must be a valid JSON object`;
        } catch { newErrors[col.id] = `${col.label} must be valid JSON`; }
      } else if (["number", "integer", "float", "double"].includes(col.type || "")) {
        const num = Number(value);
        if (isNaN(num)) newErrors[col.id] = `${col.label} must be a number`;
        else if (col.type === "integer" && !Number.isInteger(num)) newErrors[col.id] = `${col.label} must be an integer`;
        if (col.min !== undefined && num < col.min) newErrors[col.id] = `${col.label} must be >= ${col.min}`;
        if (col.max !== undefined && num > col.max) newErrors[col.id] = `${col.label} must be <= ${col.max}`;
      } else {
        if (col.minLength !== undefined && strVal.length < col.minLength) newErrors[col.id] = `${col.label} must be at least ${col.minLength} chars`;
        if (col.maxLength !== undefined && strVal.length > col.maxLength) newErrors[col.id] = `${col.label} must be at most ${col.maxLength} chars`;
        if (col.pattern && !col.pattern.test(strVal)) newErrors[col.id] = `${col.label} is invalid`;
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validate()) return;
    onSubmit(formData);
    onClose();
  };

  return (
    <div className={`fixed inset-0 flex justify-center items-center z-50 p-4 ${
      isDark 
        ? 'bg-gradient-to-b from-black/40 via-black/50 to-black/60 backdrop-blur-md' 
        : 'bg-gradient-to-b from-blue-50/80 via-white/70 to-blue-50/80 backdrop-blur-md'
    }`}>
      {/* Glassmorphism Card */}
      <div className={`relative w-full max-w-md overflow-hidden rounded-2xl shadow-2xl border transition-all duration-300 ${
        isDark 
          ? 'bg-gradient-to-br from-slate-800/30 via-slate-900/20 to-slate-950/30 border-slate-700/40 hover:border-slate-600/50 shadow-2xl hover:shadow-blue-500/10' 
          : 'bg-gradient-to-br from-white/95 via-white/90 to-white/95 border-blue-200/60 hover:border-blue-300/70 shadow-xl hover:shadow-blue-500/20'
      } backdrop-blur-xl`}>
        {/* Animated Border Glow Effect */}
        <div className={`absolute -top-1 -left-1 -right-1 -bottom-1 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${
          isDark 
            ? 'bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-blue-500/20' 
            : 'bg-gradient-to-r from-blue-400/20 via-purple-400/20 to-blue-400/20'
        }`} />

        {/* Header */}
        <div className={`relative flex justify-between items-center px-6 py-5 border-b backdrop-blur-sm ${
          isDark 
            ? 'border-slate-700/30 bg-gradient-to-r from-slate-800/40 to-slate-900/30' 
            : 'border-blue-200/50 bg-gradient-to-r from-blue-500/10 to-blue-600/5'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-1 h-6 rounded-full ${isDark ? 'bg-gradient-to-b from-blue-500 to-purple-500' : 'bg-gradient-to-r from-blue-600 to-blue-500'}`} />
            <h2 className={`text-lg font-bold tracking-wide ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {initialData ? 'Edit Entry' : 'Add New Entry'}
            </h2>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            aria-label="Close dialog" 
            title="Close" 
            className={`p-2 rounded-lg transition-all duration-200 ${
              isDark 
                ? 'text-gray-400 hover:text-white hover:bg-white/10' 
                : 'text-gray-500 hover:text-gray-900 hover:bg-black/5'
            }`}
          >
            <FiX size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar" style={{ maxHeight: 'calc(80vh - 130px)' }}>
            {columns.map((col, index) => {
              const isNumeric = ["number", "integer", "float", "double"].includes(col.type || "");
              const isTextArea = ["json", "object", "array"].includes(col.type || "");
              let inputType = "text";
              if (isNumeric) inputType = "number";
              else if (col.type === "email") inputType = "email";
              else if (col.type === "date") inputType = "date";
              else if (col.type === "datetime") inputType = "datetime-local";
              else if (col.type === "password") inputType = "password";
              else if (col.type === "phone") inputType = "tel";
              else if (col.type === "url") inputType = "url";
              else if (col.type === "hexColor") inputType = "color";

              const step = col.type === "integer" ? "1" : "any";
              const isRequired = col.required && !col.optional && !col.nullable;

              return (
              <div key={col.id} className="flex flex-col gap-1.5">
                <label htmlFor={`${col.id}-${index}`} className={`text-sm font-semibold tracking-wide transition-colors ${
                  isDark 
                    ? 'text-gray-200' 
                    : 'text-gray-900'
                }`}>
                  {col.label} {isRequired && <span className="text-red-400 animate-pulse">*</span>}
                </label>

                {col.options && col.creatable ? (
                  // Creatable: type freely OR pick from suggestions
                  <>
                    <input
                      id={`${col.id}-${index}`}
                      name={col.id}
                      list={`${col.id}-${index}-list`}
                      type="text"
                      placeholder={`Type or select ${col.label}`}
                      value={formData[col.id] || ""}
                      onChange={(e) => handleChange(col.id, e.target.value)}
                      required={isRequired}
                      className={`w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 backdrop-blur-md border outline-none focus:scale-105 transform
                        ${isDark 
                          ? 'bg-white/5 border-white/20 text-white placeholder-gray-400 hover:bg-white/10 hover:border-white/30 focus:bg-white/15 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20' 
                          : 'bg-white/80 border-blue-200/60 text-gray-900 placeholder-gray-600 hover:bg-white/90 hover:border-blue-300/70 focus:bg-white/95 focus:border-blue-400/80 focus:ring-2 focus:ring-blue-400/30'
                        }
                        ${errors[col.id] ? `${isDark ? 'border-red-400/50 focus:ring-red-400/30' : 'border-red-400/60 focus:ring-red-400/40'}` : ''}`}
                    />
                    <datalist id={`${col.id}-${index}-list`}>
                      {col.options.map((opt, idx) => (
                        <option key={`${opt.value}-${idx}`} value={opt.label} />
                      ))}
                    </datalist>
                  </>
                ) : col.options ? (
                  <select
                    id={`${col.id}-${index}`}
                    name={col.id}
                    value={formData[col.id] || ""}
                    onChange={(e) => handleChange(col.id, e.target.value)}
                    required={isRequired}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 backdrop-blur-md border outline-none focus:scale-105 transform
                      ${isDark 
                        ? 'bg-white/5 border-white/20 text-white placeholder-gray-400 hover:bg-white/10 hover:border-white/30 focus:bg-white/15 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20' 
                        : 'bg-white/80 border-blue-200/60 text-gray-900 placeholder-gray-600 hover:bg-white/90 hover:border-blue-300/70 focus:bg-white/95 focus:border-blue-400/80 focus:ring-2 focus:ring-blue-400/30'
                      }
                      ${errors[col.id] ? `${isDark ? 'border-red-400/50 focus:ring-red-400/30' : 'border-red-400/60 focus:ring-red-400/40'}` : ''}`}
                  >
                    <option value="">Select {col.label}</option>
                    {col.options.map((opt, idx) => (
                      <option key={`${opt.value}-${idx}`} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                ) : col.type === "boolean" ? (
                  <select
                    id={`${col.id}-${index}`}
                    name={col.id}
                    value={formData[col.id] === undefined ? "" : String(formData[col.id])}
                    onChange={(e) => handleChange(col.id, e.target.value === 'true')}
                    required={isRequired}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 backdrop-blur-md border outline-none focus:scale-105 transform
                      ${isDark 
                        ? 'bg-white/5 border-white/20 text-white placeholder-gray-400 hover:bg-white/10 hover:border-white/30 focus:bg-white/15 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20' 
                        : 'bg-white/80 border-blue-200/60 text-gray-900 placeholder-gray-600 hover:bg-white/90 hover:border-blue-300/70 focus:bg-white/95 focus:border-blue-400/80 focus:ring-2 focus:ring-blue-400/30'
                      }
                      ${errors[col.id] ? `${isDark ? 'border-red-400/50 focus:ring-red-400/30' : 'border-red-400/60 focus:ring-red-400/40'}` : ''}`}
                  >
                    <option value="">Select {col.label}</option>
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                ) : col.type === "enum" ? (
                  <select
                    id={`${col.id}-${index}`}
                    name={col.id}
                    value={formData[col.id] || ""}
                    onChange={(e) => handleChange(col.id, e.target.value)}
                    required={isRequired}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 backdrop-blur-md border outline-none focus:scale-105 transform
                      ${isDark 
                        ? 'bg-white/5 border-white/20 text-white placeholder-gray-400 hover:bg-white/10 hover:border-white/30 focus:bg-white/15 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20' 
                        : 'bg-white/80 border-blue-200/60 text-gray-900 placeholder-gray-600 hover:bg-white/90 hover:border-blue-300/70 focus:bg-white/95 focus:border-blue-400/80 focus:ring-2 focus:ring-blue-400/30'
                      }
                      ${errors[col.id] ? `${isDark ? 'border-red-400/50 focus:ring-red-400/30' : 'border-red-400/60 focus:ring-red-400/40'}` : ''}`}
                  >
                    <option value="">Select {col.label}</option>
                    {col.enumValues?.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                ) : isTextArea ? (
                  <textarea
                    id={`${col.id}-${index}`}
                    name={col.id}
                    placeholder={`Enter valid JSON ${col.type === 'array' ? 'array' : col.type === 'object' ? 'object' : ''}`}
                    value={formData[col.id] || ""}
                    onChange={(e) => handleChange(col.id, e.target.value)}
                    required={isRequired}
                    rows={4}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-mono transition-all duration-300 backdrop-blur-md border outline-none focus:scale-105 transform
                      ${isDark 
                        ? 'bg-white/5 border-white/20 text-white placeholder-gray-400 hover:bg-white/10 hover:border-white/30 focus:bg-white/15 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20' 
                        : 'bg-white/80 border-blue-200/60 text-gray-900 placeholder-gray-600 hover:bg-white/90 hover:border-blue-300/70 focus:bg-white/95 focus:border-blue-400/80 focus:ring-2 focus:ring-blue-400/30'
                      }
                      ${errors[col.id] ? `${isDark ? 'border-red-400/50 focus:ring-red-400/30' : 'border-red-400/60 focus:ring-red-400/40'}` : ''}`}
                  />
                ) : (
                  <input
                    id={`${col.id}-${index}`}
                    name={col.id}
                    type={inputType}
                    step={isNumeric ? step : undefined}
                    placeholder={`Enter ${col.label}`}
                    value={
                      // Strip ISO time suffix for date inputs (e.g. "2026-02-01T18:30:00.000Z" → "2026-02-01")
                      col.type === "date" && formData[col.id]
                        ? String(formData[col.id]).slice(0, 10)
                        : (formData[col.id] || "")
                    }
                    onChange={(e) => handleChange(col.id, e.target.value)}
                    required={isRequired}
                    min={col.min}
                    max={col.max}
                    minLength={col.minLength}
                    maxLength={col.maxLength}
                    pattern={col.pattern ? col.pattern.source : undefined}
                    className={`w-full px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 backdrop-blur-md border outline-none focus:scale-105 transform
                      ${col.type === "hexColor" ? "h-12 p-2" : ""}
                      ${isDark 
                        ? 'bg-white/5 border-white/20 text-white placeholder-gray-400 hover:bg-white/10 hover:border-white/30 focus:bg-white/15 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-400/20' 
                        : 'bg-white/80 border-blue-200/60 text-gray-900 placeholder-gray-600 hover:bg-white/90 hover:border-blue-300/70 focus:bg-white/95 focus:border-blue-400/80 focus:ring-2 focus:ring-blue-400/30'
                      }
                      ${errors[col.id] ? `${isDark ? 'border-red-400/50 focus:ring-red-400/30' : 'border-red-400/60 focus:ring-red-400/40'}` : ''}`}
                  />
                )}


                {/* Error Message */}
                {errors[col.id] && (
                  <p className={`text-xs font-semibold mt-1.5 ml-1 animate-in fade-in slide-in-from-top-1 ${
                    isDark 
                      ? 'text-red-300' 
                      : 'text-red-600'
                  }`}>
                    ⚠ {errors[col.id]}
                  </p>
                )}
              </div>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className={`flex justify-end gap-3 px-6 py-4 border-t backdrop-blur-sm ${
            isDark 
              ? 'border-slate-700/30 bg-gradient-to-r from-slate-800/30 to-slate-900/20' 
              : 'border-blue-200/50 bg-gradient-to-r from-blue-50/30 to-blue-100/20'
          } mt-auto`}>
            <button
              type="button"
              className={`px-5 py-2.5 font-semibold rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 ${
                isDark 
                  ? 'border border-white/20 text-gray-300 hover:bg-white/10 hover:text-white' 
                  : 'border-2 border-blue-300 text-gray-800 hover:bg-blue-50 hover:text-gray-900 hover:border-blue-400'
              }`}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2.5 font-semibold rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-white shadow-lg hover:shadow-xl
                ${isDark 
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600' 
                  : 'bg-gradient-to-r from-blue-500 to-blue-400 hover:from-blue-600 hover:to-blue-500'
                }`}
            >
              {initialData ? 'Update' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}



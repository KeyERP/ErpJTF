import { useState, useEffect } from "react";
import { FiX } from "react-icons/fi";
import { useTheme } from "../../../contexts/ThemeContext";

interface Column {
  id: string;
  label: string;
  type?: "string" | "number" | "date" | "boolean" | "enum" | "email";
  enumValues?: string[];
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  options?: { label: string; value: any }[];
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

      // String Validations (Min/Max Length, Pattern)
      if (col.type === "string" || col.type === "number" || !col.type) {
        if (value !== undefined && value !== "") {
          const strVal = String(value);
          if (col.minLength !== undefined && strVal.length < col.minLength) {
            newErrors[col.id] = `${col.label} must be at least ${col.minLength} characters`;
          }
          if (col.maxLength !== undefined && strVal.length > col.maxLength) {
            newErrors[col.id] = `${col.label} must be at most ${col.maxLength} characters`;
          }
          if (col.pattern && !col.pattern.test(strVal)) {
            newErrors[col.id] = `${col.label} is invalid`; // Can be customized if needed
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
      <div className={`${theme.cardBg} rounded-xl shadow-2xl w-full max-w-md overflow-hidden border ${theme.borderColor}`}>

        {/* Header */}
        <div className={`flex justify-between items-center px-6 py-4 border-b ${theme.borderColor} ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`}>
          <h2 className={`text-xl font-semibold ${theme.textPrimary}`}>{initialData ? 'Edit Entry' : 'Add New Entry'}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            title="Close"
            className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
          >
            <FiX size={24} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 max-h-[80vh] overflow-y-auto space-y-4 custom-scrollbar">
          {columns.map((col, index) => (
            <div key={col.id} className="flex flex-col gap-1">
              <label htmlFor={`${col.id}-${index}`} className={`text-sm font-medium ${theme.textSecondary}`}>
                {col.label} {col.required && <span className="text-red-500">*</span>}
              </label>

              {/* Dropdown (Options) / Inputs */}
              {col.options ? (
                <select
                  id={`${col.id}-${index}`}
                  name={col.id}
                  value={formData[col.id] || ""}
                  onChange={(e) => handleChange(col.id, e.target.value)}
                  className={`border rounded-lg p-2 text-sm transition-all outline-none focus:ring-2
                    ${isDark ? 'bg-gray-800 text-white placeholder-gray-500' : 'bg-white text-gray-900 placeholder-gray-400'}
                    ${errors[col.id]
                      ? "border-red-500 focus:ring-red-200"
                      : isDark ? "border-gray-700 focus:ring-blue-500/50" : "border-gray-300 focus:ring-blue-500/20"
                    }`}
                  aria-label={col.label}
                >
                  <option value="">Select {col.label}</option>
                  {col.options.map((opt, idx) => (
                    <option key={`${opt.value}-${idx}`} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              ) : (
                <>
                  {/* Text / Number / Date */}
                  {(!col.type || col.type === "string" || col.type === "number" || col.type === "date" || col.type === "email") && (
                    <input
                      id={`${col.id}-${index}`}
                      name={col.id}
                      type={col.type === "number" ? "number" : col.type === "date" ? "date" : col.type === "email" ? "email" : "text"}
                      placeholder={`Enter ${col.label}`}
                      value={formData[col.id] || ""}
                      onChange={(e) => handleChange(col.id, e.target.value)}
                      className={`border rounded-lg p-2 text-sm ${theme.textPrimary} placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 transition-all
                        ${errors[col.id]
                          ? "border-red-500 focus:ring-red-200"
                          : "border-gray-300 dark:border-gray-600 focus:ring-blue-500 dark:focus:ring-blue-400"
                        }`}
                      aria-label={col.label}
                    />
                  )}

                  {/* Boolean */}
                  {col.type === "boolean" && (
                    <select
                      id={`${col.id}-${index}`}
                      name={col.id}
                      value={formData[col.id] === undefined ? "" : String(formData[col.id])}
                      onChange={(e) => handleChange(col.id, e.target.value === 'true')}
                      className={`border rounded-lg p-2 text-sm ${theme.textPrimary} transition-all outline-none focus:ring-2
                        ${isDark ? 'bg-gray-800' : 'bg-white'}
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

                  {/* Enum */}
                  {col.type === "enum" && (
                    <select
                      id={`${col.id}-${index}`}
                      name={col.id}
                      value={formData[col.id] || ""}
                      onChange={(e) => handleChange(col.id, e.target.value)}
                      className={`border rounded-lg p-2 text-sm ${theme.textPrimary} transition-all outline-none focus:ring-2
                        ${isDark ? 'bg-gray-800' : 'bg-white'}
                        ${errors[col.id]
                          ? "border-red-500 focus:ring-red-200"
                          : isDark ? "border-gray-700 focus:ring-blue-500/50" : "border-gray-300 focus:ring-blue-500/20"
                        }`}
                      aria-label={col.label}
                    >
                      <option value="">Select {col.label}</option>
                      {col.enumValues?.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  )}
                </>
              )}


              {/* Error Message */}
              {errors[col.id] && (
                <p className="text-red-500 text-[11px] mt-0.5 ml-1 font-medium animate-in fade-in slide-in-from-top-1">{errors[col.id]}</p>
              )}
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className={`flex justify-end gap-3 px-6 py-4 border-t ${theme.borderColor} ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`}>
          <button
            className={`px-4 py-2 border rounded-lg transition ${isDark ? 'border-gray-700 text-gray-300 hover:bg-gray-800' : 'border-gray-300 text-gray-700 hover:bg-gray-100'}`}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition"
            onClick={handleSubmit}
          >
            {initialData ? 'Update' : 'Add'}
          </button>
        </div>
      </div>
    </div>
  );
}


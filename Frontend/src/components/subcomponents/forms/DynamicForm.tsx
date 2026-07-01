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
  onSubmit: (data: Record<string, any>) => void | Promise<void>;
  initialData?: Record<string, any> | null;
}

export default function DynamicForm({ columns, onClose, onSubmit, initialData }: DynamicFormProps) {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === "theme_dark_pro";
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');

  useEffect(() => {
    let baseData: Record<string, any> = {};
    if (initialData) {
      baseData = { ...initialData };
    }

    // Default value injection for dropdowns and statuses
    columns.forEach((col) => {
      const isStatusField = col.id.toLowerCase().endsWith('status') && col.type !== 'enum';
      if (baseData[col.id] === undefined || baseData[col.id] === null || baseData[col.id] === "") {
        if (isStatusField) {
          baseData[col.id] = 1; // Default status is 1 (Active)
        } else if (col.options && col.options.length > 0) {
          baseData[col.id] = col.options[0].value;
        } else if (col.type === 'enum' && col.enumValues && col.enumValues.length > 0) {
          baseData[col.id] = col.enumValues[0];
        } else if (col.type === 'boolean') {
          baseData[col.id] = true;
        }
      }
    });
    setFormData(baseData);
    setErrors({});
    setSubmitStatus('idle');
  }, [initialData, columns]);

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

      if (col.required && (value === undefined || value === null || value === "")) {
        newErrors[col.id] = `${col.label} is required`;
        return;
      }

      if (col.type === "email" && value !== undefined && value !== "") {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          newErrors[col.id] = `${col.label} must be a valid email address (missing @ or domain)`;
        }
      }

      // Telephone number (10 digits numeric only check)
      const isPhoneField = col.id.toLowerCase().includes("phone") ||
                           col.id.toLowerCase().includes("mobile") ||
                           col.id.toLowerCase().includes("telephone") ||
                           col.label.toLowerCase().includes("phone") ||
                           col.label.toLowerCase().includes("mobile");

      if (isPhoneField && value !== undefined && value !== "") {
        const strVal = String(value).trim();
        if (!/^\d{10}$/.test(strVal)) {
          newErrors[col.id] = `${col.label} must be exactly a 10-digit number (e.g. 0771234567)`;
        }
      }

      // Numeric Validations
      if (col.type === "number" && value !== undefined && value !== "") {
        const num = Number(value);
        if (isNaN(num)) {
          newErrors[col.id] = `${col.label} must be a valid number`;
        } else {
          if (col.min !== undefined && num < col.min) {
            newErrors[col.id] = `${col.label} must be at least ${col.min}`;
          }
          if (col.max !== undefined && num > col.max) {
            newErrors[col.id] = `${col.label} must be at most ${col.max}`;
          }
        }
      }

      // Date Validations
      if (col.type === "date" && value !== undefined && value !== "") {
        const d = new Date(value);
        if (isNaN(d.getTime())) {
          newErrors[col.id] = `${col.label} must be a valid date`;
        }
      }

      // String Validations (Min/Max Length, Pattern)
      if (col.type === "string" || !col.type) {
        if (value !== undefined && value !== "") {
          const strVal = String(value);
          if (col.minLength !== undefined && strVal.length < col.minLength) {
            newErrors[col.id] = `${col.label} must be at least ${col.minLength} characters`;
          }
          if (col.maxLength !== undefined && strVal.length > col.maxLength) {
            newErrors[col.id] = `${col.label} must be at most ${col.maxLength} characters`;
          }
          if (col.pattern && !col.pattern.test(strVal)) {
            newErrors[col.id] = `${col.label} is invalid`;
          }
        }
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (submitStatus !== 'idle') return;
    if (!validate()) return;

    setSubmitStatus('submitting');
    try {
      await Promise.resolve(onSubmit(formData));
      setSubmitStatus('submitted');
      // Wait for visual transition before closing modal
      await new Promise(resolve => setTimeout(resolve, 800));
      onClose();
    } catch (err) {
      setSubmitStatus('idle');
    }
  };

  const getInputClasses = (id: string) => {
    const hasValue = formData[id] !== undefined && formData[id] !== null && formData[id] !== "";
    const hasError = !!errors[id];
    
    return `border rounded-lg p-2 text-base w-full transition-all duration-200 outline-none
      ${isDark ? 'text-white placeholder-gray-500' : 'text-gray-900 placeholder-gray-400'}
      ${submitStatus === 'submitted'
        ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-200 focus:ring-emerald-500/20'
        : hasError
          ? 'border-red-500 bg-red-50/10 dark:bg-red-950/10 focus:ring-2 focus:ring-red-500/30'
          : hasValue
            ? 'border-emerald-500/40 dark:border-emerald-500/30 bg-emerald-50/10 dark:bg-emerald-950/10 focus:bg-sky-50/40 dark:focus:bg-sky-950/20 focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500'
            : isDark
              ? 'border-gray-700 bg-gray-800/50 hover:bg-gray-800/80 focus:bg-sky-950/20 focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500'
              : 'border-gray-300 bg-gray-50 hover:bg-gray-100/50 focus:bg-sky-50/40 focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500'
      }`;
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <form
        onSubmit={handleSubmit}
        className={`${theme.cardBg} rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border ${theme.borderColor}`}
      >
        {/* Header */}
        <div className={`flex justify-between items-center px-6 py-4 border-b ${theme.borderColor} ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`}>
          <h2 className={`text-xl font-bold ${theme.textPrimary}`}>{initialData ? 'Edit Entry' : 'Add New Entry'}</h2>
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
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4 custom-scrollbar">
          {columns.map((col, index) => {
            const isStatusField = col.id.toLowerCase().endsWith('status') && col.type !== 'enum';

            return (
              <div key={col.id} className="flex flex-col gap-1.5">
                <label htmlFor={`${col.id}-${index}`} className={`text-sm font-bold ${theme.textSecondary}`}>
                  {col.label} {col.required && <span className="text-red-500 font-bold">*</span>}
                </label>

                {/* Status Dropdown Override */}
                {isStatusField ? (
                  <select
                    id={`${col.id}-${index}`}
                    name={col.id}
                    value={formData[col.id] === undefined ? "1" : String(formData[col.id])}
                    onChange={(e) => handleChange(col.id, Number(e.target.value))}
                    className={getInputClasses(col.id)}
                    aria-label={col.label}
                  >
                    <option value="1">Active</option>
                    <option value="0">No Active</option>
                  </select>
                ) : col.options ? (
                  /* Other Dropdowns */
                  <select
                    id={`${col.id}-${index}`}
                    name={col.id}
                    value={formData[col.id] || ""}
                    onChange={(e) => handleChange(col.id, e.target.value)}
                    className={getInputClasses(col.id)}
                    aria-label={col.label}
                  >
                    <option value="">Select {col.label}</option>
                    {col.options.map((opt, idx) => (
                      <option key={`${opt.value}-${idx}`} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    {/* Text / Number / Date / Email */}
                    {(!col.type || col.type === "string" || col.type === "number" || col.type === "date" || col.type === "email") && (
                      <input
                        id={`${col.id}-${index}`}
                        name={col.id}
                        type={col.type === "number" ? "number" : col.type === "date" ? "date" : col.type === "email" ? "email" : "text"}
                        placeholder={`Enter ${col.label}`}
                        value={formData[col.id] === undefined || formData[col.id] === null ? "" : String(formData[col.id])}
                        onChange={(e) => handleChange(col.id, e.target.value)}
                        className={getInputClasses(col.id)}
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
                        className={getInputClasses(col.id)}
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
                        className={getInputClasses(col.id)}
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
                  <p className="text-red-500 text-xs mt-0.5 ml-1 font-bold animate-in fade-in slide-in-from-top-1">
                    {errors[col.id]}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className={`flex justify-end gap-3 px-6 py-4 border-t ${theme.borderColor} ${isDark ? 'bg-slate-950' : 'bg-gray-50'}`}>
          <button
            type="button"
            disabled={submitStatus !== 'idle'}
            className={`px-4 py-2 border rounded-lg transition font-medium text-sm
              ${isDark
                ? 'border-gray-700 text-gray-300 hover:bg-gray-800'
                : 'border-gray-300 text-gray-700 hover:bg-gray-100'
              }
              ${submitStatus !== 'idle' ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitStatus !== 'idle'}
            className={`px-5 py-2 text-white rounded-lg transition text-sm font-bold flex items-center gap-2 shadow-sm
              ${submitStatus === 'submitted'
                ? 'bg-emerald-600 hover:bg-emerald-600 cursor-not-allowed scale-[1.02] shadow-emerald-500/20'
                : submitStatus === 'submitting'
                  ? 'bg-blue-500/70 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 shadow-blue-500/20'
              }`}
          >
            {submitStatus === 'submitted'
              ? (initialData ? 'Updated' : 'Added')
              : submitStatus === 'submitting'
                ? (initialData ? 'Updating...' : 'Adding...')
                : (initialData ? 'Update' : 'Add')}
          </button>
        </div>
      </form>
    </div>
  );
}

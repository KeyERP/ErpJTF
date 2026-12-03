import { useState, useEffect } from "react";
import { FiX } from "react-icons/fi";
import { useTheme } from "../../../contexts/ThemeContext";
import SearchableSelect from "../../common/SearchableSelect";

interface Column {
  id: string;
  label: string;
  type?: "string" | "number" | "date" | "boolean" | "enum" | "email";
  enumValues?: string[];
  allowCustom?: boolean;
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  patternError?: string;
  minDate?: string;
  maxDate?: string;
  disableFutureDates?: boolean;
  disablePastDates?: boolean;
  options?: { label: string; value: any }[];
  onChangeHook?: (newValue: any, currentFormData: Record<string, any>) => Record<string, any>;
  defaultValue?: any;
}

interface DynamicFormProps {
  columns: Column[];
  onClose: () => void;
  onSubmit: (data: Record<string, any>) => void | Promise<void>;
  initialData?: Record<string, any> | null;
  customValidate?: (formData: Record<string, any>) => Record<string, string>;
}

export default function DynamicForm({ columns, onClose, onSubmit, initialData, customValidate }: DynamicFormProps) {
  const { theme, currentTheme } = useTheme();
  const isDark = currentTheme === "theme_dark_pro";
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');

  const formatDateForInput = (val: any): string => {
    if (!val) return '';
    const str = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return str.split('T')[0] || '';
  };

  useEffect(() => {
    let baseData: Record<string, any> = {};
    if (initialData) {
      baseData = { ...initialData };
    }

    // Default value injection for status & active fields vs boolean fields vs explicit defaultValue
    columns.forEach((col) => {
      const isStatusField = (col.id.toLowerCase().endsWith('status') || col.id.toLowerCase().includes('active') || col.id.toLowerCase() === 'status') && col.type !== 'enum' && col.type !== 'boolean';
      if (baseData[col.id] === undefined || baseData[col.id] === null || baseData[col.id] === "") {
        if (col.defaultValue !== undefined) {
          baseData[col.id] = col.defaultValue;
        } else if (isStatusField) {
          baseData[col.id] = 1; // Default status is 1 (Active)
        } else if (col.type === 'boolean') {
          baseData[col.id] = 0; // Default boolean is 0 / False (e.g. Inspection Required)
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

      const isStringBlank = typeof value === "string" && value.trim() === "";
      if (col.required && (value === undefined || value === null || value === "" || isStringBlank)) {
        newErrors[col.id] = `${col.label} is required and cannot be blank spaces`;
        return;
      }

      if (col.type === "email" && value !== undefined && value !== "" && !isStringBlank) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
          newErrors[col.id] = `${col.label} must be a valid email address (missing @ or domain)`;
        }
      }

      // Clean field ID and label for accurate whole-word matching
      const cleanId = col.id.toLowerCase().replace(/[^a-z0-9]/g, " ");
      const cleanLabel = col.label.toLowerCase().replace(/[^a-z0-9]/g, " ");

      // Telephone number (10 digits numeric only check)
      const isPhoneField = /\b(phone|mobile|telephone)\b/i.test(cleanId) ||
                           /\b(phone|mobile|telephone)\b/i.test(cleanLabel);

      if (isPhoneField && value !== undefined && value !== "" && !isStringBlank) {
        const strVal = String(value).trim();
        if (!/^\d{10}$/.test(strVal)) {
          newErrors[col.id] = `${col.label} must be exactly a 10-digit number (numeric digits only, e.g. 0771234567)`;
        }
      }

      // NIC number validation (9 digits + V/X or 12 digits) - ensure whole word 'nic' to avoid matching 'technical', 'electronic', etc.
      const isNicField = /\bnic\b/i.test(cleanId) || /\bnic\b/i.test(cleanLabel);
      if (isNicField && value !== undefined && value !== "" && !isStringBlank) {
        const strVal = String(value).trim();
        const nicRegex = /^([0-9]{9}[vVxX]|[0-9]{12})$/;
        if (!nicRegex.test(strVal)) {
          newErrors[col.id] = col.patternError || `${col.label} must be 9 digits followed by 'V'/'X' (e.g. 901234567V) or 12 digits (e.g. 200126600109)`;
        }
      }

      // Numeric Validations
      if (col.type === "number" && value !== undefined && value !== "" && value !== null) {
        const strVal = String(value);
        if (/[eE]/.test(strVal)) {
          newErrors[col.id] = `${col.label} cannot contain exponential characters (e/E)`;
        } else {
          const num = Number(value);
          if (isNaN(num)) {
            newErrors[col.id] = `${col.label} must be a valid number`;
          } else {
            if (col.min !== undefined && num < col.min) {
              newErrors[col.id] = col.min === 0 
                ? `${col.label} cannot be a negative value`
                : `${col.label} must be at least ${col.min}`;
            }
            if (col.max !== undefined && num > col.max) {
              newErrors[col.id] = `${col.label} must be at most ${col.max}`;
            }
          }
        }
      }

      // Date Validations
      if (col.type === "date" && value !== undefined && value !== "" && !isStringBlank) {
        const d = new Date(value);
        if (isNaN(d.getTime())) {
          newErrors[col.id] = `${col.label} must be a valid date`;
        } else {
          const isBirthField = col.id.toLowerCase().includes("birth") || col.label.toLowerCase().includes("birth") || col.id.toLowerCase() === "dob";
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const parts = String(value).split('T')[0].split('-');
          const selectedDate = parts.length === 3 ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) : new Date(d.getFullYear(), d.getMonth(), d.getDate());

          if ((isBirthField || col.disableFutureDates) && selectedDate > today) {
            newErrors[col.id] = `${col.label} cannot be a future date`;
          }
          if (col.disablePastDates && selectedDate < today) {
            newErrors[col.id] = `${col.label} cannot be a past date`;
          }
          if (col.maxDate) {
            const maxD = new Date(col.maxDate);
            if (!isNaN(maxD.getTime()) && selectedDate > maxD) {
              newErrors[col.id] = `${col.label} cannot be after ${col.maxDate}`;
            }
          }
          if (col.minDate) {
            const minD = new Date(col.minDate);
            if (!isNaN(minD.getTime()) && selectedDate < minD) {
              newErrors[col.id] = `${col.label} cannot be before ${col.minDate}`;
            }
          }
        }
      }

      // String Validations (Min/Max Length, Pattern)
      if (col.type === "string" || !col.type) {
        if (value !== undefined && value !== "" && !isStringBlank) {
          const strVal = String(value);
          if (col.minLength !== undefined && strVal.length < col.minLength) {
            newErrors[col.id] = `${col.label} must be at least ${col.minLength} characters`;
          }
          if (col.maxLength !== undefined && strVal.length > col.maxLength) {
            newErrors[col.id] = `${col.label} must be at most ${col.maxLength} characters`;
          }
          if (col.pattern && !col.pattern.test(strVal)) {
            newErrors[col.id] = col.patternError || `${col.label} is invalid`;
          }
        }
      }
    });

    // Cross-Field Quantity Validations
    const minQtyVal = formData.minimum_qty !== undefined && formData.minimum_qty !== "" && formData.minimum_qty !== null ? Number(formData.minimum_qty) : null;
    const maxQtyVal = formData.maximum_qty !== undefined && formData.maximum_qty !== "" && formData.maximum_qty !== null ? Number(formData.maximum_qty) : null;
    const reOrderVal = formData.re_order_level !== undefined && formData.re_order_level !== "" && formData.re_order_level !== null ? Number(formData.re_order_level) : null;

    if (minQtyVal !== null && maxQtyVal !== null && !isNaN(minQtyVal) && !isNaN(maxQtyVal)) {
      if (minQtyVal >= maxQtyVal) {
        newErrors.minimum_qty = "Minimum Quantity must be less than Maximum Quantity";
      }
    }

    if (reOrderVal !== null && maxQtyVal !== null && !isNaN(reOrderVal) && !isNaN(maxQtyVal)) {
      if (reOrderVal <= maxQtyVal) {
        newErrors.re_order_level = "Re-order Level must be greater than Maximum Quantity";
      }
    }

    // Cross-Field Date Validations (Manufacture Date vs Expiry Date)
    const mfrStr = formData.stock_item_date_of_mfr;
    const expStr = formData.stock_item_date_of_expiry;
    if (mfrStr && expStr) {
      const mfrDate = new Date(mfrStr);
      const expDate = new Date(expStr);
      if (!isNaN(mfrDate.getTime()) && !isNaN(expDate.getTime())) {
        const diffTime = expDate.getTime() - mfrDate.getTime();
        if (diffTime < 86400000) {
          newErrors.stock_item_date_of_mfr = "Manufacture Date must be at least 1 day prior to Expiry Date";
          newErrors.stock_item_date_of_expiry = "Expiry Date must be at least 1 day after Manufacture Date";
        }
      }
    }

    if (customValidate) {
      const customErrs = customValidate(formData);
      if (customErrs) {
        Object.assign(newErrors, customErrs);
      }
    }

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
            const isStatusField = (col.id.toLowerCase().endsWith('status') || col.id.toLowerCase().includes('active') || col.id.toLowerCase() === 'status') && !col.options && col.type !== 'enum' && col.type !== 'boolean';

            return (
              <div key={col.id} className="flex flex-col gap-1.5">
                <label htmlFor={`${col.id}-${index}`} className={`text-sm font-bold ${theme.textSecondary}`}>
                  {col.label} {col.required && <span className="text-red-500 font-bold">*</span>}
                </label>

                {/* Status Dropdown Override for simple binary status fields without custom options */}
                {isStatusField ? (
                  <select
                    id={`${col.id}-${index}`}
                    name={col.id}
                    value={
                      formData[col.id] === 0 || formData[col.id] === '0' || formData[col.id] === false || String(formData[col.id]).toLowerCase() === 'inactive' || String(formData[col.id]).toLowerCase() === 'no active'
                        ? "0"
                        : "1"
                    }
                    onChange={(e) => handleChange(col.id, Number(e.target.value))}
                    className={getInputClasses(col.id)}
                    aria-label={col.label}
                  >
                    <option value="1">Active</option>
                    <option value="0">No Active</option>
                  </select>
                ) : col.options ? (
                  /* Other Dropdowns (Searchable when > 5 options or standard searchable select) */
                  col.options.length > 5 ? (
                    <SearchableSelect
                      id={`${col.id}-${index}`}
                      name={col.id}
                      options={col.options.map(o => ({ label: o.label, value: o.value }))}
                      value={formData[col.id] === undefined || formData[col.id] === null ? "" : formData[col.id]}
                      onChange={(val) => handleChange(col.id, col.type === 'number' && val !== "" && val !== null ? Number(val) : (val === "" ? null : val))}
                      isDark={isDark}
                      required={col.required}
                      placeholder={`Select ${col.label}`}
                    />
                  ) : (
                    <select
                      id={`${col.id}-${index}`}
                      name={col.id}
                      value={formData[col.id] === undefined || formData[col.id] === null ? "" : String(formData[col.id])}
                      onChange={(e) => handleChange(col.id, col.type === 'number' && e.target.value !== "" ? Number(e.target.value) : (e.target.value === "" ? null : e.target.value))}
                      className={getInputClasses(col.id)}
                      aria-label={col.label}
                    >
                      <option value="" disabled={col.required}>Select {col.label}</option>
                      {col.options.map((opt, idx) => (
                        <option key={`${opt.value}-${idx}`} value={String(opt.value)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  )
                ) : (
                  <>
                    {/* Text / Number / Date / Email */}
                    {(!col.type || col.type === "string" || col.type === "number" || col.type === "date" || col.type === "email") && (
                      <input
                        id={`${col.id}-${index}`}
                        name={col.id}
                        type={col.type === "number" ? "number" : col.type === "date" ? "date" : col.type === "email" ? "email" : "text"}
                        min={
                          col.type === "number"
                            ? col.min
                            : col.type === "date"
                            ? col.minDate || (col.disablePastDates ? new Date().toISOString().split('T')[0] : undefined)
                            : undefined
                        }
                        max={
                          col.type === "number"
                            ? col.max
                            : col.type === "date"
                            ? col.maxDate || (col.disableFutureDates || col.id.toLowerCase().includes('birth') || col.label.toLowerCase().includes('birth') || col.id.toLowerCase() === 'dob' ? new Date().toISOString().split('T')[0] : undefined)
                            : undefined
                        }
                        value={
                          col.type === "date"
                            ? formatDateForInput(formData[col.id])
                            : formData[col.id] === undefined || formData[col.id] === null
                            ? ""
                            : String(formData[col.id])
                        }
                        onKeyDown={(e) => {
                          if (col.type === "number") {
                            if (e.key === "e" || e.key === "E") {
                              e.preventDefault();
                            }
                            if (col.min !== undefined && col.min >= 0 && (e.key === "-" || e.key === "+")) {
                              e.preventDefault();
                            }
                          }
                        }}
                        onChange={(e) => handleChange(col.id, e.target.value)}
                        className={`${getInputClasses(col.id)} ${col.type === "date" ? (isDark ? "dark-date-picker" : "light-date-picker") : ""}`}
                        aria-label={col.label}
                      />
                    )}

                    {/* Boolean */}
                    {col.type === "boolean" && (
                      <select
                        id={`${col.id}-${index}`}
                        name={col.id}
                        value={
                          formData[col.id] === true || formData[col.id] === 1 || formData[col.id] === '1' || String(formData[col.id]).toLowerCase() === 'true'
                            ? 'true'
                            : formData[col.id] === false || formData[col.id] === 0 || formData[col.id] === '0' || String(formData[col.id]).toLowerCase() === 'false'
                            ? 'false'
                            : ''
                        }
                        onChange={(e) => handleChange(col.id, e.target.value === "" ? null : e.target.value === 'true' ? 1 : 0)}
                        className={getInputClasses(col.id)}
                        aria-label={col.label}
                      >
                        <option value="" disabled={col.required}>Select {col.label}</option>
                        <option value="true">True</option>
                        <option value="false">False</option>
                      </select>
                    )}

                    {/* Enum */}
                    {col.type === "enum" && (
                      col.allowCustom ? (
                        <>
                          <input
                            id={`${col.id}-${index}`}
                            name={col.id}
                            type="text"
                            list={`datalist-${col.id}-${index}`}
                            placeholder={`Type or select ${col.label}`}
                            value={formData[col.id] === undefined || formData[col.id] === null ? "" : String(formData[col.id])}
                            onChange={(e) => handleChange(col.id, e.target.value)}
                            className={getInputClasses(col.id)}
                            aria-label={col.label}
                            autoComplete="off"
                          />
                          <datalist id={`datalist-${col.id}-${index}`}>
                            {col.enumValues?.map((v) => (
                              <option key={v} value={v} />
                            ))}
                          </datalist>
                        </>
                      ) : (
                        <select
                          id={`${col.id}-${index}`}
                          name={col.id}
                          value={formData[col.id] === undefined || formData[col.id] === null ? "" : String(formData[col.id])}
                          onChange={(e) => handleChange(col.id, e.target.value === "" ? null : e.target.value)}
                          className={getInputClasses(col.id)}
                          aria-label={col.label}
                        >
                          <option value="" disabled={col.required}>Select {col.label}</option>
                          {col.enumValues?.map((v) => (
                            <option key={v} value={v}>{v}</option>
                          ))}
                        </select>
                      )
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

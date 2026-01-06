import React, { useState, useCallback } from "react";
import { FiX } from "react-icons/fi";
import { useTheme } from '../../../contexts/ThemeContext'; // Adjust path

interface Column {
  id: string;
  label: string;
  type?: "string" | "number" | "date" | "boolean" | "enum";
  enumValues?: string[];
  required?: boolean;
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: RegExp;
    email?: boolean;
  };
}

interface DynamicFormProps {
  columns: Column[];
  initialValues?: Record<string, any>; // Used as defaultValue only
  onClose: () => void;
  onSubmit: (data: Record<string, any>) => void | Promise<void>;
  title?: string;
}

// Memoized component
const DynamicFormComponent = React.memo(({ columns, initialValues = {}, onClose, onSubmit, title = "Form" }: DynamicFormProps) => {
  const { theme } = useTheme();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Build formData on submit (no state for inputs—use defaultValue)
  const buildFormData = useCallback((): Record<string, any> => {
    const data: Record<string, any> = {};
    columns.forEach((col) => {
      const input = document.getElementById(`${col.id}-input`) as HTMLInputElement | HTMLSelectElement;
      data[col.id] = input?.value || '';
    });
    return data;
  }, [columns]);

  const validateField = useCallback((id: string, value: string): string => {
    const col = columns.find(c => c.id === id);
    if (!col?.required && !value) return '';

    if (!value && col?.required) return `${col.label} is required`;

    if ((col?.type === 'email' || col?.validation?.email) && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) return 'Invalid email format';
    }

    if ((col?.type === 'number' || col?.validation?.min !== undefined || col?.validation?.max !== undefined) && value !== '') {
      const numValue = Number(value);
      if (isNaN(numValue)) return 'Must be a number';
      if (col.validation?.min !== undefined && numValue < col.validation.min) return `Minimum ${col.validation.min}`;
      if (col.validation?.max !== undefined && numValue > col.validation.max) return `Maximum ${col.validation.max}`;
    }

    if (col?.type === 'string' && value) {
      if (col.validation?.minLength && value.length < col.validation.minLength) return `Minimum ${col.validation.minLength} characters`;
      if (col.validation?.maxLength && value.length > col.validation.maxLength) return `Maximum ${col.validation.maxLength} characters`;
      if (col.validation?.pattern && !col.validation.pattern.test(value)) return 'Invalid format';
    }

    if (col?.type === 'date' && value) {
      const date = new Date(value);
      if (isNaN(date.getTime())) return 'Invalid date';
    }

    return '';
  }, [columns]);

  const handleInputChange = useCallback((id: string, e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.value;
    const error = validateField(id, value);
    setErrors(prev => ({ ...prev, [id]: error }));
    if (submitError && error) setSubmitError('');
  }, [validateField, submitError]);

  const validateAll = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    let hasErrors = false;
    columns.forEach((col) => {
      const input = document.getElementById(`${col.id}-input`) as HTMLInputElement | HTMLSelectElement;
      const value = input?.value || '';
      const error = validateField(col.id, value);
      if (error) {
        newErrors[col.id] = error;
        hasErrors = true;
      }
    });
    setErrors(newErrors);
    return !hasErrors;
  }, [columns, validateField]);

  const handleSubmit = useCallback(async () => {
    if (!validateAll()) {
      setSubmitError('Please fix errors above');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');
    try {
      const formData = buildFormData();
      await onSubmit(formData);
    } catch (err: any) {
      setSubmitError(err.message || 'Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  }, [buildFormData, onSubmit, validateAll]);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className={`${theme.modalBg} rounded-xl shadow-2xl w-full max-w-md overflow-hidden`}>
        {/* Header */}
        <div className={`flex justify-between items-center px-6 py-4 border-b ${theme.tableBorder} ${theme.controlBg}`}>
          <h2 className={`${theme.textPrimary} text-xl font-semibold`}>{title}</h2>
          <button onClick={onClose} className={`${theme.textSecondary} hover:${theme.textPrimary} transition`} aria-label="Close">
            <FiX size={24} />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 max-h-[500px] overflow-y-auto space-y-4">
          {columns.map((col, index) => (
            <div key={col.id} className="flex flex-col gap-1">
              <label htmlFor={`${col.id}-input`} className={`${theme.textSecondary} text-sm font-medium`}>
                {col.label} {col.required && <span className={theme.errorColor}>*</span>}
              </label>
              {col.type === 'boolean' || col.type === 'enum' ? (
                <select
                  id={`${col.id}-input`}
                  defaultValue={initialValues[col.id] || ''}
                  onChange={(e) => handleInputChange(col.id, e)}
                  className={`form-select ${errors[col.id] ? 'error' : ''}`}
                  required={col.required}
                >
                  <option value="">Select {col.label}</option>
                  {(col.enumValues || (col.type === 'boolean' ? ['true', 'false'] : [])).map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={`${col.id}-input`}
                  type={col.type === 'number' ? 'number' : col.type === 'date' ? 'date' : 'text'}
                  defaultValue={initialValues[col.id] || ''}
                  onChange={(e) => handleInputChange(col.id, e)}
                  placeholder={`Enter ${col.label}`}
                  className={`form-input ${errors[col.id] ? 'error' : ''}`}
                  required={col.required}
                  min={col.validation?.min}
                  max={col.validation?.max}
                />
              )}
              {errors[col.id] && <p className="error-message">{errors[col.id]}</p>}
            </div>
          ))}

          {submitError && <p className={`${theme.errorColor} text-sm text-center py-2`}>{submitError}</p>}
        </div>

        {/* Actions */}
        <div className={`flex justify-end gap-3 px-6 py-4 border-t ${theme.tableBorder} ${theme.controlBg}`}>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className={`${theme.buttonSecondary} px-4 py-2 rounded transition`}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={`${theme.buttonPrimary} px-4 py-2 rounded transition disabled:opacity-50`}
          >
            {isSubmitting ? 'Saving...' : (Object.keys(initialValues).length > 0 ? 'Update' : 'Add')}
          </button>
        </div>
      </div>
    </div>
  );
});

DynamicFormComponent.displayName = 'DynamicForm';
export default DynamicFormComponent;
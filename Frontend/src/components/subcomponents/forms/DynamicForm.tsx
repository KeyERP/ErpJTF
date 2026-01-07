import { useState, useEffect } from "react";
import { FiX } from "react-icons/fi";

interface Column {
  id: string;
  label: string;
  type?: "string" | "number" | "date" | "boolean" | "enum";
  enumValues?: string[];
}

interface DynamicFormProps {
  columns: Column[];
  onClose: () => void;
  onSubmit: (data: Record<string, any>) => void;
  initialData?: Record<string, any> | null;
}

export default function DynamicForm({ columns, onClose, onSubmit, initialData }: DynamicFormProps) {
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
    setFormData({ ...formData, [id]: value });
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    columns.forEach((col) => {
      if (!formData[col.id] || formData[col.id] === "") {
        newErrors[col.id] = `${col.label} is required`;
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
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">{initialData ? 'Edit Entry' : 'Add New Entry'}</h2>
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
        <div className="p-6 max-h-[500px] overflow-y-auto space-y-4">
          {columns.map((col, index) => (
            <div key={col.id} className="flex flex-col gap-1">
              <label htmlFor={`${col.id}-${index}`} className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {col.label}
              </label>

              {/* Text / Number / Date */}
              {(!col.type || col.type === "string" || col.type === "number" || col.type === "date") && (
                <input
                  id={`${col.id}-${index}`}
                  name={col.id}
                  type={col.type === "number" ? "number" : col.type === "date" ? "date" : "text"}
                  placeholder={`Enter ${col.label}`}
                  value={formData[col.id] || ""}
                  onChange={(e) => handleChange(col.id, e.target.value)}
                  className="border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm text-gray-800 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  aria-label={col.label}
                  required
                />
              )}

              {/* Boolean */}
              {col.type === "boolean" && (
                <select
                  id={`${col.id}-${index}`}
                  name={col.id}
                  value={formData[col.id] === undefined ? "" : String(formData[col.id])}
                  onChange={(e) => handleChange(col.id, e.target.value === 'true')}
                  className="border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  required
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
                  className="border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  required
                  aria-label={col.label}
                >
                  <option value="">Select {col.label}</option>
                  {col.enumValues?.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              )}

              {/* Error Message */}
              {errors[col.id] && (
                <p className="text-red-500 text-xs">{errors[col.id]}</p>
              )}
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            className="px-4 py-2 border rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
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

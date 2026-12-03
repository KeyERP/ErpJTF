import React from 'react';
import { FiAlertTriangle, FiInfo } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'warning' | 'danger' | 'info';
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    type = 'warning',
    loading = false,
    onConfirm,
    onCancel
}) => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    if (!isOpen) return null;

    const iconBg = type === 'danger'
        ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
        : type === 'info'
            ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
            : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400';

    const confirmBtnBg = type === 'danger'
        ? 'bg-red-600 hover:bg-red-700 text-white shadow-red-500/20'
        : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20';

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
            <div className={`w-full max-w-md rounded-2xl p-6 shadow-2xl border ${isDark ? 'bg-gray-900 border-gray-800 text-gray-100' : 'bg-white border-gray-100 text-gray-900'} space-y-5 transition-all`}>
                <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl flex-shrink-0 ${iconBg}`}>
                        {type === 'info' ? (
                            <FiInfo className="w-6 h-6" />
                        ) : (
                            <FiAlertTriangle className="w-6 h-6" />
                        )}
                    </div>
                    <div className="flex-1">
                        <h3 className="text-lg font-bold tracking-tight">{title}</h3>
                        <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-gray-300' : 'text-gray-600'} whitespace-pre-line`}>
                            {message}
                        </p>
                    </div>
                </div>

                <div className="flex justify-end items-center gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'} disabled:opacity-50`}
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading}
                        className={`px-5 py-2 text-sm font-semibold rounded-xl shadow-lg transition-all ${confirmBtnBg} disabled:opacity-50 flex items-center gap-2`}
                    >
                        {loading && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmModal;

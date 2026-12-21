import React, { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiX, FiMail, FiSend, FiLoader } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { authenticatedFetch } from '../utils/api';

interface EmailReportModalProps {
    isOpen: boolean;
    onClose: () => void;
    domain: string;
    reportType: string;
    filters: any;
}

const EmailReportModal: React.FC<EmailReportModalProps> = ({ isOpen, onClose, domain, reportType, filters }) => {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';

    const [email, setEmail] = useState('');
    const [format, setFormat] = useState<'pdf' | 'excel'>('pdf');
    const [sending, setSending] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            toast.error('Recipient email is required');
            return;
        }

        setSending(true);
        try {
            const response = await authenticatedFetch('/api/reports/email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    to: email,
                    domain,
                    reportType,
                    filters,
                    format,
                }),
            });

            const json = await response.json();
            if (response.ok && json.success) {
                toast.success(`Report emailed successfully to ${email}`);
                setEmail('');
                onClose();
            } else {
                toast.error(json.message || 'Failed to email report');
            }
        } catch (err) {
            console.error(err);
            toast.error('Network error. Failed to email report.');
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className={`w-full max-w-md rounded-3xl border ${theme.cardBg} ${theme.borderColor} shadow-2xl p-6 relative overflow-hidden`}>
                <button
                    onClick={onClose}
                    className={`absolute top-4 right-4 p-2 rounded-xl transition-all ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-gray-100 text-gray-500'}`}
                >
                    <FiX size={18} />
                </button>

                <div className="flex items-center gap-3 mb-6">
                    <div className={`p-3 rounded-2xl ${isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-600'}`}>
                        <FiMail size={24} />
                    </div>
                    <div>
                        <h3 className={`text-lg font-black tracking-tight ${theme.textPrimary}`}>Email Report</h3>
                        <p className={`text-xs ${theme.textSecondary} opacity-60 uppercase tracking-widest font-bold`}>
                            {domain} - {reportType.replace(/_/g, ' ')}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="flex flex-col gap-1.5">
                        <label className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                            Recipient Email Address
                        </label>
                        <input
                            type="email"
                            required
                            placeholder="e.g. manager@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={`px-4 py-3 rounded-xl border text-sm focus:ring-2 focus:ring-purple-500/50 outline-none transition-all ${
                                isDark
                                    ? 'bg-slate-800/50 border-slate-700 text-white'
                                    : 'bg-white border-gray-200 text-gray-900 shadow-sm'
                            }`}
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <label className={`text-xs font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                            Export Format
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                            <label
                                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-bold cursor-pointer transition-all ${
                                    format === 'pdf'
                                        ? 'border-purple-500 bg-purple-500/5 text-purple-500'
                                        : isDark
                                        ? 'border-slate-700 bg-transparent text-slate-400 hover:bg-slate-800/30'
                                        : 'border-gray-200 bg-transparent text-gray-500 hover:bg-gray-50'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="emailFormat"
                                    value="pdf"
                                    checked={format === 'pdf'}
                                    onChange={() => setFormat('pdf')}
                                    className="sr-only"
                                />
                                Branded PDF
                            </label>
                            <label
                                className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-sm font-bold cursor-pointer transition-all ${
                                    format === 'excel'
                                        ? 'border-purple-500 bg-purple-500/5 text-purple-500'
                                        : isDark
                                        ? 'border-slate-700 bg-transparent text-slate-400 hover:bg-slate-800/30'
                                        : 'border-gray-200 bg-transparent text-gray-500 hover:bg-gray-50'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="emailFormat"
                                    value="excel"
                                    checked={format === 'excel'}
                                    onChange={() => setFormat('excel')}
                                    className="sr-only"
                                />
                                Excel Worksheet
                            </label>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className={`px-5 py-3 rounded-xl text-sm font-bold border transition-all ${
                                isDark
                                    ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                            }`}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={sending}
                            className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-500/25 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {sending ? (
                                <>
                                    <FiLoader className="animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <FiSend />
                                    Send Email
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EmailReportModal;


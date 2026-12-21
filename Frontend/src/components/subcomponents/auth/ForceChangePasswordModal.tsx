import React, { useState } from 'react';
import { FiLock, FiShield, FiCheckCircle, FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedFetch } from '@/utils/api';
import { useTheme } from '@/contexts/ThemeContext';

export const ForceChangePasswordModal: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If user doesn't need to change password or isn't logged in, don't render modal
  if (!user || !user.must_change_password) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Please enter your current initial password.');
      return;
    }
    if (!newPassword) {
      setError('Please enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current initial password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authenticatedFetch('/api/auth/force-change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          currentPassword,
          newPassword
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to update password');
      }

      toast.success('Password updated successfully! Welcome to VIS ERP.');
      updateUser({ must_change_password: false });
    } catch (err: any) {
      console.error('[ForceChangePassword] Error:', err);
      setError(err.message || 'Failed to update password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className={`relative w-full max-w-md rounded-2xl border shadow-2xl transition-all my-auto p-6 ${
        isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-gray-200 text-gray-800'
      }`}>
        {/* Top Header Badge */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6">
          <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-500 border border-amber-500/20">
            <FiShield className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">
            First Login Password Change Required
          </h3>
          <p className="text-xs text-gray-500 dark:text-slate-400 max-w-xs">
            For security purposes, you must change your temporary initial password before accessing the system.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
            <FiAlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          {/* User Email */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1 text-gray-500 dark:text-slate-400">
              Account Email
            </label>
            <input
              type="text"
              readOnly
              value={user.email}
              className="w-full px-3 py-2 text-sm rounded-lg border bg-gray-100 dark:bg-slate-800/80 border-gray-200 dark:border-slate-700 text-gray-500 cursor-not-allowed"
            />
          </div>

          {/* Current Initial Password */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1 text-gray-700 dark:text-slate-200">
              Current Initial Password <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
              <input
                type={showCurrent ? 'text' : 'password'}
                placeholder="Enter initial dummy password"
                autoComplete="new-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 flex items-center justify-center transition-colors"
                title={showCurrent ? "Hide password" : "Show password"}
              >
                {showCurrent ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1 text-gray-700 dark:text-slate-200">
              New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
              <input
                type={showNew ? 'text' : 'password'}
                placeholder="Enter at least 6 characters"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 flex items-center justify-center transition-colors"
                title={showNew ? "Hide password" : "Show password"}
              >
                {showNew ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1 text-gray-700 dark:text-slate-200">
              Confirm New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative flex items-center">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none w-4 h-4" />
              <input
                type={showConfirm ? 'text' : 'password'}
                placeholder="Re-enter new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 p-1 flex items-center justify-center transition-colors"
                title={showConfirm ? "Hide password" : "Show password"}
              >
                {showConfirm ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 space-y-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-bold rounded-xl bg-amber-500 text-white hover:bg-amber-600 transition-colors shadow-lg shadow-amber-500/20 disabled:opacity-50"
            >
              <FiCheckCircle className="w-4 h-4" />
              <span>{submitting ? 'Updating Password...' : 'Update Password & Access System'}</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="w-full py-2 text-xs text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200 underline text-center"
            >
              Cancel & Log Out
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ForceChangePasswordModal;

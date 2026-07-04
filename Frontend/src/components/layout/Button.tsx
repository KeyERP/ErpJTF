// src/components/layout/Button.tsx
import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}

export default function Button({ children, onClick, variant = 'primary' }: ButtonProps) {
  const { theme } = useTheme();
  const baseClasses = 'px-4 py-2 rounded font-medium transition-colors';
  const primaryClasses = `${theme.chartColors.orange} ${theme.textLight} hover:opacity-80`;
  const secondaryClasses = `${theme.textPrimary} border border-current hover:bg-gray-100`;

  return (
    <button onClick={onClick} className={`${baseClasses} ${variant === 'primary' ? primaryClasses : secondaryClasses}`}>
      {children}
    </button>
  );
}


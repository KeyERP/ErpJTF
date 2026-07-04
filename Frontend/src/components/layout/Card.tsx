// src/components/layout/Card.tsx
import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

interface CardProps {
  title: string;
  children: React.ReactNode;
  className?: string; // Add optional className
}

export default function Card({ title, children, className = '' }: CardProps) {
  const { theme } = useTheme();
  return (
    <div className={`${theme.cardBg} rounded-lg shadow-md p-6 mb-4 border ${className}`}>
      <h3 className={`${theme.textPrimary} text-lg font-semibold mb-4`}>{title}</h3>
      <div>{children}</div>
    </div>
  );
}


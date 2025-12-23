// src/pages/reports.tsx
import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

export default function Reports() {
  const { theme } = useTheme();
  return (
    <div className={`${theme.textPrimary} p-6`}>
      <h2 className="text-2xl font-bold mb-6">Reports Page</h2>
      <p>Reports and analytics content here.</p>
    </div>
  );
}
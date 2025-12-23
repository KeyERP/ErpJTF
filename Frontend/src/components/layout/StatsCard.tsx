// src/components/layout/StatsCard.jsx
import React from 'react';
import { useTheme } from '../../contexts/ThemeContext';

export default function StatsCard() {
  const { theme } = useTheme();

  // Theme-aware stat colors
  const statColors = {
    users: theme.chartColors.blue,
    uptime: theme.chartColors.green,
    orders: theme.chartColors.orange,
    revenue: theme.chartColors.red,
  };

  const stats = [
    { value: '1,234', label: 'Active Users', color: statColors.users },
    { value: '98%', label: 'Uptime', color: statColors.uptime },
    { value: '456', label: 'Orders Today', color: statColors.orders },
    { value: '$12,345', label: 'Revenue', color: statColors.revenue },
  ];

  return (
    <div className={`${theme.cardBg} rounded-lg shadow-md p-6`}>
      <h3 className={`text-lg font-semibold mb-4 ${theme.textSecondary}`}>System Metrics</h3>
      <div className="grid grid-cols-2 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="text-center">
            <p className={`text-2xl font-bold text-[${stat.color.slice(1)}]`}>{stat.value}</p>
            <p className={`text-sm ${theme.textLight}`}>{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
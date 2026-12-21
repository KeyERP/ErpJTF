// src/components/layout/Chart.tsx

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTheme } from '../../contexts/ThemeContext';

interface ChartProps {
  data: Array<{ name: string; value: number }>;
  title: string;
}

export default function Chart({ data, title }: ChartProps) {
  const { theme } = useTheme();
  return (
    <div className={`${theme.cardBg} p-4 rounded-lg`}>
      <h3 className={`${theme.textPrimary} text-md font-semibold mb-4`}>{title}</h3>
      <ResponsiveContainer width="100%" height={300} minWidth={0} minHeight={0}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" /> {/* Or use theme */}
          <XAxis dataKey="name" stroke="#666" />
          <YAxis stroke="#666" />
          <Tooltip />
          <Line type="monotone" dataKey="value" stroke={theme.chartColors.blue} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}


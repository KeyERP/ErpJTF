import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import Card from '../components/layout/Card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from 'recharts';

// Sample data
const salesData = [
  { name: 'Jan', value: 400 },
  { name: 'Feb', value: 300 },
  { name: 'Mar', value: 500 },
  { name: 'Apr', value: 450 },
  { name: 'May', value: 600 },
  { name: 'Jun', value: 550 },
  { name: 'Jul', value: 700 },
  { name: 'Aug', value: 850 },
  { name: 'Sep', value: 950 },
];

const customerVisitsData = [
  { name: 'New', visits: 120 },
  { name: 'Returning', visits: 80 },
  { name: 'Prospects', visits: 200 },
];

const salesDistributionData = [
  { name: 'Electronics', value: 400 },
  { name: 'Clothing', value: 300 },
  { name: 'Books', value: 300 },
  { name: 'Others', value: 200 },
];

const tableColumns = [
  { id: 'name', label: 'Customer Name', align: 'left' as const },
  { id: 'sales', label: 'Total Sales', align: 'right' as const },
];

const tableRows = [
  { name: 'John Doe', sales: '$1,000' },
  { name: 'Jane Smith', sales: '$1,500' },
];

const Dashboard: React.FC = () => {
  const { theme, switchTheme } = useTheme();
  const COLORS = [theme.chartColors.orange, theme.chartColors.green, theme.chartColors.blue, theme.chartColors.red];

  return (
    <div className={`${theme.textPrimary} `}>
      <h2 className="text-xl font-bold mb-6">ERP Dashboard</h2>

      {/* Quick Actions Card */}
      <Card title="Quick Actions">
        <div className="flex flex-wrap items-center justify-start gap-3 p-4 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <button
            onClick={() => switchTheme('theme_2')}
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors duration-200"
          >
            Switch to Blue Theme
          </button>
          <button
            onClick={() => switchTheme('theme_3')}
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-colors duration-200"
          >
            Switch to Green Theme
          </button>
        </div>
      </Card>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Sales Details - Line Chart */}
        <Card title="Sales Overview" className="w-[400px]">
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke={theme.chartColors.blue} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Customer Visiting - Bar Chart */}
        <Card title="Customer Visits" className="w-[400px]">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={customerVisitsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="name" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip />
              <Bar dataKey="visits" fill={theme.chartColors.green} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Sales Distribution - Pie Chart */}
        <Card title="Sales Distribution" className="w-[400px]">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={salesDistributionData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label
              >
                {salesDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* System Info - Stats Grid */}
        <div className="lg:col-span-1 md:col-span-2">
          <Card title="System Metrics" className="w-[400px]">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold" style={{ color: theme.chartColors.orange }}>1,234</p>
                <p className={`${theme.textLight} text-sm`}>Active Users</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold" style={{ color: theme.chartColors.green }}>98%</p>
                <p className={`${theme.textLight} text-sm`}>Uptime</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold" style={{ color: theme.chartColors.blue }}>456</p>
                <p className={`${theme.textLight} text-sm`}>Orders Today</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold" style={{ color: theme.chartColors.red }}>$12,345</p>
                <p className={`${theme.textLight} text-sm`}>Revenue</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Top Customers - Table */}
        <div className="lg:col-span-2">
          <Card title="Top Customers" className="w-[400px]">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {tableColumns.map((column) => (
                      <th key={column.id} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tableRows.map((row, index) => (
                    <tr key={index}>
                      {tableColumns.map((column) => (
                        <td key={column.id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {row[column.id as keyof typeof row]} {/* TypeScript safe */}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

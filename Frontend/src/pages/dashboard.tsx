import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/layout/ThemeToggle';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import {
  FiTrendingUp, FiDollarSign, FiUsers,
  FiActivity, FiBox, FiAlertCircle, FiClock
} from 'react-icons/fi';
import { fetchDashboardStats, type DashboardStats } from '../services/dashboardService';

// const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const DashboardCard = ({ title, icon: Icon, children, className = '' }: any) => {
  const { theme } = useTheme();
  return (
    <div className={`${theme.cardBg} p-6 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-semibold ${theme.textPrimary}`}>{title}</h3>
        {Icon && <Icon className="text-xl text-blue-500" />}
      </div>
      {children}
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { currentTheme, theme } = useTheme();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    const data = await fetchDashboardStats();
    if (data) {
      setStats(data);
    }
    setLoading(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  const isDark = currentTheme === 'theme_dark_pro';

  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  if (loading) {
    return (
      <div className={`p-6 min-h-screen flex items-center justify-center ${theme.mainBg}`}>
        <p className="text-gray-500">Loading Dashboard...</p>
      </div>
    );
  }

  // Fallback if no stats yet (e.g. API error or empty DB)
  const safeStats: DashboardStats = stats ? {
    ...stats,
    counts: {
      total_invoices: Number(stats.counts.total_invoices || 0),
      total_sales: Number(stats.counts.total_sales || 0),
      paid_amount: Number(stats.counts.paid_amount || 0),
      overdue_amount: Number(stats.counts.overdue_amount || 0),
    },
    sales_trend: stats.sales_trend.map(s => ({ ...s, sales: Number(s.sales) }))
  } : {
    counts: { total_invoices: 0, total_sales: 0, paid_amount: 0, overdue_amount: 0 },
    recent_invoices: [],
    top_items: [],
    sales_trend: []
  };

  // Restoring Mock Data for UI placeholders


  return (
    <motion.div
      className={`p-6 space-y-6 min-h-screen ${theme.mainBg}`}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
            <span className="text-blue-600 dark:text-blue-400">VIS ERP</span> Dashboard
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Overview of your business performance</p>
        </div>

        <div className={`flex items-center gap-4 p-2 rounded-2xl shadow-sm border transition-all duration-300 ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'}`}>
          <ThemeToggle />
          <div className={`h-12 px-6 flex items-center rounded-xl text-sm font-semibold border transition-colors ${isDark ? 'bg-blue-900/30 text-blue-300 border-blue-800' : 'bg-blue-50 text-blue-700 border-blue-100'}`}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </div>


      {/* 1. Invoice Summary Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm">Total Invoices</p>
              <h3 className="text-3xl font-bold mt-1">{safeStats.counts.total_invoices}</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-lg">
              <FiDollarSign className="text-xl" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-blue-100">
            <FiTrendingUp className="mr-1" /> Lifetime Count
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-green-100 text-sm">Total Sales Value</p>
              <h3 className="text-3xl font-bold mt-1">{formatCurrency(safeStats.counts.total_sales)}</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-lg">
              <FiActivity className="text-xl" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-green-100">
            <FiTrendingUp className="mr-1" /> Gross Revenue
          </div>
        </div>

        <div className="bg-gradient-to-r from-red-500 to-pink-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-red-100 text-sm">Payment Status</p>
              <h3 className="text-3xl font-bold mt-1">Pending</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-lg">
              <FiAlertCircle className="text-xl" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-red-100">
            To be implemented
          </div>
        </div>
      </motion.div>

      {/* 2. Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <DashboardCard title="Sales Trend" icon={FiTrendingUp}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={safeStats.sales_trend}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                  <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value: number) => `$${value}`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: currentTheme === 'theme_light' ? '#fff' : '#1f2937', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#8884d8" fillOpacity={1} fill="url(#colorSales)" />
                </AreaChart>
              </ResponsiveContainer>
              {safeStats.sales_trend.length === 0 && <p className="text-center text-gray-400 mt-[-100px]">No sales data yet</p>}
            </div>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Customer Stats (Mock)" icon={FiUsers}>
            <div className="h-64 flex items-center justify-center">
              <p className="text-gray-400">Coming Soon</p>
            </div>
          </DashboardCard>
        </motion.div>
      </div>

      {/* 3. Items & Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <DashboardCard title="Top Selling Items" icon={FiBox}>
            <ul className="space-y-4">
              {safeStats.top_items.length > 0 ? safeStats.top_items.map((item, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600 dark:text-gray-300 font-medium">{item.name}</span>
                  <span className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 px-2 py-1 rounded-full text-xs font-bold">{item.units} units</span>
                </li>
              )) : <p className="text-gray-400 text-sm">No items sold yet</p>}
            </ul>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Recent Invoices" icon={FiClock}>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <th className="pb-3">Invoice #</th>
                    <th className="pb-3">Client</th>
                    <th className="pb-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {safeStats.recent_invoices.map((inv, index) => (
                    <tr key={index} className="text-sm">
                      <td className="py-3 font-medium text-black dark:text-white">{inv.id}</td>
                      <td className="py-3 text-gray-500 dark:text-gray-400">{inv.client}</td>
                      <td className="py-3 text-right font-medium text-black dark:text-white">{formatCurrency(inv.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {safeStats.recent_invoices.length === 0 && <p className="text-gray-400 text-sm mt-4 text-center">No recent invoices</p>}
            </div>
          </DashboardCard>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;

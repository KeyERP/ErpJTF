import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import { fetchDashboardStats } from '../services/dashboardService';
import type { DashboardStats } from '../services/dashboardService';
import ThemeToggle from '../components/layout/ThemeToggle';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  FiTrendingUp, FiTrendingDown, FiDollarSign, FiUsers,
  FiActivity, FiBox, FiAlertCircle, FiClock
} from 'react-icons/fi';

// --- Mock Data ---

const weeklySalesData = [
  { name: 'Mon', sales: 4000 },
  { name: 'Tue', sales: 3000 },
  { name: 'Wed', sales: 2000 },
  { name: 'Thu', sales: 2780 },
  { name: 'Fri', sales: 1890 },
  { name: 'Sat', sales: 2390 },
  { name: 'Sun', sales: 3490 },
];



const monthlySalesData = [
  { name: 'Week 1', sales: 12000 },
  { name: 'Week 2', sales: 15000 },
  { name: 'Week 3', sales: 18000 },
  { name: 'Week 4', sales: 24000 },
];

const fastMovingItems = [
  { name: 'Wireless Mouse', units: 120 },
  { name: 'Mechanical Keyboard', units: 85 },
  { name: 'USB-C Cable', units: 70 },
  { name: 'Monitor 24"', units: 50 },
  { name: 'Laptop Stand', units: 45 },
];

const slowMovingItems = [
  { name: 'Old Webcam', units: 2 },
  { name: 'VGA Cable', units: 3 },
  { name: 'DVD Player', units: 1 },
  { name: 'Fax Machine', units: 0 },
  { name: 'Wired Mouse', units: 5 },
];

const outstandingInvoices = [
  { id: '#INV-001', client: 'Acme Corp', amount: 'Rs 1,200', due: '2 days ago' },
  { id: '#INV-002', client: 'Globex', amount: 'Rs 3,400', due: '5 days ago' },
  { id: '#INV-003', client: 'Soylent', amount: 'Rs 850', due: '1 week ago' },
];

const customerStatsData = [
  { name: 'New Customers', value: 400 },
  { name: 'Returning', value: 300 },
  { name: 'Inactive', value: 100 },
];

const dailyActivities: { time?: string; timestamp?: string; action: string }[] = [
  { time: '09:00 AM', action: 'System Backup Completed' },
  { time: '10:30 AM', action: 'New User Registered: John Doe' },
  { time: '12:15 PM', action: 'Large Order #4829 Received' },
  { time: '02:00 PM', action: 'Meeting with Suppliers' },
];

const COLORS = ['#268ae2', '#1abd30', '#DD1367', '#FD9D24'];

// --- Components ---

const DashboardCard = ({ title, icon: Icon, children, className = '' }: any) => {
  const { theme } = useTheme();
  return (
    <div className={`${theme.cardBg} p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-300 border ${theme.borderColor} ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-lg font-semibold ${theme.textPrimary}`}>{title}</h3>
        {Icon && <Icon className="text-xl text-blue-500" />}
      </div>
      {children}
    </div>
  );
};

function formatActivityTime(dateStr: string) {
  if (!dateStr) return "Just now";
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return "Just now";

  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutesStr = minutes < 10 ? '0' + minutes : minutes;
  const timeStr = `${hours}:${minutesStr} ${ampm}`;

  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (date.toDateString() === now.toDateString()) {
    return timeStr;
  } else if (diffDays <= 1) {
    return `Yesterday, ${timeStr}`;
  } else {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}, ${timeStr}`;
  }
}

const Dashboard: React.FC = () => {
  const { currentTheme, theme } = useTheme();
  console.log('Dashboard rendered', { currentTheme });

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const fetchInProgress = useRef(false);
  const isFirstFetch = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      if (fetchInProgress.current) return; // prevent overlapping fetches
      fetchInProgress.current = true;
      // Only show loading spinner on the very first fetch to avoid card flickering
      if (isFirstFetch.current) {
        setIsLoading(true);
      }
      try {
        const data = await fetchDashboardStats();
        if (data) setStats(data);
      } catch (e) {
        console.error('Dashboard stats fetch error', e);
      } finally {
        if (isFirstFetch.current) {
          setIsLoading(false);
          isFirstFetch.current = false;
        }
        fetchInProgress.current = false;
      }
    };

    // initial fetch
    loadStats();
    // Refresh every 30 seconds — no flickering on background updates
    const interval = setInterval(loadStats, 30000);
    // abort controller for potential fetch cancellations (future use)
    abortControllerRef.current = new AbortController();
    return () => {
      clearInterval(interval);
      abortControllerRef.current?.abort();
    };
  }, []);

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

  const currentCustomerStats = stats?.customer_stats && stats.customer_stats.some(c => c.value > 0)
    ? stats.customer_stats
    : customerStatsData;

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
          <p className={`text-sm ${theme.textSecondary} mt-1`}>Overview of your business performance</p>
        </div>

        <div className={`hidden md:flex items-center gap-4 p-1.5 rounded-2xl border transition-all duration-300 ${theme.cardBg} ${theme.borderColor}`}>
          <ThemeToggle />
          <div className={`h-10 px-4 flex items-center rounded-xl text-sm font-semibold border transition-colors ${isDark ? 'bg-slate-800/50 text-blue-300 border-slate-700' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </div>


      {/* 1. Invoice Summary Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Total Invoices - Goal 14 / 16 Premium Gradient (Blue Theme) */}
        <motion.div
          whileHover={{ y: -5, scale: 1.025, filter: "saturate(1.4) brightness(1.08)" }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className="relative overflow-hidden bg-gradient-to-tr from-[#0A6A9E] via-[#00689D] to-[#2C9ED9] rounded-[2rem] p-5 text-white shadow-[0_20px_50px_rgba(10,106,158,0.5)] border border-white/20 cursor-pointer group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.25),transparent_60%)] opacity-75" />
          <div className="absolute -top-8 -right-8 w-36 h-36 bg-sky-300/30 rounded-full blur-3xl group-hover:scale-150 transition-all duration-500" />
          <div className="relative z-10">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white/75 font-bold uppercase tracking-[0.2em] text-[9px] mb-1">Total Invoices</p>
                <h3 className="text-4xl font-black tracking-tight drop-shadow-lg">
                  {isLoading ? '...' : (stats?.counts?.total_invoices ?? 0).toLocaleString()}
                </h3>
              </div>
              <div className="p-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/30 shadow-lg group-hover:rotate-[15deg] group-hover:scale-110 transition-all duration-200">
                <FiDollarSign className="text-2xl" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-[10px] font-black bg-white/15 w-fit px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10">
              <FiTrendingUp className="mr-1.5 text-base" />
              {(() => { const p = stats?.counts?.total_increment_percent ?? 0; return `${p >= 0 ? '+' : ''}${p}% INCREMENT`; })()}
            </div>
          </div>
        </motion.div>

        {/* Paid Invoices - Goal 3 (Green) */}
        <motion.div
          whileHover={{ y: -5, scale: 1.025, filter: "saturate(1.4) brightness(1.08)" }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className="relative overflow-hidden bg-gradient-to-tr from-[#2E6A2F] via-[#3F9B3E] to-[#4C9F38] rounded-[2rem] p-5 text-white shadow-[0_20px_50px_rgba(76,159,56,0.5)] border border-white/20 cursor-pointer group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_65%)] opacity-70" />
          <div className="absolute -top-8 -right-8 w-36 h-36 bg-emerald-300/30 rounded-full blur-3xl group-hover:scale-150 transition-all duration-500" />
          <div className="relative z-10">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white/75 font-bold uppercase tracking-[0.2em] text-[9px] mb-1">Paid Invoices</p>
                <h3 className="text-4xl font-black tracking-tight drop-shadow-lg">
                  {isLoading ? '...' : `Rs ${Number(stats?.counts?.paid_amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                </h3>
              </div>
              <div className="p-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/30 shadow-lg group-hover:rotate-[15deg] group-hover:scale-110 transition-all duration-200">
                <FiActivity className="text-2xl" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-[10px] font-black bg-white/15 w-fit px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10">
              <FiTrendingUp className="mr-1.5 text-base" />
              {(() => { const p = stats?.counts?.paid_growth_percent ?? 0; return `${p >= 0 ? '+' : ''}${p}% GROWTH`; })()}
            </div>
          </div>
        </motion.div>

        {/* Overdue Invoices - Goal 4 (Red) */}
        <motion.div
          whileHover={{ y: -5, scale: 1.025, filter: "saturate(1.4) brightness(1.08)" }}
          transition={{ type: "spring", stiffness: 500, damping: 22 }}
          className="relative overflow-hidden bg-gradient-to-tr from-[#9B1C2C] via-[#C5192D] to-[#E5243B] rounded-[2rem] p-5 text-white shadow-[0_20px_50px_rgba(229,36,59,0.5)] border border-white/20 cursor-pointer group"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.20),transparent_65%)] opacity-70" />
          <div className="absolute -top-8 -right-8 w-36 h-36 bg-red-300/30 rounded-full blur-3xl group-hover:scale-150 transition-all duration-500" />
          <div className="relative z-10">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-white/75 font-bold uppercase tracking-[0.2em] text-[9px] mb-1">Overdue Invoices</p>
                <h3 className="text-4xl font-black tracking-tight drop-shadow-lg">
                  {isLoading ? '...' : `Rs ${Number(stats?.counts?.overdue_amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                </h3>
              </div>
              <div className="p-3 bg-white/15 backdrop-blur-xl rounded-2xl border border-white/30 shadow-lg group-hover:rotate-[15deg] group-hover:scale-110 transition-all duration-200">
                <FiAlertCircle className="text-2xl" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-[10px] font-black bg-white/15 w-fit px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10">
              <FiTrendingDown className="mr-1.5 text-base" />
              {(() => { const p = stats?.counts?.overdue_reduction_percent ?? 0; return `${p >= 0 ? '+' : ''}${p}% REDUCTION`; })()}
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* 2. Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <DashboardCard title="Weekly Sales" icon={FiTrendingUp}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={(() => {
                  const trend = stats?.sales_trend;
                  const hasRealData = trend && trend.length > 0 && trend.some(d => d.sales > 0);
                  return hasRealData ? trend : weeklySalesData;
                })()}>
                  <defs>
                    <linearGradient id="weeklySalesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#6366F1" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#334155' : '#e2e8f0'} strokeOpacity={isDark ? 0.3 : 0.5} />
                  <XAxis dataKey="name" stroke={isDark ? '#64748b' : '#94a3b8'} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={isDark ? '#64748b' : '#94a3b8'} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value: number) => `Rs ${value}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#1e293b' : '#ffffff',
                      borderRadius: '12px',
                      border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                      color: isDark ? '#f8fafc' : '#0f172a'
                    }}
                    itemStyle={{ color: isDark ? '#cbd5e1' : '#475569' }}
                    labelStyle={{ color: isDark ? '#94a3b8' : '#64748b', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="sales" fill="url(#weeklySalesGradient)" radius={[6, 6, 0, 0]} minPointSize={5} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Monthly Sales Trend" icon={FiActivity}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={stats?.monthly_sales_trend && stats.monthly_sales_trend.length > 0 ? stats.monthly_sales_trend : monthlySalesData}>
                  <defs>
                    <linearGradient id="colorSalesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={isDark ? 0.35 : 0.25} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorSalesStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6366F1" />
                      <stop offset="100%" stopColor="#A855F7" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#334155' : '#e2e8f0'} strokeOpacity={isDark ? 0.3 : 0.5} />
                  <XAxis dataKey="name" stroke={isDark ? '#64748b' : '#94a3b8'} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke={isDark ? '#64748b' : '#94a3b8'} fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value: number) => `Rs ${value}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#1e293b' : '#ffffff',
                      borderRadius: '12px',
                      border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                      color: isDark ? '#f8fafc' : '#0f172a'
                    }}
                    itemStyle={{ color: isDark ? '#cbd5e1' : '#475569' }}
                    labelStyle={{ color: isDark ? '#94a3b8' : '#64748b', fontWeight: 'bold' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="url(#colorSalesStroke)"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorSalesGradient)"
                    activeDot={{ r: 6, stroke: isDark ? '#0f172a' : '#ffffff', strokeWidth: 2, fill: '#A855F7' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </DashboardCard>
        </motion.div>
      </div>

      {/* 3. Inventory & Items */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={itemVariants}>
          <DashboardCard title="Fast Moving Items" icon={FiBox}>
            <ul className="space-y-4">
              {(stats?.top_items && stats.top_items.length > 0 ? stats.top_items : fastMovingItems).map((item, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <span className={`${theme.textPrimary} font-medium`}>{item.name}</span>
                  <span className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-lg text-xs font-semibold">{Number(item.units).toLocaleString()} units</span>
                </li>
              ))}
            </ul>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Slow Moving Items" icon={FiBox}>
            <ul className="space-y-4">
              {(stats?.slow_items && stats.slow_items.length > 0 ? stats.slow_items : slowMovingItems).map((item, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <span className={`${theme.textPrimary} font-medium`}>{item.name}</span>
                  <span className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-2 py-1 rounded-lg text-xs font-semibold">{Number(item.units).toLocaleString()} units</span>
                </li>
              ))}
            </ul>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Customer Stats" icon={FiUsers}>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart>
                  <Pie
                    data={currentCustomerStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {currentCustomerStats.map((_, index) => (
                      <Cell key={`cell - ${index} `} fill={COLORS[index % COLORS.length]} />
                    ))}

                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              {currentCustomerStats.map((entry, index) => (
                <div key={index}>
                  <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-gray-500">{entry.name} ({entry.value})</span>
                </div>
              ))}
            </div>
          </DashboardCard>
        </motion.div>
      </div>

      {/* 4. Bottom Section: Outstanding & Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <DashboardCard title="Outstanding Invoices" icon={FiAlertCircle}>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className={`border-b ${theme.borderColor} text-left text-xs font-semibold uppercase tracking-wider ${theme.textSecondary}`}>
                    <th className="pb-3 pl-2">Invoice ID</th>
                    <th className="pb-3">Client</th>
                    <th className="pb-3 text-right">Amount</th>
                    <th className="pb-3 text-right">Due Date</th>
                    <th className="pb-3 text-right pr-2">Action</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {(stats?.recent_invoices && stats.recent_invoices.length > 0 ? stats.recent_invoices : outstandingInvoices).map((inv, index) => (
                    <tr key={index} className="text-sm group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className={`py-3 pl-2 font-medium ${theme.textPrimary}`}>{inv.id}</td>
                      <td className={`py-3 font-medium ${theme.textPrimary}`}>{inv.client}</td>
                      <td className={`py-3 text-right font-medium ${theme.textPrimary}`}>
                        {typeof inv.amount === 'number' ? `Rs ${Number(inv.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : inv.amount}
                      </td>
                      <td className="py-3 text-right text-red-500 font-medium">
                        {inv.due && !isNaN(Date.parse(inv.due)) ? new Date(inv.due).toLocaleDateString() : inv.due}
                      </td>
                      <td className="py-3 text-right pr-2">
                        <button className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-semibold text-xs transition-colors">Remind</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Daily Activities" icon={FiClock}>
            <div className="space-y-6">
              {(stats?.daily_activities && stats.daily_activities.length > 0 ? stats.daily_activities : dailyActivities).map((activity, index, arr) => (
                <div key={index} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-blue-50 dark:ring-blue-900/20"></div>
                    {index !== arr.length - 1 && <div className={`w-0.5 h-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'} mt-2`}></div>}
                  </div>
                  <div>
                    <p className={`text-xs ${theme.textSecondary}`}>{activity.timestamp ? formatActivityTime(activity.timestamp) : activity.time}</p>
                    <p className={`text-sm font-medium ${theme.textPrimary} mt-0.5`}>{activity.action}</p>
                  </div>
                </div>
              ))}
            </div>
          </DashboardCard>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;

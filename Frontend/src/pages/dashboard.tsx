import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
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
  { id: '#INV-001', client: 'Acme Corp', amount: '$1,200', due: '2 days ago' },
  { id: '#INV-002', client: 'Globex', amount: '$3,400', due: '5 days ago' },
  { id: '#INV-003', client: 'Soylent', amount: '$850', due: '1 week ago' },
];

const customerStatsData = [
  { name: 'New Customers', value: 400 },
  { name: 'Returning', value: 300 },
  { name: 'Inactive', value: 100 },
];

const dailyActivities = [
  { time: '09:00 AM', action: 'System Backup Completed' },
  { time: '10:30 AM', action: 'New User Registered: John Doe' },
  { time: '12:15 PM', action: 'Large Order #4829 Received' },
  { time: '02:00 PM', action: 'Meeting with Suppliers' },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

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

const Dashboard: React.FC = () => {
  const { currentTheme, theme } = useTheme();
  console.log('Dashboard rendered', { currentTheme });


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
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-blue-100 text-sm">Total Invoices</p>
              <h3 className="text-3xl font-bold mt-1">1,284</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-lg">
              <FiDollarSign className="text-xl" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-blue-100">
            <FiTrendingUp className="mr-1" /> +12% from last month
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-green-100 text-sm">Paid Invoices</p>
              <h3 className="text-3xl font-bold mt-1">$42,593</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-lg">
              <FiActivity className="text-xl" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-green-100">
            <FiTrendingUp className="mr-1" /> +8% from last month
          </div>
        </div>

        <div className="bg-gradient-to-r from-red-500 to-pink-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-red-100 text-sm">Overdue Invoices</p>
              <h3 className="text-3xl font-bold mt-1">$3,102</h3>
            </div>
            <div className="p-2 bg-white/20 rounded-lg">
              <FiAlertCircle className="text-xl" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm text-red-100">
            <FiTrendingDown className="mr-1" /> -2% from last month
          </div>
        </div>
      </motion.div>

      {/* 2. Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <DashboardCard title="Weekly Sales" icon={FiTrendingUp}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={weeklySalesData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                  <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value: number) => `$${value} `} />
                  <Tooltip
                    contentStyle={{ backgroundColor: currentTheme === 'theme_light' ? '#fff' : '#1f2937', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Bar dataKey="sales" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Monthly Sales Trend" icon={FiActivity}>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={monthlySalesData}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.1} />
                  <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value: number) => `$${value} `} />
                  <Tooltip
                    contentStyle={{ backgroundColor: currentTheme === 'theme_light' ? '#fff' : '#1f2937', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Area type="monotone" dataKey="sales" stroke="#8884d8" fillOpacity={1} fill="url(#colorSales)" />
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
              {fastMovingItems.map((item, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <span className={`${theme.textPrimary} font-medium`}>{item.name}</span>
                  <span className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-lg text-xs font-semibold">{item.units} units</span>
                </li>
              ))}
            </ul>
          </DashboardCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <DashboardCard title="Slow Moving Items" icon={FiBox}>
            <ul className="space-y-4">
              {slowMovingItems.map((item, index) => (
                <li key={index} className="flex justify-between items-center text-sm">
                  <span className={`${theme.textPrimary} font-medium`}>{item.name}</span>
                  <span className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-2 py-1 rounded-lg text-xs font-semibold">{item.units} units</span>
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
                    data={customerStatsData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {customerStatsData.map((_, index) => (
                      <Cell key={`cell - ${index} `} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              {customerStatsData.map((entry, index) => (
                <div key={index}>
                  <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-gray-500">{entry.name}</span>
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
                  {outstandingInvoices.map((inv, index) => (
                    <tr key={index} className="text-sm group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className={`py-3 pl-2 font-medium ${theme.textPrimary}`}>{inv.id}</td>
                      <td className={`py-3 font-medium ${theme.textPrimary}`}>{inv.client}</td>
                      <td className={`py-3 text-right font-medium ${theme.textPrimary}`}>{inv.amount}</td>
                      <td className="py-3 text-right text-red-500 font-medium">{inv.due}</td>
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
              {dailyActivities.map((activity, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-blue-50 dark:ring-blue-900/20"></div>
                    {index !== dailyActivities.length - 1 && <div className={`w-0.5 h-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'} mt-2`}></div>}
                  </div>
                  <div>
                    <p className={`text-xs ${theme.textSecondary}`}>{activity.time}</p>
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
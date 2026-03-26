import React from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from '../components/layout/ThemeToggle';
import { useAuth } from '../contexts/AuthContext';
import {
  FiTrendingUp, FiDollarSign,
  FiAlertCircle, FiShoppingBag, FiTruck, FiStar, FiShoppingCart, FiArrowRight
} from 'react-icons/fi';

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

const CustomerDashboard = () => {
  const { theme } = useTheme();
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-purple-100 text-sm">My Orders</p>
          <h3 className="text-3xl font-bold mt-1">12</h3>
          <div className="mt-4 flex items-center text-sm text-purple-100"><FiShoppingBag className="mr-2" /> 2 Orders in progress</div>
        </div>
        <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-emerald-100 text-sm">Loyalty Points</p>
          <h3 className="text-3xl font-bold mt-1">2,450</h3>
          <div className="mt-4 flex items-center text-sm text-emerald-100"><FiStar className="mr-2" /> Platinum Member</div>
        </div>
        <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-amber-100 text-sm">Active Invoices</p>
          <h3 className="text-3xl font-bold mt-1">$450.00</h3>
          <div className="mt-4 flex items-center text-sm text-amber-100"><FiDollarSign className="mr-2" /> Due in 5 days</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DashboardCard title="Recent Orders" icon={FiShoppingBag}>
          <div className="space-y-4">
            {[
              { id: '#ORD-9283', status: 'Shipped', item: 'Wireless Keyboard x1', date: 'Oct 12, 2023' },
              { id: '#ORD-9284', status: 'Processing', item: 'USB-C Hub x2', date: 'Oct 14, 2023' },
              { id: '#ORD-9285', status: 'Delivered', item: 'Laptop Stand x1', date: 'Oct 10, 2023' },
            ].map((ord, i) => (
              <div key={i} className={`flex justify-between items-center p-4 rounded-xl border ${theme.borderColor}`}>
                <div>
                  <p className={`font-bold ${theme.textPrimary}`}>{ord.id}</p>
                  <p className={`text-xs ${theme.textSecondary}`}>{ord.item} • {ord.date}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${ord.status === 'Delivered' ? 'bg-green-100 text-green-700' : ord.status === 'Shipped' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                  {ord.status}
                </span>
              </div>
            ))}
          </div>
        </DashboardCard>

        <motion.div
          whileHover={{ scale: 1.01 }}
          className={`p-8 rounded-3xl border ${theme.borderColor} ${theme.cardBg} flex flex-col justify-between relative overflow-hidden group`}
        >
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl group-hover:bg-blue-500/10 transition-colors" />
          
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-white mb-6 shadow-xl shadow-blue-500/30">
              <FiShoppingCart size={32} />
            </div>
            <h3 className={`text-2xl font-black mb-3 ${theme.headingText}`}>Request New Products</h3>
            <p className={`text-base ${theme.textSecondary} max-w-sm leading-relaxed mb-8`}>
              Browse our internal catalog for exclusive items and request custom quote pricing for your business needs.
            </p>
          </div>

          <div className="relative z-10">
            <button
              onClick={() => window.location.href = '/crm/catalog'}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/25 active:scale-95 flex items-center gap-3"
            >
              Enter Product Catalog
              <FiArrowRight />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const SupplierDashboard = () => {
  const { theme } = useTheme();
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-r from-rose-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-rose-100 text-sm">Active Supplies</p>
          <h3 className="text-3xl font-bold mt-1">8</h3>
          <div className="mt-4 flex items-center text-sm text-rose-100"><FiTruck className="mr-2" /> 3 Deliveries today</div>
        </div>
        <div className="bg-gradient-to-r from-blue-500 to-cyan-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-blue-100 text-sm">Pending Invoices</p>
          <h3 className="text-3xl font-bold mt-1">$1,840.50</h3>
          <div className="mt-4 flex items-center text-sm text-blue-100"><FiDollarSign className="mr-2" /> Waiting for approval</div>
        </div>
        <div className="bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <p className="text-violet-100 text-sm">Performance Score</p>
          <h3 className="text-3xl font-bold mt-1">98%</h3>
          <div className="mt-4 flex items-center text-sm text-violet-100"><FiTrendingUp className="mr-2" /> Top Rated Supplier</div>
        </div>
      </div>

      <DashboardCard title="Supply Requests" icon={FiShoppingBag}>
        <div className="space-y-4">
          {[
            { id: '#REQ-101', item: 'Office Chairs x20', date: 'Oct 15, 2023', priority: 'High' },
            { id: '#REQ-102', item: 'Whiteboards x5', date: 'Oct 16, 2023', priority: 'Normal' },
            { id: '#REQ-103', item: 'Desk Lamps x15', date: 'Oct 17, 2023', priority: 'Normal' },
          ].map((req, i) => (
            <div key={i} className={`flex justify-between items-center p-4 rounded-xl border ${theme.borderColor}`}>
              <div>
                <p className={`font-bold ${theme.textPrimary}`}>{req.id}</p>
                <p className={`text-xs ${theme.textSecondary}`}>{req.item} • {req.date}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${req.priority === 'High' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                {req.priority} Priority
              </span>
            </div>
          ))}
        </div>
      </DashboardCard>
    </div>
  );
};

const ClientDashboard: React.FC = () => {
  const { theme } = useTheme();
  const { user, isCustomer, isSupplier } = useAuth();

  return (
    <motion.div
      className={`p-6 space-y-6 min-h-screen ${theme.mainBg}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-extrabold tracking-tight ${theme.headingText}`}>
            Welcome back, <span className="text-blue-600 dark:text-blue-400">{user?.name}</span>
          </h1>
          <p className={`text-sm ${theme.textSecondary} mt-1`}>
            {isCustomer ? 'Your customer portal overview' : isSupplier ? 'Your supplier portal overview' : 'Client side portal overview'}
          </p>
        </div>

        <div className={`hidden md:flex items-center gap-4 p-1.5 rounded-2xl border transition-all duration-300 ${theme.cardBg} ${theme.borderColor}`}>
          <ThemeToggle />
          <div className="h-10 px-4 flex items-center rounded-xl text-sm font-semibold border border-transparent">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
      </div>

      {isCustomer ? (
        <CustomerDashboard />
      ) : isSupplier ? (
        <SupplierDashboard />
      ) : (
        <div className="text-center py-20">
          <FiAlertCircle className="mx-auto text-4xl text-gray-400 mb-4" />
          <p className="text-gray-500">Dashboard not available for your role.</p>
        </div>
      )}
    </motion.div>
  );
};

export default ClientDashboard;

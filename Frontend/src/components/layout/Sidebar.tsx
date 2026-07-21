import React, { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiGrid,
  FiLayers,
  FiShoppingCart,
  FiArchive,
  FiBarChart2,
  FiChevronRight,
  FiBox,
  FiUsers,
  FiTruck,
  FiBriefcase,
  FiUser,
  FiShield,
  FiSettings,
  FiPackage,
  FiTarget,
  FiMapPin,
  FiLogOut,
  FiTruck as FiFleet,
  FiDollarSign,
  FiCreditCard,
  FiList,
  FiPercent,
  FiRefreshCcw,
  FiTrendingUp,
  FiCrosshair,
  FiFileText,
  FiDatabase,
  FiNavigation,
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiSliders,
  FiActivity
} from 'react-icons/fi';

const Sidebar: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const { user, logout: contextLogout, isAdmin, isManager } = useAuth();
  const navigate = useNavigate();
  const [isMasterOpen, setIsMasterOpen] = useState(false);
  const [isSalesOpen, setIsSalesOpen] = useState(false);
  const [isSupplyOpen, setIsSupplyOpen] = useState(false);
  const [isSrmOpen, setIsSrmOpen] = useState(false);
  const [isCrmOpen, setIsCrmOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isDemandOpen, setIsDemandOpen] = useState(false);
  const [isDemandDistOpen, setIsDemandDistOpen] = useState(false);
  const [isProductionOpen, setIsProductionOpen] = useState(false);
  const [isProcurementOpen, setIsProcurementOpen] = useState(false);
  const [isWmsOpen, setIsWmsOpen] = useState(false);
  const isDark = currentTheme === 'theme_dark_pro';

  const navItemClasses = (isActive: boolean) => `
    flex items-center gap-3 py-3 px-4 rounded-xl transition-all duration-300 group
    ${isActive
      ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
      : isDark ? 'hover:bg-gray-800/50 text-gray-400 hover:text-gray-200' : 'hover:bg-gray-100 text-gray-600 hover:text-gray-900'
    }
    relative
  `;

  const activeIndicator = (isActive: boolean) => isActive && (
    <motion.div
      layoutId="activeIndicator"
      className="absolute left-0 w-1 h-6 bg-blue-500 rounded-r-full"
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    />
  );

  const handleLogout = () => {
    contextLogout();
    navigate('/login');
  };

  return (
    <aside className={`w-64 h-screen ${theme.navbarBg} flex flex-col fixed shadow-xl border-r ${isDark ? 'border-gray-800' : 'border-gray-200'} z-50`}>
      {/* Brand Header */}
      <div className="p-6 mb-2 shrink-0">
        <Link to="/dashboard" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center">
            <img
              src="/IT_logo.png"
              alt="IT Logo"
              className="w-12 h-12 object-contain"
            />
          </div>

          <h2
            className={`text-xl font-bold tracking-tight ${isDark ? "text-white" : "text-gray-900"
              }`}
          >
            VIS ERP
          </h2>
        </Link>
      </div>


      {/* Navigation Container */}
      <nav className="flex-1 px-4 py-2 overflow-y-auto custom-scrollbar">
        <div className="space-y-6">
          {/* Client Portal Group - For Customers/Suppliers */}
          {(user?.role === 'customer' || user?.role === 'supplier') && (
            <div className="animate-in fade-in slide-in-from-left-4 duration-500">
              <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Client Portal</p>
              <ul className="space-y-1">
                {user?.role === 'customer' && (
                  <li>
                    <NavLink to="/crm/catalog" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiShoppingCart className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Product Catalog</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                )}
                {user?.role === 'supplier' && (
                  <>
                    <li>
                      <NavLink to="/srm/catalog" className={({ isActive }) => navItemClasses(isActive)}>
                        {({ isActive }) => (
                          <>
                            {activeIndicator(isActive)}
                            <FiBox className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                            <span className="font-semibold text-sm">Procurement Catalog</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                    <li>
                      <NavLink to="/srm/offers" className={({ isActive }) => navItemClasses(isActive)}>
                        {({ isActive }) => (
                          <>
                            {activeIndicator(isActive)}
                            <FiTruck className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                            <span className="font-semibold text-sm">My Quotes</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                    <li>
                      <NavLink to="/demand-distribution/requests" className={({ isActive }) => navItemClasses(isActive)}>
                        {({ isActive }) => (
                          <>
                            {activeIndicator(isActive)}
                            <FiFileText className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                            <span className="font-semibold text-sm">Demand Requests</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  </>
                )}
              </ul>
            </div>
          )}

          {/* Operational Group - Only for Admins/Managers */}
          {(isAdmin || isManager) && (
            <div>
              <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>Operational</p>
              <ul className="space-y-1">
                {/* Master Group */}
                <li>
                  <button
                    onClick={() => setIsMasterOpen(!isMasterOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiLayers className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Master</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isMasterOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isMasterOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          // { to: "/master/stock-item", label: "Stock Item", icon: FiBox },
                          // { to: "/master/customer", label: "Customer", icon: FiUsers },
                          // { to: "/master/supplier", label: "Supplier", icon: FiTruck },
                          // { to: "/master/fleet-registration", label: "Fleet Registration", icon: FiFleet },
                          // { to: "/master/departments", label: "Department", icon: FiBriefcase },
                          // { to: "/master/section", label: "Section", icon: FiTarget },
                          // { to: "/master/employee", label: "Employee", icon: FiUser },
                          // { to: "/master/tax-creation", label: "Tax Creation", icon: FiShield },
                          // { to: "/master/plant-registration", label: "Plant Registration", icon: FiPackage },
                          // { to: "/master/equipment-registration", label: "Equipment", icon: FiSettings },
                          // { to: "/master/warehouse", label: "Warehouse", icon: FiMapPin },
                          // { to: "/master/location", label: "Locations", icon: FiMapPin },
                          // { to: "/master/users", label: "Users", icon: FiSettings },
                          { to: "/master/stock-item", label: "Stock Item", icon: FiBox },
                          { to: "/master/customer", label: "Customer", icon: FiUsers },
                          { to: "/master/supplier", label: "Supplier", icon: FiTruck },
                          { to: "/master/plant-registration", label: "Plant Registration", icon: FiPackage },
                          { to: "/master/equipment-registration", label: "Equipment Reg", icon: FiSettings },
                          { to: "/master/fleet-registration", label: "Fleet Registration", icon: FiFleet },
                          { to: "/master/warehouse", label: "Warehouse", icon: FiMapPin },
                          { to: "/master/location", label: "Locations", icon: FiMapPin },
                          { to: "/master/departments", label: "Department", icon: FiBriefcase },
                          { to: "/master/section", label: "Section", icon: FiTarget },
                          { to: "/master/employee", label: "Employee", icon: FiUser },
                          { to: "/master/users", label: "Users", icon: FiSettings },
                          { to: "/master/tax-creation", label: "Tax Creation", icon: FiShield },

                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                              `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Sales Group */}
                <li>
                  <button
                    onClick={() => setIsSalesOpen(!isSalesOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiShoppingCart className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Sales</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isSalesOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isSalesOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/sales/invoices", label: "All Invoices", icon: FiLayers },
                          { to: "/sales/sales-orders", label: "Sales Orders", icon: FiFileText },
                          { to: "/sales/customer-payments", label: "Payments", icon: FiDollarSign },
                          { to: "/sales/credit-notes", label: "Credit Notes", icon: FiCreditCard },
                          { to: "/sales/credit-limits", label: "Credit Limits", icon: FiList },
                          { to: "/sales/bill-types", label: "Bill Types", icon: FiSettings },
                          { to: "/sales/special-discounts", label: "Special Discounts", icon: FiPercent },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Logistics Group */}
                <li>
                  <button
                    onClick={() => setIsSupplyOpen(!isSupplyOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                       bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                     `}
                  >
                    <div className="flex items-center gap-3">
                      <FiTruck className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Logistics</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isSupplyOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isSupplyOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/sales/dispatch-notes", label: "Dispatch Notes", icon: FiTruck },
                          { to: "/sales/delivery-orders/list", label: "Delivery Orders", icon: FiList },
                          { to: "/sales/balance-orders", label: "Balance Orders", icon: FiList },
                          { to: "/sales/material-returns", label: "Material Returns", icon: FiRefreshCcw },
                          { to: "/sales/return-notes", label: "Return Notes", icon: FiRefreshCcw },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* CRM Group */}
                <li>
                  <button
                    onClick={() => setIsCrmOpen(!isCrmOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiUsers className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">CRM</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isCrmOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isCrmOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/crm/catalog", label: "Catalog", icon: FiGrid },
                          { to: "/crm/requests", label: "Requests", icon: FiList },
                          { to: "/crm/price-rules", label: "Price Rules", icon: FiPercent },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* SRM Group */}
                <li>
                  <button
                    onClick={() => setIsSrmOpen(!isSrmOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiTruck className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">SRM</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isSrmOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isSrmOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/srm/management", label: "SRM Management", icon: FiSettings },
                          { to: "/srm/pos", label: "Purchase Orders", icon: FiFileText },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Inventory Group */}
                <li>
                  <button
                    onClick={() => setIsInventoryOpen(!isInventoryOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiArchive className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Inventory</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isInventoryOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isInventoryOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/inventory/balances", label: "Stock Balances", icon: FiBox },
                          { to: "/inventory/grn", label: "Goods Received", icon: FiLayers },
                          { to: "/inventory/issues", label: "Material Issues", icon: FiLogOut },
                          { to: "/inventory/adjustments", label: "Stock Adjustments", icon: FiSettings },
                          { to: "/inventory/transfers", label: "Stock Transfers", icon: FiTruck },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* WMS Group */}
                <li>
                  <button
                    onClick={() => setIsWmsOpen(!isWmsOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiDatabase className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Warehouse Mgmt</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isWmsOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isWmsOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/wms/setup", label: "Warehouse Setup", icon: FiNavigation },
                          { to: "/wms/balances", label: "Stock Balances", icon: FiBox },
                          { to: "/wms/receive", label: "Goods Receiving", icon: FiArrowDownCircle },
                          { to: "/wms/issue", label: "Goods Issuing", icon: FiArrowUpCircle },
                          { to: "/wms/control", label: "Inventory Control", icon: FiSliders },
                          { to: "/wms/transactions", label: "Transactions", icon: FiActivity },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Demand Forecasting Group */}
                <li>
                  <button
                    onClick={() => setIsDemandOpen(!isDemandOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiTrendingUp className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-[12px]">Demand Forecasting</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isDemandOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isDemandOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/demand-forecasting/entry", label: "Forecast Entry", icon: FiList },
                          //{ to: "/demand-forecasting/review", label: "Review & Adjust", icon: FiLayers },
                          { to: "/demand-forecasting/approvals", label: "Approvals", icon: FiShield },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Demand & Distribution Group */}
                <li>
                  <button
                    onClick={() => setIsDemandDistOpen(!isDemandDistOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiPackage className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Demand & Dist</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isDemandDistOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isDemandDistOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/demand-distribution/requests", label: "Demand Requests", icon: FiList },
                          { to: "/demand-distribution/tracking", label: "Dist Tracking", icon: FiTruck },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Production Group */}
                <li>
                  <button
                    onClick={() => setIsProductionOpen(!isProductionOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiCrosshair className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-[12px]">Production & Planning</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isProductionOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isProductionOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/production/material-requests", label: "Material Requests", icon: FiArchive },
                          { to: "/production/internal-issues", label: "Internal Issues", icon: FiLogOut },
                          { to: "/production/job-orders", label: "Job Orders", icon: FiList },
                          { to: "/production/fgrn", label: "Finished Goods Received", icon: FiPackage },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                //:isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>

                {/* Procurement Group */}
                <li>
                  <button
                    onClick={() => setIsProcurementOpen(!isProcurementOpen)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                      bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <FiBriefcase className="text-lg group-hover:scale-110 transition-transform" />
                      <span className="font-semibold text-sm">Procurement</span>
                    </div>
                    <FiChevronRight className={`transition-transform duration-300 ${isProcurementOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isProcurementOpen && (
                      <motion.ul
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="ml-6 mt-1 space-y-1 overflow-hidden"
                      >
                        {[
                          { to: "/procurement/prf", label: "PRF List", icon: FiList },
                          { to: "/procurement/rfq", label: "RFQ List", icon: FiFileText },
                        ].map((item) => (
                          <li key={item.to}>
                            <NavLink
                              to={item.to}
                              className={({ isActive }) => `
                                 flex items-center gap-3 py-2 px-3 rounded-lg text-[13px] font-medium transition-all duration-200
                                 ${isActive
                                  ? isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-600'
                                  : isDark ? 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/30' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                                }
                               `}
                            >
                              <item.icon className="text-xs" />
                              {item.label}
                            </NavLink>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </li>
              </ul>
            </div>
          )}
          {(isAdmin || isManager) && (
            <div>
              <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Insights</p>
              <ul className="space-y-1">
                <li>
                  <NavLink to="/reports" className={({ isActive }) => navItemClasses(isActive)}>
                    {({ isActive }) => (
                      <>
                        {activeIndicator(isActive)}
                        <FiBarChart2 className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                        <span className="font-semibold text-sm">Reports</span>
                      </>
                    )}
                  </NavLink>
                </li>
              </ul>
            </div>
          )}

        </div>
      </nav >

      {/* Bottom Profile/Signout Section */}
      < div className={`p-4 mt-auto border-t shrink-0 ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
        <div className={`flex items-center gap-3 p-2 rounded-xl transition-all ${isDark ? 'bg-gray-800/40 hover:bg-gray-800/60' : 'bg-gray-50 hover:bg-gray-100'}`}>
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
            {(user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className={`text-xs font-bold truncate ${isDark ? 'text-gray-200' : 'text-gray-900'}`}>
              {user?.name || user?.email?.split('@')[0] || 'Guest User'}
            </p>
            <p className="text-[10px] text-gray-500 truncate">
              {user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Member'}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className={`p-1.5 rounded-lg transition-colors ${isDark ? 'text-gray-500 hover:text-red-400 hover:bg-red-400/10' : 'text-gray-400 hover:text-red-600 hover:bg-red-50'}`}
            title="Sign Out"
          >
            <FiLogOut className="text-lg" />
          </button>
        </div>
      </div >

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: ${isDark ? '#334155' : '#e2e8f0'};
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: ${isDark ? '#475569' : '#cbd5e1'};
        }
      `}</style>
    </aside >
  );
};

export default Sidebar;

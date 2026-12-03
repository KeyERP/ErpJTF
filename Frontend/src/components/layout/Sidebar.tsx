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
  FiArrowRight,
  FiSliders,
  FiActivity,
  FiScissors,
  FiAlertTriangle
} from 'react-icons/fi';

const Sidebar: React.FC = () => {
  const { theme, currentTheme } = useTheme();
  const { user, logout: contextLogout, isAdmin, isManager, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [isMasterOpen, setIsMasterOpen] = useState(false);
  const [isAgentsOpen, setIsAgentsOpen] = useState(false);
  const [isSalesOpen, setIsSalesOpen] = useState(false);
  const [isSupplyOpen, setIsSupplyOpen] = useState(false);
  const [isSrmOpen, setIsSrmOpen] = useState(false);
  const [isCrmOpen, setIsCrmOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const [isDemandOpen, setIsDemandOpen] = useState(false);
  const [isDemandDistOpen, setIsDemandDistOpen] = useState(false);
  const [isProductionOpen, setIsProductionOpen] = useState(false);
  const [isProcurementOpen, setIsProcurementOpen] = useState(false);
  const [isAccountsFinanceOpen, setIsAccountsFinanceOpen] = useState(false);
  const [isRetailSalesOpen, setIsRetailSalesOpen] = useState(false);
  const [isWmsOpen, setIsWmsOpen] = useState(false);
  const isDark = currentTheme === 'theme_dark_pro';

  const filterItems = (items: { to: string; label: string; icon: any; pageId?: string; adminOnly?: boolean }[]) => {
    return items.filter(item => {
      if (item.adminOnly) return isAdmin;
      if (item.pageId) return hasPermission(item.pageId);
      return true;
    });
  };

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
                      <NavLink to="/srm/pos" className={({ isActive }) => navItemClasses(isActive)}>
                        {({ isActive }) => (
                          <>
                            {activeIndicator(isActive)}
                            <FiShoppingCart className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                            <span className="font-semibold text-sm">Purchase Orders</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  </>
                )}
              </ul>
            </div>
          )}

          {/* Agent Portal Group - For Agents */}
          {user?.role === 'agent' && (
            <div className="animate-in fade-in slide-in-from-left-4 duration-500 space-y-6">
              <div>
                <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Agent Hub</p>
                <ul className="space-y-1">
                  <li>
                    <NavLink to="/dashboard" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiGrid className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Agent Dashboard</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </div>

              <div>
                <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Sales Operations</p>
                <ul className="space-y-1">
                  <li>
                    <NavLink to="/sales/invoices/create" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiFileText className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">New Invoice</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/invoices" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiLayers className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">My Invoices</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/sales-orders" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiShoppingCart className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Sales Orders</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/balance-orders" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiList className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Balance Orders</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/credit-notes" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiCreditCard className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Credit Notes</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </div>

              <div>
                <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Logistics & Delivery</p>
                <ul className="space-y-1">
                  <li>
                    <NavLink to="/sales/delivery-orders/create" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiTruck className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Create DO</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/delivery-orders/list" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiList className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Delivery Orders</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/dispatch-notes" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiTruck className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Dispatch Notes</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/sales/material-returns" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiRefreshCcw className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Material Returns</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </div>

              <div>
                <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>Warehouse & Stock</p>
                <ul className="space-y-1">
                  <li>
                    <NavLink to="/inventory/balances" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiBox className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Warehouse Stock</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/inventory/transfers" className={({ isActive }) => navItemClasses(isActive)}>
                      {({ isActive }) => (
                        <>
                          {activeIndicator(isActive)}
                          <FiArrowRight className={`text-lg ${isActive ? 'text-blue-500' : 'group-hover:scale-110 transition-transform'}`} />
                          <span className="font-semibold text-sm">Stock Transfers</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* Operational Group */}
          {user?.role !== 'customer' && user?.role !== 'supplier' && user?.role !== 'agent' && (
            <div>
              <p className={`px-4 mb-3 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-gray-600' : 'text-gray-500'}`}>Operational</p>
              <ul className="space-y-1">
                {/* Master Group */}
                {filterItems([
                  { to: "/master/stock-item", label: "Stock Item", icon: FiBox, pageId: "stock-item" },
                  //{ to: "/master/stock-group-classification", label: "Group Classification", icon: FiLayers, pageId: "stock-item" },
                  { to: "/master/customer", label: "Customer", icon: FiUsers, pageId: "customer" },
                  { to: "/master/supplier", label: "Supplier", icon: FiTruck, pageId: "supplier" },
                  { to: "/master/plant-registration", label: "Plant Registration", icon: FiPackage, pageId: "plant-registration" },
                  { to: "/master/equipment-registration", label: "Equipment Reg", icon: FiSettings, pageId: "equipment-registration" },
                  { to: "/master/fleet-registration", label: "Fleet Registration", icon: FiFleet, pageId: "fleet-registration" },
                  { to: "/master/warehouse", label: "Warehouse", icon: FiMapPin, pageId: "warehouse" },
                  { to: "/master/location", label: "Locations", icon: FiMapPin, pageId: "location" },
                  { to: "/master/departments", label: "Department", icon: FiBriefcase, pageId: "departments" },
                  { to: "/master/section", label: "Section", icon: FiTarget, pageId: "section" },
                  { to: "/master/employee", label: "Employee", icon: FiUser, pageId: "employee" },
                  { to: "/master/users", label: "Users", icon: FiSettings, pageId: "users", adminOnly: true },
                  { to: "/master/tax-creation", label: "Tax Creation", icon: FiShield, pageId: "tax-creation" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/master/stock-item", label: "Stock Item", icon: FiBox, pageId: "stock-item" },
                              //{ to: "/master/stock-group-classification", label: "Group Classification", icon: FiLayers, pageId: "stock-item" },
                              { to: "/master/customer", label: "Customer", icon: FiUsers, pageId: "customer" },
                              { to: "/master/supplier", label: "Supplier", icon: FiTruck, pageId: "supplier" },
                              { to: "/master/plant-registration", label: "Plant Registration", icon: FiPackage, pageId: "plant-registration" },
                              { to: "/master/equipment-registration", label: "Equipment Reg", icon: FiSettings, pageId: "equipment-registration" },
                              { to: "/master/fleet-registration", label: "Fleet Registration", icon: FiFleet, pageId: "fleet-registration" },
                              { to: "/master/warehouse", label: "Warehouse", icon: FiMapPin, pageId: "warehouse" },
                              { to: "/master/location", label: "Locations", icon: FiMapPin, pageId: "location" },
                              { to: "/master/departments", label: "Department", icon: FiBriefcase, pageId: "departments" },
                              { to: "/master/section", label: "Section", icon: FiTarget, pageId: "section" },
                              { to: "/master/employee", label: "Employee", icon: FiUser, pageId: "employee" },
                              { to: "/master/users", label: "Users", icon: FiSettings, pageId: "users", adminOnly: true },
                              { to: "/master/tax-creation", label: "Tax Creation", icon: FiShield, pageId: "tax-creation" },
                            ]).map((item) => (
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
                  )}

                {/* Agents Group */}
                {filterItems([
                  { to: "/admin/agents", label: "Agent Directory", icon: FiUsers, pageId: "agents", adminOnly: true },
                  { to: "/admin/agents/monitoring", label: "Activity Monitoring", icon: FiActivity, pageId: "agents", adminOnly: true },
                  { to: "/agent/dashboard", label: "Agent Portal View", icon: FiTrendingUp, pageId: "agents" },
                ]).length > 0 && (
                    <li>
                      <button
                        onClick={() => setIsAgentsOpen(!isAgentsOpen)}
                        className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                        bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                      `}
                      >
                        <div className="flex items-center gap-3">
                          <FiUsers className="text-lg group-hover:scale-110 transition-transform" />
                          <span className="font-semibold text-sm">Agents</span>
                        </div>
                        <FiChevronRight className={`transition-transform duration-300 ${isAgentsOpen ? 'rotate-90' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {isAgentsOpen && (
                          <motion.ul
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="ml-6 mt-1 space-y-1 overflow-hidden"
                          >
                            {filterItems([
                              { to: "/admin/agents", label: "Agent Directory", icon: FiUsers, pageId: "agents", adminOnly: true },
                              { to: "/admin/agents/monitoring", label: "Activity Monitoring", icon: FiActivity, pageId: "agents", adminOnly: true },
                              { to: "/agent/dashboard", label: "Agent Portal View", icon: FiTrendingUp, pageId: "agents" },
                            ]).map((item) => (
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
                  )}

                {/* Sales Group */}
                {filterItems([
                  { to: "/sales/invoices", label: "All Invoices", icon: FiLayers, pageId: "invoices" },
                  { to: "/sales/proforma-invoices", label: "Proforma Invoices", icon: FiFileText, pageId: "proforma-invoices" },
                  { to: "/sales/sales-orders", label: "Sales Orders", icon: FiFileText, pageId: "sales-orders" },
                  { to: "/sales/customer-payments", label: "Payments", icon: FiDollarSign, pageId: "customer-payments" },
                  { to: "/sales/credit-notes", label: "Credit Notes", icon: FiCreditCard, pageId: "credit-notes" },
                  { to: "/sales/credit-limits", label: "Credit Limits", icon: FiList, pageId: "credit-limits" },
                  { to: "/sales/bill-types", label: "Bill Types", icon: FiSettings, pageId: "bill-types" },
                  { to: "/sales/special-discounts", label: "Special Discounts", icon: FiPercent, pageId: "special-discounts" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/sales/invoices", label: "All Invoices", icon: FiLayers, pageId: "invoices" },
                              { to: "/sales/proforma-invoices", label: "Proforma Invoices", icon: FiFileText, pageId: "proforma-invoices" },
                              { to: "/sales/sales-orders", label: "Sales Orders", icon: FiFileText, pageId: "sales-orders" },
                              { to: "/sales/customer-payments", label: "Payments", icon: FiDollarSign, pageId: "customer-payments" },
                              { to: "/sales/credit-notes", label: "Credit Notes", icon: FiCreditCard, pageId: "credit-notes" },
                              { to: "/sales/credit-limits", label: "Credit Limits", icon: FiList, pageId: "credit-limits" },
                              { to: "/sales/bill-types", label: "Bill Types", icon: FiSettings, pageId: "bill-types" },
                              { to: "/sales/special-discounts", label: "Special Discounts", icon: FiPercent, pageId: "special-discounts" },
                            ]).map((item) => (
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
                  )}

                {/* Logistics Group */}
                {filterItems([
                  { to: "/sales/dispatch-notes", label: "Dispatch Notes", icon: FiTruck, pageId: "dispatch-notes" },
                  { to: "/sales/delivery-orders/list", label: "Delivery Orders", icon: FiList, pageId: "delivery-orders" },
                  { to: "/sales/balance-orders", label: "Balance Orders", icon: FiList, pageId: "balance-orders" },
                  { to: "/sales/material-returns", label: "Material Returns", icon: FiRefreshCcw, pageId: "material-returns" },
                  { to: "/sales/return-notes", label: "Return Notes", icon: FiRefreshCcw, pageId: "return-notes" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/sales/dispatch-notes", label: "Dispatch Notes", icon: FiTruck, pageId: "dispatch-notes" },
                              { to: "/sales/delivery-orders/list", label: "Delivery Orders", icon: FiList, pageId: "delivery-orders" },
                              { to: "/sales/balance-orders", label: "Balance Orders", icon: FiList, pageId: "balance-orders" },
                              { to: "/sales/material-returns", label: "Material Returns", icon: FiRefreshCcw, pageId: "material-returns" },
                              { to: "/sales/return-notes", label: "Return Notes", icon: FiRefreshCcw, pageId: "return-notes" },
                            ]).map((item) => (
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
                  )}

                {/* CRM Group */}
                {filterItems([
                  { to: "/crm/catalog", label: "Catalog", icon: FiGrid, pageId: "crm-catalog" },
                  { to: "/crm/requests", label: "Requests", icon: FiList, pageId: "crm-requests" },
                  { to: "/crm/price-rules", label: "Price Rules", icon: FiPercent, pageId: "crm-price-rules" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/crm/catalog", label: "Catalog", icon: FiGrid, pageId: "crm-catalog" },
                              { to: "/crm/requests", label: "Requests", icon: FiList, pageId: "crm-requests" },
                              { to: "/crm/price-rules", label: "Price Rules", icon: FiPercent, pageId: "crm-price-rules" },
                            ]).map((item) => (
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
                  )}

                {/* SRM Group */}
                {filterItems([
                  { to: "/srm/management", label: "SRM Management", icon: FiSettings, pageId: "srm-management", adminOnly: true },
                  { to: "/srm/pos", label: "Purchase Orders", icon: FiFileText, pageId: "srm-pos", adminOnly: true },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/srm/management", label: "SRM Management", icon: FiSettings, pageId: "srm-management", adminOnly: true },
                              { to: "/srm/pos", label: "Purchase Orders", icon: FiFileText, pageId: "srm-pos", adminOnly: true },
                            ]).map((item) => (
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
                  )}

                {/* Inventory Group */}
                {filterItems([
                  { to: "/inventory/balances", label: "Stock Balances", icon: FiBox, pageId: "stock-balances" },
                  { to: "/inventory/grn", label: "Goods Received", icon: FiLayers, pageId: "grn" },
                  { to: "/inventory/issues", label: "Material Issues", icon: FiLogOut, pageId: "material-issues" },
                  { to: "/inventory/adjustments", label: "Stock Adjustments", icon: FiSettings, pageId: "stock-adjustments" },
                  { to: "/inventory/transfers", label: "Stock Transfers", icon: FiTruck, pageId: "stock-transfers" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/inventory/balances", label: "Stock Balances", icon: FiBox, pageId: "stock-balances" },
                              { to: "/inventory/grn", label: "Goods Received", icon: FiLayers, pageId: "grn" },
                              { to: "/inventory/issues", label: "Material Issues", icon: FiLogOut, pageId: "material-issues" },
                              { to: "/inventory/adjustments", label: "Stock Adjustments", icon: FiSettings, pageId: "stock-adjustments" },
                              { to: "/inventory/transfers", label: "Stock Transfers", icon: FiTruck, pageId: "stock-transfers" },
                            ]).map((item) => (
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
                  )}

                {/* WMS Group */}
                {filterItems([
                  { to: "/wms/setup", label: "Warehouse Setup", icon: FiNavigation, pageId: "wms-setup" },
                  { to: "/wms/balances", label: "Stock Balances", icon: FiBox, pageId: "wms-balances" },
                  { to: "/wms/receive", label: "Goods Receiving", icon: FiArrowDownCircle, pageId: "wms-receive" },
                  { to: "/wms/issue", label: "Goods Issuing", icon: FiArrowUpCircle, pageId: "wms-issue" },
                  { to: "/wms/control", label: "Inventory Control", icon: FiSliders, pageId: "wms-control" },
                  { to: "/wms/transactions", label: "Transactions", icon: FiActivity, pageId: "wms-transactions" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/wms/setup", label: "Warehouse Setup", icon: FiNavigation, pageId: "wms-setup" },
                              { to: "/wms/balances", label: "Stock Balances", icon: FiBox, pageId: "wms-balances" },
                              { to: "/wms/receive", label: "Goods Receiving", icon: FiArrowDownCircle, pageId: "wms-receive" },
                              { to: "/wms/issue", label: "Goods Issuing", icon: FiArrowUpCircle, pageId: "wms-issue" },
                              { to: "/wms/control", label: "Inventory Control", icon: FiSliders, pageId: "wms-control" },
                              { to: "/wms/transactions", label: "Transactions", icon: FiActivity, pageId: "wms-transactions" },
                            ]).map((item) => (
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
                  )}

                {/* Demand Forecasting Group */}
                {filterItems([
                  { to: "/demand-forecasting/entry", label: "Forecast Entry", icon: FiList, pageId: "forecast-entry" },
                  { to: "/demand-forecasting/approvals", label: "Approvals", icon: FiShield, pageId: "forecast-approvals" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/demand-forecasting/entry", label: "Forecast Entry", icon: FiList, pageId: "forecast-entry" },
                              { to: "/demand-forecasting/approvals", label: "Approvals", icon: FiShield, pageId: "forecast-approvals" },
                            ]).map((item) => (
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
                  )}

                {/* Demand & Distribution Group */}
                {filterItems([
                  { to: "/demand-distribution/requests", label: "Demand Requests", icon: FiList, pageId: "demand-requests" },
                  { to: "/demand-distribution/tracking", label: "Dist Tracking", icon: FiTruck, pageId: "dist-tracking" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/demand-distribution/requests", label: "Demand Requests", icon: FiList, pageId: "demand-requests" },
                              { to: "/demand-distribution/tracking", label: "Dist Tracking", icon: FiTruck, pageId: "dist-tracking" },
                            ]).map((item) => (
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
                  )}

                {/* Production Group */}
                {filterItems([
                  { to: "/production/material-requests", label: "Material Requests", icon: FiArchive, pageId: "material-requests" },
                  { to: "/production/stock-conversion", label: "Stock Conversion Form", icon: FiScissors, pageId: "stock-conversion" },
                  { to: "/production/scrap-damaged", label: "Scrap & Damaged Goods", icon: FiAlertTriangle, pageId: "scrap-damaged" },
                  { to: "/production/internal-issues", label: "Internal Issues (IID)", icon: FiLogOut, pageId: "internal-issues" },
                  { to: "/production/job-orders", label: "Job Orders", icon: FiList, pageId: "job-orders" },
                  { to: "/production/fgrn", label: "Finished Goods Received (FGRN)", icon: FiPackage, pageId: "fgrn" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/production/material-requests", label: "Material Requests", icon: FiArchive, pageId: "material-requests" },
                              { to: "/production/stock-conversion", label: "Stock Conversion Form", icon: FiScissors, pageId: "stock-conversion" },
                              { to: "/production/scrap-damaged", label: "Scrap & Damaged Goods", icon: FiAlertTriangle, pageId: "scrap-damaged" },
                              { to: "/production/internal-issues", label: "Internal Issues (IID)", icon: FiLogOut, pageId: "internal-issues" },
                              { to: "/production/job-orders", label: "Job Orders", icon: FiList, pageId: "job-orders" },
                              { to: "/production/fgrn", label: "Finished Goods Received (FGRN)", icon: FiPackage, pageId: "fgrn" },
                            ]).map((item) => (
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
                  )}

                {/* Procurement Group */}
                {filterItems([
                  { to: "/procurement/prf", label: "PRF List", icon: FiList, pageId: "prf-list" },
                  { to: "/procurement/rfq", label: "RFQ List", icon: FiFileText, pageId: "rfq-list" },
                ]).length > 0 && (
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
                            {filterItems([
                              { to: "/procurement/prf", label: "PRF List", icon: FiList, pageId: "prf-list" },
                              { to: "/procurement/rfq", label: "RFQ List", icon: FiFileText, pageId: "rfq-list" },
                            ]).map((item) => (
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
                  )}

                {/* Accounts and finance Group */}
                {filterItems([
                  { to: "/accounts-finance/customers", label: "Customers", icon: FiUsers, pageId: "customers-acc" },
                  { to: "/accounts-finance/suppliers", label: "Suppliers", icon: FiTruck, pageId: "suppliers-acc" },
                ]).length > 0 && (
                    <li>
                      <button
                        onClick={() => setIsAccountsFinanceOpen(!isAccountsFinanceOpen)}
                        className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                        bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                      `}
                      >
                        <div className="flex items-center gap-3">
                          <FiDollarSign className="text-lg group-hover:scale-110 transition-transform" />
                          <span className="font-semibold text-[12px]">Accounts & Finance</span>
                        </div>
                        <FiChevronRight className={`transition-transform duration-300 ${isAccountsFinanceOpen ? 'rotate-90' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {isAccountsFinanceOpen && (
                          <motion.ul
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="ml-6 mt-1 space-y-1 overflow-hidden"
                          >
                            {filterItems([
                              { to: "/accounts-finance/customers", label: "Customers", icon: FiUsers, pageId: "customers-acc" },
                              { to: "/accounts-finance/suppliers", label: "Suppliers", icon: FiTruck, pageId: "suppliers-acc" },
                            ]).map((item) => (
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
                  )}

                {/* Retail Sales Group (Separate Top-Level Module below Accounts & Finance) */}
                {filterItems([
                  { to: "/retail-sales/pos", label: "POS & Invoicing", icon: FiShoppingCart, pageId: "retail-sales" },
                  { to: "/retail-sales/invoices", label: "Past Invoices", icon: FiFileText, pageId: "retail-sales" },
                  { to: "/retail-sales/inventory", label: "Retail Inventory", icon: FiBox, pageId: "retail-sales" },
                  { to: "/retail-sales/balances", label: "Stock Balances", icon: FiLayers, pageId: "retail-sales" },
                  { to: "/retail-sales/suppliers", label: "Retail Suppliers", icon: FiTruck, pageId: "retail-sales" },
                  { to: "/retail-sales/grn", label: "Goods Received (GRN)", icon: FiFileText, pageId: "retail-sales" },
                  { to: "/retail-sales/returns", label: "Retail Returns", icon: FiRefreshCcw, pageId: "retail-sales" },
                  { to: "/retail-sales/adjustments", label: "Stock Adjustments", icon: FiSliders, pageId: "retail-sales" },
                ]).length > 0 && (
                    <li>
                      <button
                        onClick={() => setIsRetailSalesOpen(!isRetailSalesOpen)}
                        className={`w-full flex items-center justify-between py-3 px-4 rounded-xl transition-all duration-300 group 
                        bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 active:scale-95
                      `}
                      >
                        <div className="flex items-center gap-3">
                          <FiShoppingCart className="text-lg group-hover:scale-110 transition-transform" />
                          <span className="font-semibold text-sm">Retail Sales</span>
                        </div>
                        <FiChevronRight className={`transition-transform duration-300 ${isRetailSalesOpen ? 'rotate-90' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {isRetailSalesOpen && (
                          <motion.ul
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="ml-6 mt-1 space-y-1 overflow-hidden"
                          >
                            {filterItems([
                              { to: "/retail-sales/pos", label: "POS & Invoicing", icon: FiShoppingCart, pageId: "retail-sales" },
                              { to: "/retail-sales/invoices", label: "Past Invoices", icon: FiFileText, pageId: "retail-sales" },
                              { to: "/retail-sales/inventory", label: "Retail Inventory", icon: FiBox, pageId: "retail-sales" },
                              { to: "/retail-sales/balances", label: "Stock Balances", icon: FiLayers, pageId: "retail-sales" },
                              { to: "/retail-sales/suppliers", label: "Retail Suppliers", icon: FiTruck, pageId: "retail-sales" },
                              { to: "/retail-sales/grn", label: "Goods Received (GRN)", icon: FiFileText, pageId: "retail-sales" },
                              { to: "/retail-sales/returns", label: "Retail Returns", icon: FiRefreshCcw, pageId: "retail-sales" },
                              { to: "/retail-sales/adjustments", label: "Stock Adjustments", icon: FiSliders, pageId: "retail-sales" },
                            ]).map((item) => (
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
                  )}
              </ul>
            </div>
          )}
          {user?.role !== 'customer' && user?.role !== 'supplier' && (isAdmin || hasPermission('reports')) && (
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
      <div className={`p-4 mt-auto border-t shrink-0 ${isDark ? 'border-gray-800' : 'border-gray-100'} space-y-3`}>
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

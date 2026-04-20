import React, { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyOTP from './pages/auth/VerifyOTP';
import ResetPassword from './pages/auth/ResetPassword';

import Dashboard from './pages/dashboard';
import ClientDashboard from './pages/ClientDashboard';
import BillTypes from './pages/sales/BillTypes';
import CustomerPayments from './pages/sales/CustomerPayments';
import CreditNotes from './pages/sales/CreditNotes';
import CreditLimits from './pages/sales/CreditLimits';
import InvoiceList from './pages/sales/InvoiceList';
import InvoiceCreate from './pages/sales/InvoiceCreate';
import DeliveryOrder from './pages/sales/DeliveryOrder';
import DeliveryOrderList from './pages/sales/DeliveryOrderList';
import BalanceOrderList from './pages/sales/BalanceOrderList';
import MaterialReturn from './pages/sales/MaterialReturn';
import MaterialReturnList from './pages/sales/MaterialReturnList';
import SpecialDiscountList from './pages/sales/SpecialDiscountList';
import DispatchNoteList from './pages/sales/DispatchNoteList';
import DispatchNoteCreate from './pages/sales/DispatchNoteCreate';
import Customer from './pages/master/customer';

import Catalog from './pages/crm/Catalog';
import Requests from './pages/crm/Requests';
import PriceRules from './pages/crm/PriceRules';

import SRMCatalog from './pages/srm/Catalog';
import SRMRequests from './pages/srm/Requests';
import SRMPriceRules from './pages/srm/PriceRules';


import ForecastEntry from './pages/demand-forecasting/ForecastEntry';
import ForecastReview from './pages/demand-forecasting/ForecastReview';
import ForecastApprovals from './pages/demand-forecasting/ForecastApprovals';
import ProductionPlanning from './pages/production-planning';

import StockBalanceList from './pages/inventory/StockBalanceList';
import GRN from './pages/inventory/GRN';
import GRNCreate from './pages/inventory/GRNCreate';
import Adjustments from './pages/inventory/Adjustments';
import AdjustmentCreate from './pages/inventory/AdjustmentCreate';
import Transfers from './pages/inventory/Transfers';
import TransferCreate from './pages/inventory/TransferCreate';
import Reports from './pages/reports';
import Users from './pages/master/users';
import Supplier from './pages/master/supplier';
import Stockitem from './pages/master/stockitem';
import Fleetregistration from './pages/master/fleetregistration';
import Department from './pages/master/departments';
import Employee from './pages/master/employee';
import Taxcreation from './pages/master/taxcreation';
import Plantregistration from './pages/master/plantregistration';
import Equipmentregistration from './pages/master/equipmentregistarion';
import Warehouse from './pages/master/warehouse';
import Section from './pages/master/section';
import { AuthProvider, useAuth } from './contexts/AuthContext';

// Shows a full-screen spinner while auth state loads from localStorage
const AuthLoader = () => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    background: '#0f172a'
  }}>
    <div style={{
      width: 40,
      height: 40,
      border: '3px solid #334155',
      borderTop: '3px solid #3b82f6',
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite'
    }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

const RequireAuth = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <AuthLoader />;
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
};

const RequireAdmin = ({ children }: { children: React.ReactElement }) => {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/dashboard" replace />;
};

const DashboardSelector = () => {
  const { isAdmin, isManager } = useAuth();
  return isAdmin || isManager ? <Dashboard /> : <ClientDashboard />;
};

const App: React.FC = () => {
  useEffect(() => {
    fetch("/api/health")
      .then(res => res.json())
      .then(data => console.log("Backend response:", data))
      .catch(err => console.error("API error:", err));
  }, []);

  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" reverseOrder={false} />
        <Routes>
          {/* Public Routes - No Layout */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Protected Routes - With Layout */}
          <Route element={<RequireAuth />}>
            <Route element={<Layout><Outlet /></Layout>}>
              <Route path="/dashboard" element={<DashboardSelector />} />
              <Route path="/demand-forecasting/entry" element={<ForecastEntry />} />
              <Route path="/demand-forecasting/review" element={<ForecastReview />} />
              <Route path="/demand-forecasting/approvals" element={<ForecastApprovals />} />
              <Route path="/production-planning" element={<ProductionPlanning />} />
              <Route path="/sales" element={<Navigate to="/sales/invoices" replace />} />
              <Route path="/sales/bill-types" element={<BillTypes />} />
              <Route path="/sales/customer-payments" element={<CustomerPayments />} />
              <Route path="/sales/credit-notes" element={<CreditNotes />} />
              <Route path="/sales/credit-limits" element={<CreditLimits />} />
              <Route path="/sales/invoices" element={<InvoiceList />} />
              <Route path="/sales/invoices/create" element={<InvoiceCreate />} />
              <Route path="/sales/delivery-orders/list" element={<DeliveryOrderList />} />
              <Route path="/sales/delivery-orders/create" element={<DeliveryOrder />} />
              <Route path="/sales/delivery-orders" element={<DeliveryOrder />} />
              <Route path="/sales/balance-orders" element={<BalanceOrderList />} />
              <Route path="/sales/material-returns/create" element={<MaterialReturn />} />
              <Route path="/sales/material-returns" element={<MaterialReturnList />} />
              <Route path="/sales/special-discounts" element={<SpecialDiscountList />} />
              <Route path="/sales/dispatch-notes" element={<DispatchNoteList />} />
              <Route path="/sales/dispatch-notes/create" element={<DispatchNoteCreate />} />
              <Route path="/crm/catalog" element={<Catalog />} />
              <Route path="/crm/requests" element={<Requests />} />
              <Route path="/crm/price-rules" element={<PriceRules />} />
              
              <Route path="/srm/catalog" element={<SRMCatalog />} />
              <Route path="/srm/requests" element={<SRMRequests />} />
              <Route path="/srm/price-rules" element={<SRMPriceRules />} />
              <Route path="/inventory/balances" element={<StockBalanceList />} />
              <Route path="/inventory/grn" element={<GRN />} />
              <Route path="/inventory/grn/create" element={<GRNCreate />} />
              <Route path="/inventory/adjustments" element={<Adjustments />} />
              <Route path="/inventory/adjustments/create" element={<AdjustmentCreate />} />
              <Route path="/inventory/transfers" element={<Transfers />} />
              <Route path="/inventory/transfers/create" element={<TransferCreate />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/master/stock-item" element={<Stockitem />} />
              {/* Admin Only for Users */}
              <Route path="/master/users" element={<RequireAdmin><Users /></RequireAdmin>} />
              <Route path="/master/supplier" element={<Supplier />} />
              <Route path="/master/customer" element={<Customer />} />
              <Route path="/master/fleet-registration" element={<Fleetregistration />} />
              <Route path="/master/departments" element={<Department />} />
              <Route path="/master/employee" element={<Employee />} />
              <Route path="/master/tax-creation" element={<Taxcreation />} />
              <Route path="/master/plant-registration" element={<Plantregistration />} />
              <Route path="/master/equipment-registration" element={<Equipmentregistration />} />
              <Route path="/master/warehouse" element={<Warehouse />} />
              <Route path="/master/section" element={<Section />} />
            </Route>
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;

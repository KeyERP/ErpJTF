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
import CreditNoteCreate from './pages/sales/CreditNoteCreate';
import CreditLimits from './pages/sales/CreditLimits';

import InvoiceList from './pages/sales/InvoiceList';
import InvoiceCreate from './pages/sales/InvoiceCreate';
import SalesOrderList from './pages/sales/SalesOrderList';
import SalesOrderCreate from './pages/sales/SalesOrderCreate';
import DeliveryOrder from './pages/sales/DeliveryOrder';
import DeliveryOrderList from './pages/sales/DeliveryOrderList';
import BalanceOrderList from './pages/sales/BalanceOrderList';
import MaterialReturn from './pages/sales/MaterialReturn';
import MaterialReturnList from './pages/sales/MaterialReturnList';
import SpecialDiscountList from './pages/sales/SpecialDiscountList';
import DispatchNoteList from './pages/sales/DispatchNoteList';
import DispatchNoteCreate from './pages/sales/DispatchNoteCreate';
import ReturnNoteList from './pages/sales/ReturnNoteList';
import ReturnNoteCreate from './pages/sales/ReturnNoteCreate';
import Customer from './pages/master/customer';

import Catalog from './pages/crm/Catalog';
import Requests from './pages/crm/Requests';
import PriceRules from './pages/crm/PriceRules';

import SupplierCatalog from './pages/srm/SupplierCatalog';
import SupplierOffers from './pages/srm/SupplierOffers';
import AdminSrm from './pages/srm/AdminSrm';
import PurchaseOrderList from './pages/srm/PurchaseOrderList';
import PurchaseOrderCreate from './pages/srm/PurchaseOrderCreate';


import ForecastEntry from './pages/demand-forecasting/ForecastEntry';
import ForecastCreate from './pages/demand-forecasting/ForecastCreate';
import ForecastReview from './pages/demand-forecasting/ForecastReview';
import ForecastApprovals from './pages/demand-forecasting/ForecastApprovals';
import DemandRequestList from './pages/demand-distribution/DemandRequestList';
import DemandRequestCreate from './pages/demand-distribution/DemandRequestCreate';
import DemandedItemsSummary from './pages/demand-distribution/DemandedItemsSummary';
import DistributionTracking from './pages/demand-distribution/DistributionTracking';
import ProductionPlanning from './pages/production-planning';
import JobOrders from './pages/production/JobOrders';
import MaterialRequests from './pages/production/MaterialRequests';
import InternalIssues from './pages/production/InternalIssues';
import FGRN from './pages/production/FGRN';
import JobOrderCreate from './pages/production/JobOrderCreate';
import MaterialRequestCreate from './pages/production/MaterialRequestCreate';
import InternalIssueCreate from './pages/production/InternalIssueCreate';
import FGRNCreate from './pages/production/FGRNCreate';

import StockBalanceList from './pages/inventory/StockBalanceList';
import GRN from './pages/inventory/GRN';
import GRNCreate from './pages/inventory/GRNCreate';
import Adjustments from './pages/inventory/Adjustments';
import AdjustmentCreate from './pages/inventory/AdjustmentCreate';
import Transfers from './pages/inventory/Transfers';
import TransferCreate from './pages/inventory/TransferCreate';
import Issues from './pages/inventory/Issues';
import IssueCreate from './pages/inventory/IssueCreate';
import IssueDetail from './pages/inventory/IssueDetail';
import DistributionDashboard from './pages/distribution/DistributionDashboard';
import DistributorIssueForm from './pages/distribution/DistributorIssueForm';
import StockTransferDistributor from './pages/distribution/StockTransferDistributor';
import Reports from './pages/reports';
import Users from './pages/master/users';
import Supplier from './pages/master/supplier';
import Stockitem from './pages/master/stockitem';

// Procurement Imports
import PRFList from './pages/procurement/PRFList';
import PRFCreate from './pages/procurement/PRFCreate';
import PRFView from './pages/procurement/PRFView';
import RFQList from './pages/procurement/RFQList';
import RFQView from './pages/procurement/RFQView';
import CriteriaSettings from './pages/procurement/CriteriaSettings';

import Fleetregistration from './pages/master/fleetregistration';
import Department from './pages/master/departments';
import Employee from './pages/master/employee';
import Taxcreation from './pages/master/taxcreation';
import Plantregistration from './pages/master/plantregistration';
import Equipmentregistration from './pages/master/equipmentregistarion';
import Warehouse from './pages/master/warehouse';
import Section from './pages/master/section';
import Location from './pages/master/Location';

// WMS Imports
import WarehouseSetup from './pages/wms/WarehouseSetup';
import WmsStockBalance from './pages/wms/WmsStockBalance';
import WmsGoodsReceiving from './pages/wms/WmsGoodsReceiving';
import WmsGoodsIssuing from './pages/wms/WmsGoodsIssuing';
import WmsInventoryControl from './pages/wms/WmsInventoryControl';
import WmsTransactions from './pages/wms/WmsTransactions';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import { setupEnterNavigation } from './utils/enterNavigation';

const RequireAuth = () => {
  const { isAuthenticated } = useAuth();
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

  useEffect(() => {
    const cleanup = setupEnterNavigation();
    return cleanup;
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
              <Route path="/demand-forecasting/entry/new" element={<ForecastCreate />} />
              <Route path="/demand-forecasting/review" element={<ForecastReview />} />
              <Route path="/demand-forecasting/approvals" element={<ForecastApprovals />} />
              <Route path="/demand-distribution/requests" element={<DemandRequestList />} />
              <Route path="/demand-distribution/requests/new" element={<DemandRequestCreate />} />
              <Route path="/demand-distribution/demanded-items" element={<DemandedItemsSummary />} />
              <Route path="/demand-distribution/tracking" element={<DistributionTracking />} />
              <Route path="/production-planning" element={<ProductionPlanning />} />
              <Route path="/production/job-orders" element={<JobOrders />} />
              <Route path="/production/material-requests" element={<MaterialRequests />} />
              <Route path="/production/internal-issues" element={<InternalIssues />} />
              <Route path="/production/fgrn" element={<FGRN />} />
              <Route path="/production/job-orders/create" element={<JobOrderCreate />} />
              <Route path="/production/material-requests/create" element={<MaterialRequestCreate />} />
              <Route path="/production/internal-issues/create" element={<InternalIssueCreate />} />
              <Route path="/production/fgrn/create" element={<FGRNCreate />} />
              <Route path="/sales" element={<Navigate to="/sales/invoices" replace />} />
              <Route path="/sales/bill-types" element={<BillTypes />} />
              <Route path="/sales/customer-payments" element={<CustomerPayments />} />
              <Route path="/sales/credit-notes" element={<CreditNotes />} />
              <Route path="/sales/credit-notes/create" element={<CreditNoteCreate />} />
              <Route path="/sales/credit-limits" element={<CreditLimits />} />

              <Route path="/sales/invoices" element={<InvoiceList />} />
              <Route path="/sales/invoices/create" element={<InvoiceCreate />} />
              <Route path="/sales/sales-orders" element={<SalesOrderList />} />
              <Route path="/sales/sales-orders/create" element={<SalesOrderCreate />} />
              <Route path="/sales/delivery-orders/list" element={<DeliveryOrderList />} />
              <Route path="/sales/delivery-orders/create" element={<DeliveryOrder />} />
              <Route path="/sales/delivery-orders" element={<DeliveryOrder />} />
              <Route path="/sales/balance-orders" element={<BalanceOrderList />} />
              <Route path="/sales/material-returns/create" element={<MaterialReturn />} />
              <Route path="/sales/material-returns" element={<MaterialReturnList />} />
              <Route path="/sales/special-discounts" element={<SpecialDiscountList />} />
              <Route path="/sales/dispatch-notes" element={<DispatchNoteList />} />
              <Route path="/sales/dispatch-notes/create" element={<DispatchNoteCreate />} />
              <Route path="/sales/return-notes" element={<ReturnNoteList />} />
              <Route path="/sales/return-notes/create" element={<ReturnNoteCreate />} />
              <Route path="/crm/catalog" element={<Catalog />} />
              <Route path="/crm/requests" element={<Requests />} />
              <Route path="/crm/price-rules" element={<PriceRules />} />
              <Route path="/srm/catalog" element={<SupplierCatalog />} />
              <Route path="/srm/offers" element={<SupplierOffers />} />
              <Route path="/srm/management" element={<RequireAdmin><AdminSrm /></RequireAdmin>} />
              <Route path="/srm/pos" element={<RequireAdmin><PurchaseOrderList /></RequireAdmin>} />
              <Route path="/srm/pos/create" element={<RequireAdmin><PurchaseOrderCreate /></RequireAdmin>} />
              <Route path="/inventory/balances" element={<StockBalanceList />} />
              <Route path="/inventory/grn" element={<GRN />} />
              <Route path="/inventory/grn/create" element={<GRNCreate />} />
              <Route path="/inventory/adjustments" element={<Adjustments />} />
              <Route path="/inventory/adjustments/create" element={<AdjustmentCreate />} />
              <Route path="/inventory/transfers" element={<Transfers />} />
              <Route path="/inventory/transfers/create" element={<TransferCreate />} />
              <Route path="/inventory/issues" element={<Issues />} />
              <Route path="/inventory/issues/create" element={<IssueCreate />} />
               <Route path="/inventory/issues/:id" element={<IssueDetail />} />
              <Route path="/distribution" element={<DistributionDashboard />} />
              <Route path="/distribution/transfer" element={<StockTransferDistributor />} />
              <Route path="/distribution/issue" element={<DistributorIssueForm />} />
              <Route path="/reports" element={<Reports />} />
              
              {/* Procurement Routes */}
              <Route path="/procurement/prf" element={<PRFList />} />
              <Route path="/procurement/prf/create" element={<PRFCreate />} />
              <Route path="/procurement/prf/:id" element={<PRFView />} />
              <Route path="/procurement/rfq" element={<RFQList />} />
              <Route path="/procurement/rfq/:id" element={<RFQView />} />
              <Route path="/procurement/criteria" element={<RequireAdmin><CriteriaSettings /></RequireAdmin>} />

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
              <Route path="/master/location" element={<Location />} />

              {/* WMS Routes */}
              <Route path="/wms/setup" element={<WarehouseSetup />} />
              <Route path="/wms/balances" element={<WmsStockBalance />} />
              <Route path="/wms/receive" element={<WmsGoodsReceiving />} />
              <Route path="/wms/issue" element={<WmsGoodsIssuing />} />
              <Route path="/wms/control" element={<WmsInventoryControl />} />
              <Route path="/wms/transactions" element={<WmsTransactions />} />
            </Route>
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;

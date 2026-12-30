import React, { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { buildApiUrl } from './utils/api';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, Link } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyOTP from './pages/auth/VerifyOTP';
import ResetPassword from './pages/auth/ResetPassword';

import Dashboard from './pages/dashboard';
import ClientDashboard from './pages/ClientDashboard';
import AgentDashboard from './pages/agent/AgentDashboard';
import AgentManagement from './pages/admin/AgentManagement';
import AgentMonitoring from './pages/admin/AgentMonitoring';
import BillTypes from './pages/sales/BillTypes';
import CustomerPayments from './pages/sales/CustomerPayments';
import CreditNotes from './pages/sales/CreditNotes';
import CreditNoteCreate from './pages/sales/CreditNoteCreate';
import CreditLimits from './pages/sales/CreditLimits';

import InvoiceList from './pages/sales/InvoiceList';
import InvoiceCreate from './pages/sales/InvoiceCreate';
import ProformaInvoiceList from './pages/sales/ProformaInvoiceList';
import ProformaInvoiceCreate from './pages/sales/ProformaInvoiceCreate';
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
import PurchaseOrderDetail from './pages/srm/PurchaseOrderDetail';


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
import StockConversionForm from './pages/production/StockConversionForm';
import ScrapAndDamagedGoods from './pages/production/ScrapAndDamagedGoods';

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
import StockTransactionReport from './pages/reports/StockTransactionReport';
import MRSReport from './pages/reports/MRSReport';
import Users from './pages/master/users';
import Supplier from './pages/master/supplier';
import Stockitem from './pages/master/stockitem';
import StockGroupClassification from './pages/master/StockGroupClassification';

// Procurement Imports
import PRFList from './pages/procurement/PRFList';
import PRFCreate from './pages/procurement/PRFCreate';
import PRFView from './pages/procurement/PRFView';
import RFQList from './pages/procurement/RFQList';
import RFQView from './pages/procurement/RFQView';
import CriteriaSettings from './pages/procurement/CriteriaSettings';

// Accounts and Finance Imports
import AccountsCustomers from './pages/accounts-finance/AccountsCustomers';
import AccountsSuppliers from './pages/accounts-finance/AccountsSuppliers';
import RetailSales from './pages/accounts-finance/RetailSales';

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

const RequireAdminOrSupplier = ({ children }: { children: React.ReactElement }) => {
  const { user, isAdmin } = useAuth();
  return (isAdmin || user?.role === 'supplier') ? children : <Navigate to="/dashboard" replace />;
};

const RequirePermission = ({ pageId, children }: { pageId: string; children: React.ReactElement }) => {
  const { hasPermission, isAdmin } = useAuth();
  if (isAdmin || hasPermission(pageId)) {
    return children;
  }
  return (
    <div className="p-12 text-center my-12 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-200 dark:border-slate-800 max-w-2xl mx-auto">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 mb-4">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Access Restricted</h2>
      <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-6">
        Your user permissions do not allow access to this module (<strong>{pageId}</strong>). Please contact your administrator to grant access.
      </p>
      <Link to="/dashboard" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20">
        Return to Dashboard
      </Link>
    </div>
  );
};

const RequireAnyPermission = ({ pageIds, children }: { pageIds: string[]; children: React.ReactElement }) => {
  const { hasPermission, isAdmin } = useAuth();
  if (isAdmin || pageIds.some(pageId => hasPermission(pageId))) {
    return children;
  }
  return <RequirePermission pageId={pageIds[0]}>{children}</RequirePermission>;
};

const DashboardSelector = () => {
  const { user } = useAuth();
  if (user?.role === 'agent') {
    return <AgentDashboard />;
  }
  if (user?.role === 'customer' || user?.role === 'supplier') {
    return <ClientDashboard />;
  }
  return <Dashboard />;
};

const App: React.FC = () => {
  useEffect(() => {
    fetch(buildApiUrl("/api/health"))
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
              <Route path="/agent/dashboard" element={<AgentDashboard />} />
              <Route path="/agents/dashboard" element={<AgentDashboard />} />
              <Route path="/admin/agents" element={<RequireAdmin><AgentManagement /></RequireAdmin>} />
              <Route path="/admin/agents/monitoring" element={<RequireAdmin><AgentMonitoring /></RequireAdmin>} />
              <Route path="/agents" element={<RequireAdmin><AgentManagement /></RequireAdmin>} />
              <Route path="/agents/monitoring" element={<RequireAdmin><AgentMonitoring /></RequireAdmin>} />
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
              <Route path="/production/stock-conversion" element={<StockConversionForm />} />
              <Route path="/production/scrap-damaged" element={<ScrapAndDamagedGoods />} />
              <Route path="/production/scraps" element={<Navigate to="/production/scrap-damaged?section=scraps" replace />} />
              <Route path="/production/damaged-goods" element={<Navigate to="/production/scrap-damaged?section=damaged" replace />} />
              <Route path="/production/internal-issues" element={<InternalIssues />} />
              <Route path="/production/fgrn" element={<FGRN />} />
              <Route path="/production/job-orders/create" element={<JobOrderCreate />} />
              <Route path="/production/material-requests/create" element={<MaterialRequestCreate />} />
              <Route path="/production/internal-issues/create" element={<InternalIssueCreate />} />
              <Route path="/production/fgrn/create" element={<FGRNCreate />} />
              <Route path="/sales" element={<Navigate to="/sales/invoices" replace />} />
              {/* Sales Routes */}
              <Route path="/sales" element={<Navigate to="/sales/invoices" replace />} />
              <Route path="/sales/bill-types" element={<RequirePermission pageId="bill-types"><BillTypes /></RequirePermission>} />
              <Route path="/sales/customer-payments" element={<RequirePermission pageId="customer-payments"><CustomerPayments /></RequirePermission>} />
              <Route path="/sales/credit-notes" element={<RequirePermission pageId="credit-notes"><CreditNotes /></RequirePermission>} />
              <Route path="/sales/credit-notes/create" element={<RequirePermission pageId="credit-notes"><CreditNoteCreate /></RequirePermission>} />
              <Route path="/sales/credit-limits" element={<RequirePermission pageId="credit-limits"><CreditLimits /></RequirePermission>} />

              <Route path="/sales/invoices" element={<RequirePermission pageId="invoices"><InvoiceList /></RequirePermission>} />
              <Route path="/sales/invoices/create" element={<RequirePermission pageId="invoices"><InvoiceCreate /></RequirePermission>} />
              <Route path="/sales/proforma-invoices" element={<RequirePermission pageId="proforma-invoices"><ProformaInvoiceList /></RequirePermission>} />
              <Route path="/sales/proforma-invoices/create" element={<RequirePermission pageId="proforma-invoices"><ProformaInvoiceCreate /></RequirePermission>} />
              <Route path="/sales/sales-orders" element={<RequirePermission pageId="sales-orders"><SalesOrderList /></RequirePermission>} />
              <Route path="/sales/sales-orders/create" element={<RequirePermission pageId="sales-orders"><SalesOrderCreate /></RequirePermission>} />
              <Route path="/sales/delivery-orders/list" element={<RequirePermission pageId="delivery-orders"><DeliveryOrderList /></RequirePermission>} />
              <Route path="/sales/delivery-orders/create" element={<RequirePermission pageId="delivery-orders"><DeliveryOrder /></RequirePermission>} />
              <Route path="/sales/delivery-orders" element={<RequirePermission pageId="delivery-orders"><DeliveryOrder /></RequirePermission>} />
              <Route path="/sales/balance-orders" element={<RequirePermission pageId="balance-orders"><BalanceOrderList /></RequirePermission>} />
              <Route path="/sales/material-returns/create" element={<RequirePermission pageId="material-returns"><MaterialReturn /></RequirePermission>} />
              <Route path="/sales/material-returns" element={<RequirePermission pageId="material-returns"><MaterialReturnList /></RequirePermission>} />
              <Route path="/sales/special-discounts" element={<RequirePermission pageId="special-discounts"><SpecialDiscountList /></RequirePermission>} />
              <Route path="/sales/dispatch-notes" element={<RequirePermission pageId="dispatch-notes"><DispatchNoteList /></RequirePermission>} />
              <Route path="/sales/dispatch-notes/create" element={<RequirePermission pageId="dispatch-notes"><DispatchNoteCreate /></RequirePermission>} />
              <Route path="/sales/dispatch%20notes" element={<Navigate to="/sales/dispatch-notes" replace />} />
              <Route path="/sales/return-notes" element={<RequirePermission pageId="return-notes"><ReturnNoteList /></RequirePermission>} />
              <Route path="/sales/return-notes/create" element={<RequirePermission pageId="return-notes"><ReturnNoteCreate /></RequirePermission>} />
              <Route path="/sales/return%20notes" element={<Navigate to="/sales/return-notes" replace />} />
              
              <Route path="/crm/catalog" element={<RequirePermission pageId="crm-catalog"><Catalog /></RequirePermission>} />
              <Route path="/crm/requests" element={<RequirePermission pageId="crm-requests"><Requests /></RequirePermission>} />
              <Route path="/crm/price-rules" element={<RequirePermission pageId="crm-price-rules"><PriceRules /></RequirePermission>} />
              <Route path="/srm/catalog" element={<SupplierCatalog />} />
              <Route path="/srm/offers" element={<SupplierOffers />} />
              <Route path="/srm/management" element={<RequireAdmin><AdminSrm /></RequireAdmin>} />
              <Route path="/srm/pos" element={<RequireAdminOrSupplier><PurchaseOrderList /></RequireAdminOrSupplier>} />
              <Route path="/srm/pos/create" element={<RequireAdmin><PurchaseOrderCreate /></RequireAdmin>} />
              <Route path="/srm/pos/:id" element={<RequireAdminOrSupplier><PurchaseOrderDetail /></RequireAdminOrSupplier>} />
              
              <Route path="/inventory/balances" element={<RequirePermission pageId="stock-balances"><StockBalanceList /></RequirePermission>} />
              <Route path="/inventory/grn" element={<RequirePermission pageId="grn"><GRN /></RequirePermission>} />
              <Route path="/inventory/grn/create" element={<RequirePermission pageId="grn"><GRNCreate /></RequirePermission>} />
              <Route path="/inventory/adjustments" element={<RequirePermission pageId="stock-adjustments"><Adjustments /></RequirePermission>} />
              <Route path="/inventory/adjustments/create" element={<RequirePermission pageId="stock-adjustments"><AdjustmentCreate /></RequirePermission>} />
              <Route path="/inventory/transfers" element={<RequirePermission pageId="stock-transfers"><Transfers /></RequirePermission>} />
              <Route path="/inventory/transfers/create" element={<RequirePermission pageId="stock-transfers"><TransferCreate /></RequirePermission>} />
              <Route path="/inventory/issues" element={<RequirePermission pageId="material-issues"><Issues /></RequirePermission>} />
              <Route path="/inventory/issues/create" element={<RequirePermission pageId="material-issues"><IssueCreate /></RequirePermission>} />
              <Route path="/inventory/issues/:id" element={<RequirePermission pageId="material-issues"><IssueDetail /></RequirePermission>} />
              <Route path="/inventory/reports/transactions" element={<RequireAnyPermission pageIds={['reports', 'stock-balances']}><StockTransactionReport /></RequireAnyPermission>} />
              <Route path="/inventory/reports/mrs" element={<RequireAnyPermission pageIds={['reports', 'stock-balances']}><MRSReport /></RequireAnyPermission>} />
              <Route path="/reports/transactions" element={<Navigate to="/inventory/reports/transactions" replace />} />
              <Route path="/reports/mrs" element={<Navigate to="/inventory/reports/mrs" replace />} />
              
              <Route path="/distribution" element={<DistributionDashboard />} />
              <Route path="/distribution/transfer" element={<StockTransferDistributor />} />
              <Route path="/distribution/issue" element={<DistributorIssueForm />} />
              <Route path="/reports" element={<RequirePermission pageId="reports"><Reports /></RequirePermission>} />
              
              {/* Procurement Routes */}
              <Route path="/procurement/prf" element={<RequirePermission pageId="prf-list"><PRFList /></RequirePermission>} />
              <Route path="/procurement/prf/create" element={<RequirePermission pageId="prf-list"><PRFCreate /></RequirePermission>} />
              <Route path="/procurement/prf/:id" element={<RequirePermission pageId="prf-list"><PRFView /></RequirePermission>} />
              <Route path="/procurement/rfq" element={<RequirePermission pageId="rfq-list"><RFQList /></RequirePermission>} />
              <Route path="/procurement/rfq/:id" element={<RequirePermission pageId="rfq-list"><RFQView /></RequirePermission>} />
              <Route path="/procurement/criteria" element={<RequireAdmin><CriteriaSettings /></RequireAdmin>} />

              {/* Accounts and Finance Routes */}
              <Route path="/accounts-finance/customers" element={<RequirePermission pageId="customers-acc"><AccountsCustomers /></RequirePermission>} />
              <Route path="/accounts-finance/suppliers" element={<RequirePermission pageId="suppliers-acc"><AccountsSuppliers /></RequirePermission>} />

              {/* Retail Sales Module Routes */}
              <Route path="/retail-sales" element={<RequirePermission pageId="retail-sales"><RetailSales /></RequirePermission>} />
              <Route path="/retail-sales/:tab" element={<RequirePermission pageId="retail-sales"><RetailSales /></RequirePermission>} />
              <Route path="/accounts-finance/retail-sales" element={<RequirePermission pageId="retail-sales"><RetailSales /></RequirePermission>} />

              <Route path="/master/stock-item" element={<RequirePermission pageId="stock-item"><Stockitem /></RequirePermission>} />
              <Route path="/master/stock-group-classification" element={<RequirePermission pageId="stock-item"><StockGroupClassification /></RequirePermission>} />
              {/* Admin Only for Users */}
              <Route path="/master/users" element={<RequireAdmin><Users /></RequireAdmin>} />
              <Route path="/master/supplier" element={<RequirePermission pageId="supplier"><Supplier /></RequirePermission>} />
              <Route path="/master/customer" element={<RequirePermission pageId="customer"><Customer /></RequirePermission>} />
              <Route path="/master/fleet-registration" element={<RequirePermission pageId="fleet-registration"><Fleetregistration /></RequirePermission>} />
              <Route path="/master/departments" element={<RequirePermission pageId="departments"><Department /></RequirePermission>} />
              <Route path="/master/employee" element={<RequirePermission pageId="employee"><Employee /></RequirePermission>} />
              <Route path="/master/tax-creation" element={<RequirePermission pageId="tax-creation"><Taxcreation /></RequirePermission>} />
              <Route path="/master/plant-registration" element={<RequirePermission pageId="plant-registration"><Plantregistration /></RequirePermission>} />
              <Route path="/master/equipment-registration" element={<RequirePermission pageId="equipment-registration"><Equipmentregistration /></RequirePermission>} />
              <Route path="/master/warehouse" element={<RequirePermission pageId="warehouse"><Warehouse /></RequirePermission>} />
              <Route path="/master/section" element={<RequirePermission pageId="section"><Section /></RequirePermission>} />
              <Route path="/master/location" element={<RequirePermission pageId="location"><Location /></RequirePermission>} />

              {/* WMS Routes */}
              <Route path="/wms/setup" element={<RequirePermission pageId="wms-setup"><WarehouseSetup /></RequirePermission>} />
              <Route path="/wms/balances" element={<RequirePermission pageId="wms-balances"><WmsStockBalance /></RequirePermission>} />
              <Route path="/wms/receive" element={<RequirePermission pageId="wms-receive"><WmsGoodsReceiving /></RequirePermission>} />
              <Route path="/wms/issue" element={<RequirePermission pageId="wms-issue"><WmsGoodsIssuing /></RequirePermission>} />
              <Route path="/wms/control" element={<RequirePermission pageId="wms-control"><WmsInventoryControl /></RequirePermission>} />
              <Route path="/wms/transactions" element={<RequirePermission pageId="wms-transactions"><WmsTransactions /></RequirePermission>} />
            </Route>
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;

import React, { useState } from 'react';
import { FiChevronDown, FiChevronRight, FiSearch, FiCheckSquare, FiSquare, FiMinusSquare } from 'react-icons/fi';
import { useTheme } from '@/contexts/ThemeContext';

export interface ActivityOption {
  id: string;
  label: string;
}

export interface PageOption {
  id: string;
  label: string;
  path: string;
  activities: ActivityOption[];
}

export interface ModuleOption {
  id: string;
  title: string;
  pages: PageOption[];
}

// ─── COMPLETE SYSTEM MODULES & ACTIVITIES DATA STRUCTURE ──────────────────────
export const SYSTEM_MODULES: ModuleOption[] = [
  {
    id: 'master',
    title: '1. Master Data Management Module',
    pages: [
      {
        id: 'stock-item',
        label: 'Stock Item Master',
        path: '/master/stock-item',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export Excel/PDF' },
        ]
      },
      {
        id: 'stock-group-classification',
        label: 'Stock Group Classification',
        path: '/master/stock-group-classification',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export Excel/PDF' },
        ]
      },
      {
        id: 'supplier',
        label: 'Supplier Master',
        path: '/master/supplier',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export Excel/PDF' },
        ]
      },
      {
        id: 'customer',
        label: 'Customer Master',
        path: '/master/customer',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export Excel/PDF' },
        ]
      },
      {
        id: 'fleet-registration',
        label: 'Fleet Registration',
        path: '/master/fleet-registration',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'equipment-registration',
        label: 'Equipment Registration',
        path: '/master/equipment-registration',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'plant-registration',
        label: 'Plant Registration',
        path: '/master/plant-registration',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'warehouse',
        label: 'Warehouse Master',
        path: '/master/warehouse',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'location',
        label: 'Location Master',
        path: '/master/location',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'section',
        label: 'Section Master',
        path: '/master/section',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'departments',
        label: 'Department Master',
        path: '/master/departments',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'employee',
        label: 'Employee Master',
        path: '/master/employee',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'tax-creation',
        label: 'Tax Creation Master',
        path: '/master/tax-creation',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'export', label: 'Export PDF' },
        ]
      },
      {
        id: 'users',
        label: 'User Management',
        path: '/master/users',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'delete', label: 'Delete' },
          { id: 'send-email', label: 'Send Password Reset Email' },
        ]
      },
    ]
  },
  {
    id: 'accounts-finance',
    title: '2. Accounts & Finance Module',
    pages: [
      {
        id: 'customers-acc',
        label: 'Customer Accounts',
        path: '/accounts-finance/customers',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add-payment', label: 'Add Payment' },
          { id: 'edit-entry', label: 'Edit Entry' },
          { id: 'void-payment', label: 'Void Payment' },
          { id: 'approve', label: 'Approve/Post' },
          { id: 'receipt', label: 'Generate/Print Receipt' },
          { id: 'send-email', label: 'Send Receipt Email' },
          { id: 'export', label: 'Export Aging PDF/Excel' },
        ]
      },
      {
        id: 'suppliers-acc',
        label: 'Supplier Accounts',
        path: '/accounts-finance/suppliers',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add-voucher', label: 'Add Payment Voucher' },
          { id: 'edit-voucher', label: 'Edit Voucher' },
          { id: 'void-voucher', label: 'Void Voucher' },
          { id: 'approve', label: 'Approve/Disburse' },
          { id: 'receipt', label: 'Generate/Print Voucher' },
          { id: 'send-email', label: 'Send Voucher Email' },
          { id: 'export', label: 'Export Payables' },
        ]
      },
    ]
  },
  {
    id: 'retail-sales-module',
    title: '3. Retail Sales Module',
    pages: [
      {
        id: 'retail-sales',
        label: 'Retail Sales POS System',
        path: '/retail-sales',
        activities: [
          { id: 'view', label: 'View Retail POS & Transactions' },
          { id: 'checkout', label: 'POS Sales & Invoice Generation' },
          { id: 'manage-inventory', label: 'Retail Inventory & Items' },
          { id: 'view-stock', label: 'Stock Balances View' },
          { id: 'manage-suppliers', label: 'Retail Suppliers Management' },
          { id: 'process-grn', label: 'Goods Received Notes (GRN)' },
          { id: 'process-returns', label: 'Retail Returns Management' },
          { id: 'stock-adjustments', label: 'Stock Adjustments' },
          { id: 'export', label: 'Export Sales & Inventory Reports' },
        ]
      }
    ]
  },
  {
    id: 'sales',
    title: '3. Sales & Distribution Module',
    pages: [
      {
        id: 'sales-orders',
        label: 'Sales Orders',
        path: '/sales/sales-orders',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add' },
          { id: 'edit', label: 'Edit/Update' },
          { id: 'cancel', label: 'Cancel/Void' },
          { id: 'approve', label: 'Approve SO' },
          { id: 'send-email', label: 'Print/Send SO Confirmation Email' },
        ]
      },
      {
        id: 'invoices',
        label: 'Sales Invoices',
        path: '/sales/invoices',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Invoice from SO' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Void Invoice' },
          { id: 'approve', label: 'Approve/Post' },
          { id: 'send-email', label: 'Print/Send Tax Invoice Email' },
        ]
      },
      {
        id: 'proforma-invoices',
        label: 'Proforma Invoices',
        path: '/sales/proforma-invoices',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Create Proforma Invoice' },
          { id: 'edit', label: 'Edit Proforma' },
          { id: 'delete', label: 'Delete Proforma' },
          { id: 'convert', label: 'Convert to Invoice' },
          { id: 'send-email', label: 'Print/Send Proforma Email' },
        ]
      },
      {
        id: 'customer-payments',
        label: 'Customer Payments',
        path: '/sales/customer-payments',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Payment Entry' },
          { id: 'edit', label: 'Edit Reference' },
          { id: 'cancel', label: 'Reverse Payment' },
          { id: 'approve', label: 'Reconcile' },
          { id: 'send-email', label: 'Print/Email Acknowledgement' },
        ]
      },
      {
        id: 'credit-notes',
        label: 'Credit Notes',
        path: '/sales/credit-notes',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Credit Note' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Void' },
          { id: 'approve', label: 'Approve Credit Note' },
          { id: 'send-email', label: 'Print/Send Credit Note Email' },
        ]
      },
      {
        id: 'credit-limits',
        label: 'Credit Limits',
        path: '/sales/credit-limits',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'edit', label: 'Edit Credit Limits' },
          { id: 'approve', label: 'Approve Managerial Credit Limit Override' },
          { id: 'export', label: 'Export Credit Report' },
        ]
      },
      {
        id: 'delivery-orders',
        label: 'Delivery Orders',
        path: '/sales/delivery-orders/list',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add DO from SO' },
          { id: 'edit', label: 'Edit Dispatch Details' },
          { id: 'cancel', label: 'Cancel DO' },
          { id: 'approve', label: 'Approve Loading' },
          { id: 'export', label: 'Print Delivery Note/Gate Pass PDF' },
        ]
      },
      {
        id: 'balance-orders',
        label: 'Balance Orders',
        path: '/sales/balance-orders',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'edit', label: 'Adjust Priority' },
          { id: 'cancel', label: 'Close/Cancel Balance Qty' },
          { id: 'approve', label: 'Approve Partial Release' },
          { id: 'export', label: 'Export Report' },
        ]
      },
      {
        id: 'dispatch-notes',
        label: 'Dispatch Notes',
        path: '/sales/dispatch-notes',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Dispatch Note' },
          { id: 'edit', label: 'Edit Tracking' },
          { id: 'cancel', label: 'Cancel' },
          { id: 'approve', label: 'Approve Completion' },
          { id: 'send-email', label: 'Print/Email Dispatch Note' },
        ]
      },
      {
        id: 'material-returns',
        label: 'Material Returns',
        path: '/sales/material-returns',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Return Entry' },
          { id: 'edit', label: 'Edit Inspection Notes' },
          { id: 'cancel', label: 'Reject' },
          { id: 'approve', label: 'Approve Return' },
          { id: 'export', label: 'Print Return Receipt' },
        ]
      },
      {
        id: 'return-notes',
        label: 'Return Notes',
        path: '/sales/return-notes',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Return Note' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Void' },
          { id: 'approve', label: 'Approve/Post Stock Ledger' },
          { id: 'export', label: 'Print Return Note' },
        ]
      },
      {
        id: 'special-discounts',
        label: 'Special Discounts',
        path: '/sales/special-discounts',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Discount Request' },
          { id: 'edit', label: 'Edit %' },
          { id: 'cancel', label: 'Withdraw Request' },
          { id: 'approve', label: 'Approve/Reject Discount' },
        ]
      },
      {
        id: 'bill-types',
        label: 'Bill Types',
        path: '/sales/bill-types',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Bill Type' },
          { id: 'edit', label: 'Edit Prefix/Settings' },
          { id: 'delete', label: 'Deactivate Bill Type' },
        ]
      },
    ]
  },
  {
    id: 'srm-procurement',
    title: '4. SRM & Procurement Management Module',
    pages: [
      {
        id: 'prf',
        label: 'Purchase Requisitions PRF',
        path: '/procurement/prf',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add PRF' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Cancel PRF' },
          { id: 'approve', label: 'Approve/Reject PRF' },
          { id: 'send-email', label: 'Send PRF Email Notification' },
        ]
      },
      {
        id: 'rfq',
        label: 'Request for Quotation RFQ',
        path: '/procurement/rfq',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add RFQ from PRF' },
          { id: 'edit', label: 'Edit Closing Date' },
          { id: 'cancel', label: 'Cancel RFQ' },
          { id: 'approve', label: 'Evaluate/Award RFQ' },
          { id: 'send-email', label: 'Print/Send RFQ Invitation Email' },
        ]
      },
      {
        id: 'criteria',
        label: 'Criteria Settings',
        path: '/procurement/criteria',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Criterion' },
          { id: 'edit', label: 'Edit Weights' },
          { id: 'delete', label: 'Delete Criterion' },
          { id: 'approve', label: 'Approve Criteria Matrix (Admin)' },
        ]
      },
      {
        id: 'po',
        label: 'Purchase Orders PO',
        path: '/srm/pos',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add PO' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Cancel PO' },
          { id: 'approve', label: 'Approve PO' },
          { id: 'send-email', label: 'Print/Send PO PDF Email to Vendor' },
        ]
      },
      {
        id: 'srm-catalog',
        label: 'Supplier Catalog',
        path: '/srm/catalog',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Vendor Price' },
          { id: 'edit', label: 'Edit Prices/Lead Times' },
          { id: 'delete', label: 'Remove Vendor Item' },
          { id: 'approve', label: 'Approve Price List' },
          { id: 'export', label: 'Export Vendor Catalog' },
        ]
      },
      {
        id: 'srm-offers',
        label: 'Supplier Offers',
        path: '/srm/offers',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Log Supplier Offer' },
          { id: 'edit', label: 'Edit Terms' },
          { id: 'cancel', label: 'Reject Offer' },
          { id: 'approve', label: 'Accept Offer' },
          { id: 'send-email', label: 'Send Acceptance/Rejection Email' },
        ]
      },
      {
        id: 'srm-management',
        label: 'SRM Management',
        path: '/srm/management',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add to Approved Vendor List (AVL)' },
          { id: 'edit', label: 'Edit Scorecard' },
          { id: 'delete', label: 'Blacklist Vendor' },
          { id: 'approve', label: 'Approve Onboarding' },
          { id: 'send-email', label: 'Send Performance Report Email' },
        ]
      },
    ]
  },
  {
    id: 'demand-production',
    title: '5. Demand Forecasting & Production Planning Module',
    pages: [
      {
        id: 'forecast-entry',
        label: 'Forecast Entry',
        path: '/demand-forecasting/entry',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Period Forecast' },
          { id: 'edit', label: 'Edit Projections' },
          { id: 'cancel', label: 'Cancel' },
          { id: 'approve', label: 'Submit for Review' },
          { id: 'export', label: 'Export Forecast Spreadsheet' },
        ]
      },
      {
        id: 'forecast-review',
        label: 'Forecast Review',
        path: '/demand-forecasting/review',
        activities: [
          { id: 'view', label: 'View Trends' },
          { id: 'edit', label: 'Edit Multipliers/Growth Factors' },
          { id: 'approve', label: 'Submit to Approvals Board' },
          { id: 'export', label: 'Export Comparison Report' },
        ]
      },
      {
        id: 'forecast-approvals',
        label: 'Forecast Approvals',
        path: '/demand-forecasting/approvals',
        activities: [
          { id: 'view', label: 'View Pending Forecasts' },
          { id: 'cancel', label: 'Reject Forecast' },
          { id: 'approve', label: 'Approve Final Forecast' },
          { id: 'send-email', label: 'Send Forecast Approval Email' },
        ]
      },
      {
        id: 'demand-requests',
        label: 'Demand Requests',
        path: '/demand-distribution/requests',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Demand Request' },
          { id: 'edit', label: 'Edit Quantities' },
          { id: 'cancel', label: 'Cancel' },
          { id: 'approve', label: 'Approve Stock Allocation' },
          { id: 'export', label: 'Print Demand Slip' },
        ]
      },
      {
        id: 'demanded-items',
        label: 'Demanded Items Summary',
        path: '/demand-distribution/demanded-items',
        activities: [
          { id: 'view', label: 'View Consolidated Demand' },
          { id: 'edit', label: 'Re-allocate Stock' },
          { id: 'approve', label: 'Lock Summary for Production' },
          { id: 'export', label: 'Export Summary Excel' },
        ]
      },
      {
        id: 'distribution-tracking',
        label: 'Distribution Tracking',
        path: '/demand-distribution/tracking',
        activities: [
          { id: 'view', label: 'View Shipment Status' },
          { id: 'add', label: 'Log Update' },
          { id: 'edit', label: 'Edit ETA' },
          { id: 'approve', label: 'Confirm Delivery Receipt' },
          { id: 'send-email', label: 'Send Transit Notification Email' },
        ]
      },
      {
        id: 'production-planning',
        label: 'Production Planning',
        path: '/production-planning',
        activities: [
          { id: 'view', label: 'View Master Production Schedule (MPS)' },
          { id: 'add', label: 'Generate Schedule' },
          { id: 'edit', label: 'Reschedule Batches' },
          { id: 'cancel', label: 'Cancel Plan Line' },
          { id: 'approve', label: 'Lock Master Schedule' },
          { id: 'export', label: 'Export MPS Schedule PDF/Excel' },
        ]
      },
      {
        id: 'job-orders',
        label: 'Job Orders',
        path: '/production/job-orders',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add Job Order' },
          { id: 'edit', label: 'Edit Parameters' },
          { id: 'cancel', label: 'Cancel' },
          { id: 'approve', label: 'Release to Production Floor' },
          { id: 'export', label: 'Print Job Card PDF' },
        ]
      },
      {
        id: 'material-requests',
        label: 'Material Requests MR',
        path: '/production/material-requests',
        activities: [
          { id: 'view', label: 'View' },
          { id: 'add', label: 'Add MR' },
          { id: 'edit', label: 'Edit Quantities' },
          { id: 'cancel', label: 'Cancel MR' },
          { id: 'approve', label: 'Approve MR for Issuance' },
          { id: 'export', label: 'Print Material Request Slip' },
        ]
      },
      {
        id: 'stock-conversion',
        label: 'Stock Conversion Form',
        path: '/production/stock-conversion',
        activities: [
          { id: 'view', label: 'View Stock Conversions' },
          { id: 'add', label: 'Create Stock Conversion' },
          { id: 'export', label: 'Print Stock Conversion Form' },
        ]
      },
      {
        id: 'scrap-damaged',
        label: 'Scrap & Damaged Goods',
        path: '/production/scrap-damaged',
        activities: [
          { id: 'view', label: 'View Scrap & Damaged Records' },
          { id: 'add', label: 'Record Scrap / Damaged Goods' },
          { id: 'edit', label: 'Edit Record' },
          { id: 'delete', label: 'Delete Record' },
          { id: 'export', label: 'Export Report' },
        ]
      },
      {
        id: 'internal-issues',
        label: 'Internal Issues GIS',
        path: '/production/internal-issues',
        activities: [
          { id: 'view', label: 'View Issues' },
          { id: 'add', label: 'Issue Raw Materials' },
          { id: 'cancel', label: 'Reverse Unposted Issue' },
          { id: 'approve', label: 'Confirm Receipt on Floor' },
          { id: 'export', label: 'Print Internal Issue Slip' },
        ]
      },
      {
        id: 'fgrn',
        label: 'Finished Goods FGRN',
        path: '/production/fgrn',
        activities: [
          { id: 'view', label: 'View FGRN List' },
          { id: 'add', label: 'Add FGRN (Qty, Scrap, Batch)' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Void FGRN' },
          { id: 'approve', label: 'Approve & Transfer Stock' },
          { id: 'export', label: 'Print FGRN Certificate' },
        ]
      },
    ]
  },
  {
    id: 'inventory-wms',
    title: '6. Inventory & Warehouse Management System (WMS) Module',
    pages: [
      {
        id: 'stock-balance',
        label: 'Stock Balance List',
        path: '/inventory/balances',
        activities: [
          { id: 'view', label: 'View On-Hand Stock' },
          { id: 'export', label: 'Export Stock Balance Excel/PDF' },
        ]
      },
      {
        id: 'grn',
        label: 'Goods Received Note GRN',
        path: '/inventory/grn',
        activities: [
          { id: 'view', label: 'View GRN List' },
          { id: 'add', label: 'Add GRN against PO' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Void GRN' },
          { id: 'approve', label: 'Approve & Post to Stock' },
          { id: 'send-email', label: 'Print/Send GRN PDF Email' },
        ]
      },
      {
        id: 'adjustments',
        label: 'Stock Adjustments',
        path: '/inventory/adjustments',
        activities: [
          { id: 'view', label: 'View Adjustments' },
          { id: 'add', label: 'Add Adjustment (Surplus/Loss)' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Cancel Request' },
          { id: 'approve', label: 'Approve Stock Adjustment' },
          { id: 'export', label: 'Export Adjustment Voucher PDF' },
        ]
      },
      {
        id: 'transfers',
        label: 'Stock Transfers',
        path: '/inventory/transfers',
        activities: [
          { id: 'view', label: 'View Transfers' },
          { id: 'add', label: 'Add Transfer Request' },
          { id: 'edit', label: 'Edit Request' },
          { id: 'cancel', label: 'Cancel Request' },
          { id: 'approve', label: 'Authorize & Confirm Receipt' },
          { id: 'export', label: 'Print Transfer Gate Pass PDF' },
        ]
      },
      {
        id: 'issues',
        label: 'Stock Issues',
        path: '/inventory/issues',
        activities: [
          { id: 'view', label: 'View Issues' },
          { id: 'add', label: 'Add Stock Issue Voucher' },
          { id: 'edit', label: 'Edit Draft' },
          { id: 'cancel', label: 'Void Issue' },
          { id: 'approve', label: 'Approve Stock Issue' },
          { id: 'export', label: 'Print Stock Issue Voucher' },
        ]
      },
      {
        id: 'wms-setup',
        label: 'Warehouse Setup',
        path: '/wms/setup',
        activities: [
          { id: 'view', label: 'View WMS Layout' },
          { id: 'add', label: 'Add Bays/Rows/Racks/Shelves/Bins' },
          { id: 'edit', label: 'Edit Bin Capacity' },
          { id: 'delete', label: 'Deactivate Bin' },
          { id: 'export', label: 'Export Bin Map' },
        ]
      },
      {
        id: 'wms-balances',
        label: 'WMS Stock Balance',
        path: '/wms/balances',
        activities: [
          { id: 'view', label: 'View Bin-level Stock' },
          { id: 'export', label: 'Export WMS Bin Stock Report' },
        ]
      },
      {
        id: 'wms-receive',
        label: 'WMS Goods Receiving',
        path: '/wms/receive',
        activities: [
          { id: 'view', label: 'View Putaway Queue' },
          { id: 'add', label: 'Perform Bin Putaway' },
          { id: 'edit', label: 'Modify Assigned Bin' },
          { id: 'cancel', label: 'Cancel Task' },
          { id: 'approve', label: 'Confirm Putaway Completion' },
          { id: 'export', label: 'Print Putaway Label' },
        ]
      },
      {
        id: 'wms-issue',
        label: 'WMS Goods Issuing',
        path: '/wms/issue',
        activities: [
          { id: 'view', label: 'View Picking Queue' },
          { id: 'add', label: 'Generate Bin Picking List' },
          { id: 'edit', label: 'Confirm Picked Qty' },
          { id: 'cancel', label: 'Cancel Picking' },
          { id: 'approve', label: 'Confirm Picking Completion' },
          { id: 'export', label: 'Print Picking Sheet' },
        ]
      },
      {
        id: 'wms-control',
        label: 'WMS Inventory Control',
        path: '/wms/control',
        activities: [
          { id: 'view', label: 'View Cycle Count Schedules' },
          { id: 'add', label: 'Initiate Bin Count' },
          { id: 'edit', label: 'Record Physical Counts' },
          { id: 'approve', label: 'Approve Count Adjustment' },
          { id: 'export', label: 'Export Cycle Count Audit Report' },
        ]
      },
      {
        id: 'wms-transactions',
        label: 'WMS Transactions',
        path: '/wms/transactions',
        activities: [
          { id: 'view', label: 'View Bin Audit Log' },
          { id: 'export', label: 'Export WMS Audit Log Excel' },
        ]
      },
    ]
  },
  {
    id: 'distribution-crm-reports',
    title: '7. Distribution, CRM & Reports Modules',
    pages: [
      {
        id: 'distribution-dash',
        label: 'Distribution Dashboard',
        path: '/distribution',
        activities: [
          { id: 'view', label: 'View Network Performance' },
          { id: 'export', label: 'Export Distribution Performance Report' },
        ]
      },
      {
        id: 'distributor-transfer',
        label: 'Distributor Transfer',
        path: '/distribution/transfer',
        activities: [
          { id: 'view', label: 'View Transfers' },
          { id: 'add', label: 'Add Distributor Transfer' },
          { id: 'edit', label: 'Edit Details' },
          { id: 'cancel', label: 'Cancel' },
          { id: 'approve', label: 'Approve Transfer' },
          { id: 'export', label: 'Print Transfer Note' },
        ]
      },
      {
        id: 'distributor-issue',
        label: 'Distributor Issue',
        path: '/distribution/issue',
        activities: [
          { id: 'view', label: 'View Issues' },
          { id: 'add', label: 'Add Distributor Issue' },
          { id: 'edit', label: 'Edit Details' },
          { id: 'cancel', label: 'Void' },
          { id: 'approve', label: 'Approve Issue Voucher' },
          { id: 'export', label: 'Print Issue Receipt' },
        ]
      },
      {
        id: 'crm-catalog',
        label: 'CRM Product Catalog',
        path: '/crm/catalog',
        activities: [
          { id: 'view', label: 'Browse Catalog' },
          { id: 'add', label: 'Add to Wishlist/Inquiry' },
          { id: 'export', label: 'Export Catalog PDF / Email Brochure' },
        ]
      },
      {
        id: 'crm-requests',
        label: 'CRM Customer Requests',
        path: '/crm/requests',
        activities: [
          { id: 'view', label: 'View Inquiries' },
          { id: 'add', label: 'Add Inquiry Ticket' },
          { id: 'edit', label: 'Update Status & Follow-up' },
          { id: 'cancel', label: 'Close/Archive' },
          { id: 'approve', label: 'Convert to Quotation/Order' },
          { id: 'send-email', label: 'Send Quotation Email' },
        ]
      },
      {
        id: 'crm-price-rules',
        label: 'CRM Price Rules',
        path: '/crm/price-rules',
        activities: [
          { id: 'view', label: 'View Price Rules' },
          { id: 'add', label: 'Add Custom Price Rule' },
          { id: 'edit', label: 'Edit Conditions' },
          { id: 'delete', label: 'Deactivate Rule' },
          { id: 'approve', label: 'Approve Price Rule' },
          { id: 'export', label: 'Export Pricing Rules Matrix' },
        ]
      },
      {
        id: 'reports-dash',
        label: 'Reports Dashboard',
        path: '/reports',
        activities: [
          { id: 'view', label: 'View & Generate All Domain Reports' },
          { id: 'add', label: 'Save Template' },
          { id: 'edit', label: 'Modify Parameters/Dates' },
          { id: 'delete', label: 'Delete Saved Template' },
          { id: 'export', label: 'Export PDF/Excel' },
          { id: 'send-email', label: 'Schedule Automated Email' },
        ]
      },
    ]
  }
];

interface RbacPermissionTreeProps {
  value: Record<string, string[]>; // e.g. { "stock-item": ["view", "add", "edit"] }
  onChange: (newValue: Record<string, string[]>) => void;
  selectedRole?: string;
}

export const RbacPermissionTree: React.FC<RbacPermissionTreeProps> = ({
  value = {},
  onChange,
  selectedRole = 'user'
}) => {
  const { currentTheme } = useTheme();
  const isDark = currentTheme === 'theme_dark_pro';

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    master: true,
    'accounts-finance': true,
  });
  const [searchTerm, setSearchTerm] = useState('');

  const toggleModuleExpand = (modId: string) => {
    setExpandedModules(prev => ({ ...prev, [modId]: !prev[modId] }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    SYSTEM_MODULES.forEach(m => { all[m.id] = true; });
    setExpandedModules(all);
  };

  const collapseAll = () => {
    setExpandedModules({});
  };

  // Helper getters
  const getPageActivities = (pageId: string): string[] => {
    return value[pageId] || [];
  };

  const isActivityChecked = (pageId: string, actId: string): boolean => {
    return (value[pageId] || []).includes(actId);
  };

  const toggleActivity = (pageId: string, actId: string) => {
    const current = getPageActivities(pageId);
    let next: string[];
    if (current.includes(actId)) {
      next = current.filter(a => a !== actId);
    } else {
      next = [...current, actId];
    }
    const nextValue = { ...value };
    if (next.length > 0) {
      nextValue[pageId] = next;
    } else {
      delete nextValue[pageId];
    }
    onChange(nextValue);
  };

  const isPageChecked = (page: PageOption): 'all' | 'some' | 'none' => {
    const current = getPageActivities(page.id);
    if (current.length === 0) return 'none';
    if (current.length === page.activities.length) return 'all';
    return 'some';
  };

  const togglePage = (page: PageOption) => {
    const state = isPageChecked(page);
    const nextValue = { ...value };
    if (state === 'all') {
      delete nextValue[page.id];
    } else {
      nextValue[page.id] = page.activities.map(a => a.id);
    }
    onChange(nextValue);
  };

  const isModuleChecked = (mod: ModuleOption): 'all' | 'some' | 'none' => {
    let totalActs = 0;
    let checkedActs = 0;
    mod.pages.forEach(p => {
      totalActs += p.activities.length;
      const selected = getPageActivities(p.id);
      checkedActs += selected.length;
    });
    if (checkedActs === 0) return 'none';
    if (checkedActs === totalActs) return 'all';
    return 'some';
  };

  const toggleModule = (mod: ModuleOption) => {
    const state = isModuleChecked(mod);
    const nextValue = { ...value };
    if (state === 'all') {
      mod.pages.forEach(p => {
        delete nextValue[p.id];
      });
    } else {
      mod.pages.forEach(p => {
        nextValue[p.id] = p.activities.map(a => a.id);
      });
    }
    onChange(nextValue);
  };

  // Preset Role Applicator
  const applyRolePreset = (roleKey: string) => {
    const nextValue: Record<string, string[]> = {};
    const lowerRole = roleKey.toLowerCase();

    if (lowerRole === 'admin' || lowerRole === 'admins') {
      // Check ALL
      SYSTEM_MODULES.forEach(mod => {
        mod.pages.forEach(p => {
          nextValue[p.id] = p.activities.map(a => a.id);
        });
      });
    } else if (lowerRole === 'manager' || lowerRole === 'managers') {
      // Check View, Add, Edit, Approve, Export across modules
      SYSTEM_MODULES.forEach(mod => {
        mod.pages.forEach(p => {
          nextValue[p.id] = p.activities
            .filter(a => ['view', 'add', 'edit', 'approve', 'export', 'send-email', 'receipt'].includes(a.id))
            .map(a => a.id);
        });
      });
    } else if (lowerRole === 'supervisor' || lowerRole === 'supervisors') {
      // Check View, Add, Edit across operational modules
      SYSTEM_MODULES.forEach(mod => {
        mod.pages.forEach(p => {
          nextValue[p.id] = p.activities
            .filter(a => ['view', 'add', 'edit'].includes(a.id))
            .map(a => a.id);
        });
      });
    } else {
      // Basic User: View and Add
      SYSTEM_MODULES.forEach(mod => {
        mod.pages.forEach(p => {
          nextValue[p.id] = p.activities
            .filter(a => ['view', 'add'].includes(a.id))
            .map(a => a.id);
        });
      });
    }
    onChange(nextValue);
  };

  // Filter modules/pages by search term
  const filteredModules = SYSTEM_MODULES.map(mod => {
    if (!searchTerm.trim()) return mod;
    const term = searchTerm.toLowerCase();
    const modMatch = mod.title.toLowerCase().includes(term);
    const filteredPages = mod.pages.filter(p => {
      const pageMatch = p.label.toLowerCase().includes(term) || p.path.toLowerCase().includes(term);
      const actMatch = p.activities.some(a => a.label.toLowerCase().includes(term));
      return pageMatch || actMatch;
    });
    if (modMatch) return mod;
    if (filteredPages.length > 0) return { ...mod, pages: filteredPages };
    return null;
  }).filter(Boolean) as ModuleOption[];

  return (
    <div className={`space-y-4 rounded-xl border p-4 shadow-sm ${
      isDark ? 'bg-slate-900/90 border-slate-800 text-slate-100' : 'bg-white border-gray-200 text-gray-800'
    }`}>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200 dark:border-slate-800">
        <div>
          <h4 className="text-base font-bold flex items-center gap-2 text-indigo-500">
            <span>🔐 Module & Activity Access Matrix</span>
          </h4>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Assign granular view, add, edit, delete, approval, and export permissions.
          </p>
        </div>

        {/* Quick Role Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 mr-1">Role Preset:</span>
          {['User', 'Supervisor', 'Manager', 'Admin'].map(rName => (
            <button
              key={rName}
              type="button"
              onClick={() => applyRolePreset(rName)}
              className="px-2.5 py-1 text-xs font-semibold rounded-md border border-indigo-500/30 bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500 hover:text-white transition-colors"
            >
              Set {rName}
            </button>
          ))}
        </div>
      </div>

      {/* Controls & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <FiSearch className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search module, page, or action..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-gray-50 border-gray-300 text-gray-900'
            }`}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={expandAll}
            className="px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-slate-300 hover:text-indigo-500 underline"
          >
            Expand All
          </button>
          <span className="text-gray-300 dark:text-slate-700">|</span>
          <button
            type="button"
            onClick={collapseAll}
            className="px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-slate-300 hover:text-indigo-500 underline"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Tree Content Area */}
      <div className="max-h-96 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
        {filteredModules.length === 0 ? (
          <div className="p-6 text-center text-xs text-gray-500 dark:text-slate-400">
            No modules or activities match "{searchTerm}"
          </div>
        ) : (
          filteredModules.map(mod => {
            const isExpanded = expandedModules[mod.id] || searchTerm.length > 0;
            const modCheckState = isModuleChecked(mod);

            return (
              <div
                key={mod.id}
                className={`rounded-lg border transition-all ${
                  isDark ? 'border-slate-800 bg-slate-800/40' : 'border-gray-200 bg-gray-50/60'
                }`}
              >
                {/* Module Header Bar */}
                <div className="flex items-center justify-between px-3 py-2 cursor-pointer select-none border-b border-transparent dark:border-slate-800/50">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleModuleExpand(mod.id)}
                      className="p-1 text-gray-400 hover:text-indigo-500"
                    >
                      {isExpanded ? <FiChevronDown className="w-4 h-4" /> : <FiChevronRight className="w-4 h-4" />}
                    </button>

                    <div
                      onClick={() => toggleModule(mod)}
                      className="flex items-center gap-2 text-indigo-500 hover:text-indigo-600 cursor-pointer font-bold text-xs sm:text-sm"
                    >
                      {modCheckState === 'all' && <FiCheckSquare className="w-4 h-4 text-emerald-500" />}
                      {modCheckState === 'some' && <FiMinusSquare className="w-4 h-4 text-amber-500" />}
                      {modCheckState === 'none' && <FiSquare className="w-4 h-4 text-gray-400" />}
                      <span>{mod.title}</span>
                    </div>
                  </div>

                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                    {mod.pages.length} Pages
                  </span>
                </div>

                {/* Module Pages List */}
                {isExpanded && (
                  <div className="p-3 space-y-3 bg-white/50 dark:bg-slate-900/50 rounded-b-lg border-t border-gray-100 dark:border-slate-800">
                    {mod.pages.map(page => {
                      const pageCheckState = isPageChecked(page);

                      return (
                        <div
                          key={page.id}
                          className={`p-2.5 rounded-lg border transition-colors ${
                            isDark ? 'bg-slate-800/70 border-slate-700/80' : 'bg-white border-gray-200'
                          }`}
                        >
                          {/* Page Title & Checkbox */}
                          <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-700/60 mb-2">
                            <div
                              onClick={() => togglePage(page)}
                              className="flex items-center gap-2 cursor-pointer font-semibold text-xs text-gray-800 dark:text-slate-100 hover:text-indigo-500"
                            >
                              {pageCheckState === 'all' && <FiCheckSquare className="w-4 h-4 text-emerald-500" />}
                              {pageCheckState === 'some' && <FiMinusSquare className="w-4 h-4 text-amber-500" />}
                              {pageCheckState === 'none' && <FiSquare className="w-4 h-4 text-gray-400" />}
                              <span>{page.label}</span>
                              <span className="text-[10px] text-gray-400 font-normal">({page.path})</span>
                            </div>
                          </div>

                          {/* Activities Badges Grid */}
                          <div className="flex flex-wrap gap-2">
                            {page.activities.map(act => {
                              const isChecked = isActivityChecked(page.id, act.id);

                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onClick={() => toggleActivity(page.id, act.id)}
                                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                                    isChecked
                                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-sm'
                                      : 'bg-gray-100 dark:bg-slate-700/50 text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600'
                                  }`}
                                >
                                  {isChecked ? (
                                    <FiCheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                                  ) : (
                                    <FiSquare className="w-3.5 h-3.5 text-gray-400" />
                                  )}
                                  <span>{act.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default RbacPermissionTree;

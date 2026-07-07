-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jun 25, 2026 at 06:14 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `vis_erp_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `balance_orders`
--

CREATE TABLE `balance_orders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `invoice_id` bigint(20) UNSIGNED NOT NULL,
  `bo_number` varchar(50) NOT NULL,
  `bo_date` date NOT NULL,
  `status` enum('Pending','Partially Fulfilled','Closed') DEFAULT 'Pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `balance_orders`
--

INSERT INTO `balance_orders` (`id`, `invoice_id`, `bo_number`, `bo_date`, `status`, `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_by`, `deleted_at`) VALUES
(1, 20, 'BO_20_5017', '2026-01-26', 'Pending', '2026-01-26 06:39:05', NULL, '2026-01-26 06:39:05', NULL, NULL, NULL),
(2, 19, 'BO_19_4027', '2026-01-26', 'Pending', '2026-01-26 06:42:44', NULL, '2026-01-26 06:42:44', NULL, NULL, NULL),
(3, 21, 'BO_21_2156', '2026-01-26', 'Pending', '2026-01-26 06:56:52', NULL, '2026-01-26 06:56:52', NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `balance_order_items`
--

CREATE TABLE `balance_order_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `balance_order_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `item_name` varchar(255) DEFAULT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `balance_order_items`
--

INSERT INTO `balance_order_items` (`id`, `balance_order_id`, `item_id`, `item_name`, `quantity`, `uom`, `deleted_at`) VALUES
(1, 1, 1, 'the way', 4.00, '45', NULL),
(2, 1, 2, 'swert', 3.00, 'kg', NULL),
(3, 2, 1, 'the way', 3.00, '45', NULL),
(4, 2, 2, 'swert', 4.00, 'kg', NULL),
(5, 3, 1, 'the way', 10.00, '45', NULL),
(6, 3, 2, 'swert', 4.00, 'kg', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `bill_types`
--

CREATE TABLE `bill_types` (
  `id` int(11) NOT NULL,
  `billtype_code` varchar(50) NOT NULL,
  `billtype_description` text DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `bill_types`
--

INSERT INTO `bill_types` (`id`, `billtype_code`, `billtype_description`, `created_by`, `created_at`, `updated_at`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`) VALUES
(1, 'promo code', 'promo offer', NULL, '2026-01-13 14:13:26', '2026-01-13 14:13:26', NULL, 1, NULL, NULL),
(3, '11', '11', NULL, '2026-01-13 15:12:49', '2026-01-13 15:12:49', NULL, 1, NULL, NULL),
(4, 'ggggg', 'gggggg', NULL, '2026-01-13 15:18:16', '2026-01-19 10:04:23', '2026-01-19 10:04:23', 0, NULL, NULL),
(5, 'ssss', 'ssssss', NULL, '2026-01-13 15:32:43', '2026-01-13 15:32:43', NULL, 1, NULL, NULL),
(6, 'Delivery', 'Delivery free offer', NULL, '2026-01-26 14:47:21', '2026-01-26 14:47:21', NULL, 1, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `credit_notes`
--

CREATE TABLE `credit_notes` (
  `id` int(11) NOT NULL,
  `credit_note_no` varchar(50) DEFAULT NULL,
  `credit_note_date` date DEFAULT NULL,
  `invoice_no` varchar(50) DEFAULT NULL,
  `customer_code` varchar(50) DEFAULT NULL,
  `hand_chit_date` date DEFAULT NULL,
  `less_invoice_no` varchar(50) DEFAULT NULL,
  `reference_no` varchar(50) DEFAULT NULL,
  `reference_type` varchar(50) DEFAULT NULL,
  `grand_total` decimal(15,2) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `linked_invoice_id` bigint(20) UNSIGNED DEFAULT NULL,
  `credit_note_type` enum('Refund','Remaining Balance','Discount') DEFAULT 'Refund',
  `return_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `credit_notes`
--

INSERT INTO `credit_notes` (`id`, `credit_note_no`, `credit_note_date`, `invoice_no`, `customer_code`, `hand_chit_date`, `less_invoice_no`, `reference_no`, `reference_type`, `grand_total`, `created_by`, `created_at`, `updated_at`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`, `linked_invoice_id`, `credit_note_type`, `return_id`) VALUES
(1, '1', '0011-11-11', '111', '11', '0011-11-11', '11', '11', '11', 11.00, NULL, '2026-01-13 15:12:16', '2026-01-13 15:12:16', NULL, 1, NULL, NULL, NULL, 'Refund', NULL),
(2, '111', NULL, '199', '1999', '0000-00-00', '199', '199', '118', 199.00, NULL, '2026-01-14 11:02:56', '2026-01-14 11:02:56', NULL, 1, NULL, NULL, NULL, 'Refund', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `crm_catalog_items`
--

CREATE TABLE `crm_catalog_items` (
  `id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `is_visible` tinyint(1) DEFAULT 1,
  `show_price` tinyint(1) DEFAULT 1,
  `show_qty` tinyint(1) DEFAULT 1,
  `override_qty_default` int(11) DEFAULT NULL,
  `display_order` int(11) DEFAULT 0,
  `override_price_default` decimal(10,2) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `crm_catalog_items`
--

INSERT INTO `crm_catalog_items` (`id`, `item_id`, `is_visible`, `show_price`, `show_qty`, `override_qty_default`, `display_order`, `override_price_default`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 3, 1, 1, 1, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-20 04:31:06', '2026-02-20 04:31:06', NULL),
(2, 3, 1, 1, 1, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-20 04:35:45', '2026-02-20 04:35:45', NULL),
(3, 3, 1, 1, 1, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-20 04:36:57', '2026-02-20 04:36:57', NULL),
(4, 3, 1, 1, 1, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-20 04:40:29', '2026-02-20 04:40:29', NULL),
(5, 1, 1, 0, 0, NULL, 999, NULL, 1, 1, NULL, '2026-03-21 07:03:36', '2026-03-21 07:03:36', NULL),
(6, 2, 1, 1, 1, NULL, 999, NULL, 1, 1, NULL, '2026-03-21 07:16:18', '2026-03-26 10:31:22', NULL),
(7, 4, 1, 1, 1, NULL, 999, NULL, 1, 1, NULL, '2026-03-21 07:17:13', '2026-03-26 10:31:22', NULL),
(8, 1, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 04:56:09', '2026-03-25 04:56:09', NULL),
(9, 1, 1, 0, 0, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:31:17', '2026-03-26 10:31:22', NULL),
(10, 1, 1, 0, 0, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:31:32', '2026-03-26 10:31:22', NULL),
(11, 7, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:31:45', '2026-03-26 10:31:22', NULL),
(12, 3, 1, 1, 1, NULL, 1, NULL, 343525, 343525, NULL, '2026-03-25 05:37:55', '2026-03-26 10:31:22', NULL),
(13, 6, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:38:05', '2026-03-26 10:31:22', NULL),
(14, 5, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:38:15', '2026-03-26 10:31:22', NULL),
(15, 3, 1, 1, 1, NULL, 1, NULL, 343525, 343525, NULL, '2026-03-25 05:38:21', '2026-03-26 10:31:22', NULL),
(16, 1, 1, 0, 0, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:38:27', '2026-03-26 10:31:22', NULL),
(17, 5, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:46:35', '2026-03-25 05:46:35', NULL),
(18, 6, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:46:52', '2026-03-25 05:46:52', NULL),
(19, 5, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:46:53', '2026-03-25 05:46:53', NULL),
(20, 2, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 05:51:20', '2026-03-25 05:51:20', NULL),
(21, 2, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:02:31', '2026-03-25 06:02:31', NULL),
(22, 2, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:03:47', '2026-03-25 06:03:47', NULL),
(23, 2, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:03:57', '2026-03-25 06:03:57', NULL),
(24, 1, 1, 0, 0, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:08', '2026-03-25 06:05:08', NULL),
(25, 3, 1, 1, 1, NULL, 1, NULL, 343525, 343525, NULL, '2026-03-25 06:05:09', '2026-03-25 06:05:09', NULL),
(26, 4, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:22', '2026-03-25 06:05:22', NULL),
(27, 7, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:23', '2026-03-25 06:05:23', NULL),
(28, 1, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:35', '2026-03-26 10:31:22', NULL),
(29, 6, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:54', '2026-03-26 10:31:22', NULL),
(30, 7, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:55', '2026-03-26 10:31:22', NULL),
(31, 4, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:05:57', '2026-03-26 10:31:22', NULL),
(32, 3, 1, 1, 1, NULL, 1, NULL, 343525, 343525, NULL, '2026-03-25 06:05:59', '2026-03-26 10:31:22', NULL),
(33, 1, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:06:35', '2026-03-25 06:06:35', NULL),
(34, 1, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:06:55', '2026-03-26 10:31:22', NULL),
(35, 1, 1, 1, 1, NULL, 999, NULL, 343525, 343525, NULL, '2026-03-25 06:07:02', '2026-03-25 06:07:02', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `crm_price_rules`
--

CREATE TABLE `crm_price_rules` (
  `id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `customer_id` int(11) DEFAULT NULL,
  `priority` int(11) DEFAULT 0,
  `price` decimal(10,2) NOT NULL,
  `start_date` datetime DEFAULT NULL,
  `end_date` datetime DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `crm_purchase_requests`
--

CREATE TABLE `crm_purchase_requests` (
  `id` int(11) NOT NULL,
  `request_number` varchar(50) DEFAULT NULL,
  `customer_id` int(11) NOT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `total_amount` decimal(10,2) DEFAULT 0.00,
  `sales_order_id` int(11) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `crm_purchase_requests`
--

INSERT INTO `crm_purchase_requests` (`id`, `request_number`, `customer_id`, `status`, `total_amount`, `sales_order_id`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'PR-000001', 17, 'Converted', 500.00, 30, 1, NULL, NULL, '2026-02-20 04:31:06', '2026-03-25 06:43:21', NULL),
(2, 'PR-000002', 17, 'Converted', 500.00, 26, 1, NULL, NULL, '2026-02-20 04:35:45', '2026-03-19 10:58:24', NULL),
(3, 'PR-000003', 17, 'Approved', 500.00, NULL, 1, NULL, NULL, '2026-02-20 04:36:57', '2026-02-20 04:36:57', NULL),
(4, 'PR-000004', 17, 'Converted', 500.00, 24, 1, NULL, NULL, '2026-02-20 04:40:29', '2026-02-20 04:40:29', NULL),
(5, 'PR-000005', 0, 'Converted', 0.00, 25, 1, NULL, NULL, '2026-02-20 04:56:18', '2026-03-19 10:58:00', NULL),
(6, 'PR-000006', 0, 'Submitted', 100.00, NULL, 1, NULL, NULL, '2026-03-09 04:11:05', '2026-03-09 04:11:05', NULL),
(7, 'PR-000007', 0, 'Submitted', 0.00, NULL, 1, NULL, NULL, '2026-03-09 04:19:36', '2026-03-09 04:19:36', NULL),
(8, 'PR-000008', 0, 'Submitted', 0.00, NULL, 1, NULL, NULL, '2026-03-09 05:36:00', '2026-03-09 05:36:00', NULL),
(9, 'PR-000009', 0, 'Approved', 23.00, NULL, 343525, NULL, NULL, '2026-03-25 05:30:22', '2026-03-25 05:30:38', NULL),
(10, 'PR-000010', 0, 'Submitted', 100.00, NULL, 343532, NULL, NULL, '2026-03-26 07:01:55', '2026-03-26 07:01:56', NULL),
(11, 'PR-000011', 0, 'Submitted', 700.00, NULL, 343525, NULL, NULL, '2026-03-26 07:16:48', '2026-03-26 07:16:48', NULL),
(12, 'PR-000012', 0, 'Approved', 15.00, NULL, 343532, NULL, NULL, '2026-03-26 07:17:19', '2026-03-26 08:31:24', NULL),
(13, 'PR-000013', 0, 'Converted', 3000.00, 31, 343532, NULL, NULL, '2026-03-26 07:19:48', '2026-03-26 07:47:11', NULL),
(14, 'PR-000014', 0, 'Approved', 1060.00, NULL, 343532, NULL, NULL, '2026-03-26 08:10:50', '2026-03-26 08:12:44', NULL),
(15, 'PR-000015', 0, 'Converted', 3.00, 32, 343532, NULL, NULL, '2026-03-26 08:28:50', '2026-03-26 08:32:36', NULL),
(16, 'PR-000016', 0, 'Converted', 4000.00, 33, 343532, NULL, NULL, '2026-03-26 08:48:16', '2026-03-26 08:48:51', NULL),
(17, 'PR-000017', 0, 'Converted', 9.00, 34, 343532, NULL, NULL, '2026-03-26 09:05:39', '2026-03-26 09:09:40', NULL),
(18, 'PR-000018', 0, 'Submitted', 0.00, NULL, 343532, NULL, NULL, '2026-03-26 09:06:07', '2026-03-26 09:06:07', NULL),
(19, 'PR-000019', 0, 'Submitted', 0.00, NULL, 1, NULL, NULL, '2026-03-26 09:24:52', '2026-03-26 09:24:52', NULL),
(20, 'PR-000020', 0, 'Submitted', 200.00, NULL, 343525, NULL, NULL, '2026-03-26 10:21:53', '2026-03-26 10:21:53', NULL),
(21, 'PR-000021', 18, 'Submitted', 100.00, NULL, 343532, NULL, NULL, '2026-03-27 11:31:49', '2026-03-27 11:31:49', NULL),
(22, 'PR-000022', 0, 'Submitted', 122345.00, NULL, 343525, NULL, NULL, '2026-04-06 07:03:28', '2026-04-06 07:03:28', NULL),
(23, 'PR-000023', 0, 'Submitted', 123385.00, NULL, 343525, NULL, NULL, '2026-04-06 07:04:05', '2026-04-06 07:04:06', NULL),
(24, 'PR-000024', 0, 'Submitted', 1000.00, NULL, 343525, NULL, NULL, '2026-04-06 07:04:27', '2026-04-06 07:04:27', NULL),
(25, 'PR-000025', 18, 'Rejected', 103.00, NULL, 343532, NULL, NULL, '2026-04-06 11:36:43', '2026-04-06 11:39:52', NULL),
(26, 'PR-000026', 18, 'Converted', 123395.00, 35, 343532, NULL, NULL, '2026-04-06 11:40:19', '2026-04-06 11:41:02', NULL),
(27, 'PR-000027', 18, 'Approved', 122345.00, NULL, 343532, NULL, NULL, '2026-04-08 05:50:38', '2026-05-25 11:30:11', NULL),
(28, 'PR-000028', 18, 'Submitted', 122348.00, NULL, 343532, NULL, NULL, '2026-04-10 10:00:29', '2026-04-10 10:00:29', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `crm_request_items`
--

CREATE TABLE `crm_request_items` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `item_id` int(11) NOT NULL,
  `quantity` decimal(10,2) NOT NULL,
  `quoted_price` decimal(10,2) DEFAULT 0.00,
  `final_price` decimal(10,2) DEFAULT 0.00,
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `crm_request_items`
--

INSERT INTO `crm_request_items` (`id`, `request_id`, `item_id`, `quantity`, `quoted_price`, `final_price`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 1, 3, 5.00, 100.00, 100.00, NULL, NULL, NULL, '2026-02-20 04:31:06', '2026-02-20 04:31:06', NULL),
(2, 2, 3, 5.00, 100.00, 100.00, NULL, NULL, NULL, '2026-02-20 04:35:46', '2026-02-20 04:35:46', NULL),
(3, 3, 3, 5.00, 100.00, 100.00, NULL, NULL, NULL, '2026-02-20 04:36:57', '2026-02-20 04:36:57', NULL),
(4, 4, 3, 5.00, 100.00, 100.00, NULL, NULL, NULL, '2026-02-20 04:40:29', '2026-02-20 04:40:29', NULL),
(5, 5, 1, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-02-20 04:56:18', '2026-02-20 04:56:18', NULL),
(6, 6, 2, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-09 04:11:05', '2026-03-09 04:11:05', NULL),
(7, 6, 3, 1.00, 100.00, 100.00, NULL, NULL, NULL, '2026-03-09 04:11:05', '2026-03-09 04:11:05', NULL),
(8, 7, 2, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-09 04:19:36', '2026-03-09 04:19:36', NULL),
(9, 7, 4, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-09 04:19:36', '2026-03-09 04:19:36', NULL),
(10, 8, 0, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-09 05:36:00', '2026-03-09 05:36:00', NULL),
(11, 8, 0, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-09 05:36:00', '2026-03-09 05:36:00', NULL),
(12, 9, 1, 1.00, 3.00, 3.00, NULL, NULL, NULL, '2026-03-25 05:30:22', '2026-03-25 05:30:22', NULL),
(13, 9, 6, 1.00, 20.00, 20.00, NULL, NULL, NULL, '2026-03-25 05:30:22', '2026-03-25 05:30:22', NULL),
(14, 10, 3, 1.00, 100.00, 100.00, NULL, NULL, NULL, '2026-03-26 07:01:55', '2026-03-26 07:01:55', NULL),
(15, 11, 3, 7.00, 100.00, 100.00, NULL, NULL, NULL, '2026-03-26 07:16:48', '2026-03-26 07:16:48', NULL),
(16, 12, 1, 5.00, 3.00, 3.00, NULL, NULL, NULL, '2026-03-26 07:17:19', '2026-03-26 07:17:19', NULL),
(17, 13, 8, 3.00, 1000.00, 1000.00, NULL, NULL, NULL, '2026-03-26 07:19:48', '2026-03-26 07:19:48', NULL),
(18, 13, 7, 3.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-26 07:19:48', '2026-03-26 07:19:48', NULL),
(19, 14, 8, 1.00, 1000.00, 1000.00, NULL, NULL, NULL, '2026-03-26 08:10:50', '2026-03-26 08:10:50', NULL),
(20, 14, 5, 4.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-26 08:10:50', '2026-03-26 08:10:50', NULL),
(21, 14, 1, 20.00, 3.00, 3.00, NULL, NULL, NULL, '2026-03-26 08:10:50', '2026-03-26 08:10:50', NULL),
(22, 15, 1, 1.00, 3.00, 3.00, NULL, NULL, NULL, '2026-03-26 08:28:50', '2026-03-26 08:28:50', NULL),
(23, 15, 2, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-26 08:28:50', '2026-03-26 08:28:50', NULL),
(24, 15, 5, 1.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-26 08:28:51', '2026-03-26 08:28:51', NULL),
(25, 16, 8, 4.00, 1000.00, 1000.00, NULL, NULL, NULL, '2026-03-26 08:48:16', '2026-03-26 08:48:16', NULL),
(26, 17, 1, 3.00, 3.00, 3.00, NULL, NULL, NULL, '2026-03-26 09:05:40', '2026-03-26 09:05:40', NULL),
(27, 18, 6, 3.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-26 09:06:08', '2026-03-26 09:06:08', NULL),
(28, 19, 7, 7.00, 0.00, 0.00, NULL, NULL, NULL, '2026-03-26 09:24:52', '2026-03-26 09:24:52', NULL),
(29, 20, 3, 2.00, 100.00, 100.00, NULL, NULL, NULL, '2026-03-26 10:21:53', '2026-03-26 10:21:53', NULL),
(30, 21, 3, 1.00, 100.00, 100.00, NULL, NULL, NULL, '2026-03-27 11:31:49', '2026-03-27 11:31:49', NULL),
(31, 22, 2, 1.00, 122345.00, 122345.00, NULL, NULL, NULL, '2026-04-06 07:03:28', '2026-04-06 07:03:28', NULL),
(32, 23, 4, 1.00, 20.00, 20.00, NULL, NULL, NULL, '2026-04-06 07:04:06', '2026-04-06 07:04:06', NULL),
(33, 23, 2, 1.00, 122345.00, 122345.00, NULL, NULL, NULL, '2026-04-06 07:04:06', '2026-04-06 07:04:06', NULL),
(34, 23, 8, 1.00, 1000.00, 1000.00, NULL, NULL, NULL, '2026-04-06 07:04:06', '2026-04-06 07:04:06', NULL),
(35, 23, 6, 1.00, 20.00, 20.00, NULL, NULL, NULL, '2026-04-06 07:04:06', '2026-04-06 07:04:06', NULL),
(36, 24, 4, 50.00, 20.00, 20.00, NULL, NULL, NULL, '2026-04-06 07:04:27', '2026-04-06 07:04:27', NULL),
(37, 25, 3, 1.00, 100.00, 100.00, NULL, NULL, NULL, '2026-04-06 11:36:43', '2026-04-06 11:36:43', NULL),
(38, 25, 1, 1.00, 3.00, 3.00, NULL, NULL, NULL, '2026-04-06 11:36:43', '2026-04-06 11:36:43', NULL),
(39, 26, 2, 1.00, 122345.00, 122345.00, NULL, NULL, NULL, '2026-04-06 11:40:19', '2026-04-06 11:40:19', NULL),
(40, 26, 5, 1.00, 50.00, 50.00, NULL, NULL, NULL, '2026-04-06 11:40:19', '2026-04-06 11:40:19', NULL),
(41, 26, 8, 1.00, 1000.00, 1000.00, NULL, NULL, NULL, '2026-04-06 11:40:19', '2026-04-06 11:40:19', NULL),
(42, 27, 2, 1.00, 122345.00, 122345.00, NULL, NULL, NULL, '2026-04-08 05:50:38', '2026-04-08 05:50:38', NULL),
(43, 28, 1, 1.00, 3.00, 3.00, NULL, NULL, NULL, '2026-04-10 10:00:29', '2026-04-10 10:00:29', NULL),
(44, 28, 2, 1.00, 122345.00, 122345.00, NULL, NULL, NULL, '2026-04-10 10:00:29', '2026-04-10 10:00:29', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `customer_code` varchar(50) NOT NULL,
  `customer_name` varchar(255) NOT NULL,
  `customer_vat_number` varchar(100) DEFAULT NULL,
  `customer_svat_number` varchar(100) DEFAULT NULL,
  `customer_address_line1` varchar(255) DEFAULT NULL,
  `customer_address_line2` varchar(255) DEFAULT NULL,
  `customer_type_of_customer` varchar(100) DEFAULT NULL,
  `customer_mobile_number` varchar(50) DEFAULT NULL,
  `customer_fixed_phone_number` varchar(50) DEFAULT NULL,
  `customer_email` varchar(255) DEFAULT NULL,
  `customer_payment_terms` varchar(100) DEFAULT NULL,
  `customer_credit_limit` decimal(15,2) DEFAULT NULL,
  `customer_credit_period` varchar(50) DEFAULT NULL,
  `customer_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `deleted_by` bigint(20) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  `email` varchar(255) DEFAULT NULL,
  `tin_number` varchar(50) DEFAULT NULL,
  `is_distributor` tinyint(1) DEFAULT 0,
  `virtual_warehouse_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `customers`
--

INSERT INTO `customers` (`id`, `customer_code`, `customer_name`, `customer_vat_number`, `customer_svat_number`, `customer_address_line1`, `customer_address_line2`, `customer_type_of_customer`, `customer_mobile_number`, `customer_fixed_phone_number`, `customer_email`, `customer_payment_terms`, `customer_credit_limit`, `customer_credit_period`, `customer_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`, `email`, `tin_number`, `is_distributor`, `virtual_warehouse_id`) VALUES
(1, '001', 'Shiva', '2203', '2204', '32', 'daisy', '1', '0221122444', '122334455', 'shiva@gmail.com', '2', 1.00, '21', 4, NULL, NULL, NULL, NULL, '2026-01-04 22:37:01', '2026-01-14 05:05:58', 1, 'test@example.com', NULL, 0, NULL),
(2, '22', 'fffffff', '11', 'dd', '11', 'fhieff', '11', '111', '11', '11', '11', 11.00, '111', 11, NULL, NULL, 343525, '2026-03-27 10:38:22', '2026-01-06 17:02:48', '2026-03-27 10:38:22', 0, NULL, NULL, 0, NULL),
(3, 'Sanduni', 'Sanduni', 'aa', 'aa', 'ss', 'ss', 'ss', 'sss', 'ss', 'sss', 'ss', 4.00, 'ss', 3, NULL, NULL, NULL, NULL, '2026-01-06 11:35:40', '2026-01-06 11:35:40', 1, NULL, NULL, 0, NULL),
(4, 'ssss', 'ddd', '11', 'dd', '11', 'fhieff', '11', '111', '11', '11', '11', 11.00, '111', 11, NULL, NULL, NULL, NULL, '2026-01-07 01:38:29', '2026-01-07 01:38:29', 1, NULL, NULL, 0, NULL),
(5, 'abiiiiii', 'dfdzvz', '54444', '55', '565665', '111', '11', '11', '22', 'adfz', '211', 201.00, '212', 127, NULL, NULL, 343525, '2026-03-27 10:39:21', '2026-01-07 04:47:09', '2026-03-27 10:39:21', 0, NULL, NULL, 0, NULL),
(6, '11', 'afgaa', 'aa', 'aa', 'aa', 'aa', 'aa', '1344', '4111', 'aaa', 'aa', 2.00, 'aa', 2, NULL, NULL, 343525, '2026-03-27 10:39:26', '2026-01-07 10:27:23', '2026-03-27 10:39:26', 0, NULL, NULL, 0, NULL),
(7, 'Sandunii', 'Sanduniaaa', '11', 'ww', '11', '11', 'ss', 'ww', 'ss', 'ww', 'ss', 4.00, 'ss', -1, NULL, NULL, NULL, NULL, '2026-01-07 10:36:44', '2026-05-22 06:14:26', 1, NULL, NULL, 1, 5),
(8, '11', 'cha', 'ss', 'ss', 'ss', 'sd', 'sd', 'sd', 'sd', 'sd', 'ss', 2.00, 'sd', 1, NULL, NULL, 343525, '2026-03-27 10:38:36', '2026-01-08 06:03:45', '2026-03-27 10:38:36', 0, NULL, NULL, 0, NULL),
(9, 'CUS-0012', 'ererfa', 'erff11', '111', 'rfsfsf', 'sdfsdf', 'sdfs', '10', '11', 'sfdsf', 'fdss', 3.00, NULL, 2, NULL, NULL, 343525, '2026-03-27 10:39:06', '2026-01-08 06:27:27', '2026-03-27 10:39:06', 0, NULL, NULL, 0, NULL),
(10, 'CUS-0013', ',mmmm', NULL, NULL, 'nnnn', NULL, 'nnnn', '4444', NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-01-08 06:28:06', '2026-01-08 06:28:06', 1, NULL, NULL, 0, NULL),
(11, 'CUS-0014', 'dfrsrf', 'erfs', 'erfs', 'srefsser', 'sfrsd', 'sfrs', '1', '-2', 'dasfa@gmail.com', 'srfs', -3.00, '444', -13, NULL, NULL, 343525, '2026-03-27 10:38:45', '2026-01-08 06:46:51', '2026-03-27 10:38:45', 0, NULL, NULL, 0, NULL),
(12, 'CUS-0015', 'gfyfyi', 'gfhf', 'gjy', 'jgkj', 'hgj', 'hfjf', '888888888886', '444443', 'hjh@gmail.com', 'gggggg', 2.00, NULL, 127, NULL, NULL, NULL, '2026-01-09 05:38:43', '2026-01-08 07:44:57', '2026-01-09 05:38:43', 0, NULL, NULL, 0, NULL),
(13, 'CUS-0016', 'shiva', 'cod221', 'cod223', '32', '34', 'sw', '007782000', '8765432', 'suh@gmail.com', 'sec', 1120000.00, '20000', 4, NULL, NULL, NULL, NULL, '2026-01-09 04:24:16', '2026-01-09 04:24:16', 1, NULL, NULL, 0, NULL),
(14, 'CUS-0017', 'Printha', '2112', '2212', '21', 'Vila Avaneue', 'Cash', '0717717227', '0752098584', 'abilaxshan@gmail.com', '10', 9987.00, '1000', 9, 343525, 343525, 1, '2026-03-26 09:22:02', '2026-01-14 04:44:55', '2026-03-26 09:22:02', 0, NULL, NULL, 0, NULL),
(15, 'CUS-0018', 'Sutharson', '22', '2203', '32', 'de alwi', 'good', '0758052974', '0758052974', 'sutharsonsarma@gmail.com', '100', 1000000.00, '19', 1, 343525, 343525, NULL, NULL, '2026-01-14 06:26:42', '2026-01-14 06:26:42', 1, NULL, NULL, 0, NULL),
(16, 'CUS-0019', 'Raahavi', '11', '11', 'Inuvil', 'Jaffna', '1', '0752098584', NULL, 'ashivaphiriyan50@gmail.com', '11', 11.00, '111', 11, 343525, 343525, 343525, '2026-03-27 10:39:44', '2026-01-14 07:39:24', '2026-03-27 10:39:44', 0, NULL, NULL, 0, NULL),
(17, '', 'CRM Test Customer', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-20 04:29:37', '2026-02-20 04:29:37', 1, NULL, NULL, 0, NULL),
(18, 'CUS-0001', 'Thusithan', NULL, NULL, '21, Malabe, Sri Lanka', NULL, 'Individual', '0771223890', NULL, 'thusi@gmail.com', NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-03-25 06:49:07', '2026-03-25 06:49:07', 1, NULL, NULL, 0, NULL),
(19, 'CUS-0002', 'Admin User', NULL, NULL, 'Test Address', NULL, 'Individual', '0771234567', NULL, 'admin@gmail.com', NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-04-28 06:07:40', '2026-04-28 06:07:40', 1, NULL, NULL, 0, NULL),
(20, '', 'shiva 2', '111', '1111', 'wellawata', NULL, 'admin', '0752098584', NULL, 'sh@gmail.com', NULL, NULL, NULL, 1, 343525, 343525, NULL, NULL, '2026-05-07 10:53:37', '2026-05-07 10:53:37', 1, NULL, '123456', 0, NULL),
(21, '', 'kumar', '888999999', '7878678', 'colombo', 'sri lanka', 'credit', '07788676', '1123434345', 'jjjj@ggg.com', '3 months', 9996.00, '3', 3, 1, 1, NULL, NULL, '2026-06-01 11:32:01', '2026-06-01 11:32:01', 1, NULL, '88788888', 0, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `customer_credit_limit_logs`
--

CREATE TABLE `customer_credit_limit_logs` (
  `id` int(11) NOT NULL,
  `customer_code` varchar(50) DEFAULT NULL,
  `customer_name` varchar(255) DEFAULT NULL,
  `credit_limit` decimal(15,2) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `customer_credit_limit_logs`
--

INSERT INTO `customer_credit_limit_logs` (`id`, `customer_code`, `customer_name`, `credit_limit`, `created_by`, `created_at`, `updated_at`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`) VALUES
(1, '11', '11', 11.00, 11, '2026-01-13 15:12:40', '2026-01-13 15:12:40', NULL, 1, NULL, NULL),
(2, 'ddddd', 'ddddd', 0.00, 0, '2026-01-13 15:33:13', '2026-01-13 15:33:13', NULL, 1, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `customer_payment_updates`
--

CREATE TABLE `customer_payment_updates` (
  `id` int(11) NOT NULL,
  `payment_code` varchar(50) DEFAULT NULL,
  `customer_code` varchar(50) DEFAULT NULL,
  `customer_id` int(11) DEFAULT NULL,
  `outstanding_amount` decimal(15,2) DEFAULT NULL,
  `received_amount` decimal(15,2) DEFAULT NULL,
  `invoice_no` varchar(50) DEFAULT NULL,
  `reference_no` varchar(50) DEFAULT NULL,
  `received_date` date DEFAULT NULL,
  `payment_mode` varchar(50) DEFAULT NULL,
  `payment_currency` varchar(10) DEFAULT 'LKR',
  `bank` varchar(100) DEFAULT NULL,
  `cheque_no` varchar(50) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `cash_payment_type` varchar(50) DEFAULT NULL,
  `cheque_against` varchar(50) DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `cheque_details` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_payments`
--

CREATE TABLE `supplier_payments` (
  `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
  `payment_code` varchar(50) DEFAULT NULL,
  `supplier_code` varchar(50) DEFAULT NULL,
  `supplier_id` bigint(20) UNSIGNED DEFAULT NULL,
  `outstanding_amount` decimal(15,2) DEFAULT NULL,
  `received_amount` decimal(15,2) DEFAULT NULL,
  `invoice_no` varchar(50) DEFAULT NULL,
  `reference_no` varchar(50) DEFAULT NULL,
  `received_date` date DEFAULT NULL,
  `payment_mode` varchar(50) DEFAULT NULL,
  `bank` varchar(100) DEFAULT NULL,
  `cheque_no` varchar(50) DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `cheque_against` varchar(50) DEFAULT NULL,
  `cheque_details` text DEFAULT NULL,
  `cash_payment_type` varchar(50) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `customer_payment_updates`
--

INSERT INTO `customer_payment_updates` (`id`, `payment_code`, `customer_code`, `customer_id`, `outstanding_amount`, `received_amount`, `invoice_no`, `reference_no`, `received_date`, `payment_mode`, `bank`, `cheque_no`, `created_by`, `created_at`, `updated_at`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`) VALUES
(1, '1', '00000', 0, 3.00, 4.00, '11111', '111', '0000-00-00', 'card', 'NDB', '123', NULL, '2026-01-13 15:09:17', '2026-01-13 15:09:17', NULL, 1, NULL, NULL),
(2, '5', '55', 555, 55.00, 55.00, '55', '55', '0000-00-00', '55', '55', '55', NULL, '2026-01-13 15:17:28', '2026-01-13 15:17:28', NULL, 1, NULL, NULL),
(3, '199', '199', 199, 199.00, 198.00, '188', '199', '0000-00-00', '199', '199', '199', NULL, '2026-01-14 11:02:18', '2026-01-14 11:02:18', NULL, 1, NULL, NULL),
(4, '456', 'ghfhgkhg456', 0, 10000.00, 100000.00, '11', '141', '0000-00-00', 'card', 'NDB', '1111', NULL, '2026-01-30 14:23:32', '2026-01-30 14:23:32', NULL, 1, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `dd_distributions`
--

CREATE TABLE `dd_distributions` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `tracking_number` varchar(100) DEFAULT NULL,
  `status` enum('Processing','Shipped','Delivered','Cancelled') DEFAULT 'Processing',
  `delivery_date` timestamp NULL DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `dd_distributions`
--

INSERT INTO `dd_distributions` (`id`, `request_id`, `tracking_number`, `status`, `delivery_date`, `notes`, `created_at`, `updated_at`) VALUES
(1, 1, '', 'Shipped', NULL, '', '2026-05-11 09:49:10', '2026-05-11 09:49:10'),
(2, 6, 'N/A', 'Shipped', NULL, 'Marked as delivered from request list', '2026-05-11 09:49:39', '2026-05-11 09:49:39'),
(3, 7, 'N/A', 'Shipped', NULL, 'Marked as delivered from request list', '2026-05-12 10:54:33', '2026-05-12 10:54:33'),
(4, 8, 'N/A', 'Shipped', NULL, 'Marked as delivered from request list', '2026-05-23 06:12:21', '2026-05-23 06:12:21');

-- --------------------------------------------------------

--
-- Table structure for table `dd_requests`
--

CREATE TABLE `dd_requests` (
  `id` int(11) NOT NULL,
  `request_number` varchar(50) NOT NULL,
  `user_id` bigint(20) NOT NULL,
  `status` enum('Pending','Approved','Rejected','Processing','Delivered') DEFAULT 'Pending',
  `request_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `notes` text DEFAULT NULL,
  `justification` text DEFAULT NULL,
  `approved_request_type` enum('Raw Material','Procurement') DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `approved_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `dd_requests`
--

INSERT INTO `dd_requests` (`id`, `request_number`, `user_id`, `status`, `request_date`, `notes`, `justification`, `approved_request_type`, `approved_at`, `approved_by`, `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`) VALUES
(1, 'DREQ-2026-00001', 1, 'Delivered', '2026-05-07 10:14:16', '', 'hi hello', 'Raw Material', '2026-05-07 15:47:31', 1, '2026-05-07 10:14:16', '2026-05-11 09:49:10', 1, 1, NULL),
(6, 'DREQ-2026-00002', 1, 'Delivered', '2026-05-11 09:42:11', '', 'wwwwwwwwwwwwwwww', NULL, '2026-05-11 15:18:56', 1, '2026-05-11 09:42:11', '2026-05-11 09:49:39', 1, 1, NULL),
(7, 'DREQ-2026-00003', 343525, 'Delivered', '2026-05-11 11:23:33', 'new request ', 'gold and diamonds ', NULL, '2026-05-11 16:53:39', 343525, '2026-05-11 11:23:33', '2026-05-12 10:54:33', 343525, 343525, NULL),
(8, 'DREQ-2026-00004', 1, 'Delivered', '2026-05-22 05:42:20', '', '', NULL, '2026-05-22 11:12:46', 1, '2026-05-22 05:42:20', '2026-05-23 06:12:21', 1, 1, NULL),
(9, 'DREQ-2026-00005', 343525, 'Processing', '2026-05-23 06:23:53', 'Iron steel', 'i  need 50KG of titanium with steel for making my ironman suit ', NULL, '2026-05-23 11:54:09', 343525, '2026-05-23 06:23:53', '2026-05-26 10:26:20', 343525, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `dd_request_items`
--

CREATE TABLE `dd_request_items` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `dd_request_items`
--

INSERT INTO `dd_request_items` (`id`, `request_id`, `item_id`, `quantity`) VALUES
(1, 1, 8, 10.00),
(2, 1, 2, 100.00),
(3, 6, 2, 1.00),
(4, 6, 8, 1.00),
(5, 7, 1, 5.00),
(6, 8, 2, 1.00),
(7, 8, 5, 1.00),
(8, 8, 8, 1.00),
(9, 8, 7, 1.00),
(10, 8, 4, 1.00),
(11, 9, 4, 50.00);

-- --------------------------------------------------------

--
-- Table structure for table `delivery_orders`
--

CREATE TABLE `delivery_orders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `do_date` date NOT NULL,
  `do_number` varchar(50) NOT NULL,
  `ref_number` varchar(100) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `invoice_id` bigint(20) UNSIGNED DEFAULT NULL,
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `dispatch_note_id` bigint(20) UNSIGNED DEFAULT NULL,
  `demand_request_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `delivery_orders`
--

INSERT INTO `delivery_orders` (`id`, `customer_id`, `do_date`, `do_number`, `ref_number`, `remarks`, `status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `invoice_id`, `warehouse_id`, `dispatch_note_id`, `demand_request_id`) VALUES
(1, 16, '2026-01-26', 'DO-000001', 'INV: 26JAN_JSBZ_8', '', 1, NULL, NULL, NULL, NULL, '2026-01-26 06:32:08', '2026-01-26 06:32:08', 19, 1, NULL, NULL),
(2, 16, '2026-01-26', 'DO-000002', 'INV: 26JAN_JSBZ_9', '', 1, NULL, NULL, NULL, NULL, '2026-01-26 06:36:50', '2026-01-26 06:36:50', 20, 1, NULL, NULL),
(3, 16, '2026-01-26', 'DO-000003', 'INV: 26JAN_JSBZ_9', '', 1, NULL, NULL, NULL, NULL, '2026-01-26 06:39:04', '2026-01-26 06:39:04', 20, 1, NULL, NULL),
(4, 16, '2026-01-26', 'DO-000004', 'INV: 26JAN_JSBZ_8', '', 1, NULL, NULL, NULL, NULL, '2026-01-26 06:42:43', '2026-01-26 06:42:43', 19, 1, NULL, NULL),
(5, 16, '2026-01-26', 'DO-000005', 'INV: 26JAN_JSBZ_10', '', 1, NULL, NULL, NULL, NULL, '2026-01-26 06:56:52', '2026-01-26 06:56:52', 21, 1, NULL, NULL),
(6, 15, '2026-01-30', 'DO-000006', 'INV: INV-000004', 'Shiva did ', 1, NULL, NULL, NULL, NULL, '2026-01-30 09:17:40', '2026-01-30 09:17:40', 4, 1, NULL, NULL),
(7, 17, '2026-02-20', 'DO-000007', 'INV: INV-2026-00001', 'Friday, February 20, 2026', 1, NULL, NULL, NULL, NULL, '2026-02-20 04:51:22', '2026-02-20 04:51:22', 24, 1, 0, NULL),
(8, 1, '2026-05-26', 'DO-000008', 'DREQ: DREQ-2026-00005', '', 1, NULL, NULL, NULL, NULL, '2026-05-26 10:26:20', '2026-05-26 10:49:38', NULL, 3, NULL, 9),
(9, 1, '2026-05-26', 'DO-000009', 'DREQ: DREQ-2026-00005', '', 1, NULL, NULL, NULL, NULL, '2026-05-26 10:27:16', '2026-05-26 10:49:38', NULL, 3, NULL, 9);

-- --------------------------------------------------------

--
-- Table structure for table `delivery_order_items_detail`
--

CREATE TABLE `delivery_order_items_detail` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `delivery_order_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `item_name` varchar(255) NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `invoice_item_id` bigint(20) UNSIGNED DEFAULT NULL,
  `dispatch_note_item_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `delivery_order_items_detail`
--

INSERT INTO `delivery_order_items_detail` (`id`, `delivery_order_id`, `item_id`, `item_name`, `quantity`, `uom`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `invoice_item_id`, `dispatch_note_item_id`) VALUES
(1, 3, 1, '', 3.00, '45', NULL, NULL, NULL, NULL, '2026-01-26 06:39:04', '2026-01-26 06:39:04', 138, NULL),
(2, 3, 1, '', 3.00, '45', NULL, NULL, NULL, NULL, '2026-01-26 06:39:04', '2026-01-26 06:39:04', 139, NULL),
(3, 3, 2, '', 3.00, 'kg', NULL, NULL, NULL, NULL, '2026-01-26 06:39:04', '2026-01-26 06:39:04', 140, NULL),
(4, 3, 1, '', 1.00, '45', NULL, NULL, NULL, NULL, '2026-01-26 06:39:04', '2026-01-26 06:39:04', 141, NULL),
(5, 4, 1, '', 4.00, '45', NULL, NULL, NULL, NULL, '2026-01-26 06:42:43', '2026-01-26 06:42:43', 134, NULL),
(6, 4, 2, '', 2.00, 'kg', NULL, NULL, NULL, NULL, '2026-01-26 06:42:43', '2026-01-26 06:42:43', 135, NULL),
(7, 4, 1, '', 1.00, '45', NULL, NULL, NULL, NULL, '2026-01-26 06:42:43', '2026-01-26 06:42:43', 136, NULL),
(8, 4, 2, '', 1.00, 'kg', NULL, NULL, NULL, NULL, '2026-01-26 06:42:43', '2026-01-26 06:42:43', 137, NULL),
(9, 5, 1, '', 90.00, '45', NULL, NULL, NULL, NULL, '2026-01-26 06:56:52', '2026-01-26 06:56:52', 142, NULL),
(10, 5, 2, '', 6.00, 'kg', NULL, NULL, NULL, NULL, '2026-01-26 06:56:52', '2026-01-26 06:56:52', 143, NULL),
(11, 6, 1, '', 1.00, 'Kg', NULL, NULL, NULL, NULL, '2026-01-30 09:17:40', '2026-01-30 09:17:40', 61, NULL),
(12, 6, 2, '', 1.00, 'Pcs', NULL, NULL, NULL, NULL, '2026-01-30 09:17:40', '2026-01-30 09:17:40', 62, NULL),
(13, 6, 1, '', 1.00, 'Kg', NULL, NULL, NULL, NULL, '2026-01-30 09:17:40', '2026-01-30 09:17:40', 63, NULL),
(14, 6, 2, '', 1.00, 'kg', NULL, NULL, NULL, NULL, '2026-01-30 09:17:40', '2026-01-30 09:17:40', 64, NULL),
(15, 6, 2, '', 1.00, 'Feet', NULL, NULL, NULL, NULL, '2026-01-30 09:17:41', '2026-01-30 09:17:41', 65, NULL),
(16, 7, 3, '', 5.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 04:51:22', '2026-02-20 04:51:22', 144, NULL),
(17, 8, 4, '', 50.00, 'Kg', NULL, NULL, NULL, NULL, '2026-05-26 10:26:20', '2026-05-26 10:26:20', NULL, NULL),
(18, 9, 4, '', 50.00, 'Kg', NULL, NULL, NULL, NULL, '2026-05-26 10:27:16', '2026-05-26 10:27:16', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `demand_forecasts`
--

CREATE TABLE `demand_forecasts` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `forecast_period` varchar(20) NOT NULL COMMENT 'e.g., 2026-M04 or Q2-2026',
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `past_consumption_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `reorder_level_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `customer_demand_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `planner_manual_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `system_suggested_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `final_adjusted_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `current_stock` decimal(15,2) NOT NULL DEFAULT 0.00,
  `pending_po_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `pending_wo_qty` decimal(15,2) NOT NULL DEFAULT 0.00,
  `status` enum('Draft','Pending Approval','Approved','Converted','Rejected') DEFAULT 'Draft',
  `remarks` text DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `approved_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `demand_forecasts`
--

INSERT INTO `demand_forecasts` (`id`, `forecast_period`, `item_id`, `warehouse_id`, `past_consumption_qty`, `reorder_level_qty`, `customer_demand_qty`, `planner_manual_qty`, `system_suggested_qty`, `final_adjusted_qty`, `current_stock`, `pending_po_qty`, `pending_wo_qty`, `status`, `remarks`, `created_by`, `updated_by`, `approved_by`, `created_at`, `updated_at`) VALUES
(1, '2026-03', 1, 1, 10.00, -3.00, 5.00, 20.00, 15.00, 35.00, 13.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-21 04:52:45', '2026-03-21 05:58:53'),
(2, '2026-03', 2, 1, 20.00, 100.00, 10.00, 130.00, 128.00, 258.00, 2.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-21 04:52:45', '2026-03-21 05:58:53'),
(5, '2026-02', 1, 1, 10.00, 10.00, 5.00, 1.00, 15.00, 16.00, 11.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-25 07:09:41', '2026-03-25 07:10:57'),
(6, '2026-02', 2, 1, 20.00, 100.00, 10.00, 0.00, 128.00, 128.00, 2.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-25 07:09:41', '2026-03-25 07:10:57'),
(7, '2026-02', 4, 1, 40.00, 100.00, 20.00, 0.00, 160.00, 160.00, 0.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-25 07:09:41', '2026-03-25 07:10:57'),
(8, '2026-02', 5, 1, 50.00, 11.00, 25.00, 0.00, 75.00, 75.00, 11.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-25 07:09:41', '2026-03-25 07:11:10'),
(9, '2026-02', 8, 1, 80.00, 0.00, 40.00, 0.00, 120.00, 120.00, 11.00, 0.00, 0.00, 'Rejected', '\n[Rejected]: ', 1, 1, 1, '2026-03-25 07:09:41', '2026-03-25 07:11:15'),
(10, '2026-02', 4, 3, 40.00, 100.00, 20.00, 0.00, 155.00, 155.00, 5.00, 0.00, 0.00, 'Approved', '\n[Approved]: ', 1, 1, 1, '2026-03-25 07:09:41', '2026-03-25 07:11:10'),
(11, '2026-05', 1, 1, 10.00, 10.00, 5.00, -4.00, 15.00, 11.00, 12.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:29'),
(13, '2026-05', 1, 2, 10.00, 10.00, 5.00, 2.00, 15.00, 17.00, 99.00, 0.00, 0.00, 'Pending Approval', 'fine ', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:29'),
(14, '2026-05', 1, 3, 10.00, 10.00, 5.00, 0.00, 15.00, 24.00, 987.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:29'),
(16, '2026-05', 2, 1, 20.00, 100.00, 10.00, 0.00, 126.00, 126.00, 4.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:30'),
(17, '2026-05', 2, 3, 20.00, 100.00, 10.00, 0.00, 30.00, 129.00, 199988.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:30'),
(20, '2026-05', 3, 3, 30.00, 0.00, 15.00, 0.00, 45.00, 45.00, 199998.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:30'),
(21, '2026-05', 4, 1, 40.00, 100.00, 20.00, 0.00, 160.00, 160.00, 0.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:30'),
(22, '2026-05', 4, 3, 40.00, 100.00, 20.00, 0.00, 185.00, 185.00, -25.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:30'),
(23, '2026-05', 5, 1, 50.00, 11.00, 25.00, 0.00, 75.00, 75.00, 11.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:31'),
(24, '2026-05', 5, 3, 50.00, 11.00, 25.00, 0.00, 79.00, 79.00, 7.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:31'),
(25, '2026-05', 7, 3, 70.00, 0.00, 35.00, 0.00, 105.00, 105.00, 0.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:31'),
(26, '2026-05', 8, 1, 80.00, 0.00, 40.00, 0.00, 120.00, 120.00, 0.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:31'),
(27, '2026-05', 8, 3, 80.00, 0.00, 40.00, 0.00, 120.00, 120.00, 1.00, 0.00, 0.00, 'Pending Approval', '', 1, 343525, NULL, '2026-05-06 11:25:36', '2026-05-11 11:33:31');

-- --------------------------------------------------------

--
-- Table structure for table `demand_forecast_approvals`
--

CREATE TABLE `demand_forecast_approvals` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `forecast_id` bigint(20) UNSIGNED NOT NULL,
  `action` varchar(50) NOT NULL COMMENT 'SUBMITTED, APPROVED, REJECTED, CONVERTED',
  `action_by` bigint(20) UNSIGNED NOT NULL,
  `comments` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `demand_forecast_approvals`
--

INSERT INTO `demand_forecast_approvals` (`id`, `forecast_id`, `action`, `action_by`, `comments`, `created_at`) VALUES
(1, 1, 'APPROVED', 1, '', '2026-03-21 05:58:53'),
(2, 2, 'APPROVED', 1, '', '2026-03-21 05:58:53'),
(3, 5, 'APPROVED', 1, '', '2026-03-25 07:10:57'),
(4, 6, 'APPROVED', 1, '', '2026-03-25 07:10:57'),
(5, 7, 'APPROVED', 1, '', '2026-03-25 07:10:57'),
(6, 8, 'APPROVED', 1, '', '2026-03-25 07:11:10'),
(7, 10, 'APPROVED', 1, '', '2026-03-25 07:11:10'),
(8, 9, 'REJECTED', 1, '', '2026-03-25 07:11:15');

-- --------------------------------------------------------

--
-- Table structure for table `departments`
--

CREATE TABLE `departments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `department_number` varchar(50) NOT NULL,
  `department_name` varchar(150) NOT NULL,
  `department_description` text DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `department_status` tinyint(1) NOT NULL DEFAULT 1,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `departments`
--

INSERT INTO `departments` (`id`, `department_number`, `department_name`, `department_description`, `remark`, `created_by`, `updated_by`, `department_status`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(2, '456', 'Ict department ', 'work and work', 'welcome to the job', 7, 4, -3, 0, '0000-00-00 00:00:00', '2026-01-01 11:54:49', '2026-01-01 11:54:49', 1),
(3, 'DEP-0457', 'Internal Test Dept', NULL, NULL, NULL, 343525, 2, NULL, NULL, '2026-01-08 10:46:34', '2026-05-23 12:25:16', 1),
(4, 'DEP-0458', 'Internal Test Dept 2', NULL, NULL, NULL, NULL, 1, NULL, NULL, '2026-01-08 10:52:59', '2026-01-08 10:52:59', 1),
(5, 'ICT', 'Supply and logistics', 'bambalapitty', 'welcome to the job', NULL, NULL, 1, NULL, NULL, '2026-01-08 16:09:23', '2026-01-08 16:10:47', 1),
(6, '1', 'Mango', 'office 2', NULL, 343525, 343525, 3, NULL, NULL, '2026-02-02 09:13:03', '2026-02-02 09:13:03', 1);

-- --------------------------------------------------------

--
-- Table structure for table `dispatch_notes`
--

CREATE TABLE `dispatch_notes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `dn_number` varchar(50) NOT NULL,
  `dn_date` date NOT NULL,
  `employee_id` bigint(20) UNSIGNED DEFAULT NULL,
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `status` enum('Open','Partial','Fulfilled','Cancelled') DEFAULT 'Open',
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `dispatch_notes`
--

INSERT INTO `dispatch_notes` (`id`, `dn_number`, `dn_date`, `employee_id`, `warehouse_id`, `remarks`, `status`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'DN-000001', '2026-02-02', 0, 1, '', 'Fulfilled', NULL, NULL, NULL, '2026-02-02 04:50:51', '2026-04-21 11:22:01', NULL),
(2, 'DN-000002', '2026-02-02', 1, 1, ',,,,,,,,,,,,,,', 'Open', NULL, NULL, NULL, '2026-02-02 05:28:07', '2026-02-02 05:28:07', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `dispatch_note_items`
--

CREATE TABLE `dispatch_note_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `dispatch_note_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `item_name` varchar(255) NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `delivered_qty` decimal(15,2) DEFAULT 0.00,
  `invoiced_qty` decimal(15,2) DEFAULT 0.00,
  `uom` varchar(50) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `dispatch_note_items`
--

INSERT INTO `dispatch_note_items` (`id`, `dispatch_note_id`, `item_id`, `item_name`, `quantity`, `delivered_qty`, `invoiced_qty`, `uom`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at`, `deleted_by`) VALUES
(1, 1, 1, '', 1.00, 0.00, 1.00, '45', NULL, NULL, '2026-02-02 04:50:51', '2026-04-21 11:22:00', NULL, NULL),
(2, 1, 2, '', 1.00, 0.00, 2.00, 'kg', NULL, NULL, '2026-02-02 04:50:51', '2026-05-07 10:54:42', NULL, NULL),
(3, 2, 1, '', 1.02, 0.00, 0.00, '45', NULL, NULL, '2026-02-02 05:28:07', '2026-02-02 05:28:07', NULL, NULL),
(4, 2, 2, '', 2.12, 0.00, 0.00, 'kg', NULL, NULL, '2026-02-02 05:28:07', '2026-02-02 05:28:07', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `employees`
--

CREATE TABLE `employees` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `employee_reg_no` varchar(50) NOT NULL,
  `employee_epf_no` varchar(50) DEFAULT NULL,
  `employee_fullname` varchar(255) NOT NULL,
  `employee_name_with_initial` varchar(255) DEFAULT NULL,
  `residential_address_line1` varchar(255) DEFAULT NULL,
  `residential_address_line2` varchar(255) DEFAULT NULL,
  `postal_address_line1` varchar(255) DEFAULT NULL,
  `postal_address_line2` varchar(255) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` varchar(20) DEFAULT NULL,
  `civil_status` varchar(20) DEFAULT NULL,
  `employee_nic_no` varchar(20) DEFAULT NULL,
  `employee_mobile_number` varchar(50) DEFAULT NULL,
  `employee_residential_phone_number` varchar(50) DEFAULT NULL,
  `employee_email` varchar(255) DEFAULT NULL,
  `employee_type_id` bigint(20) UNSIGNED DEFAULT NULL,
  `section_id` bigint(20) UNSIGNED DEFAULT NULL,
  `department_id` bigint(20) UNSIGNED DEFAULT NULL,
  `join_date` date DEFAULT NULL,
  `last_date` date DEFAULT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `role_id` bigint(20) UNSIGNED DEFAULT NULL,
  `responsibility` varchar(255) DEFAULT NULL,
  `fleet_number` bigint(20) UNSIGNED DEFAULT NULL,
  `employee_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `employees`
--

INSERT INTO `employees` (`id`, `employee_reg_no`, `employee_epf_no`, `employee_fullname`, `employee_name_with_initial`, `residential_address_line1`, `residential_address_line2`, `postal_address_line1`, `postal_address_line2`, `date_of_birth`, `gender`, `civil_status`, `employee_nic_no`, `employee_mobile_number`, `employee_residential_phone_number`, `employee_email`, `employee_type_id`, `section_id`, `department_id`, `join_date`, `last_date`, `designation`, `remark`, `role_id`, `responsibility`, `fleet_number`, `employee_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, '1', '1', 'Vijay', 'J vijay', 'kollupitty', NULL, NULL, '40000', '2026-02-12', 'male', 'india', '993101825', '11', NULL, 'sh@gmail.com', 1, 1, 1, '2026-02-01', '2026-02-06', 'wellawatta', NULL, 1, 'yes', NULL, 11, 343525, 343525, NULL, NULL, '2026-02-02 04:40:43', '2026-02-02 04:40:43', 1),
(2, 'EMP-0002', NULL, 'shiva', 'A.Shiva', '23', NULL, NULL, NULL, '2026-02-02', 'M', 'M', '123455', '2', NULL, NULL, 2, 3, 3, '2026-02-02', '2026-02-02', 'ss', NULL, 1, NULL, NULL, 1, 1, 1, NULL, NULL, '2026-02-02 05:16:04', '2026-02-02 05:16:04', 1),
(3, 'TEST-002', '124', 'Test User 2', 'T. User 2', '456 Street', NULL, NULL, NULL, '1990-01-01', 'M', 'Single', '987654321V', '0777123456', NULL, NULL, 1, 1, 1, '2025-01-01', NULL, 'Dev', NULL, 1, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-02 05:41:40', '2026-02-02 05:41:40', 1),
(4, '', '125', 'Test User 3', 'T. User 3', '789 Street', NULL, NULL, NULL, '1995-05-05', 'F', 'Married', '111222333V', '0777999888', NULL, NULL, 2, 1, 1, '2025-02-01', NULL, 'QA', NULL, 1, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-02-02 06:00:38', '2026-02-02 06:00:38', 1),
(5, 'EMP-0001', NULL, 'shiva kallan', 'kallan shiva', 'kkkk', 'lkkk', NULL, NULL, '2005-02-02', 'not identified', 'multiple', '995000888v', '00000000000', NULL, NULL, 3, 2, 2, '2026-02-02', '2026-11-26', 'worker', NULL, 2, NULL, NULL, 1, 1, 1, 343525, '2026-03-25 06:35:03', '2026-02-02 06:03:57', '2026-03-25 06:35:03', 0),
(6, 'EMP-0002', '3', 'Kallan ABi ', 'Pri', 'Trinco ', 'Osil', 'Vavuniya', 'Adappankulam', '2003-12-30', 'Other', 'Divorced', '111', '0891111111', NULL, NULL, 111, 1, 6, '0011-11-11', NULL, 'iii', NULL, 3, NULL, NULL, 1, 343525, 343525, NULL, NULL, '2026-03-25 06:34:38', '2026-03-25 06:34:38', 1);

-- --------------------------------------------------------

--
-- Table structure for table `equipments`
--

CREATE TABLE `equipments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `equipment_code` varchar(50) NOT NULL,
  `stock_number` varchar(50) DEFAULT NULL,
  `equipment_name` varchar(255) NOT NULL,
  `po_number` varchar(100) DEFAULT NULL,
  `grn_number` varchar(100) DEFAULT NULL,
  `equipment_description` text DEFAULT NULL,
  `equipment_type` bigint(20) UNSIGNED DEFAULT NULL,
  `power_source` bigint(20) UNSIGNED DEFAULT NULL,
  `equipment_registration_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `equipments`
--

INSERT INTO `equipments` (`id`, `equipment_code`, `stock_number`, `equipment_name`, `po_number`, `grn_number`, `equipment_description`, `equipment_type`, `power_source`, `equipment_registration_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, '111', '1', '1', NULL, NULL, NULL, 1, 1, 1, 343525, 343525, NULL, NULL, '2026-02-03 11:06:03', '2026-02-03 11:06:03', 1);

-- --------------------------------------------------------

--
-- Table structure for table `fleets`
--

CREATE TABLE `fleets` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fleet_number` varchar(50) NOT NULL,
  `fleet_name` varchar(255) DEFAULT NULL,
  `fleet_registration_number` varchar(100) NOT NULL,
  `fleet_model_manufacture` varchar(255) DEFAULT NULL,
  `category_of_fleet` varchar(100) DEFAULT NULL,
  `current_meter_reading` bigint(20) DEFAULT NULL,
  `type_of_fuel_consumption` varchar(50) DEFAULT NULL,
  `loading_capacity` decimal(10,2) DEFAULT NULL,
  `fleet_type` varchar(100) DEFAULT NULL,
  `make` varchar(100) DEFAULT NULL,
  `model` varchar(100) DEFAULT NULL,
  `fleet_manufacture_year` int(11) DEFAULT NULL,
  `colour` varchar(50) DEFAULT NULL,
  `engine_capacity` varchar(50) DEFAULT NULL,
  `engine_number` varchar(100) DEFAULT NULL,
  `chassis_number` varchar(100) DEFAULT NULL,
  `tax_period_from` date DEFAULT NULL,
  `tax_period_to` date DEFAULT NULL,
  `paid_amount` decimal(15,2) DEFAULT NULL,
  `insured_company` varchar(255) DEFAULT NULL,
  `insurance_policy` varchar(100) DEFAULT NULL,
  `insurance_start_date` date DEFAULT NULL,
  `insurance_expire_date` date DEFAULT NULL,
  `amount` decimal(15,2) DEFAULT NULL,
  `fleet_registration_status` varchar(50) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted` tinyint(1) DEFAULT 0,
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `fleets`
--

INSERT INTO `fleets` (`id`, `fleet_number`, `fleet_name`, `fleet_registration_number`, `fleet_model_manufacture`, `category_of_fleet`, `current_meter_reading`, `type_of_fuel_consumption`, `loading_capacity`, `fleet_type`, `make`, `model`, `fleet_manufacture_year`, `colour`, `engine_capacity`, `engine_number`, `chassis_number`, `tax_period_from`, `tax_period_to`, `paid_amount`, `insured_company`, `insurance_policy`, `insurance_start_date`, `insurance_expire_date`, `amount`, `fleet_registration_status`, `created_by`, `updated_by`, `deleted_by`, `deleted`, `deleted_at`, `is_active`) VALUES
(1, '23', 'Iron', '25902', 'steel', 'full steal', 3, 'petrol', 8.00, 'steal', '11', NULL, NULL, NULL, NULL, NULL, NULL, '2026-01-08', '2026-01-10', NULL, NULL, NULL, '2026-01-07', '2026-01-30', NULL, NULL, NULL, NULL, NULL, 0, NULL, 1),
(2, '21', 'Truck', '002', 'bmw', 'car', 999, 'D', 1000.00, 'car', '2006', 'car', 2001, 'blue', '1500', '21122200', '2123453209', '2026-01-08', '2026-01-08', 10000.00, 'slic', 'tax', '2026-01-08', '2026-01-08', 10000.00, NULL, NULL, NULL, NULL, 0, NULL, 1),
(3, '23', 'Car', '2122', '222', '2222', 222, 'd', 2222.00, '2222', '2222', '22222', 2222, '22', '222', '2222', '2222', '2026-01-09', '2026-01-09', 2222.00, '2222', '22222', '2026-01-09', '2026-01-09', 222.00, NULL, NULL, NULL, NULL, 0, NULL, 1);

-- --------------------------------------------------------

--
-- Table structure for table `forecast_requests`
--

CREATE TABLE `forecast_requests` (
  `id` bigint(20) NOT NULL,
  `request_number` varchar(50) NOT NULL,
  `user_id` bigint(20) NOT NULL,
  `status` enum('Pending','Approved','Rejected','Processed') DEFAULT 'Pending',
  `request_date` timestamp NOT NULL DEFAULT current_timestamp(),
  `notes` text DEFAULT NULL,
  `justification` text DEFAULT NULL,
  `approved_request_type` enum('Raw Material','Procurement') DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `approved_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `linked_document_id` bigint(20) DEFAULT NULL,
  `linked_document_type` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `forecast_requests`
--

INSERT INTO `forecast_requests` (`id`, `request_number`, `user_id`, `status`, `request_date`, `notes`, `justification`, `approved_request_type`, `approved_at`, `approved_by`, `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`, `linked_document_id`, `linked_document_type`) VALUES
(1, 'FCREQ-2026-00001', 1, 'Approved', '2026-05-07 10:30:12', 'abcd', 'need for stock', 'Raw Material', '2026-05-11 15:21:04', 1, '2026-05-07 10:30:12', '2026-05-11 09:51:04', 1, NULL, NULL, 12, 'Material Request'),
(4, 'FCREQ-2026-00002', 1, 'Approved', '2026-05-08 08:50:40', '', 'qqqqqqqqqqqqqq', 'Raw Material', '2026-05-08 16:14:08', 1, '2026-05-08 08:50:40', '2026-05-08 10:44:08', 1, NULL, NULL, 11, 'Material Request'),
(5, 'FCREQ-2026-00003', 1, 'Approved', '2026-05-11 09:50:44', '', 'aaaaaaaaaa', 'Procurement', '2026-05-11 15:21:01', 1, '2026-05-11 09:50:44', '2026-05-11 09:51:01', 1, NULL, NULL, 6, 'Procurement Request'),
(6, 'FCREQ-2026-00004', 343525, 'Approved', '2026-05-22 04:03:12', '', 'needs', 'Raw Material', '2026-05-22 10:16:03', 343525, '2026-05-22 04:03:12', '2026-05-22 04:46:03', 343525, NULL, NULL, 13, 'Material Request');

-- --------------------------------------------------------

--
-- Table structure for table `forecast_request_items`
--

CREATE TABLE `forecast_request_items` (
  `id` bigint(20) NOT NULL,
  `request_id` bigint(20) NOT NULL,
  `item_id` bigint(20) NOT NULL,
  `quantity` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `forecast_request_items`
--

INSERT INTO `forecast_request_items` (`id`, `request_id`, `item_id`, `quantity`) VALUES
(1, 1, 7, 5000.00),
(2, 4, 2, 1.00),
(3, 4, 8, 1.00),
(4, 5, 2, 1.00),
(5, 5, 8, 1.00),
(6, 5, 6, 1.00),
(7, 6, 1, 1.00);

-- --------------------------------------------------------

--
-- Table structure for table `grn_header`
--

CREATE TABLE `grn_header` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `grn_number` varchar(50) NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_id` int(11) DEFAULT NULL,
  `po_number` varchar(50) DEFAULT NULL,
  `grn_date` date NOT NULL,
  `status` tinyint(4) DEFAULT 1 COMMENT '1: Draft, 2: Approved, 3: Posted',
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `grn_header`
--

INSERT INTO `grn_header` (`id`, `grn_number`, `supplier_id`, `warehouse_id`, `po_number`, `grn_date`, `status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'GRN-000001', 1, 1, 'TEST-PO-001', '2026-02-20', 3, 1, NULL, NULL, NULL, 1, '2026-02-20 05:56:02', '2026-04-07 09:44:33'),
(2, 'GRN-000002', 1, 1, 'TEST-PO-001', '2026-02-20', 3, 1, NULL, NULL, NULL, 1, '2026-02-20 05:57:34', '2026-04-07 09:42:14'),
(3, 'GRN-000003', 1, 1, 'TEST-PO-001', '2026-02-20', 3, 1, NULL, NULL, NULL, 1, '2026-02-20 05:57:34', '2026-04-07 09:42:11'),
(4, 'GRN-000004', 1, 1, 'TEST-PO-001', '2026-02-20', 1, 1, NULL, NULL, NULL, 1, '2026-02-20 05:59:04', '2026-02-20 05:59:04'),
(5, 'GRN-000005', 1, 1, 'TEST-PO-001', '2026-02-20', 3, 1, NULL, NULL, NULL, 1, '2026-02-20 05:59:04', '2026-04-07 09:44:48'),
(6, 'GRN-000006', 1, 2, '', '2026-02-20', 1, 1, NULL, NULL, NULL, 1, '2026-02-20 06:03:16', '2026-02-20 06:03:16'),
(7, 'GRN-000007', 3, 1, '', '2026-02-20', 2, 1, NULL, NULL, NULL, 1, '2026-02-20 06:03:41', '2026-02-20 06:03:41'),
(8, 'GRN-000008', 1, 1, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:07:29', '2026-02-20 09:07:29'),
(9, 'GRN-000009', 1, 1, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:08:03', '2026-02-20 09:08:03'),
(10, 'GRN-000010', 1, 1, '', '2026-02-20', 2, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:08:05', '2026-02-20 09:08:05'),
(11, 'GRN-000011', 1, 1, '', '2026-09-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:08:11', '2026-02-20 09:08:11'),
(12, 'GRN-000012', 1, 1, '', '2026-09-20', 2, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:08:12', '2026-02-20 09:08:12'),
(13, 'GRN-000013', 1, 1, '123456789', '2026-09-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:08:20', '2026-02-20 09:08:20'),
(14, 'GRN-000014', 2, 3, '123456789', '2026-09-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:09:02', '2026-02-20 09:09:02'),
(15, 'GRN-000015', 2, 2, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:09:50', '2026-02-20 09:09:50'),
(16, 'GRN-000016', 2, 2, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:09:57', '2026-02-20 09:09:57'),
(17, 'GRN-000017', 2, 2, '', '2026-02-20', 2, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:09:58', '2026-02-20 09:09:58'),
(18, 'GRN-000018', 2, 2, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:26:58', '2026-02-20 09:26:58'),
(19, 'GRN-000019', 2, 2, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:27:16', '2026-02-20 09:27:16'),
(20, 'GRN-000020', 2, 2, '', '2026-01-20', 2, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:27:21', '2026-02-20 09:27:21'),
(21, 'GRN-000021', 1, 2, '', '2026-01-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:27:32', '2026-02-20 09:27:32'),
(22, 'GRN-000022', 1, 2, '', '2026-01-20', 2, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:29:49', '2026-02-20 09:29:49'),
(23, 'GRN-000023', 1, 1, 'TEST-PO-001', '2026-02-20', 1, 3435, NULL, NULL, NULL, 1, '2026-02-20 09:45:13', '2026-02-20 09:45:13'),
(24, 'GRN-000024', 1, 1, '', '2026-02-20', 1, 343525, NULL, NULL, NULL, 1, '2026-02-20 09:47:35', '2026-02-20 09:47:35'),
(25, 'GRN-000025', 1, 1, 'TEST-PO-001', '2026-02-20', 1, 3435, NULL, NULL, NULL, 1, '2026-03-09 05:05:26', '2026-03-09 05:05:26'),
(26, 'GRN-000026', 3, 3, '123', '2026-03-13', 1, 343525, NULL, NULL, NULL, 1, '2026-03-13 09:26:38', '2026-03-13 09:26:38'),
(27, 'GRN-000027', 1, 1, '', '2026-03-21', 3, 343525, NULL, NULL, NULL, 1, '2026-03-21 05:51:37', '2026-04-21 11:16:57'),
(28, 'GRN-000028', 1, 3, '', '2026-04-06', 3, 343525, NULL, NULL, NULL, 1, '2026-04-06 05:31:55', '2026-04-21 11:16:48'),
(29, 'GRN-000029', 3, 3, '', '2026-04-06', 1, 1, NULL, NULL, NULL, 1, '2026-04-06 05:32:53', '2026-04-06 05:32:53'),
(30, 'GRN-000030', 3, 3, '', '2026-04-06', 3, 1, NULL, NULL, NULL, 1, '2026-04-06 05:45:13', '2026-04-20 11:36:58'),
(31, 'GRN-000031', 1, 3, '123', '2026-04-07', 3, 343525, NULL, NULL, NULL, 1, '2026-04-07 09:26:31', '2026-04-07 09:26:31'),
(32, 'GRN-000032', 1, 1, '', '2026-04-07', 3, 343525, NULL, NULL, NULL, 1, '2026-04-07 09:48:18', '2026-04-20 11:25:00'),
(33, 'GRN-000033', 3, 1, '', '2026-04-07', 3, 343525, NULL, NULL, NULL, 1, '2026-04-07 09:48:36', '2026-04-20 11:03:10'),
(34, 'GRN-000034', 5, 3, 'PO-2026-00002', '2026-04-28', 2, 1, NULL, NULL, NULL, 1, '2026-04-28 06:19:36', '2026-04-28 06:19:36'),
(35, 'GRN-000035', 5, 3, 'PO-2026-00003', '2026-04-28', 3, 1, NULL, NULL, NULL, 1, '2026-04-28 11:20:05', '2026-05-21 09:09:13');

-- --------------------------------------------------------

--
-- Table structure for table `grn_items`
--

CREATE TABLE `grn_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `grn_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `unit_price` decimal(15,2) DEFAULT NULL,
  `total_price` decimal(15,2) DEFAULT NULL,
  `lot_number` varchar(100) DEFAULT NULL,
  `batch_number` varchar(100) DEFAULT NULL,
  `serial_number` varchar(100) DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `location_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `grn_items`
--

INSERT INTO `grn_items` (`id`, `grn_id`, `item_id`, `quantity`, `uom`, `unit_price`, `total_price`, `lot_number`, `batch_number`, `serial_number`, `expiry_date`, `location_id`, `created_at`) VALUES
(2, 2, 1, 10.00, 'PCS', 100.00, 1000.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 05:57:34'),
(3, 3, 1, 10.00, 'PCS', 100.00, 1000.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 05:57:34'),
(4, 4, 1, 10.00, 'PCS', 100.00, 1000.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 05:59:04'),
(5, 5, 1, 10.00, 'PCS', 100.00, 1000.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 05:59:04'),
(6, 6, 1, 1.00, '45', 3.00, 3.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 06:03:16'),
(7, 7, 1, 1.00, '45', 3.00, 3.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 06:03:41'),
(8, 7, 2, 1.00, 'kg', 122345.00, 122345.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 06:03:41'),
(24, 23, 1, 10.00, 'PCS', 100.00, 1000.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 09:45:13'),
(25, 24, 1, 1.00, '45', 3.00, 3.00, NULL, NULL, NULL, NULL, NULL, '2026-02-20 09:47:35'),
(26, 25, 1, 10.00, 'PCS', 100.00, 1000.00, NULL, NULL, NULL, NULL, NULL, '2026-03-09 05:05:26'),
(27, 26, 4, 5.00, 'Kg', 20.00, 100.00, NULL, NULL, NULL, NULL, NULL, '2026-03-13 09:26:38'),
(28, 26, 2, 1.00, 'kg', 122345.00, 122345.00, NULL, NULL, NULL, NULL, NULL, '2026-03-13 09:26:38'),
(29, 27, 2, 1.00, 'kg', 122345.00, 122345.00, NULL, NULL, NULL, NULL, NULL, '2026-03-21 05:51:37'),
(30, 30, 1, 1000.00, '45', 3.00, 3000.00, '', NULL, '', '2028-04-06', NULL, '2026-04-06 05:45:13'),
(31, 31, 5, 7.00, 'Grams', 50.00, 350.00, '', NULL, '', '2026-11-11', NULL, '2026-04-07 09:26:31'),
(32, 31, 7, 8.00, 'Pcs', 1000.00, 8000.00, '', NULL, '', '2050-11-22', NULL, '2026-04-07 09:26:31'),
(33, 32, 1, 1.00, '45', 3.00, 3.00, '', NULL, '', '0000-00-00', NULL, '2026-04-07 09:48:18'),
(34, 33, 2, 1.00, 'kg', 122345.00, 122345.00, '', NULL, '', '0000-00-00', NULL, '2026-04-07 09:48:36'),
(35, 34, 2, 1.00, 'kg', 122345.00, 122345.00, '', NULL, '', '0000-00-00', NULL, '2026-04-28 06:19:36'),
(36, 34, 8, 1.00, 'Pcs', 1000.00, 1000.00, '', NULL, '', '0000-00-00', NULL, '2026-04-28 06:19:36'),
(37, 35, 8, 1.00, 'Pcs', 1000.00, 1000.00, '', NULL, '', '0000-00-00', NULL, '2026-04-28 11:20:05'),
(38, 35, 1, 1.00, '45', 3.00, 3.00, '', NULL, '', '0000-00-00', NULL, '2026-04-28 11:20:05');

-- --------------------------------------------------------

--
-- Table structure for table `grn_item_batches`
--

CREATE TABLE `grn_item_batches` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `grn_item_id` bigint(20) UNSIGNED NOT NULL,
  `batch_number` varchar(50) NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `expiry_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `grn_item_serials`
--

CREATE TABLE `grn_item_serials` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `grn_batch_id` bigint(20) UNSIGNED NOT NULL,
  `serial_number` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `inventory_issues`
--

CREATE TABLE `inventory_issues` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `issue_number` varchar(50) NOT NULL,
  `request_number` varchar(50) DEFAULT NULL,
  `issue_date` date NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `to_department_id` bigint(20) UNSIGNED DEFAULT NULL,
  `to_customer_id` bigint(20) UNSIGNED DEFAULT NULL,
  `issue_type` varchar(50) DEFAULT 'INTERNAL',
  `status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `inventory_issues`
--

INSERT INTO `inventory_issues` (`id`, `issue_number`, `request_number`, `issue_date`, `warehouse_id`, `to_department_id`, `to_customer_id`, `issue_type`, `status`, `created_by`, `updated_by`, `created_at`, `updated_at`) VALUES
(1, 'ISS-0001', NULL, '2026-04-06', 3, 0, 0, 'INTERNAL', 2, 1, 343525, '2026-04-06 04:51:30', '2026-04-07 10:51:30'),
(2, 'ISS-0002', NULL, '2026-04-06', 3, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-06 05:01:19', '2026-04-07 10:51:35'),
(3, 'ISS-0003', NULL, '2026-04-06', 3, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-06 05:01:20', '2026-04-08 03:53:43'),
(4, 'ISS-0004', NULL, '2026-04-06', 4, 0, 0, 'SALES', 1, 343525, NULL, '2026-04-06 05:01:40', '2026-04-06 05:01:40'),
(5, 'ISS-0005', NULL, '2026-04-06', 4, 0, 0, 'SALES', 1, 343525, NULL, '2026-04-06 05:01:42', '2026-04-06 05:01:42'),
(6, 'ISS-0006', NULL, '2026-04-06', 3, 0, 0, 'DAMAGE', 2, 343525, 343525, '2026-04-06 05:02:54', '2026-04-09 04:46:04'),
(7, 'ISS-0007', NULL, '2026-04-06', 3, 0, 0, 'INTERNAL', 1, 343525, NULL, '2026-04-06 05:11:11', '2026-04-06 05:11:11'),
(8, 'ISS-0008', NULL, '2026-04-06', 3, 0, 0, 'INTERNAL', 2, 1, 343525, '2026-04-06 05:27:31', '2026-04-07 10:39:46'),
(9, 'ISS-0009', NULL, '2026-04-06', 3, 0, 0, 'INTERNAL', 2, 1, 343525, '2026-04-06 05:46:02', '2026-04-07 10:24:47'),
(10, 'ISS-0010', NULL, '2026-04-07', 3, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-07 10:22:13', '2026-04-07 10:24:36'),
(11, 'ISS-0011', '19991105', '2026-04-07', 3, 0, 0, 'SALES', 2, 343525, 343525, '2026-04-07 10:39:34', '2026-04-07 10:39:34'),
(12, 'ISS-0012', '12', '2026-04-07', 1, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-07 10:40:05', '2026-04-07 10:40:05'),
(13, 'ISS-0013', '123', '2026-04-07', 1, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-07 10:42:49', '2026-04-07 10:43:00'),
(14, 'ISS-0014', '123', '2026-04-07', 2, 0, 0, 'SALES', 2, 343525, 343525, '2026-04-07 10:43:12', '2026-04-09 08:13:06'),
(15, 'ISS-0015', '', '2026-04-08', 1, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-08 03:54:22', '2026-04-08 03:54:34'),
(16, 'ISS-0016', '', '2026-04-09', 3, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-09 04:46:31', '2026-04-09 04:46:35'),
(17, 'ISS-0017', '', '2026-04-09', 3, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-09 10:57:08', '2026-04-20 11:27:05'),
(18, 'ISS-0018', '', '2026-04-09', 1, 0, 0, 'INTERNAL', 2, 343525, 343525, '2026-04-09 10:57:56', '2026-04-09 10:58:07');

-- --------------------------------------------------------

--
-- Table structure for table `inventory_issue_items`
--

CREATE TABLE `inventory_issue_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `issue_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `lot_number` varchar(100) DEFAULT NULL,
  `serial_number` varchar(100) DEFAULT NULL,
  `location_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `inventory_issue_items`
--

INSERT INTO `inventory_issue_items` (`id`, `issue_id`, `item_id`, `quantity`, `uom`, `lot_number`, `serial_number`, `location_id`) VALUES
(1, 1, 1, 1.00, '45', '', '', 0),
(2, 2, 1, 1.00, '45', '', '', 0),
(3, 3, 1, 1.00, '45', '', '', 0),
(4, 4, 1, 1.00, '45', '', '', 0),
(5, 4, 2, 1.00, 'kg', '', '', 0),
(6, 4, 5, 1.00, 'Grams', '', '', 0),
(7, 5, 1, 1.00, '45', '', '', 0),
(8, 5, 2, 1.00, 'kg', '', '', 0),
(9, 5, 5, 1.00, 'Grams', '', '', 0),
(10, 6, 4, 20.00, 'Kg', '', '', 0),
(11, 6, 4, 10.00, 'Kg', '', '', 0),
(12, 7, 1, 1.00, '45', '', '', 0),
(13, 7, 6, 1.00, 'Nos', '', '', 0),
(14, 8, 1, 10.00, '45', '', '', 0),
(15, 9, 1, 1.00, '45', '', '', 0),
(16, 10, 2, 10.00, 'kg', '', '', 0),
(17, 11, 3, 1.00, '', '', '', 0),
(18, 12, 8, 1.00, 'Pcs', '', '', 0),
(19, 13, 1, 1.00, '45', '', '', 0),
(20, 13, 8, 1.00, 'Pcs', '', '', 0),
(21, 14, 1, 1.00, '45', '', '', 0),
(22, 15, 8, 1.00, 'Pcs', '', '', 0),
(23, 16, 2, 1.00, 'kg', '', '', 0),
(24, 17, 7, 8.00, 'Pcs', '', '', 0),
(25, 18, 1, 1.00, '45', '', '', 0);

-- --------------------------------------------------------

--
-- Table structure for table `invoice`
--

CREATE TABLE `invoice` (
  `id` int(11) NOT NULL,
  `customer_id` int(11) DEFAULT NULL,
  `invoice_number` varchar(50) NOT NULL,
  `invoice_date` date NOT NULL,
  `employee_id` int(11) DEFAULT NULL,
  `ref_number` varchar(50) DEFAULT NULL,
  `po_number` varchar(50) DEFAULT NULL,
  `payment_terms` varchar(100) DEFAULT NULL,
  `category` int(11) DEFAULT NULL,
  `type` int(11) DEFAULT NULL,
  `option_val` int(11) DEFAULT NULL,
  `sub_total` decimal(15,2) NOT NULL,
  `vat_amount` decimal(15,2) DEFAULT NULL,
  `net_total` decimal(15,2) NOT NULL,
  `vat_rate` decimal(5,2) DEFAULT NULL,
  `discount_type` varchar(20) DEFAULT NULL,
  `discount_amount` decimal(15,2) DEFAULT NULL,
  `discount_percentage` decimal(5,2) DEFAULT 0.00,
  `discount` decimal(15,2) DEFAULT NULL,
  `grand_total` decimal(15,2) NOT NULL,
  `status` int(11) DEFAULT 1,
  `created_by` int(11) DEFAULT NULL,
  `credit_days` int(11) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `invoice_type` varchar(50) DEFAULT 'Non-Tax Invoice',
  `place_of_supply` varchar(100) DEFAULT NULL,
  `date_of_delivery` date DEFAULT NULL,
  `supplier_tin` varchar(50) DEFAULT NULL,
  `payment_mode` varchar(50) DEFAULT NULL,
  `purchaser_tin` varchar(50) DEFAULT NULL,
  `mode_of_payment` varchar(50) DEFAULT NULL,
  `amount_in_words` varchar(512) DEFAULT NULL,
  `delivery_status` enum('Open','Partial','Fulfilled') DEFAULT 'Open',
  `include_vat` tinyint(1) DEFAULT 1,
  `do_id` bigint(20) UNSIGNED DEFAULT NULL,
  `dispatch_note_id` bigint(20) UNSIGNED DEFAULT NULL,
  `demand_request_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `invoice`
--

INSERT INTO `invoice` (`id`, `customer_id`, `invoice_number`, `invoice_date`, `employee_id`, `ref_number`, `po_number`, `payment_terms`, `category`, `type`, `option_val`, `sub_total`, `vat_amount`, `net_total`, `vat_rate`, `discount_type`, `discount_amount`, `discount_percentage`, `discount`, `grand_total`, `status`, `created_by`, `credit_days`, `created_at`, `updated_at`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`, `invoice_type`, `place_of_supply`, `date_of_delivery`, `supplier_tin`, `payment_mode`, `purchaser_tin`, `mode_of_payment`, `amount_in_words`, `delivery_status`, `include_vat`, `do_id`, `dispatch_note_id`, `demand_request_id`) VALUES
(1, 1, 'INV-000001', '2023-10-27', NULL, 'TEST-REF-001', 'PO-123', 'NET30', 1, 1, NULL, 100.00, 18.00, 100.00, 18.00, NULL, 0.00, 0.00, 0.00, 118.00, 1, NULL, NULL, '2026-01-14 11:51:27', '2026-05-22 09:48:48', '2026-05-22 09:48:48', 0, NULL, 343525, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(2, 1, 'INV-000002', '2026-01-14', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, 18.00, NULL, 0.00, 0.00, NULL, 0.00, 1, NULL, NULL, '2026-01-14 11:52:01', '2026-01-14 11:52:01', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(3, 14, 'INV-000003', '2026-01-14', NULL, '', '111', '', 1, 1, NULL, 244753.00, 39649.99, 220277.70, 18.00, NULL, 0.00, 10.00, 24475.30, 259927.69, 1, NULL, NULL, '2026-01-14 11:55:01', '2026-03-26 15:32:27', '2026-03-26 15:32:27', 0, NULL, 1, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(4, 15, 'INV-000004', '2026-01-14', NULL, '', '22', '', 1, 1, NULL, 367041.00, 59460.64, 330336.90, 18.00, NULL, 0.00, 10.00, 36704.10, 389797.54, 1, NULL, NULL, '2026-01-14 11:57:34', '2026-01-30 14:47:41', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Fulfilled', 1, NULL, NULL, NULL),
(5, 15, 'INV-000005', '2026-01-14', NULL, '', '22', '', 1, 1, NULL, 3009.00, 487.46, 2708.10, 18.00, NULL, 0.00, 10.00, 300.90, 3195.56, 1, NULL, NULL, '2026-01-14 12:07:21', '2026-01-14 12:07:21', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(6, 15, 'INV-000006', '2026-01-14', NULL, '', '222', '', 1, 1, NULL, 978766.00, 140942.30, 783012.80, 18.00, NULL, 0.00, 20.00, 195753.20, 923955.10, 1, NULL, NULL, '2026-01-14 12:15:38', '2026-01-14 12:15:38', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(7, 15, 'INV-000007', '2026-01-14', NULL, '', '2112', '', 1, 1, NULL, 368352.00, 46412.35, 257846.40, 18.00, NULL, 0.00, 30.00, 110505.60, 304258.75, 1, NULL, NULL, '2026-01-14 12:24:01', '2026-01-14 12:24:01', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(8, 15, 'INV-000008', '2026-01-14', NULL, '', '22', '', 1, 1, NULL, 122345.00, 22022.10, 122345.00, 18.00, NULL, 0.00, 0.00, 0.00, 144367.10, 1, NULL, NULL, '2026-01-14 12:26:40', '2026-01-14 12:26:40', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(9, 15, 'INV-000009', '2026-01-14', NULL, '', 'okkk', '', 1, 1, NULL, 367041.00, 66067.38, 367041.00, 18.00, NULL, 0.00, 0.00, 0.00, 433108.38, 1, NULL, NULL, '2026-01-14 12:57:41', '2026-01-21 13:57:39', '2026-01-21 13:57:39', 0, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(10, 14, 'INV-000010', '2026-01-14', NULL, '', '', '', 1, 1, NULL, 367044.00, 59461.13, 330339.60, 18.00, NULL, 0.00, 10.00, 36704.40, 389800.73, 1, NULL, NULL, '2026-01-14 12:58:48', '2026-01-14 12:58:48', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(11, 16, 'INV-000011', '2026-01-14', NULL, '', '82123', '', 1, 1, NULL, 612340.00, 99199.08, 551106.00, 18.00, NULL, 0.00, 10.00, 61234.00, 650305.08, 1, NULL, NULL, '2026-01-14 13:11:24', '2026-01-14 13:11:24', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(12, 16, '26JAN_JSBZ_1', '2026-01-17', NULL, '', '100', '', 1, 1, NULL, 244693.00, 44044.74, 244693.00, 18.00, NULL, 0.00, 0.00, 0.00, 288737.74, 1, NULL, NULL, '2026-01-17 11:40:13', '2026-01-17 11:40:13', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-17', '123456789-7000', NULL, NULL, NULL, 'Rupees Two Lakh Eighty Eight Thousand Seven Hundred and Thirty Seven and Cents Seventy Four Only', 'Open', 1, NULL, NULL, NULL),
(13, 16, '26JAN_JSBZ_2', '2026-01-17', NULL, '', '22', '', 1, 1, NULL, 244702.00, 44046.36, 244702.00, 18.00, NULL, 0.00, 0.00, 0.00, 288748.36, 1, NULL, NULL, '2026-01-17 13:14:07', '2026-01-17 13:14:07', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-17', '123456789-7000', NULL, NULL, NULL, 'Rupees Two Lakh Eighty Eight Thousand Seven Hundred and Forty Eight and Cents Thirty Six Only', 'Open', 1, NULL, NULL, NULL),
(14, 15, '26JAN_JSBZ_3', '2026-01-17', NULL, '', '22', '', 1, 1, NULL, 367038.00, 66066.84, 367038.00, 18.00, NULL, 0.00, 0.00, 0.00, 433104.84, 1, NULL, NULL, '2026-01-17 13:21:50', '2026-01-17 13:21:50', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-17', '123456789-7000', NULL, NULL, NULL, 'Rupees Four Lakh Thirty Three Thousand One Hundred and Four and Cents Eighty Four Only', 'Open', 1, NULL, NULL, NULL),
(15, 16, '26JAN_JSBZ_4', '2026-01-19', NULL, '', '22', '', 1, 1, NULL, 244693.00, 44044.74, 244693.00, 18.00, NULL, 0.00, 0.00, 0.00, 288737.74, 1, NULL, NULL, '2026-01-19 10:03:09', '2026-01-19 10:03:09', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-19', '123456789-7000', NULL, NULL, NULL, 'Rupees Two Lakh Eighty Eight Thousand Seven Hundred and Thirty Seven and Cents Seventy Four Only', 'Open', 1, NULL, NULL, NULL),
(16, 16, '26JAN_JSBZ_5', '2026-01-19', NULL, '', '100', '', 1, 1, NULL, 122351.00, 22023.18, 122351.00, 18.00, NULL, 0.00, 0.00, 0.00, 144374.18, 1, NULL, NULL, '2026-01-19 10:47:36', '2026-01-19 10:47:36', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-19', '123456789-7000', NULL, NULL, NULL, 'Rupees One Hundred Forty Four Thousand Three Hundred Seventy Four and Cents Eighteen', 'Open', 1, NULL, NULL, NULL),
(17, 15, '26JAN_JSBZ_6', '2026-01-23', NULL, '', '400', '', 1, 1, NULL, 367041.00, 66067.38, 367041.00, 18.00, NULL, 0.00, 0.00, 0.00, 433108.38, 1, NULL, NULL, '2026-01-23 15:07:42', '2026-01-23 15:07:42', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-23', '123456789-7000', NULL, NULL, NULL, 'Rupees Four Lakh Thirty Three Thousand One Hundred and Eight and Cents Thirty Eight Only', 'Open', 1, NULL, NULL, NULL),
(18, 16, '26JAN_JSBZ_7', '2026-01-26', NULL, '', '400', '', 1, 1, NULL, 611728.00, 110111.04, 611728.00, 18.00, NULL, 0.00, 0.00, 0.00, 721839.04, 1, NULL, NULL, '2026-01-26 11:06:01', '2026-01-26 11:06:01', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-26', '123456789-7000', NULL, NULL, NULL, 'Rupees Seven Lakh Twenty One Thousand Eight Hundred and Thirty Nine and Cents Four Only', 'Open', 1, NULL, NULL, NULL),
(19, 16, '26JAN_JSBZ_8', '2026-01-26', NULL, '', '400', '', 1, 1, NULL, 856439.00, 154159.02, 770795.10, 18.00, NULL, 0.00, 10.00, 85643.90, 1010598.02, 1, NULL, NULL, '2026-01-26 11:13:39', '2026-01-26 12:12:44', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-26', '123456789-7000', NULL, NULL, NULL, 'Rupees Ten Lakh Ten Thousand Five Hundred and Ninety Eight and Cents Two Only', 'Partial', 1, NULL, NULL, NULL),
(20, 16, '26JAN_JSBZ_9', '2026-01-26', NULL, '', '400', '', 1, 1, NULL, 734103.00, 132138.54, 660692.70, 18.00, NULL, 0.00, 10.00, 73410.30, 866241.54, 1, NULL, NULL, '2026-01-26 11:31:39', '2026-01-30 14:21:18', '2026-01-30 14:21:18', 0, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-26', '123456789-7000', NULL, NULL, NULL, 'Rupees Eight Lakh Sixty Six Thousand Two Hundred and Forty One and Cents Fifty Four Only', 'Partial', 1, NULL, NULL, NULL),
(21, 16, '26JAN_JSBZ_10', '2026-01-26', NULL, '', '500', '', 1, 1, NULL, 1223750.00, 220275.00, 988790.00, 18.00, NULL, 0.00, 19.20, 234960.00, 1444025.00, 1, NULL, NULL, '2026-01-26 12:24:50', '2026-01-30 14:21:04', '2026-01-30 14:21:04', 0, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-01-26', '123456789-7000', NULL, NULL, NULL, 'Rupees Fourteen Lakh Forty Four Thousand and Twenty Five Only', 'Partial', 1, NULL, NULL, NULL),
(22, 17, '', '2026-02-20', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, NULL, NULL, NULL, 0.00, NULL, 500.00, 0, 1, NULL, '2026-02-20 10:05:46', '2026-02-20 10:05:46', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(24, 17, 'INV-2026-00001', '2026-02-20', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, NULL, NULL, NULL, 0.00, NULL, 500.00, 1, 1, NULL, '2026-02-20 10:10:29', '2026-02-20 10:21:22', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Fulfilled', 1, NULL, NULL, NULL),
(25, 0, 'INV-2026-00002', '2026-03-19', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, NULL, NULL, NULL, 0.00, NULL, 0.00, 1, 343525, NULL, '2026-03-19 16:27:59', '2026-03-19 16:27:59', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(26, 17, 'INV-2026-00003', '2026-03-19', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, NULL, NULL, NULL, 0.00, NULL, 500.00, 1, 343525, NULL, '2026-03-19 16:28:24', '2026-03-19 16:28:24', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(27, 1, '26MAR_JSBZ_1', '2026-03-19', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 613085.00, 110355.30, 0.00, NULL, NULL, NULL, 0.00, NULL, 729571.15, 1, NULL, NULL, '2026-03-19 16:29:48', '2026-03-19 16:29:48', NULL, 1, NULL, NULL, 'Tax Invoice', 'Srilanka', '2026-03-19', '123456789-7000', 'Cash', NULL, NULL, 'Rupees Seven Hundred Twenty Nine Thousand Five Hundred Seventy One and Cents Fifteen', 'Open', 1, NULL, NULL, NULL),
(28, 1, '26MAR_JSBZ_2', '2026-03-19', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 672525.00, 121054.50, 0.00, NULL, NULL, NULL, 0.00, NULL, 800304.75, 1, NULL, NULL, '2026-03-19 16:33:11', '2026-03-19 16:33:11', NULL, 1, NULL, NULL, 'Tax Invoice', 'Srilanka', '2026-03-19', '123456789-7000', 'Cash', NULL, NULL, 'Rupees Eight Hundred Thousand Three Hundred Four and Cents Seventy Five', 'Open', 1, NULL, NULL, NULL),
(29, 15, '26MAR_JSBZ_3', '2026-03-25', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 5000.00, 900.00, 0.00, NULL, NULL, NULL, 0.00, NULL, 5900.00, 1, NULL, NULL, '2026-03-25 11:57:05', '2026-03-25 11:57:05', NULL, 1, NULL, NULL, 'Tax Invoice', 'Sri Lanka ', '2026-03-25', '123456789-7000', 'Cash', NULL, NULL, 'Rupees Five Thousand Nine Hundred Only', 'Open', 1, NULL, NULL, NULL),
(30, 17, 'INV-2026-00004', '2026-03-25', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, NULL, NULL, NULL, 0.00, NULL, 500.00, 1, 343525, NULL, '2026-03-25 12:13:21', '2026-03-25 12:13:21', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(31, 0, 'INV-2026-00005', '2026-03-26', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, NULL, 0.00, NULL, NULL, NULL, 0.00, NULL, 3000.00, 1, 1, NULL, '2026-03-26 13:17:11', '2026-03-26 13:17:11', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Open', 1, NULL, NULL, NULL),
(32, 18, '26MAR_JSBZ_4', '2026-03-26', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 3.00, 0.54, 0.00, NULL, NULL, NULL, 0.00, NULL, 3.54, 1, NULL, NULL, '2026-03-26 14:02:36', '2026-03-26 14:02:36', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-03-26', '123456789-7000', NULL, NULL, NULL, 'Rupees Three and Cents Fifty Four', 'Open', 1, NULL, NULL, NULL),
(33, 18, '26MAR_JSBZ_5', '2026-03-26', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 4000.00, 720.00, 0.00, NULL, NULL, NULL, 0.00, NULL, 4720.00, 1, NULL, NULL, '2026-03-26 14:18:51', '2026-03-26 14:18:51', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-03-26', '123456789-7000', NULL, NULL, NULL, 'Rupees Four Thousand Seven Hundred Twenty Only', 'Open', 1, NULL, NULL, NULL),
(34, 18, '26MAR_JSBZ_6', '2026-03-25', NULL, NULL, NULL, NULL, 1, 1, NULL, 9.00, 1.62, 9.00, NULL, NULL, 0.00, 0.00, 0.00, 10.62, 2, NULL, NULL, '2026-03-26 09:09:40', '2026-03-26 14:44:40', NULL, 1, 1, NULL, 'Non-Tax Invoice', NULL, '2026-03-25', '123456789-7000', NULL, NULL, NULL, 'Ten Rupees and Sixty Two Cents Only', 'Open', 1, NULL, NULL, NULL),
(35, 17, '26APR_JSBZ_1', '2026-04-06', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0.00, 0.00, 0.00, NULL, NULL, NULL, 0.00, NULL, 0.00, 1, NULL, NULL, '2026-04-06 17:10:58', '2026-04-06 17:11:01', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-04-06', '123456789-7000', NULL, NULL, NULL, 'Rupees Zero Only', 'Open', 1, NULL, NULL, NULL),
(36, 1, '26APR_JSBZ_2', '2026-04-09', NULL, NULL, NULL, NULL, 1, 1, NULL, 245693.00, 44224.74, 245693.00, NULL, NULL, 0.00, 0.00, 0.00, 289917.74, 2, NULL, NULL, '2026-04-10 09:26:11', '2026-04-10 14:56:16', NULL, 1, 1, NULL, 'Non-Tax Invoice', NULL, '2026-04-09', '123456789-7000', NULL, NULL, NULL, 'Two Hundred and Eighty Nine Thousand Nine Hundred and Seventeen Rupees and Seventy Four Cents Only', 'Open', 1, NULL, NULL, NULL),
(37, 1, '26APR_JSBZ_3', '2026-04-20', NULL, NULL, NULL, NULL, 1, 1, NULL, 0.00, 0.00, 0.00, NULL, NULL, 0.00, 0.00, 0.00, 0.00, 2, NULL, NULL, '2026-04-21 11:22:01', '2026-04-21 16:52:09', NULL, 1, 343525, NULL, 'Non-Tax Invoice', NULL, '2026-04-20', '123456789-7000', NULL, NULL, NULL, 'Zero Rupees Only', 'Open', 1, NULL, 1, NULL),
(38, 20, '26MAY_JSBZ_1', '2026-05-07', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 123345.00, 22202.10, 0.00, NULL, NULL, NULL, 0.00, NULL, 145547.10, 1, NULL, NULL, '2026-05-07 16:24:42', '2026-05-07 16:24:42', NULL, 1, NULL, NULL, 'Non-Tax Invoice', NULL, '2026-05-07', '123456789-7000', NULL, '123456', NULL, 'Rupees One Hundred Forty Five Thousand Five Hundred Forty Seven and Cents Ten', 'Open', 1, NULL, 1, NULL),
(39, 3, '26MAY_JSBZ_2', '2026-05-29', NULL, NULL, NULL, NULL, NULL, NULL, NULL, 12615.00, 2270.70, 0.00, NULL, NULL, NULL, 0.00, NULL, 14885.70, 1, NULL, NULL, '2026-05-29 10:16:35', '2026-05-29 10:16:35', NULL, 1, NULL, NULL, 'Tax Invoice', 'Canada', '2026-05-29', '123456789-7000', 'Cash', NULL, NULL, 'Rupees Fourteen Thousand Eight Hundred Eighty Five and Cents Seventy', 'Open', 1, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `invoice_applied_taxes`
--

CREATE TABLE `invoice_applied_taxes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `invoice_id` int(11) NOT NULL,
  `tax_id` bigint(20) UNSIGNED NOT NULL,
  `tax_name` varchar(255) NOT NULL,
  `tax_rate` decimal(6,2) NOT NULL,
  `tax_amount` decimal(15,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `invoice_applied_taxes`
--

INSERT INTO `invoice_applied_taxes` (`id`, `invoice_id`, `tax_id`, `tax_name`, `tax_rate`, `tax_amount`, `created_at`) VALUES
(1, 27, 1, '1', 1.00, 6130.85, '2026-03-19 10:59:48'),
(2, 28, 1, '1', 1.00, 6725.25, '2026-03-19 11:03:11');

-- --------------------------------------------------------

--
-- Table structure for table `invoice_items`
--

CREATE TABLE `invoice_items` (
  `id` int(11) NOT NULL,
  `invoice_id` int(11) NOT NULL,
  `item_id` int(11) DEFAULT NULL,
  `item_name` varchar(255) NOT NULL,
  `quantity` decimal(15,2) DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `price` decimal(15,2) DEFAULT 0.00,
  `discount_percentage` decimal(5,2) DEFAULT NULL,
  `discount_amount` decimal(15,2) DEFAULT NULL,
  `total` decimal(15,2) DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `delivered_qty` decimal(15,2) DEFAULT 0.00,
  `returned_qty` decimal(15,2) DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `invoice_items`
--

INSERT INTO `invoice_items` (`id`, `invoice_id`, `item_id`, `item_name`, `quantity`, `uom`, `price`, `discount_percentage`, `discount_amount`, `total`, `deleted_at`, `is_active`, `updated_by`, `deleted_by`, `delivered_qty`, `returned_qty`) VALUES
(57, 3, 1, 'the way', 11.00, '45', 3.00, 0.00, 0.00, 33.00, NULL, 1, NULL, NULL, 0.00, 2.00),
(58, 3, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 2.00),
(59, 3, 1, 'the way', 10.00, '45', 3.00, 0.00, 0.00, 30.00, NULL, 1, NULL, NULL, 0.00, 2.00),
(60, 3, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 2.00),
(61, 4, 1, 'the way', 1.00, 'Kg', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(62, 4, 2, 'swert', 1.00, 'Pcs', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(63, 4, 1, 'the way', 1.00, 'Kg', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(64, 4, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(65, 4, 2, 'swert', 1.00, 'Feet', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(66, 5, 1, 'the way', 1000.00, '45', 3.00, 0.00, 0.00, 3000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(67, 5, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(68, 5, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(69, 5, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(70, 6, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(71, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(72, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(73, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(74, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(75, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(76, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(77, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(78, 6, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(79, 6, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(80, 7, 1, 'the way', 109.00, '45', 3.00, 0.00, 0.00, 327.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(81, 7, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(82, 7, 1, 'the way', 150.00, '45', 3.00, 0.00, 0.00, 450.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(83, 7, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(84, 7, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(85, 7, 1, 'the way', 180.00, '45', 3.00, 0.00, 0.00, 540.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(86, 8, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(87, 9, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(88, 9, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(89, 9, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(90, 9, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(91, 9, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(92, 10, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(93, 10, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(94, 10, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(95, 10, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(96, 10, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(97, 10, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(98, 11, 1, 'the way', 100.00, '45', 3.00, 0.00, 0.00, 300.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(99, 11, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(100, 11, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(101, 11, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(102, 11, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(103, 11, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(104, 11, 1, 'the way', 100.00, '45', 3.00, 0.00, 0.00, 300.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(105, 11, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(106, 11, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(107, 11, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(108, 11, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(109, 11, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(110, 12, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(111, 12, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(112, 12, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(113, 13, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(114, 13, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(115, 13, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(116, 13, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(117, 13, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(118, 13, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(119, 14, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(120, 14, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(121, 14, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(122, 14, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(124, 16, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(125, 16, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(126, 16, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(127, 17, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(128, 17, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(129, 17, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(130, 17, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(131, 17, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(132, 18, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(133, 18, 2, 'swert', 5.00, 'kg', 122345.00, 0.00, 0.00, 611725.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(134, 19, 1, 'the way', 7.00, '45', 3.00, 0.00, 0.00, 21.00, NULL, 1, NULL, NULL, 4.00, 0.00),
(135, 19, 2, 'swert', 6.00, 'kg', 122345.00, 0.00, 0.00, 734070.00, NULL, 1, NULL, NULL, 2.00, 0.00),
(136, 19, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(137, 19, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(138, 20, 1, 'the way', 7.00, '45', 3.00, 0.00, 0.00, 21.00, NULL, 1, NULL, NULL, 3.00, 0.00),
(139, 20, 1, 'the way', 3.00, '45', 3.00, 0.00, 0.00, 9.00, NULL, 1, NULL, NULL, 3.00, 0.00),
(140, 20, 2, 'swert', 6.00, 'kg', 122345.00, 0.00, 0.00, 734070.00, NULL, 1, NULL, NULL, 3.00, 0.00),
(141, 20, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 1.00, 0.00),
(142, 21, 1, 'the way', 100.00, '45', 3.00, 0.00, 0.00, 300.00, NULL, 1, NULL, NULL, 90.00, 0.00),
(143, 21, 2, 'swert', 10.00, 'kg', 122345.00, 0.00, 0.00, 1223450.00, NULL, 1, NULL, NULL, 6.00, 0.00),
(144, 24, 3, '', 5.00, NULL, 100.00, NULL, NULL, 500.00, NULL, 1, NULL, NULL, 5.00, 0.00),
(145, 25, 1, '', 1.00, NULL, 0.00, NULL, NULL, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(146, 26, 3, '', 5.00, NULL, 100.00, NULL, NULL, 500.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(147, 27, 1, 'the way', 20.00, '45', 3.00, 0.00, 0.00, 60.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(148, 27, 2, 'swert', 5.00, 'kg', 122345.00, 0.00, 0.00, 611725.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(149, 27, 4, 'Best one', 40.00, 'Kg', 20.00, 0.00, 0.00, 800.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(150, 27, 5, 'special', 10.00, 'Grams', 50.00, 0.00, 0.00, 500.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(151, 28, 1, 'the way', 10000.00, '45', 3.00, 0.00, 0.00, 30000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(152, 28, 2, 'swert', 5.00, 'kg', 122345.00, 0.00, 0.00, 611725.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(153, 28, 4, 'Best one', 40.00, 'Kg', 20.00, 0.00, 0.00, 800.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(154, 28, 5, 'special', 600.00, 'Grams', 50.00, 0.00, 0.00, 30000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(155, 29, 8, 'Candy', 5.00, 'Pcs', 1000.00, 0.00, 0.00, 5000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(156, 30, 3, '', 5.00, NULL, 100.00, NULL, NULL, 500.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(157, 31, 8, '', 3.00, NULL, 1000.00, NULL, NULL, 3000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(158, 31, 7, '', 3.00, NULL, 0.00, NULL, NULL, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(159, 32, 1, 'the way', 1.00, 'Pcs', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(160, 32, 2, 'swert', 1.00, 'Pcs', 0.00, 0.00, 0.00, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(161, 32, 5, 'special', 1.00, 'Pcs', 0.00, 0.00, 0.00, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(162, 33, 8, 'Candy', 4.00, 'Pcs', 1000.00, 0.00, 0.00, 4000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(163, 34, 1, 'the way', 3.00, 'Pcs', 3.00, 0.00, 0.00, 9.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(164, 35, 3, 'CRM Test Item', 5.00, NULL, 0.00, 0.00, 0.00, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(165, 36, 1, 'the way', 1.00, '45', 3.00, 0.00, 0.00, 3.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(166, 36, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(167, 36, 8, 'Candy', 1.00, 'Pcs', 1000.00, 0.00, 0.00, 1000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(168, 36, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(169, 37, 1, 'the way', 1.00, '45', 0.00, 0.00, 0.00, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(170, 37, 2, 'swert', 1.00, 'kg', 0.00, 0.00, 0.00, 0.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(171, 38, 2, 'swert', 1.00, 'kg', 122345.00, 0.00, 0.00, 122345.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(172, 38, 8, 'Candy', 1.00, 'Pcs', 1000.00, 0.00, 0.00, 1000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(173, 39, 1, 'the way', 5.00, '45', 3.00, 0.00, 0.00, 15.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(174, 39, 7, 'New stock ', 10.00, 'Pcs', 1000.00, 0.00, 0.00, 10000.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(175, 39, 5, 'special', 14.00, 'Grams', 50.00, 0.00, 0.00, 700.00, NULL, 1, NULL, NULL, 0.00, 0.00),
(176, 39, 3, 'CRM Test Item', 19.00, '', 100.00, 0.00, 0.00, 1900.00, NULL, 1, NULL, NULL, 0.00, 0.00);

-- --------------------------------------------------------

--
-- Table structure for table `locations`
--

CREATE TABLE `locations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `location_code` varchar(50) NOT NULL,
  `location_name` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `locations`
--

INSERT INTO `locations` (`id`, `warehouse_id`, `location_code`, `location_name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 'LOC-A1', 'Zone A - Rack 1', 1, '2026-04-06 04:48:24', '2026-04-06 04:48:24'),
(2, 1, 'LOC-A2', 'Zone A - Rack 2', 1, '2026-04-06 04:48:24', '2026-04-06 04:48:24'),
(3, 2, 'LOC-B1', 'Zone B - Overflow', 1, '2026-04-06 04:48:24', '2026-04-06 04:48:24');

-- --------------------------------------------------------

--
-- Table structure for table `material_returns`
--

CREATE TABLE `material_returns` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `invoice_id` bigint(20) UNSIGNED NOT NULL,
  `do_id` bigint(20) UNSIGNED DEFAULT NULL,
  `return_date` date NOT NULL,
  `return_number` varchar(50) NOT NULL,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `customer_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `material_returns`
--

INSERT INTO `material_returns` (`id`, `invoice_id`, `do_id`, `return_date`, `return_number`, `remarks`, `created_at`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `customer_id`) VALUES
(1, 20, 0, '2026-01-26', 'SLR-000001', '', '2026-01-26 06:50:21', NULL, NULL, NULL, NULL, 16),
(2, 20, 0, '2026-01-26', 'SLR-000002', 'Excess', '2026-01-26 06:50:34', NULL, NULL, NULL, NULL, 16),
(3, 3, 0, '2026-01-26', 'SLR-000003', 'Defective', '2026-01-26 06:52:54', NULL, NULL, NULL, NULL, 14);

-- --------------------------------------------------------

--
-- Table structure for table `material_return_items`
--

CREATE TABLE `material_return_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `return_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `item_name` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `material_return_items`
--

INSERT INTO `material_return_items` (`id`, `return_id`, `item_id`, `quantity`, `uom`, `deleted_at`, `reason`, `item_name`) VALUES
(1, 3, 1, 2.00, '45', NULL, 'Defective / Excess', NULL),
(2, 3, 2, 2.00, 'kg', NULL, 'Defective / Excess', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `id` bigint(20) NOT NULL,
  `email` varchar(255) NOT NULL,
  `otp` varchar(6) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `password_resets`
--

INSERT INTO `password_resets` (`id`, `email`, `otp`, `expires_at`, `created_at`, `created_by`, `updated_by`, `deleted_by`) VALUES
(3, 'info@viserp.io', '692346', '2026-01-10 12:15:54', '2026-01-10 06:35:52', NULL, NULL, NULL),
(28, 'ashivaphiriyan50@gmail.com', '934642', '2026-01-10 13:54:59', '2026-01-10 08:14:58', NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `plants`
--

CREATE TABLE `plants` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `plant_number` varchar(50) NOT NULL,
  `plant_name` varchar(255) NOT NULL,
  `plant_type` varchar(100) DEFAULT NULL,
  `plant_serial_number` varchar(100) DEFAULT NULL,
  `model_number` varchar(100) DEFAULT NULL,
  `manufactor_number` varchar(100) DEFAULT NULL,
  `capacity` varchar(100) DEFAULT NULL,
  `maintenance_period` varchar(100) DEFAULT NULL,
  `technical_specification` text DEFAULT NULL,
  `electricalandelectronic_specification` text DEFAULT NULL,
  `electronic_specification` text DEFAULT NULL,
  `manual_operation_specification` text DEFAULT NULL,
  `maintaining_guide` text DEFAULT NULL,
  `operation_methods` text DEFAULT NULL,
  `analytical_manual` text DEFAULT NULL,
  `vendors_instruction_manual` text DEFAULT NULL,
  `safety_manual` text DEFAULT NULL,
  `purchase_date` date DEFAULT NULL,
  `po_number` varchar(100) DEFAULT NULL,
  `grn_number` varchar(100) DEFAULT NULL,
  `asset_code` varchar(100) DEFAULT NULL,
  `warehouse_code` bigint(20) UNSIGNED DEFAULT NULL,
  `condition` varchar(50) DEFAULT NULL,
  `tag_number` varchar(100) DEFAULT NULL,
  `size` decimal(10,2) DEFAULT NULL,
  `weight` decimal(10,2) DEFAULT NULL,
  `output` varchar(100) DEFAULT NULL,
  `plant_registration_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `plants`
--

INSERT INTO `plants` (`id`, `plant_number`, `plant_name`, `plant_type`, `plant_serial_number`, `model_number`, `manufactor_number`, `capacity`, `maintenance_period`, `technical_specification`, `electricalandelectronic_specification`, `electronic_specification`, `manual_operation_specification`, `maintaining_guide`, `operation_methods`, `analytical_manual`, `vendors_instruction_manual`, `safety_manual`, `purchase_date`, `po_number`, `grn_number`, `asset_code`, `warehouse_code`, `condition`, `tag_number`, `size`, `weight`, `output`, `plant_registration_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, '1', '1', '1', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 11, NULL, NULL, NULL, NULL, NULL, 1, 343525, 343525, NULL, NULL, '2026-02-03 11:05:46', '2026-02-03 11:05:46', 1);

-- --------------------------------------------------------

--
-- Table structure for table `procurement_evaluation_criteria`
--

CREATE TABLE `procurement_evaluation_criteria` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `max_points` int(11) DEFAULT 10,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `procurement_evaluation_criteria`
--

INSERT INTO `procurement_evaluation_criteria` (`id`, `name`, `description`, `max_points`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Price', 'Evaluation based on quoted price', 40, 1, '2026-06-05 04:33:41', '2026-06-05 04:33:41'),
(2, 'Quality', 'Evaluation based on material quality and specifications', 30, 1, '2026-06-05 04:33:41', '2026-06-05 04:33:41'),
(3, 'Past History', 'Evaluation based on previous interactions and reliability', 20, 1, '2026-06-05 04:33:41', '2026-06-05 04:33:41'),
(4, 'Delivery Time', 'Evaluation based on expected delivery timeframe', 10, 1, '2026-06-05 04:33:41', '2026-06-05 04:33:41');

-- --------------------------------------------------------

--
-- Table structure for table `procurement_requests`
--

CREATE TABLE `procurement_requests` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `pr_number` varchar(50) NOT NULL,
  `pr_date` date NOT NULL,
  `justification` text DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  `approval_status` varchar(50) DEFAULT 'Pending',
  `approved_by` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `procurement_requests`
--

INSERT INTO `procurement_requests` (`id`, `pr_number`, `pr_date`, `justification`, `status`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at`, `approval_status`, `approved_by`) VALUES
(1, 'PRF-2026-00001', '2026-06-01', '', 'RFQ Created', 1, NULL, '2026-06-01 11:34:25', '2026-06-02 03:47:50', NULL, 'Pending', NULL),
(2, 'PRF-2026-00002', '2026-06-02', 'Candy purchase', 'RFQ Created', 1, NULL, '2026-06-02 05:10:13', '2026-06-05 09:54:20', NULL, 'Approved', 343525);

-- --------------------------------------------------------

--
-- Table structure for table `procurement_request_items`
--

CREATE TABLE `procurement_request_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `pr_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `mrf_numbers` text DEFAULT NULL,
  `demand_forecast_numbers` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `procurement_request_items`
--

INSERT INTO `procurement_request_items` (`id`, `pr_id`, `stock_item_id`, `description`, `uom`, `quantity`, `mrf_numbers`, `demand_forecast_numbers`, `created_at`, `updated_at`) VALUES
(1, 1, 2, 'swert', 'kg', 259.00, 'MR-2026-00002', '2026-03', '2026-06-01 11:34:25', '2026-06-01 11:34:25'),
(2, 1, 8, 'Candy', 'Pcs', 11.00, 'MR-2026-00002, MR-2026-00001', '', '2026-06-01 11:34:25', '2026-06-01 11:34:25'),
(3, 2, 8, 'Candy', 'Pcs', 21.00, 'MR-0001, MR-2026-00001, MR-2026-00002', '', '2026-06-02 05:10:13', '2026-06-02 05:10:13');

-- --------------------------------------------------------

--
-- Table structure for table `procurement_rfqs`
--

CREATE TABLE `procurement_rfqs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rfq_number` varchar(50) NOT NULL,
  `rfq_date` date NOT NULL,
  `pr_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `expected_delivery_date` date DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `approval_status` varchar(50) DEFAULT 'Pending',
  `approved_by` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `procurement_rfqs`
--

INSERT INTO `procurement_rfqs` (`id`, `rfq_number`, `rfq_date`, `pr_id`, `status`, `expected_delivery_date`, `created_by`, `updated_by`, `created_at`, `updated_at`, `approval_status`, `approved_by`) VALUES
(1, 'RFQ-2026-00001', '2026-06-02', 1, 'Evaluated', NULL, 1, NULL, '2026-06-02 03:47:50', '2026-06-02 03:48:44', 'Pending', NULL),
(2, 'RFQ-2026-00002', '2026-06-02', 2, 'Draft', NULL, 1, NULL, '2026-06-02 05:11:50', '2026-06-24 11:10:47', 'Approved', 1);

-- --------------------------------------------------------

--
-- Table structure for table `procurement_rfq_evaluations`
--

CREATE TABLE `procurement_rfq_evaluations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rfq_id` bigint(20) UNSIGNED NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `criteria_id` bigint(20) UNSIGNED NOT NULL,
  `points` decimal(5,2) DEFAULT 0.00,
  `remarks` text DEFAULT NULL,
  `evaluated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `procurement_rfq_items`
--

CREATE TABLE `procurement_rfq_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rfq_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `quoted_price` decimal(15,2) DEFAULT 0.00,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `procurement_rfq_items`
--

INSERT INTO `procurement_rfq_items` (`id`, `rfq_id`, `stock_item_id`, `description`, `uom`, `quantity`, `quoted_price`, `remarks`, `created_at`, `updated_at`) VALUES
(1, 1, 2, 'swert', 'kg', 259.00, 0.00, NULL, '2026-06-02 03:47:50', '2026-06-02 03:47:50'),
(2, 1, 8, 'Candy', 'Pcs', 11.00, 0.00, NULL, '2026-06-02 03:47:50', '2026-06-02 03:47:50'),
(3, 2, 8, 'Candy', 'Pcs', 21.00, 0.00, NULL, '2026-06-02 05:11:50', '2026-06-02 05:11:50');

-- --------------------------------------------------------

--
-- Table structure for table `procurement_rfq_selections`
--

CREATE TABLE `procurement_rfq_selections` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rfq_id` bigint(20) UNSIGNED NOT NULL,
  `rfq_item_id` bigint(20) UNSIGNED NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `po_created` tinyint(1) DEFAULT 0,
  `po_id` bigint(20) UNSIGNED DEFAULT NULL,
  `selected_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `procurement_rfq_suppliers`
--

CREATE TABLE `procurement_rfq_suppliers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rfq_id` bigint(20) UNSIGNED NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(50) DEFAULT 'Sent',
  `expected_delivery_date` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `procurement_rfq_suppliers`
--

INSERT INTO `procurement_rfq_suppliers` (`id`, `rfq_id`, `supplier_id`, `status`, `expected_delivery_date`, `created_at`, `updated_at`) VALUES
(1, 2, 1, 'Sent', NULL, '2026-06-24 11:11:06', '2026-06-24 11:11:06'),
(2, 2, 5, 'Sent', NULL, '2026-06-24 11:11:19', '2026-06-24 11:11:19'),
(3, 2, 2, 'Sent', NULL, '2026-06-24 11:11:26', '2026-06-24 11:11:26');

-- --------------------------------------------------------

--
-- Table structure for table `procurement_rfq_supplier_responses`
--

CREATE TABLE `procurement_rfq_supplier_responses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rfq_supplier_id` bigint(20) UNSIGNED NOT NULL,
  `rfq_item_id` bigint(20) UNSIGNED NOT NULL,
  `quoted_price` decimal(15,2) DEFAULT 0.00,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `production_fgrns`
--

CREATE TABLE `production_fgrns` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fgrn_number` varchar(50) NOT NULL,
  `iid_id` bigint(20) UNSIGNED NOT NULL,
  `job_order_id` bigint(20) UNSIGNED NOT NULL,
  `batch_no` varchar(100) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Received',
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_fgrns`
--

INSERT INTO `production_fgrns` (`id`, `fgrn_number`, `iid_id`, `job_order_id`, `batch_no`, `status`, `warehouse_id`, `remarks`, `is_active`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`) VALUES
(1, 'FGRN-0001', 1, 1, '', 'Received', 3, '', 1, NULL, NULL, NULL, '2026-04-08 05:25:55', '2026-04-08 05:25:55');

-- --------------------------------------------------------

--
-- Table structure for table `production_fgrn_items`
--

CREATE TABLE `production_fgrn_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fgrn_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity_produced` decimal(15,2) NOT NULL,
  `serial_no` varchar(100) DEFAULT NULL,
  `lot_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_fgrn_items`
--

INSERT INTO `production_fgrn_items` (`id`, `fgrn_id`, `stock_item_id`, `description`, `uom`, `quantity_produced`, `serial_no`, `lot_no`, `is_active`, `created_at`) VALUES
(1, 1, 2, 'swert', 'kg', 10.00, '', '', 1, '2026-04-08 05:25:55');

-- --------------------------------------------------------

--
-- Table structure for table `production_internal_issues`
--

CREATE TABLE `production_internal_issues` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `iid_number` varchar(50) NOT NULL,
  `mr_id` bigint(20) UNSIGNED NOT NULL,
  `job_order_id` bigint(20) UNSIGNED DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Issued',
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_internal_issues`
--

INSERT INTO `production_internal_issues` (`id`, `iid_number`, `mr_id`, `job_order_id`, `status`, `warehouse_id`, `remarks`, `is_active`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`) VALUES
(1, 'IID-0001', 1, 1, 'Issued', 3, '', 1, NULL, NULL, NULL, '2026-04-08 05:23:32', '2026-04-08 05:23:32'),
(2, 'IID-0002', 1, 1, 'Issued', 3, '', 1, NULL, NULL, NULL, '2026-04-08 05:25:04', '2026-04-08 05:25:04'),
(3, 'IID-0003', 1, 1, 'Issued', 4, '', 1, NULL, NULL, NULL, '2026-04-08 05:25:26', '2026-04-08 05:25:26'),
(4, 'IID-0004', 12, NULL, 'Issued', 3, 'aaaaaaa', 1, NULL, NULL, NULL, '2026-05-11 09:52:08', '2026-05-11 09:52:08');

-- --------------------------------------------------------

--
-- Table structure for table `production_internal_issue_items`
--

CREATE TABLE `production_internal_issue_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `iid_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity_issued` decimal(15,2) NOT NULL,
  `serial_no` varchar(100) DEFAULT NULL,
  `lot_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_internal_issue_items`
--

INSERT INTO `production_internal_issue_items` (`id`, `iid_id`, `stock_item_id`, `description`, `uom`, `quantity_issued`, `serial_no`, `lot_no`, `is_active`, `created_at`) VALUES
(1, 1, 8, 'Candy', 'Pcs', 5.00, '', '', 1, '2026-04-08 05:23:32'),
(2, 2, 8, 'Candy', 'Pcs', 5.00, '', '', 1, '2026-04-08 05:25:04'),
(3, 3, 8, 'Candy', 'Pcs', 5.00, '', '', 1, '2026-04-08 05:25:26'),
(4, 4, 7, 'New stock ', 'Pcs', 5000.00, '111111111111111', '111111111111111', 1, '2026-05-11 09:52:08');

-- --------------------------------------------------------

--
-- Table structure for table `production_job_orders`
--

CREATE TABLE `production_job_orders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `jo_number` varchar(50) NOT NULL,
  `demand_source` enum('Sales Order','Forecast','Manual') DEFAULT 'Manual',
  `reference_no` varchar(100) DEFAULT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  `iid_id` bigint(20) UNSIGNED DEFAULT NULL,
  `mr_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_job_orders`
--

INSERT INTO `production_job_orders` (`id`, `jo_number`, `demand_source`, `reference_no`, `stock_item_id`, `quantity`, `uom`, `status`, `start_date`, `end_date`, `remarks`, `is_active`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`, `iid_id`, `mr_id`) VALUES
(1, 'JO-0001', 'Manual', '', 2, 10.00, 'kg', 'Draft', '2026-04-08', '2026-04-10', '', 1, NULL, NULL, NULL, '2026-04-08 05:22:03', '2026-04-08 05:22:03', NULL, NULL, NULL),
(2, 'JO-0002', 'Sales Order', '19991105', 3, 3.00, '', 'Draft', '2026-01-25', '2027-11-02', '', 1, NULL, NULL, NULL, '2026-04-25 06:06:09', '2026-04-25 06:06:09', NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `production_material_requests`
--

CREATE TABLE `production_material_requests` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `mr_number` varchar(50) NOT NULL,
  `job_order_id` bigint(20) UNSIGNED DEFAULT NULL,
  `status` varchar(50) DEFAULT 'Draft',
  `remarks` text DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_material_requests`
--

INSERT INTO `production_material_requests` (`id`, `mr_number`, `job_order_id`, `status`, `remarks`, `is_active`, `created_by`, `updated_by`, `deleted_by`, `created_at`, `updated_at`, `deleted_at`) VALUES
(1, 'MR-0001', 1, 'Draft', '', 1, NULL, NULL, NULL, '2026-04-08 05:23:01', '2026-04-08 05:23:01', NULL),
(3, 'MR-2026-00001', NULL, 'Draft', 'Approved from Demand Request DREQ-2026-00001', 1, 1, NULL, NULL, '2026-05-07 10:17:31', '2026-05-07 10:17:31', NULL),
(11, 'MR-2026-00002', NULL, 'Draft', 'Approved from Forecast Request FCREQ-2026-00002', 1, 1, NULL, NULL, '2026-05-08 10:44:08', '2026-05-08 10:44:08', NULL),
(12, 'MR-2026-00003', NULL, 'Draft', 'Approved from Forecast Request FCREQ-2026-00001', 1, 1, NULL, NULL, '2026-05-11 09:51:04', '2026-05-11 09:51:04', NULL),
(13, 'MR-2026-00004', NULL, 'Draft', 'Approved from Forecast Request FCREQ-2026-00004', 1, 343525, NULL, NULL, '2026-05-22 04:46:02', '2026-05-22 04:46:02', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `production_material_request_items`
--

CREATE TABLE `production_material_request_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `mr_id` bigint(20) UNSIGNED NOT NULL,
  `stock_item_id` bigint(20) UNSIGNED NOT NULL,
  `description` text DEFAULT NULL,
  `uom` varchar(50) DEFAULT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `issued_quantity` decimal(15,2) DEFAULT 0.00,
  `serial_no` varchar(100) DEFAULT NULL,
  `lot_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `production_material_request_items`
--

INSERT INTO `production_material_request_items` (`id`, `mr_id`, `stock_item_id`, `description`, `uom`, `quantity`, `issued_quantity`, `serial_no`, `lot_no`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 8, 'Candy', 'Pcs', 10.00, 0.00, '', '', 1, '2026-04-08 05:23:01', '2026-04-08 05:23:01'),
(2, 3, 8, 'Candy', 'Pcs', 10.00, 0.00, NULL, NULL, 1, '2026-05-07 10:17:31', '2026-05-07 10:17:31'),
(3, 3, 2, 'swert', 'kg', 100.00, 0.00, NULL, NULL, 1, '2026-05-07 10:17:31', '2026-05-07 10:17:31'),
(7, 11, 2, 'swert', 'kg', 1.00, 0.00, NULL, NULL, 1, '2026-05-08 10:44:08', '2026-05-08 10:44:08'),
(8, 11, 8, 'Candy', 'Pcs', 1.00, 0.00, NULL, NULL, 1, '2026-05-08 10:44:08', '2026-05-08 10:44:08'),
(9, 12, 7, 'New stock ', 'Pcs', 5000.00, 0.00, NULL, NULL, 1, '2026-05-11 09:51:04', '2026-05-11 09:51:04'),
(10, 13, 1, 'the way', '45', 1.00, 0.00, NULL, NULL, 1, '2026-05-22 04:46:02', '2026-05-22 04:46:02');

-- --------------------------------------------------------

--
-- Table structure for table `sections`
--

CREATE TABLE `sections` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `section_number` varchar(100) NOT NULL,
  `department_number` varchar(100) NOT NULL,
  `section_name` varchar(255) NOT NULL,
  `section_description` text DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `section_status` tinyint(1) DEFAULT 1,
  `deleted_by` bigint(20) DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `sections`
--

INSERT INTO `sections` (`id`, `section_number`, `department_number`, `section_name`, `section_description`, `remark`, `created_by`, `updated_by`, `section_status`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, '1', '11', '11', '1', '1', NULL, NULL, 1, NULL, NULL, '2026-01-09 10:31:56', '2026-01-09 10:32:40', 1);

-- --------------------------------------------------------

--
-- Table structure for table `special_discounts`
--

CREATE TABLE `special_discounts` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `customer_id` bigint(20) UNSIGNED DEFAULT NULL,
  `invoice_id` bigint(20) UNSIGNED DEFAULT NULL,
  `discount_date` date NOT NULL,
  `amount` decimal(15,2) NOT NULL,
  `reason` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `special_discounts`
--

INSERT INTO `special_discounts` (`id`, `customer_id`, `invoice_id`, `discount_date`, `amount`, `reason`, `created_at`, `created_by`, `updated_at`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`) VALUES
(1, 16, 0, '2026-01-26', 50000.00, 'janu', '2026-01-26 09:51:25', NULL, '2026-01-26 09:51:25', NULL, NULL, NULL, 1);

-- --------------------------------------------------------

--
-- Table structure for table `srm2_catalog_settings`
--

CREATE TABLE `srm2_catalog_settings` (
  `id` int(11) NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `is_visible` tinyint(1) DEFAULT 1,
  `show_qty` tinyint(1) DEFAULT 1,
  `override_qty_default` decimal(15,2) DEFAULT NULL,
  `display_order` int(11) DEFAULT 999,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `srm2_catalog_settings`
--

INSERT INTO `srm2_catalog_settings` (`id`, `item_id`, `is_visible`, `show_qty`, `override_qty_default`, `display_order`, `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`) VALUES
(1, 8, 1, 1, NULL, 999, '2026-04-28 05:23:38', '2026-04-28 05:23:53', 1, 1, NULL),
(4, 7, 1, 1, NULL, 999, '2026-04-28 05:23:57', '2026-04-28 05:23:57', 1, 1, NULL),
(5, 6, 1, 1, NULL, 999, '2026-04-28 05:24:03', '2026-04-28 05:24:03', 1, 1, NULL),
(6, 5, 1, 1, NULL, 999, '2026-04-28 05:24:03', '2026-04-28 05:24:03', 1, 1, NULL),
(7, 4, 1, 1, NULL, 999, '2026-04-28 05:24:05', '2026-04-28 05:24:05', 1, 1, NULL),
(8, 3, 1, 1, NULL, 999, '2026-04-28 05:24:06', '2026-04-28 05:24:06', 1, 1, NULL),
(9, 2, 1, 1, NULL, 999, '2026-04-28 05:24:06', '2026-04-28 05:24:06', 1, 1, NULL),
(10, 1, 1, 1, NULL, 999, '2026-04-28 05:24:07', '2026-04-28 05:24:07', 1, 1, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `srm2_purchase_orders`
--

CREATE TABLE `srm2_purchase_orders` (
  `id` int(11) NOT NULL,
  `po_number` varchar(50) NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `order_date` date NOT NULL,
  `expected_date` date DEFAULT NULL,
  `status` enum('Draft','Sent','Approved','Received','Cancelled') DEFAULT 'Draft',
  `total_amount` decimal(15,2) DEFAULT 0.00,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `srm2_purchase_orders`
--

INSERT INTO `srm2_purchase_orders` (`id`, `po_number`, `supplier_id`, `order_date`, `expected_date`, `status`, `total_amount`, `notes`, `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`) VALUES
(1, 'PO-2026-00001', 5, '2026-04-28', NULL, 'Draft', 210.00, 'Converted from SRM Request SR-2026-00002', '2026-04-28 05:41:33', '2026-04-28 05:41:33', 1, NULL, NULL),
(2, 'PO-2026-00002', 5, '2026-04-28', '2026-04-28', 'Received', 123345.00, 'Urgent Order', '2026-04-28 06:16:47', '2026-04-28 06:19:36', 1, NULL, NULL),
(3, 'PO-2026-00003', 5, '2026-04-28', '2026-04-28', 'Received', 1003.00, '', '2026-04-28 11:19:26', '2026-04-28 11:20:05', 1, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `srm2_purchase_order_items`
--

CREATE TABLE `srm2_purchase_order_items` (
  `id` int(11) NOT NULL,
  `po_id` int(11) NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `received_qty` decimal(15,2) DEFAULT 0.00,
  `unit_price` decimal(15,2) NOT NULL,
  `total_price` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `srm2_purchase_order_items`
--

INSERT INTO `srm2_purchase_order_items` (`id`, `po_id`, `item_id`, `quantity`, `received_qty`, `unit_price`, `total_price`) VALUES
(1, 1, 6, 6.00, 0.00, 5.00, 30.00),
(2, 1, 5, 18.00, 0.00, 10.00, 180.00),
(3, 2, 2, 1.00, 0.00, 122345.00, 122345.00),
(4, 2, 8, 1.00, 0.00, 1000.00, 1000.00),
(5, 3, 8, 1.00, 0.00, 1000.00, 1000.00),
(6, 3, 1, 1.00, 0.00, 3.00, 3.00);

-- --------------------------------------------------------

--
-- Table structure for table `srm2_requests`
--

CREATE TABLE `srm2_requests` (
  `id` int(11) NOT NULL,
  `request_number` varchar(50) NOT NULL,
  `supplier_id` bigint(20) UNSIGNED DEFAULT NULL,
  `status` enum('Pending','Approved','Rejected','Converted') DEFAULT 'Pending',
  `total_amount` decimal(15,2) DEFAULT 0.00,
  `notes` text DEFAULT NULL,
  `po_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `srm2_requests`
--

INSERT INTO `srm2_requests` (`id`, `request_number`, `supplier_id`, `status`, `total_amount`, `notes`, `po_id`, `created_at`, `updated_at`, `created_by`, `updated_by`, `deleted_at`) VALUES
(1, 'SR-2026-00001', 8, 'Pending', 0.06, '', NULL, '2026-04-28 05:31:36', '2026-04-28 05:31:36', 343536, NULL, NULL),
(2, 'SR-2026-00002', 5, 'Converted', 210.00, '', 1, '2026-04-28 05:41:10', '2026-04-28 05:41:33', 343533, NULL, NULL),
(6, 'SR-2026-00003', NULL, 'Pending', 0.00, 'Approved from Forecast Request FCREQ-2026-00003. Justification: aaaaaaaaaa', NULL, '2026-05-11 09:51:01', '2026-05-11 09:51:01', 1, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `srm2_request_items`
--

CREATE TABLE `srm2_request_items` (
  `id` int(11) NOT NULL,
  `request_id` int(11) NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `total_price` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `srm2_request_items`
--

INSERT INTO `srm2_request_items` (`id`, `request_id`, `item_id`, `quantity`, `unit_price`, `total_price`) VALUES
(1, 1, 8, 0.00, 50.00, 0.06),
(2, 2, 6, 6.00, 5.00, 30.00),
(3, 2, 5, 18.00, 10.00, 180.00),
(7, 6, 2, 1.00, 0.00, 0.00),
(8, 6, 8, 1.00, 0.00, 0.00),
(9, 6, 6, 1.00, 0.00, 0.00);

-- --------------------------------------------------------

--
-- Table structure for table `srm_catalog_settings`
--

CREATE TABLE `srm_catalog_settings` (
  `id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `srm_requests`
--

CREATE TABLE `srm_requests` (
  `id` int(11) NOT NULL,
  `request_number` varchar(50) NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `status` enum('Pending','Approved','Rejected','Converted') DEFAULT 'Pending',
  `total_amount` decimal(15,2) DEFAULT 0.00,
  `notes` text DEFAULT NULL,
  `po_id` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `stock_adjustments`
--

CREATE TABLE `stock_adjustments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `adjustment_number` varchar(50) NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `reason_code` varchar(50) NOT NULL,
  `status` tinyint(4) DEFAULT 1 COMMENT '1: Draft, 2: Approved, 3: Posted',
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `approved_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_adjustments`
--

INSERT INTO `stock_adjustments` (`id`, `adjustment_number`, `warehouse_id`, `reason_code`, `status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`, `approved_by`, `created_at`, `updated_at`) VALUES
(1, 'ADJ-000001', 1, '', 2, 343525, NULL, NULL, NULL, 1, 343525, '2026-03-09 04:56:41', '2026-03-09 04:56:41'),
(2, 'ADJ-000002', 1, 'sss', 2, 343525, NULL, NULL, NULL, 1, 343525, '2026-03-09 04:57:06', '2026-03-09 04:57:06');

-- --------------------------------------------------------

--
-- Table structure for table `stock_adjustment_items`
--

CREATE TABLE `stock_adjustment_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `adjustment_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL COMMENT 'Positive to add, Negative to remove',
  `uom` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_adjustment_items`
--

INSERT INTO `stock_adjustment_items` (`id`, `adjustment_id`, `item_id`, `quantity`, `uom`) VALUES
(1, 1, 1, 1.00, '45'),
(2, 1, 1, 1.00, '45'),
(3, 2, 2, 1.00, 'kg');

-- --------------------------------------------------------

--
-- Table structure for table `stock_balances`
--

CREATE TABLE `stock_balances` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `location_id` bigint(20) UNSIGNED DEFAULT NULL,
  `lot_number` varchar(100) DEFAULT NULL,
  `batch_number` varchar(100) DEFAULT NULL,
  `serial_number` varchar(100) DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `qty_on_hand` decimal(15,2) NOT NULL DEFAULT 0.00,
  `qty_reserved` decimal(15,2) NOT NULL DEFAULT 0.00,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_balances`
--

INSERT INTO `stock_balances` (`id`, `item_id`, `warehouse_id`, `location_id`, `lot_number`, `batch_number`, `serial_number`, `expiry_date`, `qty_on_hand`, `qty_reserved`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 1, NULL, NULL, NULL, NULL, NULL, 12.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-02-20 05:59:04', '2026-04-20 11:25:00'),
(2, 2, 1, NULL, NULL, NULL, NULL, NULL, 4.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-02-20 06:03:41', '2026-04-21 11:16:57'),
(3, 4, 1, NULL, NULL, NULL, NULL, NULL, 0.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-03-21 06:00:18', '2026-03-21 06:19:18'),
(4, 5, 1, NULL, NULL, NULL, NULL, NULL, 11.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-03-21 06:36:52', '2026-03-21 06:36:52'),
(5, 8, 1, NULL, NULL, NULL, NULL, NULL, 0.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-03-25 06:10:05', '2026-04-08 03:54:34'),
(6, 4, 3, NULL, NULL, NULL, NULL, NULL, -25.00, 2.00, NULL, NULL, NULL, NULL, 1, '2026-03-25 06:25:27', '2026-04-09 04:46:04'),
(7, 1, 3, NULL, NULL, NULL, NULL, NULL, 988.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-06 05:26:59', '2026-05-21 09:09:13'),
(8, 1, 2, NULL, NULL, NULL, NULL, NULL, 99.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-06 07:02:46', '2026-04-09 08:13:06'),
(9, 5, 3, NULL, NULL, NULL, NULL, NULL, 7.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-07 09:26:32', '2026-04-07 09:26:32'),
(10, 7, 3, NULL, NULL, NULL, NULL, NULL, 0.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-07 09:26:32', '2026-04-20 11:27:05'),
(11, 1, 1, NULL, NULL, NULL, NULL, NULL, 10.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-07 09:42:14', '2026-04-07 09:42:14'),
(12, 3, 3, NULL, NULL, NULL, NULL, NULL, 199998.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-07 10:15:26', '2026-04-07 10:39:34'),
(13, 2, 3, NULL, NULL, NULL, NULL, NULL, 199988.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-07 10:21:36', '2026-04-09 04:46:35'),
(14, 2, 3, NULL, NULL, NULL, NULL, NULL, 10.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-08 05:25:55', '2026-04-08 05:25:55'),
(15, 2, 3, NULL, NULL, NULL, NULL, NULL, 1.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-28 06:19:36', '2026-04-28 06:19:36'),
(16, 8, 3, NULL, NULL, NULL, NULL, NULL, 2.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-28 06:19:36', '2026-05-21 09:09:13'),
(17, 8, 3, NULL, NULL, NULL, NULL, NULL, 1.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-28 11:20:05', '2026-04-28 11:20:05'),
(18, 1, 3, NULL, NULL, NULL, NULL, NULL, 1.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-04-28 11:20:05', '2026-04-28 11:20:05'),
(19, 7, 3, NULL, '111111111111111', NULL, NULL, NULL, 1000.00, 0.00, NULL, NULL, NULL, NULL, 1, '2026-05-11 09:54:46', '2026-05-11 09:54:46');

-- --------------------------------------------------------

--
-- Table structure for table `stock_items`
--

CREATE TABLE `stock_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `stock_number` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `cost_price` decimal(12,2) DEFAULT NULL,
  `barcode` varchar(100) DEFAULT NULL,
  `keyword` varchar(255) DEFAULT NULL,
  `group_name` varchar(100) DEFAULT NULL,
  `class_name` varchar(100) DEFAULT NULL,
  `group` varchar(100) DEFAULT NULL,
  `class` varchar(100) DEFAULT NULL,
  `serial_number` varchar(100) DEFAULT NULL,
  `part_number` varchar(100) DEFAULT NULL,
  `model` varchar(100) DEFAULT NULL,
  `make` varchar(100) DEFAULT NULL,
  `minimum_qty` int(11) DEFAULT 0,
  `maximum_qty` int(11) DEFAULT 0,
  `re_order_level` int(11) DEFAULT 0,
  `substitute_stock_number` varchar(100) DEFAULT NULL,
  `enduser` bigint(20) DEFAULT NULL,
  `created_by` bigint(20) DEFAULT NULL,
  `verified_by` bigint(20) DEFAULT NULL,
  `approved_by` bigint(20) DEFAULT NULL,
  `updated_by` bigint(20) DEFAULT NULL,
  `stock_item_grade` varchar(50) DEFAULT NULL,
  `stock_item_chem_c` varchar(50) DEFAULT NULL,
  `stock_item_chem_mn` varchar(50) DEFAULT NULL,
  `stock_item_mech_ys` varchar(50) DEFAULT NULL,
  `stock_item_mech_ts` varchar(50) DEFAULT NULL,
  `stock_item_mech_el` varchar(50) DEFAULT NULL,
  `stock_item_physical_weight` decimal(10,2) DEFAULT NULL,
  `stock_item_physical_width` varchar(50) DEFAULT NULL,
  `stock_item_physical_thickness` varchar(50) DEFAULT NULL,
  `stock_item_date_of_mfr` date DEFAULT NULL,
  `stock_item_date_of_expiry` date DEFAULT NULL,
  `stock_item_special_ins` text DEFAULT NULL,
  `stock_item_storage_method` varchar(255) DEFAULT NULL,
  `stock_item_handling_method` varchar(255) DEFAULT NULL,
  `stock_item_inspection_required` tinyint(1) DEFAULT 0,
  `deleted_by` bigint(20) DEFAULT NULL,
  `stock_items_status` tinyint(1) DEFAULT 1,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_items`
--

INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, 'one way', 'the way', '45', 3.00, 'mnbvbj', 'jgjhch', NULL, NULL, 'ngkhgh', 'bmbhjvb', 'kjhjbulh', 'nmvbh', 'kjblj', 'jhvjlv', 6, 5, 10, 'bhigk', 2, NULL, NULL, NULL, 1, 'fine', 'hhh', 'jyhjjhhjh', 'b', 'hhh', 'jjhh', 56.00, '4555', 'hhhh', '2026-01-27', '2027-10-05', 'jjjjh', 'bbbbbb', 'hhhhhh', 1, NULL, 1, NULL, '2026-01-07 05:34:53', '2026-03-21 05:59:52', 1),
(2, '100', 'swert', 'kg', 122345.00, 'sw3476', 'ss', NULL, NULL, 'we', 'd', '222', 'de33', 'swer', 'ger', 10, 98, 100, '221', 11, NULL, NULL, NULL, NULL, '222', '22', '222', '222', '222', '222', 2222.00, '222', '2222', '2026-01-09', '2026-01-09', 'sedrg', 'dertt', 'gtgr', 1, NULL, 1, NULL, '2026-01-09 04:20:22', '2026-01-09 04:20:22', 1),
(3, 'TEST-CRM-001', 'CRM Test Item', NULL, 100.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-02-20 04:28:45', '2026-02-20 04:28:45', 1),
(4, 'Steel ', 'Best one', 'Kg', 20.00, '11', '11', NULL, NULL, '11', '11', '12345', '123', 'idel', '11', 100, 1100, 100, '100', NULL, 343525, NULL, NULL, 343525, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-03-09 04:29:15', '2026-03-09 04:29:15', 1),
(5, '4444', 'special', 'Grams', 50.00, 'nnnn', 'spl', NULL, NULL, 'kkkj', 'classified', '123none', '456', 'new', 'srilanka', 45, 100, 11, '545', 2, 1, NULL, NULL, 1, 'super', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-03-09 04:36:05', '2026-03-09 04:36:05', 1),
(6, 'Steel ', 'Best one', 'Nos', 20.00, '11', '11', NULL, NULL, '11', '11', '12345', '123', 'idel', '11', 100, 1100, 100, '100', NULL, 343525, NULL, NULL, 343525, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-03-13 09:29:16', '2026-03-13 09:29:16', 1),
(7, '001', 'New stock ', 'Pcs', 1000.00, '11111', '1111', NULL, NULL, '1111', '1111', '1111', NULL, NULL, NULL, 0, 0, 0, NULL, NULL, 343525, NULL, NULL, 343525, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, NULL, 1, NULL, '2026-03-21 06:13:10', '2026-03-21 06:13:10', 1),
(8, '123', 'Candy', 'Pcs', 1000.00, '11111', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, 343525, NULL, NULL, 343525, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, NULL, 1, NULL, '2026-03-25 06:08:53', '2026-03-25 06:08:53', 1),
(9, 'CL07062', 'GI Coil, 0.7 MM x 62 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(10, 'CL07099', 'GI Coil, 0.7 MM x 99 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(11, 'CL09103', 'GI Coil, 0.9 MM x 103 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(12, 'CL09104', 'GI Coil, 0.9 MM x 104 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(13, 'CL09149', 'GI Coil, 0.9 MM x 149 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(14, 'CL09074', 'GI Coil, 0.9 MM x 74 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(15, 'CL20103', 'GI Coil, 2.0 MM x 103 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(16, 'CL09099', 'GI Coil, 0.9 MM x 99 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(17, 'CL20132', 'GI Coil, 2.0 MM x 132 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(18, 'CL20147', 'GI Coil, 2.0 MM x 147 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(19, 'CL20187', 'GI Coil, 2.0 MM x 187 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(20, 'CL20196', 'GI Coil, 2.0 MM x 196 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(21, 'CL20197', 'GI Coil, 2.0 MM x 197 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(22, 'CL20223', 'GI Coil, 2.0 MM x 223 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(23, 'CL20277', 'GI Coil, 2.0 MM x 277 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(24, 'CL10074', 'GI Coil, 1.0 MM x 74 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(25, 'CL20296', 'GI Coil, 2.0 MM x 296 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(26, 'CL10078', 'GI Coil, 1.0 MM x 78 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(27, 'CL20073', 'GI Coil, 2.0 MM x 73 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(28, 'CL20077', 'GI Coil, 2.0 MM x 77 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(29, 'CL20096', 'GI Coil, 2.0 MM x 96 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(30, 'CL20097', 'GI Coil, 2.0 MM x 97 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(31, 'CL10098', 'GI Coil, 1.0 MM x 98 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(32, 'CL23147', 'GI Coil, 2.3 MM x 147 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(33, 'CL28148', 'GI Coil, 2.8 MM x 148 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(34, 'CL28195', 'GI Coil, 2.8 MM x 195 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(35, 'CL11148', 'GI Coil, 1.1 MM x 148 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(36, 'CL30101', 'GI Coil, 3.0 MM x 101 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(37, 'CL30147', 'GI Coil, 3.0 MM x 147 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(38, 'CL30196', 'GI Coil, 3.0 MM x 196 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(39, 'CL30296', 'GI Coil, 3.0 MM x 296 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(40, 'CL11074', 'GI Coil, 1.1 MM x 74 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(41, 'CL11098', 'GI Coil, 1.1 MM x 98 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(42, 'CL12118', 'GI Coil, 1.2 MM x 118 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(43, 'CL12148', 'GI Coil, 1.2 MM x 148 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(44, 'CL12198', 'GI Coil, 1.2 MM x 198 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(45, 'CL12224', 'GI Coil, 1.2 MM x 224 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(46, 'CL12225', 'GI Coil, 1.2 MM x 225 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(47, 'CL12297', 'GI Coil, 1.2 MM x 297 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(48, 'CL12062', 'GI Coil, 1.2 MM x 62 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(49, 'CL12074', 'GI Coil, 1.2 MM x 74 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(50, 'CL12078', 'GI Coil, 1.2 MM x 78 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(51, 'CL12098', 'GI Coil, 1.2 MM x 98 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(52, 'CL14103', 'GI Coil, 1.4 MM x 103 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(53, 'CL14104', 'GI Coil, 1.4 MM x 104 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(54, 'CL14147', 'GI Coil, 1.4 MM x 147 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(55, 'CL14224', 'GI Coil, 1.4 MM x 224 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(56, 'CL14061', 'GI Coil, 1.4 MM x 61 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(57, 'HR28196', 'HR Coil, 2.8 MM x 196 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(58, 'CL14073', 'GI Coil, 1.4 MM x 73 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(59, 'CL14097', 'GI Coil, 1.4 MM x 97 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(60, 'CL16103', 'GI Coil, 1.6 MM x 103 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(61, 'CL16147', 'GI Coil, 1.6 MM x 147 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(62, 'CL16149', 'GI Coil, 1.6 MM x 149 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(63, 'CL16197', 'GI Coil, 1.6 MM x 197 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(64, 'CL16224', 'GI Coil, 1.6 MM x 224 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(65, 'CL16063', 'GI Coil, 1.6 MM x 63 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(66, 'CL16065', 'GI Coil, 1.6 MM x 65 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(67, 'CL16073', 'GI Coil, 1.6 MM x 73 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(68, 'CL16077', 'GI Coil, 1.6 MM x 77 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(69, 'CL16078', 'GI Coil, 1.6 MM x 78 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(70, 'CL16096', 'GI Coil, 1.6 MM x 96 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(71, 'CL16097', 'GI Coil, 1.6 MM x 97 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(72, 'CL16293', 'GI Coil, 1.6mm x 293mm', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(73, 'CL16117', 'GI Coil, 1.6 MM X 117 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(74, 'CL10062', 'GI Coil, 1.0 MM X 62 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(75, 'CL28102', 'GI Coil, 2.8MM X 102 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(76, 'CL07149', 'GI Coil, 0.7 MM X 149 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(77, 'CL30102', 'GI Coil, 3.0 MM X 102 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(78, 'CL14297', 'GI Coil, 1.4 MM x 297 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(79, 'CL12149', 'GI Coil, 1.2 MM x 149 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(80, 'CL12104', 'GI Coil, 1.2 MM X 104 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(81, 'CL16296', 'GI Coil, 1.6 MM X 296 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(82, 'CL07074', 'GI Coil, 0.7 MM X 74 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(83, 'CL30146', 'GI Coil, 3.0 MM X 146 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(84, 'CL10104', 'GI Coil, 1.0MM x 104MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(85, 'CL14197', 'GI Coil, 1.4 MM x 197 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(86, 'CL09075', 'GI Coil, 0.9 MM x 75 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(87, 'CL16132', 'GI Coil, 1.6 MM x 132 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(88, 'CL12097', 'GI Coil, 1.2 MM x 97 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(89, 'CL30295', 'GI Coil, 3.0 MM x 295 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(90, 'CL28186', 'GI Coil, 2.8 MM x 186 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(91, 'CL28130', 'GI Coil, 2.8 MM x 130 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(92, 'CL18103', 'GI Coil, 1.8 MM X 103 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(93, 'CL14117', 'GI Coil, 1.4 MM x 117 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(94, 'CL12047', 'GI Coil, 1.2 MM x 47 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(95, 'CL23223', 'GI Coil, 2.3 MM x 223 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(96, 'CL30195', 'GI Coil, 3.0 MM x 195 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(97, 'CL23224', 'GI Coil, 2.3 MM x 224 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(98, 'CL20117', 'GI Coil, 2.0 MM x 117 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(99, 'CL12197', 'GI Coil, 1.2 MM x 197 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(100, 'LPF4220', 'GI Lip Channel, 4 x 2 x 2 MM (Feet) (S Loc)', 'Feet', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(101, 'CL23149', 'GI Coil, 2.3 MM x 149 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(102, 'CL20149', 'GI Coil, 2.0 MM x 149 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(103, 'CL09062', 'GI Coil, 0.9 MM x 62 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(104, 'CL10075', 'GI Coil, 1.0 MM x 75 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(105, 'CL23187', 'GI Coil, 2.3 MM X 187 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(106, 'CL12117', 'GI Coil, 1.2 MM x 117 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(107, 'CL28146', 'GI Coil, 2.8 MM x 146 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(108, 'CL20116', 'GI Coil, 2.0 MM x 116 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(109, 'CL30276', 'GI Coil, 3.0 MM x 276 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(110, 'CL30096', 'GI Coil, 3.0 MM x 96 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(111, 'CL28276', 'GI Coil, 2.8 MM x 276 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(112, 'CL28096', 'GI Coil, 2.8 MM x 96 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(113, 'CL16196', 'GI Coil, 1.6 MM x 196 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(114, 'CL14223', 'GI Coil, 1.4 MM x 223 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(115, 'CL20146', 'GI Coil, 2.0 MM x 146 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(116, 'CL16064', 'GI Coil, 1.6 MM x 64 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(117, 'CL18065', 'GI Coil, 1.8 x 65 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(118, 'CL16223', 'GI Coil, 1.6 MM x 223 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(119, 'CL18076', 'GI Coil, 1.8 MM x 76 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(120, 'CL20236', 'GI Coil, 2.0 MM x 236 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(121, 'CL28235', 'GI Coil, 2.8 MM x 235 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(122, 'CL28131', 'GI Coil, 2.8 MM x 131 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(123, 'CL28222', 'GI Coil, 2.8 MM x 222 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(124, 'CL12046', 'GI Coil, 1.2 MM x 46 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(125, 'CL20076', 'GI Coil, 2.0 MM x 76 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(126, 'CL09063', 'GI Coil, 0.9 MM x 63 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(127, 'CL16076', 'GI Coil, 1.6 MM x 76 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(128, 'CL28296', 'GI Coil, 2.8 MM x 296 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(129, 'CL20235', 'GI Coil, 2.0 MM x 235 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(130, 'CL28185', 'GI Coil, 2.8MM x 185MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(131, 'CL30235', 'GI Coil, 3.0 MM x 235 MM', 'Kg', 1000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(132, 'GS26001', 'Air Filter, 9.61.0300001', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(133, 'GS26002', 'Air Filter, A1126', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(134, 'GS26003', 'Air Filter, A7939', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(135, 'MS26004', 'Air Filter, P5104005', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(136, 'GS26005', 'Air Filter, SFA8889', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(137, 'GM00504', 'Allen Bolt, 5 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(138, 'GM00530', 'Allen Bolt, 5 x 150 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(139, 'GM00602', 'Allen Bolt, 6 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(140, 'GM00604', 'Allen Bolt, 6 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(141, 'GM01004', 'Allen Bolt, 10 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(142, 'GM01007', 'Allen Bolt, 10 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(143, 'GM01008', 'Allen Bolt, 10 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(144, 'GM01012', 'Allen Bolt, 10 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(145, 'GM01220', 'Allen Bolt, 12 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(146, 'GM01606', 'Allen Bolt, 16 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(147, 'GM01615', 'Allen Bolt, 16 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(148, 'GM01809', 'Allen Bolt, 18 x 45 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(149, 'GM02010', 'Allen Bolt, 20 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(150, 'GMA0816', 'Allen Bolt, 8 x 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(151, 'MM00405', 'Allen Bolt, 4 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(152, 'MM00406', 'Allen Bolt, 4 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(153, 'MM00408', 'Allen Bolt, 4 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(154, 'MM00410', 'Allen Bolt, 4 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(155, 'MM00505', 'Allen Bolt, 5 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(156, 'MM00506', 'Allen Bolt, 5 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1);
INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(157, 'MM00508', 'Allen Bolt, 5 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(158, 'MM00510', 'Allen Bolt, 5 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(159, 'MM00605', 'Allen Bolt, 6 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(160, 'MM00606', 'Allen Bolt, 6 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(161, 'MM00607', 'Allen Bolt, 6 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(162, 'MM00608', 'Allen Bolt, 6 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(163, 'MM00610', 'Allen Bolt, 6 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(164, 'MM00615', 'Allen Bolt, 6 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(165, 'MM00805', 'Allen Bolt, 8 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(166, 'MM00807', 'Allen Bolt, 8 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(167, 'MM00808', 'Allen Bolt, 8 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(168, 'MM00809', 'Allen Bolt, 8 x 45 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(169, 'MM00810', 'Allen Bolt, 8 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(170, 'MM01005', 'Allen Bolt, 10 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(171, 'MM01006', 'Allen Bolt, 10 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(172, 'MM01015', 'Allen Bolt, 10 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(173, 'MM01022', 'Allen Bolt, 10 x 110 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(174, 'MM01206', 'Allen Bolt, 12 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(175, 'MM01207', 'Allen Bolt, 12 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(176, 'MM01215', 'Allen Bolt, 12 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(177, 'MM01216', 'Allen Bolt, 12 x 80 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(178, 'MM01405', 'Allen Bolt, 14 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(179, 'MM01406', 'Allen Bolt, 14 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(180, 'MM01408', 'Allen Bolt, 14 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(181, 'MM01608', 'Allen Bolt, 16 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(182, 'ME95000', 'Argon Flow Regulator', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(183, 'ME42000', 'Auto Wire', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(184, 'GE27002', 'Battery, AA', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(185, 'GE27106', 'Battery, 6V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(186, 'MS23001', 'Bearing, 10220', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(187, 'GS23002', 'Bearing, 16002', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(188, 'GS23003', 'Bearing, 22207', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(189, 'GS23004', 'Bearing, 22208', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(190, 'MS23005', 'Bearing, 22209', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(191, 'MS23006', 'Bearing, 22213', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(192, 'MS23007', 'Bearing, 22214', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(193, 'MS23008', 'Bearing, 22217', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(194, 'GS23009', 'Bearing, 30203', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(195, 'GS23010', 'Bearing, 30302', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(196, 'MS23011', 'Bearing, 32007', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(197, 'GS23012', 'Bearing, 32008', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(198, 'MS23013', 'Bearing, 32208', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(199, 'MS23014', 'Bearing, 32209', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(200, 'MS23015', 'Bearing, 32211', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(201, 'MS23016', 'Bearing, 32213', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(202, 'MS23017', 'Bearing, 32222', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(203, 'MS23018', 'Bearing, 33213', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(204, 'MS23019', 'Bearing, 51106', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(205, 'MS23020', 'Bearing, 51108', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(206, 'MS23021', 'Bearing, 51109', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(207, 'MS23022', 'Bearing, 51110', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(208, 'MS23023', 'Bearing, 6003, BLMA', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(209, 'MS23024', 'Bearing, 6004', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(210, 'MS23025', 'Bearing, 6005', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(211, 'MS23026', 'Bearing, 6006', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(212, 'MS23027', 'Bearing, 6007', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(213, 'GS23028', 'Bearing, 6008', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(214, 'MS23029', 'Bearing, 6009', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(215, 'MS23030', 'Bearing, 6014', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(216, 'GS23031', 'Bearing, 607', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(217, 'GS23032', 'Bearing, 6200', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(218, 'GS23033', 'Bearing, 6204', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(219, 'MS23034', 'Bearing, 6205', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(220, 'MS23035', 'Bearing, 6206', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(221, 'MS23036', 'Bearing, 6207', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(222, 'MS23037', 'Bearing, 6208', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(223, 'GS23038', 'Bearing, 6209', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(224, 'MS23039', 'Bearing, 6210', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(225, 'GS23040', 'Bearing, 626 ZZ', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(226, 'GS23041', 'Bearing, 629', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(227, 'GS23042', 'Bearing, 6300', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(228, 'MS23043', 'Bearing, 6305', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(229, 'MS23044', 'Bearing, 6306', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(230, 'MS23045', 'Bearing, 6308', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(231, 'MS23046', 'Bearing, 6309', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(232, 'MS23047', 'Bearing, 6310 2Z', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(233, 'MS23048', 'Bearing, 6312', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(234, 'MS23049', 'Bearing, 6313', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(235, 'MS23050', 'Bearing, 6317', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(236, 'MS23051', 'Bearing, 6800 ZZ', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(237, 'GS23052', 'Bearing, 6804', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(238, 'GS23055', 'Bearing, HR30203J', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(239, 'GS23056', 'Bearing, LM20UU', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(240, 'MS23057', 'Bearing, NU 209', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(241, 'MS23058', 'Bearing, NU 213', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(242, 'MS23059', 'Bearing, NU 214', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(243, 'MS23060', 'Bearing, SDE25YUU', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(244, 'GS23061', 'Bearing, UC 209', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(245, 'GS23062', 'Bearing, UC 210', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(246, 'GS23063', 'Bearing, UC 307', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(247, 'MS23064', 'Bearing, UCP 205', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(248, 'MS23065', 'Bearing, UCP 206', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(249, 'MS23066', 'Bearing, UCP 207', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(250, 'GS23067', 'Bearing, UFC 205', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(251, 'MM10402', 'Bolt and Nut, 4 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(252, 'MM10404', 'Bolt and Nut, 4 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(253, 'MM10406', 'Bolt and Nut, 4 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(254, 'MM10407', 'Bolt and Nut, 4 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(255, 'MM10412', 'Bolt and Nut, 4 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(256, 'MM10504', 'Bolt and Nut, 5 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(257, 'GM10505', 'Bolt and Nut, 5 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(258, 'MM10506', 'Bolt and Nut, 5 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(259, 'GM10507', 'Bolt and Nut, 5 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(260, 'MM10509', 'Bolt and Nut, 5 x 45 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(261, 'MM10510', 'Bolt and Nut, 5 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(262, 'MM10512', 'Bolt and Nut, 5 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(263, 'GM10602', 'Bolt and Nut, 6 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(264, 'MM10603', 'Bolt and Nut, 6 x 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(265, 'MM10604', 'Bolt and Nut, 6 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(266, 'MM10605', 'Bolt and Nut, 6 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(267, 'MM10606', 'Bolt and Nut, 6 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(268, 'MM10608', 'Bolt and Nut, 6 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(269, 'MM10610', 'Bolt and Nut, 6 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(270, 'MM10612', 'Bolt and Nut, 6 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(271, 'MM10615', 'Bolt and Nut, 6 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(272, 'MM10803', 'Bolt and Nut, 8 x 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(273, 'MM10804', 'Bolt and Nut, 8 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(274, 'GM10805', 'Bolt and Nut, 8 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(275, 'MM10806', 'Bolt and Nut, 8 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(276, 'MM10807', 'Bolt and Nut, 8 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(277, 'MM10808', 'Bolt and Nut, 8 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(278, 'MM10810', 'Bolt and Nut, 8 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(279, 'MM10812', 'Bolt and Nut, 8 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(280, 'MM10815', 'Bolt and Nut, 8 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(281, 'MM11004', 'Bolt and Nut, 10 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(282, 'MM11005', 'Bolt and Nut, 10 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(283, 'MM11006', 'Bolt and Nut, 10 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(284, 'MM11007', 'Bolt and Nut, 10 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(285, 'MM11008', 'Bolt and Nut, 10 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(286, 'MM11010', 'Bolt and Nut, 10 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(287, 'MM11012', 'Bolt and Nut, 10 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(288, 'MM11015', 'Bolt and Nut, 10 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(289, 'GM11018', 'Bolt and Nut, 10 x 90 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(290, 'MM11204', 'Bolt and Nut, 12 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(291, 'MM11205', 'Bolt and Nut, 12 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(292, 'MM11206', 'Bolt and Nut, 12 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(293, 'MM11207', 'Bolt and Nut, 12 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(294, 'MM11208', 'Bolt and Nut, 12 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(295, 'MM11210', 'Bolt and Nut, 12 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(296, 'MM11212', 'Bolt and Nut, 12 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(297, 'MM11215', 'Bolt and Nut, 12 x 75 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(298, 'MM11220', 'Bolt and Nut, 12 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(299, 'MM11406', 'Bolt and Nut, 14 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(300, 'MM11408', 'Bolt and Nut, 14 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(301, 'MM11410', 'Bolt and Nut, 14 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(302, 'MM11412', 'Bolt and Nut, 14 x 60 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(303, 'MM11416', 'Bolt and Nut, 14 x 80 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(304, 'MM11606', 'Bolt and Nut, 16 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(305, 'MM11608', 'Bolt and Nut, 16 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(306, 'MM11610', 'Bolt and Nut, 16 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(307, 'GM11810', 'Bolt and Nut, 18 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(308, 'MMB0516', 'Bolt and Nut, 5 x 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(309, 'GS43000', 'Brake Liner', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(310, 'GS43001', 'Brake Oil', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(311, 'GM78000', 'Brass Nipple', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(312, 'GX79037', 'Brass Rod, 37 x 610 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(313, 'GX79060', 'Brass Rod, 60 x 550 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1);
INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(314, 'MM81400', 'Buffing Wheel, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(315, 'MP82000', 'Bundling Clips, 1x500 pieces', 'Box', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(316, 'MX82200', 'Bundling Machine', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(317, 'ME44013', 'Bus Transistor, 13A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(318, 'ME77010', 'Capacitor, 10 uF, 450V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(319, 'ME77015', 'Capacitor, 15 uF', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(320, 'ME77300', 'Capacitor, 300 uF, 250V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(321, 'ME77680', 'Capacitor, welding machine, 680 uF', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(322, 'MP46000', 'Ceramic Nozzle, GP Gun', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(323, 'GS83100', 'Chain Link, 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(324, 'GS83120', 'Chain Link, 120 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(325, 'GS84180', 'Chain Lock, 80, single', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(326, 'GS84280', 'Chain Lock, 80, double', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(327, 'JP47210', 'Chemical Drum, 210 L', 'Drum', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(328, 'JP48000', 'Cleaning Solution, IP, 1000 ml', 'Bottle', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(329, 'MP85022', 'Cold Saw Blade, 350 x 3.0 x 50 mm, 220T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(330, 'MP85024', 'Cold Saw Blade, 350 x 3.0 x 50 mm, 240T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(331, 'MP85026', 'Cold Saw Blade, 350 x 3.0 x 50 mm, 260T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(332, 'MP85120', 'Cold Saw Blade, 400 x 3.0 x 50 mm, 200T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(333, 'MP85122', 'Cold Saw Blade, 400 x 3.0 x 50 mm, 220T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(334, 'MP85218', 'Cold Saw Blade, 450 x 3.0 x 50 mm, 180T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(335, 'MP85320', 'Cold Saw Blade, 500 x 3.0 x 50 mm, 200T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(336, 'MP85324', 'Cold Saw Blade, 500 x 3.0 x 50 mm, 240T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(337, 'MP85330', 'Cold Saw Blade, 500 x 3.0 x 50 mm, 300T', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(338, 'MP86000', 'Cold Saw Cooler', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(339, 'MP49068', 'Compressor Oil, VDL68', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(340, 'ME50000', 'Connecter Bar', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(341, 'GE51000', 'Contact Cleaner', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(342, 'GE87400', 'Contactor, 380-415V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(343, 'GP88050', 'Coolant Pipe, 50 cm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(344, 'MP88060', 'Coolant Pipe, 60 cm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(345, 'MP89010', 'Copper Tube, 10 mm, 0.8 thick', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(346, 'GM53000', 'Cotton Waste', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(347, 'GM90615', 'CSK Bolt, 6 x 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(348, 'MM90825', 'CSK Bolt, 8 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(349, 'GM90830', 'CSK Bolt, 8 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(350, 'GM90A25', 'CSK Bolt, 10 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(351, 'GM90A30', 'CSK Bolt, 10 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(352, 'GM90A35', 'CSK Bolt, 10 x 35 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(353, 'GM91045', 'Cutting Wheel, 4-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(354, 'MM91140', 'Cutting Wheel, 14 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(355, 'GE92126', 'DC Power Supply, 15V, 26A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(356, 'GE92210', 'DC Power Supply, 24V, 10A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(357, 'ME92220', 'DC Power Supply, 24V, 20A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(358, 'GS58000', 'Dowel Pin', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(359, 'MM93000', 'Drill Bit, 1.4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(360, 'GM93001', 'Drill Bit, 1.5 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(361, 'GM93002', 'Drill Bit, 1/8 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(362, 'MM93003', 'Drill Bit, 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(363, 'MM93004', 'Drill Bit, 14 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(364, 'MM93005', 'Drill Bit, 18 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(365, 'MM93006', 'Drill Bit, 5/32 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(366, 'MM93007', 'Drill Bit, 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(367, 'MM93008', 'Drill Bit, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(368, 'MP59000', 'DS40, Gear Oil', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(369, 'SA60000', 'Ear Plug', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(370, 'ME61000', 'Emergency Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(371, 'ME94000', 'Encoder Coupling, aluminium', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(372, 'GE94001', 'Encoder Coupling, plastic', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(373, 'GP21009', 'Ferrite Core, 9 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(374, 'GP21030', 'Ferrite Core, 30 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(375, 'MP21111', 'Ferrite Core, K11 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(376, 'MP21113', 'Ferrite Core, K13 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(377, 'MP21114', 'Ferrite Core, K14 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(378, 'MP21117', 'Ferrite Core, K17 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(379, 'MP21118', 'Ferrite Core, K18 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(380, 'MP21122', 'Ferrite Core, K22 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(381, 'GP21125', 'Ferrite Core, K25 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(382, 'GP21128', 'Ferrite Core, K28 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(383, 'MP21135', 'Ferrite Core, K35 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(384, 'MP21136', 'Ferrite Core, K36 x 140 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(385, 'MP22006', 'Ferrite Core, 6 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(386, 'MP22008', 'Ferrite Core, 8 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(387, 'MP22010', 'Ferrite Core, 10 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(388, 'MP22012', 'Ferrite Core, 12 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(389, 'MP22014', 'Ferrite Core, 14 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(390, 'MP22016', 'Ferrite Core, 16 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(391, 'MP22018', 'Ferrite Core, 18 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(392, 'MP22020', 'Ferrite Core, 20 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(393, 'GP22025', 'Ferrite Core, 25 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(394, 'MP22028', 'Ferrite Core, 28 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(395, 'MP22035', 'Ferrite Core, 35 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(396, 'MP22040', 'Ferrite Core, 40 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(397, 'MP22045', 'Ferrite Core, 45 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(398, 'MP22055', 'Ferrite Core, 55 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(399, 'MP22070', 'Ferrite Core, 70 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(400, 'MP22265', 'Ferrite Core, Q65 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(401, 'GE62000', 'Float Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(402, 'ME63034', 'FRL Unit, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(403, 'GS33003', 'Fuel Filter, FC1003', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(404, 'GS33100', 'Diesel Filter, FHJ01000', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(405, 'GS33190', 'Fuel Filter, FC190', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(406, 'GS33353', 'Fuel Filter, FC353', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(407, 'GS33400', 'Diesel Filter, FHN00400', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(408, 'ME29010', 'Fuse, 10A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(409, 'GE29016', 'Fuse, 16A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(410, 'ME29020', 'Fuse, 20A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(411, 'ME29025', 'Fuse, 25A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(412, 'ME29200', 'HRC Fuse, 100A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(413, 'ME29201', 'HRC Fuse, 125A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(414, 'ME29202', 'HRC Fuse, 63A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(415, 'GS29400', 'Fuse Holder', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(416, 'ME25001', '1 Gang Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(417, 'ME25002', '2 Gang Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(418, 'ME25003', '3 Gang Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(419, 'GM34132', 'Gas Cutting Nozzle, 1/32 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(420, 'GM34364', 'Gas Cutting Nozzle, 3/64 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(421, 'GE64021', 'Gland 21', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(422, 'GA66000', 'Gloves, rubber coated', 'Pair', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(423, 'MM67000', 'Grease, EP3', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(424, 'MM36040', 'Grinding Wheel, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(425, 'GM36W04', 'Grinding Wheel, white, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(426, 'GM36W12', 'Grinding Wheel, white, 12 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(427, 'MM69000', 'Hacksaw Blade', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(428, 'GE70000', 'Hansel Box', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(429, 'GE71000', 'Hertz Meter', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(430, 'GX37002', 'Hose Clip, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(431, 'MX37003', 'Hose Clip, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(432, 'MX37004', 'Hose Clip, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(433, 'GX37006', 'Hose Clip, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(434, 'GX37008', 'Hose Clip, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(435, 'ME73000', 'Hour Meter', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(436, 'GS74000', 'Hydraulic Filter', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(437, 'ME38110', 'Indicator Bulb, blue, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(438, 'GE38120', 'Indicator Bulb, blue, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(439, 'ME38210', 'Indicator Bulb, green, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(440, 'GE38220', 'Indicator Bulb, green, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(441, 'ME38310', 'Indicator Bulb, red, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(442, 'GE38320', 'Indicator Bulb, red, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(443, 'ME38410', 'Indicator Bulb, yellow, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(444, 'GE38420', 'Indicator Bulb, yellow, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(445, 'GE96000', 'Industrial Socket, female, 16A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(446, 'GE96001', 'Industrial Socket, female, 32A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(447, 'GE96002', 'Industrial Socket, male, 32A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(448, 'MPF3100', 'Ink Bottle, I/P, 1000 ml', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(449, 'GXF4000', 'Insulation Tape', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(450, 'MEF5000', 'Isolator', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(451, 'GEF6009', 'Led Bulb, 9W', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(452, 'GEF6200', 'Led Industrial Light, 200W', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(453, 'MSF7004', 'Lifting Belt, 4 ton, 4 m', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(454, 'MEF8250', 'Limit Switch, 250V, 5A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(455, 'MEF9000', 'Load Cell, 5 ton', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(456, 'GSG0009', 'Lock Nut, KM-09', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(457, 'GSG0010', 'Lock Nut, KM-10', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(458, 'GS97009', 'Lock Washer, MB-09', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(459, 'GS97010', 'Lock Washer, MB-10', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(460, 'GS97013', 'Lock Washer, MB-13', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(461, 'GSG1002', 'Lorry Rachet Strap', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(462, 'GSG1003', 'Lorry Tube', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(463, 'GSG1004', 'Lorry Tyre, 1000 x 20', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(464, 'GSG2000', 'Lubricant Filter, 278609119904', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(465, 'GSG2001', 'Lubricant Filter, 278618139902', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(466, 'MEG2002', 'Lubricant Pneumatic Filter', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(467, 'ME75000', 'I Lug', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(468, 'ME75001', 'U Lug', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(469, 'ME75002', 'O Lug', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1);
INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(470, 'GPG5000', 'Makeup', 'Bottle', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(471, 'ME39100', 'MCB, 1 pole, 32A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(472, 'MXG6000', 'Measuring Tape', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(473, 'MEC0000', 'Mosfet Board, negative', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(474, 'MEC0001', 'Mosfet Board, positive', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(475, 'GEC0002', 'Mosfet Piece, IRFP460', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(476, 'GSG7000', 'MS Chain, 80-2R', 'Ft', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(477, 'MEG8000', 'Nylon Hose, 10mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(478, 'GMG9000', 'Oil Chalk', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(479, 'GS98110', 'Oil Filter, C1110', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(480, 'GS98142', 'Oil Filter, C1142', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(481, 'GS98300', 'Oil Filter, FPA00300', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(482, 'GS98704', 'Oil Filter, C5704', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(483, 'GS98745', 'Oil Filter, SFA2745PF', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(484, 'GS98962', 'Oil Filter, CF 1.962', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(485, 'GE99000', 'Oil Lever Cover, large', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(486, 'GS24001', 'Oil Seal, 110 x 125 x 9 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(487, 'GS24002', 'Oil Seal, 1727', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(488, 'GS24003', 'Oil Seal, 25 x 38 x 7 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(489, 'GS24004', 'Oil Seal, 25 x 38 x 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(490, 'GS24005', 'Oil Seal, 35 x 45 x 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(491, 'GS24006', 'Oil Seal, 4420', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(492, 'GS24007', 'Oil Seal, 53 x 63 x 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(493, 'GS24008', 'Oil Seal, 55 x 75 x 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(494, 'GS24009', 'Oil Seal, 55 x 80 x 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(495, 'GS24010', 'Oil Seal, 5589', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(496, 'GS24011', 'Oil Seal, 60 x 80 x 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(497, 'GS24012', 'Oil Seal, 60 x 82 x 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(498, 'GS24013', 'Oil Seal, 65 x 85 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(499, 'GS24016', 'Oil Seal, 65 x 90 x 13 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(500, 'GS24017', 'Oil Seal, 70 x 80 x 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(501, 'GS24018', 'Oil Seal, 70 x 83 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(502, 'GS24019', 'Oil Seal, 80 x 100 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(503, 'GS24020', 'Oil Seal, 85 x 110 x 13 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(504, 'GS24021', 'Oil Seal, 90 x 110 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(505, 'GS24022', 'Oil Seal, 95 x 115 x 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(506, 'GEH1000', 'On-Off Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(507, 'GAH2001', 'Overall, medium', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(508, 'GAH2003', 'Overall, XXL', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(509, 'GMC1002', 'Paint Brush, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(510, 'GMC1004', 'Paint Brush, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(511, 'GEH3000', 'Panel Light, 12W', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(512, 'MPH4000', 'Pencil Grinder, pink', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(513, 'GEC3015', 'Plug Top, 15A, round', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(514, 'ME32260', 'Pneumatic Elbow, 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(515, 'ME32280', 'Pneumatic Elbow, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(516, 'ME32281', 'Pneumatic Elbow, 8 x 1/8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(517, 'ME32282', 'Pneumatic Elbow, 8 x 1/4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(518, 'ME322A0', 'Pneumatic Elbow, 10mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(519, 'ME322C0', 'Pneumatic Elbow, 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(520, 'GE322C4', 'Pneumatic Elbow, 12 x 1/2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(521, 'ME322CX', 'Pneumatic Elbow, 12-1/2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(522, 'ME322G0', 'Pneumatic Elbow, 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(523, 'ME32412', 'Pneumatic Flow Controller, 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(524, 'ME32500', 'Pneumatic Hand Switcher', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(525, 'ME32606', 'Pneumatic Hose, 6 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(526, 'ME32608', 'Pneumatic Hose, 8 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(527, 'GE32610', 'Pneumatic Hose, 10 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(528, 'ME32612', 'Pneumatic Hose, 12mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(529, 'ME32616', 'Pneumatic Hose, 16 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(530, 'ME32714', 'Pneumatic Hose, clear, 14 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(531, 'ME32860', 'Pneumatic Socket, 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(532, 'ME32880', 'Pneumatic Socket, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(533, 'ME32882', 'Pneumatic Socket, 8 x 1/4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(534, 'ME32883', 'Pneumatic Socket, 8 x 3/8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(535, 'ME32884', 'Pneumatic Socket, 8 x 1/2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(536, 'ME328A0', 'Pneumatic Socket, 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(537, 'ME328A1', 'Pneumatic Socket, 10 x 1/8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(538, 'ME328A4', 'Pneumatic Socket, 10 x 1/2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(539, 'ME328C0', 'Pneumatic Socket, 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(540, 'ME328C1', 'Pneumatic Socket, 12 x 1/8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(541, 'ME328C2', 'Pneumatic Socket, 12 x 1/4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(542, 'ME328C3', 'Pneumatic Socket, 12 x 3/8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(543, 'ME328C4', 'Pneumatic Socket, 12 x 1/2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(544, 'ME328G0', 'Pneumatic Socket, 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(545, 'ME328G4', 'Pneumatic Socket, 16 x 1/2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(546, 'ME32960', 'Pneumatic T Socket, 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(547, 'ME32980', 'Pneumatic T Socket, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(548, 'ME32983', 'Pneumatic T Socket, 8 x 3/8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(549, 'ME329A0', 'Pneumatic T Socket, 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(550, 'ME329C0', 'Pneumatic T Socket, 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(551, 'ME329G0', 'Pneumatic T Socket, 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(552, 'GE32AA8', 'Pneumatic Reducing Socket, 10-8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(553, 'ME32AC8', 'Pneumatic Reducing Socket, 12-8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(554, 'ME32ACA', 'Pneumatic Reducing Socket, 12-10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(555, 'ME32AGC', 'Pneumatic Reducing Socket, 16-12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(556, 'ME32AGE', 'Pneumatic Reducing Socket, 16-14 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(557, 'ME32BA8', 'Pneumatic Reducing T Socket, 10-8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(558, 'ME32C22', 'Pneumatic Solenoid Valve, 2/2 way', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(559, 'ME32C32', 'Pneumatic Solenoid Valve, 3/2 way', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(560, 'ME32C53', 'Pneumatic Solenoid Valve, 5/3 way', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(561, 'MSH5000', 'Pop Rivet Gun', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(562, 'MEC4001', 'Potentiometer, 2K', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(563, 'MEC4002', 'Potentiometer, 5K', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(564, 'MEC4003', 'Potentiometer, RV4K7', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(565, 'MEC5000', 'Pressure Gauge', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(566, 'MXC6000', 'Pressure Pad', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(567, 'MSC7001', 'Relay, 12V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(568, 'MEC7003', 'Relay, 14 pin, 24V, DC', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(569, 'GEC7004', 'Relay, 14FC-2C-DC, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(570, 'MSC7005', 'Relay, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(571, 'MEC7007', 'Relay, 8 pin, 24V, DC', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(572, 'MEC7100', 'On Board Relay, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(573, 'MEC7200', 'Sub Board Relay, 4 pin', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(574, 'GSF1000', 'Vehicle Relay Base', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(575, 'GPC8022', 'Return Flow Impeder, 22 x 230 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(576, 'GPC8031', 'Return Flow Impeder, 31 x 230 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(577, 'GPC8037', 'Return Flow Impeder, 37 x 230 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(578, 'GPC8057', 'Return Flow Impeder, 57 x 230 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(579, 'GMC9003', 'Roofing Bolt, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(580, 'MED0100', 'Rotary Encoder, 1000 PPR', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:55', '2026-06-25 04:12:55', 1),
(581, 'GED0200', 'Rotary Encoder, 2000 PPR', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(582, 'GED0360', 'Rotary Encoder, 360 PPR', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(583, 'SAD2002', 'Safety Helmet, red', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(584, 'SAD3005', 'Safety Shoes, 39', 'Pair', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(585, 'SAD3006', 'Safety Shoes, 43', 'Pair', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(586, 'MMD4004', 'Sand Paper, 40P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(587, 'MMD4008', 'Sand Paper, 80P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(588, 'MMD4010', 'Sand Paper, 100P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(589, 'MMD4012', 'Sand Paper, 120P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(590, 'MMD4015', 'Sand Paper, 150P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(591, 'MMD4018', 'Sand Paper, 180P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(592, 'MMD4022', 'Sand Paper, 220P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(593, 'MMD4024', 'Sand Paper, 240P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(594, 'MMD4028', 'Sand Paper, 280P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(595, 'MMD4032', 'Sand Paper, 320P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(596, 'MMD4040', 'Sand Paper, 400P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(597, 'MMD4060', 'Sand Paper, 600P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(598, 'MMD4080', 'Sand Paper, 800P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(599, 'MMD4100', 'Sand Paper, 1000P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(600, 'MMD4120', 'Sand Paper, 1200P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(601, 'MMD4150', 'Sand Paper, 1500P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(602, 'MMD4200', 'Sand Paper, 2000P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(603, 'MMD4250', 'Sand Paper, 2500P', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(604, 'MP40015', 'Scarfing Insert, 15R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(605, 'MP40020', 'Scarfing Insert, 20R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(606, 'MP40025', 'Scarfing Insert, 25R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(607, 'MP40030', 'Scarfing Insert, 30R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(608, 'MP40035', 'Scarfing Insert, 35R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(609, 'MP40040', 'Scarfing Insert, 40R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(610, 'MP40045', 'Scarfing Insert, 45R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(611, 'MP40050', 'Scarfing Insert, 50R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(612, 'MP40060', 'Scarfing Insert, 60R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(613, 'MP40080', 'Scarfing Insert, 80R', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(614, 'MMH8610', 'Screw, 6 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(615, 'GEH9000', 'Selector Switch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(616, 'MED5000', 'Sensor, NPN, LJ30A3-15-Z/Bx', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(617, 'MED5001', 'Sensor, PNP, 20mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(618, 'MED5002', 'Sensor, PNP, LJ18A3-8-Z/By', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(619, 'MP41016', 'Sharping Wheel, 1.6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(620, 'MP41018', 'Sharping Wheel, 1.8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(621, 'MP41019', 'Sharping Wheel, 1.9 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(622, 'MP41020', 'Sharping Wheel, 2.0 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(623, 'MP41022', 'Sharping Wheel, 2.2 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(624, 'MP41024', 'Sharping Wheel, 2.4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(625, 'MP41026', 'Sharping Wheel, 2.6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1);
INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(626, 'MP41028', 'Sharping Wheel, 2.8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(627, 'MP41030', 'Sharping Wheel, 3.0 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(628, 'MEJ0000', 'Silencer', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(629, 'GXJ1000', 'Silicone Gum', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(630, 'MEJ2000', 'Siren', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(631, 'MED6024', 'Solenoid Coil, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(632, 'MED6110', 'Solenoid Coil, 110V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(633, 'MED6220', 'Solenoid Coil, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(634, 'JXJ3000', 'Sponge', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(635, 'MPD7000', 'Spray Gun Ceramic Holder', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(636, 'MPD7001', 'Spray Gun Head', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(637, 'MPD7002', 'Spray Gun Nozzle, 35 x 1.4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(638, 'MPD7003', 'Spray Gun Wheel, 1.4 mm, new', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(639, 'GPD7004', 'Spray Gun Wheel, 1.4mm, old', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(640, 'GPD7005', 'Spray Gun, model 99', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(641, 'GE72000', 'Spray Hose, high pressure', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(642, 'GMD8005', 'Spring Washer, 5 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(643, 'GMD8006', 'Spring Washer, 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(644, 'GMD8008', 'Spring Washer, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(645, 'GMD8010', 'Spring Washer, 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(646, 'GMD8014', 'Spring Washer, 14 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(647, 'GMD8020', 'Spring Washer, 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(648, 'GMD8024', 'Spring Washer, 24 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(649, 'GMD9008', 'SS Pipe, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(650, 'MMD9016', 'SS Pipe, 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(651, 'MMD9019', 'SS Pipe, 19 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(652, 'MMD9032', 'SS Pipe, 32 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(653, 'MMD9095', 'SS Pipe, 9.5 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(654, 'MMD9127', 'SS Pipe, 12.7 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(655, 'GEG4000', 'Main Board SSR', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(656, 'MEE0000', 'Plug Base', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(657, 'GEE0001', 'Sunk Box, single', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(658, 'GEE0002', 'Sunk Box, double', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(659, 'GEE0003', 'Sunk Box, triple', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(660, 'MXJ4000', 'Super Glue', 'Tube', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(661, 'MPJ5000', 'Teflon Pipe', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(662, 'MEJ6000', 'Terminal', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(663, 'GMJ7000', 'Thinner', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(664, 'MMJ8000', 'Thread Seal', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(665, 'GSJ9000', 'Tie Rod Ends', 'Set', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(666, 'MEK0220', 'Timer, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(667, 'GXE1000', 'Toa Spray, black', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(668, 'GXE1001', 'Toa Spray, red', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(669, 'GXE1002', 'Toa Spray, yellow', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(670, 'GSK1000', 'Tube, crew cab', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(671, 'GSK2825', 'Tyre, 825x15', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(672, 'MMK3000', 'U Bolt', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(673, 'MSE3017', 'V-Belt, A117', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(674, 'MSE3043', 'V-Belt, A43', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(675, 'MSE3067', 'V-Belt, A67', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(676, 'MSE3071', 'V-Belt, A71', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(677, 'MSE3077', 'V-Belt, A77', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(678, 'MSE3149', 'V-Belt, B49', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(679, 'MSE3178', 'V-Belt, B78', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(680, 'MSE3200', 'V-Belt, SPB 3200', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(681, 'MSE3240', 'V-Belt, SPB 2240', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(682, 'MSE3250', 'V-Belt, SPB 3150', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(683, 'MMF2000', 'Water Pump, 7.5 hp', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(684, 'SAE5000', 'Welding Glass, black', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(685, 'SAE5001', 'Welding Glass, white', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(686, 'SA65000', 'Welding Gloves', 'Pair', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(687, 'SAE5002', 'Welding Goggles', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(688, 'MME4020', 'Welding Rod, 2.0 mm, 2.5 kg', 'Pkt', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(689, 'MME4032', 'Welding Rod, 3.2 mm, 5 kg', 'Pkt', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(690, 'MME4040', 'Welding Rod, 4.0 mm, 5 kg', 'Pkt', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(691, 'GPE4126', 'Welding Rod, SS, 2.6 mm', 'Pkt', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(692, 'GPE4132', 'Welding Rod, SS, 3.2 mm', 'Pkt', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(693, 'GME4300', 'Welding Rod, brass', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(694, 'GSF0000', 'Wiper Blades and Arm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(695, 'GME6002', 'Wire Nail, 2 inch', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(696, 'GME6003', 'Wire Nail, 3 inch', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(697, 'GME6004', 'Wire Nail, 4 inch', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(698, 'MXE7000', 'Wire Rope Drum', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(699, 'MPE8012', 'Zinc Wire, 1.2 mm', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(700, 'MPE8016', 'Zinc Wire, 1.6 mm', 'Kg', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(701, 'MP20082', 'Fibreglass Tube, 8 x 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(702, 'MP20084', 'Fibreglass Tube, 8 x 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(703, 'MP20102', 'Fibreglass Tube, 10 x 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(704, 'MP20104', 'Fibreglass Tube, 10 x 14 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(705, 'MP20114', 'Fibreglass Tube, 11 x 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(706, 'MP20122', 'Fibreglass Tube, 12 x 14 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(707, 'MP20124', 'Fibreglass Tube, 12 x 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(708, 'MP20142', 'Fibreglass Tube, 14 x 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(709, 'MP20144', 'Fibreglass Tube, 14 x 18 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(710, 'MP20162', 'Fibreglass Tube, 16 x 18 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(711, 'MP20164', 'Fibreglass Tube, 16 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(712, 'MP20184', 'Fibreglass Tube, 18 x 22 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(713, 'MP20202', 'Fibreglass Tube, 20 x 22 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(714, 'MP20204', 'Fibreglass Tube, 20 x 24 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(715, 'MP20222', 'Fibreglass Tube, 22 x 24 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(716, 'MP20224', 'Fibreglass Tube, 22 x 26 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(717, 'MP20232', 'Fibreglass Tube, 23 x 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(718, 'MP20242', 'Fibreglass Tube, 24 x 26 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(719, 'MP20244', 'Fibreglass Tube, 24 x 28 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(720, 'MP20262', 'Fibreglass Tube, 26 x 28 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(721, 'MP20282', 'Fibreglass Tube, 28 x 30 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(722, 'MP20284', 'Fibreglass Tube, 28 x 32 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(723, 'MP20322', 'Fibreglass Tube, 32 x 34 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(724, 'MP20324', 'Fibreglass Tube, 32 x 36 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(725, 'MP20362', 'Fibreglass Tube, 36 x 38 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(726, 'MP20364', 'Fibreglass Tube, 36 x 40 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(727, 'MP20454', 'Fibreglass Tube, 45 x 49 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(728, 'MP20464', 'Fibreglass Tube, 46 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(729, 'MP20502', 'Fibreglass Tube, 50 x 52 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(730, 'MP20524', 'Fibreglass Tube, 52 x 56 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(731, 'MP20532', 'Fibreglass Tube, 53 x 55 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(732, 'MP20554', 'Fibreglass Tube, 55 x 59 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(733, 'MP20604', 'Fibreglass Tube, 60 x 64 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(734, 'MP20644', 'Fibreglass Tube, 64 x 68 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(735, 'MP20704', 'Fibreglass Tube, 70 x 74 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(736, 'MP20804', 'Fibreglass Tube, 80 x 84 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(737, 'GM28004', 'Flat Washer, 4 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(738, 'GM28005', 'Flat Washer, 5 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(739, 'GM28006', 'Flat Washer, 6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(740, 'GM28008', 'Flat Washer, 8 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(741, 'GM28010', 'Flat Washer, 10 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(742, 'GM28012', 'Flat Washer, 12 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(743, 'GM28014', 'Flat Washer, 14 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(744, 'GM28016', 'Flat Washer, 16 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(745, 'GM28020', 'Flat Washer, 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(746, 'GM28024', 'Flat Washer, 24 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(747, 'MM30002', 'GI Ball Valve, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(748, 'MM30004', 'GI Ball Valve, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(749, 'GM30005', 'GI Ball Valve, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(750, 'MM30006', 'GI Ball Valve, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(751, 'MM30012', 'GI Ball Valve, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(752, 'MM30102', 'GI Barrel Nipple, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(753, 'MM30103', 'GI Barrel Nipple, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(754, 'MM30104', 'GI Barrel Nipple, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(755, 'MM30106', 'GI Barrel Nipple, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(756, 'MM30108', 'GI Barrel Nipple, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(757, 'MM30112', 'GI Barrel Nipple, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(758, 'MM30203', 'GI Bend, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(759, 'MM30205', 'GI Bend, 1 1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(760, 'MM30206', 'GI Bend, 1 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(761, 'MM30208', 'GI Bend, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(762, 'MM30302', 'GI Elbow, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(763, 'MM30306', 'GI Elbow, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(764, 'MM30308', 'GI Elbow, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(765, 'MM30402', 'GI End Cap, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(766, 'MM30408', 'GI End Cap, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(767, 'MM30532', 'GI Reducing Socket, 3/4-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(768, 'MM30542', 'GI Reducing Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(769, 'MM30543', 'GI Reducing Socket, 1-3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(770, 'MM30552', 'GI Reducing Socket, 1-1/4-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(771, 'GM30554', 'GI Reducing Socket, 1-1/4-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(772, 'MM30562', 'GI Reducing Socket, 1-1/2-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(773, 'GM30564', 'GI Reducing Socket, 1-1/2-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(774, 'GM30584', 'GI Reducing Socket, 2-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(775, 'GM30586', 'GI Reducing Socket, 2-1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(776, 'GM30632', 'GI Reducing T Socket, 3/4-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(777, 'GM30664', 'GI Reducing T Socket, 1-1/2-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(778, 'MM30702', 'GI Socket, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(779, 'MM30703', 'GI Socket, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(780, 'MM30704', 'GI Socket, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(781, 'MM30705', 'GI Socket, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1);
INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(782, 'MM30706', 'GI Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(783, 'GM30708', 'GI Socket, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(784, 'MM30712', 'GI Socket, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(785, 'MM30802', 'GI T Socket, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(786, 'MM30803', 'GI T Socket, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(787, 'MM30804', 'GI T Socket, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(788, 'MM30805', 'GI T Socket, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(789, 'MM30808', 'GI T Socket, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(790, 'MM30812', 'GI T Socket, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(791, 'MM30905', 'GI Union, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(792, 'GM30906', 'GI Union, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(793, 'MM30A08', 'GI Foot Valve, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(794, 'MM31002', 'PVC Ball Valve, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(795, 'MM31005', 'PVC Ball Valve, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(796, 'MM31008', 'PVC Ball Valve, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(797, 'MM31012', 'PVC Ball Valve, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(798, 'MM31016', 'PVC Ball Valve, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(799, 'MM31102', 'PVC Bend, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(800, 'MM31104', 'PVC Bend, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(801, 'GM31105', 'PVC Bend, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(802, 'MM31106', 'PVC Bend, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(803, 'MM31108', 'PVC Bend, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(804, 'MM31112', 'PVC Bend, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(805, 'MM31116', 'PVC Bend, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(806, 'MM31216', 'PVC Elbow, 45 degrees, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(807, 'MM31302', 'PVC Elbow, 90 degrees, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(808, 'MM31304', 'PVC Elbow, 90 degrees, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(809, 'MM31305', 'PVC Elbow, 90 degrees, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(810, 'MM31306', 'PVC Elbow, 90 degrees, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(811, 'MM31308', 'PVC Elbow, 90 degrees, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(812, 'GM31310', 'PVC Elbow, 90 degrees, 2-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(813, 'GS35005', 'Grease Nipple, small (5 mm)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(814, 'GS35007', 'Grease Nipple, medium (7 mm)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(815, 'GS35011', 'Grease Nipple, large (11 mm)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(816, 'MEH1020', 'Over Load, 20A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(817, 'MEH1013', 'Over Load Switch, 8A - 13A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(818, 'GMC2000', 'Paint, brilliant white', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(819, 'GMC2001', 'Paint, green', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(820, 'GMC2002', 'Paint, red', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(821, 'GMC2100', 'Paint, waterproof, black', 'Liter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(822, 'GM31404', 'PVC End Cap, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(823, 'MM31406', 'PVC End Cap, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(824, 'MM31502', 'PVC Faucet Socket, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(825, 'GM31503', 'PVC Faucet Socket, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(826, 'MM31504', 'PVC Faucet Socket, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(827, 'MM31505', 'PVC Faucet Socket, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(828, 'MM31506', 'PVC Faucet Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(829, 'MM31508', 'PVC Faucet Socket, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(830, 'GM31608', 'PVC Flange, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(831, 'GM31708', 'PVC Foot Valve, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(832, 'MM31712', 'PVC Foot Valve, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(833, 'MM31802', 'PVC Joint Socket, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(834, 'MM31803', 'PVC Joint Socket, 3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(835, 'MM31805', 'PVC Joint Socket, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(836, 'MM31806', 'PVC Joint Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(837, 'MM31808', 'PVC Joint Socket, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(838, 'GM31810', 'PVC Joint Socket, 2-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(839, 'MM31812', 'PVC Joint Socket, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(840, 'MM31902', 'PVC T Socket, 1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(841, 'MM31904', 'PVC T Socket, 1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(842, 'MM31906', 'PVC T Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(843, 'MM31908', 'PVC T Socket, 2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(844, 'MM31912', 'PVC T Socket, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(845, 'MM31916', 'PVC T Socket, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(846, 'MM31A42', 'PVC Reducing Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(847, 'GM31A53', 'PVC Reducing Socket, 1-1/4-3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(848, 'MM31A54', 'PVC Reducing Socket, 1-1/4-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(849, 'MM31A62', 'PVC Reducing Socket, 1-1/2-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(850, 'GM31A63', 'PVC Reducing Socket, 1-1/2-3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(851, 'MM31A64', 'PVC Reducing Socket, 1-1/2-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(852, 'ME31A65', 'PVC Reducing Socket, 1-1/2-1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(853, 'GM31A83', 'PVC Reducing Socket, 2-3/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(854, 'MM31A86', 'PVC Reducing Socket, 2-1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(855, 'MM31AC6', 'PVC Reducing Socket, 3-1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(856, 'MM31AC8', 'PVC Reducing Socket, 3-2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(857, 'MM31AG8', 'PVC Reducing Socket, 4-2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(858, 'GM31B64', 'PVC Reducing T Socket, 1-1/2-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(859, 'GM31B84', 'PVC Reducing T Socket, 2-1 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(860, 'GM31B85', 'PVC Reducing T Socket, 2-1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(861, 'GM31BG8', 'PVC Reducing T Socket, 4-2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(862, 'MM31C12', 'PVC Union, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(863, 'MM31D05', 'PVC Valve Socket, 1-1/4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(864, 'MM31D06', 'PVC Valve Socket, 1-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(865, 'GM31D10', 'PVC Valve Socket, 2-1/2 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(866, 'MM31D12', 'PVC Valve Socket, 3 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(867, 'MM31D16', 'PVC Valve Socket, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(868, 'MM31E08', 'PVC Y Socket, 45 degrees, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(869, 'GM00804', 'Allen Bolt, 8 x 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(870, 'GM11624', 'Bolt and Nut, 16 x 120 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(871, 'GM93009', 'Drill Bit, 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(872, 'GM93010', 'Drill Bit, 5.3 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(873, 'GM93011', 'Drill Bit, 8.6 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(874, 'GEK7001', 'Motor Protector, Siemens (3RV2011-OKA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(875, 'GEK7002', 'Motor Protector, Siemens (3RV2011-1GA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(876, 'GEK7003', 'Motor Protector, Siemens (3RV2011-4AA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(877, 'GEK7004', 'Motor Protector, Siemens (3RV2021-4EA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(878, 'MEK7005', 'Motor Protector, Siemens (3RV2021-4NA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(879, 'MEK7006', 'Motor Protector, Siemens (3RV2031-4SA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(880, 'MEK7007', 'Motor Protector, Siemens (3RV2031-4UA10)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(881, 'MEK8000', 'Motor Contactor, Siemens (3RT2015-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(882, 'MEK8001', 'Motor Contactor, Siemens (3RT2016-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(883, 'MEK8002', 'Motor Contactor, Siemens (3RT2017-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(884, 'MEK8003', 'Motor Contactor, Siemens (3RT2023-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(885, 'MEK8004', 'Motor Contactor, Siemens (3RT2024-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(886, 'MEK8005', 'Motor Contactor, Siemens (3RT2025-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(887, 'MEK8006', 'Motor Contactor, Siemens (3RT2026-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(888, 'MEK8007', 'Motor Contactor, Siemens (3RT2035-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(889, 'MEK8008', 'Motor Contactor, Siemens (3RT2036-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(890, 'MEK8009', 'Motor Contactor, Siemens (3RT2044-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(891, 'MEK8010', 'Motor Contactor, Siemens (3RT2045-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(892, 'MEK8011', 'Motor Contactor, Siemens (3RT2046-1A)', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(893, 'MEK9000', 'Frequency Inverter, 0.75 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(894, 'MEK9001', 'Frequency Inverter, 1.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(895, 'MEK9002', 'Frequency Inverter, 2.2 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(896, 'MEK9003', 'Frequency Inverter, 3.7 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(897, 'MEK9004', 'Frequency Inverter, 5.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(898, 'MEK9005', 'Frequency Inverter, 7.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(899, 'MEK9006', 'Frequency Inverter, 11 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(900, 'MEK9007', 'Frequency Inverter, 15 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(901, 'MEK9008', 'Frequency Inverter, 18.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(902, 'MEK9009', 'Frequency Inverter, 22 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(903, 'MEK9010', 'Frequency Inverter, 30 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(904, 'MEK9011', 'Frequency Inverter, 37 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(905, 'MEK9012', 'Frequency Inverter, 45 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(906, 'MEK9013', 'Frequency Inverter, 55 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(907, 'MEK9014', 'Frequency Inverter, 75 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(908, 'MEK9015', 'Frequency Inverter, 90 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(909, 'MEL0001', 'PLC Module, CPU', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(910, 'MEL0002', 'PLC Module, Digital Input', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(911, 'MEL0003', 'PLC Module, Digital Output', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(912, 'MEL0004', 'PLC Module, Analog Input', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(913, 'MEL0005', 'PLC Module, Analog Output', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(914, 'MEL0006', 'PLC Power Supply Module', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(915, 'MEL1001', 'HMI Panel, 7 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(916, 'MEL1002', 'HMI Panel, 10 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(917, 'MEL1003', 'HMI Panel, 15 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(918, 'MEL2001', 'Servo Drive, 0.4 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(919, 'MEL2002', 'Servo Drive, 0.75 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(920, 'MEL2003', 'Servo Drive, 1.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(921, 'MEL2004', 'Servo Drive, 2.0 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(922, 'MEL3001', 'Servo Motor, 0.4 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(923, 'MEL3002', 'Servo Motor, 0.75 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(924, 'MEL3003', 'Servo Motor, 1.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(925, 'MEL3004', 'Servo Motor, 2.0 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(926, 'MEL4001', 'Stepper Motor Driver, 2A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(927, 'MEL4002', 'Stepper Motor Driver, 4A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(928, 'MEL4003', 'Stepper Motor Driver, 6A', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(929, 'MEL5001', 'Linear Guide Rail, 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(930, 'MEL5002', 'Linear Guide Rail, 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(931, 'MEL5003', 'Linear Guide Rail, 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(932, 'MEL5004', 'Linear Guide Block, 15 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(933, 'MEL5005', 'Linear Guide Block, 20 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(934, 'MEL5006', 'Linear Guide Block, 25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(935, 'MEL6001', 'Ball Screw, 1605, 500 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1);
INSERT INTO `stock_items` (`id`, `stock_number`, `description`, `unit`, `cost_price`, `barcode`, `keyword`, `group_name`, `class_name`, `group`, `class`, `serial_number`, `part_number`, `model`, `make`, `minimum_qty`, `maximum_qty`, `re_order_level`, `substitute_stock_number`, `enduser`, `created_by`, `verified_by`, `approved_by`, `updated_by`, `stock_item_grade`, `stock_item_chem_c`, `stock_item_chem_mn`, `stock_item_mech_ys`, `stock_item_mech_ts`, `stock_item_mech_el`, `stock_item_physical_weight`, `stock_item_physical_width`, `stock_item_physical_thickness`, `stock_item_date_of_mfr`, `stock_item_date_of_expiry`, `stock_item_special_ins`, `stock_item_storage_method`, `stock_item_handling_method`, `stock_item_inspection_required`, `deleted_by`, `stock_items_status`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(936, 'MEL6002', 'Ball Screw, 1605, 1000 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(937, 'MEL6003', 'Ball Screw, 2005, 500 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(938, 'MEL6004', 'Ball Screw Nut, 1605', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(939, 'MEL6005', 'Ball Screw Nut, 2005', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(940, 'MEL7001', 'Pneumatic Cylinder, 32 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(941, 'MEL7002', 'Pneumatic Cylinder, 32 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(942, 'MEL7003', 'Pneumatic Cylinder, 40 x 50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(943, 'MEL7004', 'Pneumatic Cylinder, 40 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(944, 'MEL7005', 'Pneumatic Cylinder, 50 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(945, 'MEL7006', 'Pneumatic Cylinder, 63 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(946, 'MEL7007', 'Pneumatic Cylinder, 63 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(947, 'MEL8001', 'Hydraulic Cylinder, 50 x 100 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(948, 'MEL8002', 'Hydraulic Cylinder, 63 x 200 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(949, 'MEL8003', 'Hydraulic Power Unit, 1.5 kW', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(950, 'MEL9001', 'Safety Light Curtain, 300 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(951, 'MEL9002', 'Safety Light Curtain, 600 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(952, 'MEL9003', 'Safety Relay Module', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(953, 'MEL9004', 'Safety Mat', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(954, 'GEM0001', 'Network Switch, 8 port', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(955, 'GEM0002', 'Network Switch, 16 port', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(956, 'GEM0003', 'Ethernet Cable, Cat6, 305 m', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(957, 'GEM0004', 'Fiber Optic Cable, 100 m', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(958, 'GEM1001', 'UPS, 1 kVA', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(959, 'GEM1002', 'UPS, 2 kVA', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(960, 'GEM1003', 'UPS Battery, 12V, 7Ah', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(961, 'GEM1004', 'UPS Battery, 12V, 12Ah', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(962, 'GEM2001', 'Surge Protector, DIN Rail, 3 phase', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(963, 'GEM2002', 'Surge Protector, DIN Rail, 1 phase', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(964, 'GEM3001', 'Control Panel Cooling Fan, 24V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(965, 'GEM3002', 'Control Panel Cooling Fan, 220V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(966, 'GEM3003', 'Control Panel Filter Mat', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(967, 'GEM4001', 'Cable Duct, 25 x 25 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(968, 'GEM4002', 'Cable Duct, 40 x 40 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(969, 'GEM4003', 'Cable Duct, 60 x 60 mm', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(970, 'GEM5001', 'DIN Rail, 35 mm, 1 m', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(971, 'GEM5002', 'DIN Rail End Stop', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(972, 'GEM6001', 'Terminal Block, 4 mm2', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(973, 'GEM6002', 'Terminal Block, 6 mm2', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(974, 'GEM6003', 'Terminal Block, 10 mm2', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(975, 'GEM6004', 'Terminal Block End Plate', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(976, 'GEN0001', 'Welding Wire, 0.8 mm, 5 kg', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(977, 'GEN0002', 'Welding Wire, 1.0 mm, 15 kg', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(978, 'GEN0003', 'Welding Wire, 1.2 mm, 15 kg', 'Roll', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(979, 'GEN1001', 'CO2 Gas Cylinder, 20 kg', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(980, 'GEN1002', 'Argon Gas Cylinder, 40 L', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(981, 'GEN1003', 'Oxygen Cylinder, 40 L', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(982, 'GEN1004', 'Acetylene Cylinder, 40 L', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(983, 'GEN2001', 'Hand Grinder, 4 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(984, 'GEN2002', 'Hand Grinder, 9 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(985, 'GEN2003', 'Bench Grinder, 6 inch', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(986, 'GEN3001', 'Tap Set, M3-M12', 'Set', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(987, 'GEN3002', 'Die Set, M3-M12', 'Set', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(988, 'GEN3003', 'Tap, M4', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(989, 'GEN3004', 'Tap, M5', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(990, 'GEN3005', 'Tap, M6', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(991, 'GEN3006', 'Tap, M8', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(992, 'GEN3007', 'Tap, M10', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(993, 'GEN3008', 'Tap, M12', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(994, 'GEN4001', 'Vernier Caliper, 150 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(995, 'GEN4002', 'Vernier Caliper, 300 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(996, 'GEN4003', 'Micrometer, 0-25 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(997, 'GEN4004', 'Micrometer, 25-50 mm', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(998, 'GEN5001', 'Hydraulic Jack, 2 ton', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(999, 'GEN5002', 'Hydraulic Jack, 5 ton', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1000, 'GEN5003', 'Hydraulic Jack, 10 ton', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1001, 'GEN6001', 'Sling, 1 ton, 1 m', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1002, 'GEN6002', 'Sling, 2 ton, 2 m', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1003, 'GEN6003', 'Shackle, 1 ton', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1004, 'GEN6004', 'Shackle, 3 ton', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1005, 'GEN7001', 'First Aid Kit', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1006, 'GEN7002', 'Fire Extinguisher, 3 kg, CO2', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1007, 'GEN7003', 'Fire Extinguisher, 6 kg, dry powder', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1008, 'GEN7004', 'Safety Sign, danger', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1009, 'GEN7005', 'Safety Sign, warning', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1010, 'GEN8001', 'Multimeter, digital', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1011, 'GEN8002', 'Clamp Meter, AC/DC', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1012, 'GEN8003', 'Insulation Tester, 500V', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1013, 'GEN8004', 'Earth Resistance Tester', 'Each', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1014, 'GEN9001', 'Power Cable, 2.5 mm2, 3 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1015, 'GEN9002', 'Power Cable, 4 mm2, 3 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1016, 'GEN9003', 'Power Cable, 6 mm2, 3 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1017, 'GEN9004', 'Power Cable, 10 mm2, 3 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1018, 'GEN9005', 'Control Cable, 0.5 mm2, 4 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1019, 'GEN9006', 'Control Cable, 0.75 mm2, 8 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1),
(1020, 'GEN9007', 'Flexible Cable, 1.5 mm2, 3 core', 'Meter', 2000.00, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1, NULL, '2026-06-25 04:12:56', '2026-06-25 04:12:56', 1);

-- --------------------------------------------------------

--
-- Table structure for table `stock_ledger`
--

CREATE TABLE `stock_ledger` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `transaction_type` enum('IN','OUT','RETURN','ADJUST') NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `reference_doc_type` varchar(50) DEFAULT NULL,
  `reference_doc_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_ledger`
--

INSERT INTO `stock_ledger` (`id`, `item_id`, `warehouse_id`, `transaction_type`, `quantity`, `reference_doc_type`, `reference_doc_id`, `created_at`, `created_by`) VALUES
(1, 1, 1, 'OUT', 3.00, 'DO', 3, '2026-01-26 06:39:04', NULL),
(2, 1, 1, 'OUT', 3.00, 'DO', 3, '2026-01-26 06:39:04', NULL),
(3, 2, 1, 'OUT', 3.00, 'DO', 3, '2026-01-26 06:39:04', NULL),
(4, 1, 1, 'OUT', 1.00, 'DO', 3, '2026-01-26 06:39:05', NULL),
(5, 1, 1, 'OUT', 4.00, 'DO', 4, '2026-01-26 06:42:43', NULL),
(6, 2, 1, 'OUT', 2.00, 'DO', 4, '2026-01-26 06:42:43', NULL),
(7, 1, 1, 'OUT', 1.00, 'DO', 4, '2026-01-26 06:42:43', NULL),
(8, 2, 1, 'OUT', 1.00, 'DO', 4, '2026-01-26 06:42:44', NULL),
(9, 1, NULL, 'RETURN', 2.00, 'Return', 3, '2026-01-26 06:52:54', NULL),
(10, 2, NULL, 'RETURN', 2.00, 'Return', 3, '2026-01-26 06:52:54', NULL),
(11, 1, 1, 'OUT', 90.00, 'DO', 5, '2026-01-26 06:56:52', NULL),
(12, 2, 1, 'OUT', 6.00, 'DO', 5, '2026-01-26 06:56:52', NULL),
(13, 1, 1, 'OUT', 1.00, 'DO', 6, '2026-01-30 09:17:40', NULL),
(14, 2, 1, 'OUT', 1.00, 'DO', 6, '2026-01-30 09:17:40', NULL),
(15, 1, 1, 'OUT', 1.00, 'DO', 6, '2026-01-30 09:17:40', NULL),
(16, 2, 1, 'OUT', 1.00, 'DO', 6, '2026-01-30 09:17:41', NULL),
(17, 2, 1, 'OUT', 1.00, 'DO', 6, '2026-01-30 09:17:41', NULL),
(18, 1, 1, 'OUT', 1.00, 'DN', 1, '2026-02-02 04:50:51', NULL),
(19, 2, 1, 'OUT', 1.00, 'DN', 1, '2026-02-02 04:50:51', NULL),
(20, 1, 1, 'OUT', 1.02, 'DN', 2, '2026-02-02 05:28:07', NULL),
(21, 2, 1, 'OUT', 2.12, 'DN', 2, '2026-02-02 05:28:07', NULL),
(22, 3, 1, 'OUT', 5.00, 'DO', 7, '2026-02-20 04:51:22', NULL),
(23, 4, 3, 'OUT', 50.00, 'DO', 8, '2026-05-26 10:26:20', NULL),
(24, 4, 3, 'OUT', 50.00, 'DO', 9, '2026-05-26 10:27:16', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `stock_transactions`
--

CREATE TABLE `stock_transactions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `txn_type` varchar(50) NOT NULL COMMENT 'GRN, ISSUE, TRANSFER, ADJUST, RETURN',
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `from_warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `from_location_id` bigint(20) UNSIGNED DEFAULT NULL,
  `to_warehouse_id` bigint(20) UNSIGNED DEFAULT NULL,
  `to_location_id` bigint(20) UNSIGNED DEFAULT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `lot_number` varchar(100) DEFAULT NULL,
  `batch_number` varchar(100) DEFAULT NULL,
  `serial_number` varchar(100) DEFAULT NULL,
  `expiry_date` date DEFAULT NULL,
  `reference_doc_type` varchar(50) DEFAULT NULL COMMENT 'DO, GRN, ADJ, RETURN',
  `reference_doc_id` bigint(20) UNSIGNED DEFAULT NULL,
  `txn_date` datetime NOT NULL DEFAULT current_timestamp(),
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_transactions`
--

INSERT INTO `stock_transactions` (`id`, `txn_type`, `item_id`, `from_warehouse_id`, `from_location_id`, `to_warehouse_id`, `to_location_id`, `quantity`, `lot_number`, `batch_number`, `serial_number`, `expiry_date`, `reference_doc_type`, `reference_doc_id`, `txn_date`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`, `created_at`) VALUES
(1, 'GRN', 1, NULL, NULL, 1, NULL, 10.00, NULL, NULL, NULL, NULL, 'GRN', 3, '2026-02-20 11:27:34', 1, NULL, NULL, NULL, 1, '2026-02-20 05:57:34'),
(2, 'GRN', 1, NULL, NULL, 1, NULL, 10.00, NULL, NULL, NULL, NULL, 'GRN', 5, '2026-02-20 11:29:04', 1, NULL, NULL, NULL, 1, '2026-02-20 05:59:04'),
(3, 'GRN', 1, NULL, NULL, 1, NULL, 1.00, NULL, NULL, NULL, NULL, 'GRN', 7, '2026-02-20 11:33:41', 1, NULL, NULL, NULL, 1, '2026-02-20 06:03:41'),
(4, 'GRN', 2, NULL, NULL, 1, NULL, 1.00, NULL, NULL, NULL, NULL, 'GRN', 7, '2026-02-20 11:33:41', 1, NULL, NULL, NULL, 1, '2026-02-20 06:03:41'),
(5, 'ADJUSTMENT', 1, NULL, NULL, 1, NULL, 1.00, NULL, NULL, NULL, NULL, 'ADJUSTMENT', 1, '2026-03-09 10:26:43', 343525, NULL, NULL, NULL, 1, '2026-03-09 04:56:41'),
(6, 'ADJUSTMENT', 1, NULL, NULL, 1, NULL, 1.00, NULL, NULL, NULL, NULL, 'ADJUSTMENT', 1, '2026-03-09 10:26:43', 343525, NULL, NULL, NULL, 1, '2026-03-09 04:56:41'),
(7, 'ADJUSTMENT', 2, NULL, NULL, 1, NULL, 1.00, NULL, NULL, NULL, NULL, 'ADJUSTMENT', 2, '2026-03-09 10:27:08', 343525, NULL, NULL, NULL, 1, '2026-03-09 04:57:06'),
(8, 'TRANSFER_OUT', 8, 3, NULL, NULL, NULL, 5.00, NULL, NULL, NULL, NULL, 'TRANSFER', 3, '2026-03-25 12:36:18', 343525, NULL, NULL, NULL, 1, '2026-03-25 07:06:18'),
(9, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 7, '2026-04-06 10:50:11', 1, NULL, NULL, NULL, 1, '2026-04-06 05:20:11'),
(10, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-06 10:50:39', 1, NULL, NULL, NULL, 1, '2026-04-06 05:20:39'),
(11, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 7, '2026-04-06 10:54:32', 1, NULL, NULL, NULL, 1, '2026-04-06 05:24:32'),
(12, 'ISSUE', 4, 3, 0, NULL, NULL, 20.00, '', NULL, '', NULL, 'ISSUE', 6, '2026-04-06 10:55:00', 1, NULL, NULL, NULL, 1, '2026-04-06 05:25:00'),
(13, 'ISSUE', 1, 4, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 5, '2026-04-06 10:55:06', 1, NULL, NULL, NULL, 1, '2026-04-06 05:25:06'),
(14, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 3, '2026-04-06 10:55:16', 1, NULL, NULL, NULL, 1, '2026-04-06 05:25:16'),
(15, 'ISSUE', 1, 3, 0, NULL, NULL, 10.00, '', NULL, '', NULL, 'ISSUE', 8, '2026-04-06 10:57:38', 1, NULL, NULL, NULL, 1, '2026-04-06 05:27:38'),
(16, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-06 11:13:23', 343525, NULL, NULL, NULL, 1, '2026-04-06 05:43:27'),
(17, 'ISSUE', 1, 3, 0, NULL, NULL, 10.00, '', NULL, '', NULL, 'ISSUE', 8, '2026-04-06 11:15:49', 1, NULL, NULL, NULL, 1, '2026-04-06 05:45:49'),
(18, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 9, '2026-04-06 11:16:09', 1, NULL, NULL, NULL, 1, '2026-04-06 05:46:09'),
(19, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-06 11:35:13', 343525, NULL, NULL, NULL, 1, '2026-04-06 06:05:16'),
(20, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 9, '2026-04-06 11:35:19', 343525, NULL, NULL, NULL, 1, '2026-04-06 06:05:22'),
(21, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-07 10:01:08', 343525, NULL, NULL, NULL, 1, '2026-04-07 04:31:08'),
(22, 'GRN', 5, NULL, NULL, 3, NULL, 7.00, '', NULL, '', NULL, 'GRN', 31, '2026-04-07 14:56:32', 343525, NULL, NULL, NULL, 1, '2026-04-07 09:26:32'),
(23, 'GRN', 7, NULL, NULL, 3, NULL, 8.00, '', NULL, '', NULL, 'GRN', 31, '2026-04-07 14:56:33', 343525, NULL, NULL, NULL, 1, '2026-04-07 09:26:32'),
(24, 'GRN', 1, NULL, NULL, 1, NULL, 10.00, NULL, NULL, NULL, NULL, 'GRN', 2, '2026-04-07 15:12:15', 343525, NULL, NULL, NULL, 1, '2026-04-07 09:42:14'),
(25, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-07 15:47:49', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:17:48'),
(26, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-07 15:50:38', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:20:37'),
(27, 'ISSUE', 2, 3, 0, NULL, NULL, 10.00, '', NULL, '', NULL, 'ISSUE', 10, '2026-04-07 15:52:32', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:22:31'),
(28, 'ISSUE', 2, 3, 0, NULL, NULL, 10.00, '', NULL, '', NULL, 'ISSUE', 10, '2026-04-07 15:54:37', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:24:36'),
(29, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 9, '2026-04-07 15:54:47', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:24:46'),
(30, 'ISSUE', 3, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 11, '2026-04-07 16:09:35', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:39:34'),
(31, 'ISSUE', 1, 3, 0, NULL, NULL, 10.00, '', NULL, '', NULL, 'ISSUE', 8, '2026-04-07 16:09:46', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:39:45'),
(32, 'ISSUE', 8, 1, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 12, '2026-04-07 16:10:06', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:40:05'),
(33, 'ISSUE', 1, 1, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 13, '2026-04-07 16:13:01', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:43:00'),
(34, 'ISSUE', 8, 1, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 13, '2026-04-07 16:13:01', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:43:00'),
(35, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 1, '2026-04-07 16:21:31', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:51:30'),
(36, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 2, '2026-04-07 16:21:36', 343525, NULL, NULL, NULL, 1, '2026-04-07 10:51:35'),
(37, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 3, '2026-04-08 09:23:41', 343525, NULL, NULL, NULL, 1, '2026-04-08 03:53:41'),
(38, 'ISSUE', 8, 1, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 15, '2026-04-08 09:24:34', 343525, NULL, NULL, NULL, 1, '2026-04-08 03:54:33'),
(39, 'IID', 8, 3, NULL, NULL, NULL, 5.00, '', NULL, '', NULL, 'IID', 1, '2026-04-08 10:53:32', NULL, NULL, NULL, NULL, 1, '2026-04-08 05:23:32'),
(40, 'IID', 8, 3, NULL, NULL, NULL, 5.00, '', NULL, '', NULL, 'IID', 2, '2026-04-08 10:55:04', NULL, NULL, NULL, NULL, 1, '2026-04-08 05:25:04'),
(41, 'IID', 8, 4, NULL, NULL, NULL, 5.00, '', NULL, '', NULL, 'IID', 3, '2026-04-08 10:55:26', NULL, NULL, NULL, NULL, 1, '2026-04-08 05:25:26'),
(42, 'FGRN', 2, NULL, NULL, 3, NULL, 10.00, '', NULL, '', NULL, 'FGRN', 1, '2026-04-08 10:55:55', NULL, NULL, NULL, NULL, 1, '2026-04-08 05:25:55'),
(43, 'ISSUE', 1, 4, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 4, '2026-04-09 10:15:56', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:45:56'),
(44, 'ISSUE', 1, 4, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 5, '2026-04-09 10:16:01', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:46:01'),
(45, 'ISSUE', 4, 3, 0, NULL, NULL, 20.00, '', NULL, '', NULL, 'ISSUE', 6, '2026-04-09 10:16:04', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:46:04'),
(46, 'ISSUE', 4, 3, 0, NULL, NULL, 10.00, '', NULL, '', NULL, 'ISSUE', 6, '2026-04-09 10:16:04', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:46:04'),
(47, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 7, '2026-04-09 10:16:08', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:46:08'),
(48, 'ISSUE', 6, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 7, '2026-04-09 10:16:08', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:46:08'),
(49, 'ISSUE', 2, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 16, '2026-04-09 10:16:35', 343525, NULL, NULL, NULL, 1, '2026-04-09 04:46:35'),
(50, 'ISSUE', 1, 2, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 14, '2026-04-09 13:43:06', 343525, NULL, NULL, NULL, 1, '2026-04-09 08:13:06'),
(51, 'ISSUE', 1, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 7, '2026-04-09 13:43:10', 343525, NULL, NULL, NULL, 1, '2026-04-09 08:13:10'),
(52, 'ISSUE', 6, 3, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 7, '2026-04-09 13:43:10', 343525, NULL, NULL, NULL, 1, '2026-04-09 08:13:10'),
(53, 'ISSUE', 1, 1, 0, NULL, NULL, 1.00, '', NULL, '', NULL, 'ISSUE', 18, '2026-04-09 16:28:07', 343525, NULL, NULL, NULL, 1, '2026-04-09 10:58:07'),
(54, 'GRN', 2, NULL, NULL, 1, NULL, 1.00, '', NULL, '', NULL, 'GRN', 33, '2026-04-20 16:33:07', 343525, NULL, NULL, NULL, 1, '2026-04-20 11:03:10'),
(55, 'GRN', 1, NULL, NULL, 1, NULL, 1.00, '', NULL, '', NULL, 'GRN', 32, '2026-04-20 16:40:42', 343525, NULL, NULL, NULL, 1, '2026-04-20 11:10:44'),
(56, 'GRN', 1, NULL, NULL, 1, NULL, 1.00, '', NULL, '', NULL, 'GRN', 32, '2026-04-20 16:44:43', 343525, NULL, NULL, NULL, 1, '2026-04-20 11:14:45'),
(57, 'GRN', 1, NULL, NULL, 1, NULL, 1.00, '', NULL, '', NULL, 'GRN', 32, '2026-04-20 16:54:57', 343525, NULL, NULL, NULL, 1, '2026-04-20 11:25:00'),
(58, 'ISSUE', 7, 3, 0, NULL, NULL, 8.00, '', NULL, '', NULL, 'ISSUE', 17, '2026-04-20 16:57:02', 343525, NULL, NULL, NULL, 1, '2026-04-20 11:27:05'),
(59, 'GRN', 1, NULL, NULL, 3, NULL, 1000.00, '', NULL, '', NULL, 'GRN', 30, '2026-04-20 17:06:56', 343525, NULL, NULL, NULL, 1, '2026-04-20 11:36:58'),
(60, 'GRN', 2, NULL, NULL, 1, NULL, 1.00, NULL, NULL, NULL, NULL, 'GRN', 27, '2026-04-21 16:46:57', 343525, NULL, NULL, NULL, 1, '2026-04-21 11:16:57'),
(61, 'GRN', 2, NULL, NULL, 3, NULL, 1.00, '', NULL, '', NULL, 'GRN', 34, '2026-04-28 11:49:36', 1, NULL, NULL, NULL, 1, '2026-04-28 06:19:36'),
(62, 'GRN', 8, NULL, NULL, 3, NULL, 1.00, '', NULL, '', NULL, 'GRN', 34, '2026-04-28 11:49:36', 1, NULL, NULL, NULL, 1, '2026-04-28 06:19:36'),
(63, 'GRN', 8, NULL, NULL, 3, NULL, 1.00, '', NULL, '', NULL, 'GRN', 35, '2026-04-28 16:50:05', 1, NULL, NULL, NULL, 1, '2026-04-28 11:20:05'),
(64, 'GRN', 1, NULL, NULL, 3, NULL, 1.00, '', NULL, '', NULL, 'GRN', 35, '2026-04-28 16:50:05', 1, NULL, NULL, NULL, 1, '2026-04-28 11:20:05'),
(65, 'IID', 7, 3, NULL, NULL, NULL, 5000.00, '111111111111111', NULL, '111111111111111', NULL, 'IID', 4, '2026-05-11 15:22:08', NULL, NULL, NULL, NULL, 1, '2026-05-11 09:52:08'),
(66, 'GRN', 8, NULL, NULL, 3, NULL, 1.00, '', NULL, '', NULL, 'GRN', 35, '2026-05-21 14:39:09', 343525, NULL, NULL, NULL, 1, '2026-05-21 09:09:13'),
(67, 'GRN', 1, NULL, NULL, 3, NULL, 1.00, '', NULL, '', NULL, 'GRN', 35, '2026-05-21 14:39:09', 343525, NULL, NULL, NULL, 1, '2026-05-21 09:09:13');

-- --------------------------------------------------------

--
-- Table structure for table `stock_transfers`
--

CREATE TABLE `stock_transfers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `transfer_number` varchar(50) NOT NULL,
  `from_warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `to_warehouse_id` bigint(20) UNSIGNED NOT NULL,
  `status` tinyint(4) DEFAULT 1 COMMENT '1: Draft, 2: In Transit, 3: Received',
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `received_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_transfers`
--

INSERT INTO `stock_transfers` (`id`, `transfer_number`, `from_warehouse_id`, `to_warehouse_id`, `status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `is_active`, `received_by`, `created_at`, `updated_at`) VALUES
(1, 'TRN-000001', 1, 2, 1, 343525, NULL, NULL, NULL, 1, NULL, '2026-03-19 10:28:59', '2026-03-19 10:28:59'),
(2, 'TRN-000002', 1, 2, 1, 343525, NULL, NULL, NULL, 1, NULL, '2026-03-21 05:48:59', '2026-03-21 05:48:59'),
(3, 'TRN-000003', 3, 4, 1, 343525, NULL, NULL, NULL, 1, NULL, '2026-03-25 07:06:18', '2026-03-25 07:06:18'),
(4, 'TRN-000004', 3, 4, 1, 343525, NULL, NULL, NULL, 1, NULL, '2026-03-25 07:06:21', '2026-03-25 07:06:21');

-- --------------------------------------------------------

--
-- Table structure for table `stock_transfer_items`
--

CREATE TABLE `stock_transfer_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `transfer_id` bigint(20) UNSIGNED NOT NULL,
  `item_id` bigint(20) UNSIGNED NOT NULL,
  `quantity` decimal(15,2) NOT NULL,
  `uom` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stock_transfer_items`
--

INSERT INTO `stock_transfer_items` (`id`, `transfer_id`, `item_id`, `quantity`, `uom`) VALUES
(1, 1, 1, 1.00, '45'),
(2, 1, 2, 1.00, 'kg'),
(3, 2, 1, 1.00, '45'),
(4, 2, 2, 1.00, 'kg'),
(5, 3, 8, 5.00, 'Pcs'),
(6, 4, 8, 5.00, 'Pcs');

-- --------------------------------------------------------

--
-- Table structure for table `suppliers`
--

CREATE TABLE `suppliers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `supplier_code` varchar(50) NOT NULL,
  `supplier_name` varchar(255) NOT NULL,
  `business_registration_number` varchar(100) DEFAULT NULL,
  `business_registration_image` bigint(20) UNSIGNED DEFAULT NULL,
  `supplier_registration_type` int(11) DEFAULT NULL,
  `supplier_vat_number` varchar(50) DEFAULT NULL,
  `supplier_product_type` varchar(100) DEFAULT NULL,
  `supplier_address_line1` varchar(255) DEFAULT NULL,
  `supplier_address_line2` varchar(255) DEFAULT NULL,
  `supplier_web_address` varchar(255) DEFAULT NULL,
  `supplier_mobile_number` varchar(20) DEFAULT NULL,
  `supplier_fixedphone_number` varchar(20) DEFAULT NULL,
  `supplier_email` varchar(255) DEFAULT NULL,
  `supplier_svat_number` varchar(50) DEFAULT NULL,
  `supplier_type` int(11) DEFAULT NULL,
  `supplier_status` int(11) DEFAULT 1,
  `supplier_contact_person_name` varchar(255) DEFAULT NULL,
  `supplier_contact_person_designation` varchar(255) DEFAULT NULL,
  `supplier_contact_person_mobile_number` varchar(20) DEFAULT NULL,
  `supplier_contact_person_email` varchar(255) DEFAULT NULL,
  `supplier_bank_name` varchar(255) DEFAULT NULL,
  `supplier_bank_branch` varchar(255) DEFAULT NULL,
  `supplier_bank_account_number` varchar(50) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `suppliers`
--

INSERT INTO `suppliers` (`id`, `supplier_code`, `supplier_name`, `business_registration_number`, `business_registration_image`, `supplier_registration_type`, `supplier_vat_number`, `supplier_product_type`, `supplier_address_line1`, `supplier_address_line2`, `supplier_web_address`, `supplier_mobile_number`, `supplier_fixedphone_number`, `supplier_email`, `supplier_svat_number`, `supplier_type`, `supplier_status`, `supplier_contact_person_name`, `supplier_contact_person_designation`, `supplier_contact_person_mobile_number`, `supplier_contact_person_email`, `supplier_bank_name`, `supplier_bank_branch`, `supplier_bank_account_number`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, '001', 'Abi', '2112', 2, 2, '11', '11', '11', '11', '11', '11', '11', 'abi@gmail.com', '11', 2, 2, 'hi', 'hi', '11', 'abi@gmail.com', 'boc', 'bamba', '2112222', NULL, NULL, NULL, NULL, '2026-01-01 12:09:50', '2026-01-01 12:09:50', 1),
(2, 'shivaaa', 'ss', 'ss', 11, 11, '11', '11', '1', '11', '1', '11', '11', '11', '11', 11, 11, '11', '11', '11', '11', '11', '11', '11', NULL, NULL, NULL, NULL, '2026-01-07 12:32:08', '2026-01-07 12:32:08', 1),
(3, '0002', 'shiva', '44', NULL, NULL, '2222', NULL, '21', '32', NULL, '888888', NULL, 'sh@gmail.com', '444', NULL, 10, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-01-09 09:57:26', '2026-01-09 09:58:18', 1),
(4, 'aaa', 'aa', 'aa', NULL, NULL, 'aa', NULL, 'aa', 'aa', NULL, '-111', NULL, '11@gmail.com', 'aa', NULL, -14, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1, 1, NULL, NULL, '2026-01-13 15:16:36', '2026-01-13 15:16:36', 1),
(5, 'SUP-0001', 'Sagar', 'BN0012', NULL, NULL, NULL, NULL, '32, Negombo, Srilanka', NULL, NULL, '0771443890', NULL, 'sagar@gmail.com', NULL, NULL, 1, 'Sagar', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-03-25 12:32:17', '2026-03-25 12:32:17', 1),
(6, 'SUP-0002', 'Test Supplier', 'BR12345', NULL, NULL, NULL, NULL, 'Test Address', NULL, NULL, '0712345678', NULL, 'test@supplier.com', NULL, NULL, 1, 'Test Person', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-06 09:48:56', '2026-04-06 09:48:56', 1),
(7, 'SUP-0003', 'Test Supplier', 'BR123', NULL, NULL, NULL, NULL, '123 Test St', NULL, NULL, '0712345678', NULL, 'test_unique_123@supplier.com', NULL, NULL, 1, 'Test Person', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-28 10:48:10', '2026-04-28 10:48:10', 1),
(8, 'SUP-0004', 'Test Supplier', 'BR12345', NULL, NULL, NULL, NULL, '123 Test St', NULL, NULL, '0712345678', NULL, 'supplier@test.com', NULL, NULL, 1, 'Test Person', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-28 11:00:09', '2026-04-28 11:00:09', 1);

-- --------------------------------------------------------

--
-- Table structure for table `taxes`
--

CREATE TABLE `taxes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tax_code` varchar(50) NOT NULL,
  `tax_name` varchar(255) NOT NULL,
  `tax_rate` decimal(6,2) NOT NULL,
  `tax_description` text DEFAULT NULL,
  `start_date` date NOT NULL,
  `expire_date` date DEFAULT NULL,
  `tax_creation_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `taxes`
--

INSERT INTO `taxes` (`id`, `tax_code`, `tax_name`, `tax_rate`, `tax_description`, `start_date`, `expire_date`, `tax_creation_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, '1', '1', 1.00, '1', '2026-01-09', '2026-01-09', 1, 1, 1, NULL, NULL, '2026-01-09 10:51:57', '2026-01-09 10:51:57', 1),
(2, '20', 'New tax ', 5.00, 'new tax for permanent ', '2026-02-01', '2026-02-03', 1, 343525, 343525, NULL, NULL, '2026-02-03 10:56:53', '2026-02-03 10:56:53', 1);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` datetime DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `role` varchar(50) DEFAULT 'user',
  `deleted_at` datetime DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `email_verified_at`, `password`, `remember_token`, `is_active`, `created_at`, `updated_at`, `role`, `deleted_at`, `created_by`, `updated_by`, `deleted_by`) VALUES
(1, 'Suthan', 'suthan@gmail.com', '2025-12-31 00:00:00', '$2b$10$3o2Ke/Fvwz.eKCAAstl6XOlc2ozIOhBm4ZHApZHlat6ua40ei.SvG', '11', 1, '2025-12-30 18:30:00', '2026-01-08 05:02:20', 'admin', NULL, NULL, NULL, NULL),
(7, 'Abi', 'Abi@gmail.com', '2025-12-30 00:00:00', '', NULL, 0, '2025-12-30 05:54:56', '2026-01-24 04:10:04', 'user', '2026-01-24 09:40:04', NULL, NULL, 1),
(4444, 'sutharshan', 'suthasutha@gamil.com', '2026-01-30 00:00:00', 'onetime456', 'onetime456', 0, '2026-02-18 18:30:00', '2026-02-18 18:30:00', 'user', NULL, NULL, NULL, NULL),
(12233, 'Printer', 'print@gmail.com', '2026-01-07 00:00:00', '123545', '12345', 0, '2026-01-13 18:30:00', '2026-01-13 10:26:35', 'user', '2026-01-13 15:56:35', NULL, NULL, 343525),
(343523, 'Shiva', 'shiva@gmail.com', '2025-12-30 00:00:00', '', NULL, 0, '2025-12-30 05:59:32', '2025-12-31 10:11:26', 'user', NULL, NULL, NULL, NULL),
(343524, 'Abip', 'abip@gmail.com', NULL, '$2b$10$Cn4y14pSBZoKQvb9uPXcKe8pXRezNT3TeDj8C8xB4HSjMZ2XzuSPW', NULL, 0, '2026-01-08 06:49:21', '2026-01-24 04:06:08', 'manager', '2026-01-24 09:36:08', NULL, NULL, 1),
(343525, 'Shivaphiriyan', 'ashivaphiriyan50@gmail.com', NULL, '$2b$10$bg3k9WWqpmjWQhOYDd1uY.9MXtIYjQ8E84eap9Zot.2TcVcShMl1K', NULL, 1, '2026-01-10 06:30:15', '2026-01-10 08:12:58', 'admin', NULL, 1, 1, NULL),
(343526, 'Sanduni', 'info@viserp.io', NULL, '$2b$10$OZRozHzmBsjqH2qN/2TBp.fzbZtqR/UJTGk/Unv/13ihZueV2140a', NULL, 1, '2026-01-10 06:32:16', '2026-01-10 06:32:16', 'admin', NULL, 1, 1, NULL),
(343527, 'abilaxshan', 'abilaxshan@gmail.com', NULL, '$2b$10$QLzCB4K5TYecpNQKiv/bPuPnc.9vKOC7il7u4CWWO3xU4x8so4BQG', NULL, 1, '2026-01-12 05:39:41', '2026-01-14 05:31:21', 'manager', NULL, 1, 1, NULL),
(343529, 'System Admin', 'admin@viserp.io', NULL, '$2b$10$1tGc49NgU2aUIfSXsKGRxOiehnHV4J5qqbZpyqReZOnaPoRjA3znK', NULL, 0, '2026-01-16 08:45:31', '2026-05-23 06:55:47', 'admin', '2026-05-23 12:25:47', NULL, NULL, 343525),
(343531, 'abilaxshan', 'abi456@gmail.com', NULL, '$2b$10$b/XHE8PDcnv.Tx.TdHCtgOYpQrfKF7Pmwp5DOqsk6YFxEoTylLrLi', NULL, 1, '2026-01-24 04:12:22', '2026-01-24 04:12:22', 'user', NULL, 1, 1, NULL),
(343532, 'Thusithan', 'thusi@gmail.com', NULL, '$2b$10$qjfTPkMnplSSvYxe7yBGeuYCpJqmxZxRGdVngsQ17zARIkwvzS8lu', NULL, 1, '2026-03-25 06:49:08', '2026-03-25 06:49:08', 'customer', NULL, NULL, NULL, NULL),
(343533, 'Sagar', 'sagar@gmail.com', NULL, '$2b$10$rqd0m6WX7YqVvJnuwI575Os2fHEY3nvJagd8mqqa/gwGmXDB5FFnG', NULL, 1, '2026-03-25 07:02:18', '2026-03-25 07:02:18', 'supplier', NULL, NULL, NULL, NULL),
(343534, 'Test Supplier', 'test@supplier.com', NULL, '$2b$10$Wp5yBBrozxOLM2RUTyr26Or/cXPj7vTyZ9D2Hum8vyZUe9ABWdY9W', NULL, 1, '2026-04-06 04:18:56', '2026-04-06 04:18:56', 'supplier', NULL, NULL, NULL, NULL),
(343535, 'Test Supplier', 'test_unique_123@supplier.com', NULL, '$2b$10$itR6EGZjIWdaQ36vXGNa/.XCERa3CX93x3Dk33F22UPsY8zpRLl5u', NULL, 1, '2026-04-28 05:18:11', '2026-04-28 05:18:11', 'supplier', NULL, NULL, NULL, NULL),
(343536, 'Test Supplier', 'supplier@test.com', NULL, '$2b$10$acm2EJ5P9PC3XB1BFOlosOgo9rS9fE0qvEDTHMRnmztQ1TFKYVC3.', NULL, 1, '2026-04-28 05:30:09', '2026-04-28 05:30:09', 'supplier', NULL, NULL, NULL, NULL),
(343537, 'Admin User', 'admin@gmail.com', NULL, '$2b$10$2ajfygbWXIf2KgBGa2Gt8OTKQNF1tsMW2ZdbnIub8QCLVUuPT0dHy', NULL, 1, '2026-04-28 06:07:40', '2026-04-28 06:07:40', 'customer', NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `warehouses`
--

CREATE TABLE `warehouses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `warehouse_code` varchar(50) NOT NULL,
  `warehouse_name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `warehouse_height` decimal(10,2) DEFAULT NULL,
  `warehouse_width` decimal(10,2) DEFAULT NULL,
  `warehouse_length` decimal(10,2) DEFAULT NULL,
  `warehouse_floor_area` decimal(12,2) DEFAULT NULL,
  `warehouse_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `updated_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_by` bigint(20) UNSIGNED DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `warehouses`
--

INSERT INTO `warehouses` (`id`, `warehouse_code`, `warehouse_name`, `description`, `warehouse_height`, `warehouse_width`, `warehouse_length`, `warehouse_floor_area`, `warehouse_status`, `created_by`, `updated_by`, `deleted_by`, `deleted_at`, `created_at`, `updated_at`, `is_active`) VALUES
(1, 'WH-0001', '11', 'Ggvhvh', 555.00, 444.00, 444.00, 5.00, 127, 343525, 343525, NULL, NULL, '2026-01-21 08:13:48', '2026-01-21 08:13:48', 1),
(2, '1333', 'fft', 'tt', 44.00, 55.00, 66.00, 66.00, 55, 343525, 343525, NULL, NULL, '2026-01-21 08:14:33', '2026-01-21 08:14:33', 1),
(3, '1st', 'Samsung', 'samsung warehouse', 10.00, 100.00, 1000.00, 1.00, 1, 343525, 343525, NULL, NULL, '2026-02-03 10:57:41', '2026-02-03 10:57:41', 1),
(4, 'WH-002', 'Bamba', 'Bambalapitiya warehouse', 12.00, 1000.00, 1000.00, 10001.00, 1, 1, 1, NULL, NULL, '2026-03-21 05:55:15', '2026-03-21 05:55:15', 1),
(5, 'VWH-Sandunii', 'Distributor: Sanduniaaa (Virtual)', NULL, NULL, NULL, NULL, NULL, 1, NULL, NULL, NULL, NULL, '2026-05-22 06:14:26', '2026-05-22 06:14:26', 1);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `balance_orders`
--
ALTER TABLE `balance_orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `bo_number` (`bo_number`),
  ADD KEY `invoice_id` (`invoice_id`);

--
-- Indexes for table `balance_order_items`
--
ALTER TABLE `balance_order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `balance_order_id` (`balance_order_id`),
  ADD KEY `item_id` (`item_id`);

--
-- Indexes for table `bill_types`
--
ALTER TABLE `bill_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `billtype_code` (`billtype_code`);

--
-- Indexes for table `credit_notes`
--
ALTER TABLE `credit_notes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `credit_note_no` (`credit_note_no`),
  ADD KEY `linked_invoice_id` (`linked_invoice_id`),
  ADD KEY `return_id` (`return_id`),
  ADD KEY `return_id_2` (`return_id`);

--
-- Indexes for table `crm_catalog_items`
--
ALTER TABLE `crm_catalog_items`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `crm_price_rules`
--
ALTER TABLE `crm_price_rules`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `crm_purchase_requests`
--
ALTER TABLE `crm_purchase_requests`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `crm_request_items`
--
ALTER TABLE `crm_request_items`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `customer_credit_limit_logs`
--
ALTER TABLE `customer_credit_limit_logs`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `customer_payment_updates`
--
ALTER TABLE `customer_payment_updates`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `dd_distributions`
--
ALTER TABLE `dd_distributions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `dd_distributions_ibfk_1` (`request_id`);

--
-- Indexes for table `dd_requests`
--
ALTER TABLE `dd_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `request_number` (`request_number`);

--
-- Indexes for table `dd_request_items`
--
ALTER TABLE `dd_request_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `dd_request_items_ibfk_1` (`request_id`),
  ADD KEY `dd_request_items_ibfk_2` (`item_id`);

--
-- Indexes for table `delivery_orders`
--
ALTER TABLE `delivery_orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `do_number` (`do_number`),
  ADD KEY `invoice_id` (`invoice_id`),
  ADD KEY `dispatch_note_id` (`dispatch_note_id`),
  ADD KEY `dispatch_note_id_2` (`dispatch_note_id`),
  ADD KEY `idx_do_demand_request` (`demand_request_id`);

--
-- Indexes for table `delivery_order_items_detail`
--
ALTER TABLE `delivery_order_items_detail`
  ADD PRIMARY KEY (`id`),
  ADD KEY `delivery_order_id` (`delivery_order_id`),
  ADD KEY `invoice_item_id` (`invoice_item_id`),
  ADD KEY `dispatch_note_item_id` (`dispatch_note_item_id`),
  ADD KEY `dispatch_note_item_id_2` (`dispatch_note_item_id`);

--
-- Indexes for table `demand_forecasts`
--
ALTER TABLE `demand_forecasts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_forecast_period` (`forecast_period`,`item_id`,`warehouse_id`);

--
-- Indexes for table `demand_forecast_approvals`
--
ALTER TABLE `demand_forecast_approvals`
  ADD PRIMARY KEY (`id`),
  ADD KEY `forecast_id` (`forecast_id`);

--
-- Indexes for table `departments`
--
ALTER TABLE `departments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_department_number` (`department_number`);

--
-- Indexes for table `dispatch_notes`
--
ALTER TABLE `dispatch_notes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `dn_number` (`dn_number`),
  ADD KEY `status` (`status`),
  ADD KEY `dn_date` (`dn_date`);

--
-- Indexes for table `dispatch_note_items`
--
ALTER TABLE `dispatch_note_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `dispatch_note_id` (`dispatch_note_id`),
  ADD KEY `item_id` (`item_id`);

--
-- Indexes for table `employees`
--
ALTER TABLE `employees`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `equipments`
--
ALTER TABLE `equipments`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `fleets`
--
ALTER TABLE `fleets`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `forecast_requests`
--
ALTER TABLE `forecast_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `request_number` (`request_number`);

--
-- Indexes for table `forecast_request_items`
--
ALTER TABLE `forecast_request_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_forecast_request` (`request_id`);

--
-- Indexes for table `grn_header`
--
ALTER TABLE `grn_header`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `grn_number` (`grn_number`);

--
-- Indexes for table `grn_items`
--
ALTER TABLE `grn_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `grn_id` (`grn_id`);

--
-- Indexes for table `grn_item_batches`
--
ALTER TABLE `grn_item_batches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `grn_item_batches_ibfk_1` (`grn_item_id`);

--
-- Indexes for table `grn_item_serials`
--
ALTER TABLE `grn_item_serials`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_serial_number` (`serial_number`),
  ADD KEY `grn_item_serials_ibfk_1` (`grn_batch_id`);

--
-- Indexes for table `inventory_issues`
--
ALTER TABLE `inventory_issues`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `inventory_issue_items`
--
ALTER TABLE `inventory_issue_items`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `invoice`
--
ALTER TABLE `invoice`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_number` (`invoice_number`),
  ADD KEY `delivery_status` (`delivery_status`),
  ADD KEY `do_id` (`do_id`),
  ADD KEY `dispatch_note_id` (`dispatch_note_id`),
  ADD KEY `do_id_2` (`do_id`),
  ADD KEY `dispatch_note_id_2` (`dispatch_note_id`),
  ADD KEY `idx_invoice_demand_request` (`demand_request_id`);

--
-- Indexes for table `invoice_applied_taxes`
--
ALTER TABLE `invoice_applied_taxes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `invoice_id` (`invoice_id`),
  ADD KEY `tax_id` (`tax_id`);

--
-- Indexes for table `invoice_items`
--
ALTER TABLE `invoice_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `invoice_id` (`invoice_id`);

--
-- Indexes for table `locations`
--
ALTER TABLE `locations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `material_returns`
--
ALTER TABLE `material_returns`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `return_number` (`return_number`),
  ADD KEY `invoice_id` (`invoice_id`),
  ADD KEY `do_id` (`do_id`);

--
-- Indexes for table `material_return_items`
--
ALTER TABLE `material_return_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `return_id` (`return_id`),
  ADD KEY `item_id` (`item_id`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`id`),
  ADD KEY `email` (`email`);

--
-- Indexes for table `plants`
--
ALTER TABLE `plants`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `procurement_evaluation_criteria`
--
ALTER TABLE `procurement_evaluation_criteria`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `procurement_requests`
--
ALTER TABLE `procurement_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `pr_number` (`pr_number`);

--
-- Indexes for table `procurement_request_items`
--
ALTER TABLE `procurement_request_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `pr_id` (`pr_id`);

--
-- Indexes for table `procurement_rfqs`
--
ALTER TABLE `procurement_rfqs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `rfq_number` (`rfq_number`),
  ADD KEY `pr_id` (`pr_id`);

--
-- Indexes for table `procurement_rfq_evaluations`
--
ALTER TABLE `procurement_rfq_evaluations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `rfq_id` (`rfq_id`),
  ADD KEY `criteria_id` (`criteria_id`);

--
-- Indexes for table `procurement_rfq_items`
--
ALTER TABLE `procurement_rfq_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `rfq_id` (`rfq_id`);

--
-- Indexes for table `procurement_rfq_selections`
--
ALTER TABLE `procurement_rfq_selections`
  ADD PRIMARY KEY (`id`),
  ADD KEY `rfq_id` (`rfq_id`),
  ADD KEY `rfq_item_id` (`rfq_item_id`);

--
-- Indexes for table `procurement_rfq_suppliers`
--
ALTER TABLE `procurement_rfq_suppliers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `rfq_id` (`rfq_id`);

--
-- Indexes for table `procurement_rfq_supplier_responses`
--
ALTER TABLE `procurement_rfq_supplier_responses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `rfq_supplier_id` (`rfq_supplier_id`),
  ADD KEY `rfq_item_id` (`rfq_item_id`);

--
-- Indexes for table `production_fgrns`
--
ALTER TABLE `production_fgrns`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `fgrn_number` (`fgrn_number`),
  ADD KEY `iid_id` (`iid_id`),
  ADD KEY `job_order_id` (`job_order_id`);

--
-- Indexes for table `production_fgrn_items`
--
ALTER TABLE `production_fgrn_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fgrn_id` (`fgrn_id`);

--
-- Indexes for table `production_internal_issues`
--
ALTER TABLE `production_internal_issues`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `iid_number` (`iid_number`),
  ADD KEY `mr_id` (`mr_id`),
  ADD KEY `job_order_id` (`job_order_id`);

--
-- Indexes for table `production_internal_issue_items`
--
ALTER TABLE `production_internal_issue_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `iid_id` (`iid_id`);

--
-- Indexes for table `production_job_orders`
--
ALTER TABLE `production_job_orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `jo_number` (`jo_number`),
  ADD KEY `fk_jo_iid` (`iid_id`),
  ADD KEY `fk_jo_mr` (`mr_id`);

--
-- Indexes for table `production_material_requests`
--
ALTER TABLE `production_material_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `mr_number` (`mr_number`),
  ADD KEY `job_order_id` (`job_order_id`);

--
-- Indexes for table `production_material_request_items`
--
ALTER TABLE `production_material_request_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `mr_id` (`mr_id`);

--
-- Indexes for table `sections`
--
ALTER TABLE `sections`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `special_discounts`
--
ALTER TABLE `special_discounts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `customer_id` (`customer_id`),
  ADD KEY `invoice_id` (`invoice_id`);

--
-- Indexes for table `srm2_catalog_settings`
--
ALTER TABLE `srm2_catalog_settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_item` (`item_id`);

--
-- Indexes for table `srm2_purchase_orders`
--
ALTER TABLE `srm2_purchase_orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `po_number` (`po_number`),
  ADD KEY `srm2_purchase_orders_ibfk_1` (`supplier_id`);

--
-- Indexes for table `srm2_purchase_order_items`
--
ALTER TABLE `srm2_purchase_order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `srm2_purchase_order_items_ibfk_1` (`po_id`),
  ADD KEY `srm2_purchase_order_items_ibfk_2` (`item_id`);

--
-- Indexes for table `srm2_requests`
--
ALTER TABLE `srm2_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `request_number` (`request_number`),
  ADD KEY `srm2_requests_ibfk_1` (`supplier_id`);

--
-- Indexes for table `srm2_request_items`
--
ALTER TABLE `srm2_request_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `srm2_request_items_ibfk_1` (`request_id`),
  ADD KEY `srm2_request_items_ibfk_2` (`item_id`);

--
-- Indexes for table `srm_requests`
--
ALTER TABLE `srm_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `request_number` (`request_number`),
  ADD KEY `srm_requests_ibfk_1` (`supplier_id`);

--
-- Indexes for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `adjustment_number` (`adjustment_number`);

--
-- Indexes for table `stock_adjustment_items`
--
ALTER TABLE `stock_adjustment_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `adjustment_id` (`adjustment_id`);

--
-- Indexes for table `stock_balances`
--
ALTER TABLE `stock_balances`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_stock` (`item_id`,`warehouse_id`,`location_id`);

--
-- Indexes for table `stock_items`
--
ALTER TABLE `stock_items`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `stock_ledger`
--
ALTER TABLE `stock_ledger`
  ADD PRIMARY KEY (`id`),
  ADD KEY `item_id` (`item_id`),
  ADD KEY `warehouse_id` (`warehouse_id`),
  ADD KEY `reference_doc_id` (`reference_doc_id`);

--
-- Indexes for table `stock_transactions`
--
ALTER TABLE `stock_transactions`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `stock_transfers`
--
ALTER TABLE `stock_transfers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transfer_number` (`transfer_number`);

--
-- Indexes for table `stock_transfer_items`
--
ALTER TABLE `stock_transfer_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `transfer_id` (`transfer_id`);

--
-- Indexes for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_supplier_code` (`supplier_code`),
  ADD KEY `idx_supplier_name` (`supplier_name`),
  ADD KEY `idx_supplier_status` (`supplier_status`);

--
-- Indexes for table `taxes`
--
ALTER TABLE `taxes`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `warehouses`
--
ALTER TABLE `warehouses`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `balance_orders`
--
ALTER TABLE `balance_orders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `balance_order_items`
--
ALTER TABLE `balance_order_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `bill_types`
--
ALTER TABLE `bill_types`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `credit_notes`
--
ALTER TABLE `credit_notes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `crm_catalog_items`
--
ALTER TABLE `crm_catalog_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=36;

--
-- AUTO_INCREMENT for table `crm_price_rules`
--
ALTER TABLE `crm_price_rules`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `crm_purchase_requests`
--
ALTER TABLE `crm_purchase_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- AUTO_INCREMENT for table `crm_request_items`
--
ALTER TABLE `crm_request_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=45;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `customer_credit_limit_logs`
--
ALTER TABLE `customer_credit_limit_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `customer_payment_updates`
--
ALTER TABLE `customer_payment_updates`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `dd_distributions`
--
ALTER TABLE `dd_distributions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `dd_requests`
--
ALTER TABLE `dd_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `dd_request_items`
--
ALTER TABLE `dd_request_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `delivery_orders`
--
ALTER TABLE `delivery_orders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `delivery_order_items_detail`
--
ALTER TABLE `delivery_order_items_detail`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `demand_forecasts`
--
ALTER TABLE `demand_forecasts`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=47;

--
-- AUTO_INCREMENT for table `demand_forecast_approvals`
--
ALTER TABLE `demand_forecast_approvals`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `departments`
--
ALTER TABLE `departments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `dispatch_notes`
--
ALTER TABLE `dispatch_notes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `dispatch_note_items`
--
ALTER TABLE `dispatch_note_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `employees`
--
ALTER TABLE `employees`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `equipments`
--
ALTER TABLE `equipments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `fleets`
--
ALTER TABLE `fleets`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `forecast_requests`
--
ALTER TABLE `forecast_requests`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `forecast_request_items`
--
ALTER TABLE `forecast_request_items`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `grn_header`
--
ALTER TABLE `grn_header`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=36;

--
-- AUTO_INCREMENT for table `grn_items`
--
ALTER TABLE `grn_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=39;

--
-- AUTO_INCREMENT for table `grn_item_batches`
--
ALTER TABLE `grn_item_batches`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `grn_item_serials`
--
ALTER TABLE `grn_item_serials`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `inventory_issues`
--
ALTER TABLE `inventory_issues`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `inventory_issue_items`
--
ALTER TABLE `inventory_issue_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- AUTO_INCREMENT for table `invoice`
--
ALTER TABLE `invoice`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT for table `invoice_applied_taxes`
--
ALTER TABLE `invoice_applied_taxes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `invoice_items`
--
ALTER TABLE `invoice_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=177;

--
-- AUTO_INCREMENT for table `locations`
--
ALTER TABLE `locations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `material_returns`
--
ALTER TABLE `material_returns`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `material_return_items`
--
ALTER TABLE `material_return_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `password_resets`
--
ALTER TABLE `password_resets`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT for table `plants`
--
ALTER TABLE `plants`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `procurement_evaluation_criteria`
--
ALTER TABLE `procurement_evaluation_criteria`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `procurement_requests`
--
ALTER TABLE `procurement_requests`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `procurement_request_items`
--
ALTER TABLE `procurement_request_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `procurement_rfqs`
--
ALTER TABLE `procurement_rfqs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `procurement_rfq_evaluations`
--
ALTER TABLE `procurement_rfq_evaluations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `procurement_rfq_items`
--
ALTER TABLE `procurement_rfq_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `procurement_rfq_selections`
--
ALTER TABLE `procurement_rfq_selections`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `procurement_rfq_suppliers`
--
ALTER TABLE `procurement_rfq_suppliers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `procurement_rfq_supplier_responses`
--
ALTER TABLE `procurement_rfq_supplier_responses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `production_fgrns`
--
ALTER TABLE `production_fgrns`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `production_fgrn_items`
--
ALTER TABLE `production_fgrn_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `production_internal_issues`
--
ALTER TABLE `production_internal_issues`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `production_internal_issue_items`
--
ALTER TABLE `production_internal_issue_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `production_job_orders`
--
ALTER TABLE `production_job_orders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `production_material_requests`
--
ALTER TABLE `production_material_requests`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `production_material_request_items`
--
ALTER TABLE `production_material_request_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `sections`
--
ALTER TABLE `sections`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `special_discounts`
--
ALTER TABLE `special_discounts`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `srm2_catalog_settings`
--
ALTER TABLE `srm2_catalog_settings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `srm2_purchase_orders`
--
ALTER TABLE `srm2_purchase_orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `srm2_purchase_order_items`
--
ALTER TABLE `srm2_purchase_order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `srm2_requests`
--
ALTER TABLE `srm2_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `srm2_request_items`
--
ALTER TABLE `srm2_request_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `srm_requests`
--
ALTER TABLE `srm_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `stock_adjustment_items`
--
ALTER TABLE `stock_adjustment_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `stock_balances`
--
ALTER TABLE `stock_balances`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `stock_items`
--
ALTER TABLE `stock_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=1021;

--
-- AUTO_INCREMENT for table `stock_ledger`
--
ALTER TABLE `stock_ledger`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=25;

--
-- AUTO_INCREMENT for table `stock_transactions`
--
ALTER TABLE `stock_transactions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=68;

--
-- AUTO_INCREMENT for table `stock_transfers`
--
ALTER TABLE `stock_transfers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `stock_transfer_items`
--
ALTER TABLE `stock_transfer_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `suppliers`
--
ALTER TABLE `suppliers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `taxes`
--
ALTER TABLE `taxes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=343538;

--
-- AUTO_INCREMENT for table `warehouses`
--
ALTER TABLE `warehouses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `balance_order_items`
--
ALTER TABLE `balance_order_items`
  ADD CONSTRAINT `balance_order_items_ibfk_1` FOREIGN KEY (`balance_order_id`) REFERENCES `balance_orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `dd_distributions`
--
ALTER TABLE `dd_distributions`
  ADD CONSTRAINT `dd_distributions_ibfk_1` FOREIGN KEY (`request_id`) REFERENCES `dd_requests` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `dd_request_items`
--
ALTER TABLE `dd_request_items`
  ADD CONSTRAINT `dd_request_items_ibfk_1` FOREIGN KEY (`request_id`) REFERENCES `dd_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `dd_request_items_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `stock_items` (`id`);

--
-- Constraints for table `delivery_order_items_detail`
--
ALTER TABLE `delivery_order_items_detail`
  ADD CONSTRAINT `delivery_order_items_detail_ibfk_1` FOREIGN KEY (`delivery_order_id`) REFERENCES `delivery_orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `demand_forecast_approvals`
--
ALTER TABLE `demand_forecast_approvals`
  ADD CONSTRAINT `demand_forecast_approvals_ibfk_1` FOREIGN KEY (`forecast_id`) REFERENCES `demand_forecasts` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `dispatch_note_items`
--
ALTER TABLE `dispatch_note_items`
  ADD CONSTRAINT `dispatch_note_items_ibfk_1` FOREIGN KEY (`dispatch_note_id`) REFERENCES `dispatch_notes` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `forecast_request_items`
--
ALTER TABLE `forecast_request_items`
  ADD CONSTRAINT `fk_forecast_request` FOREIGN KEY (`request_id`) REFERENCES `forecast_requests` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `grn_items`
--
ALTER TABLE `grn_items`
  ADD CONSTRAINT `grn_items_ibfk_1` FOREIGN KEY (`grn_id`) REFERENCES `grn_header` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `grn_item_batches`
--
ALTER TABLE `grn_item_batches`
  ADD CONSTRAINT `grn_item_batches_ibfk_1` FOREIGN KEY (`grn_item_id`) REFERENCES `grn_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `grn_item_serials`
--
ALTER TABLE `grn_item_serials`
  ADD CONSTRAINT `grn_item_serials_ibfk_1` FOREIGN KEY (`grn_batch_id`) REFERENCES `grn_item_batches` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `invoice_applied_taxes`
--
ALTER TABLE `invoice_applied_taxes`
  ADD CONSTRAINT `invoice_applied_taxes_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `invoice` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `invoice_applied_taxes_ibfk_2` FOREIGN KEY (`tax_id`) REFERENCES `taxes` (`id`);

--
-- Constraints for table `invoice_items`
--
ALTER TABLE `invoice_items`
  ADD CONSTRAINT `invoice_items_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `invoice` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `material_return_items`
--
ALTER TABLE `material_return_items`
  ADD CONSTRAINT `material_return_items_ibfk_1` FOREIGN KEY (`return_id`) REFERENCES `material_returns` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_request_items`
--
ALTER TABLE `procurement_request_items`
  ADD CONSTRAINT `procurement_request_items_ibfk_1` FOREIGN KEY (`pr_id`) REFERENCES `procurement_requests` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_rfqs`
--
ALTER TABLE `procurement_rfqs`
  ADD CONSTRAINT `procurement_rfqs_ibfk_1` FOREIGN KEY (`pr_id`) REFERENCES `procurement_requests` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_rfq_evaluations`
--
ALTER TABLE `procurement_rfq_evaluations`
  ADD CONSTRAINT `procurement_rfq_evaluations_ibfk_1` FOREIGN KEY (`rfq_id`) REFERENCES `procurement_rfqs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `procurement_rfq_evaluations_ibfk_2` FOREIGN KEY (`criteria_id`) REFERENCES `procurement_evaluation_criteria` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_rfq_items`
--
ALTER TABLE `procurement_rfq_items`
  ADD CONSTRAINT `procurement_rfq_items_ibfk_1` FOREIGN KEY (`rfq_id`) REFERENCES `procurement_rfqs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_rfq_selections`
--
ALTER TABLE `procurement_rfq_selections`
  ADD CONSTRAINT `procurement_rfq_selections_ibfk_1` FOREIGN KEY (`rfq_id`) REFERENCES `procurement_rfqs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `procurement_rfq_selections_ibfk_2` FOREIGN KEY (`rfq_item_id`) REFERENCES `procurement_rfq_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_rfq_suppliers`
--
ALTER TABLE `procurement_rfq_suppliers`
  ADD CONSTRAINT `procurement_rfq_suppliers_ibfk_1` FOREIGN KEY (`rfq_id`) REFERENCES `procurement_rfqs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `procurement_rfq_supplier_responses`
--
ALTER TABLE `procurement_rfq_supplier_responses`
  ADD CONSTRAINT `procurement_rfq_supplier_responses_ibfk_1` FOREIGN KEY (`rfq_supplier_id`) REFERENCES `procurement_rfq_suppliers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `procurement_rfq_supplier_responses_ibfk_2` FOREIGN KEY (`rfq_item_id`) REFERENCES `procurement_rfq_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `production_fgrns`
--
ALTER TABLE `production_fgrns`
  ADD CONSTRAINT `production_fgrns_ibfk_1` FOREIGN KEY (`iid_id`) REFERENCES `production_internal_issues` (`id`),
  ADD CONSTRAINT `production_fgrns_ibfk_2` FOREIGN KEY (`job_order_id`) REFERENCES `production_job_orders` (`id`);

--
-- Constraints for table `production_fgrn_items`
--
ALTER TABLE `production_fgrn_items`
  ADD CONSTRAINT `production_fgrn_items_ibfk_1` FOREIGN KEY (`fgrn_id`) REFERENCES `production_fgrns` (`id`);

--
-- Constraints for table `production_internal_issues`
--
ALTER TABLE `production_internal_issues`
  ADD CONSTRAINT `production_internal_issues_ibfk_1` FOREIGN KEY (`mr_id`) REFERENCES `production_material_requests` (`id`),
  ADD CONSTRAINT `production_internal_issues_ibfk_2` FOREIGN KEY (`job_order_id`) REFERENCES `production_job_orders` (`id`);

--
-- Constraints for table `production_internal_issue_items`
--
ALTER TABLE `production_internal_issue_items`
  ADD CONSTRAINT `production_internal_issue_items_ibfk_1` FOREIGN KEY (`iid_id`) REFERENCES `production_internal_issues` (`id`);

--
-- Constraints for table `production_job_orders`
--
ALTER TABLE `production_job_orders`
  ADD CONSTRAINT `fk_jo_iid` FOREIGN KEY (`iid_id`) REFERENCES `production_internal_issues` (`id`),
  ADD CONSTRAINT `fk_jo_mr` FOREIGN KEY (`mr_id`) REFERENCES `production_material_requests` (`id`);

--
-- Constraints for table `production_material_requests`
--
ALTER TABLE `production_material_requests`
  ADD CONSTRAINT `production_material_requests_ibfk_1` FOREIGN KEY (`job_order_id`) REFERENCES `production_job_orders` (`id`);

--
-- Constraints for table `production_material_request_items`
--
ALTER TABLE `production_material_request_items`
  ADD CONSTRAINT `production_material_request_items_ibfk_1` FOREIGN KEY (`mr_id`) REFERENCES `production_material_requests` (`id`);

--
-- Constraints for table `srm2_catalog_settings`
--
ALTER TABLE `srm2_catalog_settings`
  ADD CONSTRAINT `srm2_catalog_settings_ibfk_1` FOREIGN KEY (`item_id`) REFERENCES `stock_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `srm2_purchase_orders`
--
ALTER TABLE `srm2_purchase_orders`
  ADD CONSTRAINT `srm2_purchase_orders_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`);

--
-- Constraints for table `srm2_purchase_order_items`
--
ALTER TABLE `srm2_purchase_order_items`
  ADD CONSTRAINT `srm2_purchase_order_items_ibfk_1` FOREIGN KEY (`po_id`) REFERENCES `srm2_purchase_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `srm2_purchase_order_items_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `stock_items` (`id`);

--
-- Constraints for table `srm2_requests`
--
ALTER TABLE `srm2_requests`
  ADD CONSTRAINT `srm2_requests_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`);

--
-- Constraints for table `srm2_request_items`
--
ALTER TABLE `srm2_request_items`
  ADD CONSTRAINT `srm2_request_items_ibfk_1` FOREIGN KEY (`request_id`) REFERENCES `srm2_requests` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `srm2_request_items_ibfk_2` FOREIGN KEY (`item_id`) REFERENCES `stock_items` (`id`);

--
-- Constraints for table `srm_requests`
--
ALTER TABLE `srm_requests`
  ADD CONSTRAINT `srm_requests_ibfk_1` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`);

--
-- Constraints for table `stock_adjustment_items`
--
ALTER TABLE `stock_adjustment_items`
  ADD CONSTRAINT `stock_adjustment_items_ibfk_1` FOREIGN KEY (`adjustment_id`) REFERENCES `stock_adjustments` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `stock_transfer_items`
--
ALTER TABLE `stock_transfer_items`
  ADD CONSTRAINT `stock_transfer_items_ibfk_1` FOREIGN KEY (`transfer_id`) REFERENCES `stock_transfers` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: vis_erp_db
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `customers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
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
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,'001','Shiva','2203','2204','32','daisy','1','0221122444','122334455','shiva@gmail.com','2',1.00,'21',4,NULL,NULL,NULL,NULL,'2026-01-04 22:37:01','2026-01-04 22:37:01',1),(2,'22','fffffff','11','dd','11','fhieff','11','111','11','11','11',11.00,'111',11,NULL,NULL,NULL,NULL,'2026-01-06 17:02:48','2026-01-08 07:18:43',1),(3,'Sanduni','Sanduni','aa','aa','ss','ss','ss','sss','ss','sss','ss',4.00,'ss',3,NULL,NULL,NULL,NULL,'2026-01-06 11:35:40','2026-01-06 11:35:40',1),(4,'ssss','ddd','11','dd','11','fhieff','11','111','11','11','11',11.00,'111',11,NULL,NULL,NULL,NULL,'2026-01-07 01:38:29','2026-01-07 01:38:29',1),(5,'abiiiiii','dfdzvz','54444','55','565665','111','11','11','22','adfz','211',201.00,'212',127,NULL,NULL,NULL,NULL,'2026-01-07 04:47:09','2026-01-07 04:47:09',1),(6,'11','afgaa','aa','aa','aa','aa','aa','1344','4111','aaa','aa',2.00,'aa',2,NULL,NULL,NULL,NULL,'2026-01-07 10:27:23','2026-01-07 10:27:23',1),(7,'Sandunii','Sanduniaaa','11','ww','11','11','ss','ww','ss','ww','ss',4.00,'ss',-1,NULL,NULL,NULL,NULL,'2026-01-07 10:36:44','2026-01-08 03:56:16',1),(8,'11','cha','ss','ss','ss','sd','sd','sd','sd','sd','ss',2.00,'sd',1,NULL,NULL,NULL,NULL,'2026-01-08 06:03:45','2026-01-08 06:03:45',1),(9,'CUS-0012','ererfa','erff11','111','rfsfsf','sdfsdf','sdfs','10','11','sfdsf','fdss',3.00,NULL,2,NULL,NULL,NULL,NULL,'2026-01-08 06:27:27','2026-01-08 06:27:27',1),(10,'CUS-0013',',mmmm',NULL,NULL,'nnnn',NULL,'nnnn','4444',NULL,NULL,NULL,NULL,NULL,1,NULL,NULL,NULL,NULL,'2026-01-08 06:28:06','2026-01-08 06:28:06',1),(11,'CUS-0014','dfrsrf','erfs','erfs','srefsser','sfrsd','sfrs','1','-2','dasfa@gmail.com','srfs',-3.00,'444',-13,NULL,NULL,NULL,NULL,'2026-01-08 06:46:51','2026-01-08 06:46:51',1),(12,'CUS-0015','gfyfyi','gfhf','gjy','jgkj','hgj','hfjf','888888888886','444443','hjh@gmail.com','gggggg',2.00,NULL,127,NULL,NULL,NULL,'2026-01-09 05:38:43','2026-01-08 07:44:57','2026-01-09 05:38:43',0),(13,'CUS-0016','shiva','cod221','cod223','32','34','sw','007782000','8765432','suh@gmail.com','sec',1120000.00,'20000',4,NULL,NULL,NULL,NULL,'2026-01-09 04:24:16','2026-01-09 04:24:16',1);
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `departments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `department_number` varchar(50) NOT NULL,
  `department_name` varchar(150) NOT NULL,
  `department_description` text DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `department_status` tinyint(1) NOT NULL DEFAULT 1,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_department_number` (`department_number`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` VALUES (2,'456','Ict department ','work and work','welcome to the job',7,4,-3,0,'0000-00-00 00:00:00','2026-01-01 11:54:49','2026-01-01 11:54:49',1),(3,'DEP-0457','Internal Test Dept',NULL,NULL,NULL,NULL,1,NULL,NULL,'2026-01-08 10:46:34','2026-01-08 10:46:34',1),(4,'DEP-0458','Internal Test Dept 2',NULL,NULL,NULL,NULL,1,NULL,NULL,'2026-01-08 10:52:59','2026-01-08 10:52:59',1),(5,'ICT','Supply and logistics','bambalapitty','welcome to the job',NULL,NULL,1,NULL,NULL,'2026-01-08 16:09:23','2026-01-08 16:10:47',1);
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `employees` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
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
  `employee_type_id` bigint(20) unsigned DEFAULT NULL,
  `section_id` bigint(20) unsigned DEFAULT NULL,
  `department_id` bigint(20) unsigned DEFAULT NULL,
  `join_date` date DEFAULT NULL,
  `last_date` date DEFAULT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `remark` text DEFAULT NULL,
  `role_id` bigint(20) unsigned DEFAULT NULL,
  `responsibility` varchar(255) DEFAULT NULL,
  `fleet_number` bigint(20) unsigned DEFAULT NULL,
  `employee_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employees`
--

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `equipments`
--

DROP TABLE IF EXISTS `equipments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `equipments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `equipment_code` varchar(50) NOT NULL,
  `stock_number` varchar(50) DEFAULT NULL,
  `equipment_name` varchar(255) NOT NULL,
  `po_number` varchar(100) DEFAULT NULL,
  `grn_number` varchar(100) DEFAULT NULL,
  `equipment_description` text DEFAULT NULL,
  `equipment_type` bigint(20) unsigned DEFAULT NULL,
  `power_source` bigint(20) unsigned DEFAULT NULL,
  `equipment_registration_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `equipments`
--

LOCK TABLES `equipments` WRITE;
/*!40000 ALTER TABLE `equipments` DISABLE KEYS */;
/*!40000 ALTER TABLE `equipments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `fleets`
--

DROP TABLE IF EXISTS `fleets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `fleets` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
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
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted` tinyint(1) DEFAULT 0,
  `deleted_at` datetime DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `fleets`
--

LOCK TABLES `fleets` WRITE;
/*!40000 ALTER TABLE `fleets` DISABLE KEYS */;
INSERT INTO `fleets` VALUES (1,'23','Iron','25902','steel','full steal',3,'petrol',8.00,'steal','11',NULL,NULL,NULL,NULL,NULL,NULL,'2026-01-08','2026-01-10',NULL,NULL,NULL,'2026-01-07','2026-01-30',NULL,NULL,NULL,NULL,NULL,0,NULL,1),(2,'21','Truck','002','bmw','car',999,'D',1000.00,'car','2006','car',2001,'blue','1500','21122200','2123453209','2026-01-08','2026-01-08',10000.00,'slic','tax','2026-01-08','2026-01-08',10000.00,NULL,NULL,NULL,NULL,0,NULL,1),(3,'23','Car','2122','222','2222',222,'d',2222.00,'2222','2222','22222',2222,'22','222','2222','2222','2026-01-09','2026-01-09',2222.00,'2222','22222','2026-01-09','2026-01-09',222.00,NULL,NULL,NULL,NULL,0,NULL,1);
/*!40000 ALTER TABLE `fleets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_resets`
--

DROP TABLE IF EXISTS `password_resets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `password_resets` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `otp` varchar(6) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_by` int(11) DEFAULT NULL,
  `updated_by` int(11) DEFAULT NULL,
  `deleted_by` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_resets`
--

LOCK TABLES `password_resets` WRITE;
/*!40000 ALTER TABLE `password_resets` DISABLE KEYS */;
INSERT INTO `password_resets` VALUES (3,'info@viserp.io','692346','2026-01-10 12:15:54','2026-01-10 06:35:52',NULL,NULL,NULL),(28,'ashivaphiriyan50@gmail.com','934642','2026-01-10 13:54:59','2026-01-10 08:14:58',NULL,NULL,NULL);
/*!40000 ALTER TABLE `password_resets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `plants`
--

DROP TABLE IF EXISTS `plants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `plants` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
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
  `warehouse_code` bigint(20) unsigned DEFAULT NULL,
  `condition` varchar(50) DEFAULT NULL,
  `tag_number` varchar(100) DEFAULT NULL,
  `size` decimal(10,2) DEFAULT NULL,
  `weight` decimal(10,2) DEFAULT NULL,
  `output` varchar(100) DEFAULT NULL,
  `plant_registration_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `plants`
--

LOCK TABLES `plants` WRITE;
/*!40000 ALTER TABLE `plants` DISABLE KEYS */;
/*!40000 ALTER TABLE `plants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sections`
--

DROP TABLE IF EXISTS `sections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sections` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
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
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sections`
--

LOCK TABLES `sections` WRITE;
/*!40000 ALTER TABLE `sections` DISABLE KEYS */;
INSERT INTO `sections` VALUES (1,'1','11','11','1','1',NULL,NULL,1,NULL,NULL,'2026-01-09 10:31:56','2026-01-09 10:32:40',1);
/*!40000 ALTER TABLE `sections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_items`
--

DROP TABLE IF EXISTS `stock_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `stock_items` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `stock_number` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `unit` varchar(50) DEFAULT NULL,
  `cost_price` decimal(12,2) DEFAULT NULL,
  `barcode` varchar(100) DEFAULT NULL,
  `keyword` varchar(255) DEFAULT NULL,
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
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_items`
--

LOCK TABLES `stock_items` WRITE;
/*!40000 ALTER TABLE `stock_items` DISABLE KEYS */;
INSERT INTO `stock_items` VALUES (1,'one way','the way','45',3.00,'mnbvbj','jgjhch','ngkhgh','bmbhjvb','kjhjbulh','nmvbh','kjblj','jhvjlv',6,5,-3,'bhigk',2,NULL,NULL,NULL,NULL,'fine','hhh','jyhjjhhjh','b','hhh','jjhh',56.00,'4555','hhhh','2026-01-28','2027-10-06','jjjjh','bbbbbb','hhhhhh',1,NULL,1,NULL,'2026-01-07 05:34:53','2026-01-07 05:34:53',1),(2,'100','swert','kg',122345.00,'sw3476','ss','we','d','222','de33','swer','ger',10,98,100,'221',11,NULL,NULL,NULL,NULL,'222','22','222','222','222','222',2222.00,'222','2222','2026-01-09','2026-01-09','sedrg','dertt','gtgr',1,NULL,1,NULL,'2026-01-09 04:20:22','2026-01-09 04:20:22',1);
/*!40000 ALTER TABLE `stock_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `suppliers` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `supplier_code` varchar(50) NOT NULL,
  `supplier_name` varchar(255) NOT NULL,
  `business_registration_number` varchar(100) DEFAULT NULL,
  `business_registration_image` bigint(20) unsigned DEFAULT NULL,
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
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `idx_supplier_code` (`supplier_code`),
  KEY `idx_supplier_name` (`supplier_name`),
  KEY `idx_supplier_status` (`supplier_status`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
INSERT INTO `suppliers` VALUES (1,'001','Abi','2112',2,2,'11','11','11','11','11','11','11','abi@gmail.com','11',2,2,'hi','hi','11','abi@gmail.com','boc','bamba','2112222',NULL,NULL,NULL,NULL,'2026-01-01 12:09:50','2026-01-01 12:09:50',1),(2,'shivaaa','ss','ss',11,11,'11','11','1','11','1','11','11','11','11',11,11,'11','11','11','11','11','11','11',NULL,NULL,NULL,NULL,'2026-01-07 12:32:08','2026-01-07 12:32:08',1),(3,'0002','shiva','44',NULL,NULL,'2222',NULL,'21','32',NULL,'888888',NULL,'sh@gmail.com','444',NULL,10,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-01-09 09:57:26','2026-01-09 09:58:18',1);
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `taxes`
--

DROP TABLE IF EXISTS `taxes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `taxes` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tax_code` varchar(50) NOT NULL,
  `tax_name` varchar(255) NOT NULL,
  `tax_rate` decimal(6,2) NOT NULL,
  `tax_description` text DEFAULT NULL,
  `start_date` date NOT NULL,
  `expire_date` date DEFAULT NULL,
  `tax_creation_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `taxes`
--

LOCK TABLES `taxes` WRITE;
/*!40000 ALTER TABLE `taxes` DISABLE KEYS */;
INSERT INTO `taxes` VALUES (1,'1','1',1.00,'1','2026-01-09','2026-01-09',1,1,1,NULL,NULL,'2026-01-09 10:51:57','2026-01-09 10:51:57',1);
/*!40000 ALTER TABLE `taxes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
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
  `deleted_by` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=343527 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Suthan','suthan@gmail.com','2025-12-31 00:00:00','$2b$10$3o2Ke/Fvwz.eKCAAstl6XOlc2ozIOhBm4ZHApZHlat6ua40ei.SvG','11',1,'2025-12-30 18:30:00','2026-01-08 05:02:20','admin',NULL,NULL,NULL,NULL),(7,'Abi','Abi@gmail.com','2025-12-30 00:00:00','',NULL,1,'2025-12-30 05:54:56','2025-12-30 05:54:56','user',NULL,NULL,NULL,NULL),(4444,'sutharshan','suthasutha@gamil.com','2026-01-30 00:00:00','onetime456','onetime456',0,'2026-02-18 18:30:00','2026-02-18 18:30:00','user',NULL,NULL,NULL,NULL),(12233,'Printer','print@gmail.com','2026-01-07 00:00:00','123545','12345',0,'2026-01-13 18:30:00','2026-01-28 18:30:00','user',NULL,NULL,NULL,NULL),(343523,'Shiva','shiva@gmail.com','2025-12-30 00:00:00','',NULL,0,'2025-12-30 05:59:32','2025-12-31 10:11:26','user',NULL,NULL,NULL,NULL),(343524,'Abip','abip@gmail.com',NULL,'$2b$10$Cn4y14pSBZoKQvb9uPXcKe8pXRezNT3TeDj8C8xB4HSjMZ2XzuSPW',NULL,1,'2026-01-08 06:49:21','2026-01-08 06:49:21','manager',NULL,NULL,NULL,NULL),(343525,'Shivaphiriyan','ashivaphiriyan50@gmail.com',NULL,'$2b$10$bg3k9WWqpmjWQhOYDd1uY.9MXtIYjQ8E84eap9Zot.2TcVcShMl1K',NULL,1,'2026-01-10 06:30:15','2026-01-10 08:12:58','admin',NULL,1,1,NULL),(343526,'Sanduni','info@viserp.io',NULL,'$2b$10$OZRozHzmBsjqH2qN/2TBp.fzbZtqR/UJTGk/Unv/13ihZueV2140a',NULL,1,'2026-01-10 06:32:16','2026-01-10 06:32:16','admin',NULL,1,1,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouses`
--

DROP TABLE IF EXISTS `warehouses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `warehouses` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `warehouse_code` varchar(50) NOT NULL,
  `warehouse_name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `warehouse_height` decimal(10,2) DEFAULT NULL,
  `warehouse_width` decimal(10,2) DEFAULT NULL,
  `warehouse_length` decimal(10,2) DEFAULT NULL,
  `warehouse_floor_area` decimal(12,2) DEFAULT NULL,
  `warehouse_status` tinyint(4) DEFAULT 1,
  `created_by` bigint(20) unsigned DEFAULT NULL,
  `updated_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_by` bigint(20) unsigned DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `is_active` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouses`
--

LOCK TABLES `warehouses` WRITE;
/*!40000 ALTER TABLE `warehouses` DISABLE KEYS */;
/*!40000 ALTER TABLE `warehouses` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-01-11 10:02:15

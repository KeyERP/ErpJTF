# Inventory Management System - Database Schema

This document outlines the Entity-Relationship (ER) diagram for the Inventory Management module.

## ER Diagram
```mermaid
erDiagram
    stock_items {
        bigint[20]_unsigned id
        varchar[100] stock_number
        text description
        varchar[50] unit
        decimal[12,2] cost_price
        varchar[100] barcode
        varchar[255] keyword
        varchar[100] group
        varchar[100] class
        varchar[100] serial_number
        varchar[100] part_number
        varchar[100] model
        varchar[100] make
        int[11] minimum_qty
        int[11] maximum_qty
        int[11] re_order_level
        varchar[100] substitute_stock_number
        bigint[20] enduser
        bigint[20] created_by
        bigint[20] verified_by
        bigint[20] approved_by
        bigint[20] updated_by
        varchar[50] stock_item_grade
        varchar[50] stock_item_chem_c
        varchar[50] stock_item_chem_mn
        varchar[50] stock_item_mech_ys
        varchar[50] stock_item_mech_ts
        varchar[50] stock_item_mech_el
        decimal[10,2] stock_item_physical_weight
        varchar[50] stock_item_physical_width
        varchar[50] stock_item_physical_thickness
        date stock_item_date_of_mfr
        date stock_item_date_of_expiry
        text stock_item_special_ins
        varchar[255] stock_item_storage_method
        varchar[255] stock_item_handling_method
        tinyint[1] stock_item_inspection_required
        bigint[20] deleted_by
        tinyint[1] stock_items_status
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
        tinyint[1] is_active
    }
    stock_balances {
        bigint[20]_unsigned id
        bigint[20]_unsigned item_id
        bigint[20]_unsigned warehouse_id
        bigint[20]_unsigned location_id
        varchar[100] lot_number
        varchar[100] batch_number
        varchar[100] serial_number
        date expiry_date
        decimal[15,2] qty_on_hand
        decimal[15,2] qty_reserved
        bigint[20]_unsigned created_by
        bigint[20]_unsigned updated_by
        bigint[20]_unsigned deleted_by
        timestamp deleted_at
        tinyint[1] is_active
        timestamp created_at
        timestamp updated_at
    }
    stock_transactions {
        bigint[20]_unsigned id
        varchar[50] txn_type
        bigint[20]_unsigned item_id
        bigint[20]_unsigned from_warehouse_id
        bigint[20]_unsigned from_location_id
        bigint[20]_unsigned to_warehouse_id
        bigint[20]_unsigned to_location_id
        decimal[15,2] quantity
        varchar[100] lot_number
        varchar[100] batch_number
        varchar[100] serial_number
        date expiry_date
        varchar[50] reference_doc_type
        bigint[20]_unsigned reference_doc_id
        datetime txn_date
        bigint[20]_unsigned created_by
        bigint[20]_unsigned updated_by
        bigint[20]_unsigned deleted_by
        timestamp deleted_at
        tinyint[1] is_active
        timestamp created_at
    }
    inventory_issues {
        bigint[20]_unsigned id
        varchar[50] issue_number
        date issue_date
        bigint[20]_unsigned warehouse_id
        bigint[20]_unsigned to_department_id
        bigint[20]_unsigned to_customer_id
        varchar[50] issue_type
        tinyint[4] status
        bigint[20]_unsigned created_by
        bigint[20]_unsigned updated_by
        timestamp created_at
        timestamp updated_at
    }
    inventory_issue_items {
        bigint[20]_unsigned id
        bigint[20]_unsigned issue_id
        bigint[20]_unsigned item_id
        decimal[15,2] quantity
        varchar[50] uom
        varchar[100] lot_number
        varchar[100] serial_number
        bigint[20]_unsigned location_id
    }
    warehouses {
        bigint[20]_unsigned id
        varchar[50] warehouse_code
        varchar[255] warehouse_name
        text description
        decimal[10,2] warehouse_height
        decimal[10,2] warehouse_width
        decimal[10,2] warehouse_length
        decimal[12,2] warehouse_floor_area
        tinyint[4] warehouse_status
        bigint[20]_unsigned created_by
        bigint[20]_unsigned updated_by
        bigint[20]_unsigned deleted_by
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
        tinyint[1] is_active
    }
    locations {
        bigint[20]_unsigned id
        bigint[20]_unsigned warehouse_id
        varchar[50] location_code
        varchar[100] location_name
        tinyint[1] is_active
        timestamp created_at
        timestamp updated_at
    }

    stock_balances ||--o{ stock_items : "item_id"
    stock_balances ||--o{ warehouses : "warehouse_id"

    stock_transactions ||--o{ stock_items : "item_id"
    stock_transactions ||--o{ warehouses : "from_warehouse_id/to"
    stock_transactions ||--o{ locations : "from_location_id/to"

    inventory_issues ||--o{ warehouses : "from_warehouse_id"
    inventory_issue_items ||--o{ inventory_issues : "issue_id"
    inventory_issue_items ||--o{ stock_items : "item_id"
    
    inventory_grn ||--o{ warehouses : "warehouse_id"
    inventory_grn_items ||--o{ inventory_grn : "grn_id"
    inventory_grn_items ||--o{ stock_items : "item_id"
```


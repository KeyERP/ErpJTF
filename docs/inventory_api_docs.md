# Inventory Management System - API Documentation

The Inventory module is built over RESTful architecture and requires JWT Authentication for all endpoints. Base URL: `/api/inventory`

## 1. Authentication
All endpoints require a valid JWT passed in the `Authorization` header.
\`\`\`http
Authorization: Bearer <your_token>
\`\`\`

## 2. Dashboard APIs

### `GET /api/inventory/dashboard/stats`
Fetches high-level metrics for the entire inventory system.
- **Query Params**: None
- **Response**:
    \`\`\`json
    {
      "success": true,
      "data": {
        "totalItems": 1500,
        "totalValue": 450000.50,
        "lowStockItems": 12,
        "pendingIssues": 5
      }
    }
    \`\`\`

## 3. Stock Balances APIs

### `GET /api/inventory/balances`
Fetches a list of stock balances grouped by warehouse and item.
- **Response**:
    \`\`\`json
    {
      "success": true,
      "data": [
        {
          "id": 1,
          "item_id": 101,
          "item_name": "Sample Item",
          "warehouse_id": 5,
          "warehouse_name": "Main Warehouse",
          "qty_on_hand": 100,
          "qty_reserved": 0
        }
      ]
    }
    \`\`\`

### `POST /api/inventory/balances`
Creates or updates the stock balance for an item in a specific warehouse.
- **Body**:
    \`\`\`json
    {
      "item_name": "Sample Item",
      "warehouse_name": "Main Warehouse",
      "qty_on_hand": 150,
      "qty_reserved": 10
    }
    \`\`\`
- **Response**: `{ "success": true, "message": "Stock balance saved successfully" }`

## 4. Picking & Strategy APIs

### `GET /api/inventory/suggest-picks`
AI-based or rule-based strategy to pick stock for issues.
- **Query Params**:
  - `item_id` (Integer): Required. ID of the stock item.
  - `warehouse_id` (Integer): Required. Warehouse ID.
  - `qty` (Decimal): Required. The quantity needed.
  - `strategy` (String): Optional. Expected values: `FIFO`, `LIFO`, `FEFO` (default is `FIFO`).
- **Response**:
    \`\`\`json
    {
      "success": true,
      "data": [
        {
          "lot_number": "L-2023-11",
          "serial_number": "SN-001",
          "qty_to_pick": 10,
          "location_id": 4
        }
      ]
    }
    \`\`\`

## 5. Report APIs (via `/api/reports`)

Base URL: `/api/reports/inventory`

### `GET /valuation`
Gets complete item valuation across warehouses.
**Optional Query Params**: `format` (json/excel/pdf)

### `GET /activity_history`
Returns transaction timelines.
**Query Params**: `startDate`, `endDate`, `itemId`, `locationId`

### `GET /fast_moving` & `/slow_moving`
Returns top 10 fast or slow moving items based on issue volume.
**Query Params**: `startDate`, `endDate`

### `GET /customer_issuance`
Provides quantity aggregated by customer.

### `GET /location_issuance`
Provides issue quantity metrics grouped by locations.

## Note on PDF/Excel Exports
By adding `&format=excel` or `&format=pdf` to any `/api/reports/...` endpoints, the API overrides JSON output and directly pushes the binary file as an attachment.

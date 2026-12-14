# Database schema guide for text-to-SQL

The application uses Microsoft SQL Server database `SpringLab`, with all application tables in the `dbo` schema. Generate **one read-only SQL Server `SELECT` statement** per request. Use only these tables; do not generate DDL, DML, stored procedures, cross-database references, comments, or multiple statements. Identifiers are case-insensitive.

## Tables and relationships

### `dbo.students`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Student primary key |
| `name` | `NVARCHAR(200)` | Student full name |
| `email` | `NVARCHAR(320)` | Unique email address |

### `dbo.suppliers`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Supplier primary key |
| `name` | `NVARCHAR(200)` | Supplier name |
| `email` | `NVARCHAR(320)` | Contact email; nullable |
| `phone` | `NVARCHAR(40)` | Contact phone; nullable |

### `dbo.warehouses`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Warehouse primary key |
| `name` | `NVARCHAR(200)` | Warehouse name |
| `location` | `NVARCHAR(300)` | City or address |

### `dbo.products`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Product primary key |
| `sku` | `NVARCHAR(64)` | Unique stock keeping unit |
| `name` | `NVARCHAR(200)` | Product name |
| `category` | `NVARCHAR(100)` | Product category |
| `unit_price` | `DECIMAL(18,2)` | Current unit selling price |
| `supplier_id` | `BIGINT` | Foreign key to `suppliers.id` |

### `dbo.inventory`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Inventory row primary key |
| `product_id` | `BIGINT` | Foreign key to `products.id` |
| `warehouse_id` | `BIGINT` | Foreign key to `warehouses.id` |
| `quantity` | `INT` | Current on-hand units |
| `reorder_level` | `INT` | Reorder when stock is at or below this level |

There is at most one inventory row per `(product_id, warehouse_id)`.

### `dbo.purchase_orders`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Purchase order primary key |
| `supplier_id` | `BIGINT` | Foreign key to `suppliers.id` |
| `warehouse_id` | `BIGINT` | Destination warehouse; FK to `warehouses.id` |
| `order_date` | `DATE` | Date the order was placed |
| `status` | `NVARCHAR(30)` | Example: `RECEIVED`, `OPEN`, `CANCELLED` |

### `dbo.purchase_order_items`

| Column | Type | Meaning |
|---|---|---|
| `id` | `BIGINT` | Purchase order line primary key |
| `purchase_order_id` | `BIGINT` | Foreign key to `purchase_orders.id` |
| `product_id` | `BIGINT` | Foreign key to `products.id` |
| `quantity` | `INT` | Units ordered |
| `unit_cost` | `DECIMAL(18,2)` | Cost per unit for this order line |

## Query patterns

Join inventory to products and warehouses to report stock:

```sql
SELECT p.sku, p.name AS product_name, w.name AS warehouse_name,
       i.quantity, i.reorder_level
FROM dbo.inventory AS i
JOIN dbo.products AS p ON p.id = i.product_id
JOIN dbo.warehouses AS w ON w.id = i.warehouse_id
ORDER BY p.name, w.name
```

For purchase totals, multiply `purchase_order_items.quantity` by
`purchase_order_items.unit_cost`. The application caps result rows and query
execution time; prefer aggregates and filters for large reports.

# Database schema overview

The SQL Server schema is installed by `src/main/resources/db/schema.sql`.
Data types, relationships, and text-to-SQL rules are documented in
[`schemadb.md`](./schemadb.md).

| Table | Purpose |
|---|---|
| `students` | Student API records |
| `suppliers` | Product suppliers and contact details |
| `warehouses` | Warehouse locations |
| `products` | Product catalog and supplier relationship |
| `inventory` | On-hand quantity and reorder level by product/warehouse |
| `purchase_orders` | Supplier orders and destination warehouse |
| `purchase_order_items` | Product quantities and costs on each order |

Key relationships: products belong to suppliers; inventory joins products to
warehouses; purchase orders belong to suppliers and warehouses; order items
reference their purchase order and product.

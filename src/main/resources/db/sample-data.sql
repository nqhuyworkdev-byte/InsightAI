IF NOT EXISTS (SELECT 1 FROM dbo.students WHERE email = N'an@example.com')
    INSERT INTO dbo.students (name, email) VALUES (N'Nguyen Van An', N'an@example.com');
IF NOT EXISTS (SELECT 1 FROM dbo.students WHERE email = N'binh@example.com')
    INSERT INTO dbo.students (name, email) VALUES (N'Tran Thi Binh', N'binh@example.com');

IF NOT EXISTS (SELECT 1 FROM dbo.suppliers WHERE name = N'Cong ty Thiet bi Sao Viet')
    INSERT INTO dbo.suppliers (name, email, phone)
    VALUES (N'Cong ty Thiet bi Sao Viet', N'sales@saoviet.example', N'0901000001');
IF NOT EXISTS (SELECT 1 FROM dbo.suppliers WHERE name = N'Cong ty Van phong Minh Chau')
    INSERT INTO dbo.suppliers (name, email, phone)
    VALUES (N'Cong ty Van phong Minh Chau', N'contact@minhchau.example', N'0901000002');

IF NOT EXISTS (SELECT 1 FROM dbo.warehouses WHERE name = N'Kho Ha Noi')
    INSERT INTO dbo.warehouses (name, location) VALUES (N'Kho Ha Noi', N'Ha Noi');
IF NOT EXISTS (SELECT 1 FROM dbo.warehouses WHERE name = N'Kho Ho Chi Minh')
    INSERT INTO dbo.warehouses (name, location) VALUES (N'Kho Ho Chi Minh', N'TP Ho Chi Minh');

IF NOT EXISTS (SELECT 1 FROM dbo.products WHERE sku = N'LAP-001')
    INSERT INTO dbo.products (sku, name, category, unit_price, supplier_id)
    SELECT N'LAP-001', N'Laptop van phong', N'Dien tu', 18500000, id
    FROM dbo.suppliers WHERE name = N'Cong ty Thiet bi Sao Viet';
IF NOT EXISTS (SELECT 1 FROM dbo.products WHERE sku = N'MOU-001')
    INSERT INTO dbo.products (sku, name, category, unit_price, supplier_id)
    SELECT N'MOU-001', N'Chuot khong day', N'Phu kien', 350000, id
    FROM dbo.suppliers WHERE name = N'Cong ty Thiet bi Sao Viet';
IF NOT EXISTS (SELECT 1 FROM dbo.products WHERE sku = N'PEN-001')
    INSERT INTO dbo.products (sku, name, category, unit_price, supplier_id)
    SELECT N'PEN-001', N'But bi xanh', N'Van phong pham', 5000, id
    FROM dbo.suppliers WHERE name = N'Cong ty Van phong Minh Chau';

IF NOT EXISTS (SELECT 1 FROM dbo.inventory)
BEGIN
    INSERT INTO dbo.inventory (product_id, warehouse_id, quantity, reorder_level)
    SELECT p.id, w.id, v.quantity, v.reorder_level
    FROM (VALUES
        (N'LAP-001', N'Kho Ha Noi', 12, 4),
        (N'LAP-001', N'Kho Ho Chi Minh', 5, 3),
        (N'MOU-001', N'Kho Ha Noi', 40, 10),
        (N'MOU-001', N'Kho Ho Chi Minh', 6, 8),
        (N'PEN-001', N'Kho Ha Noi', 250, 50)
    ) AS v(sku, warehouse_name, quantity, reorder_level)
    JOIN dbo.products p ON p.sku = v.sku
    JOIN dbo.warehouses w ON w.name = v.warehouse_name;
END;

IF NOT EXISTS (SELECT 1 FROM dbo.purchase_orders)
BEGIN
    INSERT INTO dbo.purchase_orders (supplier_id, warehouse_id, order_date, status)
    SELECT s.id, w.id, '2026-01-15', N'RECEIVED'
    FROM dbo.suppliers s CROSS JOIN dbo.warehouses w
    WHERE s.name = N'Cong ty Thiet bi Sao Viet' AND w.name = N'Kho Ha Noi';

    INSERT INTO dbo.purchase_order_items (purchase_order_id, product_id, quantity, unit_cost)
    SELECT po.id, p.id, 10, 17000000
    FROM dbo.purchase_orders po
    JOIN dbo.products p ON p.sku = N'LAP-001'
    WHERE po.order_date = '2026-01-15' AND po.status = N'RECEIVED';
END;

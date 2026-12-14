IF OBJECT_ID(N'dbo.students', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.students (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        email NVARCHAR(320) NOT NULL UNIQUE
    );
END;

IF OBJECT_ID(N'dbo.suppliers', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.suppliers (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        email NVARCHAR(320) NULL,
        phone NVARCHAR(40) NULL
    );
END;

IF OBJECT_ID(N'dbo.warehouses', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.warehouses (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        location NVARCHAR(300) NOT NULL
    );
END;

IF OBJECT_ID(N'dbo.products', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.products (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        sku NVARCHAR(64) NOT NULL UNIQUE,
        name NVARCHAR(200) NOT NULL,
        category NVARCHAR(100) NOT NULL,
        unit_price DECIMAL(18,2) NOT NULL,
        supplier_id BIGINT NOT NULL,
        CONSTRAINT FK_products_suppliers FOREIGN KEY (supplier_id) REFERENCES dbo.suppliers(id),
        CONSTRAINT CK_products_unit_price CHECK (unit_price >= 0)
    );
END;

IF OBJECT_ID(N'dbo.inventory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.inventory (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        product_id BIGINT NOT NULL,
        warehouse_id BIGINT NOT NULL,
        quantity INT NOT NULL,
        reorder_level INT NOT NULL,
        CONSTRAINT UQ_inventory_product_warehouse UNIQUE (product_id, warehouse_id),
        CONSTRAINT FK_inventory_products FOREIGN KEY (product_id) REFERENCES dbo.products(id),
        CONSTRAINT FK_inventory_warehouses FOREIGN KEY (warehouse_id) REFERENCES dbo.warehouses(id),
        CONSTRAINT CK_inventory_quantity CHECK (quantity >= 0),
        CONSTRAINT CK_inventory_reorder_level CHECK (reorder_level >= 0)
    );
END;

IF OBJECT_ID(N'dbo.purchase_orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.purchase_orders (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        supplier_id BIGINT NOT NULL,
        warehouse_id BIGINT NOT NULL,
        order_date DATE NOT NULL,
        status NVARCHAR(30) NOT NULL,
        CONSTRAINT FK_purchase_orders_suppliers FOREIGN KEY (supplier_id) REFERENCES dbo.suppliers(id),
        CONSTRAINT FK_purchase_orders_warehouses FOREIGN KEY (warehouse_id) REFERENCES dbo.warehouses(id)
    );
END;

IF OBJECT_ID(N'dbo.purchase_order_items', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.purchase_order_items (
        id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        purchase_order_id BIGINT NOT NULL,
        product_id BIGINT NOT NULL,
        quantity INT NOT NULL,
        unit_cost DECIMAL(18,2) NOT NULL,
        CONSTRAINT FK_purchase_order_items_orders FOREIGN KEY (purchase_order_id) REFERENCES dbo.purchase_orders(id),
        CONSTRAINT FK_purchase_order_items_products FOREIGN KEY (product_id) REFERENCES dbo.products(id),
        CONSTRAINT CK_purchase_order_items_quantity CHECK (quantity > 0),
        CONSTRAINT CK_purchase_order_items_unit_cost CHECK (unit_cost >= 0)
    );
END;

IF OBJECT_ID(N'dbo.report_jobs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.report_jobs (
        id NVARCHAR(36) NOT NULL PRIMARY KEY,
        prompt NVARCHAR(4000) NOT NULL,
        template_id NVARCHAR(64) NOT NULL,
        status NVARCHAR(20) NOT NULL,
        generated_sql NVARCHAR(MAX) NULL,
        result_json NVARCHAR(MAX) NULL,
        report_text NVARCHAR(MAX) NULL,
        error_message NVARCHAR(2000) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        updated_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END;

IF NOT EXISTS (SELECT 1 FROM sys.sql_logins WHERE name = N'springlab_app')
    CREATE LOGIN springlab_app WITH PASSWORD = '__APP_DB_PASSWORD__', CHECK_POLICY = ON;
IF NOT EXISTS (SELECT 1 FROM sys.sql_logins WHERE name = N'springlab_reader')
    CREATE LOGIN springlab_reader WITH PASSWORD = '__REPORT_DB_PASSWORD__', CHECK_POLICY = ON;
GO
USE SpringLab;
GO
IF DATABASE_PRINCIPAL_ID(N'springlab_app') IS NULL
    CREATE USER springlab_app FOR LOGIN springlab_app;
IF DATABASE_PRINCIPAL_ID(N'springlab_reader') IS NULL
    CREATE USER springlab_reader FOR LOGIN springlab_reader;
IF NOT EXISTS (
    SELECT 1 FROM sys.database_role_members rm
    JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
    JOIN sys.database_principals m ON m.principal_id = rm.member_principal_id
    WHERE r.name = N'db_datareader' AND m.name = N'springlab_app')
    ALTER ROLE db_datareader ADD MEMBER springlab_app;
IF NOT EXISTS (
    SELECT 1 FROM sys.database_role_members rm
    JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
    JOIN sys.database_principals m ON m.principal_id = rm.member_principal_id
    WHERE r.name = N'db_datawriter' AND m.name = N'springlab_app')
    ALTER ROLE db_datawriter ADD MEMBER springlab_app;
IF NOT EXISTS (
    SELECT 1 FROM sys.database_role_members rm
    JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
    JOIN sys.database_principals m ON m.principal_id = rm.member_principal_id
    WHERE r.name = N'db_datareader' AND m.name = N'springlab_reader')
    ALTER ROLE db_datareader ADD MEMBER springlab_reader;
GO

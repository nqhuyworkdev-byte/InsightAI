package vn.edu.demo.springlab.report;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ReadOnlySqlPolicyTest {

    private final ReadOnlySqlPolicy policy = new ReadOnlySqlPolicy();

    @Test
    void acceptsApprovedTablesWithDeclaredAliases() {
        String sql = """
                SELECT po.supplier_id, s.name,
                       SUM(poi.quantity * poi.unit_cost) AS total_amount
                FROM dbo.purchase_orders AS po
                JOIN dbo.purchase_order_items AS poi
                    ON poi.purchase_order_id = po.id
                JOIN dbo.suppliers AS s
                    ON s.id = po.supplier_id
                GROUP BY po.supplier_id, s.name
                ORDER BY total_amount DESC
                """;

        assertEquals(sql.strip(), policy.validate(sql));
    }

    @Test
    void acceptsTableNameAsQualifierAndBracketIdentifiers() {
        assertEquals(
                "SELECT inventory.quantity FROM dbo.inventory",
                policy.validate("SELECT inventory.quantity FROM dbo.inventory"));

        assertEquals(
                "SELECT p.sku FROM [dbo].[products] AS [p]",
                policy.validate("SELECT p.sku FROM [dbo].[products] AS [p]"));
    }

    @Test
    void rejectsUndefinedAliasUsedInSelectAndGroupBy() {
        String sql = """
                SELECT p.supplier_id, s.name
                FROM dbo.purchase_orders AS po
                JOIN dbo.suppliers AS s ON s.id = po.supplier_id
                GROUP BY p.supplier_id, s.name
                """;

        assertThrows(IllegalArgumentException.class, () -> policy.validate(sql));
    }

    @Test
    void rejectsUndefinedAliasEvenWhenOtherAliasesAreValid() {
        String sql = """
                SELECT p.supplier_id, s.name
                FROM dbo.purchase_orders AS po
                JOIN dbo.suppliers AS s ON s.id = po.supplier_id
                """;

        assertThrows(IllegalArgumentException.class, () -> policy.validate(sql));
    }

    @Test
    void rejectsWriteStatementsAndMultipleStatements() {
        assertThrows(IllegalArgumentException.class,
                () -> policy.validate("DELETE FROM dbo.students"));

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(
                        "SELECT * FROM dbo.students; SELECT * FROM dbo.products"));

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(
                        "SELECT * INTO dbo.copy_students FROM dbo.students"));
    }

    @Test
    void rejectsTablesOutsideAllowlistAndCommaJoins() {
        assertThrows(IllegalArgumentException.class,
                () -> policy.validate("SELECT * FROM sys.tables"));

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(
                        "SELECT * FROM dbo.students s, dbo.products p"));
    }

    @Test
    void rejectsCommentsAndDoesNotTreatStringContentAsAliasReference() {
        assertThrows(IllegalArgumentException.class,
                () -> policy.validate("SELECT * FROM dbo.students -- comment"));

        assertEquals(
                "SELECT 'p.not_an_alias' AS note FROM dbo.students",
                policy.validate(
                        "SELECT 'p.not_an_alias' AS note FROM dbo.students"));
    }

    // New tests: SQL keywords inside string literals

    @Test
    void acceptsDangerousKeywordsInsideStringLiterals() {
        String sql = """
                SELECT 'Please update the product description'
                AS note
                FROM dbo.products
                """;

        assertEquals(sql.strip(), policy.validate(sql));
    }

    @Test
    void acceptsCommentMarkersInsideStringLiterals() {
        String sql = """
                SELECT 'This text contains -- and /* comment */'
                AS note
                FROM dbo.products
                """;

        assertEquals(sql.strip(), policy.validate(sql));
    }

    @Test
    void acceptsSemicolonInsideStringLiterals() {
        String sql = """
                SELECT 'Product A; Product B'
                AS note
                FROM dbo.products
                """;

        assertEquals(sql.strip(), policy.validate(sql));
    }

    @Test
    void rejectsDangerousKeywordsOutsideStringLiterals() {
        String sql = """
                SELECT product_name
                FROM dbo.products
                WHERE product_name = 'Laptop'
                UPDATE products SET product_name = 'Phone'
                """;

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(sql));
    }

    @Test
    void acceptsEscapedQuotesAndDangerousKeywordsInsideStringLiterals() {
        String sql = """
                SELECT 'Customer''s update request'
                  AS note
                FROM dbo.products
            """;

        assertEquals(sql.strip(), policy.validate(sql));
    }
    @Test
    void rejectsNullAndBlankSqlInputs() {
        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(null));

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(""));

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate("   "));
    }

    @Test
    void acceptsSqlWrappedInMarkdownCodeFence() {
        String sql = """
                ```sql
                SELECT * FROM dbo.students
                ```
                """;

        assertEquals(
                "SELECT * FROM dbo.students",
                policy.validate(sql));
    }

    @Test
    void rejectsTablesOutsideDboSchema() {
        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(
                        "SELECT * FROM reporting.students"));

        assertThrows(IllegalArgumentException.class,
                () -> policy.validate(
                        "SELECT * FROM sales.dbo.students"));
    }
}

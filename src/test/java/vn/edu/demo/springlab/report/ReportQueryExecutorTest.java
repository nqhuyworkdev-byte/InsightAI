
package vn.edu.demo.springlab.report;

import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ReportQueryExecutorTest {

    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void setUp() {
        JdbcDataSource dataSource = new JdbcDataSource();
        dataSource.setURL("jdbc:h2:mem:report-test;DB_CLOSE_DELAY=-1");
        dataSource.setUser("sa");
        dataSource.setPassword("");

        jdbcTemplate = new JdbcTemplate(dataSource);

        jdbcTemplate.execute("""
                CREATE TABLE IF NOT EXISTS products (
                    id INT PRIMARY KEY,
                    product_name VARCHAR(100),
                    quantity INT
                )
                """);

        jdbcTemplate.update("DELETE FROM products");

        jdbcTemplate.update(
                "INSERT INTO products VALUES (1, 'Laptop', 10)");
        jdbcTemplate.update(
                "INSERT INTO products VALUES (2, 'Keyboard', 20)");
        jdbcTemplate.update(
                "INSERT INTO products VALUES (3, 'Mouse', 30)");
    }

    @Test
    void executeShouldRespectMaximumRowLimit() {
        ReportQueryExecutor executor =
                new ReportQueryExecutor(jdbcTemplate, 2, 5);

        List<Map<String, Object>> rows = executor.execute(
                "SELECT id, product_name FROM products ORDER BY id");

        assertEquals(2, rows.size());
    }

    @Test
    void executeShouldMapColumnLabelsAndValues() {
        ReportQueryExecutor executor =
                new ReportQueryExecutor(jdbcTemplate, 10, 5);

        List<Map<String, Object>> rows = executor.execute("""
                SELECT product_name AS name, quantity AS stock
                FROM products
                WHERE id = 1
                """);

        assertEquals(1, rows.size());
        assertEquals("Laptop", rows.get(0).get("NAME"));
        assertEquals(10, rows.get(0).get("STOCK"));
        assertTrue(rows.get(0).containsKey("NAME"));
        assertTrue(rows.get(0).containsKey("STOCK"));
    }
    @Test
    void executeShouldReturnEmptyListWhenQueryHasNoResults() {
        ReportQueryExecutor executor =
                new ReportQueryExecutor(jdbcTemplate, 10, 5);
    
        List<Map<String, Object>> rows = executor.execute(
                "SELECT id, product_name FROM products WHERE id = 999");
    
        assertTrue(rows.isEmpty());
    }
}

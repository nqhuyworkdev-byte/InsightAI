package vn.edu.demo.springlab.report;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
class ReportJobRepositoryTest {
    @Autowired
    private ReportJobRepository repository;

    @Autowired
    private ReportQueryExecutor queryExecutor;

    @Test
    void shouldPersistReportJobAndRunBoundedReadOnlyQuery() {
        String id = UUID.randomUUID().toString();
        repository.create(id, "Count products", "inventory");
        repository.markRunning(id);
        repository.saveGeneratedSql(id, "SELECT COUNT(*) FROM products");
        repository.complete(id, "[{\"count\":3}]", "# Inventory summary");

        ReportJob job = repository.findById(id).orElseThrow();
        assertEquals(ReportStatus.COMPLETED, job.status());
        assertEquals("SELECT COUNT(*) FROM products", job.generatedSql());
        assertEquals("# Inventory summary", job.report());
        assertEquals(3, job.rows().get(0).get("count").asInt());

        assertTrue(queryExecutor.execute("""
                SELECT p.sku, i.quantity
                FROM inventory i
                JOIN products p ON p.id = i.product_id
                ORDER BY p.sku
                """).size() >= 1);
    }
}

package vn.edu.demo.springlab.report;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import vn.edu.demo.springlab.dto.report.ReportPageResponse;
import vn.edu.demo.springlab.dto.report.ReportStatistics;
import vn.edu.demo.springlab.dto.report.ReportSummary;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

@Repository
public class ReportJobRepository {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public ReportJobRepository(
            JdbcTemplate jdbcTemplate,
            ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    // =====================================================
    // 1. CREATE REPORT JOB
    // =====================================================

    public void create(String id, String prompt, String templateId) {
        Timestamp now = now();

        jdbcTemplate.update("""
                INSERT INTO report_jobs
                    (id, prompt, template_id, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                id,
                prompt,
                templateId,
                ReportStatus.QUEUED.name(),
                now,
                now);
    }

    // =====================================================
    // 2. FIND REPORT BY ID
    // =====================================================

    public Optional<ReportJob> findById(String id) {
        return jdbcTemplate.query(
                "SELECT * FROM report_jobs WHERE id = ?",
                (resultSet, rowNum) -> {
                    String resultJson = resultSet.getString("result_json");

                    JsonNode rows = resultJson == null
                            ? objectMapper.createArrayNode()
                            : parseRows(resultJson);

                    return new ReportJob(
                            resultSet.getString("id"),
                            resultSet.getString("prompt"),
                            resultSet.getString("template_id"),
                            ReportStatus.valueOf(
                                    resultSet.getString("status")),
                            resultSet.getString("generated_sql"),
                            rows,
                            resultSet.getString("report_text"),
                            resultSet.getString("error_message"),
                            resultSet.getTimestamp("created_at")
                                    .toLocalDateTime(),
                            resultSet.getTimestamp("updated_at")
                                    .toLocalDateTime()
                    );
                },
                id
        ).stream().findFirst();
    }

    // =====================================================
    // 3. FIND REPORT HISTORY WITH FILTER AND PAGINATION
    // =====================================================

    public ReportPageResponse findPage(
            int page,
            int size,
            ReportStatus status,
            String keyword) {

        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page must be greater than or equal to 0");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100");
        }

        String statusName = status == null
                ? null
                : status.name();

        String searchKeyword = keyword == null || keyword.isBlank()
                ? null
                : "%" + keyword.trim() + "%";

        String whereClause = """
                WHERE (? IS NULL OR status = ?)
                  AND (? IS NULL OR prompt LIKE ?)
                """;

        Long totalElements = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM report_jobs
                """ + whereClause,
                Long.class,
                statusName,
                statusName,
                searchKeyword,
                searchKeyword
        );

        if (totalElements == null) {
            totalElements = 0L;
        }

        int offset;

        try {
            offset = Math.multiplyExact(page, size);
        } catch (ArithmeticException exception) {
            throw new IllegalArgumentException(
                    "Page number is too large", exception);
        }

        List<ReportSummary> content = jdbcTemplate.query(
                """
                SELECT
                    id,
                    prompt,
                    template_id,
                    status,
                    error_message,
                    created_at,
                    updated_at
                FROM report_jobs
                """ + whereClause + """
                ORDER BY created_at DESC, id DESC
                OFFSET ? ROWS
                FETCH NEXT ? ROWS ONLY
                """,
                (resultSet, rowNum) -> new ReportSummary(
                        resultSet.getString("id"),
                        resultSet.getString("prompt"),
                        resultSet.getString("template_id"),
                        ReportStatus.valueOf(
                                resultSet.getString("status")),
                        resultSet.getString("error_message"),
                        resultSet.getTimestamp("created_at")
                                .toLocalDateTime(),
                        resultSet.getTimestamp("updated_at")
                                .toLocalDateTime()
                ),
                statusName,
                statusName,
                searchKeyword,
                searchKeyword,
                offset,
                size
        );

        int totalPages = (int) Math.ceil(
                (double) totalElements / size);

        boolean first = page == 0;
        boolean last = totalPages == 0 || page >= totalPages - 1;

        return new ReportPageResponse(
                content,
                page,
                size,
                totalElements,
                totalPages,
                first,
                last
        );
    }

    // =====================================================
    // 4. REPORT STATISTICS
    // =====================================================

    public ReportStatistics getStatistics() {

        return jdbcTemplate.queryForObject(
                """
                SELECT
                    COUNT(*) AS total,
                    COALESCE(SUM(CASE WHEN status = 'QUEUED'
                        THEN 1 ELSE 0 END), 0) AS queued,
                    COALESCE(SUM(CASE WHEN status = 'RUNNING'
                        THEN 1 ELSE 0 END), 0) AS running,
                    COALESCE(SUM(CASE WHEN status = 'COMPLETED'
                        THEN 1 ELSE 0 END), 0) AS completed,
                    COALESCE(SUM(CASE WHEN status = 'FAILED'
                        THEN 1 ELSE 0 END), 0) AS failed
                FROM report_jobs
                """,
                (resultSet, rowNum) -> new ReportStatistics(
                        resultSet.getLong("total"),
                        resultSet.getLong("queued"),
                        resultSet.getLong("running"),
                        resultSet.getLong("completed"),
                        resultSet.getLong("failed")
                )
        );
    }

    // =====================================================
    // 5. RETRY FAILED REPORT
    // =====================================================

    public boolean retryFailed(String id) {

        int updatedRows = jdbcTemplate.update(
                """
                UPDATE report_jobs
                SET status = ?,
                    generated_sql = NULL,
                    result_json = NULL,
                    report_text = NULL,
                    error_message = NULL,
                    updated_at = ?
                WHERE id = ?
                  AND status = ?
                """,
                ReportStatus.QUEUED.name(),
                now(),
                id,
                ReportStatus.FAILED.name()
        );

        return updatedRows > 0;
    }

    // =====================================================
    // 6. UPDATE REPORT STATUS
    // =====================================================

    public void markRunning(String id) {
        updateStatus(id, ReportStatus.RUNNING, null);
    }

    public void saveGeneratedSql(String id, String sql) {
        jdbcTemplate.update(
                """
                UPDATE report_jobs
                SET generated_sql = ?, updated_at = ?
                WHERE id = ?
                """,
                sql,
                now(),
                id
        );
    }

    public void complete(
            String id,
            String resultJson,
            String report) {

        jdbcTemplate.update(
                """
                UPDATE report_jobs
                SET status = ?,
                    result_json = ?,
                    report_text = ?,
                    error_message = NULL,
                    updated_at = ?
                WHERE id = ?
                """,
                ReportStatus.COMPLETED.name(),
                resultJson,
                report,
                now(),
                id
        );
    }

    public void markFailed(String id, String message) {
        updateStatus(id, ReportStatus.FAILED, message);
    }

    private void updateStatus(
            String id,
            ReportStatus status,
            String errorMessage) {

        jdbcTemplate.update(
                """
                UPDATE report_jobs
                SET status = ?,
                    error_message = ?,
                    updated_at = ?
                WHERE id = ?
                """,
                status.name(),
                errorMessage,
                now(),
                id
        );
    }

    // =====================================================
    // 7. JSON PARSER
    // =====================================================

    private JsonNode parseRows(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (JacksonException exception) {
            throw new IllegalStateException(
                    "Stored report result is not valid JSON",
                    exception);
        }
    }

    // =====================================================
    // 8. UTC TIMESTAMP
    // =====================================================

    private Timestamp now() {
        return Timestamp.valueOf(
                LocalDateTime.now(ZoneOffset.UTC));
    }
}

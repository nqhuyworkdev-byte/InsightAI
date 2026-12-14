package vn.edu.demo.springlab.report;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class ReportQueryExecutor {
    private final JdbcTemplate jdbcTemplate;
    private final int maxRows;
    private final int queryTimeoutSeconds;

    public ReportQueryExecutor(
            @Qualifier("reportJdbcTemplate") JdbcTemplate jdbcTemplate,
            @Value("${app.reports.max-rows}") int maxRows,
            @Value("${app.reports.query-timeout-seconds}") int queryTimeoutSeconds) {
        this.jdbcTemplate = jdbcTemplate;
        this.maxRows = maxRows;
        this.queryTimeoutSeconds = queryTimeoutSeconds;
    }

    public List<Map<String, Object>> execute(String sql) {
        return jdbcTemplate.query(connection -> {
            var statement = connection.prepareStatement(sql);
            statement.setMaxRows(maxRows);
            statement.setQueryTimeout(queryTimeoutSeconds);
            return statement;
        }, (ResultSet resultSet) -> {
            List<Map<String, Object>> rows = new ArrayList<>();
            int columnCount = resultSet.getMetaData().getColumnCount();
            while (resultSet.next()) {
                Map<String, Object> row = new LinkedHashMap<>();
                for (int column = 1; column <= columnCount; column++) {
                    row.put(resultSet.getMetaData().getColumnLabel(column),
                            resultSet.getObject(column));
                }
                rows.add(row);
            }
            return rows;
        });
    }
}

package vn.edu.demo.springlab.report;

import tools.jackson.databind.JsonNode;

import java.time.LocalDateTime;

public record ReportJob(
        String id,
        String prompt,
        String templateId,
        ReportStatus status,
        String generatedSql,
        JsonNode rows,
        String report,
        String errorMessage,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
}

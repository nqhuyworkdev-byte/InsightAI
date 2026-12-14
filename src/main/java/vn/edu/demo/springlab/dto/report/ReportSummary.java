package vn.edu.demo.springlab.dto.report;

import vn.edu.demo.springlab.report.ReportStatus;

import java.time.LocalDateTime;

public record ReportSummary(
        String id,
        String prompt,
        String templateId,
        ReportStatus status,
        String errorMessage,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
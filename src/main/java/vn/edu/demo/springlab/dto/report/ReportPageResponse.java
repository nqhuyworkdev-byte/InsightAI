package vn.edu.demo.springlab.dto.report;

import java.util.List;

public record ReportPageResponse(
        List<ReportSummary> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last
) {
}
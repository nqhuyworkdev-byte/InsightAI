package vn.edu.demo.springlab.dto.report;

public record ReportStatistics(
        long total,
        long queued,
        long running,
        long completed,
        long failed
) {
}
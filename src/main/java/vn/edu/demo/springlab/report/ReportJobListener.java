package vn.edu.demo.springlab.report;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class ReportJobListener {
    private final ReportJobService reportJobService;

    public ReportJobListener(ReportJobService reportJobService) {
        this.reportJobService = reportJobService;
    }

    @RabbitListener(queues = "${app.reports.queue}")
    public void consume(String jobId) {
        reportJobService.process(jobId);
    }
}

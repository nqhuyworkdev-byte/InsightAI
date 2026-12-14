package vn.edu.demo.springlab.config;

import org.springframework.amqp.core.Queue;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ReportQueueConfig {
    @Bean
    public Queue reportJobsQueue(@Value("${app.reports.queue}") String queueName) {
        return new Queue(queueName, true);
    }
}

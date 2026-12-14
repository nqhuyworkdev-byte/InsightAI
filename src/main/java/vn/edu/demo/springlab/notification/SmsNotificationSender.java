package vn.edu.demo.springlab.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component("smsSender")
public class SmsNotificationSender implements NotificationSender {
    private static final Logger log =
            LoggerFactory.getLogger(SmsNotificationSender.class);

    @Override
    public void send(String recipient, String message) {
        // Chỉ mô phỏng SMS, không tích hợp nhà cung cấp thật.
        log.info("[MOCK SMS] to={}, message={}", recipient, message);
    }
}

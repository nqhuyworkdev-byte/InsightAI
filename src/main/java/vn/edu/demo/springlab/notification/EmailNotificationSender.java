package vn.edu.demo.springlab.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component("emailSender")
public class EmailNotificationSender implements NotificationSender {
    private static final Logger log =
            LoggerFactory.getLogger(EmailNotificationSender.class);

    @Override
    public void send(String recipient, String message) {
        // Chỉ mô phỏng gửi email, KHÔNG gửi qua mạng.
        log.info("[MOCK EMAIL] to={}, message={}", recipient, message);
    }
}

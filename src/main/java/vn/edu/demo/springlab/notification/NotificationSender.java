package vn.edu.demo.springlab.notification;

public interface NotificationSender {
    void send(String recipient, String message);
}

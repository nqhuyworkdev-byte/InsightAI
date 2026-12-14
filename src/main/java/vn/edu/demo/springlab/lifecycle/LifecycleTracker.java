package vn.edu.demo.springlab.lifecycle;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component
public class LifecycleTracker {
    private static final Logger log =
            LoggerFactory.getLogger(LifecycleTracker.class);

    @PostConstruct
    public void init() {
        log.info("[BEAN LIFECYCLE] Khởi tạo bean LifecycleTracker");
    }

    @PreDestroy
    public void cleanup() {
        log.info("[BEAN LIFECYCLE] Dọn dẹp bean LifecycleTracker");
    }
}

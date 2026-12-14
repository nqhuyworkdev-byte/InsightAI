package vn.edu.demo.springlab.scope;

import org.springframework.stereotype.Component;
import org.springframework.web.context.annotation.RequestScope;
import java.util.UUID;

@Component
@RequestScope
public class RequestTrace {
    private final String id = UUID.randomUUID().toString();
    public String id() { return id; }
}

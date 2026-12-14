package vn.edu.demo.springlab.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.context.ApplicationContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.demo.springlab.scope.RequestToken;
import vn.edu.demo.springlab.scope.RequestTrace;
import java.time.Clock;
import java.util.Map;

@RestController
@Tag(name = "Scopes", description = "Minh hoa cac bean scope trong Spring")
public class ScopeController {
    private final ApplicationContext context;

    public ScopeController(ApplicationContext context) {
        this.context = context;
    }

    @GetMapping("/api/scopes")
    public Map<String, Object> compare() {
        Clock clock1 = context.getBean(Clock.class);
        Clock clock2 = context.getBean(Clock.class);
        RequestToken token1 = context.getBean(RequestToken.class);
        RequestToken token2 = context.getBean(RequestToken.class);
        RequestTrace trace1 = context.getBean(RequestTrace.class);
        RequestTrace trace2 = context.getBean(RequestTrace.class);

        return Map.of(
                "singletonSame", clock1 == clock2,
                "prototypeSame", token1 == token2,
                "prototypeId1", token1.id(),
                "prototypeId2", token2.id(),
                "requestSameWithinCall", trace1.id().equals(trace2.id()),
                "requestId", trace1.id());
    }
}

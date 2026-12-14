package vn.edu.demo.springlab.report;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;

@Service
public class ReportTemplateService {
    private static final Map<String, String> TEMPLATES = Map.of(
            "inventory", "report-templates/inventory.md",
            "management", "report-templates/management.md");

    public Set<String> availableTemplateIds() {
        return TEMPLATES.keySet();
    }

    public String load(String templateId) {
        String resourcePath = TEMPLATES.get(templateId);
        if (resourcePath == null) {
            throw new IllegalArgumentException("Unknown report template: " + templateId);
        }
        try {
            return new ClassPathResource(resourcePath).getContentAsString(StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new IllegalStateException("Could not read report template " + templateId, exception);
        }
    }
}

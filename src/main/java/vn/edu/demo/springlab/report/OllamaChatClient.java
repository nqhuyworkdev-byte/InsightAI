package vn.edu.demo.springlab.report;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class OllamaChatClient {
    private final RestClient restClient;
    private final String model;

    public OllamaChatClient(
            @Value("${app.ollama.base-url}") String baseUrl,
            @Value("${app.ollama.model}") String model) {
        var requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build());
        requestFactory.setReadTimeout(Duration.ofMinutes(10));
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
        this.model = model;
    }

    public String complete(String systemPrompt, String userPrompt, double temperature) {
        JsonNode response = restClient.post()
                .uri("/api/chat")
                .body(Map.of(
                        "model", model,
                        "stream", false,
                        "options", Map.of("temperature", temperature),
                        "messages", List.of(
                                Map.of("role", "system", "content", systemPrompt),
                                Map.of("role", "user", "content", userPrompt))))
                .retrieve()
                .body(JsonNode.class);
        String content = response == null
                ? null
                : response.path("message").path("content").stringValue();
        if (content == null || content.isBlank()) {
            throw new IllegalStateException("Ollama returned an empty chat response");
        }
        return content.strip();
    }
}

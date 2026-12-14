package vn.edu.demo.springlab.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "Student REST API",
        version = "1.0.0",
        description = "REST API minh hoa cac thao tac quan ly sinh vien trong Spring Boot."
))
public class OpenApiConfig {
}

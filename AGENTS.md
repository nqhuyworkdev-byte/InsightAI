# Repository Guidelines

## Project Structure & Module Organization

The application lives in `spring-chapter05-demo/`, a single Maven Spring Boot project demonstrating a student REST API and Spring fundamentals.

- `src/main/java/vn/edu/demo/springlab/`: application code, grouped into `controller`, `service`, `repository`, `domain`, and `dto` packages, plus examples for AOP, scopes, lifecycle, notifications, and legacy XML configuration.
- `src/main/resources/`: `application.properties` and `legacy-beans.xml`.
- `src/test/java/vn/edu/demo/springlab/`: automated tests.
- `README.md` and `CHUONG_05_HUONG_DAN_LAP_TRINH_SPRING.md`: setup instructions and Vietnamese lab exercises.
- `target/`: generated Maven output; do not commit it.

Keep new Spring components beneath `vn.edu.demo.springlab` so application component scanning discovers them.

## Build, Test, and Development Commands

Use JDK 17+ and Maven 3.9.x. Run these commands from `spring-chapter05-demo/`; no Maven wrapper is included.

- `mvn clean compile`: remove previous output and compile application sources.
- `mvn clean test`: rebuild and run the test suite.
- `mvn -Dtest=StudentServiceTest test`: run the existing test class.
- `mvn clean package`: run tests and build the executable JAR.
- `mvn spring-boot:run`: start the API locally on port 8080.
- `curl http://localhost:8080/api/students`: check the student listing endpoint.

## Coding Style & Naming Conventions

Follow existing Java style: four-space indentation, braces on the declaration line, `PascalCase` types, `camelCase` methods and fields, and lowercase packages. Use records for simple data carriers where appropriate. Prefer constructor injection and final dependency fields. Keep HTTP handling in controllers, validation and business behavior in services, and storage access in repositories. No formatter or lint plugin is configured.

## Testing Guidelines

Tests use JUnit Jupiter through `spring-boot-starter-test`; the existing suite uses `@SpringBootTest`. Name classes `*Test` and use descriptive methods such as `shouldRejectEmptyName`. Cover changed behavior, validation failures, and relevant Spring wiring. Clean up records created by tests to avoid shared in-memory state affecting other cases. No coverage threshold is configured.

## Commit & Pull Request Guidelines

This checkout has no Git metadata, so existing commit conventions cannot be verified. Use concise imperative subjects, such as `Add student email validation`. Keep commits focused. PRs should explain the behavior change, link relevant issues, and report validation commands and results. Include request/response examples for API changes. Update the lab guide when examples or setup steps change.

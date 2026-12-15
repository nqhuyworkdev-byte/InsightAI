# InsightAI

**AI-Assisted Business Intelligence and Automated Reporting Platform**

InsightAI is a Java-based application that combines Large Language Models (LLMs), natural-language-to-SQL generation, and asynchronous report processing to help users retrieve business data and generate structured reports.

The application uses Ollama to generate SQL queries from natural-language prompts, Microsoft SQL Server to store and retrieve business data, and RabbitMQ to process report-generation jobs asynchronously.

## Key Features

- **Natural Language to SQL:** Convert natural-language questions into SQL queries with an Ollama-powered language model.
- **AI-Assisted Reporting:** Generate structured Markdown reports using database query results.
- **Asynchronous Processing:** Process report-generation jobs through RabbitMQ.
- **Job Status Tracking:** Track report jobs through `QUEUED`, `RUNNING`, `COMPLETED`, and `FAILED` states.
- **SQL Safety Controls:** Apply SQL validation, table allowlisting, read-only database access, query timeouts, and result-row limits.
- **Interactive Dashboard:** Access the application through a web interface served by Spring Boot.
- **API Documentation:** Explore REST endpoints through Swagger UI and OpenAPI.

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Java 17, Spring Boot 4.1.3 |
| Web Framework | Spring MVC |
| Database Access | Spring JDBC |
| Database | Microsoft SQL Server 2022 |
| AI Integration | Ollama, Qwen 2.5 |
| Message Broker | RabbitMQ 4 |
| Frontend | HTML, CSS, JavaScript |
| API Documentation | Springdoc OpenAPI, Swagger UI |
| Testing | JUnit, Spring Boot Test, H2 |
| Build Tool | Apache Maven |
| Deployment | Docker, Docker Compose |

## System Architecture

```text
                  +----------------------+
                  |      Web Client      |
                  |   HTML / CSS / JS    |
                  +----------+-----------+
                             |
                             v
                  +----------------------+
                  |    Spring Boot API   |
                  |      Port 8080       |
                  +----------+-----------+
                             |
                 +-----------+-----------+
                 |                       |
                 v                       v
       +------------------+    +------------------+
       |   Ollama / Qwen  |    |   SQL Server     |
       |   SQL Generation |    |   Business Data  |
       +------------------+    +------------------+
                 |
                 v
       +----------------------+
       |   SQL Validation     |
       |   Read-only Policy   |
       +----------+-----------+
                  |
                  v
       +----------------------+
       |   RabbitMQ           |
       |   Async Job Queue    |
       +----------+-----------+
                  |
                  v
       +----------------------+
       |   Report Processing  |
       |   Markdown Output    |
       +----------------------+
```

## Report Generation Workflow

1. The client submits a natural-language report request.
2. The API creates a report job and returns `202 Accepted` with a `jobId`.
3. Ollama generates a SQL query based on the request and available database context.
4. The application validates the generated query against its SQL safety policies.
5. The query is executed using a read-only reporting database account.
6. RabbitMQ coordinates asynchronous report processing.
7. The application generates a Markdown report from the query results.
8. The client retrieves the job status and report result using the `jobId`.

### Job Status

| Status | Description |
|---|---|
| `QUEUED` | The report job is waiting for processing. |
| `RUNNING` | The report job is being processed. |
| `COMPLETED` | The report has been generated successfully. |
| `FAILED` | The report job failed. |

## Getting Started

### Prerequisites

- Docker Desktop
- Docker Compose
- Git

For development outside Docker:

- Java 17
- Apache Maven
- A reachable Microsoft SQL Server instance.
- A reachable RabbitMQ instance.
- A reachable Ollama instance with the configured model available.

When running the application outside Docker, configure the database, RabbitMQ, and Ollama connection settings to point to your local or remote services. Docker Compose provides the service configuration and environment wiring for the containerized setup.

### 1. Clone the Repository

```bash
git clone https://github.com/nqhuyworkdev-byte/InsightAI.git
cd InsightAI
```

### 2. Configure Environment Variables

Create a local environment file from the example:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS**

```bash
cp .env.example .env
```

Update the passwords in `.env` before starting the application.

The Compose configuration requires:

- `MSSQL_SA_PASSWORD`
- `APP_DB_PASSWORD`
- `REPORT_DB_PASSWORD`
- `RABBITMQ_PASSWORD`

Optional settings include `RABBITMQ_USERNAME` and `OLLAMA_MODEL`. The default model is `qwen2.5:3b`.

Never commit your `.env` file or real credentials.

### 3. Start the Application

```bash
docker compose up --build
```

The first startup may take several minutes because Docker needs to initialize SQL Server, RabbitMQ, and download the configured Ollama model.

### 4. Access the Services

| Service | URL |
|---|---|
| InsightAI Application | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |
| OpenAPI JSON | http://localhost:8080/v3/api-docs |
| RabbitMQ Management | http://localhost:15672 |
| Ollama API | http://localhost:11434 |

RabbitMQ credentials are configured through `.env`.

## API Usage

### List Available Report Templates

```http
GET /api/reports/templates
```

### Create a Report

```http
POST /api/reports
Content-Type: application/json
```

Example request:

```json
{
  "prompt": "Summarize inventory quantities by product and warehouse, and identify products that need replenishment.",
  "templateId": "inventory"
}
```

The API returns `202 Accepted` with a job identifier and a URL for checking its status.

### Retrieve Report Status

```http
GET /api/reports/{jobId}
```

When processing is complete, the response includes generated SQL, query results, and the Markdown report.

## Database

The application uses Microsoft SQL Server with the database name `SpringLab`.

Important database resources:

| File | Purpose |
|---|---|
| `database/bootstrap.sql` | Database initialization |
| `database/users.sql` | Database user definitions |
| `database/schema.md` | Human-readable database schema |
| `database/schemadb.md` | Database schema context for AI |
| `src/main/resources/db/schema.sql` | SQL Server schema |
| `src/main/resources/db/sample-data.sql` | Sample business data |

The Docker initialization service prepares the database before the application starts.

## Testing

Run the test suite using Maven:

```bash
mvn clean test
```

The project includes unit and integration tests. H2 is used for tests that do not require a running SQL Server instance.

## Project Structure

```text
InsightAI/
├── database/
│   ├── bootstrap.sql
│   ├── init-users.sh
│   ├── schema.md
│   ├── schemadb.md
│   └── users.sql
├── docs/
│   ├── ENVIRONMENT_CHECKLIST.md
│   ├── README.md
│   └── postman/
├── src/
│   ├── main/
│   │   ├── java/vn/edu/demo/springlab/
│   │   │   ├── aop/
│   │   │   ├── config/
│   │   │   ├── controller/
│   │   │   ├── domain/
│   │   │   ├── dto/
│   │   │   ├── exception/
│   │   │   ├── legacy/
│   │   │   ├── lifecycle/
│   │   │   ├── notification/
│   │   │   ├── report/
│   │   │   ├── repository/
│   │   │   ├── scope/
│   │   │   └── service/
│   │   └── resources/
│   │       ├── db/
│   │       ├── report-templates/
│   │       └── static/
│   └── test/
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── pom.xml
```

## Security Considerations

InsightAI includes several safeguards for AI-generated SQL:

- SQL query validation and table allowlisting.
- A dedicated read-only database account for report queries.
- A maximum result size of 500 rows.
- A query timeout of 15 seconds.
- Environment-based configuration for credentials.

These controls reduce risk but do not replace authentication, authorization, network restrictions, and production security reviews. Do not expose the application or its infrastructure services publicly without additional security configuration.

## License

No license has been specified for this repository yet. All rights are reserved unless a license is added.

---

**InsightAI** — Turning natural-language questions into data-driven reports.
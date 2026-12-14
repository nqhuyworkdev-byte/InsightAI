# CHƯƠNG 05 — THỰC HÀNH LẬP TRÌNH SPRING FRAMEWORK

Xây dựng ứng dụng **REST API quản lý sinh viên** với Java, Maven và Spring Boot. Thực hiện lần lượt các bước tạo project, viết lớp Java, cấu hình Bean, chạy API và kiểm thử. Mỗi LAB kèm vị trí file và lệnh kiểm tra để có thể làm theo trực tiếp.

---

## Chuẩn bị môi trường

### Cài phần mềm

| Phần mềm | Yêu cầu bài lab | Cách kiểm tra |
|---|---|---|
| JDK | **17 trở lên** (khuyến khích JDK 21 LTS) | `java -version` và `javac -version` |
| Maven | **3.9.x** | `mvn -version` |
| IDE | IntelliJ IDEA, VS Code Java Extension Pack hoặc Eclipse | Có hỗ trợ Maven |
| API client | `curl` hoặc Postman | `curl --version` |
| Git | Khuyến khích | `git --version` |

**Trên Windows:** mở PowerShell; kiểm tra `JAVA_HOME`; đưa thư mục `bin` của JDK và Maven vào `PATH`. **Trên macOS/Linux:** dùng Terminal; bảo đảm Java được dùng bởi Maven cùng phiên bản JDK (`mvn -version`). Nếu IDE dùng JDK khác với Terminal, project có thể biên dịch ở nơi này nhưng lỗi ở nơi khác.

### Tạo dự án

Cách 1 (khuyến nghị cho người mới): vào **https://start.spring.io/**, chọn Maven, Java, `groupId = vn.edu.demo`, `artifactId = spring-chapter05-demo`, package `vn.edu.demo.springlab`, Java 17+, chọn bản Spring Boot 4.1.3 nếu được liệt kê, và thêm Spring Web MVC, AOP/AspectJ, Test. Sau đó **đối chiếu** starter với `pom.xml` dưới đây vì giao diện Initializr có thể đổi tên mục.

Cách 2: tạo thư mục theo cấu trúc dự án mẫu phía dưới, sao chép từng file từ tài liệu này; hoặc giải nén project mẫu đi kèm.

### Các lệnh Maven cơ bản

Maven đọc `pom.xml` để quản lý dependency, compile, test và package. Một số lệnh phổ biến:

```bash
mvn -version
mvn clean compile            # Xóa output cũ và compile mã nguồn
mvn test                     # Chạy unit/integration tests thuộc pha test
mvn clean package            # Đóng gói JAR (và chạy tests)
mvn spring-boot:run          # Chạy ứng dụng trong chế độ phát triển
java -jar target/spring-chapter05-demo-1.0.0.jar
```

Khi chạy lần đầu, Maven cần mạng để tải dependency từ Maven Central. **Không tự ghi version cho từng starter** nếu đang dùng `spring-boot-starter-parent`; parent đã điều phối các phiên bản tương thích. `dependency:tree` có ích khi chẩn đoán xung đột thư viện.

## Cấu trúc dự án mẫu

```text
spring-chapter05-demo/
├── pom.xml
├── README.md
├── src/
│   ├── main/
│   │   ├── java/vn/edu/demo/springlab/
│   │   │   ├── SpringLabApplication.java
│   │   │   ├── aop/ExecutionTimeAspect.java
│   │   │   ├── config/{AppConfig,OpenApiConfig,ReportDataSourceConfig,ReportQueueConfig}.java
│   │   │   ├── controller/{StudentController,ScopeController,ReportController,ApiExceptionHandler}.java
│   │   │   ├── domain/Student.java
│   │   │   ├── dto/CreateStudentRequest.java
│   │   │   ├── exception/StudentNotFoundException.java
│   │   │   ├── legacy/{GreetingFormatter,LegacyXmlDemo}.java
│   │   │   ├── lifecycle/LifecycleTracker.java
│   │   │   ├── notification/{NotificationSender,EmailNotificationSender,SmsNotificationSender}.java
│   │   │   ├── repository/{StudentRepository,JdbcStudentRepository}.java
│   │   │   ├── report/                     # LLM, SQL policy, jobs và query executor
│   │   │   ├── scope/{RequestToken,RequestTrace}.java
│   │   │   └── service/{StudentService,StudentServiceImpl}.java
│   │   └── resources/{application.properties,db/,report-templates/,legacy-beans.xml}
│   └── test/java/vn/edu/demo/springlab/  # H2, API, SQL policy và report tests
├── database/{bootstrap.sql,users.sql,init-users.sh,schema.md,schemadb.md}
├── docker-compose.yml
├── Dockerfile
└── target/  # chỉ xuất hiện sau khi Maven build
```

**Quy tắc quan trọng:** `SpringLabApplication` đặt ở package gốc `vn.edu.demo.springlab`; cơ chế component scanning thông thường sẽ tìm các `@Component` trong package này và các package con.

## Khởi tạo và chạy ứng dụng đầu tiên

### Tạo file `pom.xml`

**File:** `pom.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>4.1.3</version>
        <relativePath/>
    </parent>

    <groupId>vn.edu.demo</groupId>
    <artifactId>spring-chapter05-demo</artifactId>
    <version>1.0.0</version>
    <name>Spring Chapter 05 Demo</name>
    <description>IoC, DI, Beans, Scopes, Lifecycle, XML and AOP lab</description>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webmvc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-aspectj</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-jdbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-amqp</artifactId>
        </dependency>
        <dependency>
            <groupId>com.microsoft.sqlserver</groupId>
            <artifactId>mssql-jdbc</artifactId>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.springdoc</groupId>
            <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
            <version>3.2.1</version>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
```

Trong Spring Boot **4.x**, starter web MVC được khuyến nghị là `spring-boot-starter-webmvc`, còn starter cho Spring AOP/AspectJ là `spring-boot-starter-aspectj`. Các bài viết dùng Boot 3.x thường có tên **`spring-boot-starter-web`** và **`spring-boot-starter-aop`**. Không chép nhầm starter cũ mà không kiểm tra phiên bản.

**Giải thích POM:** `parent` quản lý plugin/dependency; `groupId` xác định nhóm dự án; `artifactId` là tên artifact; `java.version` đặt mức Java tương thích; `spring-boot-maven-plugin` hỗ trợ chạy/đóng gói executable JAR. Starter web mang Spring MVC và web server; JDBC kết nối SQL Server; AMQP giao tiếp RabbitMQ; AspectJ cho AOP; `springdoc-openapi-starter-webmvc-ui` tự tạo tài liệu OpenAPI và Swagger UI; starter test cho JUnit cùng công cụ kiểm thử.

### Viết class khởi động và cấu hình

**File:** `src/main/java/vn/edu/demo/springlab/SpringLabApplication.java`

```java
package vn.edu.demo.springlab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class SpringLabApplication {
    public static void main(String[] args) {
        SpringApplication.run(SpringLabApplication.class, args);
    }
}
```

**File:** `src/main/resources/application.properties`

```properties
spring.application.name=spring-chapter05-demo
server.port=8080
spring.datasource.url=${DB_URL:jdbc:sqlserver://localhost:1433;databaseName=SpringLab;encrypt=true;trustServerCertificate=true}
spring.datasource.username=${DB_USERNAME:springlab_app}
spring.datasource.password=${DB_PASSWORD}
```

`@SpringBootApplication` là tổ hợp các cấu hình Spring Boot phổ biến (gồm `@SpringBootConfiguration`, auto-configuration và component scan). Dòng `SpringApplication.run(...)` tạo application context, tìm Bean, giải quyết dependency và khởi động máy chủ web.

**Khởi chạy toàn bộ dịch vụ lần đầu** (SQL Server, RabbitMQ, Ollama và ứng dụng):

```bash
cd spring-chapter05-demo
cp .env.example .env
# Thay tất cả mật khẩu mẫu trong .env
docker compose up --build
```

Maven tests dùng H2 để không cần các dịch vụ ngoài:

```bash
mvn clean test
```

Lần đầu Compose tải model `qwen2.5:3b` nên có thể mất vài phút. Dữ liệu sinh viên và kho hàng mẫu được nạp vào SQL Server, không còn lưu trong RAM. Dùng `Ctrl + C` dừng stack; volume giữ lại database và model.

SQL Server container chính thức hỗ trợ Linux x86-64; Compose ép image amd64 để chạy trên host ARM, nhưng giả lập có thể chậm hoặc không được hỗ trợ.

### Kiểm tra ứng dụng lần đầu

- [ ] `java -version` >= 17.
- [ ] `mvn -version` chạy được và trỏ đúng Java.
- [ ] `mvn clean test` hoàn tất mà không có lỗi.
- [ ] `docker compose up --build` khởi động các service.
- [ ] `curl http://localhost:8080/api/students` trả danh sách sinh viên mẫu.
- [ ] Mở `http://localhost:8080/swagger-ui.html` để xem và thử các REST API.
- [ ] `http://localhost:8080/v3/api-docs` trả đặc tả OpenAPI dạng JSON.


---

## LAB 1 — Tạo domain và biểu diễn dữ liệu

Bài toán: mỗi sinh viên có `id`, `name`, `email`. Để tập trung vào IoC/DI, ta dùng `record` của Java cho dữ liệu không thay đổi sau khi tạo và repository trong bộ nhớ; chưa tích hợp database.

**File:** `src/main/java/vn/edu/demo/springlab/domain/Student.java`

```java
package vn.edu.demo.springlab.domain;

public record Student(Long id, String name, String email) { }
```

**File:** `src/main/java/vn/edu/demo/springlab/dto/CreateStudentRequest.java`

```java
package vn.edu.demo.springlab.dto;

public record CreateStudentRequest(String name, String email) { }
```

**Phân biệt domain và DTO:** `Student` có `id` do hệ thống sinh; `CreateStudentRequest` chứa đầu vào từ client nên chưa có `id`. Không nên để client tự quyết định ID trong ví dụ quản lý này.

**Đầu ra kiểm tra:** POST JSON `{"name":"Lan","email":"lan@example.com"}` sẽ được tự ánh xạ thành record request khi endpoint đã được khai báo ở Lab 4.

## LAB 2 — Áp dụng DIP và Constructor Injection

### Phân biệt DIP, IoC và DI ngay trong mã nguồn

| Khái niệm | Bản chất | Ví dụ trong project |
|---|---|---|
| **DIP** (*Dependency Inversion Principle*) | Nguyên lý thiết kế: module cấp cao phụ thuộc *abstraction*, không phụ thuộc implementation cụ thể | `StudentServiceImpl` phụ thuộc interface `StudentRepository` |
| **IoC** (*Inversion of Control*) | Nguyên lý đảo quyền quản lý/tạo và kết nối đối tượng ra bên ngoài | Spring container tạo và lắp ráp các Bean |
| **DI** (*Dependency Injection*) | Kỹ thuật truyền dependency từ bên ngoài vào constructor/setter/field | Constructor nhận `StudentRepository` và `NotificationSender` |

**DI là một cách thực hiện IoC; DIP là nguyên lý thiết kế.** Không được đồng nhất cả ba thành “`@Autowired`”. Đặc biệt, DI **không tự động bảo đảm DIP**: nếu constructor vẫn nhận class cụ thể chặt chẽ, sự phụ thuộc thiết kế có thể chưa được đảo đúng mức.

**Thứ tự thực hành:** chạy hai ví dụ Java thuần dưới đây, sau đó thực hiện Spring DI với `@Repository` và `@Service`. Constructor injection có thể thực hiện mà không cần Spring.

### Thực nghiệm A: Java phụ thuộc cứng (chưa có Spring)

```java
class EmailSender {
    void send(String recipient) {
        System.out.println("Send to " + recipient);
    }
}

class RegistrationService {
    private final EmailSender sender = new EmailSender();

    void register(String email) {
        // Xử lý nghiệp vụ ...
        sender.send(email);
    }
}
```

**Nhận xét khi chạy thử:** `RegistrationService` tự `new EmailSender()`. Muốn đổi thành SMS hoặc fake gửi tin khi test thì phải sửa chính class này. Test cũng khó kiểm soát side effect. `new` **không bị cấm** trong Java/Spring; vấn đề là vị trí tạo đối tượng làm chặt coupling.

### Thực nghiệm B: Java với constructor injection (chưa có Spring)

```java
interface Sender {
    void send(String recipient);
}

class EmailSender implements Sender {
    public void send(String recipient) {
        System.out.println("Email: " + recipient);
    }
}

class RegistrationService {
    private final Sender sender;

    RegistrationService(Sender sender) {
        this.sender = sender;
    }

    void register(String email) {
        sender.send(email);
    }
}

// Chạy thuần Java — chưa cần Spring
Sender sender = new EmailSender();
RegistrationService service = new RegistrationService(sender);
service.register("student@example.com");
```

**Cách chạy:** đặt 3 lệnh cuối trong method `main()` hoặc test Java, không đặt ngoài class. Ở đây đã có **DI thủ công**; Spring chỉ giúp tự động hóa việc cấu hình, khởi tạo, inject và quản lý vòng đời.

### Bước 1: Tạo interface repository

**File:** `src/main/java/vn/edu/demo/springlab/repository/StudentRepository.java`

```java
package vn.edu.demo.springlab.repository;

import vn.edu.demo.springlab.domain.Student;
import java.util.List;
import java.util.Optional;

public interface StudentRepository {
    Student insert(String name, String email);
    Optional<Student> findById(long id);
    List<Student> findAll();
    boolean deleteById(long id);
}
```

Interface mô tả hợp đồng, không mô tả cách lưu. Lớp nghiệp vụ không cần biết dữ liệu sẽ nằm trong `ConcurrentHashMap`, MySQL hay PostgreSQL.

### Bước 2: Ví dụ repository trong RAM (đối chiếu)

Ví dụ này giải thích một cách cài `StudentRepository`, không còn là implementation đang chạy. Dự án hiện dùng `JdbcStudentRepository` và lưu bền vững trong SQL Server. **Không thêm đồng thời cả hai class có `@Repository`**, vì Spring sẽ tìm thấy hai Bean cho cùng một interface. Chỉ dùng ví dụ RAM nếu chủ động thay thế JDBC trong bài thực hành.

**Ví dụ tùy chọn:** `InMemoryStudentRepository.java`

```java
package vn.edu.demo.springlab.repository;

import org.springframework.stereotype.Repository;
import vn.edu.demo.springlab.domain.Student;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Repository
public class InMemoryStudentRepository implements StudentRepository {
    private final ConcurrentHashMap<Long, Student> data = new ConcurrentHashMap<>();
    private final AtomicLong nextId = new AtomicLong(1);

    @Override
    public Student insert(String name, String email) {
        long id = nextId.getAndIncrement();
        Student student = new Student(id, name, email);
        data.put(id, student);
        return student;
    }

    @Override
    public Optional<Student> findById(long id) {
        return Optional.ofNullable(data.get(id));
    }

    @Override
    public List<Student> findAll() {
        return data.values().stream()
                .sorted(Comparator.comparing(Student::id))
                .toList();
    }

    @Override
    public boolean deleteById(long id) {
        return data.remove(id) != null;
    }
}
```

**Giải thích:** `@Repository` là stereotype của `@Component`. `ConcurrentHashMap` giúp các thao tác cơ bản trên map an toàn khi nhiều request truy cập đồng thời; `AtomicLong` cấp ID không trùng trong một tiến trình. Cách này **không** có transaction và **không** lưu bền vững: restart là mất dữ liệu. `findAll()` sắp xếp theo `id` để kết quả dễ kiểm tra; còn hệ thống thật cần thiết kế phân trang/tìm kiếm.

### Bước 3: Tạo hai Bean cùng implement interface thông báo

**File:** `src/main/java/vn/edu/demo/springlab/notification/NotificationSender.java`

```java
package vn.edu.demo.springlab.notification;

public interface NotificationSender {
    void send(String recipient, String message);
}
```

**File:** `src/main/java/vn/edu/demo/springlab/notification/EmailNotificationSender.java`

```java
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
```

**File:** `src/main/java/vn/edu/demo/springlab/notification/SmsNotificationSender.java`

```java
package vn.edu.demo.springlab.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component("smsSender")
public class SmsNotificationSender implements NotificationSender {
    private static final Logger log =
            LoggerFactory.getLogger(SmsNotificationSender.class);

    @Override
    public void send(String recipient, String message) {
        // Chỉ mô phỏng SMS, không tích hợp nhà cung cấp thật.
        log.info("[MOCK SMS] to={}, message={}", recipient, message);
    }
}
```

Hai implementation cùng hiện diện trong container vì được đánh dấu `@Component`. Nếu constructor chỉ yêu cầu `NotificationSender` mà không có quy tắc chọn, Spring có thể ném `NoUniqueBeanDefinitionException`. Ở bước tiếp theo, `@Qualifier("emailSender")` chỉ ra Bean phải dùng. Ví dụ chỉ **ghi log mô phỏng**, không gửi email/SMS thật.

### Bước 4: Định nghĩa Service interface

**File:** `src/main/java/vn/edu/demo/springlab/service/StudentService.java`

```java
package vn.edu.demo.springlab.service;

import vn.edu.demo.springlab.domain.Student;
import java.util.List;

public interface StudentService {
    Student create(String name, String email);
    Student getById(long id);
    List<Student> getAll();
    void delete(long id);
}
```

### Bước 5: Cài đặt service và để Spring tự inject

**File:** `src/main/java/vn/edu/demo/springlab/service/StudentServiceImpl.java`

```java
package vn.edu.demo.springlab.service;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import vn.edu.demo.springlab.domain.Student;
import vn.edu.demo.springlab.exception.StudentNotFoundException;
import vn.edu.demo.springlab.notification.NotificationSender;
import vn.edu.demo.springlab.repository.StudentRepository;
import java.util.List;

@Service
public class StudentServiceImpl implements StudentService {
    private final StudentRepository repository;
    private final NotificationSender notificationSender;

    // Chỉ có một constructor -> Spring tự inject, không cần @Autowired.
    public StudentServiceImpl(
            StudentRepository repository,
            @Qualifier("emailSender") NotificationSender notificationSender) {
        this.repository = repository;
        this.notificationSender = notificationSender;
    }

    @Override
    public Student create(String name, String email) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Tên sinh viên không được rỗng");
        }
        if (email == null || !email.contains("@")) {
            throw new IllegalArgumentException("Email không hợp lệ");
        }
        Student saved = repository.insert(name.strip(), email.strip());
        notificationSender.send(saved.email(), "Tạo hồ sơ sinh viên thành công");
        return saved;
    }

    @Override
    public Student getById(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException(id));
    }

    @Override
    public List<Student> getAll() {
        return repository.findAll();
    }

    @Override
    public void delete(long id) {
        if (!repository.deleteById(id)) {
            throw new StudentNotFoundException(id);
        }
    }
}
```

**Phân tích từng thành phần:**

1. `@Service` giúp class trở thành Spring-managed Bean. Đây là annotation mô tả vai trò nghiệp vụ, không phải tên gọi tùy ý.
2. Constructor nhận hai *dependency* thay vì gọi `new`. Spring tìm Bean tương thích và truyền vào khi tạo Service.
3. `StudentRepository` là abstraction. Việc thay `JdbcStudentRepository` bằng một implementation khác có thể giữ nguyên hợp đồng Service nếu thiết kế phù hợp.
4. `@Qualifier("emailSender")` phân biệt giữa hai `NotificationSender` cùng kiểu.
5. Vì class chỉ có **một** constructor, `@Autowired` trên constructor thường **không bắt buộc**.
6. Dùng `final` để biểu đạt dependency đã hoàn chỉnh sau khi khởi tạo; tránh thay đổi tùy tiện.
7. Validation ở đây chỉ để thực hành: kiểm tra email bằng `contains("@")` **không phải** kiểm định email chuẩn cho production.

**Bài quan sát:** đổi qualifier thành `smsSender`, restart và POST lại; log phải chuyển sang `[MOCK SMS]`. Đổi thành tên không tồn tại sẽ gây lỗi khởi tạo Bean. Hãy giải thích vì sao đây là *dependency resolution error* chứ không phải lỗi HTTP.

### 2.1. Constructor vs setter vs field injection

**Constructor (ưu tiên cho dependency bắt buộc):**

```java
@Service
class OrderService {
    private final PaymentGateway gateway;
    OrderService(PaymentGateway gateway) { this.gateway = gateway; }
}
```

`PaymentGateway` ở đây là interface minh họa; muốn chạy đoạn này phải tự định nghĩa interface/Bean tương ứng.

**Setter (phù hợp một số dependency tùy chọn/cấu hình lại):**

```java
@Component
class ReportService {
    private Formatter formatter;
    @Autowired
    public void setFormatter(Formatter formatter) {
        this.formatter = formatter;
    }
}
```

**Field injection (biết để đọc code cũ; không phải lựa chọn ưu tiên):**

```java
@Component
class LegacyService {
    @Autowired
    private Formatter formatter;
}
```

Hai ví dụ dùng `Formatter` là đoạn minh họa **không nằm trong project mẫu**, cần tự định nghĩa Bean nếu muốn chạy. Field injection khiến dependency bị ẩn trong constructor, khó tạo đối tượng thủ công và khó dùng `final`.

### 2.2. `@Primary`, `@Qualifier` và optional dependency

- `@Qualifier("beanName")`: chọn chính xác Bean trong ngữ cảnh có nhiều ứng viên.
- `@Primary`: xác định ứng viên mặc định khi inject theo type, trừ trường hợp có qualifier rõ ràng.
- `Optional<SomeType>` hoặc `ObjectProvider<SomeType>`: dùng khi dependency *thực sự* có thể không tồn tại; không phải cách che lỗi cấu hình.
- `@Autowired(required = false)` có tồn tại, nhưng không có nghĩa mọi kiểu constructor đều trở thành “tùy chọn” theo cách giống setter/field. Cần đọc đúng quy tắc constructor resolution.

> **Câu hỏi suy luận:** Nếu thêm `@Primary` cho `SmsNotificationSender` nhưng Service vẫn viết `@Qualifier("emailSender")`, Bean nào được chọn? **Đáp án:** `emailSender`; qualifier tường minh ưu tiên trong tình huống này.

---

## LAB 3 — IoC Container, `@Bean` và Bean metadata

### Bước 1: Định nghĩa Bean bằng Java configuration

**File:** `src/main/java/vn/edu/demo/springlab/config/AppConfig.java`

```java
package vn.edu.demo.springlab.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.time.Clock;

@Configuration
public class AppConfig {
    @Bean
    public Clock appClock() {
        return Clock.systemUTC();
    }
}
```

`@Configuration` đánh dấu class cấu hình. `@Bean` cho biết giá trị trả về của method phải được quản lý như một Bean; tên Bean mặc định là tên method (`appClock`). Đây là cách thích hợp để cấu hình **class từ thư viện ngoài** mà bạn không thể tự thêm `@Component` vào mã nguồn. Mặc định Bean trên có singleton scope.

### Bước 2: Lấy Bean từ `ApplicationContext`

```java
// Đoạn minh họa đặt bên trong một method của Bean/controller/test:
Clock a = context.getBean(Clock.class);
Clock b = context.getBean(Clock.class);
System.out.println(a == b);  // true: cùng 1 Bean singleton trong context này
```

Ở project thực tế, ta **ưu tiên inject** qua constructor; `context.getBean(...)` chủ yếu dùng trong thí nghiệm quản lý Bean hoặc trường hợp động thật sự cần. Không nên biến mọi Service thành Service Locator.

### Bước 3: Phân biệt hai container

| Tiêu chí | `BeanFactory` | `ApplicationContext` |
|---|---|---|
| Vai trò | Hợp đồng gốc cho quản lý/lấy Bean | Giao diện mở rộng BeanFactory, có thêm dịch vụ ứng dụng |
| Các khả năng thường dùng | `getBean`, quản lý định nghĩa và dependency | Application events, message resolution/i18n, resource/pattern loading, integration với nhiều cơ chế Spring |
| Dùng trong bài lab | Hiểu nền tảng | **Có**: Boot tạo `ApplicationContext` |
| Lời khuyên | Không tự khởi tạo container tối giản cho web app mới | Sử dụng Boot hoặc `AnnotationConfigApplicationContext` khi học Spring Core |

**Lưu ý khi dùng XML:** `XmlBeanFactory` là cách tiếp cận cũ, không được dùng làm ví dụ thực hành trên Spring mới. `BeanFactory`/`ApplicationContext` là **interface**, không phải “hai class để `new` trực tiếp”. `ClassPathXmlApplicationContext` là một implementation cụ thể mà ta dùng ở Lab 6.

### Bước 4: Bean name và alias

`@Component("emailSender")` đặt tên Bean rõ ràng; nếu bỏ tên, Spring thường dùng tên suy ra từ class (ví dụ `emailNotificationSender`). Có thể đăng ký nhiều alias cho cùng một Bean bằng XML `<alias>` hoặc cấu hình thích hợp; **alias không tạo thêm object**.

---

## LAB 4 — REST Controller kết nối các Bean

### Bước 1: Tạo exception khi không có dữ liệu

**File:** `src/main/java/vn/edu/demo/springlab/exception/StudentNotFoundException.java`

```java
package vn.edu.demo.springlab.exception;

public class StudentNotFoundException extends RuntimeException {
    public StudentNotFoundException(long id) {
        super("Không tìm thấy sinh viên có id=" + id);
    }
}
```

### Bước 2: Tạo Controller chỉ xử lý HTTP

**File:** `src/main/java/vn/edu/demo/springlab/controller/StudentController.java`

```java
package vn.edu.demo.springlab.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.demo.springlab.domain.Student;
import vn.edu.demo.springlab.dto.CreateStudentRequest;
import vn.edu.demo.springlab.service.StudentService;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private final StudentService service;

    public StudentController(StudentService service) {
        this.service = service;
    }

    @GetMapping
    public List<Student> list() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Student get(@PathVariable long id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<Student> create(@RequestBody CreateStudentRequest request) {
        Student created = service.create(request.name(), request.email());
        return ResponseEntity
                .created(URI.create("/api/students/" + created.id()))
                .body(created);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
```

### Bước 3: Chuyển exception thành HTTP response hợp lý

**File:** `src/main/java/vn/edu/demo/springlab/controller/ApiExceptionHandler.java`

```java
package vn.edu.demo.springlab.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import vn.edu.demo.springlab.exception.StudentNotFoundException;
import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(StudentNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(StudentNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(IllegalArgumentException ex) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", ex.getMessage()));
    }
}
```

**Giải thích REST:**

| HTTP | Endpoint | Xử lý | Kỳ vọng |
|---|---|---|---|
| GET | `/api/students` | Danh sách sinh viên | 200 + JSON array |
| GET | `/api/students/{id}` | Chi tiết theo ID | 200 hoặc 404 |
| POST | `/api/students` | Tạo mới từ JSON | 201 + Location header |
| DELETE | `/api/students/{id}` | Xóa | 204 hoặc 404 |

Có thể xem và gọi thử các endpoint ngay trên trình duyệt tại `http://localhost:8080/swagger-ui.html`. Đặc tả OpenAPI JSON được phục vụ tại `http://localhost:8080/v3/api-docs`.

**Tại sao không viết `new StudentServiceImpl(...)` trong Controller?** Vì `StudentController` chỉ cần biết hợp đồng Service, không biết cách lắp repository/sender. Container nhận trách nhiệm đó. Ở service có thể sử dụng AOP mà Controller không cần thay đổi.

### Bước 4: Thử API từng bước bằng Terminal

**Terminal 1 — chạy ứng dụng:**

```bash
mvn spring-boot:run
```

**Terminal 2 — dùng curl:**

```bash
# 1. Danh sách ban đầu: []
curl -i http://localhost:8080/api/students

# 2. Tạo sinh viên; lưu ý dùng dấu nháy đơn trong macOS/Linux.
curl -i -X POST http://localhost:8080/api/students   -H 'Content-Type: application/json'   -d '{"name":"Nguyen Van An","email":"an@example.com"}'

# 3. Lấy danh sách sau khi tạo
curl -i http://localhost:8080/api/students

# 4. Lấy theo ID (sau lần tạo đầu tiên trên hệ thống mới: id=1)
curl -i http://localhost:8080/api/students/1

# 5. Kiểm tra một ID không có
curl -i http://localhost:8080/api/students/9999

# 6. Dữ liệu không hợp lệ (thiếu tên)
curl -i -X POST http://localhost:8080/api/students   -H 'Content-Type: application/json'   -d '{"name":"","email":"an@example.com"}'

# 7. Xóa, sau đó GET lại
curl -i -X DELETE http://localhost:8080/api/students/1
curl -i http://localhost:8080/api/students/1
```

**PowerShell:** `curl` có thể là alias của lệnh khác trên một số môi trường; dùng `curl.exe` hoặc `Invoke-RestMethod`. Đối với `curl.exe`, cách escape JSON khác nhau giữa shell; nếu gặp lỗi, dùng Postman với Body → raw → JSON.

**Phản hồi tham khảo của POST thành công:**

```http
HTTP/1.1 201 Created
Location: /api/students/1
Content-Type: application/json

{"id":1,"name":"Nguyen Van An","email":"an@example.com"}
```

**Lưu ý:** Header phụ và thứ tự thuộc tính JSON có thể khác. Nếu bạn đã tạo nhiều sinh viên hoặc test trước đó, ID không nhất thiết bằng `1`.

**Kiểm chứng quan trọng:** Trong Terminal 1 xuất hiện log `[MOCK EMAIL]` và log AOP từ service (Lab 7). Nếu không thấy log, đừng kết luận AOP đã chạy — kiểm tra package và cấu hình aspect.

---

## LAB 5 — Bean scopes: singleton, prototype và request

### 5.1. `singleton` không đồng nghĩa Singleton design pattern toàn JVM

Spring singleton nghĩa là **một instance cho mỗi Bean definition trong mỗi IoC container**. Hai application context riêng có thể chứa các instance khác nhau, ngay cả khi cùng một class. Đừng suy ra chỉ có một instance tuyệt đối trong JVM.

### 5.2. Prototype tạo object mới khi *yêu cầu container lấy Bean*

**File:** `src/main/java/vn/edu/demo/springlab/scope/RequestToken.java`

```java
package vn.edu.demo.springlab.scope;

import org.springframework.beans.factory.config.ConfigurableBeanFactory;
import org.springframework.context.annotation.Scope;
import org.springframework.stereotype.Component;
import java.util.UUID;

@Component
@Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE)
public class RequestToken {
    private final String id = UUID.randomUUID().toString();
    public String id() { return id; }
}
```

### 5.3. Request scope gắn với mỗi HTTP request

**File:** `src/main/java/vn/edu/demo/springlab/scope/RequestTrace.java`

```java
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
```

`@RequestScope` chỉ hoạt động khi có web-aware `ApplicationContext` và một HTTP request đang active. Thông thường không gọi Bean request-scoped từ `main()` hay unit test thuần không có request. Annotation này sử dụng scoped proxy theo mặc định, thuận tiện khi một singleton cần inject request-scoped dependency.

### 5.4. Endpoint thực nghiệm so sánh scope

**File:** `src/main/java/vn/edu/demo/springlab/controller/ScopeController.java`

```java
package vn.edu.demo.springlab.controller;

import org.springframework.context.ApplicationContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.edu.demo.springlab.scope.RequestToken;
import vn.edu.demo.springlab.scope.RequestTrace;
import java.time.Clock;
import java.util.Map;

@RestController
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
```

Chạy hai lần:

```bash
curl -s http://localhost:8080/api/scopes
curl -s http://localhost:8080/api/scopes
```

**Dự đoán trước khi chạy:**

```json
{
  "singletonSame": true,
  "prototypeSame": false,
  "prototypeId1": "UUID_A",
  "prototypeId2": "UUID_B",
  "requestSameWithinCall": true,
  "requestId": "UUID_OF_THIS_REQUEST"
}
```

Các UUID là ví dụ mô tả **hình dạng** kết quả, không phải chuỗi cố định. Khi gửi HTTP request mới, `requestId` phải thay đổi; trong cùng request, hai lần truy cập `RequestTrace` phải có cùng `id`. Thứ tự key trong JSON không được bảo đảm.

### 5.5. Bẫy prototype-in-singleton

```java
@Component
class SingletonConsumer {
    private final RequestToken token;

    SingletonConsumer(RequestToken token) {
        this.token = token;
    }

    String currentToken() {
        return token.id();
    }
}
```

**Dự đoán:** `SingletonConsumer.currentToken()` gọi nhiều lần **vẫn trả cùng token**, vì prototype chỉ được inject **một lần** lúc Spring tạo singleton. Nếu thật sự cần prototype mới mỗi lần dùng, inject `ObjectProvider<RequestToken>` và gọi `getObject()` tại thời điểm cần. Đây là ví dụ quan trọng để hiểu scope theo thời điểm tạo/inject.

### 5.6. Bảng scopes (các phạm vi của Spring)

| Scope | Vòng đời/tính chất | Áp dụng |
|---|---|---|
| `singleton` (mặc định) | Một instance trong một context/Bean definition | Stateless service, repository |
| `prototype` | Instance mới mỗi lần yêu cầu Bean từ container | Đối tượng trạng thái ngắn hạn |
| `request` | Một instance trên một HTTP request | Request context/trace |
| `session` | Một instance trên một HTTP session | Giỏ hàng/session preferences có cân nhắc |
| `application` | Theo `ServletContext` | Dùng trong web app phù hợp |
| `websocket` | Theo một WebSocket session | Ứng dụng WebSocket |

**Lưu ý về phạm vi Bean:** `global-session` là khái niệm lịch sử gắn với Portlet; không nên trình bày như scope web thông thường của Spring hiện đại. Spring container **không tự gọi destroy callback cho mỗi prototype Bean** như với singleton lúc đóng context; người dùng cần quản lý tài nguyên bổ sung nếu prototype nắm giữ tài nguyên.

---

## LAB 6 — Bean lifecycle, XML configuration, inheritance và alias

### 6.1. Lifecycle theo Spring

```text
Bean definition / component scan
  → Instantiate bean
  → Inject dependencies / bind properties
  → Bean post-processors
  → @PostConstruct (hoặc init-method, InitializingBean)
  → Ready for use
  → ApplicationContext closes
  → @PreDestroy (hoặc destroy-method, DisposableBean)
```

Đây là sơ đồ **giản lược**: thứ tự chi tiết giữa các loại callback và BeanPostProcessor còn phụ thuộc điểm mở rộng cụ thể. Không dùng log để suy luận chính xác toàn bộ thứ tự nội bộ nếu chưa đọc đặc tả.

### 6.2. Dùng `@PostConstruct` và `@PreDestroy`

**File:** `src/main/java/vn/edu/demo/springlab/lifecycle/LifecycleTracker.java`

```java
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
```

Khởi động ứng dụng: quan sát log `[BEAN LIFECYCLE] Khởi tạo ...`. Dừng bằng `Ctrl + C` trong điều kiện shutdown bình thường: quan sát log dọn dẹp. `@PostConstruct` và `@PreDestroy` hiện đại cần import từ **`jakarta.annotation`**, **không dùng** `javax.annotation` như những dự án rất cũ.

**Thử nghiệm:** bỏ `@Component` khỏi class và chạy lại. Nếu không cấu hình Bean bằng cơ chế khác, callback sẽ không chạy vì đây không còn là Spring-managed Bean.

### 6.3. Cấu hình legacy XML: còn dùng để đọc project cũ

Spring hiện đại vẫn hỗ trợ XML Bean definitions, nhưng với ứng dụng mới nên ưu tiên annotations + Java config cho phần lớn trường hợp. **Không dùng `XmlBeanFactory`**.

Bước 1: class Java thường, không gắn `@Component`:

**File:** `src/main/java/vn/edu/demo/springlab/legacy/GreetingFormatter.java`

```java
package vn.edu.demo.springlab.legacy;

public class GreetingFormatter {
    private String prefix;

    public GreetingFormatter() { }
    public void setPrefix(String prefix) { this.prefix = prefix; }
    public String greet(String name) { return prefix + ", " + name + "!"; }
}
```

Bước 2: định nghĩa bean mẫu, bean con và alias trong XML:

**File:** `src/main/resources/legacy-beans.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
         https://www.springframework.org/schema/beans/spring-beans.xsd">

    <!-- Bean mẫu để tái sử dụng CẤU HÌNH; không phải kế thừa Java. -->
    <bean id="greetingTemplate"
          class="vn.edu.demo.springlab.legacy.GreetingFormatter"
          abstract="true">
        <property name="prefix" value="Xin chào"/>
    </bean>

    <bean id="friendlyGreeting" parent="greetingTemplate">
        <property name="prefix" value="Chào bạn"/>
    </bean>
    <alias name="friendlyGreeting" alias="helloBean"/>
</beans>
```

Bước 3: tạo `ApplicationContext` đọc file XML và dùng Bean:

**File:** `src/main/java/vn/edu/demo/springlab/legacy/LegacyXmlDemo.java`

```java
package vn.edu.demo.springlab.legacy;

import org.springframework.context.support.ClassPathXmlApplicationContext;

public class LegacyXmlDemo {
    public static void main(String[] args) {
        try (var context =
                new ClassPathXmlApplicationContext("legacy-beans.xml")) {
            GreetingFormatter greeting =
                    context.getBean("friendlyGreeting", GreetingFormatter.class);
            System.out.println(greeting.greet("Spring"));
        }
    }
}
```

**Cách chạy ví dụ XML:** trong IDE, mở `LegacyXmlDemo.java` và chọn **Run main**. Đây là một `main()` độc lập với máy chủ Spring Boot, sử dụng classpath project Maven. Kết quả kỳ vọng:

```text
Chào bạn, Spring!
```

**Chú ý:** `parent="greetingTemplate"` là **kế thừa Bean definition/configuration**, **không phải** `extends` trong Java. `abstract="true"` ngăn bean mẫu được khởi tạo riêng; bean con nhận cấu hình và override `prefix`. Alias `helloBean` trỏ đến **cùng một** Bean `friendlyGreeting`.

### 6.4. Ba cách khởi tạo Bean (constructor và factory method)

**(a) Constructor — thường gặp nhất**

```xml
<bean id="greeting" class="vn.edu.demo.springlab.legacy.GreetingFormatter"/>
```

**(b) Static factory method — ví dụ minh họa độc lập**

```java
public final class TokenFactory {
    private TokenFactory() { }
    public static String createToken() { return "demo-token"; }
}
```

```xml
<bean id="token" class="example.TokenFactory" factory-method="createToken"/>
```

Thay `example.TokenFactory` bằng package thực tế khi tạo file; ví dụ này không nằm trong project mẫu.

**(c) Instance factory method — ví dụ minh họa**

```xml
<bean id="factory" class="example.ObjectFactory"/>
<bean id="target" factory-bean="factory" factory-method="create"/>
```

Ví dụ cần một class `example.ObjectFactory` có public method `create()` để chạy. **Không** dùng `class=` trên `target` khi lựa chọn `factory-bean` theo cơ chế này.

Trong thực hành hiện đại, `@Bean` trong `@Configuration` thường đơn giản và type-safe hơn để tạo Bean từ các object ngoài thư viện.

### 6.5. Hai cơ chế lifecycle cũ nên biết để đọc code

**Interface** `InitializingBean.afterPropertiesSet()` và `DisposableBean.destroy()`; **XML** `init-method` và `destroy-method`. Ngoài ra Java config có thể dùng `@Bean(initMethod = "...", destroyMethod = "...")`. Với ứng dụng mới, cân nhắc `@PostConstruct`/`@PreDestroy` khi phù hợp vì không phải implements interface riêng của Spring.

---

## LAB 7 — Aspect-Oriented Programming (AOP)

### 7.1. Vì sao cần AOP?

Khi 20 Service cần đo thời gian thực thi, chèn `System.nanoTime()` vào từng method sẽ tạo mã lặp và làm nhiễu nghiệp vụ. AOP cho phép đặt *cross-cutting concern* ở một component riêng và “áp dụng” nó vào tập method thỏa điều kiện.

**Không dùng AOP để giấu nghiệp vụ quan trọng**; logic thay đổi dữ liệu, kiểm soát quyền truy cập hoặc transaction phải được thiết kế có chủ đích, có kiểm thử phù hợp. Logging/timing là ví dụ an toàn để bắt đầu.

### 7.2. Thuật ngữ bắt buộc (Spring AOP)

| Thuật ngữ | Diễn giải trong ví dụ |
|---|---|
| **Aspect** | Class `ExecutionTimeAspect` chứa logic logging/timing |
| **Advice** | Method có `@Before`, `@Around`, `@AfterThrowing` |
| **Join point** | Điểm thực thi method mà Spring AOP có thể can thiệp |
| **Pointcut** | Biểu thức chọn method `execution(public * ...service.*.*(..))` |
| **Target** | `StudentServiceImpl` là object nghiệp vụ |
| **Proxy** | Wrapper do Spring tạo, tiếp nhận lời gọi trước khi chuyển cho target |
| **Weaving** | Khái niệm kết hợp aspect với target; Spring AOP chủ yếu dùng proxy, khác với weaving bytecode của full AspectJ |

### 7.3. Viết một Aspect gồm ba loại advice

**File:** `src/main/java/vn/edu/demo/springlab/aop/ExecutionTimeAspect.java`

```java
package vn.edu.demo.springlab.aop;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.AfterThrowing;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Aspect
@Component
public class ExecutionTimeAspect {
    private static final Logger log =
            LoggerFactory.getLogger(ExecutionTimeAspect.class);

    // Áp dụng cho public method thuộc các class trong package service.
    @Before("execution(public * vn.edu.demo.springlab.service.*.*(..))")
    public void beforeServiceCall() {
        log.info("[AOP BEFORE] Sắp gọi service");
    }

    @Around("execution(public * vn.edu.demo.springlab.service.*.*(..))")
    public Object measure(ProceedingJoinPoint joinPoint) throws Throwable {
        long start = System.nanoTime();
        try {
            return joinPoint.proceed();
        } finally {
            double millis = (System.nanoTime() - start) / 1_000_000.0;
            log.info("[AOP AROUND] {} chạy trong {} ms",
                    joinPoint.getSignature().toShortString(), millis);
        }
    }

    @AfterThrowing(
            pointcut = "execution(public * vn.edu.demo.springlab.service.*.*(..))",
            throwing = "error")
    public void onError(Throwable error) {
        log.warn("[AOP ERROR] {}: {}",
                error.getClass().getSimpleName(), error.getMessage());
    }
}
```

**Đọc biểu thức pointcut:**

```text
execution(public * vn.edu.demo.springlab.service.*.*(..))
          │      │                │           │ │
          │      │                │           │ └─ mọi danh sách tham số
          │      │                │           └── mọi method
          │      │                └────────────── mọi class trực tiếp trong package service
          │      └─────────────────────────────── mọi kiểu trả về
          └────────────────────────────────────── public method
```

**`*` trong phần package ở đây không tự động đi qua mọi cấp package con**. Với package con lồng nhau cần kiểm tra và sửa pointcut tương ứng (thường dùng `..`). Chỉ nên target phần có chủ ý; pointcut quá rộng gây log rác hoặc overhead.

**Quan sát kết quả:** khi gọi `POST /api/students`, console phải có log Before/ Around và Mock Email. Khi `GET /api/students/9999`, ngoài log Around có thêm log `@AfterThrowing` vì Service ném `StudentNotFoundException`.

### 7.4. Proxy và cái bẫy self-invocation

```java
@Service
class PaymentService {
    public void outer() {
        inner(); // Gọi ngay trên this; thường không đi qua Spring AOP proxy.
    }
    public void inner() {
        // Nếu pointcut chỉ target inner(), advice có thể KHÔNG chạy ở đây.
    }
}
```

**Lý do:** một method trong target gọi method khác của chính object đó (`this.inner()`), lời gọi nội bộ không đi qua proxy Spring. **Không** kết luận Spring AOP intercept được mọi method/constructor/field access. Các lưu ý:

- Advice proxy-based thường hoạt động cho các lời gọi qua Spring-managed Bean/proxy.
- `private`, `final` và một số method không thể override/proxy theo cách thông thường sẽ có giới hạn; phụ thuộc loại proxy và thiết kế.
- Với self-invocation, cách dễ hiểu là **tách hành vi cần được advice sang Bean khác**, rồi inject Bean đó; không nên lạm dụng `AopContext.currentProxy()`.
- Nếu cần weaving vào bytecode, đây là chủ đề **full AspectJ**, không tương đương Spring AOP cơ bản.
- **AOP không thay thế middleware/filter** ở mọi tầng xử lý HTTP; lựa chọn đúng điểm can thiệp phụ thuộc yêu cầu.

### 7.5. So sánh các advice thường gặp

| Advice | Thời điểm | Lưu ý |
|---|---|---|
| `@Before` | Trước khi method được gọi | Không bọc toàn bộ flow |
| `@AfterReturning` | Sau khi trả kết quả bình thường | Có thể truy cập kết quả để quan sát |
| `@AfterThrowing` | Khi method phát sinh exception | Log/metric, tránh nuốt exception vô ý |
| `@After` | Sau khi thực thi, kể cả có lỗi | Gần với `finally` |
| `@Around` | Bao quanh method | **Phải** gọi `proceed()` nếu muốn target chạy; xử lý exception cẩn thận |

**Câu hỏi:** Bỏ `joinPoint.proceed()` trong `@Around` có phải cách “giảm thời gian chạy Service” không? **Không**: bạn đã ngăn phương thức nghiệp vụ được gọi, làm đổi semantics của hệ thống.

---

## LAB 8 — Unit/Integration Test: chứng minh code hoạt động

**Tư duy kiểm thử:** Không chấm bài bằng ảnh terminal “ứng dụng đã startup”. Cần assertion tự động về logic, scope, dependency và proxy.

**File:** `src/test/java/vn/edu/demo/springlab/StudentServiceTest.java`

```java
package vn.edu.demo.springlab;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.aop.support.AopUtils;
import vn.edu.demo.springlab.domain.Student;
import vn.edu.demo.springlab.scope.RequestToken;
import vn.edu.demo.springlab.service.StudentService;
import java.time.Clock;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class StudentServiceTest {
    @Autowired StudentService service;
    @Autowired ApplicationContext context;

    @Test
    void shouldCreateFindAndDeleteStudent() {
        Student created = service.create("Lan", "lan@example.com");
        assertNotNull(created.id());
        assertEquals("Lan", service.getById(created.id()).name());
        service.delete(created.id());
        assertThrows(RuntimeException.class,
                () -> service.getById(created.id()));
    }

    @Test
    void shouldRespectSingletonAndPrototypeScopes() {
        assertSame(context.getBean(Clock.class), context.getBean(Clock.class));
        assertNotSame(context.getBean(RequestToken.class),
                      context.getBean(RequestToken.class));
    }

    @Test
    void shouldUseSpringAopProxyForStudentService() {
        assertTrue(AopUtils.isAopProxy(service));
    }

    @Test
    void shouldRejectEmptyName() {
        assertThrows(IllegalArgumentException.class,
                () -> service.create("  ", "x@example.com"));
    }
}
```

Chạy:

```bash
mvn clean test
```

`StudentServiceTest` có **4 test case**; toàn bộ suite còn kiểm tra Swagger/OpenAPI và chính sách SQL chỉ đọc. Test dùng H2 thay SQL Server và tắt RabbitMQ listener nên không cần khởi động các dịch vụ ngoài. Khi tất cả thành công, Maven kết thúc với `BUILD SUCCESS`. Kiểm tra request-scoped Bean được thực hiện bằng API endpoint thay vì `getBean(RequestTrace.class)` trong test không có HTTP request.

**Đánh giá chất lượng test:**

- `assertSame` chứng minh hai lần yêu cầu cùng `Clock` singleton trả về cùng object.
- `assertNotSame` chứng minh `RequestToken` prototype tạo object mới mỗi lần tra cứu từ context.
- `AopUtils.isAopProxy(service)` chứng minh Service là proxy, nhưng **chưa chứng minh** từng pointcut/advice được thực thi đúng. Muốn mạnh hơn, cần kiểm tra một effect có thể quan sát được (ví dụ test advice qua bean đo đếm hoặc output capture).
- Test CRUD cần bổ sung cases kiểm tra HTTP 400/404 và concurrency khi học chương Spring MVC/testing nâng cao.

---

## Triển khai SQL Server, RabbitMQ và Qwen

Toàn bộ stack có thể chạy bằng Docker Compose:

```bash
cp .env.example .env
# Thay mật khẩu mẫu trong .env
docker compose up --build
```

Compose khởi động SQL Server, tạo database/tài khoản, import schema và dữ liệu mẫu, khởi động RabbitMQ, tải model Ollama `qwen2.5:3b`, rồi chạy ứng dụng. Lần đầu có thể tốn thời gian tải image và model. API sinh báo cáo nhận yêu cầu tại `POST /api/reports`, trả về job ID để client kiểm tra `GET /api/reports/{id}`. Danh sách template có tại `GET /api/reports/templates`; template `.md` nằm trong `src/main/resources/report-templates/`.

Database quản lý sinh viên cùng kho hàng/sản phẩm/nhà cung cấp/đơn mua nằm trong SQL Server. File `src/main/resources/db/sample-data.sql` có thể chạy trong SQL Server Management Studio sau khi chọn database `SpringLab`; Compose tự import file khi khởi tạo. Xem [`database/schema.md`](./database/schema.md) và [`database/schemadb.md`](./database/schemadb.md) để biết cấu trúc và ngữ cảnh LLM. Câu SQL do LLM tạo bị giới hạn ở `SELECT`, allowlist bảng, tài khoản DB chỉ đọc, tối đa 500 dòng và 15 giây timeout.

---

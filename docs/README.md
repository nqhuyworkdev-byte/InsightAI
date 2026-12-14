# Spring Framework — Chapter 05: Hands-on Labs

Dự án minh họa IoC/Dependency Injection, Bean scopes/lifecycle, XML configuration,
REST Controller, Spring AOP, SQL Server, RabbitMQ, Ollama/Qwen text-to-SQL và
báo cáo bất đồng bộ trên Java 17+.

## Chạy toàn bộ stack bằng Docker Compose

```bash
cp .env.example .env
# Đổi các mật khẩu mẫu trong .env trước khi triển khai.
docker compose up --build
```

Lần đầu chạy sẽ tải SQL Server, RabbitMQ và model Ollama `qwen2.5:3b`; bước tải model có thể mất vài phút và cần vài GB dung lượng. SQL Server chạy trên `1433`, RabbitMQ management UI trên `15672`, Ollama trên `11434`, Spring API trên `8080`. SQL Server container chính thức yêu cầu CPU Linux x86-64; cấu hình Compose dùng amd64, nhưng chạy giả lập trên ARM/macOS có thể chậm hoặc không được Microsoft hỗ trợ. Stack sử dụng volume để giữ database, RabbitMQ và model. Dừng stack bằng `Ctrl+C`; dùng `docker compose down` để dừng và giữ dữ liệu. Không xóa volume nếu muốn giữ database.

Mở [Swagger UI](http://localhost:8080/swagger-ui.html); OpenAPI JSON có tại [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs).

## API tạo báo cáo

Liệt kê template:

```bash
curl http://localhost:8080/api/reports/templates
```

Gửi yêu cầu sinh báo cáo. API trả `202 Accepted` cùng `jobId` và URL kiểm tra trạng thái; truy vấn SQL và sinh nội dung chạy bất đồng bộ qua RabbitMQ:

```bash
curl -i -X POST http://localhost:8080/api/reports \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"Thống kê số lượng tồn kho theo sản phẩm và kho, nêu mặt hàng cần nhập thêm","templateId":"inventory"}'

curl http://localhost:8080/api/reports/{jobId}
```

Trạng thái chuyển từ `QUEUED` → `RUNNING` → `COMPLETED` hoặc `FAILED`. Khi hoàn tất, phản hồi gồm `generatedSql`, `rows` và nội dung Markdown `report`. Các template `.md` hiện có: `inventory`, `management`.

LLM chỉ được yêu cầu tạo một lệnh `SELECT`. Ứng dụng kiểm tra cú pháp theo allowlist bảng và chạy câu lệnh qua tài khoản SQL Server riêng chỉ có quyền đọc; kết quả tối đa 500 dòng và timeout 15 giây. Đây là hàng rào nhiều lớp nhưng không thay thế đăng nhập/ủy quyền khi triển khai công khai. Bảo vệ API, đổi tất cả mật khẩu mẫu, giới hạn truy cập mạng tới SQL Server/RabbitMQ/Ollama, và chỉ mở cổng cần thiết trước khi đưa lên production.

## Database và chạy kiểm thử

- Database `SpringLab` được tạo bởi `database/bootstrap.sql`; tài khoản app và read-only được tạo trong `database/users.sql`.
- Schema SQL Server: `src/main/resources/db/schema.sql`.
- Dữ liệu mẫu import vào SQL Server: `src/main/resources/db/sample-data.sql`. Compose tự chạy các script này khi khởi tạo.
- Mô tả cấu trúc cho người đọc: `database/schema.md`; hướng dẫn schema cho LLM: `database/schemadb.md`.
- Student API hiện lưu dữ liệu trong SQL Server thay vì bộ nhớ; `report_jobs` giữ trạng thái/kết quả của các job.
- Nếu chạy ứng dụng ngoài Compose, hãy chạy bootstrap/schema/data/user scripts tương ứng trước; Spring SQL auto-init mặc định tắt để tránh chạy T-SQL theo cơ chế chia câu lệnh JDBC không phù hợp.

Chạy tests độc lập với SQL Server bằng H2:

```bash
mvn clean test
```

Xem [CHUONG_05_HUONG_DAN_LAP_TRINH_SPRING.md](./CHUONG_05_HUONG_DAN_LAP_TRINH_SPRING.md) để làm theo các LAB 1–8.

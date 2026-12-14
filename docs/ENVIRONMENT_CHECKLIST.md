# Checklist môi trường trước khi demo

Tại thư mục có `docker-compose.yml`:

```powershell
docker compose ps
docker compose logs --tail=100 app
```

Kiểm tra các địa chỉ:
- Spring API: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI: `http://localhost:8080/v3/api-docs`
- RabbitMQ Management: `http://localhost:15672`
- Ollama API: `http://localhost:11434`

Trước khi demo:
- Xác nhận SQL Server healthy và database `SpringLab` có sample data.
- Xác nhận RabbitMQ healthy và queue consumer đang hoạt động.
- Xác nhận model cấu hình trong `app.ollama.model` đã được tải.
- Xác nhận `.env` tồn tại cục bộ nhưng không đưa vào Git/ZIP nộp.
- Tạo trước một báo cáo hoàn thành để tránh chờ tải model trong lúc trình bày.
- Chuẩn bị một report FAILED có kiểm soát nếu cần demo retry; không cố tình làm hỏng môi trường đang dùng để nộp.

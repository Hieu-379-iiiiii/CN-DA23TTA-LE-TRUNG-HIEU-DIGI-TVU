# ĐỀ TÀI: XÂY DỰNG ỨNG DỤNG HỖ TRỢ PHÁT TRIỂN KỸ NĂNG SỐ CHO SINH VIÊN ĐẠI HỌC TRÀ VINH
 
<p align="center">
  <img width="180" height="180" alt="DigiTVU_ICOn" src="https://github.com/user-attachments/assets/e705fa49-9013-4c0a-9777-547d1beed9f1" />
</p>

<p align="center">
  <strong>ỨNG DỤNG HỖ TRỢ PHÁT TRIỂN KỸ NĂNG SỐ CHO SINH VIÊN ĐẠI HỌC TRÀ VINH</strong>
</p>

<p align="center">
  Digital Competence Development Platform for Tra Vinh University Students
</p>

---

# 📑 DANH MỤC

- [1. THÔNG TIN TÁC GIẢ](#1-thông-tin-tác-giả-)
- [2. GIỚI THIỆU ĐỒ ÁN & CHỨC NĂNG CHÍNH](#2-giới-thiệu-đồ-án--chức-năng-chính)
  - [2.1. Mô tả ngắn](#21-mô-tả-ngắn)
  - [2.2. Các chức năng chính](#22-các-chức-năng-chính)
- [3. CÔNG NGHỆ SỬ DỤNG](#3-công-nghệ-sử-dụng)
- [4. HƯỚNG DẪN CÀI ĐẶT](#4-hướng-dẫn-cài-đặt)
  - [4.1. Yêu cầu hệ thống](#41-yêu-cầu-hệ-thống)
  - [4.2. Cấu hình biến môi trường](#42-cấu-hình-biến-môi-trường)
  - [4.3. Khởi chạy dự án](#43-khởi-chạy-dự-án)
  - [4.4. Kiểm tra hệ thống](#44-kiểm-tra-hệ-thống)
  - [4.5. Dừng và quản lý hệ thống](#45-dừng-và-quản-lý-hệ-thống)
- [5. KIẾN TRÚC HỆ THỐNG](#5-kiến-trúc-hệ-thống)
- [6. CẤU HÌNH VÀ BẢO MẬT](#6-cấu-hình-và-bảo-mật)
- [7. XỬ LÝ SỰ CỐ THƯỜNG GẶP](#7-xử-lý-sự-cố-thường-gặp)

---


# 1. THÔNG TIN TÁC GIẢ

- **Giảng viên hướng dẫn:** Thạch Kọng Saoane
- **Sinh viên thực hiện:** Lê Trung Hiếu
- **Mã số sinh viên:** 110123011
- **Mã lớp:** DA23TTA
- **Liên hệ:** thuathan64@gmail.com

# 2. GIỚI THIỆU ĐỒ ÁN & CHỨC NĂNG CHÍNH

## 2.1. Mô tả ngắn

DIGI TVU là ứng dụng web được xây dựng nhằm hỗ trợ sinh viên Trường Đại học Trà Vinh tiếp cận, học tập và phát triển năng lực số thông qua hệ thống tài liệu, khóa học và các hoạt động đánh giá trực tuyến.

Hệ thống được phát triển dựa trên khung năng lực số theo thông tư 02/2025/TT/BGDĐT, nhằm cung cấp môi trường học tập và tự đánh giá năng lực số một cách có hệ thống.

Ứng dụng hướng đến việc giúp sinh viên nhận biết năng lực hiện tại, tiếp cận kiến thức phù hợp và từng bước cải thiện khả năng sử dụng công nghệ trong học tập.

## 2.2. Các chức năng chính

**Đối với người dùng:**

- **Quản lý tài khoản:** Đăng ký, đăng nhập, xác thực tài khoản và quản lý thông tin cá nhân.
- **Tra cứu nội dung:** Tìm kiếm và truy cập các bài viết, khóa học, kỹ năng và tài liệu học tập.
- **Học tập trực tuyến:** Theo dõi các khóa học, chuỗi nội dung và tiến độ học tập.
- **Đánh giá năng lực số:** Thực hiện các bài kiểm tra nhằm đánh giá mức độ hiểu biết và khả năng vận dụng kỹ năng số.
- **Theo dõi tiến độ:** Ghi nhận trạng thái học tập và kết quả hoàn thành các hoạt động.
- **Phát triển kỹ năng số:** Tiếp cận nội dung học tập theo các lĩnh vực năng lực số của DigComp.

**Đối với quản trị viên:**

- **Dashboard quản trị:** Theo dõi và quản lý tổng quan dữ liệu hệ thống.
- **Quản lý bài viết:** Thêm, chỉnh sửa, xóa và quản lý nội dung bài viết.
- **Quản lý khóa học:** Quản lý thông tin và nội dung các khóa học.
- **Quản lý kỹ năng:** Quản lý danh mục kỹ năng số và cấu trúc phân cấp kỹ năng.
- **Quản lý chuỗi nội dung:** Tổ chức và quản lý các series học tập.
- **Quản lý bài kiểm tra:** Tạo và quản lý nội dung đánh giá.
- **Quản lý người dùng:** Theo dõi và quản lý tài khoản người dùng.
- **Quản lý danh mục:** Quản lý thẻ (tags), nhóm nội dung và các thành phần liên quan.

# 3. CÔNG NGHỆ SỬ DỤNG

Dự án sử dụng kiến trúc phân tách giữa giao diện người dùng, máy chủ xử lý nghiệp vụ và cơ sở dữ liệu.

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| Frontend | React, Vite | Xây dựng giao diện người dùng |
| Backend | Node.js, Express.js | Xử lý nghiệp vụ và cung cấp API |
| Database | PostgreSQL | Lưu trữ dữ liệu hệ thống |
| Vector Search | pgvector | Hỗ trợ lưu trữ và truy vấn dữ liệu vector |
| Authentication | JWT | Xác thực và phân quyền người dùng |
| Email Service | Node.js, SMTP | Gửi mã OTP xác thực qua email |
| Web Server | Nginx | Reverse proxy, phục vụ frontend và API |
| Caching | Nginx Proxy Cache | Lưu trữ tạm thời các phản hồi API công khai |
| Rate Limiting | Nginx | Giới hạn tần suất yêu cầu từ client |
| Containerization | Docker, Docker Compose | Đóng gói và triển khai các dịch vụ |

# 4. HƯỚNG DẪN CÀI ĐẶT

## 4.1. Yêu cầu hệ thống

Trước khi triển khai dự án, cần chuẩn bị các công cụ sau:

- Docker Engine hoặc Docker Desktop.
- Docker Compose.
- Git (nếu tải mã nguồn từ repository).
- Tài khoản Gmail và Google App Password nếu sử dụng chức năng gửi email OTP.

## 4.2. Cấu hình biến môi trường

Từ thư mục chứa dự án, di chuyển vào thư mục Project:

```bash
cd Project
cp .env.example .env
```

Mở file Project/.env và cấu hình các biến môi trường tương ứng.

### Các biến môi trường quan trọng

| Biến | Chức năng | Giá trị ví dụ |
|---|---|---|
| POSTGRES_USER | Tên người dùng PostgreSQL | digi_tvu |
| POSTGRES_PASSWORD | Mật khẩu PostgreSQL | Mật khẩu mạnh |
| POSTGRES_DB | Tên cơ sở dữ liệu | digi-tvu |
| DB_PORT | Cổng PostgreSQL trên máy chủ | 5432 |
| NGINX_PORT | Cổng truy cập ứng dụng | 8080 |
| JWT_SECRET | Khóa bí mật ký JWT | Chuỗi ngẫu nhiên |
| OTP_SERVICE_API_KEY | Khóa xác thực giữa backend và OTP service | Chuỗi ngẫu nhiên |
| SMTP_HOST | Máy chủ SMTP | smtp.gmail.com |
| SMTP_PORT | Cổng SMTP | 587 |
| SMTP_USER | Tài khoản gửi email | example@gmail.com |
| SMTP_PASS | Mật khẩu ứng dụng Gmail | Google App Password |
| SMTP_FROM | Địa chỉ email người gửi | example@gmail.com |
| VITE_API_URL | Địa chỉ API sử dụng khi build frontend | / |
| VITE_TINYMCE_API_KEY | API key của [TinyMCE](https://www.tiny.cloud/) | TinyMCE API key |
| PUBLIC_BASE_URL | URL công khai dùng cho liên kết hình ảnh | http://localhost:8080 |

### Cấu hình kết nối cơ sở dữ liệu

Biến DATABASE_URL sử dụng thông tin kết nối PostgreSQL. Docker Compose sẽ thay thế các giá trị biến môi trường tương ứng khi khởi chạy:

```env
DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@db:5432/${POSTGRES_DB}
```

Trong môi trường Docker, cần giữ nguyên các hostname nội bộ:

- DB_HOST: db
- OTP_SERVICE_URL: http://otp-service:5100

Đây là tên dịch vụ được Docker Compose sử dụng để các container giao tiếp với nhau trong mạng nội bộ.

### Tạo khóa bí mật

Có thể sử dụng OpenSSL để tạo chuỗi ngẫu nhiên cho các biến bí mật:

```bash
openssl rand -hex 32
```

**Lưu ý:** Không đưa file .env chứa thông tin xác thực thực tế lên repository công khai.

## 4.3. Khởi chạy dự án

Tại thư mục Project, thực hiện lệnh:

```bash
docker compose up -d --build
```

Docker Compose sẽ tự động xây dựng và khởi chạy các dịch vụ:

- PostgreSQL Database.
- Backend API.
- OTP Email Service.
- Nginx Web Server.

Các tập lệnh khởi tạo cơ sở dữ liệu trong thư mục database/ được thực thi khi PostgreSQL khởi tạo volume dữ liệu lần đầu tiên.

Sau khi triển khai thành công, có thể truy cập ứng dụng thông qua:

| Thành phần | Địa chỉ |
|---|---|
| Frontend | http://localhost:8080 |
| Backend API | http://localhost:8080/api |
| OTP Service | Không công khai trực tiếp qua Nginx |

Cổng truy cập thực tế được xác định bởi biến NGINX_PORT trong file .env.

## 4.4. Kiểm tra hệ thống

Kiểm tra trạng thái các container:

```bash
docker compose ps
```

Kiểm tra nhật ký hoạt động:

```bash
docker compose logs --tail=100
```

Kiểm tra riêng từng dịch vụ:

```bash
docker compose logs db backend otp-service
```

Nếu các container đều hoạt động bình thường, hệ thống đã sẵn sàng để truy cập và sử dụng.

## 4.5. Dừng và quản lý hệ thống

**Dừng các container nhưng giữ nguyên dữ liệu:**

```bash
docker compose stop
```

**Khởi động lại các container:**

```bash
docker compose start
```

**Dừng và xóa container cùng network:**

```bash
docker compose down
```

**Dừng và xóa cả volume dữ liệu:**

```bash
docker compose down -v
```

Lưu ý: Lệnh cuối cùng sẽ xóa dữ liệu PostgreSQL và dữ liệu được lưu trong các Docker volume tương ứng. Chỉ sử dụng khi thực sự muốn khởi tạo lại hệ thống từ đầu.

### Xây dựng lại sau khi thay đổi mã nguồn

```bash
docker compose up -d --build
```

Nếu chỉ muốn xây dựng lại frontend và Nginx:

```bash
docker compose build nginx
docker compose up -d nginx
```

# 5. KIẾN TRÚC HỆ THỐNG

DIGI TVU sử dụng kiến trúc nhiều dịch vụ được triển khai thông qua Docker Compose. Các thành phần được tổ chức độc lập nhằm phân chia trách nhiệm xử lý và thuận tiện cho việc bảo trì, mở rộng.

**Luồng xử lý tổng quát:**

1. Người dùng truy cập ứng dụng thông qua trình duyệt.
2. Nginx tiếp nhận yêu cầu HTTP, phục vụ các tài nguyên frontend và điều phối các yêu cầu API.
3. Backend Express xử lý nghiệp vụ, xác thực người dùng và tương tác với cơ sở dữ liệu.
4. PostgreSQL chịu trách nhiệm lưu trữ dữ liệu hệ thống.
5. OTP Service đảm nhiệm việc gửi mã xác thực qua email khi được yêu cầu.

**Các dịch vụ trong hệ thống:**

| Dịch vụ | Trách nhiệm |
|---|---|
| Nginx | Web server, reverse proxy, cache và rate limiting |
| Backend | API, xử lý nghiệp vụ và xác thực |
| Database | Lưu trữ dữ liệu PostgreSQL và pgvector |
| OTP Service | Gửi email xác thực |

Các dịch vụ giao tiếp với nhau thông qua Docker network. Người dùng bên ngoài chỉ cần truy cập thông qua cổng được Nginx công khai, trong khi các dịch vụ nội bộ không cần mở cổng trực tiếp ra Internet.

# 6. CẤU HÌNH VÀ BẢO MẬT

Hệ thống áp dụng một số cơ chế nhằm nâng cao tính an toàn và hiệu quả trong quá trình vận hành:

- **JWT Authentication:** Sử dụng JSON Web Token để xác thực các yêu cầu từ người dùng.
- **OTP Verification:** Xác thực tài khoản thông qua mã OTP gửi qua email.
- **API Rate Limiting:** Giới hạn tần suất yêu cầu nhằm giảm thiểu các truy cập quá mức.
- **API Response Caching:** Lưu tạm thời phản hồi của một số API công khai nhằm giảm tải cho backend.
- **Request Cache Bypass:** Không sử dụng shared cache cho các yêu cầu có thông tin xác thực hoặc cookie.
- **Docker Isolation:** Phân tách các dịch vụ thông qua môi trường container và mạng nội bộ.
- **Environment Variables:** Quản lý thông tin xác thực và khóa bí mật thông qua biến môi trường.

# 7. XỬ LÝ SỰ CỐ THƯỜNG GẶP

### 7.1. Cổng kết nối đã được sử dụng

Nếu cổng 8080 hoặc 5432 đã được một ứng dụng khác sử dụng, hãy thay đổi giá trị NGINX_PORT hoặc DB_PORT trong file .env.

Sau đó triển khai lại:

```bash
docker compose up -d
```

### 7.2. Cơ sở dữ liệu chưa được khởi tạo

Các tập lệnh SQL trong thư mục database/ chỉ được thực thi khi PostgreSQL tạo volume dữ liệu lần đầu tiên.

Nếu cần khởi tạo lại hoàn toàn cơ sở dữ liệu, có thể sử dụng:

```bash
docker compose down -v
docker compose up -d --build
```

**Lưu ý:** Thao tác này xóa dữ liệu hiện có.

### 7.3. Không gửi được email OTP

Kiểm tra lại các biến SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS và SMTP_FROM.

Nếu sử dụng Gmail, cần tạo Google App Password thay vì sử dụng mật khẩu đăng nhập Gmail thông thường.

### 7.4. Frontend không thể kết nối Backend

Kiểm tra biến VITE_API_URL trong file .env.

Đối với triển khai Docker sử dụng Nginx làm reverse proxy, nên sử dụng:

```env
VITE_API_URL=/
```

Cấu hình này cho phép frontend gửi yêu cầu API cùng origin và để Nginx điều phối các đường dẫn /api đến backend.

### 7.5. Lỗi kết nối PostgreSQL

Kiểm tra DATABASE_URL và đảm bảo hostname trong môi trường Docker là db.

Đồng thời xác nhận POSTGRES_USER, POSTGRES_PASSWORD và POSTGRES_DB trùng khớp với thông tin cấu hình của PostgreSQL.

---

**Tài liệu cài đặt thủ công không sử dụng Docker:**

Tham khảo [DOC/README.md](DOC/README.md).

---

<p align="center">
  <strong>DIGI TVU</strong>
  <br>
  <sub>Digital Competence Development Platform</sub>
  <br>
  Trường Đại học Trà Vinh
</p>

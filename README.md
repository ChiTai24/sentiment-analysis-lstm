# SentimentPro: Phân Tích Cảm Xúc Nâng Cao Bằng LSTM

Ứng dụng web phân tích cảm xúc (Sentiment Analysis) sử dụng mạng nơ-ron hồi quy LSTM (Long Short-Term Memory) nâng cao. Dự án được xây dựng với backend Flask (Python) và một giao diện web (dashboard) hiện đại theo phong cách Glassmorphism, giúp trực quan hóa độ tin cậy của mô hình, các token văn bản đã được tiền xử lý và hỗ trợ dịch thuật thời gian thực.

Được phát triển bởi **Nhóm ED3**.

---

## 🌟 Tính Năng Nổi Bật

- **Động cơ Mạng Nơ-ron LSTM**: Mô hình đã được train sẵn (`best_model.h5`) xây dựng trên nền tảng Keras/TensorFlow.
- **Tích Hợp Dịch Thuật**: Kết nối trực tiếp với API Google Translate, cho phép người dùng nhập tiếng Việt (hoặc các ngôn ngữ khác) và dịch sang tiếng Anh ngay lập tức trước khi phân tích để đạt độ chính xác cao nhất.
- **Giao Diện Dashboard Hiện Đại & Trực Quan**:
  - Biểu tượng cảm xúc động (Smile/Frown) tự động thay đổi theo kết quả phân tích.
  - Thanh đo độ tin cậy (Confidence Bar) thể hiện mức độ mạnh/yếu của cảm xúc.
  - Các tab hiển thị chi tiết: Văn bản gốc (Original Text), Văn bản đã xử lý (Processed Text), và Thông số kỹ thuật (Technical Details - điểm số thô, độ dài chuỗi, thời gian xử lý).
  - Chế độ Sáng/Tối (Light/Dark mode).
  - Bộ các câu test mẫu phong phú (Tích cực, Tiêu cực, Câu lắt léo) dễ dàng tải nhanh chỉ với 1 cú click.
- **Hệ Thống API RESTful**: Cung cấp các endpoint sạch (`/analyze`, `/translate`, `/api/status`) dễ dàng tích hợp vào các ứng dụng khác.

---

## 📁 Cấu Trúc Dự Án

```text
├── best_model.h5          # Mô hình LSTM Keras đã train sẵn
├── tokenizer.pkl          # File lưu trữ bộ từ vựng (tokenizer) đã lưu bằng pickle
├── server.py              # File chạy server Flask và logic tiền xử lý ngôn ngữ tự nhiên (NLP)
├── enhanced_lstm_model.py # Định nghĩa kiến trúc mô hình và helper hỗ trợ train
├── requirements.txt       # Danh sách các thư viện Python cần cài đặt
├── templates/
│   └── pro.html           # File giao diện chính của dashboard
├── static/
│   ├── css/
│   │   └── pro.css        # File style định hình giao diện (hiệu ứng, giao diện tối/sáng)
│   └── js/
│   │   └── pro.js         # Logic JavaScript xử lý tương tác giao diện và gọi API
└── models/                # Thư mục phụ để lưu trữ mô hình (nếu có)
```

---

## 🚀 Cài Đặt & Chạy Dự Án

### Yêu Cầu Hệ Thống

Máy của bạn cần cài đặt sẵn **Python (phiên bản từ 3.8 đến 3.11)**.

### Bước 1: Tải mã nguồn về máy

Tải file ZIP của dự án về máy và giải nén ra một thư mục.

### Bước 2: Cài đặt các thư viện cần thiết

Mở Terminal / Command Prompt hoặc PowerShell tại thư mục dự án và chạy lệnh sau:

```bash
pip install -r requirements.txt
```

### Bước 3: Khởi động Server

Chạy file backend Flask bằng lệnh:

```bash
python server.py
```

Khi chạy thành công, terminal sẽ xuất hiện dòng chữ:
`Model best_model.h5 and tokenizer loaded successfully!` và `* Running on http://127.0.0.1:5000`.

### Bước 4: Mở giao diện trên trình duyệt

Mở trình duyệt web của bạn và truy cập địa chỉ:

```
http://127.0.0.1:5000
```

---

## 📝 Hướng Dẫn Sử Dụng Chi Tiết

1. **Phân tích tiếng Anh trực tiếp**: Nhập bất kỳ câu tiếng Anh nào (VD: _"I love this product!"_) vào ô nhập liệu rồi nhấn nút **Analyze Sentiment** (hoặc tổ hợp phím `Ctrl + Enter`).
2. **Phân tích tiếng Việt**:
   - Nhập hoặc dán đoạn văn bản tiếng Việt của bạn vào ô nhập liệu.
   - Nhấp vào nút **"Dịch sang tiếng Anh"** để dịch tự động.
   - Sau khi câu dịch tiếng Anh xuất hiện, nhấn nút **Analyze Sentiment**.
3. **Sử dụng mẫu test sẵn**: Chọn các tab ở phần "Example Texts" (Positive, Negative, Tricky) và nhấn vào một ô mẫu để tự động điền nội dung vào ô phân tích phía trên.
4. **Xem thông tin kỹ thuật**: Chuyển đổi giữa các tab **Original Text**, **Processed Text** và **Technical Details** để xem chi tiết cách mô hình tách từ, điểm số phân tích và tốc độ xử lý của mô hình.

---

## 🛠️ Tài Liệu API

### 1. Phân tích Cảm Xúc (Analyze Sentiment)

- **Endpoint**: `/analyze`
- **Method**: `POST`
- **Body dữ liệu truyền lên**:
  ```json
  {
    "text": "Nội dung cần phân tích"
  }
  ```
- **Kết quả trả về**:
  ```json
  {
    "confidence": 0.985,
    "model_type": "standard",
    "processed_text": "nội dung đã xử lý",
    "raw_score": 0.985,
    "sentiment": "positive",
    "text": "Nội dung cần phân tích"
  }
  ```

### 2. Dịch văn bản (Translate Text)

- **Endpoint**: `/translate`
- **Method**: `POST`
- **Body dữ liệu truyền lên**:
  ```json
  {
    "text": "Xin chào",
    "source_lang": "vi",
    "target_lang": "en"
  }
  ```
- **Kết quả trả về**:
  ```json
  {
    "original_text": "Xin chào",
    "source_language": "vi",
    "target_language": "en",
    "translated_text": "Hello"
  }
  ```
  --CAM ON VI DA DEM--

# BÀI TẬP LỚN: WEBSITE LUYỆN ĐỀ THI TRẮC NGHIỆM THPT
## Phần: Tìm kiếm đề thi – Lịch sử làm bài – Thống kê – Xếp hạng

**Sinh viên thực hiện:** Ngô Huy Tuấn

---

## 1. Giới thiệu

Phần bài tập này xây dựng nhóm chức năng giúp người học **tìm đúng đề thi cần luyện**, **xem lại quá trình làm bài**, **theo dõi tiến bộ bằng số liệu và biểu đồ**, và **so sánh kết quả với những người học khác** thông qua bảng xếp hạng.

Phần bài gồm cả hai phía:
- **Backend (máy chủ API):** xử lý tìm kiếm, lọc, tính toán thống kê, xếp hạng và xuất dữ liệu.
- **Frontend (giao diện web):** hiển thị bộ lọc, bảng, biểu đồ và các trang tương ứng.

### Mục tiêu
1. Tìm kiếm đề thi nhanh, chính xác, kể cả khi người dùng gõ tiếng Việt không dấu.
2. Lọc đề theo môn, khối thi, năm, độ khó; sắp xếp và phân trang kết quả.
3. Cho người học xem lại toàn bộ lịch sử các lần làm bài.
4. Thống kê điểm số cá nhân: tổng quan, xu hướng, kết quả theo từng môn, chuỗi ngày luyện tập.
5. Gợi ý đề phù hợp để người học luyện tiếp.
6. Xếp hạng người học theo điểm.
7. Cho phép xuất lịch sử ra file CSV để lưu trữ và mở bằng Excel.

---

## 2. Công nghệ và ngôn ngữ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ chính | **JavaScript (ES6+)** cho cả backend và frontend |
| Backend | **Node.js**, framework **Express** |
| Cơ sở dữ liệu | **MongoDB** (dịch vụ MongoDB Atlas), thư viện **Mongoose** |
| Truy vấn thống kê | **MongoDB Aggregation Pipeline** (`$match`, `$group`, `$sort`, `$lookup`, `$unwind`, `$project`, `$dateToString`...) |
| Xác thực | **JWT (JSON Web Token)**, gửi qua header `Authorization: Bearer <token>` |
| Frontend | **React** (JSX), **React Router** (điều hướng), **Vite** (công cụ build) |
| Giao diện | **CSS thuần** (biến CSS, Flexbox, Grid, responsive), biểu đồ **SVG** tự vẽ |
| Giao tiếp | **REST API**, định dạng dữ liệu **JSON**; xuất dữ liệu dạng **CSV** |
| Kiểm thử | **`node:test`** (bộ kiểm thử có sẵn của Node.js) |
| Công cụ | Git và GitHub, Visual Studio Code, MongoDB Atlas |

---

## 3. Tổng quan chức năng

| STT | Chức năng | Mô tả ngắn |
|---|---|---|
| 1 | Tìm kiếm đề thi | Tìm theo tiêu đề, **không phân biệt dấu tiếng Việt** |
| 2 | Lọc và sắp xếp đề | Theo môn, khối, năm, độ khó; 6 kiểu sắp xếp; phân trang |
| 3 | Lịch sử làm bài | Danh sách các lần nộp bài, lọc theo môn và khoảng ngày, sắp xếp, phân trang |
| 4 | Xuất lịch sử ra CSV | Tải lịch sử về dạng file mở được bằng Excel |
| 5 | Thống kê tổng quan | Số lượt làm, số đề đã làm, điểm trung bình, điểm cao nhất, tổng thời gian |
| 6 | Biểu đồ điểm | Điểm 10 lần làm gần nhất, điểm theo từng môn |
| 7 | Chuỗi ngày luyện tập | Chuỗi hiện tại, chuỗi dài nhất, lịch hoạt động 12 tuần |
| 8 | Gợi ý đề nên làm | Dựa trên môn điểm thấp và các môn chưa thử |
| 9 | Bảng xếp hạng | Theo từng đề hoặc theo điểm trung bình, lọc theo môn |
| 10 | Hạng của tôi | Hiển thị vị trí của người dùng trên bảng xếp hạng |
| 11 | Thống kê từng đề | Phổ điểm, điểm trung bình/cao nhất/thấp nhất, hạng của tôi trên đề |
| 12 | Câu hỏi sai nhiều nhất | Dành cho quản trị viên, giúp phát hiện câu quá khó |

---

## 4. Kiến trúc và luồng hoạt động

```
Trình duyệt (React + Vite, cổng 5173)
        │   fetch(JSON) + header Authorization: Bearer <token>
        ▼
Máy chủ Express (Node.js, cổng 5000)
        │   middleware xác thực JWT → router → xử lý → trả JSON
        ▼
MongoDB (Mongoose): users · subjects · blocks · exams · questions · submissions
```

**Luồng xử lý một yêu cầu thống kê:**
1. Người dùng mở trang (ví dụ *Thống kê*), React gọi API bằng `fetch` kèm token đăng nhập.
2. Middleware `protect` kiểm tra token; sai hoặc hết hạn trả lỗi 401.
3. Router thực hiện truy vấn/aggregation trên MongoDB, chỉ tính các bài **đã chấm** (`status = graded`).
4. Máy chủ trả JSON theo chuẩn `{ success, data, pagination }`.
5. React hiển thị dữ liệu thành bảng, thẻ số liệu và biểu đồ.

Phần này **chỉ đọc** dữ liệu bài làm, không ghi hay sửa dữ liệu.

---

## 5. Backend

### 5.1. Danh sách API

Ký hiệu: 🌐 công khai · 🔑 cần đăng nhập · 👑 chỉ quản trị viên.

| Method | Đường dẫn | Quyền | Chức năng |
|---|---|---|---|
| GET | `/api/exams` | 🌐 | Tìm kiếm, lọc, sắp xếp, phân trang đề thi |
| GET | `/api/exams/filters` | 🌐 | Dữ liệu cho các ô lọc (năm, độ khó, môn, khối, kiểu sắp xếp) |
| GET | `/api/stats/history` | 🔑 | Lịch sử các lần nộp bài |
| GET | `/api/stats/overview` | 🔑 | Thống kê tổng quan cá nhân |
| GET | `/api/stats/leaderboard` | 🔑 | Bảng xếp hạng |
| GET | `/api/stats/activity` | 🔑 | Chuỗi ngày luyện tập, lịch hoạt động |
| GET | `/api/stats/exams/:id` | 🔑 | Thống kê chi tiết một đề thi |
| GET | `/api/stats/recommendations` | 🔑 | Gợi ý đề nên làm |
| GET | `/api/stats/leaderboard/me` | 🔑 | Hạng của người dùng hiện tại |
| GET | `/api/stats/history/export` | 🔑 | Xuất lịch sử ra CSV |

Phản hồi thành công: `{ "success": true, "data": ..., "pagination": {...} }`.
Phản hồi lỗi: `{ "success": false, "message": "...", "code": "..." }` với mã HTTP 400 (dữ liệu sai), 401 (chưa đăng nhập), 403 (không đủ quyền), 404 (không tìm thấy).

### 5.2. Tìm kiếm, lọc và phân trang đề thi — `GET /api/exams`

| Tham số | Ví dụ | Ý nghĩa |
|---|---|---|
| `q` | `q=toan` | Tìm theo tiêu đề (không phân biệt dấu, hoa/thường) |
| `subject`, `block` | `subject=id1,id2` | Lọc theo môn / khối; nhiều giá trị cách nhau bằng dấu phẩy |
| `year` | `year=2024,2025` | Lọc theo năm |
| `difficulty` | `difficulty=easy,hard` | `easy` (dễ), `medium` (trung bình), `hard` (nâng cao) |
| `sort` | `sort=popular` | `newest`, `oldest`, `popular` (nhiều lượt làm), `year_desc`, `year_asc`, `title` |
| `page`, `limit` | `page=2&limit=12` | Phân trang (mặc định 12, tối đa 50) |

Người dùng thường chỉ thấy các đề đã xuất bản; quản trị viên được lọc thêm theo trạng thái xuất bản.

**Thuật toán tìm kiếm không phân biệt dấu** (module `vietnamese.js`):
1. Chuẩn hóa chuỗi nhập vào bằng `normalize('NFD')`, loại bỏ các ký tự dấu kết hợp, đổi `đ` thành `d`, chuyển chữ thường.
2. Với mỗi nguyên âm (`a, e, i, o, u, y`) và chữ `d`, tạo một **lớp ký tự** chứa mọi biến thể có dấu, chữ hoa lẫn chữ thường. Ví dụ `a` → `[aàáảãạăằắẳẵặâầấẩẫậ…]`.
3. Các ký tự còn lại được **escape** để ký tự đặc biệt của regex (`( [ . *`...) không làm hỏng truy vấn.
4. Kết quả là một `RegExp` dùng để lọc trường `title` trong MongoDB.

Nhờ đó gõ `toan` vẫn tìm ra "Đề thi thử **Toán** 2025", gõ `vat ly` ra "**Vật lý**".

### 5.3. Lịch sử làm bài — `GET /api/stats/history`

Tham số: `exam`, `subject`, `from`, `to` (định dạng `YYYY-MM-DD`), `sort` (`newest` | `oldest` | `score`), `page`, `limit`.
Mỗi dòng gồm: đề thi (tiêu đề, năm, độ khó), môn học, điểm, số câu đúng, tổng số câu, thời gian làm, thời điểm nộp, có nộp trễ hay không.

### 5.4. Thống kê tổng quan — `GET /api/stats/overview`

Trả về:
- `totalAttempts`: tổng số lượt nộp bài.
- `distinctExams`: số đề khác nhau đã làm.
- `avgScore`, `bestScore`: điểm trung bình và điểm cao nhất (thang 10).
- `totalTimeSeconds`: tổng thời gian làm bài.
- `bySubject`: số lượt, điểm trung bình, điểm cao nhất theo từng môn.
- `recent`: 10 lần làm gần nhất (xếp từ cũ đến mới để vẽ biểu đồ).

### 5.5. Chuỗi ngày luyện tập — `GET /api/stats/activity?days=84`

- Gom các bài đã chấm theo **ngày theo giờ Việt Nam** bằng `$dateToString` với múi giờ `Asia/Ho_Chi_Minh`, thống kê số lượt, điểm trung bình, thời gian từng ngày.
- **Chuỗi hiện tại**: đếm lùi các ngày liên tiếp có làm bài, bắt đầu từ hôm nay. Nếu hôm nay chưa làm nhưng hôm qua có làm thì chuỗi vẫn được giữ.
- **Chuỗi dài nhất**: duyệt các ngày đã sắp xếp, đếm đoạn liên tiếp dài nhất.
- Tham số `days` từ 7 đến 365, mặc định 84 ngày (12 tuần).

### 5.6. Thống kê một đề thi — `GET /api/stats/exams/:id`

- `summary`: số lượt làm, số người làm, điểm trung bình, cao nhất, thấp nhất, thời gian làm trung bình, số bài nộp trễ.
- `distribution`: **phổ điểm** chia 5 khoảng `[0,2) [2,4) [4,6) [6,8) [8,10]`.
- `mine`: số lần người dùng đã làm, điểm tốt nhất, hạng trên đề này.
- `hardestQuestions` (**chỉ quản trị viên**): 5 câu có tỉ lệ sai cao nhất, gồm số lượt đúng, sai, bỏ trống.

Cách tính "câu sai nhiều nhất": `$unwind` mảng câu trả lời của các bài đã chấm → `$group` theo từng câu hỏi (đếm đúng và bỏ trống) → tỉ lệ sai = (tổng − đúng) / tổng → sắp xếp giảm dần → `$lookup` lấy nội dung câu.
Đề chưa xuất bản chỉ quản trị viên xem được; người khác nhận lỗi 404.

### 5.7. Gợi ý đề nên làm — `GET /api/stats/recommendations?limit=6`

1. Tính điểm trung bình của người dùng theo từng môn.
2. Lấy các đề đã xuất bản mà người dùng **chưa làm**.
3. Ưu tiên **môn có điểm trung bình thấp nhất** trước, rồi đến **các môn chưa từng thử**.
4. Mỗi môn lấy tối đa 2 đề cho đa dạng; thiếu thì bù thêm, tối đa `limit` đề (1 đến 20).
5. Mỗi đề kèm **lý do gợi ý**, ví dụ: *"Môn Vật lý: điểm trung bình 6.25 — nên luyện thêm"*.
6. Người dùng mới (chưa làm bài nào) nhận các đề được nhiều người làm nhất.

### 5.8. Bảng xếp hạng — `GET /api/stats/leaderboard` và `/leaderboard/me`

| Chế độ | Cách xếp hạng |
|---|---|
| Có tham số `exam` | Mỗi người lấy **lần làm tốt nhất** trên đề đó; cùng điểm thì **làm nhanh hơn** xếp trên |
| Không có `exam` | Mỗi đề lấy lần làm tốt nhất, sau đó lấy **điểm trung bình** các đề; cùng điểm thì ai làm nhiều đề hơn, rồi ai nhanh hơn, xếp trên |
| `subject` | Chỉ tính các bài thuộc môn đó |
| `minExams` | Chỉ xếp những người đã làm ít nhất N đề |

`/leaderboard/me` trả về `{ rank, total, score, examsTaken, timeSpentSeconds }` cho người dùng hiện tại, kể cả khi họ nằm ngoài top hiển thị; `rank` là `null` nếu chưa có trong bảng. Bảng xếp hạng **không trả email** của người dùng để bảo vệ quyền riêng tư.

### 5.9. Xuất CSV — `GET /api/stats/history/export`

- Lọc theo `subject`, `from`, `to`, `sort` giống trang Lịch sử; tối đa 5.000 dòng.
- Gồm 9 cột: Đề thi, Môn, Năm, Điểm, Số câu đúng, Tổng số câu, Thời gian làm (giây), Nộp lúc, Nộp trễ.
- Trả `Content-Type: text/csv; charset=utf-8` và `Content-Disposition: attachment`.
- File có **BOM UTF-8** và xuống dòng CRLF để Excel hiển thị đúng tiếng Việt.
- **Chống CSV injection**: ô bắt đầu bằng `=`, `+`, `-`, `@` được thêm dấu `'` phía trước (trừ số thật như `-5`); ô có dấu phẩy, nháy kép hoặc xuống dòng được bọc trong dấu nháy kép.

### 5.10. Các module tiện ích

Các hàm thuần (không truy cập database) nên dễ kiểm thử:

| File | Hàm | Chức năng |
|---|---|---|
| `utils/vietnamese.js` | `removeDiacritics`, `accentInsensitiveRegex` | Bỏ dấu, tạo regex tìm kiếm không dấu |
| `utils/statsMath.js` | `toDayKey`, `addDays`, `computeStreaks`, `buildHistogram`, `findRank` | Quy đổi ngày theo giờ VN, tính chuỗi ngày, chia phổ điểm, tìm hạng |
| `utils/csv.js` | `escapeCell`, `toCsv` | Xuất CSV an toàn |

### 5.11. Bảo mật

| Biện pháp | Áp dụng |
|---|---|
| Xác thực JWT | Mọi API thống kê đều yêu cầu đăng nhập |
| Phân quyền theo vai trò | Câu sai nhiều nhất và xem dữ liệu người khác (`?userId=`) chỉ dành cho quản trị viên |
| Ẩn đề chưa xuất bản | Người thường không xem được thống kê của đề chưa xuất bản |
| Kiểm tra ID | ID sai định dạng trả lỗi 400 trước khi truy vấn cơ sở dữ liệu |
| Escape regex | Chống ký tự đặc biệt trong ô tìm kiếm |
| Chống CSV injection | Vô hiệu hóa công thức độc hại trong file xuất |
| Quyền riêng tư | Bảng xếp hạng không trả email |

---

## 6. Dữ liệu sử dụng

**Collection `submissions` (bài làm):** `user`, `exam`, `subject`, `status` (`in_progress` hoặc `graded`), `startedAt`, `submittedAt`, `timeSpentSeconds`, `late`, `answers[]` (`question`, `selected`, `isCorrect`, `earned`, `weight`), `score` (thang 10), `correctCount`, `answeredCount`, `totalQuestions`.

**Collection `exams` (đề thi):** `title`, `subject`, `block`, `year`, `difficulty`, `durationMinutes`, `isPublished`, `questionCount`, `attemptCount`.

Ngoài ra còn các collection `subjects`, `blocks`, `users`, `questions` được dùng để liên kết (`populate` và `$lookup`).
Mọi thống kê chỉ tính các bài có `status = graded`.

---

## 7. Frontend

### 7.1. Các trang

| Đường dẫn | Trang | Cần đăng nhập |
|---|---|---|
| `/exams` | Danh sách đề thi (tìm kiếm và bộ lọc) | Không |
| `/history` | Lịch sử làm bài | Có |
| `/stats` | Thống kê kết quả | Có |
| `/leaderboard` | Bảng xếp hạng | Có |
| `/exams/:id/stats` | Thống kê một đề thi | Có |

### 7.2. Trang Đề thi
- Ô tìm kiếm có **debounce 400 ms** (gõ xong mới gửi yêu cầu, tránh gọi API sau mỗi phím).
- 5 bộ lọc: môn, khối, năm, độ khó, sắp xếp; nút "Xóa bộ lọc".
- **Bộ lọc được lưu trên URL** (`?q=&subject=&year=&difficulty=&sort=&page=`): tải lại trang hoặc gửi link vẫn giữ nguyên kết quả; đổi bộ lọc thì tự về trang 1.
- Thẻ đề hiển thị môn, độ khó, năm, khối, thời lượng, số câu, số lượt làm.
- Phân trang 12 đề mỗi trang; có trạng thái đang tải, lỗi (nút "Thử tải lại") và không có kết quả.

### 7.3. Trang Lịch sử
- Bộ lọc theo môn, khoảng ngày, kiểu sắp xếp; cảnh báo khi "Từ ngày" sau "Đến ngày".
- Bảng gồm đề thi, môn, điểm, đúng/tổng, thời gian làm, thời điểm nộp.
- **Huy hiệu điểm đổi màu:** từ 8 trở lên (xanh), từ 5 đến dưới 8 (vàng), dưới 5 (đỏ); có nhãn "Nộp trễ".
- Nút **Xuất CSV** tải file theo đúng bộ lọc đang chọn.

### 7.4. Trang Thống kê
1. 5 thẻ số liệu: số lượt làm, số đề đã làm, điểm trung bình, điểm cao nhất, tổng thời gian.
2. **Biểu đồ đường** điểm 10 lần làm gần nhất.
3. **Chuỗi ngày luyện tập** (hiện tại, dài nhất, số ngày đã luyện) và **lịch hoạt động 12 tuần** kiểu GitHub: ô càng đậm càng nhiều lượt làm.
4. **Biểu đồ cột** điểm trung bình và điểm cao nhất theo từng môn, kèm bảng chi tiết.
5. Danh sách **gợi ý đề nên làm tiếp**, mỗi đề có lý do.

Trang tải đồng thời nhiều nguồn dữ liệu bằng `Promise.allSettled`: phần tổng quan là bắt buộc, còn lịch hoạt động và gợi ý nếu lỗi thì chỉ ẩn riêng phần đó.

### 7.5. Trang Xếp hạng
- Lọc theo môn, theo đề, và số đề tối thiểu.
- Bảng top 20, huy chương 🥇🥈🥉 cho ba hạng đầu, **dòng của người đang đăng nhập được tô nền và gắn nhãn "Bạn"**.
- Khung **"Hạng của bạn: #n trong N người"** hiển thị kể cả khi nằm ngoài top 20.

### 7.6. Trang Thống kê một đề
Gồm 6 thẻ số liệu, **biểu đồ phổ điểm**, thành tích của người dùng trên đề đó (số lần làm, điểm tốt nhất, hạng) và bảng *Câu hỏi sai nhiều nhất* (chỉ quản trị viên thấy).

### 7.7. Biểu đồ vẽ bằng SVG
Tự viết các thành phần biểu đồ đường, biểu đồ cột (hai cột mỗi nhóm), biểu đồ phổ điểm và lịch hoạt động bằng SVG, **không dùng thư viện ngoài**. Ưu điểm: nhẹ, không cần cài thêm gói, có tooltip khi rê chuột, tự đổi màu theo giao diện Sáng/Tối vì chỉ dùng biến màu CSS.

### 7.8. Kỹ thuật đáng chú ý
- Cờ `active` trong `useEffect` để bỏ qua kết quả của yêu cầu cũ khi người dùng vừa đổi bộ lọc (tránh lỗi bất đồng bộ).
- Debounce ô tìm kiếm; lưu trạng thái bộ lọc trên URL bằng `useSearchParams`.
- Xử lý đầy đủ ba trạng thái **đang tải / lỗi / rỗng** ở mọi trang.
- Tải CSV bằng `fetch` kèm token rồi tạo `Blob` để tải xuống (vì liên kết `<a>` thông thường không gửi được header `Authorization`).
- Giao diện responsive cho màn hình hẹp.

---

## 8. Kiểm thử

Bộ kiểm thử dùng `node:test`, chạy bằng lệnh `npm test`, gồm **14 test** cho phần này:

| Nhóm | Nội dung kiểm tra |
|---|---|
| Tìm kiếm không dấu (3) | Bỏ dấu tiếng Việt kể cả đ/Đ; gõ không dấu khớp có dấu và ngược lại; ký tự đặc biệt không làm hỏng regex |
| Chuỗi ngày luyện tập (5) | Quy đổi ngày theo giờ Việt Nam; cộng ngày qua đầu tháng, cuối năm; chuỗi hiện tại và dài nhất; chuỗi được giữ khi hôm nay chưa làm; chuỗi về 0 khi nghỉ từ 2 ngày |
| Phổ điểm và hạng (2) | Chia 5 khoảng điểm, bỏ qua giá trị rỗng; tìm hạng (trả `null` nếu không có) |
| Xuất CSV (3) | Xử lý dấu phẩy, nháy kép, xuống dòng; chặn CSV injection; có BOM UTF-8 và xuống dòng CRLF |
| API (1) | Các API mới được gắn đúng và trả 401 khi chưa đăng nhập |

Ngoài ra đã **kiểm thử thủ công** toàn bộ API trên MongoDB thật với cả tài khoản học sinh và quản trị viên: tìm kiếm có dấu/không dấu, thống kê, gợi ý, xếp hạng (thứ hạng của "hạng của tôi" khớp với bảng xếp hạng chính ở cả ba chế độ), xuất CSV, và các trường hợp lỗi (ID sai, đề không tồn tại, ngày sai định dạng).

---

## 9. Dữ liệu mẫu

Script `scripts/seed-stats.js` tạo dữ liệu để trình diễn thống kê:
- 10 đề thi demo (2 đề cho mỗi môn: Toán, Vật lý, Hóa học, Sinh học, Tiếng Anh), mỗi đề 8 câu trắc nghiệm.
- 5 tài khoản học sinh mẫu (mật khẩu `Student12345`): `an@example.com`, `binh@example.com`, `chau@example.com`, `dung@example.com`, `em@example.com`.
- 8 đến 14 bài làm mỗi học sinh, trải trong 60 ngày gần đây, có đáp án từng câu (câu càng về cuối càng khó để thống kê câu sai nhiều nhất có ý nghĩa).

Script chạy lại nhiều lần vẫn an toàn, không tạo dữ liệu trùng.

---

## 10. Cài đặt và chạy

**Yêu cầu:** Node.js 20 trở lên, một cơ sở dữ liệu MongoDB (cài trên máy hoặc MongoDB Atlas).

```bash
# 1. Cài thư viện
npm install
cd client && npm install && cd ..

# 2. Tạo file cấu hình rồi điền MONGODB_URI và JWT_SECRET
copy .env.example .env

# 3. Chạy kiểm thử (kỳ vọng tất cả test đạt)
npm test

# 4. Tạo dữ liệu
npm run seed
node scripts/seed-stats.js

# 5. Chạy ứng dụng (hai terminal)
npm run dev                  # backend  -> http://localhost:5000
cd client && npm run dev     # frontend -> http://localhost:5173
```

Kiểm tra backend: mở `http://localhost:5000/api/health`, kết quả mong đợi `{"status":"ok","db":"connected"}`.

**Tài khoản thử:** học sinh `an@example.com` / `Student12345`; quản trị viên `admin@example.com` / `Admin12345`.

**Kịch bản trình diễn gợi ý:**
1. Trang *Đề thi*: gõ `toan` (không dấu), thử các bộ lọc và sắp xếp, tải lại trang để thấy bộ lọc được giữ.
2. Đăng nhập học sinh → *Lịch sử*: lọc theo môn và ngày, bấm *Xuất CSV* rồi mở file bằng Excel.
3. *Thống kê*: các thẻ số liệu, biểu đồ, chuỗi ngày luyện tập, gợi ý đề.
4. *Xếp hạng*: đổi giữa điểm trung bình và từng đề; xem khung "Hạng của bạn".
5. Đăng nhập quản trị viên → thống kê một đề để xem bảng câu sai nhiều nhất.

---

## 11. Cấu trúc thư mục của phần bài tập

```
src/
  routes/
    stats.js              lịch sử, tổng quan, xếp hạng
    analytics.js          hoạt động, thống kê đề, gợi ý, hạng của tôi, xuất CSV
    exams.js              tìm kiếm, lọc, sắp xếp, phân trang đề thi
  utils/
    vietnamese.js         tìm kiếm không dấu
    statsMath.js          chuỗi ngày, phổ điểm, hạng
    csv.js                xuất CSV an toàn
scripts/
  seed-stats.js           dữ liệu mẫu
test/
  analytics.test.js       14 test
client/src/
  pages/
    ExamsPage.jsx         đề thi: tìm kiếm và bộ lọc
    HistoryPage.jsx       lịch sử làm bài
    StatsPage.jsx         thống kê kết quả
    LeaderboardPage.jsx   bảng xếp hạng
    ExamStatsPage.jsx     thống kê một đề thi
  components/
    StatsCharts.jsx       biểu đồ đường, cột, phổ điểm (SVG)
    ActivityHeatmap.jsx   lịch hoạt động
    Recommendations.jsx   gợi ý đề
    Pager.jsx             phân trang
  utils/format.js         định dạng thời gian, điểm
  stats.css               giao diện
  api.js                  các hàm gọi API
```

---

## 12. Hạn chế và hướng phát triển

| Hạn chế hiện tại | Hướng phát triển |
|---|---|
| Tìm kiếm dùng regex nên không tận dụng được chỉ mục | Dùng text index hoặc Atlas Search khi dữ liệu lớn |
| Bảng xếp hạng tính trực tiếp bằng aggregation mỗi lần gọi | Lưu đệm (cache) hoặc lưu riêng bảng điểm tốt nhất |
| Gợi ý đề dựa trên điểm trung bình theo môn | Phân tích theo chủ đề, dạng câu hỏi |
| Xuất CSV giới hạn 5.000 dòng | Xuất theo luồng (stream) hoặc chia trang |
| Lọc ngày ở lịch sử dùng ngày theo UTC, còn chuỗi ngày dùng giờ Việt Nam | Thống nhất múi giờ toàn hệ thống |
| Biểu đồ tự vẽ bằng SVG, tính năng tương tác còn cơ bản | Bổ sung phóng to, lọc theo khoảng thời gian trên biểu đồ |

---

## 13. Kết luận

Phần bài tập cung cấp đầy đủ chuỗi chức năng **tìm kiếm → làm bài → xem lại → thống kê → xếp hạng** cho người học: tìm đề nhanh (kể cả gõ không dấu), theo dõi tiến bộ bằng số liệu và biểu đồ trực quan, được gợi ý đề phù hợp, và so sánh kết quả với người khác. Hệ thống được xây dựng với kiến trúc rõ ràng (Express + MongoDB + React), có kiểm soát truy cập, xử lý lỗi đầy đủ, có kiểm thử tự động và dữ liệu mẫu để trình diễn.
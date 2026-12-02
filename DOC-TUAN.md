# Phần bài tập của Tuấn — Tìm kiếm/lọc đề, Lịch sử làm bài, Thống kê, Xếp hạng

**Công nghệ sử dụng:** Node.js, Express, MongoDB (Mongoose), JWT cho backend; React (Vite), React Router, SVG cho frontend; `node:test` để kiểm thử.

## 1. Chức năng đã thực hiện

| Chức năng | Mô tả |
|---|---|
| Tìm kiếm đề thi | Gõ tên đề, không cần gõ dấu (gõ "toan" vẫn ra "Toán") |
| Lọc đề thi | Lọc theo môn, năm, độ khó; có phân trang |
| Lịch sử làm bài | Xem các lần đã nộp, lọc theo môn và khoảng ngày, xuất ra file CSV |
| Thống kê cá nhân | Số lượt làm, điểm trung bình, điểm cao nhất, tổng thời gian, biểu đồ điểm, kết quả theo môn |
| Chuỗi ngày luyện tập | Số ngày liên tiếp hiện tại, chuỗi dài nhất, tổng số ngày đã luyện |
| Thống kê từng đề | Số lượt làm, số người làm, điểm TB, điểm cao nhất, phổ điểm, hạng của tôi trên đề đó |
| Gợi ý đề | Gợi ý các đề chưa làm, ưu tiên môn có điểm trung bình thấp |
| Bảng xếp hạng | Xếp theo điểm trung bình hoặc theo từng đề, lọc theo môn, hiển thị hạng của tôi |

## 2. Backend (Node.js / Express / MongoDB)

**File:** `src/routes/analytics.js`, `src/utils/statsMath.js`, `src/utils/vietnamese.js`, `test/analytics.test.js`, `scripts/seed-stats.js`. File `src/app.js` gắn router vào đường dẫn `/api/stats`; `src/routes/exams.js` dùng hàm tìm kiếm không dấu.

**Các API (đều yêu cầu đăng nhập):**
- `GET /api/stats/leaderboard/me?exam=&subject=` — hạng của tôi.
- `GET /api/stats/activity` — chuỗi ngày luyện tập.
- `GET /api/stats/exams/:id` — thống kê một đề thi.
- `GET /api/stats/recommendations` — gợi ý đề nên làm.
- `GET /api/stats/history/export` — tải lịch sử dạng CSV.

**Kỹ thuật sử dụng:**
- **Middleware xác thực:** `router.use(protect)` bắt buộc đăng nhập cho mọi route trong file; không có token thì trả 401.
- **Aggregation pipeline của MongoDB:** `$match` (lọc), `$sort` (sắp xếp), `$group` (gom nhóm, dùng `$first`, `$avg`, `$sum`), `$project` (chọn trường), `$dateToString` với múi giờ `Asia/Ho_Chi_Minh` (gom bài theo ngày giờ Việt Nam).
- **Bảng xếp hạng:** sắp xếp theo điểm giảm dần, gom theo (người dùng, đề) và lấy bài tốt nhất bằng `$first`; nếu xếp theo điểm trung bình thì gom tiếp theo người dùng bằng `$avg`. Hạng của tôi được tìm bằng hàm `findRank`.
- **Ép kiểu ObjectId:** hàm `oid()` đổi chuỗi id thành `ObjectId`, vì `aggregate` không tự ép kiểu như `find`.
- **Chuỗi ngày liên tiếp:** hàm `computeStreaks` sắp xếp các ngày đã làm, đếm chuỗi dài nhất và chuỗi hiện tại (tính lùi từ hôm nay; hôm nay chưa làm thì tính từ hôm qua).
- **Phổ điểm:** hàm `buildHistogram` chia điểm vào 5 khoảng (0–2, 2–4, 4–6, 6–8, 8–10).
- **Tìm kiếm không dấu:** hàm `accentInsensitiveRegex` bỏ dấu tiếng Việt bằng chuẩn hóa Unicode NFD, rồi thay mỗi nguyên âm bằng nhóm các biến thể có dấu trong biểu thức chính quy (RegExp).
- **Gợi ý đề:** tính điểm trung bình theo từng môn, loại các đề đã làm, sắp xếp môn điểm thấp lên đầu, lấy tối đa 6 đề kèm lý do gợi ý.
- **Xuất CSV:** thêm ký tự BOM để Excel đọc đúng tiếng Việt, bao các ô trong dấu nháy kép và thoát dấu nháy kép bên trong.
- **Xử lý bất đồng bộ:** `async/await`, `Promise.all` để chạy song song các truy vấn, bọc bằng `asyncHandler` để lỗi được chuyển cho bộ xử lý lỗi chung.
- **Kiểm thử:** `node:test` cho tìm kiếm không dấu, chuỗi ngày, phổ điểm, xếp hạng và việc các API yêu cầu đăng nhập.

## 3. Frontend (React / Vite)

**File:** `client/src/pages/` (`ExamsPage`, `HistoryPage`, `StatsPage`, `LeaderboardPage`, `ExamStatsPage`), `client/src/components/Pager.jsx`, `LineChart.jsx`, `client/src/utils/format.js`, `client/src/stats.css`, phần cuối của `client/src/api.js`.

**Các trang và đường dẫn (khai báo trong `App.jsx`):** `/exams`, `/history`, `/stats`, `/leaderboard`, `/exams/:id/stats`.

**Kỹ thuật sử dụng:**
- **React Hooks:** `useState` lưu trạng thái, `useEffect` gọi API khi dữ liệu thay đổi.
- **Debounce tìm kiếm:** dùng `setTimeout` và hàm dọn dẹp (cleanup), chờ 400ms sau khi gõ xong mới gọi API để tránh gọi sau mỗi phím.
- **Chống ghi đè dữ liệu cũ:** cờ `active` trong `useEffect` bỏ qua kết quả của lần gọi cũ nếu người dùng đã đổi bộ lọc.
- **Gọi API song song:** `Promise.all` ở trang Thống kê để lấy tổng quan, chuỗi ngày và gợi ý cùng lúc.
- **React Router:** `Link` để chuyển trang, `useParams` để lấy `:id` từ đường dẫn.
- **Phân trang:** component `Pager` dùng chung cho các trang.
- **Biểu đồ:** biểu đồ đường vẽ bằng SVG thuần (không dùng thư viện); biểu đồ phổ điểm vẽ bằng các thanh `div` có độ rộng theo tỉ lệ.
- **Tải file CSV:** dùng `fetch` kèm header `Authorization`, nhận dữ liệu dạng `Blob`, rồi tạo thẻ `<a>` tạm để tải về (vì thẻ `<a>` thường không gửi được header xác thực).
- **Lớp gọi API:** gom trong `examApi`, `statsApi` (file `api.js`), hàm `toQuery` ghép tham số lọc vào URL.

## 4. Luồng hoạt động tổng quát

1. Người dùng đăng nhập, nhận JWT token (phần của nhóm trưởng).
2. Giao diện React gọi API kèm token trong header `Authorization`.
3. Middleware `protect` xác thực token, route xử lý, truy vấn MongoDB.
4. Dữ liệu JSON trả về, React hiển thị bảng, thẻ số liệu và biểu đồ.

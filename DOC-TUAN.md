# Phần của Tuấn: Tìm kiếm, Lịch sử, Thống kê, Xếp hạng (backend + frontend)

Nền: code mới nhất của nhóm trưởng (GitHub quang2205207-del/WebLuyenThiTHPT, nhánh main).
Đã thử ghép với nhánh feature/admin-exam-management của Thặng: tự động ghép được, không xung đột.

## BACKEND — file mới
- src/routes/analytics.js     5 endpoint, gắn tại /api/stats
    GET /api/stats/activity            chuỗi ngày luyện tập + lịch hoạt động
    GET /api/stats/exams/:id           thống kê một đề (phổ điểm, hạng của tôi, admin: câu sai nhiều nhất)
    GET /api/stats/recommendations     gợi ý đề nên làm theo môn điểm thấp / môn chưa thử
    GET /api/stats/leaderboard/me      hạng của tôi trên bảng xếp hạng
    GET /api/stats/history/export      tải lịch sử làm bài dạng CSV (mở được bằng Excel)
- src/utils/vietnamese.js     tìm kiếm không phân biệt dấu ("toan" ra "Toán")
- src/utils/statsMath.js      hàm tính thuần: chuỗi ngày, phổ điểm, hạng
- src/utils/csv.js            xuất CSV, chống CSV injection, có BOM UTF-8
- test/analytics.test.js      16 test mới (cả bộ: 34 test)

## BACKEND — sửa file có sẵn (nhỏ)
- src/app.js                  +1 dòng: gắn router analytics
- src/routes/exams.js         +2 dòng: ô tìm kiếm dùng accentInsensitiveRegex
- package.json                +1 dòng: lệnh tắt "npm run client" (bản của nhóm trưởng có, GitHub chưa có) — KHÔNG cần commit file này

## FRONTEND — file mới
- pages: HistoryPage, StatsPage, LeaderboardPage, ExamStatsPage
- components: Pager, StatsCharts (SVG), ActivityHeatmap, Recommendations
- utils/format.js, stats.css

## FRONTEND — sửa file có sẵn
- pages/ExamsPage.jsx   thêm bộ lọc môn/khối/năm/độ khó/sắp xếp (giữ nguyên giao diện cũ)
- api.js                nối thêm examApi, statsApi, downloadHistoryCsv ở cuối
- App.jsx               thêm 4 route + 4 liên kết menu (import đặt cuối khối để ghép dễ)

## SCRIPT
- scripts/seed-stats.js   đề demo + học sinh + bài làm mẫu (chỉ dùng các môn TOAN, LY, HOA, SINH, ANH)
- chay-nhanh.bat          mở backend + frontend cùng lúc (của nhóm trưởng)

## Chạy
1) copy .env.example .env  (điền MONGODB_URI, JWT_SECRET)
2) npm install   |   cd client && npm install
3) npm test   (34 test)
4) npm run seed   |   node scripts/seed-stats.js
5) Terminal 1: npm run dev     Terminal 2: cd client && npm run dev   ->  http://localhost:5173

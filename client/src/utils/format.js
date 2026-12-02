// Hàm định dạng dùng chung cho các trang Lịch sử / Thống kê / Xếp hạng
export const DIFFICULTY_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Nâng cao' };
export const formatScore = (n) => (Number.isFinite(Number(n)) ? Number(n).toFixed(2).replace(/\.?0+$/, '') : '—');
export const formatSeconds = (s) => `${Math.floor((s || 0) / 60)} phút ${Math.round((s || 0) % 60)} giây`;
export const formatDateTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN') : '—');

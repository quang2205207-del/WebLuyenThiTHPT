// Hàm định dạng dùng chung cho các trang Lịch sử / Thống kê / Xếp hạng

export const DIFFICULTY_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Nâng cao' };

export function formatSeconds(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return `${h} giờ ${m} phút`;
  if (m) return `${m} phút ${r} giây`;
  return `${r} giây`;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

// Màu huy hiệu điểm: >= 8 tốt, >= 5 đạt, còn lại yếu
export function scoreTone(score) {
  const n = Number(score) || 0;
  if (n >= 8) return 'good';
  if (n >= 5) return 'ok';
  return 'low';
}

export const formatScore = (score) => (Number.isFinite(Number(score)) ? Number(score).toFixed(2).replace(/\.?0+$/, '') : '—');

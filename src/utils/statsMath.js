// Các hàm tính toán thuần (không chạm database) cho thống kê nâng cao — dễ viết test.

const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // UTC+7

// Date -> 'YYYY-MM-DD' theo giờ Việt Nam
function toDayKey(date) {
  return new Date(new Date(date).getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

function addDays(dayKey, amount) {
  const d = new Date(`${dayKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}

/**
 * Chuỗi ngày luyện tập liên tiếp.
 *  - current: tính lùi từ hôm nay; nếu hôm nay chưa làm nhưng hôm qua có làm thì chuỗi vẫn còn
 *  - longest: chuỗi dài nhất từ trước tới nay
 */
function computeStreaks(dayKeys, todayKey) {
  const days = [...new Set(dayKeys)].sort();
  if (!days.length) return { current: 0, longest: 0 };

  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i += 1) {
    run = days[i] === addDays(days[i - 1], 1) ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const set = new Set(days);
  let cursor = set.has(todayKey) ? todayKey : addDays(todayKey, -1);
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, longest };
}

// Phổ điểm: 5 khoảng [0,2) [2,4) [4,6) [6,8) [8,10]
const BUCKETS = [
  { from: 0, to: 2, label: '0 – 2' },
  { from: 2, to: 4, label: '2 – 4' },
  { from: 4, to: 6, label: '4 – 6' },
  { from: 6, to: 8, label: '6 – 8' },
  { from: 8, to: 10, label: '8 – 10' },
];

function buildHistogram(scores) {
  const counts = BUCKETS.map(() => 0);
  for (const raw of scores) {
    if (raw === null || raw === undefined || raw === '') continue; // chưa có điểm thì bỏ qua, không tính là 0
    const score = Number(raw);
    if (!Number.isFinite(score)) continue;
    const index = Math.min(Math.floor(Math.max(score, 0) / 2), BUCKETS.length - 1);
    counts[index] += 1;
  }
  return BUCKETS.map((b, i) => ({ label: b.label, from: b.from, to: b.to, count: counts[i] }));
}

// Vị trí (bắt đầu từ 1) của người dùng trong bảng đã sắp xếp; null nếu không có
function findRank(rows, userId) {
  const index = rows.findIndex((r) => String(r.user) === String(userId));
  return index === -1 ? null : index + 1;
}

module.exports = { toDayKey, addDays, computeStreaks, buildHistogram, findRank, BUCKETS };

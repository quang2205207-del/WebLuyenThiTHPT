// Hàm tính thuần (không chạm database) cho thống kê — dễ viết test.
const DAY = 24 * 60 * 60 * 1000;

// Date -> 'YYYY-MM-DD' theo giờ Việt Nam (UTC+7)
const toDayKey = (date) => new Date(new Date(date).getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
const addDays = (key, n) => new Date(new Date(`${key}T00:00:00Z`).getTime() + n * DAY).toISOString().slice(0, 10);

// Chuỗi ngày luyện liên tiếp: current (lùi từ hôm nay, hôm nay chưa làm thì tính từ hôm qua) và longest
function computeStreaks(dayKeys, today) {
  const days = [...new Set(dayKeys)].sort();
  let longest = 0;
  let run = 0;
  days.forEach((d, i) => {
    run = i && d === addDays(days[i - 1], 1) ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  const set = new Set(days);
  let day = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  for (; set.has(day); day = addDays(day, -1)) current += 1;
  return { current, longest };
}

// Phổ điểm: 5 khoảng 0-2, 2-4, 4-6, 6-8, 8-10
function buildHistogram(scores) {
  const counts = [0, 0, 0, 0, 0];
  scores.filter((s) => s !== null && s !== undefined).forEach((s) => { counts[Math.min(Math.floor(s / 2), 4)] += 1; });
  return counts.map((count, i) => ({ label: `${i * 2} – ${i * 2 + 2}`, count }));
}

// Vị trí (từ 1) của user trong bảng đã sắp xếp; null nếu không có
function findRank(rows, userId) {
  const i = rows.findIndex((r) => String(r.user) === String(userId));
  return i === -1 ? null : i + 1;
}

module.exports = { toDayKey, addDays, computeStreaks, buildHistogram, findRank };

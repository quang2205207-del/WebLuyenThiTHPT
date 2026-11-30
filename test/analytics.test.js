// Test phần thống kê nâng cao + tìm kiếm không dấu (Tuấn). Không cần MongoDB.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { removeDiacritics, accentInsensitiveRegex } = require('../src/utils/vietnamese');
const { toDayKey, addDays, computeStreaks, buildHistogram, findRank } = require('../src/utils/statsMath');
const { escapeCell, toCsv } = require('../src/utils/csv');
const app = require('../src/app');

/* ---------- Tìm kiếm không dấu ---------- */

test('removeDiacritics bỏ dấu tiếng Việt, kể cả đ/Đ', () => {
  assert.equal(removeDiacritics('Đề thi thử Toán'), 'De thi thu Toan');
  assert.equal(removeDiacritics('Vật lý – Nguyễn Huệ'), 'Vat ly – Nguyen Hue');
});

test('accentInsensitiveRegex: gõ không dấu vẫn khớp có dấu và ngược lại', () => {
  const titles = ['Đề thi thử Toán 2025 - Đề 1', 'Đề thi thử Vật lý 2024', 'Đề thi thử Tiếng Anh 2025'];
  const match = (q) => titles.filter((t) => accentInsensitiveRegex(q).test(t));

  assert.deepEqual(match('toan'), [titles[0]]);
  assert.deepEqual(match('TOÁN'), [titles[0]]);
  assert.deepEqual(match('vat ly'), [titles[1]]);
  assert.deepEqual(match('de thi thu'), titles);
  assert.deepEqual(match('tieng anh'), [titles[2]]);
  assert.deepEqual(match('hoa'), []);
});

test('accentInsensitiveRegex: ký tự đặc biệt không làm hỏng regex', () => {
  assert.doesNotThrow(() => accentInsensitiveRegex('(toan['));
  assert.ok(accentInsensitiveRegex('Đề 1 (mẫu)').test('Toán - Đề 1 (mẫu)'));
  assert.equal(accentInsensitiveRegex('a.c').test('abc'), false); // dấu chấm là ký tự thường
});

/* ---------- Chuỗi ngày luyện tập ---------- */

test('toDayKey tính ngày theo giờ Việt Nam (UTC+7)', () => {
  assert.equal(toDayKey('2026-11-20T17:30:00Z'), '2026-11-21'); // 00:30 sáng hôm sau ở VN
  assert.equal(toDayKey('2026-11-20T16:59:00Z'), '2026-11-20');
});

test('addDays đi qua đầu tháng, cuối năm', () => {
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
});

test('computeStreaks: chuỗi hiện tại và dài nhất', () => {
  assert.deepEqual(computeStreaks([], '2026-11-25'), { current: 0, longest: 0 });
  // hôm nay + 2 ngày trước liên tiếp = 3; trước đó từng có chuỗi 4 ngày
  const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-23', '2026-11-24', '2026-11-25'];
  assert.deepEqual(computeStreaks(days, '2026-11-25'), { current: 3, longest: 4 });
});

test('computeStreaks: hôm nay chưa làm nhưng hôm qua có thì chuỗi vẫn còn', () => {
  assert.deepEqual(computeStreaks(['2026-11-23', '2026-11-24'], '2026-11-25'), { current: 2, longest: 2 });
});

test('computeStreaks: nghỉ từ 2 ngày trở lên thì chuỗi về 0; ngày trùng chỉ tính một', () => {
  assert.equal(computeStreaks(['2026-11-20', '2026-11-21'], '2026-11-25').current, 0);
  assert.equal(computeStreaks(['2026-11-25', '2026-11-25'], '2026-11-25').current, 1);
});

/* ---------- Phổ điểm & xếp hạng ---------- */

test('buildHistogram chia 5 khoảng, điểm 10 vào khoảng cuối', () => {
  const h = buildHistogram([0, 1.99, 2, 5.5, 7.99, 8, 10, 'abc', null]);
  assert.deepEqual(h.map((b) => b.count), [2, 1, 1, 1, 2]);
  assert.equal(h.length, 5);
  assert.deepEqual(buildHistogram([]).map((b) => b.count), [0, 0, 0, 0, 0]);
});

test('findRank trả vị trí từ 1, null nếu không có', () => {
  const rows = [{ user: 'a' }, { user: 'b' }, { user: 'c' }];
  assert.equal(findRank(rows, 'a'), 1);
  assert.equal(findRank(rows, 'c'), 3);
  assert.equal(findRank(rows, 'x'), null);
});

/* ---------- CSV ---------- */

test('escapeCell: dấu phẩy, nháy kép, xuống dòng', () => {
  assert.equal(escapeCell('Toán, Lý'), '"Toán, Lý"');
  assert.equal(escapeCell('Đề "mẫu"'), '"Đề ""mẫu"""');
  assert.equal(escapeCell(null), '');
  assert.equal(escapeCell(7.5), '7.5');
});

test('escapeCell chặn CSV injection nhưng không đụng số âm', () => {
  assert.equal(escapeCell('=HYPERLINK("x")').startsWith('"\'='), true);
  assert.equal(escapeCell('-5'), '-5');
});

test('toCsv có BOM UTF-8 và xuống dòng CRLF', () => {
  const csv = toCsv(['A', 'B'], [[1, 'x']]);
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.slice(1), 'A,B\r\n1,x\r\n');
});

/* ---------- Các endpoint mới đã được gắn và yêu cầu đăng nhập ---------- */

let server;
let base;
before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('endpoint thống kê nâng cao trả 401 khi chưa đăng nhập (chứng tỏ đã được gắn)', async () => {
  const paths = [
    '/api/stats/activity',
    '/api/stats/exams/64b7f0c2a1b2c3d4e5f60718',
    '/api/stats/recommendations',
    '/api/stats/leaderboard/me',
    '/api/stats/history/export',
  ];
  for (const path of paths) {
    const res = await fetch(base + path);
    assert.equal(res.status, 401, path);
    assert.equal((await res.json()).code, 'NO_TOKEN', path);
  }
});

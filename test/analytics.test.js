// Test phần của Tuấn (không cần MongoDB)
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { accentInsensitiveRegex } = require('../src/utils/vietnamese');
const { computeStreaks, buildHistogram, findRank } = require('../src/utils/statsMath');
const app = require('../src/app');

test('tìm kiếm không dấu', () => {
  const titles = ['Đề thi thử Toán 2025', 'Đề thi thử Vật lý 2024'];
  const match = (q) => titles.filter((t) => accentInsensitiveRegex(q).test(t));
  assert.deepEqual(match('toan'), [titles[0]]);
  assert.deepEqual(match('VAT LY'), [titles[1]]);
  assert.deepEqual(match('de thi'), titles);
  assert.doesNotThrow(() => accentInsensitiveRegex('(toan['));
});

test('computeStreaks', () => {
  assert.deepEqual(computeStreaks([], '2026-11-25'), { current: 0, longest: 0 });
  const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-23', '2026-11-24', '2026-11-25'];
  assert.deepEqual(computeStreaks(days, '2026-11-25'), { current: 3, longest: 4 });
  assert.equal(computeStreaks(['2026-11-23', '2026-11-24'], '2026-11-25').current, 2); // hôm nay chưa làm vẫn giữ chuỗi
});

test('buildHistogram và findRank', () => {
  assert.deepEqual(buildHistogram([0, 1.99, 2, 5.5, 8, 10, null]).map((b) => b.count), [2, 1, 1, 0, 2]);
  assert.equal(findRank([{ user: 'a' }, { user: 'b' }], 'b'), 2);
  assert.equal(findRank([{ user: 'a' }], 'x'), null);
});

let server;
let base;
before(async () => {
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('các endpoint của Tuấn yêu cầu đăng nhập (401)', async () => {
  for (const p of ['/activity', '/exams/64b7f0c2a1b2c3d4e5f60718', '/recommendations', '/leaderboard/me', '/history/export']) {
    assert.equal((await fetch(`${base}/api/stats${p}`)).status, 401, p);
  }
});

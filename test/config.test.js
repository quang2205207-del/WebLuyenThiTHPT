const { test } = require('node:test');
const assert = require('node:assert/strict');

process.env.CLIENT_URL = 'https://quang2205207-del.github.io';
process.env.CLIENT_BASE_URL = 'https://quang2205207-del.github.io/WebLuyenThiTHPT/';

const config = require('../src/config/env');

test('CLIENT_BASE_URL preserves the GitHub Pages project path separately from CORS origins', () => {
  assert.deepEqual(config.clientUrls, ['https://quang2205207-del.github.io']);
  assert.equal(config.clientBaseUrl, 'https://quang2205207-del.github.io/WebLuyenThiTHPT');
});

// Tìm kiếm không phân biệt dấu: gõ "toan" vẫn ra "Toán". Mỗi chữ cái được thay bằng nhóm các biến thể có dấu.
const { escapeRegex } = require('./validators');

const GROUPS = {
  a: 'aàáảãạăằắẳẵặâầấẩẫậ', e: 'eèéẻẽẹêềếểễệ', i: 'iìíỉĩị',
  o: 'oòóỏõọôồốổỗộơờớởỡợ', u: 'uùúủũụưừứửữự', y: 'yỳýỷỹỵ', d: 'dđ',
};

function accentInsensitiveRegex(text) {
  const base = String(text).trim().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const pattern = [...base].map((ch) => (GROUPS[ch] ? `[${GROUPS[ch]}${GROUPS[ch].toUpperCase()}]` : escapeRegex(ch))).join('');
  return new RegExp(pattern, 'i');
}

module.exports = { accentInsensitiveRegex };

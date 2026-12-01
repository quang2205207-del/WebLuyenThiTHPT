// Tìm kiếm tiếng Việt không phân biệt dấu: gõ "toan" vẫn ra "Toán", gõ "ly" ra "Vật lý".
const { escapeRegex } = require('./validators');

const VOWEL_GROUPS = {
  a: 'aàáảãạăằắẳẵặâầấẩẫậ',
  e: 'eèéẻẽẹêềếểễệ',
  i: 'iìíỉĩị',
  o: 'oòóỏõọôồốổỗộơờớởỡợ',
  u: 'uùúủũụưừứửữự',
  y: 'yỳýỷỹỵ',
  d: 'dđ',
};

// "Đề thi thử Toán" -> "de thi thu toan"
function removeDiacritics(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFC');
}

// Dựng RegExp khớp mọi biến thể dấu của từng chữ cái, không phân biệt hoa thường.
function accentInsensitiveRegex(text) {
  const base = removeDiacritics(String(text).trim()).toLowerCase();
  let pattern = '';
  for (const ch of base) {
    const group = VOWEL_GROUPS[ch];
    pattern += group ? `[${group}${group.toUpperCase()}]` : escapeRegex(ch);
  }
  return new RegExp(pattern, 'i');
}

module.exports = { removeDiacritics, accentInsensitiveRegex };

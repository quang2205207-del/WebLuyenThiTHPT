// Xuất CSV mở được bằng Excel (có BOM UTF-8 để không lỗi font tiếng Việt).

// Chặn "CSV injection": ô bắt đầu bằng = + - @ sẽ bị Excel hiểu là công thức
function escapeCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text))) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(headers, rows) {
  const lines = [headers.map(escapeCell).join(',')];
  for (const row of rows) lines.push(row.map(escapeCell).join(','));
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

module.exports = { escapeCell, toCsv };

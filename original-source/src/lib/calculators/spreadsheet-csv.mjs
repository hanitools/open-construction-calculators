const formula = /^[\p{White_Space}\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u;
const initialControl = /^[\t\r\n]/;

// Protect spreadsheet consumers while preserving numbers and original project text.
export function spreadsheetCell(value) {
  const text = String(value ?? '');
  const safe = typeof value === 'string' && (formula.test(text) || initialControl.test(text)) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function spreadsheetCsv(rows) {
  return '\ufeff' + rows.map(row => row.map(spreadsheetCell).join(';')).join('\n');
}

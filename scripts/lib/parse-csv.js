'use strict';

function parseCsv(csvString) {
  const rows = [];
  let fields = [];
  let cur = '';
  let inQuote = false;

  for (let i = 0; i < csvString.length; i++) {
    const ch = csvString[i];
    if (ch === '"') {
      if (inQuote && csvString[i + 1] === '"') { cur += '"'; i++; }
      else { inQuote = !inQuote; }
    } else if (ch === ',' && !inQuote) {
      fields.push(cur); cur = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuote) {
      if (ch === '\r' && csvString[i + 1] === '\n') i++;
      fields.push(cur); cur = '';
      if (fields.some(f => f.trim())) rows.push(fields);
      fields = [];
    } else {
      cur += ch;
    }
  }
  if (cur || fields.length) { fields.push(cur); if (fields.some(f => f.trim())) rows.push(fields); }

  if (rows.length < 2) return [];
  const headers = rows[0];
  return rows.slice(1).map(row => Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ''])));
}

module.exports = { parseCsv };

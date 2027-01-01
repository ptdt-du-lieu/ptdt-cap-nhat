#!/usr/bin/env node
/* BẢN ĐỌC THỨ HAI cho gói giá công bố: đọc các con số trong lớp chữ của tệp PDF gốc, theo từng trang. Không dùng AI.
   node cong-kiem/doc-lop-chu.js <tệp.pdf> [<tệp.pdf> …] > ban-doc-2.json
   Cần pdftotext (poppler). PDF scan không có lớp chữ thì trang rỗng và cổng kiểm sẽ báo lệch: khi đó phải có người đọc đối chiếu. */
'use strict';
const fs = require('fs'), cp = require('child_process'), crypto = require('crypto');
function docTep(f) {
  const b = fs.readFileSync(f), txt = cp.execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const trang = {}; txt.split('\f').forEach((t, i) => { const so = soTrongChu(t); if (so.length) trang[String(i + 1)] = so; });
  return { ten: require('path').basename(f), sha256: crypto.createHash('sha256').update(b).digest('hex'), trang };
}
/* số có dấu chấm hoặc phẩy ngăn nghìn (14.100.000; 390,000) hoặc viết liền từ 3 chữ số; bỏ phần thập phân không đúng nhóm ba */
function soTrongChu(t) { const S = new Set(); for (const m of String(t).matchAll(/\d{1,3}(?:[.,]\d{3})+|\d{3,}/g)) { const v = Number(m[0].replace(/[.,]/g, '')); if (v >= 100 && v < 1e10) S.add(v); } return [...S].sort((a, b) => a - b); }
module.exports = { docTep, soTrongChu };
if (require.main === module) { const F = process.argv.slice(2); if (!F.length) { console.error('Cách dùng: node cong-kiem/doc-lop-chu.js <tệp.pdf> …'); process.exit(2); } process.stdout.write(JSON.stringify({ loai: 'gia-cong-bo', cach_doc: 'lớp chữ pdftotext -layout', doc: F.map(docTep) }) + '\n'); }

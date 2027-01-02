'use strict';
/* Giữ lại dòng giá lệch nhiều lần so với dòng cùng nhóm, cùng đơn vị (thường do văn bản gốc ghi nhầm đơn vị, ví dụ xi măng rời ghi "bao").
   Chỉ xét 7 nhóm có ô nh (gói cũ không có nh thì suy từ tên phụ lục). Nhóm dưới 5 dòng không so được. Không sửa số, không sửa đơn vị.
   Dùng: node cong-kiem/gia-lech.js <gói.json>   tách dòng lệch khỏi gói, ghi vào <gói>.giu-lai.json */
const LAN = 4, IT_NHAT = 5;
const PL = [[/thép/, 'thep'], [/xi măng/, 'ximang'], [/bê tông nhựa/, 'btn'], [/nhựa đường/, 'nhua'], [/bê tông thương phẩm/, 'bttp'], [/- đá/, 'da'], [/- cát/, 'cat']];
const nhom = r => r.nh || (PL.find(([m]) => m.test(String(r.pl || '').normalize('NFC').toLowerCase())) || [])[1];
const giua = a => { a = a.slice().sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; };
function lech(goi) {
  const coNh = (goi.dong || []).some(r => r && r.nh), M = new Map();
  for (const r of goi.dong || []) { const n = r && (coNh ? r.nh : nhom(r)); if (!n || !(r.gia > 0)) continue; const k = n + ' | ' + r.u; M.set(k, (M.get(k) || []).concat(r)); }
  const giu = []; let khongSo = 0;
  for (const [k, L] of M) { if (L.length < IT_NHAT) { khongSo += L.length; continue; }
    const g = giua(L.map(r => r.gia)); for (const r of L) if (r.gia >= g * LAN || r.gia * LAN <= g) giu.push({ dong: r, nhom: k, giua: g }); }
  return { giu, khongSo };
}
module.exports = { lech, LAN };
if (require.main === module) {
  const fs = require('fs'), f = process.argv[2]; if (!f) { console.error('Cách dùng: node cong-kiem/gia-lech.js <gói.json>'); process.exit(2); }
  const g = JSON.parse(fs.readFileSync(f, 'utf8')), { giu, khongSo } = lech(g);
  if (giu.length) { const S = new Set(giu.map(x => x.dong)); g.dong = g.dong.filter(r => !S.has(r)); fs.writeFileSync(f.replace(/\.json$/, '') + '.giu-lai.json', JSON.stringify(giu, null, 1) + '\n'); fs.writeFileSync(f, JSON.stringify(g)); }
  for (const x of giu) console.log(`GIỮ LẠI trang ${x.dong.p}: ${x.dong.n}, ${x.dong.gia} đồng/${x.dong.u}; giá giữa của nhóm ${x.nhom}: ${Math.round(x.giua)}`);
  console.log(`Giữ lại ${giu.length} dòng, còn ${g.dong.length} dòng; ${khongSo} dòng không đủ dòng cùng loại để so.`);
}

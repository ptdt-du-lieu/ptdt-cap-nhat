#!/usr/bin/env node
/* Đổi đầu ra của công cụ "Tìm nguồn mới" (mỗi thư mục có gia.json, nguon.json, tu-kiem.json) thành MỘT gói giá công bố của app.
   node cong-kiem/tu-tim-nguon.js --ma <mã gói> --chuoi <mã chuỗi> --vung <khu vực> --ra <gói.json> [--thay "<chuỗi nguồn kho kèm app được thay>"] [--hom YYYY-MM-DD] <thư mục>[=<tên phụ lục>] …
   Chương trình KHÔNG sửa con số nào. Gặp điều nào sau thì dừng, không ra gói: tự kiểm của công cụ không đạt, giá đã gồm thuế hoặc không rõ, ô giá trống hoặc nhiều cột giá,
   số hiệu, ngày, kỳ giá thiếu hoặc các thư mục không thống nhất, tệp và bài đăng mâu thuẫn, hai dòng trùng vật liệu, đơn vị, nơi bán. */
'use strict';
const fs = require('fs'), path = require('path');
global.self = global; const GiaCongBo = require(path.join(__dirname, 'app', 'giacongbo.js'));
const gon = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const cat = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const chuan = s => gon(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function kyTu(s) { const m = /th[aá]ng\s*(\d{1,2})\s*(?:\/|n[aă]m)\s*(\d{4})/i.exec(String(s || '')); return m && +m[1] >= 1 && +m[1] <= 12 ? String(m[1]).padStart(2, '0') + '/' + m[2] : null; }
function ngayTu(s) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '')); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; }
function doi(thuMuc, o) {
  const loi = [], dong = [], tep_goc = []; let dau = null;
  for (const tm of thuMuc) {
    const [d, pl = ''] = tm.split('='), ten = path.basename(d), doc = f => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
    let gia, ng, tk; try { gia = doc('gia.json'); ng = doc('nguon.json'); tk = doc('tu-kiem.json'); } catch (e) { loi.push(`${ten}: thiếu hoặc hỏng gia.json, nguon.json, tu-kiem.json (${e.message}).`); continue; }
    if (tk.ket_luan !== 'dat') loi.push(`${ten}: tự kiểm của công cụ không đạt (${tk.ket_luan}).`);
    if (ng.gia_da_gom_vat !== false) loi.push(`${ten}: giá ${ng.gia_da_gom_vat === true ? 'đã gồm thuế GTGT' : 'không rõ có thuế GTGT hay chưa'}. Gói chỉ nhận giá chưa thuế có câu căn cứ.`);
    if (!gon(ng.can_cu_vat)) loi.push(`${ten}: thiếu câu căn cứ về thuế GTGT.`);
    if (Array.isArray(ng.mau_thuan) && ng.mau_thuan.length) loi.push(`${ten}: tệp và bài đăng mâu thuẫn ở ${ng.mau_thuan.map(m => m.truong).join(', ')}.`);
    const h = { vb: gon(ng.so_hieu), co_quan: gon(ng.co_quan), ngay: ngayTu(ng.ngay_ban_hanh), ky: kyTu(ng.ky_gia), nguon: gon(ng.duong_dan_bai_dang) };
    for (const [k, v] of Object.entries(h)) if (!v) loi.push(`${ten}: thiếu hoặc không đọc được ${k}.`);
    if (!dau) dau = h; else for (const k of ['vb', 'ngay', 'ky']) if (h[k] !== dau[k]) loi.push(`${ten}: ${k} là "${h[k]}", khác thư mục đầu "${dau[k]}". Một gói chỉ gồm các phụ lục của cùng một văn bản công bố.`);
    if (!/^[0-9a-f]{64}$/.test(ng.sha256 || '') || !gon(ng.duong_dan_tep)) loi.push(`${ten}: thiếu mã băm hoặc đường dẫn tệp gốc.`);
    tep_goc.push({ ten: gon(ng.ten_tep) || ten, sha256: ng.sha256, url: gon(ng.duong_dan_tep), ...(pl ? { pl } : {}) });
    if (!Array.isArray(gia) || !gia.length) { loi.push(`${ten}: gia.json không phải mảng có dòng.`); continue; }
    gia.forEach((r, i) => {
      const o1 = `${ten} dòng ${i + 1}: `;
      if (typeof r.gia !== 'number') return loi.push(o1 + (r.gia == null ? 'ô giá không đọc được.' : 'bảng nhiều cột giá, bộ chuyển chưa nhận.'));
      const tn = gon(r.ten), qc = gon(r.quy_cach), n = qc && chuan(qc) !== chuan(tn) && !chuan(tn).includes(chuan(qc)) ? `${tn} ${qc}` : tn;
      const gc = [gon(r.tieu_chuan) && 'Tiêu chuẩn: ' + gon(r.tieu_chuan), gon(r.xuat_xu) && 'Xuất xứ: ' + gon(r.xuat_xu), gon(r.van_chuyen) && 'Vận chuyển: ' + gon(r.van_chuyen), gon(r.ghi_chu)].filter(Boolean).join('. ');
      const q = { k: 'VL', n: cat(n, 200), u: gon(r.don_vi), gia: r.gia, p: r.trang };
      if (pl) q.pl = pl; if (gc) q.gc = cat(gc, 300);
      const noi = gon(r.nha_san_xuat_hoac_dia_diem); if (noi) q.noi = cat(noi, 160);
      const dk = gon(r.dieu_kien_thuong_mai); if (dk) q.dk = cat(dk, 1500);
      dong.push(q);
    });
  }
  if (!dau) return { ok: false, loi: loi.length ? loi : ['Không có thư mục nào đọc được.'], goi: null };
  const goi = { loai: 'gia-cong-bo', phien_ban: 1, ma: o.ma, chuoi: o.chuoi, vung: o.vung, ky: dau.ky, vb: dau.vb, co_quan: dau.co_quan, ngay: dau.ngay, nguon: dau.nguon, lap_ngay: o.hom, nguoi_lap: o.nguoi || 'Công cụ Tìm nguồn mới (Antigravity đọc), bộ chuyển của kho', chua_vat: true, ...(o.thay && o.thay.length ? { thay_nguon: o.thay } : {}), tep_goc, dong };
  if (!loi.length) { const k = GiaCongBo.kiem(goi, o.hom); if (!k.ok) loi.push(...k.loi.map(l => 'Hàm kiểm của app: ' + l)); }
  return { ok: !loi.length, loi, goi: loi.length ? null : goi };
}
module.exports = { doi, kyTu, ngayTu };
if (require.main === module) {
  const a = process.argv.slice(2), o = { thay: [], hom: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) }, tm = [];
  for (let i = 0; i < a.length; i++) { const m = /^--(ma|chuoi|vung|ra|hom|nguoi|thay)$/.exec(a[i]); if (!m) tm.push(a[i]); else if (m[1] === 'thay') o.thay.push(a[++i]); else o[m[1]] = a[++i]; }
  if (!o.ma || !o.chuoi || !o.vung || !o.ra || !tm.length) { console.error('Cách dùng: node cong-kiem/tu-tim-nguon.js --ma <mã> --chuoi <chuỗi> --vung <khu vực> --ra <gói.json> [--thay "<nguồn được thay>"] <thư mục>[=<phụ lục>] …'); process.exit(2); }
  const r = doi(tm, o); for (const l of r.loi) console.log('HỎNG ' + l);
  if (!r.ok) { console.log(`KHÔNG RA GÓI: ${r.loi.length} điều hỏng`); process.exit(1); }
  fs.writeFileSync(o.ra, JSON.stringify(r.goi)); console.log(`ĐÃ RA GÓI ${o.ra}: ${r.goi.dong.length} dòng giá, ${r.goi.tep_goc.length} tệp gốc. Chưa phát hành: còn phải qua "kiem.js them" với bản đọc thứ hai.`);
}

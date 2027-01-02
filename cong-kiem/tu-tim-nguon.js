#!/usr/bin/env node
/* Đổi đầu ra của công cụ "Tìm nguồn mới" (mỗi thư mục có gia.json, nguon.json, tu-kiem.json) thành MỘT gói giá công bố của app.
   node cong-kiem/tu-tim-nguon.js --ma <mã gói> --chuoi <mã chuỗi> --vung <khu vực> --ra <gói.json> [--thay "<chuỗi nguồn kho kèm app được thay>"] [--hom YYYY-MM-DD] <thư mục>[=<tên phụ lục>] …
   Chương trình KHÔNG sửa con số nào. Gặp điều nào sau thì dừng, không ra gói: tự kiểm của công cụ không đạt, giá đã gồm thuế hoặc không rõ, ô giá trống hoặc nhiều cột giá,
   số hiệu, ngày, kỳ giá thiếu hoặc các thư mục không thống nhất, tệp và bài đăng mâu thuẫn, hai dòng trùng vật liệu, đơn vị, nơi bán.
   Có --quy-tac <tệp json> thì ra gói PHIÊN BẢN 2 (cần app từ 1.41): mỗi dòng mang khu vực của nơi bán (ô v) và điều kiện vận chuyển (mo: giá tại mỏ,
   cc: chưa gồm vận chuyển) theo bảng quy tắc của nguồn đó; bảng nhiều cột giá được tách mỗi cột một dòng; đơn vị được viết lại cho thống nhất
   ("Đồng/Bao" thành "bao", "đ/kg" thành "kg"), con số giữ nguyên. Nơi bán chưa có quy tắc, điều kiện vận chuyển không đoán được, đơn vị lạ thì dừng.
   Dòng trùng: phân biệt được bằng tiêu chuẩn, vận chuyển, ghi chú, xuất xứ thì ghi điều đó vào nơi bán; trùng hẳn cả giá thì giữ một; trùng mà khác giá
   chỉ cho qua khi quy tắc nêu đúng phụ lục và số thứ tự (quyết định của người duyệt), kèm nhãn. */
'use strict';
const fs = require('fs'), path = require('path');
global.self = global; const GiaCongBo = require(path.join(__dirname, 'app', 'giacongbo.js'));
const gon = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const cat = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
const chuan = s => gon(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function kyTu(s) { const m = /th[aá]ng\s*(\d{1,2})\s*(?:\/|n[aă]m)\s*(\d{4})/i.exec(String(s || '')); return m && +m[1] >= 1 && +m[1] <= 12 ? String(m[1]).padStart(2, '0') + '/' + m[2] : null; }
function ngayTu(s) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '')); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; }
const DV = { m3: 'm3', 'm³': 'm3', 'tấn': 'tấn', kg: 'kg', bao: 'bao', 'lít': 'lít', m2: 'm2', m: 'm', 'viên': 'viên', 'cái': 'cái' };
const donVi = s => DV[gon(s).toLowerCase().replace(/^(đồng|đ)\s*\/\s*/, '')] || null;
const VC = [[/tai mo\b/, 'mo'], [/da bao gom (chi phi )?(boc xep|van chuyen)|bao gom chi phi van chuyen|tan chan cong trinh|tai (chan )?cong trinh|phuong tien ben ban|gia binh quan khu vuc/, 'den'],
  [/chua bao gom van chuyen|phuong tien (cua )?ben mua|^ben mua$|giao tai (cac )?(tram|nha may|kho)|tai noi ban|khong van chuyen|khong cung cap dich vu van chuyen|gia ban tai (cn|chi nhanh|tram|nha may|kho)|nhan hang tai kho/, 'cc']];
/* điều kiện vận chuyển: xét lần lượt ô vận chuyển, ghi chú, điều kiện thương mại; ô đầu tiên nói rõ thì lấy */
const kd = s => chuan(s).replace(/đ/g, 'd');
function vanChuyen(r, noi) { if (/(^| )mo /.test(kd(noi) + ' ')) return 'mo'; for (const f of [r.van_chuyen, r.ghi_chu, r.dieu_kien_thuong_mai]) { const s = kd(f); if (!s) continue; for (const [re, k] of VC) if (re.test(s)) return k; } return null; }
const tenBang = s => String(s).normalize('NFD').replace(/\p{Mn}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[øɸφϕф]/g, 'd').replace(/\s+/g, ' ').trim();
function ganTen(sach, bang) { const la = []; let n = 0;
  for (const q of sach) { const t = tenBang(q.n), h = bang.nhom.find(x => x.pl === q.pl && new RegExp(x.khop).test(t) && !(x.tru && new RegExp(x.tru).test(t)));
    if (!h) { la.push(`${q.pl || '(không phụ lục)'}: ${q.n}`); continue; } if (h.muc !== 'td') continue;
    let ha = h.alias; if (/^B/.test(h.id) && !/\/ ?c\d/.test(t)) ha = ha.filter(x => !/ C\d/.test(x));
    const a = [...new Set([...(q.alias || []), ...ha])].slice(0, 8); if (a.length) { q.alias = a; n++; } }
  return { la, n }; }
function doi(thuMuc, o) {
  const tenLa = [], Q = o.quyTac || null, co = (s, x) => kd(s).includes(kd(x));
  const loi = [], dong = [], tep_goc = [], boVung = []; let dau = null;
  if (o.bangTen && !Q) loi.push('Bảng tên tương đương chỉ dùng cùng --quy-tac (gói phiên bản 2); không có quy tắc thì bảng không được áp.');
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
    if (Q) { gia.forEach((r, i) => {
      const o1 = `${ten} dòng ${i + 1} (STT ${gon(r.stt)}): `, S = gon(r.nha_san_xuat_hoac_dia_diem), plTen = pl || ten;
      const cot = typeof r.gia === 'number' ? [[null, r.gia]] : r.gia && typeof r.gia === 'object' ? Object.entries(r.gia) : null;
      if (!cot || !cot.length || cot.some(c => typeof c[1] !== 'number')) return loi.push(o1 + 'ô giá không đọc được.');
      const u = donVi(r.don_vi); if (!u) return loi.push(o1 + `đơn vị "${gon(r.don_vi)}" chưa có trong bảng đơn vị của bộ chuyển.`);
      const qt = (Q.noi_ban || []).find(x => S && co(S, x.co) && (!x.pl || co(plTen, x.pl))) || (Q.pl_mac_dinh || []).find(x => co(plTen, x.pl) && (!S || !x.chi_khi_trong));
      if (!qt) return loi.push(o1 + `nơi bán "${cat(S, 80)}" chưa có quy tắc khu vực.`);
      const vc = qt.vc || vanChuyen(r, S); if (!vc) return loi.push(o1 + `không rõ điều kiện vận chuyển (vận chuyển: "${cat(gon(r.van_chuyen), 60)}"). Thêm ô vc vào quy tắc của nơi bán này.`);
      const tn = gon(r.ten), qc = gon(r.quy_cach), n = qc && chuan(qc) !== chuan(tn) && !chuan(tn).includes(chuan(qc)) ? `${tn} ${qc}` : tn;
      const rieng = cot[0][0] != null && (Q.cot_gia_rieng || []).find(x => co(S, x.co));
      for (const [c, g] of cot) {
        let v = qt.v, noi = S, them = [];
        if (c != null) { if (rieng) {
            /* hãng tự chia vùng bán hàng: ghi chú của dòng có dạng 'Vùng bán hàng "X" gồm: A (KV 1), B (KV 2)'; cột "Khu vực n" là tiểu vùng (KV n) */
            const gcR = gon(r.ghi_chu), vb = (rieng.vung_ban_hang || []).find(x => co(gcR, x.co)); v = vb ? vb.v : rieng.v;
            const so = (/(\d+)\s*$/.exec(c) || [])[1], ds = (/gồm:?\s*(.+)$/i.exec(gcR) || [])[1], tv = so && ds && ds.split(/;|\),/).map(s => s.trim()).find(s => new RegExp('\\(KV ?' + so + '\\)?$').test(s));
            const tenTv = tv && tv.replace(/\s*\(KV ?\d+\)?$/, '').trim();
            if (tenTv && (rieng.bo_vung || []).some(x => co(tenTv, x))) { boVung.push(`${ten} STT ${gon(r.stt)} (${tenTv})`); continue; }
            them.push(tenTv ? `vùng bán hàng ${tenTv}` : `${c} theo vùng bán hàng của hãng, xem ghi chú`);
          } else { v = (Q.cot_gia || {})[c]; if (!v) { loi.push(o1 + `cột giá "${c}" chưa có quy tắc khu vực.`); continue; } } }
        const gc = [`STT ${gon(r.stt)}`, c != null && `Cột giá: ${c}` + (Q.chu_thich_cot && !rieng ? ` (${Q.chu_thich_cot})` : ''), gon(r.tieu_chuan) && 'Tiêu chuẩn: ' + gon(r.tieu_chuan), gon(r.xuat_xu) && 'Xuất xứ: ' + gon(r.xuat_xu), gon(r.van_chuyen) && 'Vận chuyển: ' + gon(r.van_chuyen), gon(r.ghi_chu)].filter(Boolean).join('. ');
        const q = { k: 'VL', n: cat(n, 200), u, gia: g, p: r.trang, v, _noi: noi, _them: them, _r: r, _pl: plTen, _ten: ten, _i: i + 1 };
        if (pl) q.pl = pl; q.gc = cat(gc, 300);
        const dk = gon(r.dieu_kien_thuong_mai); if (dk) q.dk = cat(dk, 1500);
        if (vc === 'mo') q.mo = 1; else if (vc === 'cc') q.cc = 1;
        dong.push(q);
      }
    }); continue; }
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
  const ghiChu = [];
  if (Q) {
    const noiCua = q => { const s = q._them.length ? ' (' + q._them.join('; ') + ')' : ''; return cat(q._noi, 160 - s.length) + s; };
    const khoa = q => GiaCongBo.khoaDong({ n: q.n, u: q.u, noi: noiCua(q), v: q.v });
    const nhom = () => { const m = new Map(); for (const q of dong) { const k = khoa(q); m.set(k, (m.get(k) || []).concat(q)); } return [...m.values()].filter(L => L.length > 1); };
    let boTrung = 0;
    for (const L of nhom()) {
      /* trùng hẳn: mọi ô giống nhau và cùng giá thì giữ một */
      const y = q => JSON.stringify([q.gia, q.gc.replace(/^STT [^.]*\. ?/, ''), q.dk || '']);
      const giu = []; for (const q of L) { if (giu.some(z => y(z) === y(q))) { q._bo = true; boTrung++; } else giu.push(q); }
      if (giu.length < 2) continue;
      const F = [['tieu_chuan', 'tiêu chuẩn'], ['van_chuyen', 'vận chuyển'], ['ghi_chu', ''], ['xuat_xu', 'xuất xứ']];
      /* chia nhóm theo cả bốn ô; tìm ít ô nhất đủ phân biệt các phần: từng ô, rồi từng cặp, rồi cả bốn */
      const ky = (q, T) => T.map(([k]) => chuan(q._r[k])).join('|'), phan = new Map(); for (const q of giu) { const k = ky(q, F); phan.set(k, (phan.get(k) || []).concat(q)); }
      if (phan.size > 1) { const to = [...F.map(x => [x]), ...F.flatMap((a, i) => F.slice(i + 1).map(b => [a, b])), F], f = to.find(T => new Set(giu.map(q => ky(q, T))).size === phan.size);
        for (const q of giu) q._them.push(f.map(([k, nhan]) => { const g = gon(q._r[k]); return cat(g ? (nhan ? nhan + ' ' : '') + g : 'không ghi ' + (nhan || 'chú'), 45); }).join(', ')); }
      for (const giu of [...phan.values()].filter(P => P.length > 1)) {
      const cp = (Q.trung_giu_ca_hai || []).find(x => co(giu[0]._pl, x.pl) && giu.every(q => x.stt.includes(gon(q._r.stt))));
      if (cp) { for (const q of giu) { q._them.push(`STT ${gon(q._r.stt)}, văn bản gốc ghi trùng, khác giá`); q.gc = cat('Văn bản gốc ghi hai dòng trùng tên, khác giá; giữ cả hai để người dùng tự chọn. ' + q.gc, 300); } ghiChu.push(`${giu[0]._ten}: giữ cả ${giu.length} dòng trùng tên khác giá (STT ${giu.map(q => gon(q._r.stt)).join(', ')}) theo quy tắc.`); continue; }
      loi.push(`${giu[0]._ten}: ${giu.length} dòng trùng vật liệu, đơn vị, nơi bán, khu vực mà khác giá, không phân biệt được (STT ${giu.map(q => gon(q._r.stt)).join(', ')}: ${giu.map(q => q.gia).join(', ')}). Cần người duyệt quyết rồi ghi vào trung_giu_ca_hai.`);
      }
    }
    if (boVung.length) ghiChu.push(`Bỏ ${boVung.length} giá của vùng bán hàng ngoài phạm vi app theo quy tắc: ${boVung.join('; ')}.`);
    if (boTrung) ghiChu.push(`Bỏ ${boTrung} dòng lặp lại y hệt (cùng tên, nơi bán, giá).`);
    for (const L of nhom().map(L => L.filter(q => !q._bo)).filter(L => L.length > 1)) loi.push(`${L[0]._ten}: còn ${L.length} dòng trùng khóa sau khi phân biệt (STT ${L.map(q => gon(q._r.stt)).join(', ')}).`);
    const sach = dong.filter(q => !q._bo).map(q => { const x = { k: q.k, n: q.n, u: q.u, gia: q.gia, p: q.p }; if (q.pl) x.pl = q.pl; x.gc = q.gc; const noi = noiCua(q); if (noi) x.noi = noi; if (q.dk) x.dk = q.dk; x.v = q.v; if (q.mo) x.mo = 1; if (q.cc) x.cc = 1; return x; });
    /* Tên khác (alias) kế thừa từ kho kèm app: chỉ từ dòng kho cùng nguồn được thay, cùng khu vực, cùng đơn vị, CÙNG GIÁ, và cùng phụ lục + số thứ tự hoặc cùng tên.
       Nhờ vậy dòng của gói thay dòng kho mà không mất các tên gọi app đã biết. Không đổi con số nào. */
    if (o.khoKem && o.thay && o.thay.length) { let n = 0; const K = o.khoKem.filter(x => x && typeof x.nguon === 'string' && o.thay.some(s => x.nguon.includes(s)));
      for (const x of K) { const m = /Phụ lục (\d+), STT (\d+)/.exec(x.gc || ''), vx = x.vung || x.noi;
        const d = sach.filter(q => q.gia === x.gia && q.u === x.u && q.v === vx && (m ? (q.pl || '').startsWith('Phụ lục ' + m[1] + ' ') && q.gc.startsWith('STT ' + m[2] + '.') : chuan(q.n) === chuan(x.n)));
        if (d.length !== 1) continue; const a = [x.n, ...(x.alias || [])].filter(s => chuan(s) !== chuan(d[0].n)).slice(0, 8); if (a.length) { d[0].alias = a; n++; } }
      ghiChu.push(`Kế thừa tên khác cho ${n} dòng từ ${K.length} dòng cùng văn bản trong kho kèm app (cùng giá, cùng khu vực).`); }
    /* Tên vật tư tương đương theo bảng người duyệt đã duyệt (--bang-ten): trong một phụ lục lấy nhóm ĐẦU TIÊN khớp tên đã bỏ dấu; nhóm mức td thì cộng tên khác
       (tên kế thừa giữ trước, tối đa 8), mức bo thì không. Tên không rơi vào nhóm nào thì giữ nguyên tên của Sở và ghi vào danh sách tenLa, không tự ghép, không dừng (người duyệt chọn 02/01/2027). Không đổi con số nào. */
    if (o.bangTen) { const { la, n } = ganTen(sach, o.bangTen);
      if (la.length) { tenLa.push(...new Set(la)); ghiChu.push(`${tenLa.length} tên vật liệu chưa có trong bảng tên tương đương: giữ nguyên tên của Sở, không ghép. Danh sách ghi cạnh gói, tệp .ten-la.json.`); }
      ghiChu.push(`Gắn tên tương đương theo bảng cho ${n} trên ${sach.length} dòng.`); }
    dong.length = 0; dong.push(...sach);
  }
  const goi = { loai: 'gia-cong-bo', phien_ban: Q ? 2 : 1, ma: o.ma, chuoi: o.chuoi, vung: o.vung, ky: dau.ky, vb: dau.vb, co_quan: dau.co_quan, ngay: dau.ngay, nguon: dau.nguon, lap_ngay: o.hom, nguoi_lap: o.nguoi || 'Công cụ Tìm nguồn mới (Antigravity đọc), bộ chuyển của kho', chua_vat: true, ...(o.thay && o.thay.length ? { thay_nguon: o.thay } : {}), tep_goc, dong };
  if (!loi.length && dong.length > GiaCongBo.GIOI_HAN.dong) loi.push(`Gói có ${dong.length} dòng, quá ${GiaCongBo.GIOI_HAN.dong} dòng một gói. Chia theo phụ lục thành nhiều gói.`);
  if (!loi.length) { const k = GiaCongBo.kiem(goi, o.hom); if (!k.ok) loi.push(...k.loi.map(l => 'Hàm kiểm của app: ' + l)); }
  return { ok: !loi.length, loi, goi: loi.length ? null : goi, ghiChu, tenLa };
}
module.exports = { doi, kyTu, ngayTu, tenBang, ganTen };
if (require.main === module) {
  const a = process.argv.slice(2), o = { thay: [], hom: new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10) }, tm = [];
  for (let i = 0; i < a.length; i++) { const m = /^--(ma|chuoi|vung|ra|hom|nguoi|thay|quy-tac|kho-kem|bang-ten)$/.exec(a[i]); if (!m) tm.push(a[i]); else if (m[1] === 'thay') o.thay.push(a[++i]); else o[m[1]] = a[++i]; }
  if (!o.ma || !o.chuoi || !o.vung || !o.ra || !tm.length) { console.error('Cách dùng: node cong-kiem/tu-tim-nguon.js --ma <mã> --chuoi <chuỗi> --vung <khu vực> --ra <gói.json> [--thay "<nguồn được thay>"] <thư mục>[=<phụ lục>] …'); process.exit(2); }
  if (o['quy-tac']) o.quyTac = JSON.parse(fs.readFileSync(o['quy-tac'], 'utf8'));
  if (o['bang-ten']) o.bangTen = JSON.parse(fs.readFileSync(o['bang-ten'], 'utf8'));
  if (o['kho-kem']) { require(path.resolve(o['kho-kem'])); o.khoKem = (global.KHOGIA || {}).items || []; }
  const r = doi(tm, o); for (const l of r.loi) console.log('HỎNG ' + l); for (const l of r.ghiChu || []) console.log('GHI CHÚ ' + l);
  if (!r.ok) { console.log(`KHÔNG RA GÓI: ${r.loi.length} điều hỏng`); process.exit(1); }
  fs.writeFileSync(o.ra, JSON.stringify(r.goi)); if (r.tenLa.length) fs.writeFileSync(o.ra.replace(/\.json$/, '') + '.ten-la.json', JSON.stringify(r.tenLa, null, 1) + '\n'); console.log(`ĐÃ RA GÓI ${o.ra}: ${r.goi.dong.length} dòng giá, ${r.goi.tep_goc.length} tệp gốc. Chưa phát hành: còn phải qua "kiem.js them" với bản đọc thứ hai.`);
}

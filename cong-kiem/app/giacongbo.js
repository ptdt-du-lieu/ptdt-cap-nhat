/* GÓI GIÁ VẬT LIỆU CÔNG BỐ nhận qua mạng (loại gói 'gia-cong-bo', từ bản 1.40).
   Mỗi gói là một bảng giá do cơ quan nhà nước công bố cho một khu vực, một kỳ. Giá CHƯA gồm thuế GTGT.
   Gói chỉ bổ sung dòng cho phần GỢI Ý giá ở màn hình Cập nhật đơn giá. App không tự thay giá nào vào dự toán:
   công trình chỉ đổi số khi người dùng duyệt từng giá, nên công trình đã lưu giữ nguyên số.
   Tệp này KHÔNG được sửa khi ghép vào app.
   Từ bản 1.41 có gói phiên bản 2: một văn bản công bố giá của nhiều mỏ, trạm ở các khu vực khác nhau, nên mỗi dòng có thể mang ô v
   (khu vực của nơi bán, lấy trong danh sách VUNG). Dòng không có ô v thì thuộc khu vực chung của gói. Bản 1.40 từ chối gói phiên bản 2. */
(function (root) {
  'use strict';
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const ymd = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
  const sach = s => String(s).replace(/[<>&]/g, '').slice(0, 300);
  const GIOI_HAN = { dong: 3000, ten: 200, dv: 20, gc: 300, noi: 160, dk: 1500, alias: 8, thay: 10, giaMax: 1e10 };
  const MA = /^[a-z0-9][a-z0-9.-]{1,39}$/;
  const boDau = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  const chuan = s => boDau(s).toLowerCase().replace(/[^a-z0-9,.]+/g, ' ').trim();
  const khoa = (n, u) => chuan(n) + '|' + chuan(u);
  /* một bảng công bố có thể ghi cùng một vật liệu ở nhiều bãi, nhiều nhà sản xuất với giá khác nhau: khóa của dòng gồm cả nơi bán */
  const khoaDong = r => khoa(r.n, r.u) + '|' + chuan(r.noi || '') + (r.v ? '|' + chuan(r.v) : '');
  /* đúng tên khu vực app dùng ở màn hình Cập nhật đơn giá (capnhatgia.js) */
  const VUNG = ['TP.HCM', 'TP.HCM cũ', 'Bình Dương cũ', 'Bà Rịa - Vũng Tàu cũ', 'Biên Hòa - Long Thành', 'Long An cũ', 'Tây Ninh cũ'];
  const kySo = ky => { const m = /^(\d{2})\/(\d{4})$/.exec(String(ky || '')); return m && +m[1] >= 1 && +m[1] <= 12 ? +m[2] * 12 + +m[1] : null; };

  /* Kiểm một gói. Trả về { ok, loi:[…], d } với d là bản đã làm sạch (chỉ giữ các ô app biết). Không ném lỗi. */
  function kiem(x, hom) {
    const loi = [], them = s => { if (loi.length < 12) loi.push(sach(s)); };
    try {
      if (!isObj(x) || x.loai !== 'gia-cong-bo') return { ok: false, loi: ['Tệp không phải gói giá công bố của app.'], d: null };
      if (x.phien_ban !== 1 && x.phien_ban !== 2) return { ok: false, loi: ['Gói thuộc phiên bản app này chưa đọc được. Cần bản app mới hơn.'], d: null };
      const chu = (v, max, nhan, batBuoc = true) => {
        if (v == null || v === '') { if (batBuoc) them(nhan + ' còn trống.'); return ''; }
        if (typeof v !== 'string') { them(nhan + ' phải là chữ.'); return ''; }
        /* tên vật liệu có thể ghi "ML>2", "<5%": cho phép dấu so sánh, chặn mọi thứ giống thẻ HTML */
        if (/<\s*[A-Za-z\/!?]|&#|&[a-z]+;/.test(v)) { them(nhan + ' không được chứa thẻ HTML.'); return ''; }
        const s = v.trim(); if (!s && batBuoc) them(nhan + ' còn trống.'); if (s.length > max) them(nhan + ' dài quá ' + max + ' ký tự.');
        return s.slice(0, max);
      };
      const d = { loai: 'gia-cong-bo', phien_ban: x.phien_ban };
      if (typeof x.ma !== 'string' || !MA.test(x.ma)) them('Mã gói không hợp lệ.'); else d.ma = x.ma;
      if (typeof x.chuoi !== 'string' || !MA.test(x.chuoi)) them('Mã chuỗi công bố (ô chuoi) không hợp lệ.'); else d.chuoi = x.chuoi;
      d.vung = chu(x.vung, 60, 'Khu vực');
      if (kySo(x.ky) == null) them('Kỳ giá phải có dạng tháng/năm, ví dụ 11/2026.'); else d.ky = x.ky;
      d.vb = chu(x.vb, 120, 'Số hiệu văn bản công bố');
      d.co_quan = chu(x.co_quan, 120, 'Cơ quan công bố');
      if (!ymd(x.ngay)) them('Ngày công bố không hợp lệ.');
      else { d.ngay = x.ngay; if (ymd(hom) && Date.parse(x.ngay) - Date.parse(hom) > 2 * 864e5) them('Ngày công bố ở tương lai.'); }
      if (typeof x.nguon !== 'string' || x.nguon.length > 300 || !/^https:\/\/[^\s<>"'`\\]+$/.test(x.nguon)) them('Đường dẫn bản gốc phải là địa chỉ https.'); else d.nguon = x.nguon;
      if (!ymd(x.lap_ngay)) them('Ngày lập gói không hợp lệ.'); else d.lap_ngay = x.lap_ngay;
      d.nguoi_lap = chu(x.nguoi_lap, 120, 'Người lập gói');
      if (x.chua_vat !== true) them('Gói phải ghi rõ giá chưa gồm thuế GTGT (chua_vat: true). Giá đã gồm thuế thì quy về chưa thuế trước khi lập gói.');
      else d.chua_vat = true;
      d.thay_nguon = [];
      if (x.thay_nguon != null) {
        if (!Array.isArray(x.thay_nguon) || x.thay_nguon.length > GIOI_HAN.thay) them('Danh sách nguồn được thay không hợp lệ.');
        else for (const s of x.thay_nguon) { const v = chu(s, 120, 'Nguồn được thay'); if (v.length < 6) them('Nguồn được thay phải dài ít nhất 6 ký tự để không thay nhầm.'); else d.thay_nguon.push(v); }
      }
      if (!Array.isArray(x.dong) || !x.dong.length) { them('Gói không có dòng giá nào.'); return { ok: false, loi, d: null }; }
      if (x.dong.length > GIOI_HAN.dong) { them('Gói có quá ' + GIOI_HAN.dong + ' dòng giá.'); return { ok: false, loi, d: null }; }
      d.dong = []; const daCo = new Map();
      x.dong.forEach((r, i) => {
        const o = 'Dòng ' + (i + 1) + ': ';
        if (!isObj(r)) return them(o + 'không đúng dạng.');
        if (r.k !== 'VL' && r.k !== 'NC') return them(o + 'loại phải là VL hoặc NC.');
        const n = chu(r.n, GIOI_HAN.ten, o + 'tên'), u = chu(r.u, GIOI_HAN.dv, o + 'đơn vị');
        if (typeof r.gia !== 'number' || !isFinite(r.gia) || r.gia <= 0 || r.gia >= GIOI_HAN.giaMax) return them(o + 'giá phải là số dương.');
        if (!Number.isInteger(r.p) || r.p < 1 || r.p > 5000) return them(o + 'thiếu số trang trong bản gốc (ô p).');
        const q = { k: r.k, n, u, gia: r.gia, p: r.p };
        const pl = chu(r.pl, 120, o + 'phụ lục', false); if (pl) q.pl = pl;
        const gc = chu(r.gc, GIOI_HAN.gc, o + 'ghi chú', false); if (gc) q.gc = gc;
        const noi = chu(r.noi, GIOI_HAN.noi, o + 'nơi bán', false); if (noi) q.noi = noi;
        const dk = chu(r.dk, GIOI_HAN.dk, o + 'điều kiện thương mại', false); if (dk) q.dk = dk;
        if (x.phien_ban === 2 && r.v != null) { if (!VUNG.includes(r.v)) return them(o + 'khu vực của nơi bán (ô v) không có trong danh sách của app.'); q.v = r.v; }
        if (r.alias != null) {
          if (!Array.isArray(r.alias) || r.alias.length > GIOI_HAN.alias) return them(o + 'danh sách tên khác không hợp lệ.');
          q.alias = r.alias.map(a => chu(a, GIOI_HAN.ten, o + 'tên khác')).filter(Boolean);
        }
        for (const f of ['cc', 'mo']) if (r[f] != null) { if (r[f] !== 0 && r[f] !== 1) return them(o + 'ô ' + f + ' chỉ nhận 0 hoặc 1.'); if (r[f]) q[f] = 1; }
        if (q.cc && q.mo) return them(o + 'không vừa là giá tại mỏ vừa là giá chưa vận chuyển.');
        const kd = khoaDong(q); if (daCo.has(kd)) return them(o + 'trùng vật liệu, đơn vị và nơi bán với dòng ' + daCo.get(kd) + '.'); daCo.set(kd, i + 1);
        d.dong.push(q);
      });
      if (loi.length) return { ok: false, loi, d: null };
      return { ok: true, loi: [], d };
    } catch (e) { return { ok: false, loi: ['Không đọc được gói giá công bố.'], d: null }; }
  }

  const dmy = s => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4);
  /* Đổi một gói đã qua kiểm sang dạng dòng của kho giá tham khảo (khogia.js). Mỗi dòng mang đủ nguồn: văn bản, cơ quan, kỳ, phụ lục, trang, đường dẫn. */
  function sangKho(d) {
    const nguon = `${d.vb}, ${d.co_quan}, giá tháng ${d.ky}`;
    return d.dong.map(r => {
      const viTri = [r.pl, 'trang ' + r.p].filter(Boolean).join(', ');
      const o = { k: r.k, n: r.n, u: r.u, gia: r.gia, nguon, noi: r.noi || r.v || d.vung, vung: r.v || d.vung, url: d.nguon, ngay: dmy(d.ngay), gc: [r.gc, viTri, 'nhận qua internet'].filter(Boolean).join('; '), goi: d.ma };
      if (r.alias && r.alias.length) o.alias = r.alias.slice();
      if (r.dk) o.dk = r.dk;
      if (r.cc) o.cc = 1; if (r.mo) o.mo = 1;
      return o;
    });
  }

  /* Gộp kho giá kèm app với các gói đã nhận. ds = [{ d }] (d đã qua kiểm). Không sửa khoGoc.
     Quy tắc: (1) trong cùng một chuỗi công bố, vật liệu nào có ở kỳ mới hơn thì bỏ dòng của kỳ cũ; vật liệu kỳ mới không công bố lại thì giữ dòng kỳ cũ;
     (2) dòng của kho kèm app bị bỏ khi nguồn của nó chứa một chuỗi trong thay_nguon của gói VÀ cùng khu vực với gói VÀ gói có đúng vật liệu đó (tên hoặc tên khác, cùng đơn vị).
     Trả về { items, them: số dòng từ gói, boGoc: số dòng kho kèm app bị thay, boCu: số dòng kỳ cũ bị thay, goi: [{ ma, chuoi, ky, vung, dong }] }. */
  function gop(khoGoc, ds) {
    const G = (Array.isArray(ds) ? ds : []).map(g => g && g.d).filter(d => isObj(d) && d.loai === 'gia-cong-bo' && Array.isArray(d.dong) && kySo(d.ky) != null);
    const goc = Array.isArray(khoGoc) ? khoGoc : [];
    if (!G.length) return { items: goc.slice(), them: 0, boGoc: 0, boCu: 0, goi: [] };
    G.sort((a, b) => kySo(b.ky) - kySo(a.ky) || String(b.ngay).localeCompare(String(a.ngay)) || String(b.ma).localeCompare(String(a.ma)));
    const daCo = new Map(), them = [], tk = []; let boCu = 0;
    for (const d of G) {
      const S = daCo.get(d.chuoi) || new Set(), moi = new Set(); let n = 0;
      for (const o of sangKho(d)) { const k = khoa(o.n, o.u) + '|' + chuan(o.noi === d.vung ? '' : o.noi) + (o.vung !== d.vung ? '|' + chuan(o.vung) : ''); if (S.has(k)) { boCu++; continue; } moi.add(k); them.push(o); n++; }
      for (const k of moi) S.add(k); daCo.set(d.chuoi, S);
      tk.push({ ma: d.ma, chuoi: d.chuoi, ky: d.ky, vung: d.vung, dong: n });
    }
    const thay = G.filter(d => d.thay_nguon && d.thay_nguon.length).map(d => { const k = new Map(); for (const r of d.dong) { const v = chuan(r.v || d.vung), S = k.get(v) || new Set(); for (const a of [r.n, ...(r.alias || [])]) S.add(khoa(a, r.u)); k.set(v, S); } return { s: d.thay_nguon, k }; });
    let boGoc = 0;
    const giu = goc.filter(x => {
      if (!x || typeof x.nguon !== 'string') return true;
      const ks = [x.n, ...(x.alias || [])].map(a => khoa(a, x.u));
      const vx = chuan(x.vung || x.noi || ''); const bo = thay.some(t => t.k.has(vx) && t.s.some(s => x.nguon.includes(s)) && ks.some(k => t.k.get(vx).has(k)));
      if (bo) boGoc++; return !bo;
    });
    return { items: giu.concat(them), them: them.length, boGoc, boCu, goi: tk };
  }

  /* Dọn danh sách gói đang giữ: bỏ gói bị thu hồi (thuHoi = [{ loai, ma }]), bỏ gói trùng mã, mỗi chuỗi công bố chỉ giữ GIU_KY kỳ mới nhất.
     Trả về { ds, bo: [mã các gói bị bỏ] }. Không sửa danh sách đưa vào. */
  const GIU_KY = 3;
  function don(ds, thuHoi) {
    const th = new Set((Array.isArray(thuHoi) ? thuHoi : []).filter(t => t && t.loai === 'gia-cong-bo').map(t => t.ma));
    const bo = [], ma = new Set(), hop = [];
    for (const g of Array.isArray(ds) ? ds : []) {
      const d = g && g.d;
      if (!isObj(d) || d.loai !== 'gia-cong-bo' || typeof d.ma !== 'string' || kySo(d.ky) == null || !Array.isArray(d.dong)) continue;
      if (th.has(d.ma) || ma.has(d.ma)) { bo.push(d.ma); continue; }
      ma.add(d.ma); hop.push(g);
    }
    const theo = new Map();
    for (const g of hop) { const L = theo.get(g.d.chuoi) || []; L.push(g); theo.set(g.d.chuoi, L); }
    const giu = new Set();
    for (const L of theo.values()) { L.sort((a, b) => kySo(b.d.ky) - kySo(a.d.ky) || String(b.d.ngay).localeCompare(String(a.d.ngay))); L.forEach((g, i) => { if (i < GIU_KY) giu.add(g); else bo.push(g.d.ma); }); }
    return { ds: hop.filter(g => giu.has(g)), bo };
  }

  root.GiaCongBo = { don, GIU_KY, VUNG, kiem, sangKho, gop, khoa, khoaDong, kySo, GIOI_HAN };
  if (typeof module !== 'undefined') module.exports = root.GiaCongBo;
})(typeof self !== 'undefined' ? self : this);

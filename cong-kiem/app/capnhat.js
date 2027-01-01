/* TỰ CẬP NHẬT QUA INTERNET: đọc mục lục của kho cập nhật, chọn gói cần tải, kiểm từng gói.
   Chạy được trong trang, luồng nền và Node. Mô-đun này không tự gọi mạng: nơi gọi đưa hàm `lay(url)` vào.
   Mô-đun chỉ ĐỌC từ kho, không có đường nào gửi dữ liệu đi. Không sửa tệp này. */
(function (root) {
  'use strict';

  // Khóa công khai (base64, 32 byte, Ed25519) dùng để tin thông báo chuyển kho. Rỗng thì không theo thông báo nào.
  const KHOA = [];
  // Địa chỉ kho kèm app, thử theo thứ tự. Bản web đọc thư mục cùng trang; bản máy và bản mạng được thay địa chỉ lúc đóng gói.
  const NGUON = ['./cap-nhat/'];
  const GIOI_HAN = { mucLuc: 200000, goi: 2000000, soGoi: 200, soNguon: 4 };
  const LOAI = ['goi-van-ban', 'can-cu-du-bao-gia'];
  /* Loại gói thêm từ bản 1.40. Nằm ở ô goi_them, thu_hoi_them của mục lục để bản 1.39 (chỉ biết hai loại đầu) vẫn đọc được mục lục.
     Trong goi_them, loại mà bản app này chưa biết thì bỏ qua, không coi là lỗi. */
  const LOAI_THEM = ['gia-cong-bo'];

  const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);
  const ymd = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z'));
  const sach = s => String(s).replace(/[<>]/g, '').slice(0, 200);

  /* ---------- SHA-256 thuần JS (trang http trong mạng nội bộ không có crypto.subtle) ---------- */
  const K = new Uint32Array(64);
  (function () {
    let n = 0;
    for (let c = 2; n < 64; c++) {
      let p = true;
      for (let d = 2; d * d <= c; d++) if (c % d === 0) { p = false; break; }
      if (p) { const r = Math.cbrt(c); K[n++] = Math.floor((r - Math.floor(r)) * 4294967296); }
    }
  })();
  const utf8 = s => {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    const e = unescape(encodeURIComponent(s)), o = new Uint8Array(e.length);
    for (let i = 0; i < e.length; i++) o[i] = e.charCodeAt(i);
    return o;
  };
  const bytes = v => typeof v === 'string' ? utf8(v) : v instanceof Uint8Array ? v : new Uint8Array(v);
  function sha256(v) {
    const m = bytes(v), L = m.length, n = ((L + 9 + 63) >> 6) << 6, b = new Uint8Array(n);
    b.set(m); b[L] = 0x80;
    const dv = new DataView(b.buffer);
    dv.setUint32(n - 8, Math.floor(L / 536870912)); dv.setUint32(n - 4, (L << 3) >>> 0);
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const W = new Uint32Array(64), rr = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const a = W[i - 15], c = W[i - 2];
        W[i] = (W[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + W[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) >>> 0;
      }
      let [a, b2, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
        const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b2) ^ (a & c) ^ (b2 & c))) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b2; b2 = a; a = (t1 + t2) >>> 0;
      }
      H[0] += a; H[1] += b2; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    let s = '';
    for (let i = 0; i < 8; i++) s += H[i].toString(16).padStart(8, '0');
    return s;
  }

  /* ---------- Địa chỉ kho ---------- */
  // Chỉ nhận https://… hoặc đường dẫn tương đối ./… (bản web đọc tệp cùng trang). Luôn kết thúc bằng dấu /.
  function nguonHopLe(u) {
    if (typeof u !== 'string' || u.length > 300 || /[\s<>"'`\\]/.test(u)) return false;
    if (/^\.\/[A-Za-z0-9._\/-]*\/$/.test(u)) return !u.includes('..');
    if (!/^https:\/\/[A-Za-z0-9.-]+(:\d+)?\/([A-Za-z0-9._~\/-]*\/)?$/.test(u)) return false;
    return !u.includes('..') && !u.includes('@') && !u.slice(8).includes('//');
  }
  const tepHopLe = t => typeof t === 'string' && t.length <= 120 && /^[a-z0-9][a-z0-9._\/-]*\.json$/.test(t) && !t.includes('..') && !t.includes('//');
  const maHopLe = m => typeof m === 'string' && /^[a-z0-9][a-z0-9.-]{1,39}$/.test(m);

  /* ---------- Chữ ký thông báo chuyển kho ---------- */
  const b64 = s => {
    if (typeof s !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
    try {
      if (typeof atob === 'function') { const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; }
      return new Uint8Array(Buffer.from(s, 'base64'));
    } catch (e) { return null; }
  };
  const chuoiChuyen = (so, nguon) => 'ptdt-chuyen-kho|' + so + '|' + nguon.join('|');
  function kiemChuyen(so, ch, khoa) {
    const nacl = root.nacl || (typeof require === 'function' && typeof module !== 'undefined' ? (() => { try { return require('./nacl-fast.min.js'); } catch (e) { return null; } })() : null);
    const ks = Array.isArray(khoa) ? khoa : KHOA;
    if (!nacl || !ks.length || !isObj(ch) || !Array.isArray(ch.nguon) || !ch.nguon.length || ch.nguon.length > GIOI_HAN.soNguon) return null;
    if (!ch.nguon.every(u => nguonHopLe(u) && u.startsWith('https://'))) return null;
    const sig = b64(ch.ky); if (!sig || sig.length !== 64) return null;
    const msg = utf8(chuoiChuyen(so, ch.nguon));
    for (const k of ks) { const pk = b64(k); if (pk && pk.length === 32 && nacl.sign.detached.verify(msg, sig, pk)) return ch.nguon.slice(); }
    return null;
  }

  /* ---------- Mục lục ---------- */
  function kiemMucLuc(x, hom) {
    const loi = [], them = s => { if (loi.length < 12) loi.push(sach(s)); };
    if (!isObj(x) || x.loai !== 'muc-luc-cap-nhat') return { ok: false, loi: ['Tệp không phải mục lục cập nhật của app.'], d: null };
    if (x.phien_ban !== 1) return { ok: false, loi: ['Mục lục thuộc phiên bản app này chưa đọc được. Cần bản app mới hơn.'], d: null };
    if (!Number.isInteger(x.so) || x.so < 1 || x.so > 1e9) them('Số thứ tự mục lục không hợp lệ.');
    if (!ymd(x.ngay)) them('Ngày mục lục không hợp lệ.');
    else if (ymd(hom) && Date.parse(x.ngay) - Date.parse(hom) > 2 * 864e5) them('Ngày mục lục ở tương lai.');
    if (!Array.isArray(x.goi) || x.goi.length > GIOI_HAN.soGoi) { them('Danh sách gói không hợp lệ.'); return { ok: false, loi, d: null }; }
    const goi = [], seen = new Set();
    x.goi.forEach((g, i) => {
      const o = 'Gói thứ ' + (i + 1) + ': ';
      if (!isObj(g)) return them(o + 'không đúng dạng.');
      if (!LOAI.includes(g.loai)) return them(o + 'loại gói app không biết.');
      if (!maHopLe(g.ma)) return them(o + 'mã gói không hợp lệ.');
      if (!tepHopLe(g.tep)) return them(o + 'tên tệp không hợp lệ.');
      if (typeof g.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(g.sha256)) return them(o + 'mã băm không hợp lệ.');
      if (!Number.isInteger(g.cb) || g.cb < 2 || g.cb > GIOI_HAN.goi) return them(o + 'cỡ tệp không hợp lệ.');
      if (!ymd(g.ngay)) return them(o + 'ngày không hợp lệ.');
      const k = g.loai + '|' + g.ma;
      if (seen.has(k)) return them(o + 'trùng mã với gói khác trong mục lục.');
      seen.add(k);
      goi.push({ loai: g.loai, ma: g.ma, tep: g.tep, sha256: g.sha256, cb: g.cb, ngay: g.ngay });
    });
    let boQua = 0;
    if (x.goi_them != null) {
      if (!Array.isArray(x.goi_them) || x.goi_them.length > GIOI_HAN.soGoi) them('Danh sách gói thêm không hợp lệ.');
      else x.goi_them.forEach((g, i) => {
        const o = 'Gói thêm thứ ' + (i + 1) + ': ';
        if (!isObj(g) || typeof g.loai !== 'string') return them(o + 'không đúng dạng.');
        if (LOAI.includes(g.loai)) return them(o + 'loại gói này phải nằm ở danh sách chính.');
        if (!LOAI_THEM.includes(g.loai)) { boQua++; return; }
        if (!maHopLe(g.ma)) return them(o + 'mã gói không hợp lệ.');
        if (!tepHopLe(g.tep)) return them(o + 'tên tệp không hợp lệ.');
        if (typeof g.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(g.sha256)) return them(o + 'mã băm không hợp lệ.');
        if (!Number.isInteger(g.cb) || g.cb < 2 || g.cb > GIOI_HAN.goi) return them(o + 'cỡ tệp không hợp lệ.');
        if (!ymd(g.ngay)) return them(o + 'ngày không hợp lệ.');
        const k = g.loai + '|' + g.ma;
        if (seen.has(k)) return them(o + 'trùng mã với gói khác trong mục lục.');
        seen.add(k);
        goi.push({ loai: g.loai, ma: g.ma, tep: g.tep, sha256: g.sha256, cb: g.cb, ngay: g.ngay });
      });
    }
    const thu = [];
    if (x.thu_hoi_them != null) {
      if (!Array.isArray(x.thu_hoi_them) || x.thu_hoi_them.length > GIOI_HAN.soGoi) them('Danh sách thu hồi thêm không hợp lệ.');
      else for (const t of x.thu_hoi_them) {
        if (isObj(t) && typeof t.loai === 'string' && !LOAI.includes(t.loai) && !LOAI_THEM.includes(t.loai)) continue;
        if (!isObj(t) || !LOAI_THEM.includes(t.loai) || !maHopLe(t.ma) || typeof t.ly_do !== 'string' || !t.ly_do.trim()) { them('Dòng thu hồi thêm không hợp lệ.'); continue; }
        if (seen.has(t.loai + '|' + t.ma)) { them('Gói ' + t.ma + ' vừa phát hành vừa thu hồi.'); continue; }
        thu.push({ loai: t.loai, ma: t.ma, ly_do: sach(t.ly_do.trim()) });
      }
    }
    if (x.thu_hoi != null) {
      if (!Array.isArray(x.thu_hoi) || x.thu_hoi.length > GIOI_HAN.soGoi) them('Danh sách thu hồi không hợp lệ.');
      else for (const t of x.thu_hoi) {
        if (!isObj(t) || !LOAI.includes(t.loai) || !maHopLe(t.ma) || typeof t.ly_do !== 'string' || !t.ly_do.trim()) { them('Dòng thu hồi không hợp lệ.'); continue; }
        if (seen.has(t.loai + '|' + t.ma)) { them('Gói ' + t.ma + ' vừa phát hành vừa thu hồi.'); continue; }
        thu.push({ loai: t.loai, ma: t.ma, ly_do: sach(t.ly_do.trim()) });
      }
    }
    if (loi.length) return { ok: false, loi, d: null };
    return { ok: true, loi: [], d: { so: x.so, ngay: x.ngay, goi, thu_hoi: thu, chuyen: isObj(x.chuyen) ? x.chuyen : null, boQua } };
  }

  // daCo: { 'loai|ma': sha256 đã nhận }. Trả về gói chưa có; gói trùng mã nhưng khác mã băm thì KHÔNG tải (mã đã phát hành không được đổi nội dung).
  function chon(d, daCo) {
    const can = [], xungDot = [];
    for (const g of d.goi) {
      const cu = daCo && daCo[g.loai + '|' + g.ma];
      if (!cu) can.push(g); else if (cu !== g.sha256) xungDot.push(g);
    }
    return { can, xungDot };
  }

  const giaiMa = b => {
    const s = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: true }).decode(b) : Buffer.from(b).toString('utf8');
    return s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s;
  };
  const maCanCu = ky => { const m = /^(\d{2})\/(\d{4})$/.exec(String(ky || '')); return m ? m[2] + '-' + m[1] : null; };

  // Kiểm một gói vừa tải: cỡ, mã băm, JSON, đúng loại và mã ghi trong mục lục, rồi hàm kiểm của app.
  function kiemGoi(g, duLieu, kiem, hom) {
    let b;
    try { b = bytes(duLieu); } catch (e) { return { ok: false, loi: ['Không đọc được dữ liệu tải về.'] }; }
    if (b.length !== g.cb) return { ok: false, loi: ['Cỡ tệp tải về (' + b.length + ' byte) khác mục lục (' + g.cb + ' byte).'] };
    if (sha256(b) !== g.sha256) return { ok: false, loi: ['Mã băm của tệp tải về khác mục lục. Tệp đã bị đổi hoặc tải lỗi.'] };
    let x;
    try { x = JSON.parse(giaiMa(b)); } catch (e) { return { ok: false, loi: ['Tệp không phải JSON hợp lệ.'] }; }
    if (!isObj(x) || x.loai !== g.loai) return { ok: false, loi: ['Loại gói trong tệp khác mục lục.'] };
    const ma = g.loai === 'can-cu-du-bao-gia' ? maCanCu(x.ky) : x.ma;
    if (ma !== g.ma) return { ok: false, loi: ['Mã gói trong tệp (' + sach(ma) + ') khác mục lục (' + g.ma + ').'] };
    const f = kiem && kiem[g.loai];
    if (typeof f !== 'function') return { ok: false, loi: ['App chưa có hàm kiểm cho loại gói này.'] };
    let kq;
    try { kq = f(x, hom); } catch (e) { return { ok: false, loi: ['Hàm kiểm của app báo lỗi khi đọc gói.'] }; }
    if (!kq || !kq.ok) return { ok: false, loi: (kq && kq.loi && kq.loi.length ? kq.loi : ['Gói không qua kiểm của app.']).map(sach) };
    return { ok: true, loi: [], x };
  }

  /* Chạy một lượt cập nhật.
     q = { nguon:[địa chỉ], lay(url, toiDa) -> Promise<Uint8Array|ArrayBuffer>, daCo, soCu, hom, kiem:{loai: hàm}, khoa? }
     Trả về { ok, nguon, so, ngay, nhan:[{g, x}], hong:[{g, loi}], xungDot:[g], thuHoi:[…], chuyen:[địa chỉ]|null, loi:[…] }.
     Không ném lỗi. Hỏng nguồn thứ nhất thì thử nguồn kế. Mục lục có số nhỏ hơn số đã nhận thì từ chối (chống phát lại bản cũ). */
  async function chay(q) {
    const ra = { ok: false, nguon: null, so: null, ngay: null, nhan: [], hong: [], xungDot: [], thuHoi: [], chuyen: null, loi: [] };
    const ds = (Array.isArray(q.nguon) ? q.nguon : []).filter(nguonHopLe).slice(0, GIOI_HAN.soNguon);
    if (!ds.length) { ra.loi.push('Chưa có địa chỉ kho cập nhật hợp lệ.'); return ra; }
    for (const u of ds) {
      let d;
      try {
        const b = bytes(await q.lay(u + 'muc-luc.json', GIOI_HAN.mucLuc));
        if (b.length > GIOI_HAN.mucLuc) throw new Error('Mục lục quá lớn.');
        let x; try { x = JSON.parse(giaiMa(b)); } catch (e) { throw new Error('Mục lục không phải JSON hợp lệ.'); }
        const kq = kiemMucLuc(x, q.hom);
        if (!kq.ok) throw new Error(kq.loi.join(' '));
        if (Number.isInteger(q.soCu) && kq.d.so < q.soCu) throw new Error('Mục lục số ' + kq.d.so + ' cũ hơn bản đã nhận (số ' + q.soCu + ').');
        d = kq.d;
      } catch (e) { ra.loi.push(sach(u + ': ' + (e && e.message || 'không tải được'))); continue; }
      ra.ok = true; ra.nguon = u; ra.so = d.so; ra.ngay = d.ngay; ra.thuHoi = d.thu_hoi;
      if (d.chuyen) ra.chuyen = kiemChuyen(d.so, d.chuyen, q.khoa);
      const c = chon(d, q.daCo); ra.xungDot = c.xungDot;
      for (const g of c.can) {
        try {
          const kq = kiemGoi(g, await q.lay(u + g.tep, g.cb), q.kiem, q.hom);
          if (kq.ok) ra.nhan.push({ g, x: kq.x }); else ra.hong.push({ g, loi: kq.loi });
        } catch (e) { ra.hong.push({ g, loi: [sach(e && e.message || 'Không tải được gói.')] }); }
      }
      return ra;
    }
    return ra;
  }

  /* ---------- Quy tắc áp dụng: công trình đã lưu không tự đổi số ---------- */
  // Căn cứ giá cho một công trình. ghi = { d, luc } hoặc { goc: 1 } đã ghi trong công trình (S.opt.cc);
  // may = căn cứ người dùng tự nạp trên máy trước đây ({ d, luc } hoặc null); moi = căn cứ mới nhất nhận qua mạng; laMoi = công trình vừa tạo.
  // Trả về { dung: {d,luc}|{goc:1}, ghi: có cần ghi vào công trình không, coMoi: có kỳ mới hơn để mời đổi không }.
  const kyCua = c => c && c.d ? (maCanCu(c.d.ky) || '') : '';
  function ccCongTrinh(ghi, may, moi, laMoi) {
    const hon = (a, b) => kyCua(a) > kyCua(b) || (kyCua(a) === kyCua(b) && String(a && a.d && a.d.ngay || '') > String(b && b.d && b.d.ngay || ''));
    const nhat = moi && may ? (hon(may, moi) ? may : moi) : (moi || may || null);
    if (isObj(ghi) && (ghi.goc === 1 || isObj(ghi.d))) return { dung: ghi, ghi: false, coMoi: !!(nhat && (ghi.goc === 1 || hon(nhat, ghi))) };
    if (laMoi) return { dung: nhat || { goc: 1 }, ghi: true, coMoi: false };
    const cu = may || { goc: 1 };
    return { dung: cu, ghi: true, coMoi: !!(moi && (cu.goc === 1 || hon(moi, cu))) };
  }
  // Gói văn bản mặc định cho công trình MỚI: các gói đã tới ngày hiệu lực và không bị thu hồi.
  function vbMacDinh(ds, hom, thuHoi) {
    const bo = new Set((thuHoi || []).filter(t => t.loai === 'goi-van-ban').map(t => t.ma));
    return (ds || []).filter(g => g && g.d && ymd(g.d.hieu_luc) && ymd(hom) && g.d.hieu_luc <= hom && !bo.has(g.d.ma)).map(g => g.d.ma);
  }

  root.CapNhat = { LOAI, LOAI_THEM, KHOA, NGUON, GIOI_HAN, sha256, nguonHopLe, kiemMucLuc, chon, kiemGoi, kiemChuyen, chuoiChuyen, maCanCu, chay, ccCongTrinh, vbMacDinh };
  if (typeof module !== 'undefined') module.exports = root.CapNhat;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);

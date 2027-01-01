/* VĂN BẢN ÁP DỤNG VÀ GÓI VĂN BẢN SỬA ĐỔI ĐỊNH MỨC.
   Chạy được trong trang, luồng nền và Node; không truy cập mạng, không sửa kho gốc. */
(function (root) {
  'use strict';

  const DS = [
    { ma: 'tt38-2026', vb: 'Thông tư 38/2026/TT-BXD', nd: 'Định mức xây dựng', hl: '2026-07-01', het: '', dung: 'Giá gợi ý cho công tác thiếu đơn giá, đoán mã theo tên, cước vận chuyển giả định, so định mức của file', tien: 'uoc' },
    { ma: 'tt12-2021', vb: 'Thông tư 12/2021/TT-BXD', nd: 'Định mức xây dựng, bộ cũ', hl: '2021-10-15', het: '2026-07-01', dung: 'Dùng khi bộ mới không còn mã, tra bậc thợ, so với file lập theo bộ cũ', tien: 'uoc' },
    { ma: 'tt85-2026', vb: 'Thông tư 85/2026/TT-BXD', nd: 'Sửa đổi, bổ sung định mức của Thông tư 38/2026', hl: '2027-01-15', het: '', dung: 'App mới có danh sách mã để nhắc, chưa có số mới', tien: 'khong', thieu: 1 },
    { ma: 'tt37-2026-cm', vb: 'Thông tư 37/2026/TT-BXD', nd: 'Giá ca máy và thiết bị thi công (Phụ lục IV)', hl: '2026-07-01', het: '', dung: 'Tách giá ca máy thành khấu hao, sửa chữa, nhiên liệu khi file chỉ ghi tổng, cho công trình mở từ bản 1.41', tien: 'uoc' },
    { ma: 'tt11-2019', vb: 'Thông tư 11/2019/TT-BXD', nd: 'Giá ca máy và thiết bị thi công, bảng cũ', hl: '2020-02-15', het: '', dung: 'Công trình lưu trước bản 1.41 còn tách giá ca máy theo bảng này', tien: 'uoc', thay: 'Đã có Thông tư 13/2021 rồi Thông tư 37/2026 thay thế. Đổi sang bảng mới ở khối Công trình đang mở' },
    { ma: 'nd399-2026', vb: 'Nghị định 399/2026/NĐ-CP', nd: 'Lương tối thiểu vùng từ 01/01/2027', hl: '2027-01-01', het: '', dung: 'Mức thấp của dự báo giá nhân công. Cập nhật bằng nút Cập nhật căn cứ ở Dự báo giá', tien: 'co' },
    { ma: 'nd349-2026', vb: 'Nghị định 349/2026/NĐ-CP', nd: 'Sửa đổi quy định về lựa chọn nhà thầu, có phần nhà thầu phụ', hl: '2026-09-09', het: '', dung: 'Trích dẫn ở Giao thầu', tien: 'khong' },
    { ma: 'tt36-2026', vb: 'Thông tư 36/2026/TT-BXD', nd: 'Quản lý chi phí đầu tư xây dựng, dự phòng trượt giá. Có Quyết định 1538/QĐ-BXD ngày 28/8/2026 đính chính', hl: '2026-07-01', het: '', dung: 'Trích dẫn ở Dự báo giá', tien: 'khong' }
  ];

  const homNay = () => {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };

  const ngayHopLe = s => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  };

  const chu = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
  const soHopLe = v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 10000000;
  const trangHopLe = v => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5000;

  function kiem(x, hom) {
    try {
      if (!x || typeof x !== 'object' || Array.isArray(x) || x.loai !== 'goi-van-ban') {
        return { ok: false, loi: ['Tệp không phải gói văn bản của app.'] };
      }
      const loi = [];
      const them = s => { if (loi.length < 12) loi.push(String(s).replace(/[<>]/g, '')); };
      const today = ngayHopLe(hom) ? hom : homNay();

      if (x.phien_ban !== 1) them('Phiên bản tệp không đúng, phải là 1.');
      if (typeof x.ma !== 'string' || !/^[a-z][a-z0-9-]{1,29}$/.test(x.ma)) them('Mã gói không hợp lệ, chỉ gồm chữ thường, số và dấu gạch ngang, dài 2 đến 30 ký tự.');
      if (!chu(x.vb, 200)) them('Thiếu hoặc sai số hiệu văn bản.');
      if (!chu(x.ten, 300)) them('Thiếu hoặc sai tên văn bản.');

      const hlOk = ngayHopLe(x.hieu_luc);
      if (!hlOk) them('Ngày hiệu lực không hợp lệ.');

      let ngayKy = '';
      if (x.ngay_ky !== undefined && x.ngay_ky !== null && x.ngay_ky !== '') {
        if (!ngayHopLe(x.ngay_ky)) them('Ngày ký không hợp lệ.');
        else if (hlOk && x.ngay_ky > x.hieu_luc) them('Ngày ký không được sau ngày hiệu lực.');
        else ngayKy = x.ngay_ky;
      }

      if (!ngayHopLe(x.lap_ngay)) them('Ngày lập gói không hợp lệ.');
      else if (x.lap_ngay > today) them('Ngày lập gói không được sau ngày hôm nay.');

      if (x.sua_cho !== 'Thông tư 38/2026/TT-BXD') them('Gói này không phải bản sửa đổi cho Thông tư 38/2026/TT-BXD.');

      let nguon = '';
      if (x.nguon !== undefined && x.nguon !== null && x.nguon !== '') {
        if (typeof x.nguon !== 'string' || x.nguon.length > 500 || !/^https:\/\/[^\s"'<>`\\]+$/.test(x.nguon)) {
          them('Đường dẫn nguồn phải bắt đầu bằng https:// và không chứa ký tự đặc biệt.');
        } else nguon = x.nguon;
      }

      let nguoiLap = '';
      if (x.nguoi_lap !== undefined && x.nguoi_lap !== null && x.nguoi_lap !== '') {
        if (!chu(x.nguoi_lap, 600)) them('Người lập không hợp lệ.');
        else nguoiLap = x.nguoi_lap.trim();
      }

      let chuyenTiep = '';
      if (x.chuyen_tiep !== undefined && x.chuyen_tiep !== null && x.chuyen_tiep !== '') {
        if (!chu(x.chuyen_tiep, 600)) them('Quy định chuyển tiếp không hợp lệ.');
        else chuyenTiep = x.chuyen_tiep.trim();
      }

      const ghiChu = [];
      if (x.ghi_chu !== undefined && x.ghi_chu !== null) {
        if (!Array.isArray(x.ghi_chu)) them('Ghi chú phải là danh sách chuỗi.');
        else if (x.ghi_chu.length > 10) them('Ghi chú vượt quá 10 dòng.');
        else {
          for (let i = 0; i < x.ghi_chu.length; i++) {
            if (!chu(x.ghi_chu[i], 400)) them(`Ghi chú dòng ${i + 1} không hợp lệ.`);
            else ghiChu.push(x.ghi_chu[i].trim());
          }
        }
      }

      const dmRaw = x.dinh_muc === undefined ? [] : x.dinh_muc;
      const cpRaw = x.cap_phoi === undefined ? [] : x.cap_phoi;
      const dmIsArr = Array.isArray(dmRaw), cpIsArr = Array.isArray(cpRaw);
      if (!dmIsArr) them('Danh sách định mức phải là mảng.');
      if (!cpIsArr) them('Danh sách cấp phối phải là mảng.');
      if (dmIsArr && dmRaw.length > 2000) them('Danh sách định mức vượt quá 2.000 mã.');
      if (cpIsArr && cpRaw.length > 1000) them('Danh sách cấp phối vượt quá 1.000 mã.');
      if (dmIsArr && cpIsArr && dmRaw.length === 0 && cpRaw.length === 0) them('Gói phải có ít nhất một mã định mức hoặc cấp phối.');

      const seen = new Set();
      const dmOut = [], cpOut = [];

      if (dmIsArr && dmRaw.length <= 2000) {
        for (let i = 0; i < dmRaw.length; i++) {
          const it = dmRaw[i];
          if (!it || typeof it !== 'object' || Array.isArray(it)) { them(`Định mức mục ${i + 1} không hợp lệ.`); continue; }
          const cOk = typeof it.c === 'string' && /^[A-Z]{2}\.\d{5}$/.test(it.c);
          if (!cOk) them(`Định mức mục ${i + 1} có mã không đúng dạng XX.12345.`);
          else if (seen.has(it.c)) them(`Mã định mức ${it.c} bị lặp trong gói.`);
          else seen.add(it.c);

          if (!chu(it.n, 300)) them(`Định mức mục ${i + 1} thiếu hoặc sai tên công tác.`);
          if (!chu(it.u, 40)) them(`Định mức mục ${i + 1} thiếu hoặc sai đơn vị tính.`);
          if (!trangHopLe(it.p)) them(`Định mức mục ${i + 1} có số trang không hợp lệ.`);

          const lOut = [];
          if (!Array.isArray(it.l) || it.l.length < 1 || it.l.length > 60) {
            them(`Định mức mục ${i + 1} phải có từ 1 đến 60 dòng hao phí.`);
          } else {
            for (let j = 0; j < it.l.length; j++) {
              const r = it.l[j];
              if (!Array.isArray(r) || r.length !== 4) { them(`Định mức mục ${i + 1}, dòng hao phí ${j + 1} phải gồm 4 phần tử.`); continue; }
              if (r[0] !== 'VL' && r[0] !== 'NC' && r[0] !== 'M') them(`Định mức mục ${i + 1}, dòng hao phí ${j + 1} có loại không hợp lệ.`);
              if (!chu(r[1], 200) || r[1].includes('|')) them(`Định mức mục ${i + 1}, dòng hao phí ${j + 1} có tên không hợp lệ.`);
              if (!chu(r[2], 20) || r[2].includes('|')) them(`Định mức mục ${i + 1}, dòng hao phí ${j + 1} có đơn vị không hợp lệ.`);
              if (!soHopLe(r[3])) them(`Định mức mục ${i + 1}, dòng hao phí ${j + 1} có trị số không hợp lệ.`);
              if (loi.length === 0) lOut.push([r[0], r[1].trim(), r[2].trim(), r[3]]);
            }
          }
          if (loi.length === 0) dmOut.push({ c: it.c, n: it.n.trim(), u: it.u.trim(), p: it.p, l: lOut });
        }
      }

      if (cpIsArr && cpRaw.length <= 1000) {
        for (let i = 0; i < cpRaw.length; i++) {
          const it = cpRaw[i];
          if (!it || typeof it !== 'object' || Array.isArray(it)) { them(`Cấp phối mục ${i + 1} không hợp lệ.`); continue; }
          const cOk = typeof it.c === 'string' && /^[A-Z]\d{4}$/.test(it.c);
          if (!cOk) them(`Cấp phối mục ${i + 1} có mã không đúng dạng X1234.`);
          else if (seen.has(it.c)) them(`Mã cấp phối ${it.c} bị lặp trong gói.`);
          else seen.add(it.c);

          if (!chu(it.n, 300)) them(`Cấp phối mục ${i + 1} thiếu hoặc sai tên.`);
          if (!trangHopLe(it.p)) them(`Cấp phối mục ${i + 1} có số trang không hợp lệ.`);

          const lOut = [];
          if (!Array.isArray(it.l) || it.l.length < 1 || it.l.length > 12) {
            them(`Cấp phối mục ${i + 1} phải có từ 1 đến 12 dòng thành phần.`);
          } else {
            for (let j = 0; j < it.l.length; j++) {
              const r = it.l[j];
              if (!Array.isArray(r) || r.length !== 3) { them(`Cấp phối mục ${i + 1}, dòng ${j + 1} phải gồm 3 phần tử.`); continue; }
              if (!chu(r[0], 200) || r[0].includes('|')) them(`Cấp phối mục ${i + 1}, dòng ${j + 1} có tên không hợp lệ.`);
              if (!chu(r[1], 20) || r[1].includes('|')) them(`Cấp phối mục ${i + 1}, dòng ${j + 1} có đơn vị không hợp lệ.`);
              if (!soHopLe(r[2])) them(`Cấp phối mục ${i + 1}, dòng ${j + 1} có trị số không hợp lệ.`);
              if (loi.length === 0) lOut.push([r[0].trim(), r[1].trim(), r[2]]);
            }
          }

          let da = undefined, sut = undefined, pg = undefined;
          if (it.d !== undefined && it.d !== null) {
            if (!soHopLe(it.d)) them(`Cấp phối mục ${i + 1} có cỡ đá không hợp lệ.`);
            else da = it.d;
          }
          if (it.s !== undefined && it.s !== null && it.s !== '') {
            if (!chu(it.s, 40)) them(`Cấp phối mục ${i + 1} có độ sụt không hợp lệ.`);
            else sut = it.s.trim();
          }
          if (it.pg !== undefined && it.pg !== null && it.pg !== '') {
            if (!chu(it.pg, 40)) them(`Cấp phối mục ${i + 1} có phụ gia không hợp lệ.`);
            else pg = it.pg.trim();
          }

          if (loi.length === 0) {
            const o = { c: it.c, n: it.n.trim(), p: it.p, l: lOut };
            if (da !== undefined) o.d = da;
            if (sut !== undefined) o.s = sut;
            if (pg !== undefined) o.pg = pg;
            cpOut.push(o);
          }
        }
      }

      if (loi.length) return { ok: false, loi };

      const d = {
        loai: 'goi-van-ban',
        phien_ban: 1,
        ma: x.ma,
        vb: x.vb.trim(),
        ten: x.ten.trim(),
        hieu_luc: x.hieu_luc,
        lap_ngay: x.lap_ngay,
        sua_cho: x.sua_cho,
        dinh_muc: dmOut,
        cap_phoi: cpOut
      };
      if (ngayKy) d.ngay_ky = ngayKy;
      if (nguon) d.nguon = nguon;
      if (nguoiLap) d.nguoi_lap = nguoiLap;
      if (chuyenTiep) d.chuyen_tiep = chuyenTiep;
      if (ghiChu.length) d.ghi_chu = ghiChu;
      return { ok: true, loi: [], d };
    } catch {
      return { ok: false, loi: ['Không đọc được nội dung tệp gói văn bản.'] };
    }
  }

  const cmpRow = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[3] - b[3]);
  const trungTap = (A, B) => {
    if (A.length !== B.length) return false;
    const x = A.slice().sort(cmpRow), y = B.slice().sort(cmpRow);
    for (let i = 0; i < x.length; i++) {
      if (x[i][0] !== y[i][0] || x[i][1] !== y[i][1] || x[i][2] !== y[i][2] || Math.abs(x[i][3] - y[i][3]) > 1e-12) return false;
    }
    return true;
  };

  function soSanh(d, K) {
    if (!d || !K || !K.I || !K.V || !K.S) return { moi: 0, doi: 0, giu: 0, cpMoi: 0, cpTrung: 0, ds: [] };
    const map38 = new Map();
    for (const [c, , u, l, v] of K.I) {
      let co38 = false;
      for (let z = 0; z < v.length; z += 2) {
        if (K.V[v[z]] && /38\/2026/.test(K.V[v[z]].vb)) { co38 = true; break; }
      }
      if (!co38) continue;
      const L = [];
      for (let z = 0; z < l.length; z += 2) L.push([...K.S[l[z]].split('|'), l[z + 1]]);
      if (!map38.has(c)) map38.set(c, []);
      map38.get(c).push({ u: K.S[u], l: L });
    }

    let moi = 0, doi = 0, giu = 0, cpMoi = 0, cpTrung = 0;
    const ds = [];
    for (const it of d.dinh_muc || []) {
      const cuList = map38.get(it.c);
      if (!cuList || !cuList.length) {
        moi++;
        ds.push({ c: it.c, n: it.n, tt: 'moi', cu: null, moi: it.l.map(r => r.slice()) });
      } else if (cuList.some(e => e.u === it.u && trungTap(e.l, it.l))) {
        giu++;
      } else {
        doi++;
        ds.push({ c: it.c, n: it.n, tt: 'doi', cu: cuList[0].l.map(r => r.slice()), moi: it.l.map(r => r.slice()) });
      }
    }
    ds.sort((a, b) => (a.c < b.c ? -1 : a.c > b.c ? 1 : 0));

    const cpSet = new Set((K.CP || []).map(x => x.c));
    for (const it of d.cap_phoi || []) {
      if (cpSet.has(it.c)) cpTrung++;
      else cpMoi++;
    }
    return { moi, doi, giu, cpMoi, cpTrung, ds };
  }

  function ap(K, ds) {
    if (!K || !Array.isArray(ds) || !ds.length) return K;
    const V = K.V.map(x => ({ ...x }));
    const S = K.S.slice();
    const sMap = new Map();
    for (let i = 0; i < S.length; i++) sMap.set(S[i], i);
    const addS = str => {
      const q = sMap.get(str);
      if (q !== undefined) return q;
      const idx = S.length;
      S.push(str);
      sMap.set(str, idx);
      return idx;
    };

    let I = K.I.map(([c, n, u, l, v]) => [c, n, u, l.slice(), v.slice()]);
    const CP = (K.CP || []).map(x => ({ ...x, l: x.l.map(r => r.slice()), p: x.p.slice() }));
    let M85 = (K.M85 || []).slice();
    const SD = (K.SD || []).slice();
    const _vb = [];

    for (const pkg of ds) {
      const vi = V.length;
      V.push({ vb: `${pkg.sua_cho} sửa đổi theo ${pkg.vb}`, hl: pkg.hieu_luc, het: '', goi: pkg.ma });

      const dm = pkg.dinh_muc || [];
      if (dm.length) {
        const codes = new Set(dm.map(x => x.c));
        const I2 = [];
        for (const [c, n, u, l, v] of I) {
          if (!codes.has(c)) { I2.push([c, n, u, l, v]); continue; }
          const nv = [];
          for (let z = 0; z < v.length; z += 2) {
            if (!/38\/2026/.test(V[v[z]].vb)) nv.push(v[z], v[z + 1]);
          }
          if (nv.length) I2.push([c, n, u, l, nv]);
        }
        I = I2;
        for (const it of dm) {
          const ni = addS(it.n), ui = addS(it.u), li = [];
          for (const [k, ten, dv, so] of it.l) li.push(addS(`${k}|${ten}|${dv}`), so);
          I.push([it.c, ni, ui, li, [vi, it.p]]);
        }
        M85 = M85.filter(c => !codes.has(c));
      }

      for (const cp of pkg.cap_phoi || []) {
        const o = { c: cp.c, n: cp.n, l: cp.l.map(r => r.slice()), p: [cp.p, cp.p] };
        if (cp.d !== undefined) o.d = cp.d;
        if (cp.s !== undefined) o.s = cp.s;
        if (cp.pg !== undefined) o.pg = cp.pg;
        const idx = CP.findIndex(x => x.c === cp.c);
        if (idx >= 0) CP[idx] = o;
        else CP.push(o);
      }

      _vb.push(pkg.ma);
    }

    return { M85, SD, V, S, I, CP, _vb };
  }

  let dangDung = [];
  const gocByRoot = new WeakMap();
  const sigByRoot = new WeakMap();

  function dat(ds) {
    dangDung = [];
    if (Array.isArray(ds)) {
      const seen = new Set();
      for (const x of ds) {
        const kq = kiem(x, '9999-12-31');
        if (kq.ok && !seen.has(kq.d.ma)) {
          seen.add(kq.d.ma);
          dangDung.push(kq.d);
        }
      }
    }
    return dangDung.map(x => x.ma);
  }

  function kho(r) {
    r = r || root;
    if (!r || !r.KHODM) return null;
    if (!r.KHODM._vb) gocByRoot.set(r, r.KHODM);
    const goc = gocByRoot.get(r) || r.KHODM;
    const cur = Array.isArray(r.KHODM._vb) ? r.KHODM._vb : [];
    const want = dangDung.map(x => x.ma);
    const sig = JSON.stringify(dangDung);
    const sameMa = cur.length === want.length && cur.every((m, i) => m === want[i]);
    const same = want.length === 0 ? !r.KHODM._vb : (sameMa && sigByRoot.get(r) === sig);
    if (!same) {
      if (!want.length) {
        r.KHODM = goc;
        sigByRoot.delete(r);
      } else {
        r.KHODM = ap(goc, dangDung);
        sigByRoot.set(r, sig);
      }
    }
    return r.KHODM;
  }

  function ds(goi, hom) {
    const today = ngayHopLe(hom) ? hom : homNay();
    const out = DS.map(x => ({ ...x, loai: 'kem' }));
    if (Array.isArray(goi)) {
      for (const g of goi) {
        if (!g || !g.d || !g.d.ma) continue;
        const d = g.d;
        const nDm = (d.dinh_muc || []).length, nCp = (d.cap_phoi || []).length;
        const row = {
          loai: 'nap',
          ma: d.ma,
          vb: d.vb,
          nd: d.ten,
          hl: d.hieu_luc || '',
          het: '',
          luc: g.luc || '',
          tien: 'uoc',
          dung: `Bổ sung, sửa đổi Thông tư 38/2026: ${nDm} mã định mức, ${nCp} mã cấp phối`
        };
        const idx = out.findIndex(x => x.ma === row.ma);
        if (idx >= 0) out[idx] = row;
        else out.push(row);
      }
    }
    for (const x of out) {
      if (x.thieu) x.tt = 'Chưa nạp số';
      else if (x.thay) x.tt = 'Lạc hậu';
      else if (x.het && x.het <= today) x.tt = 'Hết hiệu lực';
      else if (x.hl && x.hl > today) x.tt = 'Chưa có hiệu lực';
      else x.tt = 'Hiện hành';
    }
    out.sort((a, b) => {
      if (!a.hl && !b.hl) return 0;
      if (!a.hl) return 1;
      if (!b.hl) return -1;
      return a.hl > b.hl ? -1 : a.hl < b.hl ? 1 : 0;
    });
    return out;
  }

  root.VanBan = { DS, kiem, soSanh, ap, dat, kho, ds };
  if (typeof module !== 'undefined') module.exports = root.VanBan;
})(typeof self !== 'undefined' ? self : globalThis);

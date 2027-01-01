/* CĂN CỨ THỊ TRƯỜNG: kịch bản giá 12 tháng tới và các ý kiến đề xuất có dẫn nguồn.
   Mỗi mức phải ghi rõ n = nguồn (mã trong NGUON) hoặc s = suy luận. Không đổi số nào của dự toán, không vào 3 sheet xuất ra.
   Bộ kèm sẵn giữ nguyên khi chưa nạp tệp. Có thể nạp bộ căn cứ JSON, xuất lại hoặc khôi phục bộ kèm sẵn. */
(function (root) {
  'use strict';
  const NAY = 90.61, dau = v => (v / NAY - 1) * 100;
  const LAP = 'Cao: lặp lại mức tăng quý II/2026 ở TP.HCM.';
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = v => v != null && typeof v === 'object' && !Array.isArray(v);

  const GOC = {
    ky: '12/2026',
    ngay: '2026-12-23',
    han: 35,
    lech: [38, 63],
    /* mã: [đơn vị công bố, nội dung dùng, ngày, đường dẫn] */
    nguon: {
      bxd: ['Bộ Xây dựng, qua TTXVN', 'Dự báo cuối năm 2026: xi măng tăng 1–3%, cát và đá 3–8%, nhựa đường 3–7%', '10/11/2026', 'https://www.vietnamplus.vn/gia-cac-loai-vat-lieu-xay-dung-van-neo-cao-du-bao-tiep-tuc-tang-post1147414.vnp'],
      hcm: ['Sở Xây dựng TP.HCM, Quyết định 2656', 'Chỉ số giá quý II/2026 so với năm 2025: cát 111,14; đá 119,36; thép 112,24; xi măng 103,63; nhựa đường 124,47; bê tông nhựa 119,59; vật tư san lấp 118,01; ống cống 124,84; cọc 125,64; nhân công 100,56', '27/8/2026', 'https://cdn.thuvienphapluat.vn/uploads/tintuc/2026/09/03/Chi-so-gia-xay-dung-TPHCM.pdf'],
      qg: ['Bộ Xây dựng, Quyết định 2121', 'Chỉ số giá xây dựng cả nước năm 2026 so với 2025: chung 109,25; đường bê tông nhựa 118; cầu đường bộ 107,98', '14/12/2026', 'https://doanhnghieptiepthi.vn/chi-so-gia-xay-dung-nam-2026-tang-925-161261215220944958.htm'],
      wb: ['Ngân hàng Thế giới', 'Dầu Brent bình quân 2027 là 79 USD, kịch bản cao 105 USD; quặng sắt từ 98 xuống 95 USD', '10/2026', 'https://documents1.worldbank.org/curated/en/099741210282619392/pdf/IDU-e91881a0-52ca-4623-a28d-63c23120bfcf.pdf'],
      eia: ['Cơ quan Thông tin Năng lượng Hoa Kỳ', 'Dầu Brent bình quân 2027 là 85 USD, quý IV/2027 còn 77 USD', '08/12/2026', 'https://www.eia.gov/outlooks/steo/report/global_oil.php'],
      dau: ['Thương trường', 'Dầu Brent 90,61 USD một thùng', '22/12/2026', 'https://thuongtruong.com.vn/news/gia-xang-dau-hom-nay-2212-dau-brent-vuot-moc-90-usdthung-173537.html'],
      luong: ['Nghị định 399/2026', 'Lương tối thiểu từ 01/01/2027: vùng I 5,70 triệu, tăng 7,3% so với 5,31 triệu', '11/2026', 'https://congbaocdn.chinhphu.vn/180507251028987904/2026/11/11/470908-1794216502_v1_1794359009_signed.pdf'],
      cong: ['Báo Xây dựng', 'Nhà thầu Phương Thành đã tăng lương khoảng 20% so với 2025; CC1 cho biết chi phí huy động có thể tới 600.000–950.000 đồng một ngày, giá công bố 282.000–376.000', '14/11/2026', 'https://baoxaydung.vn/go-nut-that-don-gia-nhan-cong-de-cong-truong-tang-toc-19226111416372711.htm'],
      thue: ['Thanh Niên', 'TP.HCM thuê lao động phổ thông 380.000–450.000 đồng một ngày, cao hơn đơn giá dự toán 38–63%. Đơn giá mới áp dụng từ đầu 2027', '17/12/2026', 'https://thanhnien.vn/khoc-liet-cuoc-dua-gianh-lao-dong-tren-cac-cong-truong-185261216220822013.htm'],
      hhv: ['Thời báo Tài chính Việt Nam', 'HHV (Đèo Cả): biên gộp xây lắp quý III/2026 tăng từ 5,8% lên 12,3%, chuyên gia Vikki cho rằng một phần nhờ khóa giá nguyên vật liệu 6 tháng đến 1 năm. Sông Đà 10 giảm từ 10,9% xuống 4,5%, phần giao đơn vị ngoài làm chỉ còn 0,5–1,5%', '23/11/2026', 'https://thoibaotaichinhvietnam.vn/doanh-nghiep-xay-lap-truoc-bai-toan-giu-bien-loi-nhuan-207421-207421.html'],
      ctd: ['Coteccons, báo cáo thường niên 2026, trang 145', 'Ký thỏa thuận khung để khóa giá, giữ ít nhất hai nguồn cung trọng yếu, thử kịch bản cao trước khi dự thầu, dự báo chi phí khi hoàn thành', '10/2026', 'https://www.coteccons.vn/media/gesc2gtu/chuong-iv-bctn-coteccons-fy2026.pdf'],
      c4g: ['Thương trường', 'Biên gộp quý III: CIENCO4 từ 15,1% xuống 9,8%, Vinaconex từ 13,8% xuống 13,3%. Tiền bù giá có thể về chậm 1–3 quý', '08/12/2026', 'https://thuongtruong.com.vn/news/dau-tu-cong-tang-toc-nha-thau-ha-tang-doi-mat-ap-luc-chi-phi-172924.html'],
      vinci: ['VINCI, báo cáo thường niên 2022', 'Không ký hợp đồng trung và dài hạn thiếu điều khoản điều chỉnh giá, trừ trường hợp riêng', '2022', 'https://www.vinci.com/publi/vinci/a11y/2022/vinci-urd/article/307/'],
      nd349: ['Nghị định 349/2026/NĐ-CP, Điều 17', 'Chủ đầu tư quy định tỷ lệ tối đa giao thầu phụ trong hồ sơ mời thầu của từng gói. Hợp đồng mua vật tư, thuê thiết bị, thuê nhân sự không tính vào giá trị thầu phụ', '09/9/2026', 'https://thuvienphapluat.vn/phap-luat-doanh-nghiep/bai-viet/quy-dinh-ty-le-nha-thau-phu-2026-theo-nghi-dinh-3492026nd-cp-23301.html'],
      ldt: ['Luật Đấu thầu hợp nhất 74/VBHN-VPQH', 'Giao vượt giá trị tối đa cho thầu phụ, hoặc ngoài phạm vi đã đề xuất mà không được chấp thuận, là chuyển nhượng thầu, bị cấm', '2026', 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/74-vbhn-vpqh.pdf'],
      tt36: ['Thông tư 36/2026/TT-BXD', 'Dự phòng trượt giá tính theo chỉ số giá bình quân ít nhất 3 năm và phải xét xu hướng giá trong nước, quốc tế', '26/6/2026', 'https://cdn.thuvienphapluat.vn/uploads/khoinghiep/2026/06/29/Ph%E1%BB%A5-l%E1%BB%A5c-Th%C3%B4ng-t%C6%B0-36-2026-TT-BXD.pdf']
    },
    /* mã: [tên, thấp, giữa, cao, cách lấy số, nguồn, hạn rà riêng?, lý do?]. Đơn vị % so với giá hiện nay, cho 12 tháng tới */
    muc: {
      cat: ['Cát', 0, 5.5, 11.1, `Giữa: điểm giữa dự báo 3–8%. ${LAP} Thấp: giá đứng, là suy luận.`, ['bxd', 'hcm']],
      da: ['Đá, cấp phối', 0, 5.5, 19.4, `Giữa: điểm giữa dự báo 3–8%. ${LAP} Thấp: giá đứng, là suy luận.`, ['bxd', 'hcm']],
      dat: ['Đất đắp', 0, 5.5, 18, `Chưa có dự báo riêng cho đất, mức giữa lấy theo cát, đá là suy luận. ${LAP}`, ['bxd', 'hcm']],
      thep: ['Thép tròn, neo', -3.1, 4.6, 12.2, `Thấp: theo quặng sắt 2027. ${LAP} Giữa: trung bình hai mức, là suy luận.`, ['wb', 'hcm']],
      thepk: ['Thép khác: lưới, hình, cáp', 0, 4.6, 12.2, `Chưa có chỉ số giá riêng, lấy theo thép xây dựng. ${LAP} Thấp: giá đứng, là suy luận.`, ['hcm']],
      ximang: ['Xi măng', 0, 2, 3.6, `Giữa: điểm giữa dự báo 1–3%. ${LAP} Thấp: giá đứng, là suy luận.`, ['bxd', 'hcm']],
      vua: ['Vữa, bê tông', 0, 3, 8, 'Suy từ cát, đá, xi măng, chưa có dự báo riêng.', ['bxd']],
      nhutuong: ['Nhũ tương, nhựa đường', dau(79), 0, 24.5, `Thấp: theo dầu 79 USD. Giữa: Bộ dự báo tăng 3–7% nhưng dầu đã hạ sau đó, nên để giá đứng, là suy luận. ${LAP}`, ['wb', 'bxd', 'hcm']],
      btn: ['Bê tông nhựa', dau(79) * 0.7, 1.7, 19.6, `Thấp và giữa: ghép 70% nhựa, 30% đá, tỷ lệ này là suy luận. ${LAP}`, ['wb', 'bxd', 'hcm']],
      duc: ['Cống, cọc, cấu kiện đúc sẵn', 0, 5.5, 25, `Giữa lấy theo cát, đá là suy luận. ${LAP}`, ['bxd', 'hcm']],
      khac: ['Vật liệu khác', 0, 4.6, 9.3, 'Cao: lặp lại chỉ số giá xây dựng chung năm 2026. Giữa: một nửa, là suy luận.', ['qg']],
      nc: ['Nhân công, thợ máy', 7.3, 13.7, 20, 'Thấp: theo lương tối thiểu vùng I. Cao: mức một nhà thầu lớn đã tăng. Giữa: trung bình hai mức, là suy luận.', ['luong', 'cong'], '2027-01-01', 'Lương tối thiểu vùng và đơn giá nhân công mới có hiệu lực từ 01/01/2027'],
      nl: ['Dầu, xăng, điện', dau(79), dau(82), dau(105), 'Theo dầu Brent 2027 so với 90,61 USD hiện nay: 79 USD, trung bình hai dự báo là 82, kịch bản cao 105. Giả định giá trong nước đổi cùng tỷ lệ.', ['wb', 'eia', 'dau']]
    }
  };
  const MA = Object.keys(GOC.muc);
  let cur = GOC, napNgay = null;

  const parseYMD = s => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt : null;
  };
  const toYMD = hom => {
    if (typeof hom === 'string' && parseYMD(hom)) return hom;
    const d = hom instanceof Date ? hom : (typeof hom === 'number' ? new Date(hom) : new Date());
    const t = isNaN(d.getTime()) ? new Date() : d;
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  };
  const diffDays = (a, b) => Math.round((parseYMD(a) - parseYMD(b)) / 864e5);
  const addDays = (s, n) => { const dt = parseYMD(s); dt.setUTCDate(dt.getUTCDate() + n); return dt.toISOString().slice(0, 10); };

  const DUC = /\b(ong )?cong\b|\bcoc\b|\bcu\b|\bdam\b|cau kien|duc san/, bo = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const loai = (g, name) => has(GOC.muc, g) && g !== 'khac' ? g : DUC.test(bo(name)) ? 'duc' : 'khac';

  const docSua = x => {
    if (typeof x === 'number' && Number.isFinite(x)) return { g: x };
    if (isObj(x)) {
      const o = {};
      if (typeof x.t === 'number' && Number.isFinite(x.t)) o.t = x.t;
      if (typeof x.g === 'number' && Number.isFinite(x.g)) o.g = x.g;
      if (typeof x.c === 'number' && Number.isFinite(x.c)) o.c = x.c;
      if (typeof x.n === 'string' && x.n) o.n = x.n;
      if (typeof x.d === 'string' && x.d) o.d = x.d;
      return o;
    }
    return null;
  };
  const muc = sua => Object.fromEntries(MA.map(c => {
    const m = cur.muc[c], s = sua && has(sua, c) ? docSua(sua[c]) : null;
    if (!s) return [c, [m[1], m[2], m[3]]];
    const g = s.g != null ? s.g : m[2];
    return [c, [Math.min(s.t != null ? s.t : m[1], g), g, Math.max(s.c != null ? s.c : m[3], g)]];
  }));

  function kiem(x, hom) {
    const loi = [], err = s => { if (loi.length < 12) loi.push(s); };
    if (!isObj(x)) return { ok: false, loi: ['Nội dung tệp không phải đối tượng JSON hợp lệ.'], d: null };
    const homYMD = toYMD(hom);
    const chkStr = (v, max, nhan) => {
      if (typeof v !== 'string') { err(`${nhan} phải là chuỗi chữ.`); return null; }
      if (/[<>]/.test(v)) { err(`${nhan} không được chứa ký tự < hoặc >.`); return null; }
      const s = v.trim();
      if (!s) { err(`${nhan} không được để trống.`); return null; }
      if (s.length > max) { err(`${nhan} vượt quá ${max} ký tự.`); return null; }
      return s;
    };
    if (x.loai !== 'can-cu-du-bao-gia') err('Tệp không phải loại căn cứ dự báo giá.');
    const ky = chkStr(x.ky, 30, 'Tên kỳ');
    let ngay = null;
    if (typeof x.ngay !== 'string' || !parseYMD(x.ngay)) err('Ngày lấy số liệu không hợp lệ (cần dạng YYYY-MM-DD có thật).');
    else if (x.ngay > homYMD) err('Ngày lấy số liệu không được sau ngày hôm nay.');
    else ngay = x.ngay;

    let han = GOC.han;
    if (x.han !== undefined) {
      if (typeof x.han !== 'number' || !Number.isInteger(x.han) || x.han < 7 || x.han > 366) err('Hạn rà chung phải là số nguyên từ 7 đến 366 ngày.');
      else han = x.han;
    }
    let lech = [...GOC.lech];
    if (x.lech !== undefined) {
      if (!Array.isArray(x.lech) || x.lech.length !== 2 || typeof x.lech[0] !== 'number' || typeof x.lech[1] !== 'number' || !Number.isFinite(x.lech[0]) || !Number.isFinite(x.lech[1]) || x.lech[0] < 0 || x.lech[0] > x.lech[1] || x.lech[1] > 300) {
        err('Mức lệch nhân công phải gồm hai số từ 0 đến 300, số đầu không lớn hơn số sau.');
      } else lech = [x.lech[0], x.lech[1]];
    }

    const nguon = {};
    for (const [k, n] of Object.entries(GOC.nguon)) nguon[k] = [...n];
    if (x.nguon !== undefined) {
      if (!isObj(x.nguon)) err('Danh mục nguồn phải là đối tượng.');
      else {
        const CAM = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
        for (const k of Object.keys(x.nguon)) {
          if (!/^[a-z][a-z0-9]{0,19}$/.test(k) || CAM.has(k)) { err(`Mã nguồn "${k}" không hợp lệ.`); continue; }
          const v = x.nguon[k];
          if (!isObj(v)) { err(`Thông tin nguồn "${k}" không hợp lệ.`); continue; }
          const ten = chkStr(v.ten, 120, `Tên nguồn "${k}"`);
          const nd = chkStr(v.nd, 600, `Nội dung nguồn "${k}"`);
          const ngN = chkStr(v.ngay, 20, `Ngày nguồn "${k}"`);
          let url = null;
          if (typeof v.url !== 'string' || v.url.length > 500 || !/^https:\/\/[^\s"'<>`\\]+$/.test(v.url)) err(`Đường dẫn của nguồn "${k}" phải bắt đầu bằng https:// và hợp lệ.`);
          else url = v.url;
          if (ten && nd && ngN && url) nguon[k] = [ten, nd, ngN, url];
        }
      }
    }

    const mucGop = {};
    for (const c of MA) {
      const m = GOC.muc[c];
      mucGop[c] = m.length > 6 ? [m[0], m[1], m[2], m[3], m[4], [...m[5]], m[6], m[7]] : [m[0], m[1], m[2], m[3], m[4], [...m[5]]];
    }
    let co = 0;
    if (!isObj(x.muc)) err('Thiếu danh mục mức trượt giá (muc).');
    else {
      const keys = Object.keys(x.muc);
      if (!keys.length) err('Tệp phải có ít nhất một nhóm chi phí trong muc.');
      for (const c of keys) {
        if (!has(GOC.muc, c)) { err(`Nhóm chi phí "${c}" không có trong app.`); continue; }
        const v = x.muc[c];
        if (!isObj(v)) { err(`Dữ liệu nhóm "${c}" không hợp lệ.`); continue; }
        const okSo = n => typeof n === 'number' && Number.isFinite(n) && n >= -50 && n <= 100;
        if (!okSo(v.thap) || !okSo(v.giua) || !okSo(v.cao)) err(`Ba mức thấp, giữa, cao của nhóm "${c}" phải là số từ −50 đến 100.`);
        else if (v.thap > v.giua || v.giua > v.cao) err(`Nhóm "${c}" phải thỏa thấp ≤ giữa ≤ cao.`);
        const cach = chkStr(v.cach, 500, `Cách lấy số của nhóm "${c}"`);
        let dsNg = null;
        if (!Array.isArray(v.nguon) || !v.nguon.length) err(`Nhóm "${c}" phải có ít nhất một mã nguồn.`);
        else {
          let tot = true;
          for (const m of v.nguon) {
            if (typeof m !== 'string' || !has(nguon, m)) { err(`Nhóm "${c}" dùng mã nguồn không có trong danh mục: "${String(m)}".`); tot = false; }
          }
          if (tot) dsNg = [...v.nguon];
        }
        let hanR = null, lyDo = null;
        if (v.han !== undefined) {
          if (typeof v.han !== 'string' || !parseYMD(v.han)) err(`Hạn rà riêng của nhóm "${c}" không hợp lệ (dạng YYYY-MM-DD).`);
          else hanR = v.han;
          lyDo = chkStr(v.lyDo, 200, `Lý do rà riêng của nhóm "${c}"`);
        } else if (v.lyDo !== undefined) {
          chkStr(v.lyDo, 200, `Lý do rà riêng của nhóm "${c}"`);
        }
        if (cach && dsNg) {
          const dong = [GOC.muc[c][0], v.thap, v.giua, v.cao, cach, dsNg];
          if (hanR && lyDo) dong.push(hanR, lyDo);
          mucGop[c] = dong;
          co++;
        }
      }
    }
    if (loi.length) return { ok: false, loi, d: null };
    return { ok: true, loi: [], d: { ky, ngay, han, lech, nguon, muc: mucGop, co } };
  }

  function nap(x, luc, hom) {
    const q = kiem(x, hom);
    if (!q.ok) return false;
    cur = q.d;
    napNgay = parseYMD(luc) ? luc : toYMD(hom);
    return true;
  }
  function goc() { cur = GOC; napNgay = null; }

  function xuat() {
    const nguon = {}, mucOut = {};
    for (const [k, n] of Object.entries(cur.nguon)) nguon[k] = { ten: n[0], nd: n[1], ngay: n[2], url: n[3] };
    for (const c of MA) {
      const m = cur.muc[c], o = { thap: m[1], giua: m[2], cao: m[3], cach: m[4], nguon: [...m[5]] };
      if (m[6]) { o.han = m[6]; o.lyDo = m[7]; }
      mucOut[c] = o;
    }
    return { loai: 'can-cu-du-bao-gia', ky: cur.ky, ngay: cur.ngay, han: cur.han, lech: [...cur.lech], nguon, muc: mucOut };
  }

  function tinhTrang(hom) {
    const homYMD = toYMD(hom), cu = diffDays(homYMD, cur.ngay), conLai = cur.han - cu, hanNgay = addDays(cur.ngay, cur.han);
    return { ky: cur.ky, ngay: cur.ngay, han: cur.han, cu, conLai, hanNgay, qua: cu > cur.han, nap: napNgay };
  }

  /* Chi phí trực tiếp theo nhóm. Phần khấu hao, sửa chữa máy để riêng vì chưa có nguồn dự báo */
  function chiPhi(r) { const C = {}, add = (c, v) => { if (v > 0) C[c] = (C[c] || 0) + v; }; for (const m of r.mats) if (m.k === 'VL') add(loai(m.group, m.name), m.cost);
    add('nc', (r.tot.c_NC || 0) + (r.tot.c_TM || 0)); add('nl', r.tot.c_NL || 0); const s = Object.values(C).reduce((a, b) => a + b, 0); return { C, con: Math.max(0, (r.tot.direct || 0) - s) }; }
  function soSanh(d, r) {
    const C = r ? chiPhi(r).C : {};
    return MA.map(c => {
      const a = cur.muc[c], b = d.muc[c], cu = [a[1], a[2], a[3]], moi = [b[1], b[2], b[3]], v = C[c] || 0, chenh = v * (moi[1] - cu[1]) / 100;
      const doi = cu[0] !== moi[0] || cu[1] !== moi[1] || cu[2] !== moi[2] || a[4] !== b[4] || a[5].length !== b[5].length || a[5].some((x, i) => x !== b[5][i]);
      return { c, ten: a[0], cu, moi, v, chenh, doi };
    });
  }
  /* Phần công ty tự mua, tự trả theo cách giao: tự thi công chịu hết, giao từng phần chịu vật tư chính, giao cả gói thì thầu phụ chịu nếu ký giá cố định */
  function ganh(r, k) { const C = {}, add = (c, v) => { if (v > 0) C[c] = (C[c] || 0) + v; }, M = r.mats.filter(m => m.k === 'M').reduce((s, m) => s + m.cost, 0) || 1, tm = (r.tot.c_TM || 0) / M, nl = (r.tot.c_NL || 0) / M;
    for (const g of k.list) { if (g.way === 'gia' || g.way === 'goi') continue; const main = g.way === 'phan' ? new Set(g.mats.map(m => m[0])) : null;
      for (const n of g.items) { const i = r.items[n], b = i.b >= 0 ? r.blocks[i.b] : null; if (b) for (const l of b.lines) { const v = (l.cost || 0) * i.kl * (g.sh || 1); if (l.k === 'VL') { if (!main || main.has(l.name)) add(loai(l.grp || l.g0, l.name), v); } else if (main) continue; else if (l.k === 'NC') add('nc', v); else { add('nc', v * tm); add('nl', v * nl); } } } }
    return C; }
  /* Tiền vật tư nằm ở dòng nghi sai: chưa nên chốt mua cho tới khi xác nhận */
  function nghi(r, k) { const C = {}; for (const g of k.list) if (g.bad) for (const n of g.items) { const i = r.items[n], b = i.b >= 0 ? r.blocks[i.b] : null; if (b) for (const l of b.lines) if (l.k === 'VL') { const c = loai(l.grp || l.g0, l.name); C[c] = (C[c] || 0) + (l.cost || 0) * i.kl * (g.sh || 1); } } return C; }
  const thuong = s => s[0].toLowerCase() + s.slice(1);
  const nhan = (C, U, n) => Object.entries(C).reduce((s, [c, v]) => s + v * U[c][n] / 100, 0);
  const fmtL = v => String(v).replace('.', ',');

  function run(r, k, sua, hom) {
    const tt = tinhTrang(hom), homYMD = toYMD(hom), U = muc(sua), { C, con } = chiPhi(r), CT = ganh(r, k), NG = nghi(r, k);
    const dong = Object.entries(C).map(([c, v]) => {
      const m = cur.muc[c], s = sua && has(sua, c) ? docSua(sua[c]) : null, suaM = [!!(s && s.t != null), !!(s && s.g != null), !!(s && s.c != null)];
      return { c, ten: m[0], v, u: U[c], t: U[c].map(p => v * p / 100), cach: m[4], ng: m[5], nghi: NG[c] || 0, sua: suaM[0] || suaM[1] || suaM[2], suaM, ghi: s && s.n ? s.n : '', qua: !!(m[6] && homYMD >= m[6]), lyDo: m[7] || '' };
    }).sort((a, b) => b.t[2] - a.t[2]);
    const T = [0, 1, 2].map(n => nhan(C, U, n)), O = [0, 1, 2].map(n => nhan(CT, U, n)), nc = C.nc || 0, ncR = r.tot.c_NC || 0, [l1, l2] = cur.lech;
    const y = [], ty = v => ({ v }), add = (h, p, ng, v) => y.push({ h, p, ng, v }), vl = dong.filter(d => d.c !== 'nc' && d.c !== 'nl' && d.t[2] > 0 && d.nghi < d.v / 2).map(d => { if (d.c !== 'khac') return d; const m = r.mats.filter(m => m.k === 'VL' && loai(m.group, m.name) === 'khac').sort((p, q) => q.cost - p.cost)[0]; return { ...d, ten: m.name, t: d.u.map(p => m.cost * p / 100) }; }).sort((p, q) => q.t[2] - p.t[2]), sai = dong.filter(d => d.nghi >= d.v / 2 && d.t[2] > 0), a = vl[0], b = vl[1];
    if (sai.length) add(`Chưa chốt mua ${sai.map(d => thuong(d.ten)).join(', ')}`, ['Có ', ty(sai.reduce((s, d) => s + d.nghi, 0)), ' nằm ở các dòng nghi dùng sai vật tư. Xác nhận ở Rà soát dự toán trước, vì mức tăng giá ở trên đang tính cả phần này.'], []);
    if (a) add(`Khóa giá ${thuong(a.ten)}${b && b.t[2] > a.t[2] * 0.4 ? ' và ' + thuong(b.ten) : ''} trước`, ['Ký thỏa thuận khung 6 tháng đến 1 năm và giữ ít nhất hai nguồn cung. Riêng phần này có thể tăng thêm tới ', ty(a.t[2] + (b && b.t[2] > a.t[2] * 0.4 ? b.t[2] : 0)), '.'], ['hhv', 'ctd']);
    if (ncR > 0) add('Hỏi giá khoán nhân công trước khi chốt phần tự thi công', [`Giá thuê lao động phổ thông ở TP.HCM đang cao hơn đơn giá dự toán ${fmtL(l1)}–${fmtL(l2)}%. Nếu cả công trình lệch như vậy thì thiếu `, ty(ncR * l1 / 100), ' đến ', ty(ncR * l2 / 100), '. Đây là phần lệch ngay bây giờ, chưa cộng vào dự báo ở trên. Vùng khác và thợ tay nghề cao cần hỏi giá riêng.'], ['thue', 'cong']);
    if (T[2] > 0) add('Chỉ nhận hợp đồng giá cố định khi đã tính đủ mức cao', ['Ở kịch bản cao, chi phí tăng ', ty(T[2]), k.cushion > 0 ? `, bằng ${Math.round(T[2] / k.cushion * 100)}% phần chênh giữa giá trước thuế và chi phí trực tiếp.` : '.', ' Nếu còn đàm phán được thì đưa điều khoản điều chỉnh giá vào hợp đồng.'], ['vinci', 'ctd']);
    if (T[1] > 0) add('Để riêng khoản dự phòng trượt giá', ['Đặt ', ty(T[1]), ' theo mức giữa, chuẩn bị nguồn tới ', ty(T[2]), '. Phần công ty tự chịu ở mức giữa đã nằm trong chi phí dự kiến, đừng cộng hai lần. Tiền bù giá có thể về chậm 1–3 quý nên phải có tiền ứng trước. Đây là mức để công ty tự cân đối, không thay cách tính dự phòng theo Thông tư 36.'], ['c4g', 'tt36']);
    const giao = k.T.gia + k.T.goi; if (giao > k.total * 0.02) add('Ký giá cố định với thầu phụ, chọn bên đủ sức chịu', ['Phần giao theo đơn giá hoặc trọn gói là ', ty(giao), '. Ký giá cố định thì thầu phụ chịu tăng giá, nhưng ép quá thấp dễ bị bỏ dở. Phần giữ lại khi giao cũng mỏng: một nhà thầu niêm yết chỉ còn 0,5–1,5%.'], ['hhv']);
    return { dong, T, O, con, y, cu: tt.cu, qua: tt.qua, nc, NGAY: cur.ngay, ky: tt.ky, han: tt.han, conLai: tt.conLai, hanNgay: tt.hanNgay, nap: tt.nap };
  }
  /* Mức thay cho số giả định cũ ở phần dự kiến chi: trung bình theo cơ cấu của chính dự toán */
  function macDinh(r, sua) { const U = muc(sua), { C } = chiPhi(r), V = Object.entries(C).filter(([c]) => c !== 'nc' && c !== 'nl'), s = V.reduce((x, [, v]) => x + v, 0), M = r.mats.filter(m => m.k === 'M').reduce((x, m) => x + m.cost, 0), f = v => Math.round(v * 10) / 10;
    return { vl: s ? f(nhan(Object.fromEntries(V), U, 1) / s * 100) : 0, nc: f(U.nc[1]), may: M ? f(((r.tot.c_TM || 0) * U.nc[1] + (r.tot.c_NL || 0) * U.nl[1]) / M) : 0 }; }

  const api = {
    run, macDinh, muc, loai, kiem, nap, goc, xuat, soSanh, tinhTrang, MA,
    get MUC() { return cur.muc; },
    get NGUON() { return cur.nguon; },
    get NGAY() { return cur.ngay; },
    get HAN() { return cur.han; },
    get KY() { return cur.ky; },
    get NAP() { return napNgay; }
  };
  root.ThiTruong = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);

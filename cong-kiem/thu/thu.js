/* Bài thử cổng kiểm: dựng kho tạm từ kho thật, đưa vào các gói cố ý làm sai. Chạy: node cong-kiem/thu/thu.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
/* kho mẫu cố định (ảnh chụp mục lục số 1) để bài thử không đổi khi kho thật có gói mới */
const K = require('../kiem.js'), GOC = path.resolve(__dirname, 'kho-mau'), CH = require('../tu-tim-nguon.js'), MAU = path.resolve(__dirname, 'mau');
let dat = 0, hong = 0; const ok = (c, t, x) => { c ? dat++ : hong++; console.log((c ? 'ĐẠT  ' : 'HỎNG ') + t + (c || x == null ? '' : ' => ' + JSON.stringify(x).slice(0, 400))); };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'thu-cong-kiem-'));
const khoTam = () => { const d = fs.mkdtempSync(path.join(T, 'kho-')); fs.mkdirSync(path.join(d, 'goi')); fs.copyFileSync(path.join(GOC, 'muc-luc.json'), path.join(d, 'muc-luc.json')); for (const f of fs.readdirSync(path.join(GOC, 'goi'))) fs.copyFileSync(path.join(GOC, 'goi', f), path.join(d, 'goi', f)); return d; };
const ghi = (ten, o) => { const f = path.join(T, ten); fs.writeFileSync(f, JSON.stringify(o)); return f; };
const sao = o => JSON.parse(JSON.stringify(o));
const HOM = '2027-02-12';
const cc0 = JSON.parse(fs.readFileSync(path.join(GOC, 'goi/can-cu-2027-01.json'), 'utf8')), vb0 = JSON.parse(fs.readFileSync(path.join(GOC, 'goi/goi-tt85-2026.json'), 'utf8'));
/* kỳ 02/2027 hợp lệ: mọi nhóm có ít nhất một nguồn nhà nước */
const ccTot = () => { const g = sao(cc0); g.ky = '02/2027'; g.ngay = '2027-02-10'; g.nguon.sxd = { ten: 'Sở Xây dựng TP.HCM', nd: 'Chỉ số giá xây dựng quý IV/2026', ngay: '15/01/2027', url: 'https://soxaydung.hochiminhcity.gov.vn/chi-so-gia-quy-4-2026' }; for (const m of Object.values(g.muc)) { m.nguon = [...new Set([...(m.nguon || []), 'sxd'])]; delete m.han; delete m.lyDo; } g.muc.cat.giua = 6; return g; };
const vbTot = () => { const g = sao(vb0); g.ma = 'tt99-2027'; g.vb = 'Thông tư 99/2027/TT-BXD'; g.ngay_ky = '2027-01-20'; g.hieu_luc = '2027-03-01'; g.lap_ngay = '2027-02-10'; g.nguon = 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2027/01/99-bxd.signed.pdf'; return g; };
const chay = async (g, g2, kho) => K.them(ghi('a-' + Math.random().toString(36).slice(2) + '.json', g), ghi('b-' + Math.random().toString(36).slice(2) + '.json', g2 || sao({ ...g, _doc2: 1 })), HOM, false, kho || khoTam());
const co = (r, re) => r.loi.some(l => re.test(l));
(async () => {
  let r = await K.kiemKho('2027-01-01', GOC); ok(!r.loi.filter(l => !l.startsWith('[nguồn]')).length && r.ml.so >= 1, 'Kho thật qua kiểm', r.loi);
  ok(K.loaiNguon('https://datafiles.chinhphu.vn/a.pdf') === 'chinh-thong' && K.loaiNguon('https://soxaydung.hochiminhcity.gov.vn/x') === 'chinh-thong' && K.loaiNguon('https://thanhnien.vn/x') === 'tham-khao' && K.loaiNguon('http://moc.gov.vn/x') === 'sai' && K.loaiNguon('https://gov.vn.evil.com/x') === 'tham-khao' && K.loaiNguon('https://cdn.thuvienphapluat.vn/x') === 'ban-sao', 'Phân loại nguồn theo tên miền, không bị lừa bằng tên miền giả');
  let kho = khoTam(); r = await chay(ccTot(), null, kho); const ml = JSON.parse(fs.readFileSync(path.join(kho, 'muc-luc.json'), 'utf8'));
  ok(r.ok && ml.so === 2 && ml.goi.length === 3 && fs.existsSync(path.join(kho, 'goi/can-cu-2027-02.json')) && fs.existsSync(path.join(kho, 'bang-so/2027-02.md')), 'Căn cứ kỳ mới hợp lệ: được thêm, mục lục lên số 2, có bảng so', r.loi);
  r = await K.kiemKho(HOM, kho); ok(!r.loi.filter(l => !l.startsWith('[nguồn]')).length, 'Kho sau khi thêm vẫn qua kiểm của app', r.loi);
  r = await chay(ccTot(), null, kho); ok(!r.ok && co(r, /đã có trong kho|đã phát hành/), 'Thêm lại cùng mã bị từ chối', r.loi);
  { const g = ccTot(); g.muc.cat.giua = 7; r = await chay(g, null, kho); ok(!r.ok && co(r, /đã phát hành với nội dung khác/) && JSON.parse(fs.readFileSync(path.join(kho, 'muc-luc.json'), 'utf8')).so === 2, 'Sửa nội dung mã đã phát hành bị từ chối, kho không đổi', r.loi); }
  r = await chay(vbTot()); ok(r.ok, 'Gói văn bản mới hợp lệ: được thêm', r.loi);
  { const g = ccTot(), g2 = sao(g); g2.muc.thep.cao = g.muc.thep.cao + 0.1; r = await chay(g, g2); ok(!r.ok && co(r, /Hai lần đọc độc lập lệch/) && co(r, /muc thep/), 'Hai lần đọc lệch một số thì dừng, nêu đúng chỗ', r.loi); }
  { const g = vbTot(), g2 = sao(g); g2.dinh_muc[3].l[0][3] = (g2.dinh_muc[3].l[0][3] || 0) + 1; r = await chay(g, g2); ok(!r.ok && co(r, /Hai lần đọc độc lập lệch/), 'Gói văn bản: hai lần đọc lệch một hao phí thì dừng', r.loi); }
  { const g = ccTot(); const f = ghi('mot.json', g); r = await K.them(f, f, HOM, false, khoTam()); ok(!r.ok && co(r, /chính tệp ứng viên/), 'Dùng chính tệp ứng viên làm bản đọc thứ hai bị từ chối', r.loi); }
  { const g = ccTot(); g.muc.da.cao += 16; r = await chay(g); ok(!r.ok && co(r, /Vượt ngưỡng.*"da"/), 'Mức dự báo đổi quá 15 điểm % so với kỳ trước thì dừng', r.loi); }
  { const g = ccTot(); g.muc.da.cao += 14; r = await chay(g); ok(r.ok, 'Đổi 14 điểm % thì qua', r.loi); }
  { const g = ccTot(); g.muc.nl.nguon = ['dau']; r = await chay(g); ok(!r.ok && co(r, /"nl" chỉ dựa vào nguồn tham khảo/), 'Nhóm chỉ dẫn báo chí thì dừng', r.loi); }
  { const g = ccTot(); delete g.nguon.sxd.url; r = await chay(g); ok(!r.ok && co(r, /"sxd" thiếu url/), 'Nguồn thiếu đường dẫn thì dừng', r.loi); }
  { const g = ccTot(); g.muc.cat.nguon = []; r = await chay(g); ok(!r.ok, 'Nhóm không dẫn nguồn thì dừng', r.loi); }
  { const g = vbTot(); g.nguon = 'https://thuvienphapluat.vn/van-ban/99'; r = await chay(g); ok(!r.ok && co(r, /cơ quan nhà nước/), 'Gói văn bản dẫn bản sao, không phải trang nhà nước thì dừng', r.loi); }
  { const g = vbTot(); delete g.dinh_muc[0].p; r = await chay(g); ok(!r.ok && co(r, /không ghi trang|Hàm kiểm của app/), 'Mã định mức không ghi trang bản gốc thì dừng', r.loi); }
  { const g = vbTot(); g.vb = 'Thông tư mới'; r = await chay(g); ok(!r.ok, 'Số hiệu văn bản sai dạng thì dừng', r.loi); }
  { const g = vbTot(); g.dinh_muc[0].l[0].push(g.dinh_muc[0].l[0][3] / 2); r = await chay(g); ok(!r.ok && co(r, /Vượt ngưỡng: Mã/), 'Hao phí đổi quá 30% so với số cũ ghi trong gói thì dừng', r.loi); }
  { const g = ccTot(); g.muc.cat.giua = 'sáu'; r = await chay(g); ok(!r.ok && co(r, /Hàm kiểm của app/), 'Gói sai dạng bị hàm kiểm của app chặn', r.loi); }
  { kho = khoTam(); fs.appendFileSync(path.join(kho, 'goi/can-cu-2027-01.json'), ' '); r = await chay(ccTot(), null, kho); ok(!r.ok && co(r, /Kho đang hỏng/), 'Kho có gói bị sửa tay (lệch mã băm) thì không cho thêm gì', r.loi); }
  { kho = khoTam(); r = await K.them(ghi('t.json', ccTot()), ghi('t2.json', { ...ccTot(), _x: 1 }), HOM, true, kho); ok(r.ok && JSON.parse(fs.readFileSync(path.join(kho, 'muc-luc.json'), 'utf8')).so === 1 && /Bảng so gói 2027-02/.test(r.bang), 'Chế độ chỉ kiểm: đạt nhưng không ghi gì, có bảng so', r.loi); }
  /* ----- gói giá công bố (từ bản 1.40) ----- */
  { const O = { ma: 'hn-2026-04', chuoi: 'sxd-ha-noi', vung: 'Hà Nội', hom: HOM, thay: [] }, D = path.join(MAU, 'hanoi-t4-2026'), L2 = path.join(MAU, 'hanoi-t4-2026-lop-chu.json');
    const c = CH.doi([D], O); ok(c.ok && c.goi.dong.length === 25 && c.goi.ky === '04/2026' && c.goi.ngay === '2026-04-24' && c.goi.dong[0].noi && c.goi.tep_goc[0].sha256.length === 64, 'Bộ chuyển: đầu ra Tìm nguồn mới (Hà Nội 4/2026, 25 dòng) thành gói qua hàm kiểm của app', c.loi);
    const g0 = () => sao(c.goi), them = (g, k, l2) => K.them(ghi('g.json', g), l2 || L2, HOM, false, k);
    { const g = g0(); g.dong[0].n = 'Dầu diesel 0,05S'; const q = await them(g, khoTam()); ok(!q.ok && co(q, /dầu diesel/), 'Gói giá có dòng dầu diesel bị từ chối', q.loi); }
    { const g = g0(), m = g.dong[0]; g.dong.forEach(r => { r.nh = 'da'; r.u = 'm3'; r.gia = 300000; }); const { lech } = require('../gia-lech.js');
      const sl = lech(g).giu.length; m.gia = 1100000; const d1 = lech(g).giu.length; m.gia = 1200000; const d2 = lech(g).giu; m.gia = 75000; const d3 = lech(g).giu.length; delete m.nh; const d4 = lech(g).giu.length;
      ok(sl === 0 && d1 === 0 && d2.length === 1 && d2[0].dong === m && d3 === 1 && d4 === 0, 'Giá lệch: từ 4 lần thì giữ lại (cao hoặc thấp), dưới 4 lần và dòng ngoài nhóm thì không', [sl, d1, d2.length, d3, d4]);
      m.nh = 'da'; m.gia = 1200000; const q = await them(g, khoTam()); ok(!q.ok && co(q, /lệch từ 4 lần/), 'Gói còn dòng giá lệch từ 4 lần bị cổng từ chối', q.loi); }
    { const k = khoTam(); fs.mkdirSync(path.join(k, 'cong-kiem'), { recursive: true }); fs.writeFileSync(path.join(k, 'cong-kiem', 'tam-giu.json'), JSON.stringify({ chi_chuoi: ['gia-hcm-sxd'], ly_do: 'thử' })); const q = await them(g0(), k), t = await K.them(ghi('g.json', g0()), L2, HOM, true, k);
      ok(!q.ok && co(q, /tạm giữ chuỗi/) && t.ok && t.ghi.some(l => /tạm giữ/.test(l)), 'Chuỗi đang tạm giữ: không phát hành được, chế độ chỉ kiểm vẫn chạy', [q.loi, t.loi]); }
    kho = khoTam(); r = await them(g0(), kho); const ml = JSON.parse(fs.readFileSync(path.join(kho, 'muc-luc.json'), 'utf8'));
    ok(r.ok && ml.so === 2 && ml.goi.length === 2 && ml.goi_them.length === 1 && ml.goi_them[0].tep === 'goi/gia-hn-2026-04.json' && fs.existsSync(path.join(kho, 'bang-so/hn-2026-04.md')), 'Gói giá đạt: vào goi_them, mục lục lên số 2, có bảng so', r.loi);
    ok(/SHA-256 d7c52b14/.test(r.bang) && /kinhtexaydung\.gov\.vn/.test(r.bang), 'Bảng so ghi văn bản, tệp gốc kèm mã băm và đường dẫn');
    global.self = global; const C0 = require('./capnhat-1.39.js'), m0 = C0.kiemMucLuc(ml, HOM); ok(m0.ok && m0.d.goi.length === 2, 'Bản app 1.39 vẫn đọc được mục lục sau khi có gói giá', m0.loi);
    ok((await K.kiemKho(HOM, kho)).loi.length === 0, 'Soát cả kho sau khi thêm gói giá: đạt');
    { /* phát hành lại kỳ đã có: phải mã mới kèm thu hồi mã cũ */
      const gb = g0(); gb.ma = 'hn-2026-04-b'; const fb = ghi('gb.json', gb), doc = () => JSON.parse(fs.readFileSync(path.join(kho, 'muc-luc.json'), 'utf8'));
      let q = await K.them(fb, L2, HOM, false, kho); ok(!q.ok && co(q, /đã có gói kỳ/) && doc().so === 2, 'Phát hành lại cùng kỳ mà không thu hồi mã cũ bị từ chối', q.loi);
      q = await K.them(fb, L2, HOM, false, kho, 'hn-2026-04', ' '); ok(!q.ok && co(q, /phải có lý do/), 'Thu hồi không ghi lý do bị từ chối', q.loi);
      q = await K.them(fb, L2, HOM, false, kho, 'khong-co', 'thử'); ok(!q.ok && co(q, /Không có gói khong-co/), 'Thu hồi mã không có trong mục lục bị từ chối', q.loi);
      q = await K.them(fb, L2, HOM, false, kho, 'hn-2026-04', 'Thêm tên tương đương'); const m2 = doc();
      ok(q.ok && m2.so === 3 && m2.goi_them.length === 1 && m2.goi_them[0].ma === 'hn-2026-04-b' && m2.thu_hoi_them.length === 1 && m2.thu_hoi_them[0].ma === 'hn-2026-04' && !fs.existsSync(path.join(kho, 'goi/gia-hn-2026-04.json')) && fs.existsSync(path.join(kho, 'goi/gia-hn-2026-04-b.json')) && /Thu hồi gói hn-2026-04/.test(q.bang), 'Phát hành lại kèm thu hồi: mã cũ rời mục lục vào thu_hoi_them, tệp cũ bị gỡ, mục lục lên số 3', [q.loi, m2.goi_them, m2.thu_hoi_them]);
      ok((await K.kiemKho(HOM, kho)).loi.length === 0, 'Soát cả kho sau khi phát hành lại kèm thu hồi: đạt'); }
    { /* bảng tên vật tư tương đương */
      ok(CH.tenBang('Thép  ø10 Đá Ф12') === 'thep d10 da d12', 'Chuẩn hóa tên cho bảng tên: bỏ dấu, chữ thường, ký hiệu đường kính thành d', CH.tenBang('Thép  ø10 Đá Ф12'));
      const B = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../quy-tac/bang-ten-hcm-sxd.json'), 'utf8')), M = JSON.parse(fs.readFileSync(path.join(MAU, 'bang-ten-hcm-2026-11.json'), 'utf8'));
      const S = M.map(x => ({ pl: x[0], n: x[1], ...(x[2] ? { alias: x[2].slice() } : {}) })), gt = CH.ganTen(S, B), lech = S.map((q, i) => JSON.stringify(q.alias || null) === JSON.stringify(M[i][3] || null) ? null : i).filter(i => i != null);
      ok(gt.la.length === 0 && gt.n === 580 && lech.length === 0, 'Bảng tên TP.HCM: 852 dòng tháng 11/2026 ra đúng tên khác mong đợi, 580 dòng được gắn, không tên nào lọt ngoài bảng', [gt.n, gt.la.slice(0, 3), lech.slice(0, 5)]);
      const la = CH.ganTen([{ pl: 'Phụ lục 1 - Thép', n: 'Vật liệu lạ chưa có nhóm' }, { pl: 'Phụ lục 99', n: 'Thép cuộn D6' }], B); ok(la.la.length === 2 && la.n === 0, 'Tên không rơi vào nhóm nào, hoặc phụ lục lạ, bị nêu ra chứ không tự ghép', la);
      const bo = [{ pl: 'Phụ lục 1 - Thép', n: 'Thép cuộn D6 dùng cán kéo' }, { pl: 'Phụ lục 14 - Bê tông thương phẩm', n: 'Bê tông trộn sẵn M250' }, { pl: 'Phụ lục 14 - Bê tông thương phẩm', n: 'Bê tông trộn sẵn M250/C20' }]; CH.ganTen(bo, B);
      ok(!bo[0].alias && bo[1].alias && !bo[1].alias.some(x => / C\d/.test(x)) && bo[2].alias.some(x => / C20/.test(x)), 'Nhóm mức bỏ không gắn tên; cấp C của bê tông chỉ gắn khi tên của Sở tự ghi', bo.map(x => x.alias));
      const qla = CH.doi([D], { ...O, quyTac: { noi_ban: [], pl_mac_dinh: [{ pl: '', v: 'TP.HCM', vc: 'den' }] }, bangTen: { nhom: [] } }); ok(qla.ok && qla.goi.dong.length === 25 && qla.tenLa.length > 0 && qla.goi.dong.every(r => !r.alias), 'Tên chưa có trong bảng: vẫn ra gói, giữ tên của Sở, không gắn tên khác, có danh sách', [qla.loi, qla.tenLa]);
      const cd = CH.doi([D], { ...O, bangTen: { nhom: [] } }); ok(!cd.ok && cd.loi.some(l => /chỉ dùng cùng --quy-tac/.test(l)), 'Bộ chuyển không lặng lẽ bỏ qua bảng tên khi thiếu quy tắc', cd.loi); }
    { const g = g0(); g.ma = 'hn-2026-05'; g.ky = '05/2026'; g.ngay = '2026-05-25'; g.dong[0].gia *= 4; const l2 = sao(JSON.parse(fs.readFileSync(L2, 'utf8'))); l2.doc[0].trang['4'].push(g.dong[0].gia); r = await them(g, kho, ghi('l2.json', l2)); ok(!r.ok && co(r, /Vượt ngưỡng.*gấp 4\.00 lần/), 'Giá gấp 4 lần kỳ trước: dừng, nghi sai đơn vị', r.loi);
      g.dong[0].gia = Math.round(g.dong[0].gia / 4 * 1.2); l2.doc[0].trang['4'].push(g.dong[0].gia); r = await K.them(ghi('g.json', g), ghi('l2.json', l2), HOM, true, kho); ok(r.ok && /\+20\.0%/.test(r.bang) && /giữ giá 24, tăng 1/.test(r.bang), 'Giá tăng 20%: không dừng nhưng nêu rõ trong bảng so', [r.loi, r.bang.slice(0, 600)]); }
    { const g = g0(); g.ma = 'hn-2026-04b'; r = await them(g, kho); ok(!r.ok && co(r, /đã có gói kỳ 04\/2026/), 'Cùng chuỗi cùng kỳ phát hành lần hai bị chặn', r.loi); }
    kho = khoTam();
    { const g = g0(); g.dong[3].gia += 1000; r = await them(g, kho); ok(!r.ok && co(r, /Hai lần đọc độc lập lệch nhau ở 1 chỗ: dòng 4/), 'Một giá khác lớp chữ của tệp gốc: không phát hành', r.loi); }
    { const g = g0(); g.dong[3].p = 2; r = await them(g, kho); ok(!r.ok && co(r, /lệch nhau/), 'Giá ghi sai trang: không phát hành', r.loi); }
    { const g = g0(); g.tep_goc[0].sha256 = 'b'.repeat(64); r = await them(g, kho); ok(!r.ok && co(r, /bản đọc thứ hai không có tệp gốc/), 'Mã băm tệp gốc không khớp tệp đã đọc lần hai: không phát hành', r.loi); }
    { const g = g0(); delete g.tep_goc; r = await them(g, kho); ok(!r.ok && co(r, /Thiếu tep_goc/), 'Thiếu tệp gốc: không phát hành', r.loi); }
    { const g = g0(); g.nguon = 'https://baoxaydung.example.com/gia-thang-4'; r = await them(g, kho); ok(!r.ok && co(r, /trang của cơ quan nhà nước/), 'Bài công bố không ở trang nhà nước: không phát hành', r.loi); }
    { const g = g0(); g.chua_vat = false; r = await them(g, kho); ok(!r.ok && co(r, /Hàm kiểm của app/), 'Giá không ghi chưa thuế: không phát hành', r.loi); }
    { const g = g0(); g.dong[0].pl = 'Phụ lục lạ'; r = await them(g, kho); ok(!r.ok && co(r, /không ứng với tệp gốc nào/), 'Dòng ghi phụ lục không có tệp gốc: không phát hành', r.loi); }
    ok(JSON.parse(fs.readFileSync(path.join(kho, 'muc-luc.json'), 'utf8')).so === 1 && fs.readdirSync(path.join(kho, 'goi')).length === 2, 'Sau các lần bị chặn kho không đổi');
    const sua = (f, fn) => { const d = fs.mkdtempSync(path.join(T, 'tm-')); for (const x of fs.readdirSync(D)) fs.copyFileSync(path.join(D, x), path.join(d, x)); const o = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); fn(o); fs.writeFileSync(path.join(d, f), JSON.stringify(o)); return CH.doi([d], O); };
    let q = sua('nguon.json', o => { o.gia_da_gom_vat = true; }); ok(!q.ok && q.loi.some(l => /đã gồm thuế/.test(l)), 'Bộ chuyển dừng khi giá đã gồm thuế', q.loi);
    q = sua('nguon.json', o => { o.gia_da_gom_vat = null; }); ok(!q.ok && q.loi.some(l => /không rõ/.test(l)), 'Bộ chuyển dừng khi không rõ thuế', q.loi);
    q = sua('tu-kiem.json', o => { o.ket_luan = 'lech'; }); ok(!q.ok && q.loi.some(l => /tự kiểm/.test(l)), 'Bộ chuyển dừng khi tự kiểm của công cụ không đạt', q.loi);
    q = sua('gia.json', o => { o[2].gia = null; }); ok(!q.ok && q.loi.some(l => /dòng 3: ô giá không đọc được/.test(l)), 'Bộ chuyển dừng khi có ô giá trống', q.loi);
    q = sua('gia.json', o => { o[2].gia = { a: 1, b: 2 }; }); ok(!q.ok && q.loi.some(l => /nhiều cột giá/.test(l)), 'Bộ chuyển dừng khi bảng nhiều cột giá', q.loi);
    q = sua('nguon.json', o => { o.ky_gia = 'quý II'; }); ok(!q.ok && q.loi.some(l => /ky/.test(l)), 'Bộ chuyển dừng khi không đọc được kỳ giá', q.loi);
    q = sua('nguon.json', o => { o.mau_thuan = [{ truong: 'so_hieu', trong_tep: 'a', bai_dang: 'b' }]; }); ok(!q.ok && q.loi.some(l => /mâu thuẫn ở so_hieu/.test(l)), 'Bộ chuyển dừng khi tệp và bài đăng mâu thuẫn', q.loi);
    const L = require('../doc-lop-chu.js').soTrongChu('Cát đen m3 390.000\n1,250,000 đ/tấn 14100000 TCVN 7570:2006 12,5 99'); ok(L.join() === '2006,7570,390000,1250000,14100000', 'Đọc số trong lớp chữ: nhận dấu chấm, dấu phẩy ngăn nghìn và số viết liền', L); }
  fs.rmSync(T, { recursive: true, force: true });
  console.log(hong ? `HỎNG ${hong}, đạt ${dat}` : `ĐẠT HẾT ${dat}`); process.exit(hong ? 1 : 0);
})().catch(e => { console.log('LỖI ' + String(e.stack || e).slice(0, 800)); process.exit(2); });

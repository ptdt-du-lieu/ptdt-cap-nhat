/* Bài thử cổng kiểm: dựng kho tạm từ kho thật, đưa vào các gói cố ý làm sai. Chạy: node cong-kiem/thu/thu.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const K = require('../kiem.js'), GOC = path.resolve(__dirname, '../..');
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
  fs.rmSync(T, { recursive: true, force: true });
  console.log(hong ? `HỎNG ${hong}, đạt ${dat}` : `ĐẠT HẾT ${dat}`); process.exit(hong ? 1 : 0);
})().catch(e => { console.log('LỖI ' + String(e.stack || e).slice(0, 800)); process.exit(2); });

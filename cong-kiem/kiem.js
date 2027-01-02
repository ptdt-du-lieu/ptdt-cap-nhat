#!/usr/bin/env node
/* CỔNG KIỂM của kho cập nhật. Không cần cài thêm gì, chỉ cần Node 18 trở lên.
   node cong-kiem/kiem.js kho [--hom YYYY-MM-DD]
       Soát cả kho: mục lục đúng dạng, từng gói khớp mã băm và qua đúng hàm kiểm của app.
   node cong-kiem/kiem.js them <gói ứng viên.json> <bản đọc thứ hai.json> [--hom YYYY-MM-DD] [--thu] [--thu-hoi <mã gói cũ> --ly-do "<lý do>"]
       Kiểm một gói mới. Đạt hết thì chép vào goi/, tăng số mục lục, ghi bảng so vào bang-so/. Có --thu thì chỉ kiểm, không ghi.
       Hỏng bất kỳ điều nào thì không ghi gì và thoát mã 1.
   Ai lập gói (Antigravity, Claude hay người) cũng phải qua đúng lệnh này. Bên lập gói không tự chấm. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const GiaLech = require('./gia-lech.js');
global.self = global;
const GOC = path.resolve(__dirname, '..'), A = path.join(__dirname, 'app');
const CapNhat = require(path.join(A, 'capnhat.js')), VanBan = require(path.join(A, 'vanban.js')), ThiTruong = require(path.join(A, 'thitruong.js')), GiaCongBo = require(path.join(A, 'giacongbo.js'));
const KIEM = { 'goi-van-ban': VanBan.kiem, 'can-cu-du-bao-gia': ThiTruong.kiem, 'gia-cong-bo': GiaCongBo.kiem };
const laThem = loai => (CapNhat.LOAI_THEM || []).includes(loai);
const moiGoi = ml => [...(ml.goi || []), ...(ml.goi_them || []).filter(g => KIEM[g.loai])];
const CT = JSON.parse(fs.readFileSync(path.join(__dirname, 'nguon-chinh-thong.json'), 'utf8'));
const NGUONG = { dinhMuc: 30, gia: 15, giaVL: 15, giaVLDung: 3 }; /* giá vật liệu công bố: đổi quá 15% thì ghi vào bảng so; gấp 3 lần hoặc còn dưới 1/3 thì dừng (nghi sai đơn vị, sai dấu phẩy) */ /* %: định mức đổi quá 30%, mức dự báo giá đổi quá 15 điểm % so với gói trước thì dừng */
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const doc = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const ymd = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);

/* ----- quy tắc nguồn ----- */
function loaiNguon(url) {
  let h; try { const u = new URL(url); if (u.protocol !== 'https:') return 'sai'; h = u.hostname.toLowerCase(); } catch { return 'sai'; }
  const khop = d => h === d || h.endsWith('.' + d);
  if (CT.duoi.some(khop)) return 'chinh-thong';
  if (CT.ban_sao_van_ban_nha_nuoc.some(khop)) return 'ban-sao';
  return 'tham-khao';
}
function kiemNguon(g) {
  const loi = [], ghi = [];
  if (g.loai === 'goi-van-ban') {
    for (const k of ['vb', 'ngay_ky', 'hieu_luc', 'nguon', 'nguoi_lap', 'lap_ngay']) if (typeof g[k] !== 'string' || !g[k].trim()) loi.push(`Thiếu ${k} (số hiệu, ngày ký, hiệu lực, đường dẫn bản gốc, người lập, ngày lập đều bắt buộc).`);
    if (typeof g.nguon === 'string') { const l = loaiNguon(g.nguon); if (l !== 'chinh-thong') loi.push(`Đường dẫn bản gốc phải là https trên trang của cơ quan nhà nước, đang là loại "${l}": ${g.nguon}`); }
    if (typeof g.vb === 'string' && !/\d+\/\d{4}\//.test(g.vb)) loi.push(`Số hiệu văn bản không đúng dạng số/năm/ký hiệu: ${g.vb}`);
    let thieu = 0, n = 0; for (const k of ['dinh_muc', 'cap_phoi']) for (const x of g[k] || []) { n++; if (!Number.isInteger(x.p) || x.p < 1) thieu++; }
    if (thieu) loi.push(`${thieu}/${n} mã không ghi trang trong bản gốc (ô p).`);
  } else if (g.loai === 'can-cu-du-bao-gia') {
    const N = g.nguon || {}, L = {};
    for (const [k, v] of Object.entries(N)) {
      for (const f of ['ten', 'nd', 'ngay', 'url']) if (!v || typeof v[f] !== 'string' || !v[f].trim()) loi.push(`Nguồn "${k}" thiếu ${f} (tên cơ quan hoặc tờ báo, nội dung trích, ngày, đường dẫn).`);
      L[k] = v && typeof v.url === 'string' ? loaiNguon(v.url) : 'sai';
      if (L[k] === 'sai') loi.push(`Nguồn "${k}" không có đường dẫn https hợp lệ.`);
      if (L[k] === 'tham-khao') ghi.push(`Nguồn tham khảo, không phải nhà nước: ${k} (${v && v.ten})`);
    }
    for (const [k, m] of Object.entries(g.muc || {})) {
      const ds = Array.isArray(m.nguon) ? m.nguon : [];
      if (!ds.length) { loi.push(`Nhóm "${k}" không dẫn nguồn nào.`); continue; }
      for (const n of ds) if (!(n in N) && !ThiTruongCoNguon(n)) loi.push(`Nhóm "${k}" dẫn nguồn "${n}" không có trong gói và không có trong bộ kèm app.`);
      if (typeof m.cach !== 'string' || !m.cach.trim()) loi.push(`Nhóm "${k}" không ghi cách tính (ô cach).`);
      const ct = ds.some(n => (n in N ? L[n] : (ThiTruongCoNguon(n) ? loaiNguon(ThiTruong.NGUON[n].url || '') : 'sai')) !== 'tham-khao' && (n in N ? L[n] : 'x') !== 'sai');
      if (!ct) loi.push(`Nhóm "${k}" chỉ dựa vào nguồn tham khảo. Mỗi nhóm cần ít nhất một nguồn nhà nước hoặc tổ chức chính thống.`);
    }
  } else if (g.loai === 'gia-cong-bo') {
    for (const k of ['vb', 'co_quan', 'ngay', 'ky', 'vung', 'nguon', 'nguoi_lap', 'lap_ngay']) if (typeof g[k] !== 'string' || !g[k].trim()) loi.push(`Thiếu ${k} (số hiệu, cơ quan công bố, ngày, kỳ giá, khu vực, đường dẫn bài công bố, người lập, ngày lập đều bắt buộc).`);
    if (typeof g.nguon === 'string') { const l = loaiNguon(g.nguon); if (l !== 'chinh-thong') loi.push(`Đường dẫn bài công bố phải là https trên trang của cơ quan nhà nước, đang là loại "${l}": ${g.nguon}`); }
    if (typeof g.vb === 'string' && !/\d+.*\/.*[A-Za-zĐ]/.test(g.vb)) loi.push(`Số hiệu văn bản công bố không đúng dạng số/ký hiệu: ${g.vb}`);
    /* App (tới 1.44) lấy trung vị mọi dòng "Dầu diesel" trong kho giá, không xét khu vực: một gói có dòng này sẽ làm lệch gợi ý giá dầu của mọi tỉnh */
    const dau = (g.dong || []).filter(r => r && [r.n, ...(r.alias || [])].some(n => /^\s*dầu\s+(diesel|diezel|điezen|DO)/i.test(String(n).normalize('NFC')))).length;
    if (dau) loi.push(`${dau} dòng dầu diesel: gói giá vật liệu không được chứa dầu diesel vì app dùng chung giá dầu cho mọi khu vực.`);
    const lech = GiaLech.lech(g).giu;
    if (lech.length) loi.push(`${lech.length} dòng giá lệch từ ${GiaLech.LAN} lần so với dòng cùng nhóm, cùng đơn vị (${lech.slice(0, 5).map(x => `trang ${x.dong.p} ${x.dong.n}: ${x.dong.gia}/${x.dong.u}`).join('; ')}). Tách ra bằng cong-kiem/gia-lech.js rồi phát hành phần còn lại.`);
    const T = Array.isArray(g.tep_goc) ? g.tep_goc : [];
    if (!T.length) loi.push('Thiếu tep_goc: mỗi tệp bản gốc phải ghi tên, mã băm SHA-256 và đường dẫn tải.');
    const pls = new Set();
    T.forEach((t, i) => {
      if (!t || typeof t.ten !== 'string' || !t.ten.trim() || !/^[0-9a-f]{64}$/.test(t.sha256 || '') || typeof t.url !== 'string' || loaiNguon(t.url) === 'sai') loi.push(`Tệp gốc thứ ${i + 1} thiếu tên, mã băm SHA-256 hoặc đường dẫn https.`);
      else if (loaiNguon(t.url) !== 'chinh-thong') ghi.push(`Tệp gốc "${t.ten}" nằm ngoài trang nhà nước (${new URL(t.url).hostname}); bài công bố dẫn tới tệp này ở trang nhà nước, tệp được nhận diện bằng mã băm.`);
      const pl = t && typeof t.pl === 'string' ? t.pl : ''; if (pls.has(pl)) loi.push(`Hai tệp gốc cùng ghi phụ lục "${pl}".`); pls.add(pl);
    });
    let lac = 0; for (const r of g.dong || []) if (!pls.has(r.pl || '')) lac++;
    if (lac && T.length) loi.push(`${lac} dòng giá ghi phụ lục không ứng với tệp gốc nào (ô pl của dòng phải trùng ô pl của một tệp gốc).`);
  } else loi.push('Loại gói cổng kiểm chưa biết: ' + g.loai);
  return { loi, ghi };
}
const ThiTruongCoNguon = n => !!(ThiTruong.NGUON && Object.prototype.hasOwnProperty.call(ThiTruong.NGUON, n));

/* ----- dấu số của gói: mọi con số mang nghĩa, để so hai lần đọc độc lập và so với gói trước ----- */
function dauSo(g) {
  const o = {};
  if (g.loai === 'goi-van-ban') {
    for (const x of g.dinh_muc || []) o['dm ' + x.c] = JSON.stringify([x.u, x.tt || '', (x.l || []).map(r => r.slice(0, 4))]);
    for (const x of g.cap_phoi || []) o['cp ' + x.c] = JSON.stringify([(x.l || []).map(r => r.slice(0, 4))]);
    o['hieu luc'] = String(g.hieu_luc); o['ngay ky'] = String(g.ngay_ky); o['so hieu'] = String(g.vb);
  } else {
    for (const [k, m] of Object.entries(g.muc || {})) o['muc ' + k] = JSON.stringify([m.thap, m.giua, m.cao]);
    o['ky'] = String(g.ky); o['ngay'] = String(g.ngay);
  }
  return o;
}
/* Gói giá công bố: bản đọc thứ hai là các con số đọc từ lớp chữ của tệp gốc theo từng trang (cong-kiem/doc-lop-chu.js),
   dạng { loai:'gia-cong-bo', doc:[{ sha256, trang:{ '1':[số,…] } }] }. Mỗi giá trong gói phải có mặt ở đúng trang của đúng tệp gốc. */
function soGiaVoiLopChu(g, b) {
  const lech = [], D = new Map((Array.isArray(b.doc) ? b.doc : []).map(x => [x.sha256, x.trang || {}])), T = new Map((g.tep_goc || []).map(t => [t.pl || '', t.sha256]));
  for (const t of g.tep_goc || []) if (!D.has(t.sha256)) lech.push(`bản đọc thứ hai không có tệp gốc "${t.ten}"`);
  (g.dong || []).forEach((r, i) => { const tr = D.get(T.get(r.pl || '')); if (!tr) return; const so = tr[String(r.p)]; if (!Array.isArray(so) || !so.includes(r.gia)) lech.push(`dòng ${i + 1} (${r.n}, ${r.gia}, trang ${r.p})`); });
  return lech;
}
function soHaiLanDoc(a, b) {
  if (a.loai === 'gia-cong-bo') return soGiaVoiLopChu(a, b);
  const A1 = dauSo(a), B1 = dauSo(b), lech = [];
  for (const k of new Set([...Object.keys(A1), ...Object.keys(B1)])) if (A1[k] !== B1[k]) lech.push(k);
  return lech;
}

/* ----- so với gói cùng loại liền trước trong kho ----- */
function soVoiTruoc(g, truoc) {
  const dong = [], dung = [];
  if (g.loai === 'gia-cong-bo') {
    if (!truoc) return { dong: [`| ${(g.dong || []).length} giá | chuỗi ${g.chuoi} chưa có kỳ nào trong kho | | không có kỳ trước để so |`], dung };
    const C = new Map(truoc.dong.map(r => [GiaCongBo.khoaDong(r), r])); let giu = 0, len = 0, xuong = 0, moi = 0; const lon = [];
    for (const r of g.dong) { const c = C.get(GiaCongBo.khoaDong(r)); if (!c) { moi++; continue; } C.delete(GiaCongBo.khoaDong(r));
      const tl = r.gia / c.gia, pt = (tl - 1) * 100; if (r.gia === c.gia) giu++; else if (tl > 1) len++; else xuong++;
      if (tl >= NGUONG.giaVLDung || tl <= 1 / NGUONG.giaVLDung) dung.push(`${r.n}${r.noi ? ' (' + r.noi + ')' : ''}: ${c.gia} thành ${r.gia}, gấp ${tl.toFixed(2)} lần kỳ ${truoc.ky}. Nghi sai đơn vị hoặc sai chữ số.`);
      else if (Math.abs(pt) > NGUONG.giaVL) lon.push(`| ${r.n}${r.noi ? ' (' + r.noi + ')' : ''} | ${c.gia} | ${r.gia} | ${pt > 0 ? '+' : ''}${pt.toFixed(1)}%, trang ${r.p} |`); }
    dong.push(`| so với kỳ ${truoc.ky} (${truoc.ma}) | giữ giá ${giu}, tăng ${len}, giảm ${xuong} | mới ${moi}, kỳ này không công bố lại ${C.size} | đổi quá ${NGUONG.giaVL}%: ${lon.length} dòng, liệt kê dưới |`, ...lon);
    return { dong, dung };
  }
  if (g.loai === 'can-cu-du-bao-gia') {
    if (!truoc) return { dong: ['Kỳ đầu tiên trong kho, không có kỳ trước để so.'], dung };
    for (const k of new Set([...Object.keys(g.muc || {}), ...Object.keys(truoc.muc || {})])) {
      const m = (g.muc || {})[k], c = (truoc.muc || {})[k];
      if (!m) { dong.push(`| ${k} | ${c.thap} / ${c.giua} / ${c.cao} | không có trong kỳ mới | giữ theo bộ kèm app |`); continue; }
      if (!c) { dong.push(`| ${k} | chưa có | ${m.thap} / ${m.giua} / ${m.cao} | nhóm mới |`); continue; }
      const d = Math.max(...['thap', 'giua', 'cao'].map(f => Math.abs(m[f] - c[f])));
      dong.push(`| ${k} | ${c.thap} / ${c.giua} / ${c.cao} | ${m.thap} / ${m.giua} / ${m.cao} | lệch lớn nhất ${d.toFixed(1)} điểm % |`);
      if (d > NGUONG.gia) dung.push(`Nhóm "${k}" đổi ${d.toFixed(1)} điểm % so với kỳ ${truoc.ky}, vượt ngưỡng ${NGUONG.gia}.`);
    }
  } else {
    const n = { moi: 0, doi: 0 }; for (const x of g.dinh_muc || []) n[x.tt === 'moi' ? 'moi' : 'doi']++;
    dong.push(`| định mức | ${n.moi} mã mới, ${n.doi} mã sửa | cấp phối ${(g.cap_phoi || []).length} mã | |`);
    /* Mã sửa: hao phí mới so với hao phí cũ ghi ngay trong gói (ô thứ 5 của dòng, nếu người lập ghi) */
    for (const x of g.dinh_muc || []) for (const r of x.l || []) if (typeof r[4] === 'number' && r[4] > 0 && typeof r[3] === 'number') {
      const d = Math.abs(r[3] - r[4]) / r[4] * 100; if (d > NGUONG.dinhMuc) dung.push(`Mã ${x.c}, ${r[1]}: hao phí đổi ${d.toFixed(0)}% so với số cũ, vượt ngưỡng ${NGUONG.dinhMuc}%.`);
    }
  }
  return { dong, dung };
}

/* ----- soát cả kho ----- */
async function kiemKho(hom, goc = GOC) {
  const loi = [], f = path.join(goc, 'muc-luc.json');
  if (!fs.existsSync(f)) return { loi: ['Kho chưa có muc-luc.json.'], ml: null };
  const ml = doc(f), k = CapNhat.kiemMucLuc(ml, hom);
  if (!k.ok) return { loi: k.loi, ml };
  const r = await CapNhat.chay({ nguon: ['https://kho.example/'], lay: async u => new Uint8Array(fs.readFileSync(path.join(goc, u.replace('https://kho.example/', '')))), daCo: {}, hom, kiem: KIEM });
  if (!r.ok) loi.push(...(r.loi || ['App không đọc được mục lục.']));
  for (const h of r.hong || []) loi.push(`Gói ${h.ma || ''} trong mục lục không qua kiểm của app: ${[].concat(h.loi || h.ly_do || '').join('; ')}`);
  const G = moiGoi(ml);
  if ((r.nhan || []).length !== G.length) loi.push(`App chỉ nhận ${(r.nhan || []).length}/${G.length} gói trong mục lục.`);
  for (const g of ml.goi_them || []) if (!KIEM[g.loai]) loi.push(`Mục lục có gói loại "${g.loai}" mà cổng kiểm chưa biết.`);
  const co = new Set(G.map(g => g.tep));
  for (const t of fs.existsSync(path.join(goc, 'goi')) ? fs.readdirSync(path.join(goc, 'goi')) : []) if (!co.has('goi/' + t)) loi.push(`Tệp goi/${t} không có trong mục lục.`);
  for (const g of G) { if (!fs.existsSync(path.join(goc, g.tep))) continue; const d = doc(path.join(goc, g.tep)), q = kiemNguon(d); for (const l of q.loi) loi.push(`[nguồn] ${g.ma}: ${l}`); }
  return { loi, ml };
}

/* ----- thêm một gói ----- */
async function them(fUng, fDoc2, hom, thu, goc = GOC, thuHoiMa = null, lyDo = '') {
  const loi = [], ghi = [];
  const raw = fs.readFileSync(fUng), g = JSON.parse(raw.toString('utf8')), g2 = doc(fDoc2);
  const kh = await kiemKho(hom, goc);
  const ml0 = kh.ml || { loai: 'muc-luc-cap-nhat', phien_ban: 1, so: 0, ngay: hom, goi: [] };
  /* Thu hồi kèm theo (chỉ loại gói ở goi_them): gói cũ rời mục lục, mã của nó vào thu_hoi_them, tệp bị xóa khỏi goi/ (lịch sử git còn giữ). Gói mới phải cùng loại. */
  let ml = ml0, cuThuHoi = null;
  if (thuHoiMa) { cuThuHoi = (ml0.goi_them || []).find(x => x.ma === thuHoiMa && x.loai === g.loai);
    if (!cuThuHoi) loi.push(`Không có gói ${thuHoiMa} loại ${g.loai} ở goi_them để thu hồi.`); else if (!String(lyDo).trim()) loi.push('Thu hồi phải có lý do.');
    else ml = { ...ml0, goi_them: ml0.goi_them.filter(x => x !== cuThuHoi), thu_hoi_them: [...(ml0.thu_hoi_them || []), { loai: g.loai, ma: thuHoiMa, ly_do: String(lyDo).trim() }] }; }
  /* các lỗi nguồn của gói đã phát hành trước khi có quy tắc không chặn gói mới, chỉ ghi lại */
  for (const l of kh.loi) (l.startsWith('[nguồn]') ? ghi : loi).push((l.startsWith('[nguồn]') ? 'Gói cũ trong kho: ' : 'Kho đang hỏng: ') + l);
  const fn = KIEM[g.loai]; if (!fn) return { ok: false, loi: ['Loại gói app không biết: ' + g.loai], ghi };
  const k = fn(g, hom); if (!k.ok) loi.push(...k.loi.map(l => 'Hàm kiểm của app: ' + l));
  const ma = g.loai === 'can-cu-du-bao-gia' ? CapNhat.maCanCu(g.ky) : g.ma;
  if (!ma || !/^[a-z0-9][a-z0-9-]{0,40}$/.test(ma)) loi.push('Mã gói không hợp lệ: ' + ma);
  if (raw.length > CapNhat.GIOI_HAN.goi) loi.push(`Gói nặng ${raw.length} byte, quá giới hạn ${CapNhat.GIOI_HAN.goi}.`);
  const cu = moiGoi(ml).find(x => x.loai === g.loai && x.ma === ma);
  if (cu) loi.push(cu.sha256 === sha(raw) ? `Gói ${ma} đã có trong kho với đúng nội dung này.` : `Mã ${ma} đã phát hành với nội dung khác. Gói đã phát hành không được sửa: phát hành mã mới và ghi mã cũ vào thu_hoi.`);
  /* Tạm giữ: chỉ các chuỗi trong danh sách được phát hành. Chế độ --thu vẫn kiểm bình thường. Gỡ bằng cách xóa tệp tam-giu.json. */
  const fGiu = path.join(goc, 'cong-kiem', 'tam-giu.json'), giu = fs.existsSync(fGiu) ? doc(fGiu) : null;
  if (giu && g.loai === 'gia-cong-bo' && !(giu.chi_chuoi || []).includes(g.chuoi)) { const c = `Đang tạm giữ chuỗi ${g.chuoi}: ${giu.ly_do}`; if (thu) ghi.push(c); else loi.push(c); }
  const qn = kiemNguon(g); loi.push(...qn.loi.map(l => 'Nguồn: ' + l)); ghi.push(...qn.ghi);
  if (g2.loai !== g.loai) loi.push('Bản đọc thứ hai khác loại gói.');
  else { const lech = soHaiLanDoc(g, g2); if (lech.length) loi.push(`Hai lần đọc độc lập lệch nhau ở ${lech.length} chỗ: ${lech.slice(0, 12).join(', ')}${lech.length > 12 ? '…' : ''}`); }
  if (path.resolve(fUng) === path.resolve(fDoc2) || sha(raw) === sha(fs.readFileSync(fDoc2))) loi.push('Bản đọc thứ hai là chính tệp ứng viên. Phải là bản đọc lại bằng cách khác.');
  const cungLoai = moiGoi(ml).filter(x => x.loai === g.loai).sort((a, b) => String(a.ngay).localeCompare(String(b.ngay)));
  let truoc = null;
  if (g.loai === 'can-cu-du-bao-gia' && cungLoai.length) truoc = doc(path.join(goc, cungLoai.pop().tep));
  if (g.loai === 'gia-cong-bo' && k.ok) { const thuHoi = new Set((ml.thu_hoi_them || []).filter(x => x.loai === g.loai).map(x => x.ma)); const ds = cungLoai.filter(x => !thuHoi.has(x.ma)).map(x => doc(path.join(goc, x.tep))).filter(d => d.chuoi === g.chuoi && GiaCongBo.kySo(d.ky) != null).sort((a, b) => GiaCongBo.kySo(a.ky) - GiaCongBo.kySo(b.ky));
    truoc = ds.filter(d => GiaCongBo.kySo(d.ky) < GiaCongBo.kySo(g.ky)).pop() || null;
    if (ds.some(d => GiaCongBo.kySo(d.ky) === GiaCongBo.kySo(g.ky))) loi.push(`Chuỗi ${g.chuoi} đã có gói kỳ ${g.ky} trong kho. Sửa thì phát hành mã mới và thu hồi mã cũ.`); }
  const sv = g.loai === 'gia-cong-bo' && !k.ok ? { dong: [], dung: [] } : soVoiTruoc(g, truoc);
  loi.push(...sv.dung.map(l => 'Vượt ngưỡng: ' + l));
  const ngay = g.loai === 'goi-van-ban' ? g.lap_ngay : g.ngay;
  const TIEN = { 'goi-van-ban': 'goi-', 'can-cu-du-bao-gia': 'can-cu-', 'gia-cong-bo': 'gia-' };
  if (!ymd(ngay)) loi.push('Ngày của gói không hợp lệ.');
  const tep = 'goi/' + TIEN[g.loai] + ma + '.json', dongML = { loai: g.loai, ma, tep, sha256: sha(raw), cb: raw.length, ngay };
  /* loại gói có từ bản 1.40 nằm ở goi_them để bản 1.39 (không biết loại mới) vẫn đọc được mục lục */
  const moi = laThem(g.loai) ? { ...ml, so: ml.so + 1, ngay: hom, goi_them: [...(ml.goi_them || []), dongML] } : { ...ml, so: ml.so + 1, ngay: hom, goi: [...ml.goi, dongML] };
  const km = CapNhat.kiemMucLuc(moi, hom); if (!km.ok) loi.push(...km.loi.map(l => 'Mục lục mới: ' + l));
  const bang = [`# Bảng so gói ${ma} (${g.loai})`, '', `Ngày kiểm: ${hom}. Mục lục số ${ml.so} lên ${moi.so}.` + (cuThuHoi ? ` Thu hồi gói ${thuHoiMa}: ${String(lyDo).trim()}` : ''), '', g.loai === 'gia-cong-bo' ? '| Vật liệu | Kỳ trước (đồng) | Kỳ này (đồng) | Ghi chú |' : g.loai === 'can-cu-du-bao-gia' ? '| Nhóm | Kỳ trước (thấp / giữa / cao) | Kỳ này | Ghi chú |' : '| Phần | Số lượng | | |', '|---|---|---|---|', ...sv.dong, '', ...(ghi.length ? ['Ghi chú của cổng kiểm:', ...ghi.map(x => '- ' + x), ''] : []), 'Nguồn của gói:', ...(g.loai === 'gia-cong-bo' ? [`- ${g.vb}, ${g.co_quan}, công bố ${g.ngay}, giá tháng ${g.ky}, ${g.vung}: ${g.nguon}`, ...(g.tep_goc || []).map(x => `- Tệp gốc ${x.pl ? x.pl + ', ' : ''}${x.ten}, SHA-256 ${x.sha256}: ${x.url}`)] : g.loai === 'goi-van-ban' ? [`- ${g.vb}, ký ${g.ngay_ky}, hiệu lực ${g.hieu_luc}: ${g.nguon}`] : Object.values(g.nguon || {}).map(v => `- ${v.ten}, ${v.ngay}: ${v.url}`)), ''].join('\n');
  if (loi.length || thu) return { ok: !loi.length, loi, ghi, bang, ma, so: moi.so };
  fs.mkdirSync(path.join(goc, 'goi'), { recursive: true }); fs.mkdirSync(path.join(goc, 'bang-so'), { recursive: true });
  const rawCu = cuThuHoi ? fs.readFileSync(path.join(goc, cuThuHoi.tep)) : null; if (cuThuHoi) fs.rmSync(path.join(goc, cuThuHoi.tep));
  fs.writeFileSync(path.join(goc, tep), raw);
  fs.writeFileSync(path.join(goc, 'muc-luc.json'), JSON.stringify(moi, null, 1) + '\n');
  fs.writeFileSync(path.join(goc, 'bang-so', ma + '.md'), bang);
  const sau = await kiemKho(hom, goc); const hong = sau.loi.filter(l => !l.startsWith('[nguồn]'));
  if (hong.length) { fs.rmSync(path.join(goc, tep)); fs.rmSync(path.join(goc, 'bang-so', ma + '.md')); if (cuThuHoi) fs.writeFileSync(path.join(goc, cuThuHoi.tep), rawCu); fs.writeFileSync(path.join(goc, 'muc-luc.json'), JSON.stringify(ml0, null, 1) + '\n'); return { ok: false, loi: hong.map(l => 'Sau khi ghi, kho không qua kiểm (đã trả lại như cũ): ' + l), ghi, bang, ma }; }
  return { ok: true, loi: [], ghi, bang, ma, so: moi.so, tep };
}

module.exports = { soGiaVoiLopChu, kiemKho, them, kiemNguon, loaiNguon, dauSo, soHaiLanDoc, soVoiTruoc, NGUONG };
if (require.main === module) (async () => {
  const a = process.argv.slice(2), i = a.indexOf('--hom'), hom = i >= 0 ? a[i + 1] : homNay(), thu = a.includes('--thu'), ih = a.indexOf('--thu-hoi'), il = a.indexOf('--ly-do');
  const bo = new Set([i, ih, il].filter(j => j >= 0).map(j => j + 1)), tv = a.filter((x, j) => !x.startsWith('--') && !bo.has(j));
  if (tv[0] === 'kho') { const r = await kiemKho(hom); const nang = r.loi.filter(l => !l.startsWith('[nguồn]')); for (const l of r.loi) console.log((l.startsWith('[nguồn]') ? 'GHI CHÚ ' : 'HỎNG ') + l); console.log(nang.length ? `KHO HỎNG ${nang.length} điều` : `KHO ĐẠT: mục lục số ${r.ml.so}, ${moiGoi(r.ml).length} gói`); process.exit(nang.length ? 1 : 0); }
  if (tv[0] === 'them' && tv[1] && tv[2]) { const r = await them(tv[1], tv[2], hom, thu, undefined, ih >= 0 ? a[ih + 1] : null, il >= 0 ? a[il + 1] : ''); for (const l of r.loi) console.log('HỎNG ' + l); for (const l of r.ghi) console.log('GHI CHÚ ' + l); console.log(r.ok ? (thu ? `ĐẠT (chỉ kiểm, chưa ghi): gói ${r.ma}` : `ĐẠT: đã thêm gói ${r.ma}, mục lục số ${r.so}`) : `KHÔNG PHÁT HÀNH: ${r.loi.length} điều hỏng`); process.exit(r.ok ? 0 : 1); }
  console.log('Cách dùng: node cong-kiem/kiem.js kho | them <gói.json> <bản đọc thứ hai.json> [--hom YYYY-MM-DD] [--thu] [--thu-hoi <mã gói cũ> --ly-do "<lý do>"]'); process.exit(2);
})();

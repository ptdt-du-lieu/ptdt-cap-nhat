# Quy trình lập và phát hành gói

Ai lập gói cũng theo đúng các bước này, kể cả khi đổi tài khoản hay đổi công cụ. Kho này tự chứa đủ chương trình kiểm, không phụ thuộc máy nào.

## Nguyên tắc

1. Nguồn nhà nước trước. Gói văn bản chỉ nhận đường dẫn bản gốc trên trang của cơ quan nhà nước. Căn cứ giá: mỗi nhóm phải có ít nhất một nguồn nhà nước hoặc tổ chức chính thống; nguồn báo chí chỉ để tham khảo thêm và bị ghi tên trong bảng so. Danh sách tên miền: `nguon-chinh-thong.json`.
2. Mỗi số có chỗ kiểm lại: số hiệu văn bản, ngày, trang trong bản gốc (ô `p`), đường dẫn.
3. Hai lần đọc độc lập. Bên lập gói đọc một lần. Bên kiểm đọc lại bản gốc bằng cách khác (ví dụ lớp chữ của PDF) và nộp bản đọc thứ hai. Hai bản phải khớp 100% mọi con số. Bên lập gói không tự làm bản đọc thứ hai.
4. Thay đổi lớn thì dừng: mức dự báo giá đổi quá 15 điểm % so với kỳ trước, hoặc hao phí định mức đổi quá 30% so với số cũ, thì gói không phát hành cho tới khi có người xem.
5. Gói đã phát hành không sửa. Cần sửa thì phát hành mã mới và ghi mã cũ vào `thu_hoi` trong mục lục kèm lý do. Số mục lục chỉ tăng.
6. Gói không qua cổng kiểm thì không vào kho. App vẫn dùng số cũ.

## Các bước

1. Lập gói ứng viên (tệp JSON đúng dạng `goi-van-ban` hoặc `can-cu-du-bao-gia`) và bản đọc thứ hai.
2. Chạy thử: `node cong-kiem/kiem.js them <gói.json> <bản đọc thứ hai.json> --thu`
3. Đạt thì chạy lại không có `--thu`. Lệnh tự chép gói vào `goi/`, tăng số mục lục và ghi bảng so cũ mới vào `bang-so/`.
4. `node cong-kiem/kiem.js kho` rồi `node cong-kiem/thu/thu.js` phải đạt.
5. Ghi và đẩy lên nhánh `main`. App tự tải trong lần mở kế tiếp.

## Hàm kiểm dùng chung với app

`cong-kiem/app/` chứa đúng ba tệp của app (`capnhat.js`, `vanban.js`, `thitruong.js`). Cổng kiểm gọi chính các hàm mà app gọi khi nhận gói, nên gói qua cổng thì app nhận được. Khi app đổi các tệp này thì chép lại vào đây.

## Gói bảng giá vật liệu công bố (loại `gia-cong-bo`, app từ bản 1.40)
Mỗi gói là bảng giá của MỘT văn bản công bố (một cơ quan, một khu vực, một kỳ), giá chưa gồm thuế GTGT. App chỉ dùng gói để gợi ý giá, người dùng duyệt từng giá.

1. Lập gói từ đầu ra của công cụ "Tìm nguồn mới" (mỗi thư mục một tệp gốc, có `gia.json`, `nguon.json`, `tu-kiem.json`):
   `node cong-kiem/tu-tim-nguon.js --ma hcm-2026-11 --chuoi sxd-tp-hcm --vung "TP.HCM" --ra ung-vien.json <thư mục phụ lục 1>="Phụ lục 1" <thư mục phụ lục 2>="Phụ lục 2"`
   Bộ chuyển không sửa con số nào và dừng khi: tự kiểm không đạt, giá đã gồm thuế hoặc không rõ, ô giá trống, bảng nhiều cột giá, thiếu số hiệu, ngày, kỳ, tệp và bài đăng mâu thuẫn.
2. Bản đọc thứ hai, không dùng AI: `node cong-kiem/doc-lop-chu.js <các tệp PDF gốc> > ban-doc-2.json` (cần pdftotext). Mỗi giá trong gói phải có mặt ở đúng trang của đúng tệp gốc (nhận diện bằng SHA-256).
3. `node cong-kiem/kiem.js them ung-vien.json ban-doc-2.json`. Ngoài các điều chung, cổng kiểm đòi: bài công bố ở trang nhà nước, có số hiệu, cơ quan, ngày, kỳ, khu vực; mọi dòng có trang; mọi tệp gốc có mã băm và đường dẫn. So với kỳ liền trước của cùng chuỗi: giá đổi quá 15% thì nêu trong bảng so; gấp 3 lần trở lên hoặc còn dưới một phần ba thì dừng (nghi sai đơn vị, sai chữ số).
4. Gói loại này nằm ở ô `goi_them` của mục lục (thu hồi ở `thu_hoi_them`) để bản app 1.39 vẫn đọc được mục lục.

Giới hạn đã biết: bản đọc thứ hai chỉ so con số theo trang. Tên, đơn vị, nơi bán chép sai, hoặc hai dòng cùng trang đổi giá cho nhau thì không bắt được: người kiểm phải đối chiếu mẫu với bản gốc trước khi phát hành. PDF scan không có lớp chữ thì không qua được bước 2.

## Tên vật tư tương đương và phát hành lại (từ 01/01/2027)

- Bảng `cong-kiem/quy-tac/bang-ten-hcm-sxd.json` do người duyệt duyệt. Khi lập gói giá TP.HCM, thêm `--bang-ten cong-kiem/quy-tac/bang-ten-hcm-sxd.json` cho `tu-tim-nguon.js`: mỗi dòng được gắn tên khác theo nhóm đầu tiên khớp trong phụ lục của nó. Việc này không đổi con số nào.
- Tên của Sở không rơi vào nhóm nào (từ 02/01/2027): giữ nguyên tên của Sở, không ghép, không dừng. Bộ chuyển ghi danh sách vào `<gói>.ten-la.json` để bổ sung bảng dần.
- Gói đã phát hành không sửa. Phát hành lại một kỳ: lập gói mã mới rồi `kiem.js them <gói> <bản đọc hai> --thu-hoi <mã cũ> --ly-do "<lý do>"`. Mã cũ rời mục lục, vào `thu_hoi_them`, tệp cũ bị gỡ khỏi `goi/`.

## Gói giá nhiều tỉnh (từ 02/01/2027)

- Mỗi tỉnh một chuỗi: `chuoi` = `gia-<tỉnh>-sxd`, `ma` = `gia-<tỉnh>-<năm>-<tháng>`; tên tỉnh sau sáp nhập, không dấu, viết liền (`tayninh`, `dongnai`, `angiang`).
- Trường thêm: `tinh` {ma, ten}; `vung` = tên tỉnh; `khu_vuc` [các khu vực trong gói]; mỗi dòng `nh` (thep, ximang, da, cat, btn, nhua, bttp; nhóm khác thì bỏ trống) và `vc` (tai_mo, tai_kho, den_cong_trinh, khong_ro); `ky_ten` khi công bố theo quý, `ky` là tháng cuối quý; `bao_kg` khi bao xi măng khác 50 kg.
- Trường tùy chọn của dòng: `chi_cho` [tên huyện] khi Sở chỉ ghi giá cho một vài huyện trong khu vực `v` (không có là cả khu vực; tên huyện có thể trùng giữa các khu vực nên đọc cùng `v`); `nghi` là lý do khi nghi Sở ghi nhầm đơn vị. Ô `gc` vẫn ghi cùng nội dung bằng chữ. Giá chỉ có ở một vài huyện mà là giá đến công trình hoặc không rõ nơi giao thì bỏ dòng.
- Dòng không có ô `v` là áp dụng cả tỉnh. Có `v` thì phải nằm trong `khu_vuc` và trong danh sách khu vực của app, nếu không app từ chối cả gói.
- Giá khác nhau trong tỉnh mà app chưa chia được khu vực: bỏ dòng đó, không lấy trung bình.
- Tối đa 3.000 dòng và 2.000.000 byte một gói. Một gói quá cỡ làm app từ chối cả mục lục.
- Không đưa dầu diesel vào gói giá. Giá đã gồm thuế thì chưa phát hành.
- `cong-kiem/tam-giu.json` giới hạn chuỗi được phát hành khi phần mềm dùng chung chưa sẵn sàng. Xóa tệp là gỡ giới hạn.
- Đổi dạng gói hoặc mục lục thì báo các bên dùng chung kho trước.

### Giá lệch nhiều lần (giữ lại, không đăng)

- Trước `kiem.js them`, chạy `node cong-kiem/gia-lech.js <gói.json>`. Dòng có giá gấp từ 4 lần, hoặc chỉ bằng một phần tư trở xuống, so với giá giữa của các dòng cùng nhóm `nh`, cùng đơn vị thì bị tách ra, ghi vào `<gói>.giu-lai.json`; phần còn lại phát hành bình thường. Cổng từ chối gói còn dòng như vậy. Không sửa số, không sửa đơn vị của Sở.
- Giới hạn đã biết: không bắt được dòng ngoài 7 nhóm (ví dụ gạch ghi đơn vị m3), sai lệch dưới 4 lần, và nhóm có dưới 5 dòng cùng đơn vị. Dòng giữ lại có thể là giá đúng của quy cách đặc biệt: mở văn bản gốc xem trước khi kết luận.

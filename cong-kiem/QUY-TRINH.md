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

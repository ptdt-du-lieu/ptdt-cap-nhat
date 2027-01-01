# Kho cập nhật dữ liệu cho app Phân tích dự toán

Kho này chỉ chứa dữ liệu do cơ quan nhà nước công bố, đã tách thành gói để app tự tải:

- `muc-luc.json`: danh sách gói, số thứ tự, mã băm SHA-256 và cỡ của từng gói.
- `goi/`: gói văn bản định mức (`goi-van-ban`) và căn cứ dự báo giá (`can-cu-du-bao-gia`).
- `cong-kiem/`: chương trình kiểm gói trước khi phát hành và quy trình lập gói (`cong-kiem/QUY-TRINH.md`).
- `bang-so/`: bảng so cũ mới của từng gói, do cổng kiểm ghi.

Quy tắc:

1. Mỗi gói ghi rõ nguồn: cơ quan ban hành, số hiệu, ngày, đường dẫn bản gốc.
2. Gói đã phát hành không sửa nội dung. Cần sửa thì phát hành mã mới và ghi mã cũ vào `thu_hoi` kèm lý do.
3. Số thứ tự mục lục chỉ tăng.
4. App chỉ tải về, kiểm mã băm và kiểm dạng trước khi dùng. App không gửi dữ liệu nào lên kho.

Kho không chứa giá riêng, tên nhà cung cấp, tên dự án hay thông tin của người dùng app.

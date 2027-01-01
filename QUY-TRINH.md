
## Tên vật tư tương đương và phát hành lại (từ 01/01/2027)

- Bảng `cong-kiem/quy-tac/bang-ten-hcm-sxd.json` do người duyệt duyệt. Khi lập gói giá TP.HCM, thêm `--bang-ten cong-kiem/quy-tac/bang-ten-hcm-sxd.json` cho `tu-tim-nguon.js`: mỗi dòng được gắn tên khác theo nhóm đầu tiên khớp trong phụ lục của nó. Việc này không đổi con số nào.
- Tên của Sở không rơi vào nhóm nào thì bộ chuyển dừng và liệt kê. Không tự ghép: báo người duyệt xếp nhóm, sửa bảng, rồi chạy lại.
- Gói đã phát hành không sửa. Phát hành lại một kỳ: lập gói mã mới rồi `kiem.js them <gói> <bản đọc hai> --thu-hoi <mã cũ> --ly-do "<lý do>"`. Mã cũ rời mục lục, vào `thu_hoi_them`, tệp cũ bị gỡ khỏi `goi/`.

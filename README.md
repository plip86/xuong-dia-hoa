# Xưởng mẫu 3D

Trang web thiết kế mẫu rồi xuất file in 3D (3MF, STL). Hiện có sáu món: túi tài lộc (túi, chum, hồ lô), dê vàng Đinh Mùi, đĩa hoa (sen, mai, đào), mặt treo chuối kèm nhẫn theo cỡ nải, móc khóa chữ và thú có khớp in một lượt. Mở `index.html` qua máy chủ web là chạy, không cần cài gì.

Thêm món mới: viết phần dựng hình chạy ở luồng phụ, khai báo trong `MON` của `tho.js`, rồi khai báo bảng chỉnh bằng `XM.dangKy(...)` như `mon-treo.js`. Khung 3D, chữ, màu, soi in, xếp bàn và xuất file dùng chung.

Túi và dê do máy nặn `nan.wasm` dựng (C++ biên dịch sang WebAssembly), gọi qua `tet.js`.

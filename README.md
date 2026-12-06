# Dự toán tường rào

Ứng dụng tĩnh tiếng Việt. Mở bằng máy chủ HTTP (ví dụ `python -m http.server 8000`) hoặc trên GitHub Pages. Trình duyệt lưu bộ thông số gần nhất trên thiết bị.

Sơ đồ ước lượng chu vi ngoài 110,16 m từ sáu cạnh. Ranh chung dài 11,52 m nằm giữa hai thửa. Sơ đồ canvas minh họa vị trí cạnh và cập nhật nhãn chiều dài.

- Diện tích xây = (chu vi − tổng chiều rộng cổng) × chiều cao − diện tích trụ và ô thoáng.
- Gạch tính theo mô-đun mặt gạch cộng mạch vữa và số lớp. Vữa ước lượng từ thể tích thân tường trừ thể tích bao ngoài của viên gạch. Hai lớp dùng mô hình hai lớp song song có mạch giữa.
- Cát, đá, xi măng tính theo định mức nhập cho vữa và bê tông, cộng hao hụt. Số viên và số bao làm tròn lên, cát và đá làm tròn lên đến 0,01 m³.
- Ngày công tính từ năng suất xây và đổ bê tông, hoặc theo số ngày công nhập trực tiếp. Khoảng tổng tiền dùng hai mức công thấp/cao. Giá vật tư giữ nguyên trong cả khoảng.
- Bê tông, cấp phối, năng suất và kích thước thân tường mặc định là giả định để dự toán sơ bộ. Giá tham khảo và phạm vi tính ghi trong ứng dụng.

Ảnh nền thuộc kho [HuynhCoKho/kho-anh](https://github.com/HuynhCoKho/kho-anh).
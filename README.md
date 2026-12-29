# 墨韵练字 · HSK & Ký Túc Xá Trăng Máu 404

Hệ thống học viết và ôn tập từ vựng tiếng Trung HSK 3.0 (Cấp 1–3) phong cách thủy mặc giấy tuyên, tích hợp chế độ sinh tồn **血月宿舍 · Ký Túc Xá Trăng Máu 404** ngay trên trình duyệt.

## Cấu trúc thư mục

```text
.
├── index.html          # Trang chủ HTML, khung modal và nạp tài nguyên mô-đun
├── manifest.json       # Cấu hình PWA (tên ứng dụng, theme, icon)
├── sw.js               # Service Worker passthrough cho điều hướng & /rpg/
├── README.md           # Tài liệu cấu trúc repo
├── .gitignore          # Quy tắc bỏ qua file của Git
├── css/                # Toàn bộ stylesheet giao diện trang chủ (tách theo thứ tự cascade)
├── js/                 # Toàn bộ module JavaScript trang chủ (classic script, cầu nối RPG)
├── data/               # Dữ liệu JSON tĩnh (HSK 1–3 và sổ tay khẩu ngữ)
├── icons/              # Bộ icon PNG cho PWA, Android và iOS (apple-touch-icon)
└── rpg/                # Mini-game 血月宿舍 · 404 (engine, CSS, âm thanh, cốt truyện, assets)
```

## Lưu ý phát triển

- Chỉnh sửa giao diện và tính năng trong `index.html`, `css/`, `js/` và `rpg/`.
- Giữ nguyên `index.html`, `manifest.json` và `sw.js` ở thư mục gốc.
- Luôn dùng đường dẫn tương đối `./` (ví dụ `./css/...`, `./js/...`, `./data/...`, `./icons/...`, `./rpg/...`) để tương thích chuẩn khi triển khai trên GitHub Pages subpath `/hsktrvu-data/`.

# Nông trại đảo bay

Game nông trại trên đảo bay, làm bằng Phaser 3 + Vite, tối ưu cho điện thoại (màn hình dọc).

```bash
npm install
npm run dev      # mở địa chỉ Network trên điện thoại cùng Wi-Fi
npm run build    # xuất bản ra thư mục dist/
```

Mở trang với `?reset` để chơi lại từ đầu.

- `src/data.js`: cây trồng, vật nuôi, sản phẩm, giá, thời gian, cấp độ và giá mở rộng
- `src/FarmScene.js`: logic game
- `src/textures.js`: hình vẽ tạo bằng code (không cần file ảnh)
- `src/state.js`: lưu tiến trình, tạo đơn hàng và nhiệm vụ hằng ngày

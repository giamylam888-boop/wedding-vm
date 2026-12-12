# Thay đổi domain

## 1. Thêm domain trên Netlify
**Site configuration → Domain management → Add a domain** → nhập `thiepcuoi.ten-ban.vn` (hoặc domain gốc).

## 2. Trỏ DNS (tại nhà cung cấp domain: Mắt Bão, PA Vietnam, Tenten, Cloudflare…)
- Subdomain (`thiepcuoi.ten-ban.vn`): bản ghi **CNAME** `thiepcuoi` → `<site>.netlify.app`
- Domain gốc (`ten-ban.vn`): bản ghi **A** `@` → `75.2.60.5` (hoặc dùng Netlify DNS theo hướng dẫn trên màn hình).

Chờ DNS cập nhật (vài phút – 24 giờ). Netlify tự cấp HTTPS (Let's Encrypt).

## 3. Cập nhật cấu hình
1. Netlify → Environment variables: `VITE_PUBLIC_SITE_URL=https://thiepcuoi.ten-ban.vn` → **Trigger deploy**.
2. Supabase → Authentication → URL Configuration: đổi **Site URL**, thêm `https://thiepcuoi.ten-ban.vn/admin` vào Redirect URLs.
3. (Nếu dùng email tự động) xác minh domain gửi trên Resend và cập nhật `EMAIL_FROM`.

## 4. Lưu ý link đã gửi
Link cá nhân hóa có dạng `https://<domain>/invite/<token>`. Token không đổi khi đổi domain; link cũ `*.netlify.app/invite/<token>` vẫn hoạt động. Netlify có thể tự chuyển hướng domain phụ về domain chính (Domain management → Primary domain).

## 5. Làm mới ảnh chia sẻ
Zalo/Facebook lưu cache preview. Dán link mới vào [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) → **Scrape Again**.

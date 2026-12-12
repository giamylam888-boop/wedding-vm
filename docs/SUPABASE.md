# Kết nối Supabase – từng bước

## 1. Tạo project
1. Đăng nhập [supabase.com](https://supabase.com) → **New project**.
2. Đặt tên (vd `wedding`), mật khẩu database (lưu lại), Region: **Southeast Asia (Singapore)**.

## 2. Chạy migration
- Cách A (dễ nhất): **SQL Editor → New query** → dán toàn bộ nội dung `supabase/migrations/20261209000000_init.sql` → **Run**. Thấy “Success” là xong. Chạy lại nhiều lần không sao.
- Cách B (Supabase CLI):
  ```bash
  npx supabase login
  npx supabase link --project-ref <project-ref>
  npx supabase db push
  ```

Migration tạo: 9 bảng, RLS, các hàm RPC công khai/quản trị, bucket Storage `media`, policy Storage, Realtime cho RSVP & lời chúc.

Kiểm tra nhanh: **Table Editor** phải thấy `weddings`, `guests`, `invitations`, `rsvp_responses`, `wedding_wishes`…; **Storage** thấy bucket `media` (Public).

## 3. Lấy khóa API
**Project Settings → API**
- `Project URL` → `VITE_SUPABASE_URL`
- `Project API keys → anon / public` → `VITE_SUPABASE_ANON_KEY`

> Không dùng `service_role` ở bất kỳ đâu trong dự án này.

## 4. Cấu hình đăng nhập
- **Authentication → Providers → Email**: Enabled.
- **Authentication → Sign In / Up**: tắt **Allow new users to sign up** (để người lạ không tự tạo tài khoản).
- **Authentication → Users → Add user → Create new user**: nhập email + mật khẩu, tick **Auto Confirm User**.
- **Authentication → URL Configuration**:
  - Site URL: `https://<domain-của-bạn>`
  - Redirect URLs: thêm `https://<domain-của-bạn>/admin` và `http://localhost:5173/admin` (khi chạy local).

## 5. Đăng nhập lần đầu
Mở `/admin`, đăng nhập. Hệ thống tự tạo thiệp `main` với nội dung mẫu (Gia Mỹ & Bảo Việt · 21/02/2027 · Gold Valley) và gán bạn là chủ thiệp. Tài khoản khác đăng nhập sẽ bị từ chối.

## 6. (Tùy chọn) Nhiều thiệp trên một project
Mỗi website dùng một `VITE_WEDDING_SLUG` khác nhau (chữ thường, số, gạch ngang). Mỗi slug có một chủ riêng.

## Xử lý sự cố
| Hiện tượng | Cách xử lý |
|---|---|
| Trang công khai báo “Thiệp đang được chuẩn bị” | Chưa bấm **Xuất bản** trong editor |
| Upload lỗi “row-level security” | Chạy lại migration (policy Storage), đăng nhập đúng tài khoản chủ thiệp |
| Upload lỗi “mime type not allowed” | File không thuộc định dạng hỗ trợ; ảnh JPG/PNG/WebP, nhạc M4A/MP3/WAV/AAC, font TTF/OTF/WOFF/WOFF2 |
| RSVP không cập nhật realtime | Database → Publications → `supabase_realtime` phải chứa `rsvp_responses`, `wedding_wishes` (migration đã thêm) |
| “slug_owned_by_another_account” | Thiệp đã có chủ khác – đăng nhập đúng tài khoản, hoặc đổi `VITE_WEDDING_SLUG` |

# Sao lưu & khôi phục dữ liệu

## A. Sao lưu nhanh trong Editor (khuyến nghị làm thường xuyên)
**Cài đặt → Sao lưu & khôi phục → Tải bản sao lưu (.json)** – gồm: bản nháp, bản công khai, khách mời (kèm token), RSVP, lời chúc.

**Khôi phục từ file**: nạp thiết kế vào bản nháp (có thể hoàn tác) và tùy chọn nhập lại danh sách khách (khách nhập lại sẽ nhận link mới).

Ngoài ra: **Lịch sử phiên bản** tự lưu mỗi lần xuất bản (giữ 50 bản gần nhất) và bạn có thể “Lưu ảnh chụp bản nháp” bất kỳ lúc nào.

Xuất riêng: Khách mời/RSVP → Excel hoặc CSV; Lời chúc → CSV.

## B. Sao lưu toàn bộ database (pg_dump)
Supabase gói Free không có sao lưu tự động dài hạn – nên tự dump định kỳ.

Lấy chuỗi kết nối: **Project Settings → Database → Connection string → URI** (dùng *Session pooler* nếu mạng không hỗ trợ IPv6).

```bash
# Chỉ dữ liệu ứng dụng (schema public)
pg_dump "postgresql://postgres.<ref>:<password>@<host>:5432/postgres" \
  --schema=public --data-only --no-owner -f wedding-data-$(date +%F).sql

# Hoặc dùng Supabase CLI
npx supabase db dump --data-only -f wedding-data.sql
```

## C. Sao lưu ảnh, nhạc, font (Storage)
- Thủ công: **Storage → media** → tải từng thư mục.
- Bằng Supabase CLI (tính năng experimental):
  ```bash
  npx supabase storage cp -r ss:///media ./media-backup --experimental
  ```

## D. Khôi phục sang project mới
1. Tạo project mới, chạy migration (`docs/SUPABASE.md`), tạo tài khoản quản trị (**chưa** đăng nhập `/admin`).
2. Nạp dữ liệu, tạm tắt kiểm tra khóa ngoại/trigger vì `owner_id` cũ chưa tồn tại:
   ```bash
   psql "<connection-uri>" -c "set session_replication_role = replica;" -f wedding-data-YYYY-MM-DD.sql
   ```
3. Gán thiệp cho tài khoản mới (SQL Editor):
   ```sql
   update public.weddings set owner_id = (select id from auth.users where email = 'email-cua-ban@...');
   ```
4. Tải lại file Storage vào bucket `media` **giữ nguyên đường dẫn**. Nếu URL project đổi, thay URL cũ trong dữ liệu:
   ```sql
   update public.weddings
      set draft_config = replace(draft_config::text, 'https://OLD.supabase.co', 'https://NEW.supabase.co')::jsonb,
          published_config = replace(published_config::text, 'https://OLD.supabase.co', 'https://NEW.supabase.co')::jsonb;
   update public.media_assets set url = replace(url, 'https://OLD.supabase.co', 'https://NEW.supabase.co');
   ```
5. Cập nhật biến môi trường Netlify, build lại, đăng nhập `/admin` kiểm tra.

Token link cá nhân hóa nằm trong bảng `invitations` nên link đã gửi cho khách vẫn dùng được sau khi khôi phục.

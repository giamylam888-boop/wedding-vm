# 💌 Wedding Invitation & Editor

Thiệp cưới online phong cách **Korean Wedding · Modern Luxury · Pastel Watercolor** dành cho người Việt, gồm:

1. **Website thiệp mời** (`/`, `/invite/[token]`): phong thư tương tác có sáp niêm phong → lá thư cá nhân hóa → 11 section → nhạc nền.
2. **Wedding Editor** (`/admin` hoặc `/editor`): trình thiết kế trực quan kiểu Canva, quản lý khách mời, RSVP, lời chúc, media, phiên bản.

Mọi nội dung & thiết kế được lưu dưới dạng **dữ liệu có cấu trúc** trong Supabase – thay đổi không cần sửa code.

---

## Mục lục

- [Tính năng](#tính-năng)
- [Công nghệ & cấu trúc thư mục](#công-nghệ--cấu-trúc-thư-mục)
- [Cài đặt nhanh (chạy trên máy)](#cài-đặt-nhanh-chạy-trên-máy)
- [Kết nối Supabase](#kết-nối-supabase) → chi tiết: [`docs/SUPABASE.md`](docs/SUPABASE.md)
- [Deploy lên Netlify](#deploy-lên-netlify)
- [Tạo tài khoản quản trị](#tạo-tài-khoản-quản-trị)
- [Quy trình sử dụng từ A → Z](#quy-trình-sử-dụng-từ-a--z)
- [Nhạc nền & codec M4A](#nhạc-nền--codec-m4a)
- [Font tiếng Việt](#font-tiếng-việt)
- [Thay đổi domain](#thay-đổi-domain) → [`docs/DOMAIN.md`](docs/DOMAIN.md)
- [Sao lưu & khôi phục](#sao-lưu--khôi-phục) → [`docs/BACKUP.md`](docs/BACKUP.md)
- [Bảo mật](#bảo-mật)
- [Kiểm thử luồng hoàn chỉnh](#kiểm-thử-luồng-hoàn-chỉnh)
- [Ghi chú thiết kế dữ liệu](#ghi-chú-thiết-kế-dữ-liệu)

---

## Tính năng

**Khách mời**
- Section 00 – Phong thư giấy mỹ thuật, sáp hình trái tim/tròn/hoa có chữ viết tắt, nếp gấp, hoa màu nước. Chạm → sáp rung → nắp mở 3D → thư trượt lên → lá thư mở rộng → **nhạc phát ngay trong cú chạm** (đúng chính sách autoplay Safari/Chrome).
- Link cá nhân hóa `/invite/[token]`: tên khách hiển thị tự động trên lá thư (“chị Phương Anh”, “gia đình anh Minh & chị Lan”), RSVP tự nhận diện khách.
- Hero full-width với mask hòa tan cạnh dưới/hai bên, lớp phủ, nhiều lớp chữ kéo thả, focal point riêng mobile/desktop, parallax.
- Cô dâu & chú rể (6 layout), Ngày cưới & địa điểm (nhiều sự kiện, âm lịch tự tính, bản đồ, chỉ đường, lưu lịch Google/.ics, lịch tháng đánh dấu trái tim), Đếm ngược theo múi giờ (không bao giờ âm), Timeline với **bộ icon vẽ tay SVG tự thiết kế** (ngang/dọc/zigzag), Love Quote chèn ở bất kỳ đâu, Album 6 chế độ (carousel, slideshow crossfade, editorial, masonry, polaroid, film strip) + xem toàn màn hình có **pinch-to-zoom**, Lời chúc (duyệt trước), RSVP (ẩn trường khi không tham dự, hạn chót), Quà cưới (popup, QR do bạn tải lên, sao chép STK), Lời cảm ơn.
- Responsive mobile-first, safe-area cho tai thỏ, không tràn ngang, tôn trọng `prefers-reduced-motion`.

**Quản trị**
- Editor 3 cột (desktop) / bottom sheet (mobile). Live preview Mobile/Tablet/Desktop.
- Section: thêm, xóa, nhân bản, ẩn/hiện, kéo thả sắp xếp, đổi tên, section trống, chèn quote, **lưu thành mẫu**, đặt lại mặc định.
- Thành phần (trong section trống): Heading, Paragraph, Text, Image, Album, Button, Divider, Illustration, Hoa màu nước, Icon, Countdown, Timeline, Calendar, Map, RSVP, Guestbook, QR Code, Audio, Spacer – kéo thả vị trí, kích thước, căn chỉnh, xoay, z-index, nhân bản, khóa, ẩn, xóa.
- Style Editor theo section: nền, ảnh nền, lớp phủ, màu chữ/nút/icon/họa tiết, padding, margin, độ rộng, bo góc, viền, bóng, image mask, animation + thời lượng + độ trễ.
- Bảng màu: 6 theme có sẵn + HEX tùy chỉnh + lưu theme riêng.
- Font Picker: tìm kiếm, phân loại, xem trước, chọn font + weight cho **từng đoạn chữ**, cỡ chữ mobile/desktop, giãn chữ, giãn dòng, căn lề, transform, màu, nghiêng, độ trong suốt, đổ bóng. Upload font riêng (TTF/OTF/WOFF/WOFF2).
- Undo/Redo (Ctrl/⌘+Z, Ctrl/⌘+Shift+Z), Auto Save, Lưu nháp (Ctrl/⌘+S), Xuất bản, Gỡ xuất bản, Lịch sử phiên bản & khôi phục. **Bản nháp không bao giờ xuất hiện trên trang công khai** trước khi xuất bản.
- Media Library: upload hàng loạt (tự tối ưu WebP ≤ 2400px), xem trước, đổi tên, **thay thế (cập nhật mọi nơi đang dùng)**, xóa.
- Khách mời: thêm/sửa/xóa, nhập Excel/CSV, xuất Excel/CSV, link token ngẫu nhiên, tạo lại link, mẫu tin nhắn, chia sẻ Zalo/Messenger/Email (chỉ khi bạn bấm), gửi email tự động qua Resend (tùy chọn), theo dõi đã gửi/đã mở.
- RSVP: thống kê đầy đủ, lọc, cập nhật thời gian thực, xuất Excel/CSV.
- Lời chúc: duyệt, ẩn, xóa, tìm kiếm, xuất CSV.
- SEO & chia sẻ: title, description, favicon, ảnh OG… chèn **phía server** (Netlify Edge Function) để Zalo/Messenger/Facebook hiển thị đúng.

---

## Công nghệ & cấu trúc thư mục

React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · Motion · dnd-kit · Embla Carousel · Supabase (DB, Auth, Storage, Realtime) · Netlify (hosting, Edge Function, Function).

```
├─ index.html                     # có placeholder <!--SEO_START--> cho edge function
├─ netlify.toml                   # build, SPA redirect, headers bảo mật
├─ netlify/
│  ├─ edge-functions/meta.ts      # chèn Open Graph từ bản đã xuất bản
│  └─ functions/send-invite.mts   # gửi email mời (Resend) – chỉ khi admin bấm
├─ supabase/migrations/…_init.sql # schema + RLS + RPC + Storage + Realtime
├─ src/
│  ├─ config/                     # types (schema thiết kế), defaults (dữ liệu mẫu), themes
│  ├─ lib/                        # supabase, api, media, fonts (kiểm tra dấu), audio, time, lunar, exporters
│  ├─ components/art/             # hoa màu nước & icon vẽ tay (SVG nguyên bản)
│  ├─ invitation/                 # giao diện khách: Envelope, 12 loại section, primitives
│  ├─ pages/PublicPage.tsx        # / và /invite/:token
│  └─ editor/                     # AdminApp, EditorPage, panels, pages (khách, RSVP, lời chúc, cài đặt)
└─ docs/                          # SUPABASE.md, DOMAIN.md, BACKUP.md
```

---

## Cài đặt nhanh (chạy trên máy)

Yêu cầu: Node.js 20+ (khuyến nghị 22).

```bash
npm install
cp .env.example .env      # điền VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
npm run dev               # http://localhost:5173  ·  editor: http://localhost:5173/admin
npm run build             # kiểm tra TypeScript + build vào dist/
```

> Chưa điền Supabase: trang công khai chạy **chế độ xem mẫu** có banner thông báo; RSVP/lời chúc hiển thị rõ “chưa kết nối máy chủ” – không giả lập gửi thành công. Trang `/admin` hướng dẫn kết nối.

---

## Kết nối Supabase

Tóm tắt (chi tiết từng bước trong [`docs/SUPABASE.md`](docs/SUPABASE.md)):

1. Tạo project tại [supabase.com](https://supabase.com) (region gần Việt Nam: Singapore).
2. **SQL Editor** → dán toàn bộ `supabase/migrations/20261209000000_init.sql` → **Run**. File chạy lại an toàn nhiều lần.
3. **Project Settings → API**: copy `Project URL` → `VITE_SUPABASE_URL`, `anon public` key → `VITE_SUPABASE_ANON_KEY`.
4. **Authentication → Providers → Email**: bật Email; **Authentication → Sign In / Up**: TẮT “Allow new users to sign up” (chỉ bạn tạo tài khoản).
5. **Authentication → URL Configuration**: Site URL = domain của bạn; thêm `https://<domain>/admin` vào Redirect URLs (cho “Quên mật khẩu”).

Migration tạo sẵn bucket Storage `media` (đọc công khai, chỉ chủ thiệp được ghi, tối đa 25MB/file) và bật Realtime cho RSVP/lời chúc.

---

## Deploy lên Netlify

1. Đẩy mã nguồn đã giải nén lên GitHub. Thư mục `src/` phải nằm cạnh `package.json`; chỉ tải tệp ZIP lên sẽ không đủ để Netlify build.
2. Netlify → **Add new site → Import from Git** → chọn repo. Build command `npm run build`, publish `dist` (đã có trong `netlify.toml`).
3. **Site configuration → Environment variables** – thêm:

| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `VITE_SUPABASE_URL` | ✓ | URL project Supabase |
| `VITE_SUPABASE_ANON_KEY` | ✓ | anon key (công khai, an toàn – bảo vệ bằng RLS) |
| `VITE_WEDDING_SLUG` | | mặc định `main` |
| `VITE_PUBLIC_SITE_URL` | khuyến nghị | `https://thiepcuoi.ten-ban.vn` – dùng tạo link mời & og:url |
| `RESEND_API_KEY` | | để bật gửi email tự động |
| `EMAIL_FROM` | | ví dụ `Gia Mỹ & Bảo Việt <moi@ten-ban.vn>` (domain đã xác minh trên Resend) |

4. **Deploys → Trigger deploy** (biến `VITE_*` được nhúng lúc build nên phải build lại sau khi đổi).
5. Mở `https://<site>.netlify.app/admin` để đăng nhập.

> ⚠️ Không bao giờ thêm `service_role` key vào Netlify hay frontend. Dự án không cần key này.

---

## Tạo tài khoản quản trị

Supabase → **Authentication → Users → Add user → Create new user** (email + mật khẩu, tick “Auto Confirm User”). Đăng nhập tại `/admin`: tài khoản **đầu tiên** đăng nhập sẽ trở thành chủ thiệp `main` (các tài khoản khác bị từ chối). Muốn cô dâu và chú rể cùng quản trị, dùng chung một tài khoản.

---

## Quy trình sử dụng từ A → Z

1. **Đăng nhập** `/admin`.
2. **Thiết kế** (tab Thiết kế): chọn “Giao diện chung” để đặt tên, ngày, bảng màu, font; chỉnh Phong thư; bấm từng section để sửa nội dung (tab *Nội dung*) và kiểu dáng (tab *Kiểu dáng*). Kéo trực tiếp chữ trên ảnh bìa để đặt vị trí.
3. **Upload ảnh & nhạc**: nút “Chọn / tải ảnh” trong từng ô ảnh; nhạc ở **Cài đặt → Nhạc nền**.
4. **Thêm khách** (tab Khách mời): thêm tay hoặc **Nhập Excel/CSV** (bấm “Tải file mẫu” để có đúng tên cột).
5. **Xuất bản**: nút “Xuất bản” góc trên phải. Mỗi lần xuất bản được lưu vào Lịch sử phiên bản.
6. **Gửi link cá nhân hóa**: tab Khách mời → “Gửi” → sao chép tin nhắn / mở Zalo / Messenger / email. Hệ thống **không tự gửi** khi bạn chưa bấm.
7. **Khách mở thiệp** → chạm phong thư → xem thiệp → RSVP → gửi lời chúc.
8. **Nhận dữ liệu**: tab RSVP (cập nhật realtime) và Lời chúc (duyệt rồi mới hiện công khai).

Biến dùng trong mọi ô chữ: `{bride}` `{groom}` `{guest}` `{date}`.

---

## Nhạc nền & codec M4A

- Hỗ trợ M4A (ưu tiên), MP3, WAV, AAC. Một phần tử `<audio>` duy nhất sống suốt phiên → không phát lại khi cuộn, có fade-in/out, lặp, âm lượng, nút nổi, ghi nhớ bật/tắt trong phiên.
- Nếu trình duyệt chặn phát, khách thấy nút “Chạm để bật nhạc”.
- **Cài đặt → Nhạc nền → Kiểm tra codec**: chọn file trên máy để trình duyệt thử giải mã thật trước khi tải lên.
- M4A dùng **ALAC** hoặc **HE-AACv2** có thể lỗi trên một số Android. Chuyển sang AAC-LC:

```bash
ffmpeg -i input.m4a -c:a aac -b:a 160k -ar 44100 -movflags +faststart output.m4a
# hoặc MP3
ffmpeg -i input.m4a -c:a libmp3lame -b:a 192k output.mp3
```

---

## Font tiếng Việt

- Thư viện: Playfair Display, Cormorant Garamond, Bodoni Moda, Lora, Noto Serif Display, EB Garamond, Prata · Be Vietnam Pro, Montserrat, Manrope, Inter, Mulish, Lexend, Noto Sans · Dancing Script, Great Vibes, Allura, Pacifico, Charm, Pattaya.
- **Kiểm tra thực tế** (`src/lib/fonts.ts`): mỗi font × mỗi weight được tải rồi đo từng ký tự có dấu (ă â đ ê ô ơ ư + 5 thanh, cả chữ hoa) với 3 font dự phòng khác nhau. Glyph thiếu → chiều rộng khác nhau → font/weight đó **tự ẩn** khỏi Font Picker. Font tải lên cũng được kiểm tra như vậy.
- `font-synthesis-weight: none` tránh trình duyệt tự “làm đậm giả” gây lệch dấu; mỗi font có chuỗi dự phòng cùng nhóm hỗ trợ tiếng Việt.

---

## Thay đổi domain

Xem [`docs/DOMAIN.md`](docs/DOMAIN.md): thêm domain trong Netlify, trỏ DNS, cập nhật `VITE_PUBLIC_SITE_URL` + Supabase Site URL, build lại.

## Sao lưu & khôi phục

Xem [`docs/BACKUP.md`](docs/BACKUP.md): sao lưu 1-click trong **Cài đặt → Sao lưu** (JSON), `pg_dump` toàn bộ DB, tải Storage, khôi phục.

---

## Bảo mật

- **Row Level Security** bật trên mọi bảng; chỉ chủ thiệp (owner) đọc/ghi trực tiếp. Khách (anon) **không có quyền bảng nào** – chỉ gọi các hàm RPC giới hạn:
  - `get_published_wedding` (chỉ bản đã xuất bản), `get_invitation` (theo token), `submit_rsvp`, `submit_wish`, `get_public_wishes` (chỉ lời chúc đã duyệt).
- Token khách: 18 byte ngẫu nhiên (`gen_random_bytes`) dạng base64url – không chứa thông tin cá nhân.
- Chống spam/trùng: honeypot + thời gian tối thiểu ở client; giới hạn tần suất theo thiết bị và toàn cục, gộp phản hồi trùng, chặn link trong lời chúc, giới hạn độ dài, loại ký tự điều khiển ở server. Nội dung hiển thị qua React (tự escape).
- Metadata công khai không chứa tên khách/RSVP; trang `/invite/*` và `/admin` gửi `X-Robots-Tag: noindex`.
- Storage: chỉ chủ thiệp ghi vào thư mục `<wedding_id>/…`.

---

## Kiểm thử luồng hoàn chỉnh

Đăng nhập quản trị → Thiết kế thiệp → Upload ảnh và nhạc → Thêm khách mời → Xuất bản → Tạo link cá nhân hóa → Khách mở thiệp (thử trên iPhone Safari, Android Chrome, và mở link từ Zalo/Messenger) → Xác nhận tham dự → Gửi lời chúc → Quản trị nhận dữ liệu (RSVP realtime, duyệt lời chúc) → Kiểm tra lời chúc đã duyệt hiển thị công khai.

Gợi ý kiểm tra chia sẻ: dán link vào [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) để xem ảnh/tiêu đề OG.

---

## Ghi chú thiết kế dữ liệu

| Bảng | Nội dung |
|---|---|
| `weddings` | Wedding settings: `draft_config` (bản nháp) & `published_config` (bản công khai) |
| `themes` | bảng màu tự lưu |
| `section_templates` | section (kèm elements) lưu thành mẫu |
| `media_assets` | thư viện media (file nằm ở Storage bucket `media`) |
| `guests` | khách mời |
| `invitations` | token link cá nhân hóa, trạng thái gửi/mở (tự tạo khi thêm khách) |
| `rsvp_responses` | xác nhận tham dự |
| `wedding_wishes` | lời chúc (pending/approved/hidden) |
| `published_versions` | lịch sử phiên bản (xuất bản + ảnh chụp) |

**Sections, Elements và Gift settings** được lưu như dữ liệu JSON có kiểu chặt chẽ (`src/config/types.ts`) bên trong `draft_config`/`published_config` thay vì bảng riêng. Lý do: bản nháp và bản công khai phải tách biệt hoàn toàn và xuất bản/khôi phục nguyên khối trong một giao dịch – nếu thông tin quà cưới hay section nằm ở bảng riêng, mọi chỉnh sửa sẽ lộ ra trang công khai ngay lập tức. Section mẫu tái sử dụng được lưu riêng ở `section_templates`.

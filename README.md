<div align="center">

<img src="icons/128.png" width="96" alt="Ép Học">

# Ép Học

**Extension Chrome/Edge ép bạn học thật: 20 phút học mới được lướt mạng.**
TOEIC · IELTS · giao tiếp · tiếng Trung · Pomodoro · thú cưng đồng hành

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue) ![Phiên bản](https://img.shields.io/badge/version-0.6.0-green) ![Không cần mạng](https://img.shields.io/badge/offline-100%25-orange) ![Không build](https://img.shields.io/badge/build-không_cần-lightgrey)

### ⭐ Nếu Ép Học giúp được bạn, hãy cho repo này 1 sao nhé! ⭐
Một cú bấm **Star** ở góc trên bên phải là cách miễn phí và nhanh nhất để ủng hộ tác giả, và giúp nhiều bạn học viên khác tìm thấy dự án.

</div>

---

## Ép Học là gì?

Ép Học là extension dành cho người **hay lướt Facebook, TikTok, YouTube thay vì học**, nhất là khi sắp thi TOEIC. Mỗi ngày bạn phải hoàn thành nhiệm vụ học thì các trang giải trí mới mở. Nếu cần nghỉ thì có lối thoát hợp lý (vé khẩn cấp, ngày khó khăn), nhưng không thể lách dễ dàng.

Mọi dữ liệu nằm trên máy bạn (`chrome.storage` và IndexedDB). Không tài khoản, không máy chủ, không theo dõi. Viết bằng JavaScript thuần (ES modules), **không cần build**.

## Cài đặt (1 phút)

1. Tải mã nguồn: bấm **Code → Download ZIP** (hoặc tải file `ep-hoc-v6.zip` ở mục Releases), rồi giải nén.
2. Mở `chrome://extensions` (Edge: `edge://extensions`), bật **Developer mode**.
3. Bấm **Load unpacked**, chọn thư mục vừa giải nén (thư mục có file `manifest.json`).
4. Bấm icon tia chớp trên thanh công cụ → **Bắt đầu thiết lập** (3 phút).

> Gỡ extension sẽ xóa sạch dữ liệu. Hãy dùng **Cài đặt → Xuất sao lưu** trước khi gỡ.

---

## Review tính năng

### 1. Hôm nay: nhiệm vụ rõ ràng, có đếm ngược kỳ thi

Mở app là thấy ngay hôm nay phải làm gì: phiên A (ôn thẻ → học từ → game), phiên B (Speaking/Writing), phiên thưởng C (nghe + EQ/phản biện). Có đếm ngày tới kỳ thi, câu nhắc kiểu huấn luyện viên, chuỗi ngày, XP và cấp độ. Ngày mệt thì bấm **Ngày lười** để làm bản mini 5 thẻ và vẫn giữ chuỗi.

![Hôm nay](docs/screenshots/01-home.png)

### 2. Lộ trình và Luyện tập

5 khóa (TOEIC Nói–Viết, TOEIC Nghe–Đọc, IELTS, HSK hệ cũ, HSK 3.0), tổng 28 chặng, 121 bài học. Mỗi bài đi theo thứ tự đọc → luyện → làm bài mới. Mục Luyện tập gom mọi kỹ năng ở một chỗ.

| Lộ trình | Luyện tập |
|---|---|
| ![Lộ trình](docs/screenshots/02-path.png) | ![Luyện tập](docs/screenshots/03-practice.png) |

### 3. Học từ mới và ôn thẻ lặp lại ngắt quãng

Học từ chấm đúng/sai ngay từng câu qua 3 chặng (chọn nghĩa → gõ lại → tự đặt câu). Thẻ được ôn theo thuật toán **Leitner** nên từ khó quay lại nhiều hơn.

![Học từ mới](docs/screenshots/05-learn.png)

### 4. Thiết kế tự học: học đúng từ bạn đang cần

Tải file mẫu Excel, nhờ Gemini/ChatGPT điền theo danh sách từ của bạn (lời nhắn có sẵn, bấm sao chép), rồi tải file kết quả lên. Từ của bạn được ưu tiên trong "Học từ mới".

![Thiết kế tự học](docs/screenshots/04-design.png)

### 5. Speaking, Writing, Listening cho TOEIC

Mỗi kỹ năng có bài theo đúng dạng đề (Read a text aloud, Describe a picture, Respond to questions; viết câu theo cảnh, trả lời email; nghe Part 2, Part 5...).

| Speaking | Writing | Listening |
|---|---|---|
| ![Speaking](docs/screenshots/07-speaking.png) | ![Writing](docs/screenshots/08-writing.png) | ![Listening](docs/screenshots/09-listening.png) |

### 6. Mini game, tư duy phản biện, EQ, tiếng Trung

Game phản xạ 10 giây, trắc nghiệm nhanh, điền chỗ trống. Thợ săn ngụy biện luyện tư duy phản biện; các tình huống EQ giúp xử lý chuyện bất ngờ khi giao tiếp. Tiếng Trung có pinyin, thanh điệu và bộ HSK1 nền tảng.

| Game | Phản biện |
|---|---|
| ![Game](docs/screenshots/06-games.png) | ![Phản biện](docs/screenshots/10-critical-thinking.png) |

| EQ | Tiếng Trung |
|---|---|
| ![EQ](docs/screenshots/11-eq.png) | ![Tiếng Trung](docs/screenshots/12-chinese.png) |

### 7. Chat bạn bè: học cách nhắn như người bản xứ

Tình huống nhắn tin theo vùng (Mỹ, Anh, Úc, Singapore, Trung Quốc, Đài Loan), từ điển slang, so sánh giữa các vùng, đố nhanh và bài học văn hóa chat. Từ nào hay thì bấm lưu vào thẻ ôn. Nội dung nhạy cảm bị ẩn mặc định, bật bằng "Nội dung 18+".

![Chat bạn bè](docs/screenshots/13-chat.png)

### 8. Focus: Pomodoro, nhạc học bài, chặn mạng xã hội (mới ở v6)

Trang Focus lấy cảm hứng từ các web học Pomodoro và "study together":

- **Pomodoro** Tập trung / Nghỉ ngắn / Nghỉ dài, tự chuyển pha, chuông báo, giờ còn lại hiện trên tiêu đề tab. Chạy theo mốc thời gian nên đóng mở lại tab vẫn đúng. Có mẫu 25/5, 50/10, 90/20, 15/3 hoặc tự đặt.
- **Việc cần làm** kèm số pomodoro dự kiến; mỗi phiên xong tính cho việc đang chọn.
- **5 theme động**: Mưa đêm, Quán cafe, Rừng sương, Hoàng hôn, Vũ trụ; có toàn màn hình.
- **9 loại âm thanh** tự tạo trong máy (lofi 3 kiểu, mưa, quán cafe, lò sưởi, sóng biển, rừng, gió, gõ phím, ồn nâu), trộn được nhiều loại cùng lúc và vẫn phát khi chuyển trang.
- **Nhạc YouTube**: dán link video/playlist để phát ngay trong trang Focus, lưu danh sách yêu thích.
- **Chặn khi Focus**: Facebook, Messenger, YouTube, TikTok, Instagram, X, Reddit, Threads, Douyin bị chặn trong phiên tập trung; muốn dừng sớm phải gõ câu xác nhận.

![Focus](docs/screenshots/17-focus.png)

![5 theme động và popup](docs/screenshots/focus-themes.png)

| Bảng việc, âm thanh, YouTube, thống kê | Trang chặn khi đang Focus |
|---|---|
| ![Công cụ Focus](docs/screenshots/18-focus-tools.png) | ![Trang chặn](docs/screenshots/19-focus-blocked.png) |

### 9. Phần thưởng: túi mù và thú cưng đồng hành

Mỗi lần lên cấp (cấp 1 → 200) bạn nhận 1 túi mù. Mỗi lần mở: 10% ra thú cưng, 40% là hiệu ứng bất ngờ (danh sách được giấu), còn lại là "chúc bạn may mắn lần sau". **Bảo hiểm 20 lần**: sau 19 lần không ra pet, lần thứ 20 chắc chắn có. Tỉ lệ được công khai ngay trong app.

Có 10 thú cưng và 1 pet ẩn dành cho người đạt cấp 200. Thẻ có **viền kim loại theo độ hiếm** (đồng, bạc, vàng, kim cương, cầu vồng, thiên hà). Thú cưng tự đi dạo, trèo tường, ăn chữ, đuổi con trỏ, dỗi khi không được vuốt ve, và có bánh thưởng để chăm sóc.

![Túi mù](docs/screenshots/16-rewards-demo.png)

> Ảnh trên chụp ở chế độ xem thử dành cho nhà phát triển (xé vô hạn, không đụng dữ liệu thật). Người dùng thường không thấy chế độ này.

### 10. Tiến độ và Cài đặt

Thống kê theo kỹ năng, nhật ký chuỗi, mục tiêu XP mỗi ngày. Cài đặt cho phép đổi mục tiêu thi, trình độ, danh sách trang bị chặn, lối thoát khẩn cấp, giảm hiệu ứng chuyển động, sao lưu/khôi phục.

| Tiến độ | Cài đặt |
|---|---|
| ![Tiến độ](docs/screenshots/14-stats.png) | ![Cài đặt](docs/screenshots/15-settings.png) |

### 11. Popup và chặn trang

Bấm icon extension để thấy đếm ngược kỳ thi, nhiệm vụ hôm nay, nút bắt đầu phiên, trạng thái Focus và trạng thái chặn. Trang bị chặn nói rõ bạn phải làm gì để mở, kèm các lối thoát có kiểm soát.

---

## Kỹ thuật

- **Manifest V3**, không bundler, không dependency; phông Inter nhúng sẵn.
- Chặn trang bằng **declarativeNetRequest** (luật động do service worker quản lý, chỉ chặn `main_frame` nên khung nhúng YouTube trong Focus vẫn chạy).
- **Leitner SRS**, XP/cấp độ (cấp 1–200), chuỗi ngày (ngày đổi lúc 04:00).
- Âm thanh Focus là **WebAudio tổng hợp** (không có file âm thanh), theme động vẽ bằng canvas.
- Nội dung học nằm trong **gói tri thức** JSON (`packs/`); bạn có thể nhập thêm gói của mình, xem [`docs/PACK_FORMAT.md`](docs/PACK_FORMAT.md). Công cụ kiểm tra gói: `python3 tools/pack_tool.py validate <thư mục>`.
- Lịch sử phiên bản: [`docs/CHANGELOG.md`](docs/CHANGELOG.md).

## Lưu ý trung thực

- Nội dung học do AI soạn, **chưa có chuyên gia rà soát** (app ghi rõ điều này). App không quy đổi ra điểm TOEIC/HSK. Đề chính thức của ETS/IIBC không được đóng gói.
- Nội dung chat bạn bè là bản nháp, cần người bản xứ rà soát trước khi tin tuyệt đối.
- Phát YouTube trong Focus dùng khung nhúng chính thức; một số video bị chủ kênh tắt nhúng sẽ không phát được.
- Âm thanh Focus là âm tổng hợp, không phải thu âm thật.
- Chưa kiểm thử với micro và âm thanh thật trong môi trường tự động.

## Đóng góp

Mở issue hoặc pull request đều được. Báo lỗi kèm phiên bản Chrome và các bước tái hiện là tốt nhất.

## Ủng hộ tác giả

⭐ **Cho repo 1 sao** là cách ủng hộ đơn giản nhất.
☕ Muốn gửi cafe: mở extension → mục "Gửi cafe cho tác giả" ở chân thanh bên.

---

<div align="center">

Làm bằng nhiều ly cafe và nhiều lần bị TikTok kéo đi mất. Chúc bạn thi tốt! 🚀

**[⭐ Star repo này](https://github.com/nguyentiendat190405/ep-hoc)** nếu bạn thấy hữu ích.

</div>

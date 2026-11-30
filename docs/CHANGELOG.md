# Lịch sử phiên bản (v1–v6)

Ghi chú chi tiết từng bản của Ép Học.


Extension Chrome/Edge (Manifest V3, không cần mạng, dữ liệu lưu trên máy).

## Cài đặt (1 phút)
1. Giải nén thư mục này.
2. Mở `chrome://extensions` (Edge: `edge://extensions`), bật **Developer mode**.
3. Bấm **Load unpacked**, chọn thư mục `ep-hoc`.
4. Bấm icon tia chớp trên thanh công cụ, chọn **Bắt đầu thiết lập** (3 phút).

## Cách dùng
- Mỗi ngày làm đủ số phiên 20 phút (mặc định 2). Xong thì các trang bị chặn được mở.
- Ngày lười: bản mini 5 thẻ + nói 30 giây vẫn giữ chuỗi.
- Lối thoát: vé khẩn cấp (15 phút, 2 lần/ngày), ngày khó khăn (1 lần/7 ngày), tắt chặn trong Cài đặt (sau 5 phút).
- Gỡ extension sẽ xóa sạch dữ liệu. Hãy dùng Cài đặt → Xuất sao lưu.


---

## Bản v2 – những gì mới

- **Kho tri thức** (`Kho tri thức` ở thanh bên): mọi nội dung học (từ vựng, câu giao tiếp, tiếng Trung, Part 2/5, Speaking, Writing, EQ, phản biện) giờ lấy từ *gói* thay vì mã cứng. Gói lõi `packs/core` đi kèm; bạn nhập thêm gói ngoài bằng JSON/JSONL (xem `docs/PACK_FORMAT.md`).
- **Chuẩn đầu ra + bằng chứng**: mỗi câu gắn với chuẩn đầu ra; kết quả ghi thành 3 loại riêng (luyện tập / bài mới / thi thử). Không quy đổi ra điểm TOEIC/HSK.
- **Thi thử** (`Kho → Thi thử`): có đồng hồ, không gợi ý, nghe một lần.
- **Hội thoại tự do**: lượt gõ câu trả lời, app kiểm tra thông tin bắt buộc rồi nhân vật đáp lại.
- **Phiên nhanh 3 phút** (mở khóa tạm, tối đa 2 lần/ngày) và **ngoại lệ cuộc gọi/việc thật** (chỉ mở đúng 1 trang, tối đa 30 phút, phải ghi mục đích, sau đó ghi lại câu bị bí).
- **Service worker** chắc hơn: luật chặn id từ 1000, chỉ cập nhật phần thay đổi, tuần tự hoá, chỉ đá tab của trang vừa bị chặn.
- **Trang chặn** nêu rõ việc cần làm (phiên nào, bao lâu) và thống kê số lần bị chặn.
- **Gửi cafe**: mục ủng hộ tác giả. Điền `REPO_URL` trong `js/config.js` khi bạn đã đăng repo.
- Gói mẫu để thử nhập: `packs-sample/`. Công cụ kiểm tra/gộp gói: `python3 tools/pack_tool.py validate|bundle <thư mục>`.

### Lưu ý trung thực
Nội dung của gói lõi do AI soạn, chưa có chuyên gia rà soát (được ghi rõ trong app). Đề chính thức của ETS/IIBC không được đóng gói; chỉ có liên kết tham khảo. Khi bạn có tài liệu uy tín và đúng giấy phép, hãy đóng thành gói mới.


---

## Bản v3 – tích hợp kho tri thức, Thiết kế tự học, giao diện mới

- **Lộ trình** (thanh bên → Lộ trình): 5 khóa lấy từ kho tri thức v3 (TOEIC Nói–Viết, TOEIC Nghe–Đọc, IELTS, HSK hệ cũ, HSK 3.0), tổng 28 chặng, 121 bài học, 261 câu. Mỗi bài: đọc → bài luyện → bài mới. Có bài kiểm tra theo chặng. Tiến độ ghi theo mục tiêu (chưa luyện / đã luyện / làm được trên bài mới), không quy đổi ra điểm thi.
- **Thiết kế tự học**: tải `templates/Ep-Hoc-Mau-Tu-Vung.xlsx`, nhờ Gemini/ChatGPT điền theo danh sách từ của bạn (lời nhắn có sẵn, bấm sao chép), tải file kết quả lên để thêm vào bộ học. Từ của bạn được ưu tiên trong "Học từ mới".
- **Thanh bên gọn còn 6 mục**: Hôm nay, Lộ trình, Luyện tập, Thiết kế tự học, Tiến độ, Cài đặt (và liên kết Gửi cafe ở chân).
- **Giao diện mới**: phông Inter nhúng sẵn, tông tím–vàng, nút nổi, thẻ bo tròn, chế độ sáng/tối.
- Màn Kho cũ không còn trên thanh bên (vẫn truy cập được bằng `#/kho`). Tài liệu gốc của kho v3 ở `docs/kho-v3/`.

Nội dung kho v3 do biên soạn riêng, đang chờ biên tập chuyên môn; app không hiển thị "đạt" hay điểm quy đổi. Tài liệu nguồn (sách, đề của ETS, IIBC, CTI, Cambridge...) chỉ là liên kết tham khảo.

## Bản v4 – logo, túi mù thú cưng, chat bạn bè, thêm bài tập

- **Logo mới** thay cho biểu tượng cũ: icon extension (16/48/128), thanh bên, popup, trang chặn.
- **XP và cấp độ thật**: cấp 1–200, XP để lên cấp L→L+1 = 60 + 8L (cấp 200 ≈ 171.000 XP tích lũy). XP đến từ ôn thẻ, học từ mới, game, speaking/writing, nhiệm vụ ngày. Lên cấp có toast, pháo hoa, và 1 túi mù.
- **Chuỗi ngày**: tính khi XP kiếm được trong ngày đạt mục tiêu (mặc định 40 XP, đổi trong Cài đặt) hoặc xong nhiệm vụ ngày. Ngày đổi lúc 04:00. Mốc chuỗi có thưởng.
- **Phần thưởng (túi mù)**: mỗi cấp được 1 túi. Mỗi lần mở: 10% ra thú cưng, còn lại 40% là bất ngờ (hiệu ứng ăn mừng bí mật), phần còn lại là "chúc bạn may mắn lần sau". **Bảo hiểm 20 lần**: sau 19 lần không ra pet thì lần thứ 20 chắc chắn ra pet. Kết quả được lưu trước khi chạy hiệu ứng nên không mất khi đóng tab.
- **10 thú cưng** (cún, mèo, rắn, gấu trúc… đến rồng vàng thẻ cầu vồng cực hiếm) + **1 pet ẩn "7+VIPPRO ULTRA MAX"** chỉ tặng khi đạt cấp 200. Pet đi theo ở góc màn hình; bật/tắt trong Cài đặt → Phần thưởng.
- **Chat bạn bè** (`#/chat`): tình huống nhắn tin theo vùng (Mỹ, Anh, Úc, Singapore, Trung Quốc, Đài Loan), từ điển slang/tục/joke, so sánh giữa các vùng, đố nhanh, bài học văn hóa. Nội dung tục (mức 2–3) ẩn mặc định, bật bằng "Nội dung 18+" trong Cài đặt, và còn bị làm mờ cho đến khi bấm. Nhập thêm gói tri thức: Kho tri thức hoặc Chat → Hướng dẫn (JSONL, xem `docs/CHAT_FRIENDS_HUONG_DAN.md`).
- **Học từ mới** chấm đúng/sai ngay sau từng câu qua 3 chặng (chọn nghĩa → gõ lại → tự đặt câu), có nút "Học thêm 10 từ".
- **Thêm ~338 bài** (tổng 630 mục) gắn mức độ 1–3. Bài luyện được chọn theo trình độ của bạn (Cài đặt → Trình độ hoặc điểm mục tiêu L&R).
- **Chế độ xem thử** (chỉ nhà phát triển: Cài đặt → Debug → bật công cụ nhà phát triển, rồi vào Phần thưởng → "Bật xem thử"): xé túi vô hạn, ép ra bất kỳ thú cưng hay hiệu ứng nào, xem mọi thẻ (cả pet ẩn), không ảnh hưởng dữ liệu thật.
- **Công cụ thử** (Cài đặt → Debug → "Hiện công cụ thử phần thưởng"): đặt cấp để thử pet ẩn cấp 200. Chỉ để kiểm thử, nhớ tắt đi.

### Lưu ý trung thực (v4)
- Nội dung chat là bản nháp (AI + biên tập từ gói bạn gửi), trạng thái `native_review_pending`: cần người bản xứ rà soát trước khi tin tuyệt đối.
- Chưa kiểm thử với micro và âm thanh thật trong môi trường tự động.
- Lộ trình 14 ngày vẫn dùng nội dung lõi cũ, chạy song song với "Lộ trình".

## Bản v5 – thú cưng sống động, chăm sóc, viền thẻ kim loại

- **Vẽ lại** Cún Shiba, Mèo xám, Gấu trúc và Phượng Hoàng Tinh Vân.
- **Viền thẻ theo độ hiếm**: Thường = đồng, Khá hiếm = bạc, Hiếm = vàng, Cực hiếm = kim cương, Siêu hiếm = cầu vồng, Huyền thoại = thiên hà.
- **Thú cưng sống động** (`js/critter.js`): tự đi dạo, ngủ gật, trèo tường và đi trên trần, nhảy lên các thẻ, ăn chữ (chỉ là lớp che tạm, tự trả lại sau vài giây, không sửa trang), đuổi con trỏ, chơi bóng. Mỗi loài có tính cách riêng: gấu trúc lăn và ăn nhiều, cánh cụt trượt bụng, rồng phun lửa, phượng hoàng và cú bay, kỳ lân để lại ánh sao, hamster ham ăn chữ. Kéo thả để nhấc thú cưng lên (thả xuống sẽ chóng mặt). Bấm vào để vuốt ve, mở menu cho ăn, chơi bóng, đi ngủ.
- **Dỗi**: để lâu không vuốt ve, tâm trạng tụt và thú cưng dỗi. Vuốt ve 3 lần hoặc cho ăn bánh để làm lành.
- **Độ quậy** trong Phần thưởng → Cài đặt: Yên lặng, Vừa, Siêu quậy. Khi làm bài có đồng hồ (phiên học, game, nghe, nói, viết), thú cưng chỉ đi dưới đáy, không ăn chữ, không leo lên thẻ. Giảm hiệu ứng chuyển động thì thú cưng chỉ đi dạo và ngủ.
- **Chăm sóc**: bánh thưởng (giữ chuỗi +2, lượt xé không ra pet +1, trùng pet 1 đến 10 tùy độ hiếm), tâm trạng, độ thân thiết 5 tim. Cột mốc cấp và mốc chuỗi tặng thêm 1 túi mù.
- **Bất ngờ**: danh sách hiệu ứng ăn mừng được giấu. Chỉ hiện những cái bạn đã gặp.
- **Chat bạn bè**: nút "Lưu vào thẻ ôn" để đưa từ vào hệ thống ôn thẻ.
- **Chế độ xem thử** có thêm "Cho đi theo thử" để xem thú cưng đồng hành mà không đụng dữ liệu thật.

## Bản v6 – Focus (Pomodoro, nhạc học bài, chặn mạng xã hội)
Mục **Focus** mới ở thanh bên (giữa "Thiết kế tự học" và "Phần thưởng").
- **Pomodoro**: Tập trung / Nghỉ ngắn / Nghỉ dài, vòng đếm ngược, tự chuyển pha, chuông báo, đếm giờ ngay trên tiêu đề tab. Chạy theo mốc thời gian nên đóng/mở lại tab vẫn đúng. Có mẫu 25/5, 50/10, 90/20, 15/3 hoặc tự đặt.
- **Việc cần làm**: thêm việc kèm số pomodoro dự kiến, chọn "việc đang làm", mỗi phiên xong tính cho việc đó. Xong việc +3 XP.
- **5 theme động**: Mưa đêm, Quán cafe, Rừng sương, Hoàng hôn, Vũ trụ. Có toàn màn hình (Esc để thoát). Tắt chuyển động trong Cài đặt thì theme đứng yên.
- **Âm thanh**: lofi (3 kiểu), mưa, quán cafe, lò sưởi, sóng biển, rừng, gió, gõ phím, ồn nâu. Trộn nhiều âm cùng lúc, chỉnh âm lượng riêng; vẫn phát khi chuyển sang màn khác. Âm thanh được **tổng hợp ngay trong máy** (không có file thu âm thật, không cần mạng).
- **Nhạc YouTube**: dán link video/playlist (youtube.com, youtu.be, shorts, live, nhạc) → phát ngay trong trang Focus; lưu danh sách link. Ra khỏi trang Focus thì trình phát thu nhỏ ở góc màn hình.
- **Chặn khi Focus**: mặc định chặn Facebook, Messenger, YouTube, TikTok, Instagram, X/Twitter, Reddit, Threads (threads.net và threads.com), Douyin, youtu.be. Chỉ chặn trong phiên Tập trung (giờ nghỉ không chặn). Tạm dừng vẫn chặn (tối đa 15 phút rồi hủy phiên). Dừng sớm phải gõ câu xác nhận. Danh sách chỉnh được trong Cài đặt Focus. Trang chặn hiện thời gian còn lại và gợi ý dán link YouTube vào Focus. Độc lập với chế độ khóa nhiệm vụ.
- **XP**: 1 XP/phút tập trung hoàn thành, tối đa 90 XP/ngày; có thống kê 7 ngày và mục tiêu phút/ngày.
- Popup có nút Focus hiện giờ còn lại; trang chủ có thẻ Focus.

Lưu ý trung thực:
- Phát YouTube trong khung nhúng **chưa được thử với mạng thật** khi phát triển (môi trường build không truy cập được YouTube). Extension thêm 1 luật đặt Referer để tránh lỗi nhúng 153; nếu khung báo lỗi, một số video bị chủ kênh tắt nhúng thì thử video khác.
- Cập nhật từ bản cũ có thể hiện cảnh báo quyền truy cập mới (threads.com, douyin.com, youtu.be); hãy bấm đồng ý để các trang này hiện trang chặn thay vì lỗi trắng.

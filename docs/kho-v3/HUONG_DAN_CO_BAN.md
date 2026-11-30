# Kho tri thức Ép Học · Gói tích hợp 1.0

Kho này chứa **43 bài học tiếng Việt, 105 câu/nhiệm vụ, 33 bảng tiêu chí và 23 bài đánh giá**, chia thành 5 gói JSONL. Mỗi bài học có giải thích, ví dụ, bài luyện và một bài mới kiểm tra cùng kỹ năng. Có 16 tệp WAV giọng tổng hợp cho tiếng Anh và các hình minh họa tự biên soạn. Bài nghe tiếng Trung nhập môn dùng giọng Mandarin cài trên thiết bị hoặc đọc văn bản trong chế độ luyện.

| Gói | Có thể dùng ngay | Phạm vi đang có |
|---|---|---|
| TOEIC Speaking & Writing | Sprint 14 ngày, luyện từng dạng, bài kiểm tra ngắn, đề mô phỏng 11 câu nói + 8 câu viết | Có đủ nhóm dạng bài. Một đề mô phỏng, dùng hình minh họa thay cho ảnh đề thật. |
| TOEIC Listening & Reading | Bài luyện và bài mới cho Part 1–7 | Lát cắt chẩn đoán. Nghe Part 3–4 hiện mỗi đoạn một câu. Part 7 tập kết nối hai văn bản. |
| IELTS | Bốn kỹ năng, hai lộ trình Academic và General Training | Task 1 riêng theo hình thức, Writing Task 2 là bài luyện dùng chung. Các bài Listening/Reading là dạng chọn lọc. |
| HSK hệ cũ | Cấp 1–6, kèm mục tra giáo trình và đề CTI | Một lát cắt năng lực mỗi cấp, thêm bài giao tiếp ở cấp 1. |
| HSK 3.0 | Cấp học 1–9, dịch và xử lý lập luận từ cấp nâng cao | Nhãn cấp ở bài tự soạn là định hướng học. Bài thi chính thức dùng bậc chung 7–9. |

## Giáo trình để học theo lộ trình

- **TOEIC Nói–Viết.** Dùng bài học trong kho để tập từng dạng, xem *English for emails* khi cần nền tảng viết và đối chiếu từng kỹ năng với handbook của ETS. Bắt đầu ở mục trả lời một câu và viết email. Các ngày 13–14 dành cho đề mô phỏng. [Bài học email](https://learnenglish.britishcouncil.org/free-resources/business/english-emails) · [Khóa và tài liệu ETS](https://www.ets.org/toeic/test-takers/prepare.html)
- **TOEIC Nghe–Đọc.** Dùng *TOEIC Official Learning and Preparation Course* của ETS làm nguồn học chính thức khi có quyền truy cập. Sau khi làm đề có bấm giờ, dùng từng bài ngắn trong kho theo Part yếu. [Khóa và đề mẫu ETS](https://www.ets.org/toeic/test-takers/prepare.html)
- **IELTS.** Dùng *IELTS Ready* và trang dạy theo kỹ năng để học. Sau mỗi chủ đề, lấy một đề mới từ trang IELTS hoặc sách *IELTS 20* đúng hình thức để đo. [IELTS Ready](https://takeielts.britishcouncil.org/prepare/ielts-ready) · [Tài liệu giảng dạy chính thức](https://ielts.org/organisations/teachers/teaching-resources) · [Đề mẫu](https://www.ielts.org/take-a-test/preparation-resources/sample-test-questions) · [Cambridge IELTS 20](https://shop.cambridge.org/english/family/2100155215)
- **HSK cũ.** *HSK Standard Course* của Jiang Liping và cộng sự có một tập mỗi cấp 1–3, hai tập mỗi cấp 4–6. Trang BLCUP có mục giới thiệu, trang mẫu và chỉ dẫn lấy audio kèm sách. CTI có trung tâm tải đề chính thức và đáp án. [Giáo trình BLCUP](https://www.blcup.com/EnPInfo/index/77) · [Đề và audio CTI](https://admin.chinesetest.cn/godownload.do)
- **HSK 3.0.** BLCUP giới thiệu bộ *贯通中文 综合教程* theo đích cấp 1–9. Danh mục mình đọc liệt kê hai đầu sách, nên lộ trình cấp còn lại tham chiếu đề cương thi và mô tả năng lực. Cần kiểm tra từng tập có thực sự phát hành khi đặt mua. Có thông báo về gói nâng cấp miễn phí cho *HSK Standard Course*. Link tải trực tiếp của gói nâng cấp chưa được xác minh. [Danh mục BLCUP](https://www.blcup.com/SeriesBook/index/1739) · [Thông tin gói nâng cấp](https://www.cssn.cn/skgz/bwyc/202607/t20260731_6061850.shtml) · [Đề cương và thi thử CTI](https://www.chinesetest.cn/HSK?lang=en)
- **Chat và gọi tiếng Trung.** Giáo trình MIT của Julian K. Wheatley cung cấp nội dung online bốn phần và âm thanh đi kèm. Dùng song song với bài tự giới thiệu, nhờ nhắc lại và hẹn giờ trong kho. [Giáo trình online MIT OCW](https://www.ocw.mit.edu/courses/res-21g-003-learning-chinese-a-foundation-course-in-mandarin-spring-2011/pages/online-textbook/)

## Đưa vào extension

1. Đọc `index.json`, sau đó nạp `manifest.json` của gói chọn. Dùng mỗi đường dẫn trong `manifest.files` để đọc JSONL UTF-8.
2. Xác thực phiên bản schema, số lượng, ID và tài nguyên rồi ghi vào IndexedDB trong một giao dịch theo gói. Khóa khuyến nghị là `[packId, id]`. Dữ liệu bài làm lưu ở store riêng và ngăn phiên bản bài khác nhau bằng `packVersion`.
3. Lấy một lesson và các `practiceItemIds`. Khi chuyển sang kiểm tra, dùng `assessment.itemIds`. Các bài HSK 1 trong hai gói chia sẻ ý tưởng giao tiếp, nên người học chọn một hệ thi để tránh ôn lặp.
4. Với câu nghe, phát `assets[].path`. Giữ transcript và đáp án bên ngoài phần hiển thị trước khi nộp. Với `stimulusAudio.kind="tts"`, chỉ bật chế độ đánh giá nghe khi có giọng Mandarin thiết bị sẵn sàng. Nếu thiếu giọng, chuyển sang luyện đọc thay vì ghi nhận năng lực nghe.
5. Dùng trường `promptMode="audio"` để ẩn chữ câu hỏi ở đề mô phỏng. Giữ dữ kiện lịch hiển thị theo trường stimulus. Nhóm `timerGroup` dùng chung bộ đếm. Bài thi mô phỏng hiện ưu tiên trình tự và nội dung, còn nhịp phát âm thanh/hướng dẫn cần kiểm tra khi nối giao diện.
6. Tính kết quả luyện theo từng tiêu chí. Trạng thái nên gồm **đã luyện**, **làm được trên bài mới**, **đã đối chiếu với đề hoặc người chấm độc lập**. Các gói hiện có `examScoreConversion: null`. Lưu điểm thi thử bên ngoài với nguồn, tên đề, ngày và điểm từng kỹ năng.

`kind` ở bảng sources chỉ loại tài liệu gốc. `origin="original_aligned"` ở bài học và câu hỏi nghĩa là nội dung được soạn riêng dựa trên kỹ năng/định dạng tham chiếu. `reviewStatus="editor_review_pending"` nghĩa là còn chờ biên tập chuyên môn. Không hiển thị nhãn “đề thi chính thức”, “đạt 200+”, “đạt 800+”, “band X” hoặc “HSK 8” dựa vào các bộ câu tự soạn hiện tại.

### Tệp tải trực tiếp và quyền sử dụng

Danh mục nguồn giữ đường dẫn gốc. Môi trường thực thi đã thử tải tám tệp PDF/ZIP nhưng kết nối hết thời gian. `source-download-status.json` lưu kết quả. Các tài liệu đọc được trên web được dùng để đối chiếu cấu trúc hoặc xác minh nguồn. ZIP của kho không chứa bản sách thương mại hay bản sao tài liệu bên thứ ba chưa xác minh quyền phân phối.

Mở từng nguồn trực tiếp trong trình duyệt, hoặc dùng `python download_references.py --out publisher-references` với Python 3.9+ để thử tải song song các tệp do đơn vị phát hành công bố. Script chỉ lưu tệp đúng định dạng và ghi SHA-256. Thư mục tài liệu tham chiếu nằm riêng khỏi dữ liệu nhập cho extension.

### Điều kiện trước khi dùng để công nhận đạt aim

| Mốc | Minh chứng cần bổ sung |
|---|---|
| TOEIC S&W 200+/400 | Ít nhất hai lượt test trên đề chưa thấy với kết quả từng kỹ năng từ nguồn có thang điểm hoặc người chấm được đối chiếu. Kiểm tra ngưỡng từng kỹ năng của đơn vị nhận điểm nếu có. |
| TOEIC LR 800+ | Đề đầy đủ tính giờ và bảng quy đổi phù hợp với chính đề đó. Theo dõi độ chính xác và thời gian riêng theo từng Part. |
| IELTS | Chọn hình thức và band đích. Với nói/viết, đối chiếu rubric chính thức với bài mẫu có band và phản hồi của người chấm. |
| HSK 1–6 hoặc HSK 7–9 | Thêm độ bao phủ từ vựng, chữ Hán, ngữ pháp và nhiệm vụ theo phiên bản đã chốt. Dùng bộ đề đúng hệ. Với bậc 7–9 giữ kết quả phân cấp chính thức riêng vì CTI dùng mô hình IRT. |

Chạy `python validate.py` để kiểm tra JSONL, ID, liên kết giữa các bảng, lựa chọn đáp án, file WAV/SVG và checksum. Mức kiểm tra này xác nhận kho dữ liệu có thể tích hợp theo cấu trúc mô tả. Chất lượng đo điểm và hoạt động trên extension đầy đủ vẫn cần kiểm thử riêng.

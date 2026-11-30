# Kho tri thức Ép Học v3 · Từ nhập môn đến luyện thi nâng cao

**28 chặng, 121 bài học và 261 câu hoặc nhiệm vụ từ năm gói.** Chặng học cho biết học từ tài liệu nào, làm bài nào ngay trong extension và thực hành đầu ra gì trước khi đi tiếp. Không cần hoàn thành TOEIC để bắt đầu IELTS; hai tuyến tiếng Trung dùng phiên bản đề cương riêng.

## V3 đủ tài liệu theo nghĩa nào?

| Tuyến | Tài liệu học chính và cách dùng | Mức bao phủ |
|---|---|---|
| TOEIC Nói–Viết 200+ → 380+ | VOA Level 1 và LearnEnglish A1–B2 để xây câu và giao tiếp. English for emails để luyện chức năng thư. Sau đó dùng bài theo dạng, handbook và mẫu ETS. Cuối tuyến dùng C1 Writing, bài nói công việc và tài liệu ETS để rà tiêu chí. | Có lộ trình và tài liệu nền liên tục. Chặng đích vẫn thiếu một khóa chuyên sâu SW và số lượng bài tự học có phản hồi đủ lớn nằm sẵn trong ZIP. |
| TOEIC Nghe–Đọc 800+ → 900+ | LearnEnglish cho ngữ pháp, từ vựng và đọc/nghe A1–C1. *TOEIC Official Learning and Preparation Course* của ETS có ba mô-đun từ nhập môn đến nâng cao. Gói đề nghị tập hết dạng rồi tăng dần độ dài và thời gian. | Có giáo trình đồng hành nếu có quyền truy cập khóa ETS. ZIP có bài theo Part nhưng cần thêm các bộ nghe và đọc dài. |
| IELTS overall 8.0 | LearnEnglish và VOA cho tiếng Anh nền; Cambridge *Mindset for IELTS* Foundation–Level 3 (Academic); OpenLearn để học đọc và viết học thuật; IELTS Ready, bài mẫu và Cambridge đúng hình thức để luyện đề. | Có đường học liên tục ngoài extension. Cambridge mô tả *Mindset* Level 3 hướng đến 7.5. Đoạn 7.5 → 8.0 cần thêm tài liệu nâng cao và bài mẫu có nhận xét. |
| HSK 6 hệ cũ | *HSK Standard Course* Textbook + Workbook + audio cho 1, 2, 3, 4A–B, 5A–B, 6A–B. MIT bổ trợ phát âm và đối thoại. CTI có đề theo cấp. | Có bộ giáo trình và workbook xuyên suốt nếu có quyền truy cập. ZIP có lộ trình và bài kiểm tra ngắn cho từng cấp. |
| HSK 3.0 đến bậc 7–9 | *贯通中文* sách và workbook 1 cho nhập môn. Đề cương CTI 2025-11 cho việc tra phạm vi từng cấp. Từ cấp 2, dùng MIT, giáo trình cũ hoặc *发展汉语* tùy chặng và rà lại bằng đúng đề cương mới. Bậc 7–9 dùng thêm mẫu CTI và nguồn đọc nâng cao BLCUP. | Chưa xác minh được bộ giáo trình học trọn tuyến 1–9 đã phát hành đủ. Đặc biệt thiếu khóa luyện nghe, nói và dịch dài cho chặng 8–9. Chuẩn năng lực GF 0025–2021 và đề cương HSK 3.0 có vai trò khác nhau. |

Các nguồn học có thể mở từ [VOA Level 1](https://learningenglish.voanews.com/p/5644.html), [LearnEnglish](https://learnenglish.britishcouncil.org/free-resources), [ETS](https://www.ets.org/toeic/test-takers/prepare.html), [Mindset](https://shop.cambridge.org/english/family/2100096324), [OpenLearn](https://www.open.edu/openlearn/education-development/english-skills-learning/), [HSK Standard Course](https://www.blcup.com/EnSeriesBook/index/8), [MIT Mandarin](https://www.ocw.mit.edu/courses/res-21g-003-learning-chinese-a-foundation-course-in-mandarin-spring-2011/pages/online-textbook/), [贯通中文](https://www.blcup.com/SeriesBook/index/1739) và [CTI HSK 3.0](https://www.chinesetest.cn/HSK?lang=en).

## Tích hợp

1. Mở `index.json`, nạp manifest của tuyến cần học. Tiếp tục nạp bảng trong `manifest.files` như phiên bản cũ.
2. Đọc thêm `manifest.curriculum.path`. Mỗi dòng JSONL là một chặng với `id`, `prerequisiteStageIds`, `lessonIds`, `assessmentIds`, `objectiveIds`, `exitTask` và `materials`. Bắt đầu tại `startStageId`. Chặng học dùng thuật ngữ mô tả, không quy đổi sang điểm thi.
3. Ở màn hình hôm nay, hiện một phần trong tài liệu chỉ định và một bài nội bộ cùng chặng. Với nguồn ngoài, tra bằng `materials.sourceIds`. `instructionsVi` mô tả học phần nào. `coverage=external_depth_gap` nghĩa là chưa đủ học liệu tự học sâu ở chặng đó. Thư viện nguồn có cả nguồn mở truy cập qua web và sách cần quyền truy cập.
4. Lưu bài đã học và câu trả lời độc lập với phiên bản kho. Khi người học trả lời sai, ưu tiên lời giải, tự tạo một ví dụ, rồi thử câu mới. Dùng `exitTask` để nhắc thực hành đủ kỹ năng. Một bài trắc nghiệm ngữ pháp chỉ đánh giá phần ngữ pháp của chặng.
5. Chặng IELTS Academic và GT có nguồn riêng trong trường hướng dẫn. Với bài tập, dùng trường `track` có sẵn. Chặng HSK 7, 8 và 9 là các bước học nội bộ của cùng bậc thi 7–9.

**Có trong ZIP** là bài viết riêng, câu kiểm tra, WAV/SVG và dữ liệu lộ trình. **Tài liệu nguồn** nằm ở dạng liên kết, kèm hướng dẫn dùng. ZIP chưa kèm tài liệu gốc chưa xác minh quyền phân phối. Nhật ký tải vẫn là từ v1. Tham khảo `HUONG_DAN_CO_BAN.md` và `HUONG_DAN_NANG_CAO.md` cho cách nhập tài nguyên nghe và xử lý tiến độ chi tiết.

# Kho tri thức Ép Học v2

**75 bài học, 169 câu và nhiệm vụ, 50 bảng tiêu chí, 42 bài đánh giá.** So với v1, bản này thêm 32 bài nâng cao và 64 câu mới. Giữ ID của bài cũ và schema 1.0.0 để extension có thể cập nhật kho theo phiên bản mà vẫn đọc lịch sử học.

| Mục tiêu cá nhân | Nội dung tăng cường trong v2 | Minh chứng cần để xác nhận đạt |
|---|---|---|
| TOEIC LR 900+ | Part 2–7 bổ sung phản hồi gián tiếp, ngoại lệ trong thông báo, ý định người nói, cấu trúc rút gọn, chèn câu và liên kết ba văn bản. Bài nghe có WAV tổng hợp. | Đề đủ 200 câu đúng thời gian, quy đổi phù hợp với đúng đề, kết quả Listening và Reading. Làm lại trên một đề chưa gặp để đánh giá tính ổn định. |
| TOEIC SW 380+ | Đính chính tiền đề sai, tra lịch theo nhiều ràng buộc, nêu quan điểm có ngoại lệ, email nhiều yêu cầu và lập luận có cơ chế. Giữ đề mô phỏng 11 câu Nói và 8 câu Viết từ v1. | Lưu Speaking và Writing riêng. 190 + 190 là một cách phân bổ mục tiêu cá nhân, không phải quy tắc chính thức. Đối chiếu bài nói và bài viết với rubric theo dạng cùng đánh giá độc lập. |
| IELTS 8.0+ | Academic Task 1 có phân tích dữ liệu và quy trình. GT có thư đúng vai. Thêm bài lập luận hai phía, kể chuyện, câu hỏi trừu tượng, Listening có bẫy đính chính và Reading theo hai hình thức. | Chọn Academic hoặc GT. V2 hiểu mục tiêu là **overall 8.0** và để trống ngưỡng từng kỹ năng. Dùng đề đủ bốn kỹ năng, chấm Speaking và Writing bằng bài chuẩn đối chiếu. Hướng dẫn Band 8 không phải bảng quy đổi cho câu tự soạn. |
| HSK 6 hệ cũ | Phân biệt từ gần nghĩa, nhận lỗi cấu trúc, nối mạch bài, nghe điều kiện ngầm và tóm tắt sau khi ẩn văn bản. CTI có đề cấp 6 và bài tóm tắt mẫu. | Đề cũ đúng cấp có đủ Nghe, Đọc, Viết. Bài tóm tắt trong kho rút ngắn để luyện; so với đề chính thức trước khi đánh giá. So kết quả với yêu cầu của đơn vị nhận hồ sơ. |
| HSK 8–9 theo 3.0 | Đọc phản biện nghiên cứu, nghe phỏng vấn, viết báo cáo từ số liệu, dịch thông báo theo điều kiện, tái hiện lập trường và phản biện miệng. | Dùng đề chung bậc 7–9 đủ năm kỹ năng. Phân cấp theo báo cáo chính thức của CTI. Bài luyện mang nhãn cấp 8/9 nhằm xếp lộ trình nội bộ. |

Nguồn đối chiếu chính theo từng chặng gồm [ETS LR score descriptors](https://www.ets.org/content/dam/ets-org/fr/pdfs/toeic/mapping-cefr-toeic-listening-reading-test.pdf), [ETS SW proficiency levels](https://www.de.ets.org/content/dam/ets-org/de/pdfs/toeic/mapping-speaking-writing.pdf), [IELTS scoring and samples](https://ielts.org/organisations/ielts-for-organisations/understanding-ielts-scoring/resources-for-setting-your-ielts-scores), [CTI HSK 6 mẫu](https://m.chinesetest.cn/userfiles/file/HSK6.pdf) và [CTI HSK 7–9](https://www.chinesetest.cn/HSK/7-9).

## Dùng dữ liệu để giao bài tiếp theo

- `manifest.advancedPath` có mục tiêu, danh sách bài kiểm tra và loại minh chứng cần thu. `coverage=partial` và `localCertification=false` cho biết phạm vi v2.
- Nạp `index.json` rồi từng manifest. Dùng `tier=advanced` để lọc. Mỗi chuẩn đầu ra có một bài luyện và một bài kiểm tra mới. Ẩn đáp án, ví dụ và transcript cho đến khi nộp. Nếu cần giọng Mandarin nhưng thiết bị thiếu, bài đó chỉ dùng dưới dạng luyện đọc.
- Khi sai ở bài mới, lưu thời gian, lựa chọn hoặc trích đoạn và tiêu chí bị thiếu. Giao lại bài học tương ứng. Chỉ ghi nhận tái kiểm tra sau khi có bài mới khác câu đã biết. `feedbackExample` là bài mẫu tự biên soạn chưa có điểm, một số chỉ là đoạn trích.
- Khi nhập kết quả ngoài extension, lưu tên đề, phiên bản, ngày thi, điều kiện bấm giờ và điểm theo kỹ năng; lưu nguồn bảng quy đổi hoặc người chấm nếu có. Không tự quy đổi điểm từ rubric 0–2 sang điểm ETS, IELTS hoặc cấp HSK.

## Mức hoàn thiện và kiểm tra

V2 bổ sung nội dung luyện nâng cao. Ngân hàng đề vẫn thiếu các bộ thi đủ độ dài cho LR, IELTS và HSK. Bản này chưa có danh mục từ vựng/ngữ pháp HSK đầy đủ hoặc đánh giá chuyên môn độc lập cho các câu tự biên soạn. Giữ liên kết gốc trong `sources.jsonl` và giữ hướng dẫn tìm sách, đề, audio của v1 trong `HUONG_DAN_CO_BAN.md`. Các bản PDF sách thương mại và tài liệu có quyền phân phối chưa xác minh nằm ngoài gói. Tệp `source-download-status.json` là nhật ký từ lần tải v1.

`python validate.py` kiểm tra định dạng, số lượng, ID, tham chiếu, đáp án, WAV, SVG và checksum. Bản extension đang dùng cần triển khai giao diện đọc các trường nâng cao và kiểm thử tại điểm nhập dữ liệu.

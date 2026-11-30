# Định dạng gói tri thức (schemaVersion 1)

Gói là một thư mục chứa các tệp JSON/JSONL. Ép Học đọc gói, kiểm tra, lưu vào trình duyệt (IndexedDB) rồi dùng cho các màn học, game, thi thử.
Nhập tại **Kho tri thức → Gói & nhập**. Có thể chọn nhiều tệp hoặc cả thư mục.

```
ten-goi/
  manifest.json          bắt buộc
  objectives.jsonl       chuẩn đầu ra (tuỳ chọn)
  lessons.jsonl          bài học ngắn (tuỳ chọn)
  items.jsonl            câu/thẻ/đề (phần chính)
  rubrics.jsonl          tiêu chí tự chấm (tuỳ chọn)
  assessments.jsonl      đề thi thử (tuỳ chọn)
  sources.jsonl          nguồn, giấy phép (khuyến nghị)
  assets/                âm thanh, ảnh (tuỳ chọn)
```
Mỗi dòng JSONL là một bản ghi JSON. Dòng trống và dòng bắt đầu bằng `//` được bỏ qua. Cũng chấp nhận `.json` chứa mảng.

## Quy tắc chung
- Mỗi bản ghi có `id` duy nhất trong tệp. **Không đổi id sau khi phát hành**: tiến độ học (SRS, bằng chứng) gắn với id.
- Khi nhập, id của gói khác `core` được thêm tiền tố `packId/` (ví dụ `appointment-confirm/D-TEAM-VI`). Tham chiếu trong cùng gói viết id ngắn; tham chiếu sang gói khác viết đầy đủ `packId/id`.
- Mọi bản ghi nên có `provenance` (`official`, `licensed`, `human-reviewed`, `self-authored`, `ai-draft`), `reviewed` (true/false) và `source` (id trong sources). Giá trị mặc định lấy từ manifest.
- Nội dung có bản quyền (đề ETS/IIBC, giáo trình) chỉ đưa vào nếu bạn có giấy phép. Nếu không, chỉ khai báo trong `sources.jsonl` dưới dạng liên kết tham khảo.

## manifest.json
| Trường | Ghi chú |
|---|---|
| packId | chữ thường/số/`-`/`_`, 2–41 ký tự; `core` dành riêng |
| title, version | version dạng `1.0.0`; nhập lại cùng packId sẽ hỏi thay thế |
| schemaVersion | phải là `1` |
| standardId, standardVersion | ví dụ `toeic` / `format-2021`; `hsk` / `2.0` và `hsk` / `3.0` là **hai gói riêng** |
| license, provenance, reviewed, description | khai báo mặc định cho gói |
| files | danh sách tệp (gói đi kèm extension cần; gói nhập từ máy không bắt buộc) |

## objectives.jsonl
`{"id","skill","standard","desc","assess"}`. `skill`: vocab, speaking, writing, reading, listening, ct, eq, chinese.
Câu (`items`) trỏ tới chuẩn qua `objectives: ["OBJ-..."]`. Ép Học ghi bằng chứng theo chuẩn và tách 3 loại: **luyện tập** (có gợi ý hoặc làm lại), **bài mới** (chưa từng gặp, không gợi ý), **thi thử**. Ép Học không quy đổi sang điểm TOEIC/HSK/IELTS nếu không có bảng quy đổi hợp lệ.

## items.jsonl
Trường chung: `id`, `type`, `objectives[]`, `provenance`, `reviewed`, `source`, `rubric`, `audio`, `image`.

| type | trường bắt buộc | ghi chú |
|---|---|---|
| vocab | w, vi | pos, ex, topic |
| phrase | en, vi | dùng `___` để tạo ô trống |
| zh | han, py, vi | tone: dãy số thanh `3-0-2-1-4` |
| template | t | mẫu câu gợi ý, được speaking/writing tham chiếu qua `templates` |
| mcq | q, o[2–6], a | a = chỉ số đáp án đúng (từ 0); why |
| listen_qa | o[3], a, và q hoặc audio | trap |
| fallacy | q, a, why | a là tên ngụy biện |
| write_wp | scene, words[2], model | |
| write_email | from, subject, body, task | model, templates |
| write_essay | q | outline, templates |
| speaking | kind, label, steps[] | kind: RA, DP, QA, INFO, OP, OTHER; step `{prep, speak, text}` |
| dialogue | title, turns[] | xem dưới |
| prep | q | lang, model |

### dialogue
```json
{"id":"D1","type":"dialogue","lang":"en","title":"...","rule":"...",
 "turns":[
  {"m":"lời nhân vật","o":[["lựa chọn",2,"phản hồi","(tuỳ chọn) lời đáp của nhân vật"],["...",0,"..."],["...",-1,"..."]]},
  {"m":"lời nhân vật","free":{"prompt":"yêu cầu","facts":[["friday"],["10","ten"]],"reply":"lời đáp"}}
 ]}
```
Lượt `free`: người học tự gõ; mỗi phần tử của `facts` là danh sách từ khoá, chỉ cần khớp một từ. Điểm 0–2 theo tỉ lệ thông tin đủ. Đây là kiểm tra thông tin, không phải chấm ngữ pháp.

## rubrics.jsonl
`{"id","title","criteria":[{"id","text"}],"levels":[...]}`. Item trỏ tới bằng `rubric`.

## lessons.jsonl
`{"id","title","objectives":[],"body":[],"examples":[],"pitfalls":[],"source"}`.

## assessments.jsonl
`{"id","title","standard","skill","sections":[{"type":"listen|mcq|speaking|writing","itemIds":[],"seconds"}],"pass":{"percent":70},"note"}`.
Thi thử không gợi ý, nghe một lần. Báo số câu đúng. `note` nên nói rõ đề có phải đề chính thức hay không.

## sources.jsonl
`{"id","title","publisher","url","license","contentKind","reviewed"}`.

## Tài nguyên
Đặt trong `assets/`; item trỏ bằng `"audio": "assets/L01.mp3"`. Nhập bằng cách chọn cả thư mục (nút "chọn thư mục").

## Kiểm tra trước khi nhập
`python3 tools/pack_tool.py validate ten-goi/` chạy cùng các quy tắc với app. `bundle` gộp thành một tệp `.json` duy nhất (`{"manifest":..., "items":[...]}`) để gửi cho người khác.

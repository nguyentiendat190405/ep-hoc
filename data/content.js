// Cấu hình tĩnh (không phải tri thức): lịch 14 ngày, checklist dự phòng, bài tập nhỏ.
export const SPEAK_CHECK = [
 "Nói đủ ≥ 80% thời lượng",
 "Không có quãng im lặng > 3 giây",
 "Dùng ≥ 1 template",
 "Bật rõ âm cuối (-s, -ed, -t)",
 "Có lý do + ví dụ (hoặc đúng thông tin)",
 "Thì động từ đúng"
];
export const WRITE_CHECK = [
 "Đủ số từ yêu cầu",
 "Trả lời đủ mọi yêu cầu của đề",
 "Có mở bài và kết bài",
 "Dùng ≥ 3 từ nối (First, Moreover, However…)",
 "Không lỗi chia động từ ở 3 câu đọc lại",
 "Có ví dụ cụ thể"
];
export const SOCRATES = {
 "claim": "Học tiếng Anh qua phim là đủ, không cần ngữ pháp.",
 "types": [
  [
   "clarify",
   "Làm rõ",
   "Đủ để làm gì: xem hiểu hay thi viết?"
  ],
  [
   "assume",
   "Giả định",
   "Giả định là ai cũng tự rút ra quy tắc từ phim?"
  ],
  [
   "evidence",
   "Bằng chứng",
   "Có ai chỉ xem phim mà đạt Writing cao không?"
  ],
  [
   "view",
   "Góc nhìn khác",
   "Giáo viên luyện thi sẽ phản bác thế nào?"
  ],
  [
   "conseq",
   "Hệ quả",
   "Nếu đúng thì sao trường còn dạy ngữ pháp?"
  ],
  [
   "meta",
   "Hỏi về câu hỏi",
   "Vì sao câu hỏi này quan trọng với mục tiêu của mình?"
  ]
 ]
};
export const CLASSIFY = [
 {
  "s": "TOEIC L&R có 200 câu.",
  "a": "Sự thật"
 },
 {
  "s": "TOEIC là kỳ thi dễ nhất.",
  "a": "Ý kiến"
 },
 {
  "s": "Lan 750 điểm nên chắc chắn nói giỏi.",
  "a": "Suy luận yếu"
 },
 {
  "s": "Hôm nay mình học 40 phút.",
  "a": "Sự thật"
 },
 {
  "s": "Học buổi sáng hiệu quả hơn với mọi người.",
  "a": "Ý kiến"
 }
];
export const VD_TOPICS = [
 "Điểm mạnh và điểm yếu của bạn?",
 "Mạng xã hội có lợi hay hại?",
 "Kể 1 lần bạn giải quyết mâu thuẫn."
];
export const PLAN14 = [
 null,
 {
  "A": "reflex10",
  "B": {
   "speak": [
    "RA1",
    "DP1",
    "OP1"
   ],
   "write": {
    "email": "EM1"
   }
  },
  "C": {
   "listen": 5,
   "part5": 5
  },
  "note": "Ngày 1: ghi âm MỐC. Làm thêm đề L&R rút gọn (50 câu) bên ngoài app để biết điểm xuất phát."
 },
 {
  "A": "cloze",
  "B": {
   "speak": [
    "RA1",
    "RA2"
   ]
  },
  "C": {
   "listen": 6,
   "part5": 4
  },
  "note": "Part 2: bẫy câu hỏi WH."
 },
 {
  "A": "reflex10",
  "B": {
   "speak": [
    "DP1",
    "DP2"
   ]
  },
  "C": {
   "listen": 4,
   "part5": 6
  },
  "note": "Part 1 và từ loại."
 },
 {
  "A": "race60",
  "B": {
   "speak": [
    "QA1"
   ]
  },
  "C": {
   "eq": "EQ1",
   "listen": 4
  },
  "note": "EQ + Part 3."
 },
 {
  "A": "cloze",
  "B": {
   "speak": [
    "INFO1"
   ]
  },
  "C": {
   "ct": 1,
   "part5": 6
  },
  "note": "Part 6."
 },
 {
  "A": "reflex10",
  "B": {
   "speak": [
    "OP1",
    "OP2"
   ]
  },
  "C": {
   "eq": "EQ2",
   "listen": 4
  },
  "note": "Part 7 đoạn đơn."
 },
 {
  "A": "race60",
  "B": {
   "speak": [
    "RA2",
    "DP2",
    "QA2",
    "INFO1",
    "OP3"
   ]
  },
  "C": {
   "listen": 6,
   "part5": 6
  },
  "note": "MOCK Speaking đủ 11 câu. Làm nửa đề L&R (100 câu) ngoài app."
 },
 {
  "A": "cloze",
  "B": {
   "write": {
    "wp": true
   }
  },
  "C": {
   "eq": "EQ3",
   "part5": 5
  },
  "note": "Part 4."
 },
 {
  "A": "reflex10",
  "B": {
   "write": {
    "email": "EM2"
   }
  },
  "C": {
   "ct": 2,
   "part5": 6
  },
  "note": "Giới từ / liên từ."
 },
 {
  "A": "race60",
  "B": {
   "write": {
    "essay": "ES1"
   }
  },
  "C": {
   "eq": "EQ4",
   "listen": 4
  },
  "note": "Part 7 đoạn kép."
 },
 {
  "A": "cloze",
  "B": {
   "speak": [
    "OP3",
    "INFO1"
   ]
  },
  "C": {
   "eq": "EQ6",
   "part5": 6
  },
  "note": "Ôn thẻ khó.",
  "leech": true
 },
 {
  "A": "race60",
  "B": {
   "write": {
    "essay": "ES2"
   }
  },
  "C": {
   "listen": 6,
   "part5": 6
  },
  "note": "LÀM ĐỀ L&R FULL 2 giờ ngoài app.",
  "leech": true
 },
 {
  "A": "cloze",
  "B": {
   "speak": [
    "RA2",
    "DP2",
    "QA2",
    "INFO1",
    "OP4"
   ],
   "write": {
    "essay": "ES3"
   }
  },
  "C": {
   "ct": 3
  },
  "note": "MOCK S&W. Chữa đề ngày 12.",
  "leech": true
 },
 {
  "A": "reflex10",
  "B": {
   "speak": [
    "RA1",
    "DP1",
    "OP1"
   ]
  },
  "C": {},
  "note": "Ngày 14: ghi âm lại 3 câu mốc, so sánh với ngày 1. Nghỉ sớm, ngủ đủ.",
  "leech": true
 }
];

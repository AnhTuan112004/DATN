/**
 * [Tuyển dụng AI] Thuật toán đánh giá mức độ phù hợp giữa hồ sơ ứng viên và yêu cầu tin tuyển dụng.
 * @author nat
 */
import { CvParserService } from './cvParserService.js';
import { RecruitmentService } from './recruitmentService.js';

const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
  .replace(/[^\p{L}\p{N}+#.]+/gu, ' ').replace(/\.(?= |$)/g, '').trim();

// Danh sách kỹ năng tương đương giúp giải thích minh bạch mức độ khớp kỹ năng.
const concepts = [
  ['react', 'reactjs', 'react.js'], ['node.js', 'nodejs', 'node js'], ['js', 'javascript'],
  ['typescript', 'ts'], ['vue', 'vue.js', 'vuejs'], ['postgres', 'postgresql'],
  ['amazon web services', 'aws'], ['machine learning', 'học máy'],
  ['ai', 'artificial intelligence', 'trí tuệ nhân tạo'], ['human resources', 'nhân sự', 'hr'],
  ['recruitment', 'tuyển dụng', 'talent acquisition'], ['payroll', 'tính lương'],
  ['project management', 'quản lý dự án'], ['data analysis', 'phân tích dữ liệu'],
  ['giao tiếp', 'communication'], ['làm việc nhóm', 'teamwork'], ['ui', 'user interface', 'giao diện người dùng'],
  ['ux', 'user experience', 'trải nghiệm người dùng'], ['quality assurance', 'qa'],
];
const terms = new Map();
for (const group of concepts) for (const name of group) terms.set(normalize(name), group);

// Tính trọng số TF nhị phân kết hợp IDF làm mượt trên tập các vị trí đang tuyển.
export function compareSkills(text, jobs) {
  const cv = ' ' + normalize(text) + ' ';
  const frequency = new Map();
  const profiles = jobs.map(job => {
    const skills = new Map();
    for (const skill of job.requirements?.skills || []) {
      const term = normalize(skill);
      if (term) skills.set(term, skill);
    }
    for (const term of skills.keys()) frequency.set(term, (frequency.get(term) || 0) + 1);
    return { job, skills };
  });
  return profiles.map(({ job, skills }) => {
    let total = 0, found = 0;
    const matched = [], missing = [], equivalents = [];
    for (const [term, label] of skills) {
      const weight = 1 + Math.log((1 + jobs.length) / (1 + frequency.get(term)));
      total += weight;
      const alias = terms.get(term)?.find(name => cv.includes(' ' + normalize(name) + ' '));
      const exact = cv.includes(' ' + term + ' ');
      if (exact || alias) {
        if (!exact) equivalents.push(label + ' ← ' + alias);
        found += weight;
        matched.push(label);
      } else missing.push(label);
    }
    return { id: job._id, title: job.title, matched, missing, equivalents, coverage: total ? Math.round(100 * found / total) : null };
  }).sort((a, b) => (b.coverage ?? -1) - (a.coverage ?? -1));
}

// [nat] Xử lý trang tuyển dụng match (careerMatch)
export async function careerMatch(req, res, next) {
  try {
    const parsed = await CvParserService.parseCvBuffer(req.file.buffer, req.file.originalname, { suppressErrors: true, strict: true });
    const text = String(parsed.text || '').slice(0, 100000);
    if (text.trim().length < 40) return res.status(422).json({ error: 'Không đọc đủ nội dung. Hãy chọn CV có văn bản.' });
    const jobs = await RecruitmentService.getPublicJobPostings();
    // Chỉ trả về kết quả đối chiếu kỹ năng, tuyệt đối không trả thông tin liên hệ hay nội dung văn bản gốc.
    const coach = {
      contact: /[^\s@]+@[^\s@]+\.[^\s@]+/.test(text),
      evidence: /\d+\s*(?:%|users?\b|customers?\b|khách hàng|người dùng|giờ|hours?\b)/iu.test(text),
      projects: /dự án|project|github\.com|portfolio/iu.test(text),
    };
    res.json({ success: true, data: compareSkills(text, jobs), coach });
  } catch (error) { next(error); }
}

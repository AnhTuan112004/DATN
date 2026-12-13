import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputRoot = path.join(root, 'frontend', 'public', 'images', 'art-v1-6');

const packs = [
  {
    code: 'ART11', folder: 'benefits-concepts', label: 'Minh họa concept phúc lợi',
    items: [
      ['wellbeing', 'Sức khỏe và an sinh', '#2DD4BF', 'heart'], ['flexible-work', 'Làm việc linh hoạt', '#60A5FA', 'clock'],
      ['learning', 'Học tập và phát triển', '#A78BFA', 'book'], ['family-support', 'Hỗ trợ gia đình', '#F472B6', 'home'],
      ['time-off', 'Thời gian nghỉ ngơi', '#FBBF24', 'calendar'], ['financial-wellness', 'Sức khỏe tài chính', '#34D399', 'wallet'],
      ['career-growth', 'Phát triển nghề nghiệp', '#818CF8', 'growth'], ['equipment', 'Công cụ làm việc', '#38BDF8', 'laptop'],
      ['community', 'Cộng đồng và kết nối', '#FB7185', 'people'], ['recognition', 'Ghi nhận đóng góp', '#F59E0B', 'star'],
      ['mental-health', 'Chăm sóc tinh thần', '#C084FC', 'flower'], ['workplace-comfort', 'Không gian làm việc', '#2DD4BF', 'home'],
    ],
  },
  {
    code: 'ART13', folder: 'recruitment-interviews', label: 'Minh họa tuyển dụng và phỏng vấn',
    items: [
      ['job-discovery', 'Khám phá công việc', '#38BDF8', 'search'], ['candidate-profile', 'Hồ sơ ứng viên', '#A78BFA', 'profile'],
      ['career-passport', 'Career Passport', '#2DD4BF', 'passport'], ['cv-upload', 'Tải hồ sơ CV', '#FBBF24', 'file'],
      ['application-steps', 'Các bước ứng tuyển', '#818CF8', 'steps'], ['interview-calendar', 'Lịch phỏng vấn', '#60A5FA', 'calendar'],
      ['video-interview', 'Phỏng vấn trực tuyến', '#C084FC', 'video'], ['onsite-interview', 'Phỏng vấn trực tiếp', '#FB7185', 'people'],
      ['reschedule', 'Đổi lịch hẹn', '#F59E0B', 'refresh'], ['candidate-feedback', 'Phản hồi ứng viên', '#34D399', 'message'],
      ['job-offer', 'Thư mời nhận việc', '#2DD4BF', 'offer'], ['hiring-handoff', 'Bàn giao onboarding', '#60A5FA', 'handshake'],
    ],
  },
  {
    code: 'ART15', folder: 'campaign-banner-templates', label: 'Mẫu banner truyền thông',
    items: [
      ['hiring', 'Mở vị trí mới', '#38BDF8', 'search'], ['culture', 'Văn hóa đội ngũ', '#F472B6', 'people'],
      ['learning-week', 'Tuần lễ học tập', '#A78BFA', 'book'], ['townhall', 'Gặp gỡ toàn công ty', '#2DD4BF', 'message'],
      ['wellbeing', 'Chăm sóc sức khỏe', '#34D399', 'heart'], ['inclusion', 'Kết nối đa dạng', '#FB7185', 'people'],
      ['product-update', 'Cập nhật sản phẩm', '#60A5FA', 'layers'], ['recognition', 'Ghi nhận thành tựu', '#FBBF24', 'star'],
      ['community', 'Hoạt động cộng đồng', '#C084FC', 'flower'], ['year-end', 'Tổng kết năm', '#F59E0B', 'spark'],
    ],
  },
];

const iconPaths = {
  heart: '<path d="M50 82 18 53C-2 30 28 9 50 31 72 9 102 30 82 53L50 82Z"/>',
  clock: '<circle cx="50" cy="50" r="34"/><path d="M50 29v23l16 10"/>',
  book: '<path d="M16 24q20-9 34 4v51q-14-13-34-4zM84 24q-20-9-34 4v51q14-13 34-4z"/>',
  home: '<path d="m15 48 35-29 35 29v34H57V59H43v23H15z"/>',
  calendar: '<rect x="19" y="24" width="62" height="57" rx="8"/><path d="M33 17v15m30-15v15M19 42h62m-48 14h9m10 0h9m-28 13h9"/>',
  wallet: '<rect x="16" y="27" width="68" height="49" rx="9"/><path d="M18 38h58a8 8 0 0 1 8 8v13H62a10 10 0 0 1 0-20"/><circle cx="64" cy="50" r="2"/>',
  growth: '<path d="m19 72 18-20 14 11 28-34m-18 0h18v18"/><circle cx="19" cy="72" r="4"/><circle cx="37" cy="52" r="4"/>',
  laptop: '<rect x="23" y="23" width="54" height="40" rx="5"/><path d="m15 72 7-9h56l7 9a4 4 0 0 1-4 5H19a4 4 0 0 1-4-5Z"/>',
  people: '<circle cx="39" cy="36" r="12"/><circle cx="65" cy="39" r="10"/><path d="M16 75c1-16 12-24 24-24s22 8 23 24m-3-22c14-4 26 5 27 19"/>',
  star: '<path d="m50 15 10 23 25 2-19 16 6 25-22-13-22 13 6-25-19-16 25-2z"/>',
  flower: '<circle cx="50" cy="50" r="9"/><path d="M50 41c-25-4-20-28-8-28 8 0 11 10 8 28Zm9 9c4-25 28-20 28-8 0 8-10 11-28 8Zm-9 9c25 4 20 28 8 28-8 0-11-10-8-28Zm-9-9c-4 25-28 20-28 8 0-8 10-11 28-8Z"/>',
  search: '<circle cx="44" cy="43" r="24"/><path d="m62 62 20 20M32 43h24m-12-12v24"/>',
  profile: '<circle cx="50" cy="37" r="15"/><path d="M20 81c2-19 14-28 30-28s28 9 30 28zM67 28l5 5 10-12"/>',
  passport: '<rect x="21" y="16" width="58" height="68" rx="8"/><circle cx="50" cy="42" r="13"/><path d="M33 69c2-10 9-15 17-15s15 5 17 15m-23-27h12m-6-6v12"/>',
  file: '<path d="M29 15h28l18 18v52H29zM57 16v19h18M39 51h26m-26 12h26m-26 12h18"/>',
  steps: '<circle cx="27" cy="30" r="8"/><circle cx="50" cy="50" r="8"/><circle cx="73" cy="70" r="8"/><path d="m33 36 11 9m12 11 11 9M43 30h30M27 50h15m16 20h15"/>',
  video: '<rect x="15" y="24" width="58" height="51" rx="8"/><path d="m73 40 19-11v41L73 59zM39 39l17 10-17 10z"/>',
  refresh: '<path d="M78 39A30 30 0 0 0 25 30l-8 9m0-18v18h18M22 61a30 30 0 0 0 53 9l8-9m0 18V61H65"/>',
  message: '<path d="M17 22h66v48H48L29 84V70h-12zM31 39h38m-38 13h28"/>',
  offer: '<path d="M18 27h64v49H18zM19 31l31 24 31-24M34 20h32"/><path d="m42 63 6 6 13-14"/>',
  handshake: '<path d="m15 42 19-18 17 9 13-4 21 18-22 22-14-8-10 8-24-27Zm19-18 10-8 17 9m-36 25 14 14m-5-20 18 18m-7-24 17 16"/>',
  layers: '<path d="m50 17 34 18-34 18-34-18zM16 50l34 18 34-18M16 65l34 18 34-18"/>',
  spark: '<path d="m50 14 8 25 25 11-25 8-8 25-8-25-25-8 25-11z"/><path d="m80 13 3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/>',
};

function renderSvg({ code, folder, id, title, accent, icon }, index) {
  const uid = `${code.toLowerCase()}-${id}`;
  const wide = code === 'ART15';
  const centerX = wide ? 830 : 640;
  const centerY = wide ? 220 : 395;
  const iconScale = wide ? 1.05 : 1.35;
  const nodes = Array.from({ length: 5 }, (_, node) => {
    const angle = (Math.PI * 2 * node) / 5 - Math.PI / 2;
    const x = centerX + Math.cos(angle) * (wide ? 185 : 246);
    const y = centerY + Math.sin(angle) * (wide ? 130 : 188);
    return `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="43" fill="#111A39" stroke="#FFFFFF" stroke-opacity=".14"/><circle r="31" fill="${accent}" fill-opacity=".13"/><circle r="5" fill="${accent}"/><path d="M-14 18h28" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/></g>`;
  }).join('');
  const titleText = `${code} · ${title}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 ${wide ? 440 : 800}" role="img" aria-labelledby="title-${uid} desc-${uid}" fill="none">
<title id="title-${uid}">${titleText}</title><desc id="desc-${uid}">${folder === 'benefits-concepts' ? 'Minh họa concept, không xác nhận phúc lợi đang được doanh nghiệp cung cấp.' : folder === 'campaign-banner-templates' ? 'Mẫu banner vector chưa có nội dung chiến dịch, cần biên tập trước khi xuất bản.' : 'Minh họa quy trình tuyển dụng bằng vector, không chứa dữ liệu ứng viên thật.'}</desc>
<defs><linearGradient id="bg-${uid}" x1="60" y1="25" x2="1210" y2="${wide ? 430 : 790}" gradientUnits="userSpaceOnUse"><stop stop-color="#10162F"/><stop offset="1" stop-color="#1A2451"/></linearGradient><radialGradient id="glow-${uid}" cx="0" cy="0" r="1" gradientTransform="matrix(240 245 -255 250 ${centerX} ${centerY})" gradientUnits="userSpaceOnUse"><stop stop-color="${accent}" stop-opacity=".32"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>
<rect width="1280" height="${wide ? 440 : 800}" rx="30" fill="url(#bg-${uid})"/><ellipse cx="${centerX}" cy="${centerY}" rx="390" ry="310" fill="url(#glow-${uid})"/>
<circle cx="${centerX}" cy="${centerY}" r="${wide ? 183 : 252}" stroke="#FFFFFF" stroke-opacity=".11"/><circle cx="${centerX}" cy="${centerY}" r="${wide ? 147 : 208}" stroke="${accent}" stroke-opacity=".28"/><ellipse cx="${centerX}" cy="${centerY}" rx="${wide ? 258 : 320}" ry="${wide ? 88 : 115}" transform="rotate(-22 ${centerX} ${centerY})" stroke="#FFFFFF" stroke-opacity=".18"/>
<path d="M${centerX - 265} ${centerY + 104} Q${centerX} ${centerY - 215} ${centerX + 279} ${centerY + 78}" stroke="${accent}" stroke-opacity=".42" stroke-dasharray="5 10"/>
${nodes}<circle cx="${centerX}" cy="${centerY}" r="${wide ? 108 : 145}" fill="#0F1734" stroke="#FFFFFF" stroke-opacity=".28"/><circle cx="${centerX}" cy="${centerY}" r="${wide ? 92 : 126}" fill="${accent}" fill-opacity=".15"/>
<g transform="translate(${centerX} ${centerY}) scale(${iconScale})" stroke="#F8FAFC" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${iconPaths[icon]}</g>
<path d="M${centerX - 70} ${centerY + (wide ? 132 : 177)}h140" stroke="#FFFFFF" stroke-opacity=".15" stroke-width="3" stroke-linecap="round"/><circle cx="${centerX - 219}" cy="${centerY - 155}" r="5" fill="${accent}"/><circle cx="${centerX + 246}" cy="${centerY + 161}" r="4" fill="#E0E7FF" fill-opacity=".75"/>
</svg>`;
}

let total = 0;
for (const pack of packs) {
  const out = path.join(outputRoot, pack.folder);
  fs.mkdirSync(out, { recursive: true });
  for (const [id, title, accent, icon] of pack.items) {
    fs.writeFileSync(path.join(out, `${id}.svg`), renderSvg({ code: pack.code, folder: pack.folder, id, title, accent, icon }, total), 'utf8');
    total += 1;
  }
}
console.log(`Generated ${total} standalone SVG assets in ${path.relative(root, outputRoot)}.`);

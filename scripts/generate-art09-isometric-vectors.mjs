import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'frontend', 'public', 'images', 'art-v1-6', 'business-illustrations');
fs.mkdirSync(outDir, { recursive: true });

const scenes = [
  ['employee-profile', 'Hồ sơ nhân viên', '<circle cx="0" cy="-19" r="13"/><path d="M-25 24c2-17 12-25 25-25s23 8 25 25z"/>'],
  ['organization-chart', 'Sơ đồ tổ chức', '<path d="M0-25v16M-24-9h48M-24-9v17M0-9v17M24-9v17"/><rect x="-9" y="-34" width="18" height="12" rx="3"/><rect x="-34" y="8" width="18" height="12" rx="3"/><rect x="-9" y="8" width="18" height="12" rx="3"/><rect x="16" y="8" width="18" height="12" rx="3"/>'],
  ['attendance-clock', 'Chấm công theo ca', '<circle cx="0" cy="-2" r="27"/><path d="M0-19v18l14 9"/><path d="M-13 31h26"/>'],
  ['face-recognition', 'Xác minh khuôn mặt', '<path d="M-27-24v-9h10M17-33h10v9M27 17v10H17M-17 27h-10V17"/><circle cx="0" cy="-5" r="16"/><path d="M-6 3q6 6 12 0M-6-10h.1M6-10h.1"/>'],
  ['leave-calendar', 'Quản lý phép năm', '<rect x="-27" y="-27" width="54" height="54" rx="7"/><path d="M-15-35v16M15-35v16M-27-12h54M-12 4l8 8 17-18"/>'],
  ['payroll-calculator', 'Tính lương', '<rect x="-25" y="-34" width="50" height="68" rx="7"/><rect x="-16" y="-23" width="32" height="12" rx="2"/><path d="M-15-1h4M-1-1h4M13-1h4M-15 12h4M-1 12h4M13 12h4M-15 25h4M-1 25h4M13 25h4"/>'],
  ['benefits-heart', 'Phúc lợi nhân viên', '<path d="M0 27S-31 8-31-9a16 16 0 0 1 31-7 16 16 0 0 1 31 7C31 8 0 27 0 27z"/><path d="M-17 0h10l6-12 8 24 6-12h9"/>'],
  ['workforce-activity', 'Vận hành nhân sự', '<path d="M-31 17h15l8-24 12 42 9-29 7 11h18"/><circle cx="-16" cy="17" r="3"/><circle cx="21" cy="6" r="3"/>'],
  ['people-analytics', 'Phân tích nhân lực', '<path d="M-29 25V-2h12v27M-6 25v-44H6v44M17 25V4h12v21"/><path d="m-29-13 17-12 16 8 20-17"/>'],
  ['retention-shield', 'Cảnh báo giữ chân', '<path d="M0-34 27-24v20c0 18-12 31-27 40-15-9-27-22-27-40v-20z"/><path d="m0-17 5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z"/>'],
  ['recruitment-funnel', 'Pipeline tuyển dụng', '<path d="M-31-25h62L9-2v17L-9 28V-2z"/><circle cx="-20" cy="-14" r="4"/><circle cx="-5" cy="-14" r="4"/><circle cx="10" cy="-14" r="4"/>'],
  ['career-passport', 'Career Passport', '<rect x="-25" y="-33" width="50" height="66" rx="6"/><circle cx="0" cy="-3" r="17"/><path d="M-17-3h34M0-20c-10 10-10 24 0 34M0-20c10 10 10 24 0 34M-14 24h28"/>'],
  ['interview-calendar', 'Lịch phỏng vấn', '<rect x="-28" y="-27" width="56" height="53" rx="7"/><path d="M-16-35v16M16-35v16M-28-10h56"/><circle cx="2" cy="8" r="13"/><path d="M2 1v8l6 3"/>'],
  ['onboarding-kit', 'Hội nhập nhân viên mới', '<path d="m0-33 30 16v36L0 35-30 19v-36z"/><path d="m-30-17 30 17 30-17M0 0v35M-15-25l30 17M-15 25l30-17"/><path d="M-7-6h14v12H-7z"/>'],
  ['policy-search', 'Tra cứu chính sách', '<path d="M-22-31h30l17 17v48h-47zM8-31v19h17"/><path d="M-11-4h17M-11 6h13"/><circle cx="12" cy="12" r="10"/><path d="m19 19 10 10"/>'],
  ['employee-hub', 'Không gian nhân viên', '<path d="M-31 28h62M-24 28V-3L0-20 24-3v31M-7 28V8H7v20"/><path d="M-13-2h7M6-2h7"/><circle cx="-10" cy="-12" r="5"/><circle cx="10" cy="-12" r="5"/>'],
  ['notifications', 'Thông báo nội bộ', '<path d="M-24 17h48l-7-9v-13a17 17 0 0 0-34 0V8z"/><path d="M-9 25q9 13 18 0"/><circle cx="19" cy="-23" r="7"/>'],
  ['security-access', 'Phân quyền và bảo mật', '<rect x="-25" y="-5" width="50" height="39" rx="7"/><path d="M-16-5v-11a16 16 0 0 1 32 0v11"/><circle cx="0" cy="12" r="5"/><path d="M0 17v8"/>'],
  ['department-grid', 'Cơ cấu phòng ban', '<rect x="-27" y="-28" width="22" height="20" rx="4"/><rect x="5" y="-28" width="22" height="20" rx="4"/><rect x="-27" y="8" width="22" height="20" rx="4"/><rect x="5" y="8" width="22" height="20" rx="4"/><path d="M-16-8v8h32v8"/>'],
  ['performance-chart', 'Hiệu suất nhóm', '<path d="M-30 25h60M-25 17V-2h10v19M-5 17v-33H5v33M15 17V-8h10v25"/><path d="m-25-13 15-10 15 6 18-14"/>'],
  ['payslip-document', 'Phiếu lương điện tử', '<path d="M-22-33h34l14 14v51h-48zM12-33v16h14"/><path d="M-12-4h27M-12 6h27M-12 16h16"/><circle cx="16" cy="22" r="10"/><path d="M16 16v12M19 18h-5a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4h-5"/>'],
  ['kiosk-terminal', 'Kiosk chấm công', '<rect x="-23" y="-34" width="46" height="66" rx="7"/><circle cx="0" cy="-11" r="12"/><path d="M-15 12q15-20 30 0M-10 23h20M-7 33v7M7 33v7M-17 40h34"/>'],
  ['employee-feedback', 'Góp ý nhân viên', '<path d="M-29-24h58v40H4L-12 31V16h-17z"/><path d="M-16-10h32M-16 0h23"/><circle cx="19" cy="-24" r="8"/>'],
  ['company-calendar', 'Lịch công ty', '<rect x="-28" y="-27" width="56" height="55" rx="7"/><path d="M-15-35v16M15-35v16M-28-10h56M-15 1h7M5 1h7M-15 14h7M5 14h7"/>'],
];
const palette = [
  ['#A99AFF', '#635BFF', '#29235E'], ['#7DD3FC', '#2586C7', '#173B67'], ['#6EE7C2', '#1C9D91', '#174B5D'],
  ['#F9A8D4', '#CE5D9C', '#61365F'], ['#FCD34D', '#D28B35', '#594329'], ['#93C5FD', '#597AC8', '#303A77'],
];
const esc = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

for (const [index, [id, label, motif]] of scenes.entries()) {
  const [light, mid, dark] = palette[index % palette.length];
  const bars = [28 + (index * 7) % 36, 38 + (index * 11) % 34, 31 + (index * 13) % 42, 25 + (index * 17) % 45];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" fill="none" role="img" aria-labelledby="title desc">
  <title id="title">${esc(label)} — PeopleInsight AI</title><desc id="desc">Minh họa nghiệp vụ phong cách isometric dạng SVG, không chứa dữ liệu doanh nghiệp.</desc>
  <defs><linearGradient id="bg" x1="60" y1="20" x2="720" y2="500" gradientUnits="userSpaceOnUse"><stop stop-color="#20264c"/><stop offset="1" stop-color="#0f1228"/></linearGradient><radialGradient id="glow"><stop stop-color="${mid}" stop-opacity=".42"/><stop offset="1" stop-color="${mid}" stop-opacity="0"/></radialGradient><linearGradient id="top" x1="250" y1="340" x2="540" y2="445" gradientUnits="userSpaceOnUse"><stop stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient><linearGradient id="side" x1="520" y1="365" x2="565" y2="440" gradientUnits="userSpaceOnUse"><stop stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient><filter id="shadow" x="170" y="60" width="480" height="410" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="16"/></filter></defs>
  <rect width="800" height="500" rx="28" fill="url(#bg)"/><ellipse cx="550" cy="160" rx="260" ry="215" fill="url(#glow)"/>
  <g opacity=".35" stroke="#fff" stroke-opacity=".34"><ellipse cx="405" cy="245" rx="274" ry="87" transform="rotate(-20 405 245)"/><ellipse cx="405" cy="245" rx="225" ry="65" transform="rotate(24 405 245)"/></g>
  <circle cx="154" cy="106" r="3" fill="${light}"/><circle cx="665" cy="118" r="2.5" fill="#fff" opacity=".8"/><circle cx="690" cy="306" r="3" fill="${light}"/><circle cx="181" cy="344" r="2" fill="#fff" opacity=".6"/>
  <ellipse cx="410" cy="414" rx="181" ry="31" fill="#000" opacity=".28" filter="url(#shadow)"/>
  <g><path d="m231 347 174-91 174 91-174 93z" fill="url(#top)"/><path d="m231 347 174 93v31l-174-94z" fill="${dark}"/><path d="m405 440 174-93v31l-174 93z" fill="url(#side)"/><path d="m267 347 138-72 138 72-138 73z" fill="#fff" opacity=".14"/></g>
  <g transform="translate(405 226)"><path d="m0-119 93 49v126L0 105l-93-49V-70z" fill="#20264a" stroke="#fff" stroke-opacity=".25" stroke-width="2"/><path d="m0-119 93 49v27L0 7-93-43v-27z" fill="${dark}"/><path d="M0 7 93-43v99L0 105z" fill="#11162f"/><path d="m0 7-93-50v99L0 105z" fill="#303861"/>
    <path d="m-72-41 72-39 72 39v71L0 68l-72-38z" fill="#ffffff" fill-opacity=".09" stroke="#fff" stroke-opacity=".22"/>
    <g transform="translate(0 -5)" stroke="${light}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${motif}</g>
    <rect x="-45" y="47" width="90" height="4" rx="2" fill="#fff" opacity=".65"/><rect x="-45" y="57" width="58" height="3" rx="1.5" fill="#fff" opacity=".3"/>
  </g>
  <g transform="translate(541 132)"><rect width="116" height="74" rx="13" fill="#fff" fill-opacity=".10" stroke="#fff" stroke-opacity=".24"/><circle cx="24" cy="24" r="11" fill="${mid}"/><path d="M45 20h48M45 29h35" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/><g transform="translate(19 63)">${bars.map((height, barIndex) => `<rect x="${barIndex * 18}" y="${-height}" width="10" height="${height}" rx="3" fill="${barIndex === 3 ? light : mid}" opacity="${.56 + barIndex * .12}"/>`).join('')}</g></g>
  <g transform="translate(167 262)"><circle r="37" fill="url(#top)" stroke="#fff" stroke-opacity=".3"/><circle r="20" fill="#fff" fill-opacity=".22"/><path d="M-9 1 0-14 9 1 0 14z" fill="#fff" opacity=".88"/></g>
  <text x="48" y="447" fill="#fff" fill-opacity=".92" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="19" font-weight="600">${esc(label)}</text><text x="48" y="472" fill="#bfc5e5" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="11" letter-spacing="2">PEOPLEINSIGHT · PEOPLE FIRST</text>
  </svg>`;
  fs.writeFileSync(path.join(outDir, `${id}.svg`), svg);
}
console.log(`Generated ${scenes.length} isometric SVG scenes at ${outDir}`);

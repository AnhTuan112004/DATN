import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as lucide from 'lucide-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconCatalog = JSON.parse(fs.readFileSync(path.join(root, 'frontend/src/data/px18-business-icons.json'), 'utf8'));
const iconDirectory = path.join(root, 'frontend/public/images/px18/business-icons');
const logoDirectory = path.join(root, 'frontend/public/images/px18/brand-logos');
const lottieDirectory = path.join(root, 'frontend/public/images/px18/lottie');
const manifestDirectory = path.join(root, 'frontend/src/data');
for (const directory of [iconDirectory, logoDirectory, lottieDirectory]) fs.mkdirSync(directory, { recursive: true });

const orbColors = [
  ['#B7A7FF', '#6654D9', '#28245C'], ['#A7F0FF', '#4A9DB8', '#183C62'],
  ['#A7F2D8', '#4DAA98', '#184B53'], ['#FFD4E8', '#BE65A4', '#5D3159'],
];
const safe = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);

for (const [index, item] of iconCatalog.entries()) {
  const Icon = lucide[item.icon];
  if (!Icon) throw new Error(`Missing Lucide icon export: ${item.icon}`);
  const paths = renderToStaticMarkup(createElement(Icon, { width: 50, height: 50, strokeWidth: 1.8, color: '#FFFFFF', 'aria-hidden': true }))
    .replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/currentColor/g, '#FFFFFF');
  const [light, mid, dark] = orbColors[index % orbColors.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-labelledby="title-${item.id} desc-${item.id}"><title id="title-${item.id}">${safe(item.name)} · PeopleInsight AI</title><desc id="desc-${item.id}">Biểu tượng nghiệp vụ PeopleInsight AI dạng khối cầu vector, nhóm ${safe(item.group)}.</desc><defs><radialGradient id="orb-${item.id}" cx="32%" cy="24%" r="78%"><stop offset="0" stop-color="${light}"/><stop offset=".48" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient><filter id="shadow-${item.id}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#1B2450" flood-opacity=".22"/></filter></defs><circle cx="80" cy="76" r="61" fill="url(#orb-${item.id})" filter="url(#shadow-${item.id})"/><ellipse cx="61" cy="49" rx="24" ry="12" transform="rotate(-24 61 49)" fill="#FFFFFF" opacity=".28"/><g transform="translate(55 51)" fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.25">${paths}</g><circle cx="117" cy="38" r="4" fill="#A7F0FF"/><circle cx="40" cy="108" r="3" fill="#FFFFFF" opacity=".7"/></svg>`;
  fs.writeFileSync(path.join(iconDirectory, `${item.id}.svg`), svg);
}

const mark = (dark = false, monochrome = false) => {
  const fill = monochrome ? (dark ? '#FFFFFF' : '#263251') : 'url(#brand-gradient)';
  const node = monochrome ? (dark ? '#FFFFFF' : '#263251') : '#54D9E8';
  return `<defs><linearGradient id="brand-gradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#635BFF"/><stop offset="1" stop-color="#0EA5E9"/></linearGradient></defs><rect x="4" y="4" width="56" height="56" rx="17" fill="${fill}"/><path d="M19 45V19h14a9 9 0 0 1 0 18H19m19 8V19h4l10 15V19" fill="none" stroke="${dark || monochrome ? '#FFFFFF' : '#FFFFFF'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="51" cy="47" r="4" fill="${node}"/>`;
};
const logos = [
  { id: 'logo-horizontal-light', title: 'Logo ngang · nền sáng', width: 360, height: 72, dark: false, mono: false, layout: 'horizontal', text: '#182039' },
  { id: 'logo-horizontal-dark', title: 'Logo ngang · nền tối', width: 360, height: 72, dark: true, mono: false, layout: 'horizontal', text: '#F8FAFC' },
  { id: 'logo-stacked-light', title: 'Logo dọc · nền sáng', width: 180, height: 156, dark: false, mono: false, layout: 'stacked', text: '#182039' },
  { id: 'logo-stacked-dark', title: 'Logo dọc · nền tối', width: 180, height: 156, dark: true, mono: false, layout: 'stacked', text: '#F8FAFC' },
  { id: 'logo-mark-color', title: 'Biểu trưng PI · màu', width: 72, height: 72, dark: false, mono: false, layout: 'mark', text: '#182039' },
  { id: 'logo-mark-monochrome', title: 'Biểu trưng PI · đơn sắc', width: 72, height: 72, dark: false, mono: true, layout: 'mark', text: '#182039' },
];
for (const logo of logos) {
  const dark = logo.dark ? '<rect width="100%" height="100%" rx="14" fill="#111735"/>' : '';
  let body = `<g transform="translate(${logo.layout === 'horizontal' ? 2 : (logo.width - 64) / 2} ${logo.layout === 'horizontal' ? 4 : 4})">${mark(logo.dark, logo.mono)}</g>`;
  if (logo.layout !== 'mark') {
    const x = logo.layout === 'horizontal' ? 78 : logo.width / 2;
    const y = logo.layout === 'horizontal' ? 34 : 104;
    const anchor = logo.layout === 'horizontal' ? 'start' : 'middle';
    body += `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="${logo.layout === 'horizontal' ? 22 : 20}" font-weight="700" fill="${logo.text}">PeopleInsight <tspan fill="${logo.dark ? '#8EA4FF' : '#635BFF'}">AI</tspan></text>${logo.layout === 'stacked' ? `<text x="${x}" y="126" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="9" font-weight="600" letter-spacing="1.2" fill="${logo.text}" opacity=".68">THẤU HIỂU CON NGƯỜI</text>` : ''}`;
  }
  fs.writeFileSync(path.join(logoDirectory, `${logo.id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${logo.width} ${logo.height}" role="img" aria-labelledby="title"><title id="title">${safe(logo.title)} · PeopleInsight AI</title>${dark}${body}</svg>`);
}

const lottieAssets = [
  ['brand-reveal', 'Logo reveal', 'Biểu trưng thương hiệu xuất hiện theo nhịp mở đầu.', '#635BFF', 'reveal'],
  ['ai-pulse', 'AI pulse', 'PeopleAI phát nhịp sáng nhẹ khi sẵn sàng.', '#635BFF', 'pulse'],
  ['neural-wave', 'Neural wave', 'Các nút kết nối lần lượt truyền tín hiệu.', '#0EA5E9', 'network'],
  ['glass-flow', 'Glass flow', 'Lớp màu chuyển động chậm trong bề mặt kính.', '#8B79E8', 'glass'],
  ['chapter-transition', 'Chapter transition', 'Dấu chuyển chương kể chuyện theo chiều ngang.', '#0EA5E9', 'transition'],
  ['job-reveal', 'Job reveal', 'Thẻ cơ hội nghề nghiệp xuất hiện có thứ tự.', '#635BFF', 'cards'],
  ['cv-upload', 'CV upload', 'Tài liệu và tiến trình tải lên được minh họa.', '#0EA5E9', 'upload'],
  ['success-check', 'Success', 'Dấu xác nhận xuất hiện sau khi thao tác hoàn thành.', '#10B981', 'success'],
  ['face-scan', 'Face scan', 'Khung quét minh họa; không dùng làm tín hiệu xác thực.', '#0EA5E9', 'scan'],
  ['chart-reveal', 'Chart reveal', 'Các cột biểu đồ đi lên theo nhịp.', '#635BFF', 'chart'],
  ['skeleton-flow', 'Skeleton flow', 'Dải sáng chạy trên khung tải dữ liệu.', '#8B79E8', 'skeleton'],
  ['empty-state', 'Empty state', 'Vòng chờ nhẹ dẫn mắt về nội dung trống.', '#0EA5E9', 'empty'],
  ['notification-arrival', 'Notification arrival', 'Thông báo mới được nhấn nhẹ khi xuất hiện.', '#F59E0B', 'notification'],
  ['toast-enter', 'Toast enter', 'Thông điệp phản hồi đi vào vùng hiển thị.', '#10B981', 'toast'],
  ['calendar-focus', 'Calendar focus', 'Ngày hẹn được nhấn bằng chuyển động tinh gọn.', '#635BFF', 'calendar'],
  ['team-handoff', 'Team handoff', 'Các nút kết nối gợi ý bước bàn giao giữa đội ngũ.', '#0EA5E9', 'handoff'],
].map(([id, title, description, color, type], index) => ({ id, title, description, color, type, index }));

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const ease = { x: [0.333], y: [0] };
const easeIn = { x: [0.667], y: [1] };
const animated = (from, to, phase = 0) => ({ a: 1, k: [
  { t: phase, s: from, e: to, o: ease, i: easeIn },
  { t: phase + 15, s: to, e: from, o: ease, i: easeIn },
  { t: phase + 30, s: from },
] });
const staticProp = (value) => ({ a: 0, k: value });

function shapeLayer(spec, index, color) {
  const shape = spec.shape === 'rect'
    ? { ty: 'rc', d: 1, s: staticProp(spec.size), p: staticProp([0, 0]), r: staticProp(spec.radius ?? 6), nm: `${spec.name} shape`, mn: 'ADBE Vector Shape - Rect', hd: false, ix: 1 }
    : { ty: 'el', d: 1, s: staticProp(spec.size), p: staticProp([0, 0]), nm: `${spec.name} shape`, mn: 'ADBE Vector Shape - Ellipse', hd: false, ix: 1 };
  const style = spec.stroke
    ? { ty: 'st', c: staticProp(toRgb(color)), o: staticProp(100), w: staticProp(spec.stroke), lc: 2, lj: 2, ml: 4, bm: 0, nm: `${spec.name} stroke`, mn: 'ADBE Vector Graphic - Stroke', hd: false, ix: 2 }
    : { ty: 'fl', c: staticProp(toRgb(color)), o: staticProp(100), r: 1, bm: 0, nm: `${spec.name} fill`, mn: 'ADBE Vector Graphic - Fill', hd: false, ix: 2 };
  const group = { ty: 'gr', it: [shape, style, { ty: 'tr', p: staticProp([0, 0]), a: staticProp([0, 0]), s: staticProp([100, 100]), r: staticProp(0), o: staticProp(100), sk: staticProp(0), sa: staticProp(0), nm: 'Transform', ix: 3 }], nm: spec.name, np: 3, cix: 2, bm: 0, ix: 1, mn: 'ADBE Vector Group', hd: false };
  const scaleStart = spec.stroke ? [92, 92, 100] : [84, 84, 100];
  const scaleEnd = spec.stroke ? [108, 108, 100] : [103, 103, 100];
  const positionStart = [spec.x, spec.y + (spec.moveY || 0), 0];
  const positionEnd = [spec.x + (spec.moveX || 0), spec.y - (spec.moveY || 0), 0];
  const opacityStart = spec.opacityStart ?? 65;
  const opacityEnd = spec.opacityEnd ?? 100;
  return {
    ddd: 0, ind: index + 1, ty: 4, nm: spec.name, sr: 1,
    ks: { o: animated([opacityStart], [opacityEnd]), r: animated([spec.rotate || 0], [(spec.rotate || 0) + (spec.rotation || 0)]), p: animated(positionStart, positionEnd), a: staticProp([0, 0, 0]), s: animated(scaleStart, scaleEnd) },
    ao: 0, shapes: [group], ip: 0, op: 60, st: 0, bm: 0,
  };
}

const motionShapes = {
  reveal: [{ shape: 'ellipse', name: 'Core', x: 80, y: 80, size: [44, 44], moveY: 3, opacityStart: 5 }, { shape: 'ellipse', name: 'Orbit', x: 80, y: 80, size: [92, 92], stroke: 5, opacityStart: 30 }],
  pulse: [{ shape: 'ellipse', name: 'Core', x: 80, y: 80, size: [42, 42] }, { shape: 'ellipse', name: 'Pulse ring', x: 80, y: 80, size: [76, 76], stroke: 5, opacityStart: 25 }, { shape: 'ellipse', name: 'Outer pulse', x: 80, y: 80, size: [118, 118], stroke: 3, opacityStart: 15 }],
  network: [{ shape: 'ellipse', name: 'Node A', x: 42, y: 80, size: [22, 22], moveX: 5 }, { shape: 'ellipse', name: 'Node B', x: 80, y: 45, size: [22, 22], moveY: 5 }, { shape: 'ellipse', name: 'Node C', x: 118, y: 80, size: [22, 22], moveX: -5 }, { shape: 'ellipse', name: 'Node D', x: 80, y: 115, size: [22, 22], moveY: -5 }, { shape: 'ellipse', name: 'Center node', x: 80, y: 80, size: [20, 20] }],
  glass: [{ shape: 'rect', name: 'Glass panel A', x: 68, y: 80, size: [76, 56], radius: 16, rotate: -18, rotation: 8, opacityStart: 55 }, { shape: 'rect', name: 'Glass panel B', x: 92, y: 80, size: [76, 56], radius: 16, rotate: 18, rotation: -8, opacityStart: 55 }],
  transition: [{ shape: 'ellipse', name: 'Chapter 1', x: 38, y: 80, size: [34, 34], moveX: 14 }, { shape: 'ellipse', name: 'Chapter 2', x: 80, y: 80, size: [48, 48] }, { shape: 'ellipse', name: 'Chapter 3', x: 122, y: 80, size: [34, 34], moveX: -14 }],
  cards: [{ shape: 'rect', name: 'Role card 1', x: 56, y: 88, size: [42, 58], radius: 8, moveY: 5 }, { shape: 'rect', name: 'Role card 2', x: 104, y: 76, size: [42, 58], radius: 8, moveY: 9, opacityStart: 45 }, { shape: 'rect', name: 'Role card 3', x: 80, y: 112, size: [42, 18], radius: 6, opacityStart: 35 }],
  upload: [{ shape: 'rect', name: 'CV document', x: 80, y: 83, size: [54, 68], radius: 8, stroke: 4, moveY: 5 }, { shape: 'rect', name: 'Upload arrow', x: 80, y: 76, size: [5, 36], radius: 3, moveY: -10 }, { shape: 'rect', name: 'Upload base', x: 80, y: 112, size: [38, 5], radius: 3, opacityStart: 35 }],
  success: [{ shape: 'ellipse', name: 'Success ring', x: 80, y: 80, size: [106, 106], stroke: 5, opacityStart: 30 }, { shape: 'rect', name: 'Check short', x: 66, y: 84, size: [7, 25], radius: 4, rotate: -42, rotation: -4 }, { shape: 'rect', name: 'Check long', x: 91, y: 75, size: [7, 43], radius: 4, rotate: 42, rotation: 4 }],
  scan: [{ shape: 'rect', name: 'Scan frame', x: 80, y: 80, size: [90, 72], radius: 15, stroke: 4, opacityStart: 35 }, { shape: 'rect', name: 'Scan line', x: 80, y: 58, size: [70, 4], radius: 2, moveY: 22 }, { shape: 'ellipse', name: 'Face indicator', x: 80, y: 80, size: [30, 38], stroke: 4, opacityStart: 30 }],
  chart: [{ shape: 'rect', name: 'Chart bar 1', x: 48, y: 95, size: [18, 34], radius: 5, moveY: 10 }, { shape: 'rect', name: 'Chart bar 2', x: 80, y: 78, size: [18, 68], radius: 5, moveY: 14 }, { shape: 'rect', name: 'Chart bar 3', x: 112, y: 58, size: [18, 108], radius: 5, moveY: 18 }, { shape: 'rect', name: 'Chart base', x: 80, y: 132, size: [92, 4], radius: 2, opacityStart: 70 }],
  skeleton: [{ shape: 'rect', name: 'Loading title', x: 78, y: 48, size: [92, 9], radius: 5, opacityStart: 25 }, { shape: 'rect', name: 'Loading row 1', x: 80, y: 76, size: [112, 12], radius: 6, opacityStart: 35 }, { shape: 'rect', name: 'Loading row 2', x: 80, y: 101, size: [112, 12], radius: 6, opacityStart: 45 }, { shape: 'rect', name: 'Loading row 3', x: 80, y: 126, size: [112, 12], radius: 6, opacityStart: 35 }],
  empty: [{ shape: 'ellipse', name: 'Empty ring', x: 80, y: 80, size: [86, 86], stroke: 4, opacityStart: 35 }, { shape: 'ellipse', name: 'Empty center', x: 80, y: 80, size: [16, 16] }, { shape: 'ellipse', name: 'Orbiting point', x: 80, y: 29, size: [12, 12], moveY: 4 }],
  notification: [{ shape: 'ellipse', name: 'Notification bell', x: 80, y: 72, size: [48, 48], stroke: 5, moveY: 3 }, { shape: 'rect', name: 'Bell base', x: 80, y: 103, size: [62, 5], radius: 3 }, { shape: 'ellipse', name: 'Unread dot', x: 119, y: 43, size: [16, 16], opacityStart: 10 }],
  toast: [{ shape: 'rect', name: 'Toast card', x: 80, y: 80, size: [116, 50], radius: 14, moveY: 8 }, { shape: 'ellipse', name: 'Toast status', x: 43, y: 80, size: [18, 18] }, { shape: 'rect', name: 'Toast message', x: 89, y: 80, size: [48, 6], radius: 3, opacityStart: 35 }],
  calendar: [{ shape: 'rect', name: 'Calendar body', x: 80, y: 85, size: [94, 82], radius: 12, stroke: 4, moveY: 4 }, { shape: 'rect', name: 'Calendar header', x: 80, y: 57, size: [78, 6], radius: 3 }, { shape: 'ellipse', name: 'Selected date', x: 101, y: 91, size: [18, 18], opacityStart: 30 }],
  handoff: [{ shape: 'rect', name: 'Connection A', x: 61, y: 80, size: [42, 4], radius: 2, rotate: -28, rotation: 8, opacityStart: 60 }, { shape: 'rect', name: 'Connection B', x: 99, y: 80, size: [42, 4], radius: 2, rotate: 28, rotation: -8, opacityStart: 60 }, { shape: 'ellipse', name: 'Handoff node A', x: 46, y: 91, size: [30, 30], moveX: 5 }, { shape: 'ellipse', name: 'Handoff node B', x: 80, y: 61, size: [30, 30] }, { shape: 'ellipse', name: 'Handoff node C', x: 114, y: 91, size: [30, 30], moveX: -5 }],
};

for (const [assetIndex, asset] of lottieAssets.entries()) {
  const layers = motionShapes[asset.type].map((spec, index) => shapeLayer(spec, index, asset.color));
  const animation = { v: '5.7.4', fr: 30, ip: 0, op: 60, w: 160, h: 160, nm: `PeopleInsight AI · ${asset.title}`, ddd: 0, assets: [], layers, markers: [] };
  fs.writeFileSync(path.join(lottieDirectory, `${asset.id}.json`), `${JSON.stringify(animation)}\n`);
  asset.path = `/images/px18/lottie/${asset.id}.json`;
  asset.assetNumber = assetIndex + 1;
}
fs.writeFileSync(path.join(manifestDirectory, 'px18-lottie-assets.json'), `${JSON.stringify(lottieAssets, null, 2)}\n`);

console.log(`Generated ${iconCatalog.length}/64 independent business icon SVGs, ${logos.length}/6 logo SVGs, and ${lottieAssets.length}/16 Lottie JSON assets.`);

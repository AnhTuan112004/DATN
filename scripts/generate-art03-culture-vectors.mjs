import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'frontend', 'public', 'images', 'art-v1-6', 'culture-scenes');
const scenes = [
  { id: 'team-dialogue', title: 'Trao đổi trong nhóm', accent: '#60A5FA', people: [[360, 355], [610, 315], [850, 355]], object: 'table' },
  { id: 'new-teammate', title: 'Chào đón thành viên mới', accent: '#A78BFA', people: [[390, 365], [690, 345], [900, 375]], object: 'welcome' },
  { id: 'idea-session', title: 'Cùng phát triển ý tưởng', accent: '#2DD4BF', people: [[385, 355], [660, 385], [890, 345]], object: 'board' },
  { id: 'team-workshop', title: 'Buổi chia sẻ kỹ năng', accent: '#FBBF24', people: [[340, 385], [535, 395], [735, 395], [930, 385]], object: 'screen' },
  { id: 'small-celebration', title: 'Khoảnh khắc chúc mừng', accent: '#FB7185', people: [[365, 390], [610, 365], [855, 390]], object: 'cake' },
  { id: 'community-garden', title: 'Cùng chăm sóc khu vườn', accent: '#34D399', people: [[390, 390], [720, 380]], object: 'plant' },
  { id: 'quiet-break', title: 'Giờ nghỉ giữa ngày', accent: '#818CF8', people: [[440, 390], [800, 390]], object: 'tea' },
  { id: 'peer-feedback', title: 'Góp ý và lắng nghe', accent: '#38BDF8', people: [[410, 355], [775, 355]], object: 'speech' },
  { id: 'knowledge-share', title: 'Chia sẻ kinh nghiệm', accent: '#C084FC', people: [[350, 370], [580, 350], [830, 370]], object: 'book' },
  { id: 'product-demo', title: 'Giới thiệu sản phẩm', accent: '#22D3EE', people: [[380, 365], [860, 370]], object: 'monitor' },
  { id: 'team-lunch', title: 'Bữa trưa cùng đồng nghiệp', accent: '#F97316', people: [[335, 370], [550, 350], [770, 350], [950, 370]], object: 'table' },
  { id: 'peer-mentoring', title: 'Đồng hành phát triển', accent: '#A3E635', people: [[410, 360], [800, 360]], object: 'document' },
  { id: 'recognition-moment', title: 'Ghi nhận đóng góp', accent: '#F59E0B', people: [[360, 380], [610, 350], [860, 380]], object: 'star' },
  { id: 'first-day-guide', title: 'Hướng dẫn ngày đầu tiên', accent: '#2DD4BF', people: [[395, 370], [820, 360]], object: 'welcome' },
  { id: 'inclusive-team', title: 'Nhiều góc nhìn cùng tham gia', accent: '#E879F9', people: [[320, 390], [510, 365], [710, 365], [900, 390]], object: 'speech' },
  { id: 'team-retrospective', title: 'Cùng nhìn lại chặng đường', accent: '#818CF8', people: [[370, 370], [620, 350], [870, 370]], object: 'board' },
];

const person = (x, y, color, index) => {
  const armY = index % 2 ? 48 : 63;
  return `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="154" rx="67" ry="12" fill="#050B20" fill-opacity=".22"/><path d="M-44 124  -31 62Q0 40 31 62L44 124Q0 145-44 124Z" fill="${color}"/><path d="M-27 72Q-58 ${armY} -74 83M27 72Q59 ${armY} 74 83" fill="none" stroke="${color}" stroke-width="17" stroke-linecap="round"/><circle cy="28" r="31" fill="#F4C6A6"/><path d="M-31 27Q-29 -15 3 -9Q31 -7 31 25Q13 8 -2 9Q-16 11-31 27Z" fill="#17213F"/><path d="M-12 32h2m20 0h2" stroke="#24314D" stroke-width="4" stroke-linecap="round"/><path d="M-7 45q8 7 16 0" fill="none" stroke="#B56B72" stroke-width="3" stroke-linecap="round"/></g>`;
};

const object = (kind, accent) => {
  const stroke = '#E7ECFF';
  const base = `<ellipse cx="640" cy="601" rx="310" ry="26" fill="#050B20" fill-opacity=".28"/>`;
  const objects = {
    table: `<path d="m340 510 300-80 300 80-300 91-300-91Z" fill="#263455" stroke="${stroke}" stroke-opacity=".55" stroke-width="5"/><path d="m390 525-10 105m510-105 10 105" stroke="#8190B4" stroke-width="11" stroke-linecap="round"/><rect x="577" y="424" width="126" height="72" rx="9" fill="#101A38" stroke="${stroke}" stroke-width="5"/><path d="m624 480 20-27 24 27" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    welcome: `<path d="M540 185h225v360H540z" fill="#182443" stroke="${stroke}" stroke-opacity=".55" stroke-width="5"/><path d="M582 545V283q0-65 66-65t66 65v262" fill="#29385D" stroke="${accent}" stroke-width="7"/><circle cx="690" cy="412" r="6" fill="#F8FAFC"/><rect x="474" y="520" width="41" height="72" rx="20" fill="#34D399"/><path d="M494 521q-60-36-42-72 44 8 42 72Zm2 4q52-51 78-25-17 39-78 25" fill="#2DD4BF"/>`,
    board: `<rect x="465" y="202" width="350" height="235" rx="15" fill="#F8FAFC" stroke="#A9B7D6" stroke-width="8"/><rect x="505" y="250" width="68" height="58" rx="8" fill="${accent}"/><rect x="605" y="250" width="68" height="58" rx="8" fill="#FBBF24"/><rect x="704" y="250" width="68" height="58" rx="8" fill="#F472B6"/><path d="M524 350h214M524 382h144" stroke="#CBD5E1" stroke-width="12" stroke-linecap="round"/><path d="M638 437v92m-78 0h156" stroke="#A9B7D6" stroke-width="9" stroke-linecap="round"/>`,
    screen: `<rect x="475" y="195" width="330" height="236" rx="16" fill="#111B39" stroke="#A8B6D2" stroke-width="7"/><rect x="500" y="220" width="280" height="185" rx="8" fill="#E9EEFB"/><path d="M530 370V325l40-35 40 22 53-58 40 36 55-46" fill="none" stroke="${accent}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M640 432v75m-85 0h170" stroke="#A8B6D2" stroke-width="10" stroke-linecap="round"/>`,
    cake: `<rect x="540" y="450" width="200" height="112" rx="18" fill="#F8FAFC"/><path d="M540 490h200v55q0 17-18 17H558q-18 0-18-17z" fill="${accent}"/><path d="M582 444v-54m58 54v-68m58 68v-54" stroke="#FBBF24" stroke-width="11" stroke-linecap="round"/><path d="M575 380q8-18 15 0m43-21q8-18 15 0m43 21q8-18 15 0" fill="#FBBF24"/>`,
    plant: `<path d="m550 526 82 0 12 98h-106z" fill="#D78363"/><path d="M590 528q-12-90-74-105 0 64 74 105Zm8-7q15-88 84-99-4 62-84 99Zm-3-20q-4-114 46-145 25 82-46 145Z" fill="#34D399" stroke="#158E78" stroke-width="5"/><path d="M594 524v-118m0 116-58-69m61 63 61-69" stroke="#166A5E" stroke-width="6"/>`,
    tea: `<path d="M548 440h150v91q0 27-28 27h-94q-28 0-28-27z" fill="#F8FAFC"/><path d="M698 462h35q35 0 35 34t-35 34h-35" fill="none" stroke="#F8FAFC" stroke-width="14"/><path d="M576 421q-14-28 3-48m43 48q-14-28 3-48m42 48q-14-28 3-48" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round"/><ellipse cx="623" cy="565" rx="112" ry="17" fill="#3C4A6D"/>`,
    speech: `<path d="M480 240h320q22 0 22 22v142q0 22-22 22H643l-75 58v-58h-88q-22 0-22-22V262q0-22 22-22Z" fill="#F8FAFC"/><path d="M535 300h210m-210 44h155" stroke="${accent}" stroke-width="15" stroke-linecap="round"/><circle cx="754" cy="384" r="9" fill="#FBBF24"/>`,
    book: `<path d="M470 292q90-34 170 15v221q-80-49-170-15zM810 292q-90-34-170 15v221q80-49 170-15z" fill="#F8FAFC" stroke="#9BAACB" stroke-width="7"/><path d="M500 343h94m-94 37h94m-94 37h72m116-74h94m-94 37h94m-94 37h72" stroke="${accent}" stroke-width="9" stroke-linecap="round"/>`,
    monitor: `<rect x="490" y="210" width="300" height="220" rx="17" fill="#101A38" stroke="#CFD8EB" stroke-width="8"/><rect x="516" y="236" width="248" height="169" rx="9" fill="#E6ECF9"/><circle cx="640" cy="314" r="48" fill="${accent}" fill-opacity=".75"/><path d="M640 430v72m-76 0h152" stroke="#AAB8D6" stroke-width="11" stroke-linecap="round"/><circle cx="640" cy="420" r="5" fill="#AAB8D6"/>`,
    document: `<rect x="530" y="202" width="220" height="310" rx="15" fill="#F8FAFC" stroke="#AAB7D6" stroke-width="7"/><path d="M574 270h132m-132 43h132m-132 43h94m-94 62 31 31 67-77" stroke="${accent}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`,
    star: `<path d="m640 200 39 88 95 8-72 63 22 94-84-49-84 49 22-94-72-63 95-8z" fill="${accent}" stroke="#F8FAFC" stroke-width="8" stroke-linejoin="round"/><circle cx="640" cy="353" r="19" fill="#F8FAFC"/>`,
  };
  return `${base}${objects[kind]}`;
};

function renderScene(scene, index) {
  const palette = ['#2DD4BF', '#60A5FA', '#A78BFA', '#F472B6'];
  const people = scene.people.map(([x, y], personIndex) => person(x, y, palette[(personIndex + index) % palette.length], personIndex + index)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" role="img" aria-labelledby="title-${scene.id} desc-${scene.id}">
<title id="title-${scene.id}">ART03 · ${scene.title}</title><desc id="desc-${scene.id}">Minh họa vector concept về hoạt động đội nhóm; không phải ảnh hoặc nội dung doanh nghiệp đã xác minh.</desc>
<defs><linearGradient id="bg-${scene.id}" x1="40" y1="20" x2="1200" y2="780" gradientUnits="userSpaceOnUse"><stop stop-color="#121A37"/><stop offset="1" stop-color="#28375C"/></linearGradient><radialGradient id="glow-${scene.id}" cx="0" cy="0" r="1" gradientTransform="matrix(370 310 -340 400 640 365)" gradientUnits="userSpaceOnUse"><stop stop-color="${scene.accent}" stop-opacity=".37"/><stop offset="1" stop-color="${scene.accent}" stop-opacity="0"/></radialGradient></defs>
<rect width="1280" height="800" rx="36" fill="url(#bg-${scene.id})"/><rect x="86" y="82" width="1108" height="575" rx="28" fill="#101831" fill-opacity=".55" stroke="#FFFFFF" stroke-opacity=".12" stroke-width="4"/><path d="M110 129h1060M130 100v505m1020-505v505" stroke="#FFFFFF" stroke-opacity=".09" stroke-width="5"/><circle cx="640" cy="370" r="338" fill="url(#glow-${scene.id})"/><path d="M90 655h1100l-78 74H168z" fill="#101831" fill-opacity=".8"/><path d="M90 655h1100" stroke="#94A3C7" stroke-opacity=".42" stroke-width="5"/>
${object(scene.object, scene.accent)}${people}<circle cx="1120" cy="185" r="27" fill="${scene.accent}" fill-opacity=".88"/><circle cx="164" cy="536" r="9" fill="#F8FAFC" fill-opacity=".75"/><path d="M1050 526q42-34 70 0" fill="none" stroke="${scene.accent}" stroke-width="7" stroke-linecap="round"/>
</svg>`;
}

fs.mkdirSync(outDir, { recursive: true });
for (const [index, scene] of scenes.entries()) {
  fs.writeFileSync(path.join(outDir, `${scene.id}.svg`), renderScene(scene, index), 'utf8');
}
console.log(`Generated ${scenes.length} ART03 culture vector concepts in ${path.relative(root, outDir)}.`);

import { useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';

const moments = [
  ['09:00', 'Bắt đầu bên ly cà phê', 'Tôi cùng cả nhóm chọn việc quan trọng nhất trong ngày. Hôm nay, chúng tôi muốn giúp ứng viên điền hồ sơ nhanh hơn trên điện thoại.', 'coffee'],
  ['10:30', 'Vẽ thử một ý tưởng', 'Chúng tôi thử rút gọn biểu mẫu. Một đồng nghiệp đóng vai ứng viên và chỉ ra ngay chỗ khó tìm nút tải CV.', 'workshop'],
  ['12:00', 'Ăn trưa cùng đồng đội', 'Tôi rời màn hình, ghé bàn bên rủ mọi người đi ăn và làm quen với một bạn vừa gia nhập nhóm.', 'lunch'],
  ['16:30', 'Cùng nhìn lại', 'Cả nhóm mở bản thử trên điện thoại. Tôi ghi lại những góp ý còn vướng để sáng mai cùng sửa.', 'retrospective'],
];

export function Workday({english}: {english:boolean}) {
  const [index, choose] = useState(0);
  const [team, changeTeam] = useState(0);
  const [, viTitle, baseStory, baseAsset] = moments[index];
  const roleStories = [
    [],
    ['Tôi kiểm tra phản hồi từ ứng viên và chuẩn bị lịch trong ngày.', 'Tôi cùng trưởng nhóm thống nhất kỹ năng cần tìm cho vị trí mới.', 'Tôi ăn trưa cùng thành viên mới và nghe chia sẻ về buổi nhận việc.', 'Tôi gửi lịch phỏng vấn, kiểm tra thông tin và trả lời câu hỏi của ứng viên.'],
    ['Tôi xem báo cáo lỗi và trao đổi với nhóm về việc cần ưu tiên.', 'Tôi cùng đồng nghiệp kiểm tra luồng gửi CV trên điện thoại.', 'Tôi nghỉ trưa cùng nhóm thiết kế để hiểu thêm về cách họ thử nghiệm giao diện.', 'Tôi chạy kiểm thử, ghi lại kết quả và chuẩn bị bản trình diễn.'],
  ];
  const title = english ? ['Morning coffee','Testing an idea','Lunch with teammates','Wrapping up'][index] : viTitle;
  const story = english ? [
    ['We choose one priority over coffee. Today we want to make applying on a phone easier.','A teammate tries our shorter form and struggles to find the upload button.','I invite a new teammate to lunch.','We review the prototype on a phone and write down changes for tomorrow.'],
    ['I review candidate feedback and organize my calendar.','We agree on the skills we need for a new opening.','Over lunch I ask our new teammate about onboarding.','I send interview schedules and answer questions.'],
    ['I review bugs and set priorities with the team.','We test CV uploads on mobile devices.','I catch up with designers about their research.','I run tests and prepare a demo.']
  ][team][index] : roleStories[team][index] || baseStory;
  const asset = team && index === 1 ? 'mentoring' : baseAsset;
  return <section className="career-reveal mx-auto grid max-w-7xl items-center gap-8 px-5 py-14 md:grid-cols-[1.3fr_1fr] lg:gap-14 lg:px-8">
    <img key={asset} className="career-photo aspect-[3/2] w-full rounded-3xl object-cover" src={'/images/art-v1-6/culture-concepts/' + asset + '.webp'} loading="lazy" alt={title} />
    <div>
      <p className="text-sm font-semibold text-primary">{english?'A story from each team':'Chuyện minh họa theo phòng ban'}</p>
      <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight">{english?'A day at PeopleInsight':'Một ngày ở PeopleInsight'}</h2>
      <select className="app-input mt-5" aria-label="Phòng ban trải nghiệm" value={team} onChange={event => changeTeam(Number(event.target.value))}>
        <option value="0">{english?'Product':'Sản phẩm'}</option><option value="1">{english?'People':'Nhân sự'}</option><option value="2">{english?'Engineering':'Kỹ thuật'}</option>
      </select>
      <div className="my-6 flex flex-wrap gap-2">{moments.map(([hour], i) =>
        <button key={hour} onClick={() => choose(i)} aria-pressed={index === i} className="min-h-11 rounded-xl px-3 text-sm font-medium aria-pressed:bg-primary aria-pressed:text-[var(--on-primary)]">{hour}</button>)}</div>
      <div aria-live="polite"><h3 className="text-xl font-semibold">{title}</h3><p className="mt-3 leading-7 text-muted">{story}</p></div>
      <a className="mt-6 inline-flex items-center gap-2 font-semibold text-primary" href="#product-film-title">{english?'Watch the film':'Xem phim giới thiệu'} <ArrowUpRight size={17} /></a>
    </div>
  </section>;
}

export function OfficeMap({ english, locations }: { english:boolean; locations: {name: string}[] }) {
  const [index, select] = useState(0);
  const place = locations[index]?.name || locations[0]?.name;
  if (!place) return null;
  return <div id="office-map" className="mt-6 text-sm">
    <label className="font-semibold"><MapPin className="mr-1 inline" size={17} />{english?'Around the office':'Khám phá quanh văn phòng'}
      <select className="app-input mt-3 block w-full" value={index} onChange={event => select(Number(event.target.value))}>
        {locations.map((loc, i) => <option key={i} value={i}>{loc.name}</option>)}
      </select>
    </label>
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
      {['Bản đồ', 'Điểm xe buýt', 'Quán ăn', 'Bãi đỗ xe'].map((name, i) =>
        <a key={name} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1 font-medium text-primary underline"
          href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(i ? name + ' gần ' + place : place)}>{english?['Map','Bus stops','Food','Parking'][i]:name}<ArrowUpRight size={14} /></a>)}
    </div>
    <p className="text-xs text-muted">{english?'Check the address in your invitation before travelling.':'Mở Google Maps theo tên địa điểm công khai. Kiểm tra địa chỉ trong thư mời trước khi đến.'}</p>
  </div>;
}

const steps = [
  ['Nộp hồ sơ', 'Ngay sau khi gửi', 'Kiểm tra thông báo gửi thành công và lưu lại vị trí bạn vừa ứng tuyển.'],
  ['Xem xét hồ sơ', 'Khoảng 3–5 ngày làm việc', 'Nhóm tuyển dụng xem kinh nghiệm, kỹ năng và sản phẩm bạn chia sẻ.'],
  ['Phỏng vấn', 'Theo lịch hai bên thống nhất', 'Nếu được mời, bạn có thể xác nhận hoặc đề xuất đổi lịch trong hồ sơ ứng tuyển.'],
  ['Nhận phản hồi', 'Khoảng 3–7 ngày sau phỏng vấn', 'Theo dõi email và trạng thái hồ sơ để nhận kết quả hoặc lời mời tiếp theo.'],
];
export function HiringJourney({english}: {english:boolean}) {
  const timeline=english?[
    ['Apply','Right after submission','Check for confirmation and save the role.'],
    ['Review','Around 3–5 working days','Recruiters review your experience, skills and projects.'],
    ['Interview','At an agreed time','Confirm your invitation or request another time in the candidate portal.'],
    ['Feedback','Around 3–7 days after the interview','Check your inbox and portal for the next steps.'],
  ]:steps;
  return <section className="career-reveal bg-[#171A39] py-16 text-white">
    <div className="mx-auto max-w-7xl px-5 lg:px-8">
      <h2 className="font-display text-4xl font-semibold tracking-tight">{english?'From application to feedback':'Từ lúc gửi CV đến khi nhận phản hồi'}</h2>
      <p className="my-5 text-sm text-slate-300">{english?'Illustrative timeline. Timing varies by role and hiring team.':'Lịch trình minh họa để bạn lên kế hoạch. Thời gian thực tế tùy vị trí và thông báo của nhà tuyển dụng.'}</p>
      <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{timeline.map(([title, time, text], i) =>
        <li key={title}><span className="my-4 grid size-9 place-items-center rounded-full bg-teal-200 font-semibold text-slate-950">{i + 1}</span>
          <h3 className="text-lg font-semibold">{title}</h3><p className="mt-1 text-sm text-teal-200">{time}</p><p className="mt-3 text-sm leading-6 text-slate-300">{text}</p>
        </li>)}</ol>
      <a href="/candidate-portal" className="mt-7 inline-flex items-center gap-2 underline">{english?'Track application':'Theo dõi hồ sơ'} <ArrowUpRight size={16} /></a>
    </div>
  </section>;
}

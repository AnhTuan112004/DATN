/**
 * [Tuyển dụng & Cổng công khai] Khối trình chiếu giới thiệu sản phẩm PeopleInsight AI trên trang công khai.
 * @author nat
 */
import { useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import type { CareerProduct } from '../../api/careerContent';

// [nat] Component giao diện ProductFilm (Product Film)
export function ProductFilm() {
  return <section aria-labelledby="product-film-title" className="mt-8 grid overflow-hidden rounded-3xl bg-[#101435] text-white lg:grid-cols-[1.6fr_1fr]">
    <div className="flex items-center bg-black">
      <video controls playsInline preload="none" poster="/media/peopleinsight-v16.webp"
        aria-label="Giới thiệu PeopleInsight AI" aria-describedby="film-info" className="aspect-video w-full" src="/media/peopleinsight-v16.mp4">
        <track kind="captions" src="/media/peopleinsight-v16.vtt" srcLang="vi" label="Tiếng Việt" />
      </video>
    </div>
    <div className="flex flex-col justify-center p-6 sm:p-8">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-teal-200"><Play size={15} /> Phim giới thiệu · 24 giây</p>
      <h3 id="product-film-title" className="scroll-mt-24 mt-4 font-display text-3xl font-semibold tracking-tight">PeopleInsight AI</h3>
      <p className="mt-3 text-sm leading-6 text-slate-200">Khám phá hành trình từ lúc tìm việc đến khi gia nhập đội ngũ, cùng cách HR theo dõi hồ sơ và xem báo cáo nhân sự.</p>
      <ul aria-label="Công nghệ nền tảng" className="mt-5 flex flex-wrap gap-2">
        {['React', 'TypeScript', 'Node.js', 'MongoDB'].map(name => <li key={name} className="rounded-full border border-white/25 px-3 py-1 text-xs">{name}</li>)}
      </ul>
      <p id="film-info" className="mt-4 text-xs leading-5 text-slate-300">Ảnh minh họa tạo bằng AI. Màn hình sản phẩm sử dụng dữ liệu mẫu.</p>
      <details className="mt-2 text-sm leading-6">
        <summary className="cursor-pointer py-2 font-semibold text-teal-200">Đọc nội dung video</summary>
        <p>Hai cảnh đầu và cuối minh họa nhóm thiết kế và kỹ sư. Trên cổng tuyển dụng, ứng viên có thể tìm hiểu đội nhóm và so sánh vị trí. HR theo dõi hồ sơ và hẹn phỏng vấn. Nhân viên xem lịch, chấm công và theo dõi đơn từ. Trang phân tích trình bày các chỉ số theo phòng ban.</p>
        <a href="/media/peopleinsight-v16.mp4" download className="inline-flex min-h-11 items-center underline">Tải video MP4</a>
      </details>
    </div>
  </section>;
}

// [nat] Component giao diện ProductDetails (Product Details)
export function ProductDetails({ product }: { product: Pick<CareerProduct, 'title' | 'teamName' | 'technologies' | 'videoUrl'> }) {
  const [opened, setOpened] = useState(false);
  const [failed, setFailed] = useState(false);
  const video = product.videoUrl;
  const direct = video && /\.(mp4|webm)(?:[?#]|$)/i.test(video);
  return <>
    {product.teamName && <p className="mt-4 text-sm font-medium [overflow-wrap:anywhere]">Đội ngũ phát triển · {product.teamName}</p>}
    {!!product.technologies?.length && <ul aria-label="Công nghệ sản phẩm" className="mt-3 flex flex-wrap gap-2">
      {product.technologies.map(item => <li key={item} className="rounded-lg bg-primary/10 px-3 py-1 text-xs font-medium [overflow-wrap:anywhere]">{item}</li>)}
    </ul>}
    {video && /^https:\/\//i.test(video) && <div className="mt-4">
      {direct && !failed ? <>
        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold" aria-expanded={opened} onClick={() => setOpened(!opened)}>
          <Play size={15} />{opened ? "Đóng video" : "Xem video sản phẩm"}
        </button>
        {opened && <video className="mt-3 aspect-video w-full rounded-xl bg-black" controls playsInline preload="metadata" src={video} aria-label={'Video · ' + product.title} onError={() => setFailed(true)} />}
      </> : <>
        {failed && <p role="status" className="text-sm text-muted">Không phát được video tại đây.</p>}
        <a className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary" href={video} target="_blank" rel="noreferrer">Mở video sản phẩm <ArrowUpRight size={16} /></a>
      </>}
    </div>}
  </>;
}

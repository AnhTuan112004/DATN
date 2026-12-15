/**
 * [Web Tuyển dụng] Trình bày các tính năng nổi bật của nền tảng PeopleInsight AI dành cho khách truy cập bên ngoài.
 * @author nat
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { buildJobSlug, type PublicCareerContent } from '../../api/careerContent';
import type { JobPosting } from '../../pages/LandingPage';

export const scenes = ['team-concepts/art01-welcome-teammate', 'team-concepts/engineering', 'culture-concepts/workshop', 'team-concepts/studio', 'culture-concepts/mentoring']
  .map(asset => '/images/art-v1-6/' + asset + '.webp');

// [nat] Component giao diện Campaign (Campaign)
export function Campaign({ content }: { content: PublicCareerContent | null }) {
  const [index, set] = useState(0);
  const fallback = '/images/master-design-v1-6/team-wide-02.webp';
  const photos = [content?.hero?.imageUrl || fallback, ...(content?.mediaGallery || []).map(item => item.imageUrl).filter(Boolean).slice(0, 4)];
  if (photos.length === 1) photos.push(scenes[1], scenes[3]);
  const player = useRef<HTMLVideoElement>(null);
  const video = index === photos.length;
  const move = (offset: number) => set((index + offset + photos.length + 1) % (photos.length + 1));
  return <>
    <div className="career-hero-scene__depth">
      {video ? <video ref={player} aria-label="PeopleInsight AI" className="h-full w-full bg-black object-contain" src="/media/peopleinsight-v16.mp4" controls playsInline autoPlay muted>
        <track kind="captions" src="/media/peopleinsight-v16.vtt" srcLang="vi" label="Tiếng Việt" />
      </video> : <img key={index} className="career-photo h-full w-full object-cover md:max-lg:object-[40%_center]" fetchPriority="high"
        src={photos[index] || fallback} alt="Không gian và con người tại doanh nghiệp"
        onError={e => { if (e.currentTarget.getAttribute('src') !== fallback) e.currentTarget.src = fallback; }} />}
    </div>
    <div className="absolute right-3 top-3 flex items-center rounded-full bg-slate-950/75 text-xs text-white">
      {video && document.fullscreenEnabled && <button className="min-h-10 px-3" onClick={()=>void player.current?.requestFullscreen().catch(()=>{})}>Toàn màn hình</button>}
      <button className="grid size-10 place-items-center" onClick={() => move(-1)} aria-label="Nội dung trước"><ArrowLeft size={16} /></button>
      <button className="min-h-10 px-1" onClick={() => set(video ? 0 : photos.length)}>{video ? ("Ảnh") : 'Video'}</button>
      <button className="grid size-10 place-items-center" onClick={() => move(1)} aria-label="Nội dung tiếp"><ArrowRight size={16} /></button>
    </div>
  </>;
}

// [nat] Component giao diện JobDrawer (tin tuyển dụng Drawer)
export function JobDrawer({ job, close, apply }: { job: JobPosting; close: () => void; apply: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [qr, setQr] = useState('');
  const url = location.origin + '/careers/' + buildJobSlug(job);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const skills = job.requirements?.skills || [];
  return <dialog ref={dialog} onCancel={close} aria-labelledby="detail-heading" className="job-drawer fixed inset-y-0 left-auto right-0 m-0 h-[100dvh] max-h-none w-full max-w-xl overflow-y-auto bg-surface p-6 text-fg backdrop:bg-slate-950/45 sm:p-9">
    <button className="float-right p-2" aria-label="Đóng chi tiết" onClick={close}><X /></button>
    <p className="text-sm font-medium text-primary">{job.departmentId?.name}</p>
    <h2 id="detail-heading" className="mb-6 mt-3 text-3xl font-semibold">{job.title}</h2>
    <p className="whitespace-pre-line leading-7">{job.jobDescription}</p>
    <p className="my-4 text-sm text-muted">{job.workDetails?.location} · {skills.join(' · ')}</p>
    {job.requirements?.education && <p>{job.requirements.education}</p>}
    <h3 className="mt-6 text-xl font-semibold">Lộ trình phát triển gợi ý</h3>
    <ol className="my-4 list-inside list-decimal space-y-3 text-sm leading-6">
      <li>Làm quen với quy trình của nhóm {job.departmentId?.name}.</li>
      <li>{"Hoàn thành một dự án với "}{skills.slice(0, 3).join(', ') || ("đồng đội")}.</li>
      <li>{job.workDetails?.growth || ("Trao đổi với quản lý về việc phụ trách một dự án.")}</li>
    </ol>
    <button className="my-3 text-sm text-primary underline" onClick={async () => {
      if (qr) return setQr('');
      const QR = await import('qrcode');
      setQr(await QR.toDataURL(url, { margin: 2, width: 192 }));
    }}>Mã QR của vị trí này</button>
    {qr && <><img src={qr} alt={job.title} width="192" height="192" /><p className="text-xs text-muted">{location.hostname === 'localhost' ? "Cần triển khai website lên địa chỉ điện thoại truy cập được để quét từ thiết bị khác." : url}</p></>}
    <div className="sticky bottom-0 bg-surface py-3"><button className="w-full rounded-xl bg-primary p-3 font-semibold text-white" onClick={apply}>Ứng tuyển ngay</button></div>
  </dialog>;
}

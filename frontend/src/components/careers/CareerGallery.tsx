import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Expand, X } from 'lucide-react';

export type CareersImage = {
  id?: string;
  source?: 'COMPANY' | 'CONCEPT';
  kind?: 'PHOTO' | 'VECTOR';
  title: string;
  imageUrl: string;
  altText: string;
};

function sourceLabel(item: CareersImage) {
  if (item.imageUrl.startsWith('/images/careers/stock-v1-6/')) return 'Ảnh minh họa · Unsplash';
  if (item.kind === 'VECTOR') return 'Minh họa vector · concept';
  if (item.source === 'COMPANY') return 'Ảnh doanh nghiệp · đã duyệt';
  if (item.source === 'CONCEPT') return 'Ảnh minh họa · đã duyệt';
  return 'Ảnh concept AI';
}

function GalleryPhoto({ item, expanded = false, onRecover }: { item: CareersImage; expanded?: boolean; onRecover?: () => void }) {
  const [state, setState] = useState<'loading' | 'failed' | 'retry'>('loading');
  if (state === 'failed') return (
    <span className="grid min-h-44 place-content-center gap-2 px-4 text-center text-sm text-slate-200">
      <span>{item.altText}</span>
      <span>Không tải được ảnh.</span>
      {expanded && <button type="button" className="min-h-11 underline" onClick={event => {
        event.currentTarget.closest('dialog')?.querySelector('button')?.focus();
        setState('retry');
      }}>Thử lại</button>}
    </span>
  );
  return <img src={item.imageUrl} alt={item.altText} onError={() => setState('failed')}
    onLoad={() => { if (state === 'retry') onRecover?.(); }}
    loading={expanded ? 'eager' : 'lazy'} decoding="async"
    className={expanded ? 'max-h-[65svh] w-full object-contain' : 'aspect-[16/10] w-full object-cover'} />;
}

export function CareerGallery({ items }: { items: CareersImage[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [retries, setRetries] = useState<Record<string, number>>({});
  const current = index === null ? undefined : items[index];
  const open = Boolean(current);
  useEffect(() => {
    const viewer = dialog.current;
    if (!viewer || !open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    viewer.showModal();
    return () => {
      viewer.close();
      document.body.style.overflow = overflow;
    };
  }, [open]);

  function move(delta: number) {
    setIndex(previous => previous === null ? null : (previous + delta + items.length) % items.length);
  }

  const control = 'grid size-11 shrink-0 place-items-center rounded-full border border-white/30 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white';
  return <>
    {items.map((item, position) => (
      <figure key={item.id || item.imageUrl} className="min-w-0 overflow-hidden rounded-2xl bg-[#1B1E3B]">
        <button type="button" aria-haspopup="dialog" aria-label={`Xem ảnh lớn · ${item.title}`}
          onClick={() => { setIndex(position); }}
          className="group relative block w-full focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
          <GalleryPhoto key={JSON.stringify([item.imageUrl, retries[item.imageUrl]])} item={item} />
          <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/75 p-2 text-white group-focus-visible:ring-2 group-focus-visible:ring-white">
            <Expand size={17} aria-hidden="true" />
          </span>
        </button>
        <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
          <span className="break-words font-medium [overflow-wrap:anywhere]">{item.title}</span>
          <span className="rounded-full border border-white/20 px-2.5 py-1 text-slate-300">{sourceLabel(item)}</span>
        </figcaption>
      </figure>
    ))}
    <dialog ref={dialog} aria-label="Xem ảnh lớn" onClose={() => setIndex(null)}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}
      className="m-auto max-h-[94svh] w-[94vw] max-w-5xl overflow-auto rounded-2xl bg-[#10132A] text-white backdrop:bg-slate-950/90">
      {current && <div>
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <span className="text-sm text-slate-200">{sourceLabel(current)}</span>
          <button type="button" aria-label="Đóng ảnh" className={control} onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <GalleryPhoto key={current.imageUrl} item={current} expanded onRecover={() =>
          setRetries(counts => ({ ...counts, [current.imageUrl]: (counts[current.imageUrl] || 0) + 1 }))
        } />
        <div className="flex items-center gap-3 p-4">
          {items.length > 1 && <button type="button" aria-label="Ảnh trước" className={control} onClick={() => move(-1)}><ArrowLeft size={20} /></button>}
          <div role="status" aria-atomic="true" className="min-w-0 flex-1 text-center">
            <p className="text-xs tabular-nums text-slate-300">{(index ?? 0) + 1} / {items.length}</p>
            <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{current.title}</p>
          </div>
          {items.length > 1 && <button type="button" aria-label="Ảnh tiếp theo" className={control} onClick={() => move(1)}><ArrowRight size={20} /></button>}
        </div>
      </div>}
    </dialog>
  </>;
}

/**
 * [Tuyển dụng & Cổng công khai] Bộ chọn/tải ảnh doanh nghiệp dùng trong các trang quản trị Nội dung Web & Cổng nhân viên.
 * @author nat
 */
import { photoOptions } from './editorialPhotos';
import React, { useRef, useState } from 'react';
import { ImageUp, LoaderCircle } from 'lucide-react';
import { careerContentApi, type CareerAssetRole } from '../../api/careerContent';

interface CareerAssetPickerProps {
  value: string;
  assetRole: CareerAssetRole;
  label: string;
  onChange: (url: string) => void;
  onChooseConcept?: () => void;
  showConceptLibrary?: boolean;
}

const conceptAssets: Partial<Record<CareerAssetRole, Array<{ title: string; url: string }>>> = {
  team: [
    ...photoOptions('team'),
    { title: 'Đội ngũ · concept AI từ tài liệu V1.6', url: '/images/careers/team-concept.webp' },
    { title: 'Đội ngũ rộng · phương án concept AI 1', url: '/images/master-design-v1-6/team-wide-01.webp' },
    { title: 'Đội ngũ rộng · phương án concept AI 2', url: '/images/master-design-v1-6/team-wide-02.webp' },
    { title: 'Đội ngũ · chào đón thành viên mới · concept AI V1.6', url: '/images/art-v1-6/team-concepts/art01-welcome-teammate.webp' },
    { title: 'Ảnh stock concept · nhóm cùng thảo luận · Vitaly Gariev / Unsplash', url: '/images/careers/stock-v1-6/team-diverse-collaboration.webp' },
    { title: 'Ảnh stock concept · đồng nghiệp bên laptop · Vitaly Gariev / Unsplash', url: '/images/careers/stock-v1-6/team-laptop-collaboration.webp' },
    { title: 'Ảnh stock concept · buổi workshop · Rodrigo Rodrigues / Unsplash', url: '/images/careers/stock-v1-6/team-whiteboard-workshop.webp' },
    { title: 'Ảnh stock concept · nhóm sáu đồng nghiệp · Ngital / Unsplash', url: '/images/careers/stock-v1-6/team-six-colleagues.webp' },
  ],
  office: [
    ...photoOptions('office'),
    { title: 'Văn phòng · concept AI từ tài liệu V1.6', url: '/images/careers/office-concept.webp' },
    { title: 'Không gian và sản phẩm · concept AI 1', url: '/images/master-design-v1-6/office-product-01.webp' },
    { title: 'Không gian và sản phẩm · concept AI 2', url: '/images/master-design-v1-6/office-product-02.webp' },
    { title: 'Văn phòng · phương án concept AI', url: '/images/master-design-v1-6/office-wide-01.webp' },
    { title: 'Không gian mở nhiều ánh sáng · concept AI V1.6', url: '/images/art-v1-6/office-concepts/art02-open-tech-office.webp' },
    { title: 'Góc thảo luận nhỏ · concept AI V1.6', url: '/images/art-v1-6/office-concepts/art02-collaboration-nook.webp' },
    { title: 'Ảnh stock concept · phòng họp Seongnam · JIRAN FAMILY / Unsplash', url: '/images/careers/stock-v1-6/office-seongnam-meeting-room.webp' },
  ],
  culture: [
    ...photoOptions('culture'),
    { title: 'Hoạt động · concept AI từ tài liệu V1.6', url: '/images/careers/team-concept.webp' },
    { title: 'Ảnh stock concept · khoảnh khắc ăn mừng · Vitaly Gariev / Unsplash', url: '/images/careers/stock-v1-6/culture-team-celebration.webp' },
    { title: 'Ảnh stock concept · cùng đặt tay khích lệ · Creatopy / Unsplash', url: '/images/careers/stock-v1-6/culture-team-huddle.webp' },
    ...['community-garden', 'first-day-guide', 'idea-session', 'inclusive-team', 'knowledge-share', 'new-teammate', 'peer-feedback', 'peer-mentoring', 'product-demo', 'quiet-break', 'recognition-moment', 'small-celebration', 'team-dialogue', 'team-lunch', 'team-retrospective', 'team-workshop'].map((file) => ({
      title: `Minh họa văn hóa · ${file.split('-').join(' ')}`,
      url: `/images/art-v1-6/culture-scenes/${file}.svg`,
    })),
  ],
  product: [
    { title: 'Mockup sản phẩm · concept AI từ tài liệu V1.6', url: '/images/careers/product-mockup.webp' },
    { title: 'Thiết bị và giao diện · mockup concept AI', url: '/images/master-design-v1-6/product-device-01.webp' },
  ],
};

// [nat] Component giao diện CareerAssetPicker (trang tuyển dụng tài nguyên Picker)
export const CareerAssetPicker: React.FC<CareerAssetPickerProps> = ({ value, assetRole, label, onChange, onChooseConcept, showConceptLibrary = false }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const upload = async (file?: File) => {
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const result = await careerContentApi.uploadAsset(file, assetRole);
      onChange(result.url);
    } catch (requestError) {
      const responseMessage = (requestError as { response?: { data?: { error?: string } } }).response?.data?.error;
      setError(responseMessage || 'Không tải được ảnh. Hãy thử lại hoặc dùng URL HTTPS.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return <div className="space-y-2">
    <label className="block text-xs font-medium text-muted">{label}
      <input maxLength={1200} value={value} onChange={(event) => onChange(event.target.value)} className="app-input mt-1 text-sm" placeholder="/images/… hoặc https://…" />
    </label>
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={uploading} onClick={() => inputRef.current?.click()} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-surface-2 px-3 text-xs font-semibold text-fg disabled:opacity-60">
        {uploading ? <LoaderCircle size={14} className="animate-spin" /> : <ImageUp size={14} />}
        {uploading ? 'Đang tải ảnh…' : 'Tải ảnh đã duyệt'}
      </button>
      <span className="text-[11px] text-muted">JPG, PNG hoặc WEBP · tối đa 8MB</span>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Chọn ảnh cho ${label}`} onChange={(event) => void upload(event.target.files?.[0])} />
    </div>
    {showConceptLibrary && !!conceptAssets[assetRole]?.length && <details className="rounded-xl border border-line bg-bg p-3">
      <summary className="min-h-9 cursor-pointer text-xs font-semibold text-primary">Chọn concept có sẵn từ thư viện V1.6</summary>
      <p className="mt-2 text-xs leading-5 text-muted">Các ảnh dưới đây là concept/mockup minh họa, không phải ảnh chụp doanh nghiệp thật.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {conceptAssets[assetRole]?.map((asset) => <button key={asset.url} type="button" aria-pressed={value === asset.url} onClick={() => { onChange(asset.url); onChooseConcept?.(); }} className={`overflow-hidden rounded-lg border text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${value === asset.url ? 'border-primary ring-2 ring-primary/30' : 'border-line hover:border-primary/60'}`}>
          <img src={asset.url} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full bg-surface-2 object-cover" />
          <span className="block p-2 text-[11px] font-medium leading-4 text-fg">{asset.title}</span>
        </button>)}
      </div>
    </details>}
    {value && <figure className="flex items-center gap-3 rounded-xl border border-line bg-bg p-2">
      <img src={value} alt={`Xem trước: ${label}`} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.hidden = true; }} className="h-16 w-24 rounded-lg object-cover" />
      <figcaption className="min-w-0 text-xs text-muted">Xem trước ảnh đã chọn</figcaption>
    </figure>}
    {error && <p role="alert" className="text-xs font-medium text-rose-700">{error}</p>}
  </div>;
};

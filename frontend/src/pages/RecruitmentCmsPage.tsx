/**
 * [Tuyển dụng & Cổng công khai] Trang quản trị Nội dung Web & Tin tức (/recruitment-cms): chỉnh logo, ảnh văn hóa, phúc lợi, FAQ và xuất bản bài Newsroom.
 * @author nat
 */
import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, FilePlus2, Globe2, Newspaper, Save, Trash2 } from 'lucide-react';
import { careerContentApi } from '../api/careerContent';
import { departmentsApi } from '../api/departments';
import type { CareerBenefit, CareerBenefitIcon, CareerContent, CareerDepartmentHighlight, CareerFaq, CareerNewsArticle, CareerOfficeStop, CareerProduct } from '../api/careerContent';
import type { CareerMediaCategory, CareerMediaItem } from '../api/careerContent';
import type { DepartmentItem } from '../types/user';
import { CareerAssetPicker } from '../components/careers/CareerAssetPicker';

const emptyContent: CareerContent = {
  brandLogoUrl: '', brandAccentColor: '#635BFF',
  heroKicker: '', heroTitle: '', heroDescription: '', heroImageUrl: '', heroImageApprovedForPublic: false,
  departmentHighlights: [], officeTour: [], mediaGallery: [], products: [], benefits: [], faqs: [], campaignBanners: [], newsArticles: [],
};

const benefitIconLabels: Record<CareerBenefitIcon, string> = {
  wellbeing: 'Sức khỏe & an sinh', 'flexible-work': 'Làm việc linh hoạt', learning: 'Đào tạo & phát triển',
  'family-support': 'Hỗ trợ gia đình', 'time-off': 'Nghỉ phép', 'financial-wellness': 'Thu nhập & thưởng',
  'career-growth': 'Lộ trình thăng tiến', equipment: 'Thiết bị làm việc', community: 'Cộng đồng',
  recognition: 'Ghi nhận đóng góp', 'mental-health': 'Chăm sóc tinh thần', 'workplace-comfort': 'Không gian làm việc',
};

const mediaCategoryLabels: Record<CareerMediaCategory, string> = { TEAM: 'Đội ngũ', OFFICE: 'Không gian làm việc', CULTURE: 'Hoạt động và văn hóa' };
const mediaAssetRoles: Record<CareerMediaCategory, 'team' | 'office' | 'culture'> = { TEAM: 'team', OFFICE: 'office', CULTURE: 'culture' };
const isBundledConceptAsset = (value: string) => {
  try { return /^\/images\/(?:careers|master-design-v1-6|design-reference-v1-6|art-v1-6)\//i.test(new URL(value, 'https://peopleinsight.invalid').pathname); }
  catch { return false; }
};

const slugify = (value: string) => value.toLocaleLowerCase('vi')
  .replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180);

const newArticle = (): CareerNewsArticle => ({
  title: '', slug: `draft-${Date.now().toString(36)}`, category: 'Tin công ty', excerpt: '', body: '',
  coverImageUrl: '', authorName: '', status: 'DRAFT', publishedAt: null,
});

// [nat] Component giao diện RecruitmentCmsPage (Recruitment Cms trang giao diện)
export const RecruitmentCmsPage: React.FC = () => {
  const [content, setContent] = useState<CareerContent>(emptyContent);
  const [selectedArticle, setSelectedArticle] = useState<CareerNewsArticle | null>(null);
  const [selectedArticleKey, setSelectedArticleKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);

  // Tải nội dung Career CMS và phòng ban song song; cờ cancelled chặn cập nhật sau khi rời trang.
  useEffect(() => {
    let cancelled = false;
    Promise.all([careerContentApi.getAdmin(), departmentsApi.getAllDepartments()]).then(([data, result]) => {
      if (!cancelled) { setContent({ ...emptyContent, ...data }); setDepartments(result.data); }
    }).catch(() => {
      if (!cancelled) setError('Không tải được nội dung CMS hoặc danh sách phòng ban. Hãy tải lại trang và kiểm tra quyền quản trị.');
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const updateArticle = (patch: Partial<CareerNewsArticle>) => {
    setSelectedArticle((current) => current ? { ...current, ...patch } : current);
  };

  // Gộp bài đang sửa vào danh sách, bỏ metadata chỉ đọc rồi lưu cấu hình CMS.
  const save = async () => {
    setSaving(true); setError(''); setMessage('');
    try {
      const nextArticles = (selectedArticle
        ? content.newsArticles.map((article) => (article._id || article.slug) === selectedArticleKey ? selectedArticle : article)
        : content.newsArticles
      ).map((article) => {
        const { updatedBy: _ub, updatedAt: _ua, ...cleanArticle } = article as typeof article & { updatedBy?: unknown; updatedAt?: unknown };
        return cleanArticle;
      });
      const saved = await careerContentApi.save({ ...content, newsArticles: nextArticles });
      setContent({ ...emptyContent, ...saved });
      setSelectedArticle(null); setSelectedArticleKey('');
      setMessage('Đã lưu nội dung. Chỉ bài ở trạng thái “Đã xuất bản” mới hiện công khai.');
    } catch (requestError) {
      const detail = (requestError as { response?: { data?: { details?: Array<{ field: string; message: string }> } } }).response?.data?.details?.[0];
      setError(detail ? `${detail.field}: ${detail.message}` : 'Không lưu được nội dung. Kiểm tra dữ liệu rồi thử lại.');
    } finally { setSaving(false); }
  };

  // Tạo bài nháp với slug tạm để người biên tập có thể nhập nội dung ngay.
  const createArticle = () => {
    const article = newArticle();
    setSelectedArticle(article);
    setSelectedArticleKey(article.slug);
    setContent((current) => ({ ...current, newsArticles: [...current.newsArticles, article] }));
  };

  // Xóa bài khỏi danh sách và đóng trình soạn nếu chính bài đó đang mở.
  const removeArticle = (article: CareerNewsArticle) => {
    setContent((current) => ({ ...current, newsArticles: current.newsArticles.filter((item) => (item._id || item.slug) !== (article._id || article.slug)) }));
    if (selectedArticle && selectedArticleKey === (article._id || article.slug)) { setSelectedArticle(null); setSelectedArticleKey(''); }
  };

  // Cập nhật trạng thái xuất bản; chỉ bài đã xuất bản mới hiện trên cổng Careers.
  const setArticleStatus = (article: CareerNewsArticle, status: CareerNewsArticle['status']) => {
    const updated = { ...article, status };
    setContent((current) => ({ ...current, newsArticles: current.newsArticles.map((item) => (item._id || item.slug) === (article._id || article.slug) ? updated : item) }));
    if (selectedArticle && selectedArticleKey === (article._id || article.slug)) setSelectedArticle(updated);
  };

  const addOfficeStop = () => {
    const stop: CareerOfficeStop = { id: `zone-${Date.now()}`, title: '', description: '', imageUrl: '', approvedForPublic: false };
    setContent((current) => ({ ...current, officeTour: [...current.officeTour, stop] }));
  };

  const addProduct = () => {
    if (content.products.length >= 12) return;
    const product: CareerProduct = { id: `product-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: '', category: 'Phần mềm', description: '', imageUrl: '', source: 'CONCEPT', externalUrl: '', status: 'DRAFT', order: content.products.length };
    setContent((current) => ({ ...current, products: [...current.products, product] }));
  };

  const addBenefit = () => {
    const list = content.benefits || [];
    if (list.length >= 12) return;
    const item: CareerBenefit = { id: `benefit-${Date.now().toString(36)}`, title: '', description: '', icon: 'wellbeing', published: false, order: list.length };
    setContent((current) => ({ ...current, benefits: [...(current.benefits || []), item] }));
  };

  const addFaq = () => {
    const list = content.faqs || [];
    if (list.length >= 15) return;
    const item: CareerFaq = { id: `faq-${Date.now().toString(36)}`, question: '', answer: '', published: false, order: list.length };
    setContent((current) => ({ ...current, faqs: [...(current.faqs || []), item] }));
  };

  const updateProduct = (id: string, patch: Partial<CareerProduct>) => {
    setContent((current) => ({ ...current, products: current.products.map((product) => product.id === id ? { ...product, ...patch } : product) }));
  };

  const moveProduct = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= content.products.length) return;
    const products = [...content.products];
    [products[index], products[nextIndex]] = [products[nextIndex], products[index]];
    setContent((current) => ({ ...current, products: products.map((product, order) => ({ ...product, order })) }));
  };

  const addMediaItem = (category: CareerMediaCategory) => {
    if (content.mediaGallery.length >= 40) return;
    const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const item: CareerMediaItem = { id, category, source: 'CONCEPT', title: '', altText: '', imageUrl: '', approvedForPublic: false, order: content.mediaGallery.length };
    setContent((current) => ({ ...current, mediaGallery: [...current.mediaGallery, item] }));
  };

  const updateMediaItem = (id: string, patch: Partial<CareerMediaItem>) => {
    setContent((current) => ({ ...current, mediaGallery: current.mediaGallery.map((item) => item.id === id ? { ...item, ...patch } : item) }));
  };

  const moveMediaItem = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= content.mediaGallery.length) return;
    const mediaGallery = [...content.mediaGallery];
    [mediaGallery[index], mediaGallery[nextIndex]] = [mediaGallery[nextIndex], mediaGallery[index]];
    setContent((current) => ({ ...current, mediaGallery: mediaGallery.map((item, order) => ({ ...item, order })) }));
  };

  const addDepartmentHighlight = (departmentId: string) => {
    if (!departmentId || content.departmentHighlights.some((item) => item.departmentId === departmentId)) return;
    setContent((current) => ({ ...current, departmentHighlights: [...current.departmentHighlights, { departmentId, introduction: '', accent: '', artworkUrl: '' }] }));
  };

  const updateDepartmentHighlight = (departmentId: string, patch: Partial<CareerDepartmentHighlight>) => {
    setContent((current) => ({ ...current, departmentHighlights: current.departmentHighlights.map((item) => item.departmentId === departmentId ? { ...item, ...patch } : item) }));
  };

  const moveOfficeStop = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= content.officeTour.length) return;
    const officeTour = [...content.officeTour];
    [officeTour[index], officeTour[nextIndex]] = [officeTour[nextIndex], officeTour[index]];
    setContent((current) => ({ ...current, officeTour }));
  };

  if (loading) return <div role="status" className="rounded-2xl bg-surface p-8 text-sm text-muted">Đang tải nội dung Careers…</div>;

  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-12">
      <header className="flex flex-col justify-between gap-4 rounded-3xl bg-[#11142A] p-6 text-white sm:flex-row sm:items-end sm:p-8">
        <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#B9B5FF]">Quản trị Website công khai</p><h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">Nội dung Web &amp; Tin tức</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">Quản lý nội dung trang tuyển dụng công khai, tham quan văn phòng và bản tin công ty. Nội dung chỉ xuất hiện công khai khi được xuất bản.</p></div>
        <button type="button" onClick={() => void save()} disabled={saving} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60"><Save size={16} />{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</div>}
      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{message}</div>}

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="career-content-heading">
        <div className="mb-6 rounded-2xl border border-line bg-bg p-4 sm:p-5" aria-labelledby="career-brand-heading">
          <div className="mb-4"><h2 id="career-brand-heading" className="text-lg font-semibold">Nhận diện thương hiệu Careers</h2><p className="mt-1 text-sm text-muted">Logo và màu nhấn xuất hiện trên cổng tuyển dụng và Newsroom. Logo chỉ nhận tài sản doanh nghiệp, không dùng ảnh concept.</p></div>
          <div className="grid gap-4 md:grid-cols-2 md:items-start">
            <CareerAssetPicker label="Logo doanh nghiệp" assetRole="team" value={content.brandLogoUrl || ''} onChange={(brandLogoUrl) => setContent((current) => ({ ...current, brandLogoUrl }))} />
            <label className="block text-sm font-medium">Màu nhấn thương hiệu<div className="mt-1 flex gap-3"><input type="color" aria-label="Chọn màu nhấn thương hiệu" value={content.brandAccentColor || '#635BFF'} onChange={(event) => setContent((current) => ({ ...current, brandAccentColor: event.target.value }))} className="h-11 w-16 cursor-pointer rounded-lg border border-line bg-surface p-1" /><input aria-label="Mã màu nhấn thương hiệu" value={content.brandAccentColor || '#635BFF'} onChange={(event) => setContent((current) => ({ ...current, brandAccentColor: event.target.value }))} pattern="^#[a-fA-F0-9]{6}$" maxLength={7} className="app-input font-mono" /></div><span className="mt-1 block text-xs text-muted">Mã HEX 6 ký tự; màu phải đạt tương phản 4.5:1 với chữ trắng để dễ đọc trên nền Careers.</span></label>
          </div>
        </div>
        <div className="flex items-start gap-3"><Globe2 className="mt-1 text-primary" size={20} /><div><h2 id="career-content-heading" className="text-xl font-semibold">Nội dung cổng tuyển dụng</h2><p className="mt-1 text-sm text-muted">Dùng dữ kiện đã được doanh nghiệp xác nhận. Bỏ trống trường nào thì trang công khai dùng nội dung sản phẩm hiện tại.</p></div></div>
        <div className="mt-6 grid gap-4">
          <label className="text-sm font-medium">Dòng giới thiệu<input maxLength={100} value={content.heroKicker} onChange={(event) => setContent((current) => ({ ...current, heroKicker: event.target.value }))} className="app-input mt-2" /></label>
          <label className="text-sm font-medium">Tiêu đề chính<input maxLength={180} value={content.heroTitle} onChange={(event) => setContent((current) => ({ ...current, heroTitle: event.target.value }))} className="app-input mt-2" /></label>
          <label className="text-sm font-medium">Mô tả<textarea maxLength={500} rows={3} value={content.heroDescription} onChange={(event) => setContent((current) => ({ ...current, heroDescription: event.target.value }))} className="app-input mt-2" /></label>
          <CareerAssetPicker label="Ảnh đội ngũ / ảnh bìa Careers" assetRole="team" value={content.heroImageUrl || ''} onChange={(heroImageUrl) => setContent((current) => ({ ...current, heroImageUrl, ...(isBundledConceptAsset(heroImageUrl) ? { heroImageApprovedForPublic: false } : {}) }))} />
          <label className="inline-flex min-h-10 items-center gap-2 text-sm font-medium"><input type="checkbox" checked={content.heroImageApprovedForPublic || false} disabled={!content.heroImageUrl || isBundledConceptAsset(content.heroImageUrl)} onChange={(event) => setContent((current) => ({ ...current, heroImageApprovedForPublic: event.target.checked }))} /> Đã được doanh nghiệp duyệt công khai</label>
          <p className="text-xs leading-5 text-muted">Ảnh chưa duyệt sẽ không xuất hiện trên trang Careers, kể cả khi đã tải lên.</p>
        </div>
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="teams-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="teams-heading" className="text-xl font-semibold">Điểm nhấn đội nhóm</h2><p className="mt-1 text-sm text-muted">Chỉ dùng phòng ban có thật. Nội dung này bổ sung cho số vị trí đang tuyển được lấy trực tiếp từ tin công khai.</p></div><label className="text-sm font-medium">Thêm phòng ban<select value="" onChange={(event) => addDepartmentHighlight(event.target.value)} className="app-input mt-1 min-h-10"><option value="">Chọn phòng ban</option>{departments.filter((department) => !content.departmentHighlights.some((item) => item.departmentId === department._id)).map((department) => <option key={department._id} value={department._id}>{department.name} ({department.code})</option>)}</select></label></div>
        <div className="mt-5 space-y-3">{content.departmentHighlights.map((highlight) => {
          const department = departments.find((item) => item._id === highlight.departmentId);
          return <fieldset key={highlight.departmentId} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2"><legend className="px-1 text-sm font-semibold">{department?.name || 'Phòng ban không còn tồn tại'}</legend>
            <label className="text-xs font-medium text-muted">Giới thiệu<textarea maxLength={800} rows={3} value={highlight.introduction} onChange={(event) => updateDepartmentHighlight(highlight.departmentId, { introduction: event.target.value })} className="app-input mt-1 text-sm" /></label>
            <div className="grid gap-3"><label className="text-xs font-medium text-muted">Màu nhấn<input type="color" value={highlight.accent || '#635BFF'} onChange={(event) => updateDepartmentHighlight(highlight.departmentId, { accent: event.target.value })} className="app-input mt-1 h-11 p-1" /></label><CareerAssetPicker label="Ảnh phòng ban" assetRole="department" value={highlight.artworkUrl} onChange={(artworkUrl) => updateDepartmentHighlight(highlight.departmentId, { artworkUrl })} /></div>
            {([['productsSummary', 'Sản phẩm của nhóm'], ['workEnvironment', 'Môi trường làm việc'], ['memberStory', 'Chia sẻ của thành viên']] as const).map(([field, label]) =>
              <label key={field} className="text-xs font-medium text-muted">{label}
                <textarea maxLength={800} rows={3} value={highlight[field] || ''} className="app-input mt-1 text-sm"
                  onChange={event => updateDepartmentHighlight(highlight.departmentId, {
                    [field]: event.target.value, ...(field === 'memberStory' ? { storyConsent: false } : {}),
                  })} />
              </label>)}
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" disabled={!highlight.memberStory?.trim()} checked={!!highlight.storyConsent}
                onChange={event => updateDepartmentHighlight(highlight.departmentId, { storyConsent: event.target.checked })} />
              Thành viên đã đồng ý công khai lời chia sẻ này. Khi sửa lời chia sẻ, cần xác nhận lại.
            </label>
            <button type="button" onClick={() => setContent((current) => ({ ...current, departmentHighlights: current.departmentHighlights.filter((item) => item.departmentId !== highlight.departmentId) }))} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-rose-700 sm:col-span-2"><Trash2 size={15} /> Xóa điểm nhấn</button>
          </fieldset>;
        })}</div>
        {!content.departmentHighlights.length && <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có nội dung bổ sung cho đội nhóm.</p>}
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="products-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="products-heading" className="text-xl font-semibold">Vũ trụ sản phẩm</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Giới thiệu sản phẩm, nền tảng hoặc dịch vụ đã được doanh nghiệp xác nhận. Bản nháp không xuất hiện công khai; ảnh concept luôn được gắn nhãn minh họa.</p></div><button type="button" disabled={content.products.length >= 12} onClick={addProduct} className="app-button-secondary min-h-10 disabled:opacity-50"><FilePlus2 size={16} /> Thêm sản phẩm</button></div>
        <div className="mt-5 grid gap-4 xl:grid-cols-2">{content.products.map((product, index) => <fieldset key={product.id} className="min-w-0 rounded-2xl border border-line p-4"><legend className="px-1 text-sm font-semibold">Sản phẩm {index + 1} · {product.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}</legend><div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Tên sản phẩm<input maxLength={120} value={product.title} onChange={(event) => updateProduct(product.id, { title: event.target.value })} className="app-input mt-1" /></label>
          <label className="text-sm font-medium">Nhóm sản phẩm<input maxLength={60} value={product.category} onChange={(event) => updateProduct(product.id, { category: event.target.value })} className="app-input mt-1" placeholder="Nền tảng nhân sự, ứng dụng…" /></label>
          <label className="text-sm font-medium sm:col-span-2">Mô tả<textarea maxLength={600} rows={3} value={product.description} onChange={(event) => updateProduct(product.id, { description: event.target.value })} className="app-input mt-1" /></label>
          <label className="text-sm font-medium">Đội ngũ phát triển<input className="app-input mt-1" value={product.teamName || ''} maxLength={120} onChange={e => updateProduct(product.id, { teamName: e.target.value })} /></label>
          <label className="text-sm font-medium">Công nghệ
            <input className="app-input mt-1" placeholder="React, TypeScript, MongoDB" defaultValue={product.technologies?.join(', ')} onChange={e => updateProduct(product.id, { technologies: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} />
            <span className="mt-1 block text-xs text-muted">Tối đa 16 tên, ngăn cách bằng dấu phẩy.</span>
          </label>
          <label className="text-sm font-medium">Video giới thiệu (HTTPS)
            <input type="url" className="app-input mt-1" value={product.videoUrl || ''} placeholder="https://…" maxLength={1200} onChange={e => updateProduct(product.id, { videoUrl: e.target.value, videoApproved: false })} />
          </label>
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" disabled={!product.videoUrl?.trim()} checked={!!product.videoApproved} onChange={e => updateProduct(product.id, { videoApproved: e.target.checked })} />
            Đã có quyền công khai video này
          </label>
          <CareerAssetPicker label="Ảnh sản phẩm / ảnh chụp màn hình" assetRole="product" value={product.imageUrl} onChange={(imageUrl) => updateProduct(product.id, { imageUrl, ...(isBundledConceptAsset(imageUrl) ? { source: 'CONCEPT' as const } : {}) })} />
          <div className="space-y-3"><label className="block text-sm font-medium">Nguồn hình<select value={product.source} disabled={isBundledConceptAsset(product.imageUrl)} onChange={(event) => updateProduct(product.id, { source: event.target.value as CareerProduct['source'] })} className="app-input mt-1"><option value="CONCEPT">Concept / minh họa</option><option value="COMPANY" disabled={isBundledConceptAsset(product.imageUrl)}>Ảnh sản phẩm doanh nghiệp</option></select></label>{isBundledConceptAsset(product.imageUrl) && <p className="text-xs leading-5 text-muted">Thư viện V1.6 là tài nguyên concept, không phải ảnh chụp sản phẩm thật.</p>}<label className="block text-sm font-medium">Liên kết sản phẩm (HTTPS)<input type="url" maxLength={1200} value={product.externalUrl} onChange={(event) => updateProduct(product.id, { externalUrl: event.target.value })} className="app-input mt-1" placeholder="https://" /></label></div>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><label className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm"><input type="checkbox" checked={product.status === 'PUBLISHED'} onChange={(event) => updateProduct(product.id, { status: event.target.checked ? 'PUBLISHED' : 'DRAFT' })} /> Xuất bản</label><button type="button" aria-label={`Di chuyển sản phẩm ${index + 1} lên`} disabled={index === 0} onClick={() => moveProduct(index, -1)} className="app-button-secondary min-h-10 px-3 disabled:opacity-40"><ArrowUp size={15} /></button><button type="button" aria-label={`Di chuyển sản phẩm ${index + 1} xuống`} disabled={index === content.products.length - 1} onClick={() => moveProduct(index, 1)} className="app-button-secondary min-h-10 px-3 disabled:opacity-40"><ArrowDown size={15} /></button><button type="button" onClick={() => setContent((current) => ({ ...current, products: current.products.filter((item) => item.id !== product.id).map((item, order) => ({ ...item, order })) }))} className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={15} /> Xóa sản phẩm</button></div>
        </div></fieldset>)}</div>
        {!content.products.length && <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có sản phẩm được quản trị. Nội dung năng lực PeopleInsight AI hiện tại vẫn được dùng làm phần giới thiệu mặc định.</p>}
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="media-gallery-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 id="media-gallery-heading" className="text-xl font-semibold">Thư viện ảnh Careers</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Quản lý tối đa 40 ảnh đội ngũ, không gian và hoạt động. Chọn đúng nguồn: “Doanh nghiệp” chỉ dành cho ảnh thực đã xác minh; ảnh AI/mockup giữ nhãn concept. Chỉ mục có alt text và được duyệt mới xuất hiện công khai.</p></div><span className="text-sm font-semibold text-muted">{content.mediaGallery.length}/40 ảnh</span></div>
        <div className="mt-4 flex flex-wrap gap-2">{(Object.keys(mediaCategoryLabels) as CareerMediaCategory[]).map((category) => <button key={category} type="button" disabled={content.mediaGallery.length >= 40} onClick={() => addMediaItem(category)} className="app-button-secondary min-h-10 disabled:opacity-50"><FilePlus2 size={15} /> Thêm {mediaCategoryLabels[category].toLocaleLowerCase('vi')}</button>)}</div>
        <div className="mt-5 grid gap-4 xl:grid-cols-2">{content.mediaGallery.map((item, index) => <fieldset key={item.id} className="min-w-0 rounded-2xl border border-line p-4"><legend className="px-1 text-sm font-semibold">Ảnh {index + 1} · {mediaCategoryLabels[item.category]}</legend><div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"><div className="min-w-0 space-y-3"><label className="block text-sm font-medium">Nhóm<select value={item.category} onChange={(event) => updateMediaItem(item.id, { category: event.target.value as CareerMediaCategory })} className="app-input mt-1"><option value="TEAM">Đội ngũ</option><option value="OFFICE">Không gian làm việc</option><option value="CULTURE">Hoạt động và văn hóa</option></select></label><label className="block text-sm font-medium">Nguồn ảnh<select value={item.source} onChange={(event) => updateMediaItem(item.id, { source: event.target.value as CareerMediaItem['source'] })} className="app-input mt-1"><option value="CONCEPT">Ảnh AI/mockup concept</option><option value="COMPANY" disabled={isBundledConceptAsset(item.imageUrl)}>Ảnh thực của doanh nghiệp</option></select></label>{isBundledConceptAsset(item.imageUrl) && <p className="text-xs leading-5 text-muted">Tài nguyên trong thư viện V1.6 luôn được gắn nhãn concept; dùng ảnh doanh nghiệp đã tải lên để chọn nguồn ảnh thực.</p>}<CareerAssetPicker label="Ảnh Careers" assetRole={mediaAssetRoles[item.category]} value={item.imageUrl} onChange={(imageUrl) => updateMediaItem(item.id, { imageUrl, ...(isBundledConceptAsset(imageUrl) ? { source: 'CONCEPT' } : {}) })} onChooseConcept={() => updateMediaItem(item.id, { source: 'CONCEPT' })} showConceptLibrary /></div><div className="min-w-0 space-y-3"><label className="block text-sm font-medium">Tiêu đề ảnh<input maxLength={100} value={item.title} onChange={(event) => updateMediaItem(item.id, { title: event.target.value })} className="app-input mt-1" /></label><label className="block text-sm font-medium">Mô tả ảnh cho trình đọc màn hình<input maxLength={180} value={item.altText} onChange={(event) => updateMediaItem(item.id, { altText: event.target.value })} className="app-input mt-1" /></label><label className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm font-medium"><input type="checkbox" checked={item.approvedForPublic} disabled={!item.imageUrl || !item.title.trim() || item.altText.trim().length < 5} onChange={(event) => updateMediaItem(item.id, { approvedForPublic: event.target.checked })} /> Được doanh nghiệp duyệt công khai</label><div className="flex flex-wrap gap-2"><button type="button" aria-label={`Di chuyển ảnh ${index + 1} lên`} title="Di chuyển ảnh lên" disabled={index === 0} onClick={() => moveMediaItem(index, -1)} className="app-button-secondary min-h-10 px-3 disabled:opacity-40"><ArrowUp size={15} /><span className="ml-1">Lên</span></button><button type="button" aria-label={`Di chuyển ảnh ${index + 1} xuống`} title="Di chuyển ảnh xuống" disabled={index === content.mediaGallery.length - 1} onClick={() => moveMediaItem(index, 1)} className="app-button-secondary min-h-10 px-3 disabled:opacity-40"><ArrowDown size={15} /><span className="ml-1">Xuống</span></button><button type="button" onClick={() => setContent((current) => ({ ...current, mediaGallery: current.mediaGallery.filter((entry) => entry.id !== item.id).map((entry, order) => ({ ...entry, order })) }))} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={15} /> Xóa ảnh</button></div></div></div></fieldset>)}</div>
        {!content.mediaGallery.length && <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có ảnh trong thư viện. Ảnh concept có sẵn vẫn được gắn nhãn minh họa trên cổng tuyển dụng.</p>}
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="tour-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="tour-heading" className="text-xl font-semibold">Tour văn phòng</h2><p className="mt-1 text-sm text-muted">Chỉ bật “Công khai” cho hình ảnh/khu vực thật đã được duyệt. Nếu chưa có tư liệu, giữ concept có nhãn minh họa.</p></div><button type="button" onClick={addOfficeStop} className="app-button-secondary min-h-10"><FilePlus2 size={16} /> Thêm điểm</button></div>
        <div className="mt-5 space-y-3">{content.officeTour.map((stop, index) => <fieldset key={stop.id} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2"><legend className="sr-only">Điểm tour {index + 1}</legend>
          <label className="text-xs font-medium text-muted">Tên điểm<input maxLength={100} value={stop.title} onChange={(event) => setContent((current) => ({ ...current, officeTour: current.officeTour.map((item) => item.id === stop.id ? { ...item, title: event.target.value } : item) }))} className="app-input mt-1 text-sm" /></label>
          <CareerAssetPicker label="Ảnh địa điểm" assetRole="office" value={stop.imageUrl} onChange={(imageUrl) => setContent((current) => ({ ...current, officeTour: current.officeTour.map((item) => item.id === stop.id ? { ...item, imageUrl, ...(isBundledConceptAsset(imageUrl) ? { approvedForPublic: false } : {}) } : item) }))} />
          <label className="text-xs font-medium text-muted sm:col-span-2">Mô tả<textarea maxLength={500} rows={2} value={stop.description} onChange={(event) => setContent((current) => ({ ...current, officeTour: current.officeTour.map((item) => item.id === stop.id ? { ...item, description: event.target.value } : item) }))} className="app-input mt-1 text-sm" /></label>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><label className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm"><input type="checkbox" checked={stop.approvedForPublic} disabled={isBundledConceptAsset(stop.imageUrl)} onChange={(event) => setContent((current) => ({ ...current, officeTour: current.officeTour.map((item) => item.id === stop.id ? { ...item, approvedForPublic: event.target.checked } : item) }))} /> Được phép công khai</label>{isBundledConceptAsset(stop.imageUrl) && <span className="text-xs leading-5 text-muted">\u1ea2nh concept kh\u00f4ng th\u1ec3 \u0111\u01b0\u1ee3c duy\u1ec7t nh\u01b0 \u1ea3nh \u0111\u1ecba \u0111i\u1ec3m th\u1ef1c.</span>}<button type="button" aria-label="Di chuyển lên" disabled={index === 0} onClick={() => moveOfficeStop(index, -1)} className="app-button-secondary min-h-10 px-3 disabled:opacity-40"><ArrowUp size={15} /></button><button type="button" aria-label="Di chuyển xuống" disabled={index === content.officeTour.length - 1} onClick={() => moveOfficeStop(index, 1)} className="app-button-secondary min-h-10 px-3 disabled:opacity-40"><ArrowDown size={15} /></button><button type="button" onClick={() => setContent((current) => ({ ...current, officeTour: current.officeTour.filter((item) => item.id !== stop.id) }))} className="ml-auto inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={15} /> Xóa</button></div>
        </fieldset>)}</div>
        {!content.officeTour.length && <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có tour văn phòng thật được cấu hình.</p>}
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="benefits-cms-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="benefits-cms-heading" className="text-xl font-semibold">Phúc lợi &amp; đãi ngộ (Benefits &amp; Perks)</h2><p className="mt-1 text-sm text-muted">Chỉ phúc lợi đã bật “Xuất bản” mới hiển thị trên trang Careers và trợ lý nghề nghiệp công khai.</p></div>
          <button type="button" disabled={(content.benefits || []).length >= 12} onClick={addBenefit} className="app-button-secondary min-h-10 disabled:opacity-50"><FilePlus2 size={16} /> Thêm phúc lợi ({(content.benefits || []).length}/12)</button>
        </div>
        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          {(content.benefits || []).map((benefit, index) => (
            <fieldset key={benefit.id} className="rounded-2xl border border-line p-4">
              <legend className="px-1 text-sm font-semibold">Phúc lợi {index + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">Tiêu đề<input maxLength={100} value={benefit.title} onChange={(e) => setContent((c) => ({ ...c, benefits: (c.benefits || []).map((b) => b.id === benefit.id ? { ...b, title: e.target.value } : b) }))} className="app-input mt-1" /></label>
                <label className="text-sm font-medium">Biểu tượng<select value={benefit.icon} onChange={(e) => setContent((c) => ({ ...c, benefits: (c.benefits || []).map((b) => b.id === benefit.id ? { ...b, icon: e.target.value as CareerBenefitIcon } : b) }))} className="app-input mt-1">{(Object.keys(benefitIconLabels) as CareerBenefitIcon[]).map((key) => <option key={key} value={key}>{benefitIconLabels[key]}</option>)}</select></label>
                <label className="text-sm font-medium sm:col-span-2">Mô tả<textarea maxLength={400} rows={2} value={benefit.description} onChange={(e) => setContent((c) => ({ ...c, benefits: (c.benefits || []).map((b) => b.id === benefit.id ? { ...b, description: e.target.value } : b) }))} className="app-input mt-1" /></label>
                <div className="flex items-center justify-between gap-2 sm:col-span-2">
                  <label className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm"><input type="checkbox" checked={benefit.published} onChange={(e) => setContent((c) => ({ ...c, benefits: (c.benefits || []).map((b) => b.id === benefit.id ? { ...b, published: e.target.checked } : b) }))} /> Xuất bản</label>
                  <button type="button" onClick={() => setContent((c) => ({ ...c, benefits: (c.benefits || []).filter((b) => b.id !== benefit.id).map((b, order) => ({ ...b, order })) }))} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={15} /> Xóa</button>
                </div>
              </div>
            </fieldset>
          ))}
        </div>
        {!(content.benefits || []).length && <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có phúc lợi nào được cấu hình. Khối phúc lợi sẽ tự ẩn trên trang Careers cho tới khi có mục xuất bản.</p>}
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="faq-cms-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 id="faq-cms-heading" className="text-xl font-semibold">Câu hỏi thường gặp (FAQ tuyển dụng)</h2><p className="mt-1 text-sm text-muted">Hiển thị trên trang Careers và được PeopleAI Career dùng để giải đáp ứng viên.</p></div>
          <button type="button" disabled={(content.faqs || []).length >= 15} onClick={addFaq} className="app-button-secondary min-h-10 disabled:opacity-50"><FilePlus2 size={16} /> Thêm FAQ ({(content.faqs || []).length}/15)</button>
        </div>
        <div className="mt-5 space-y-3">
          {(content.faqs || []).map((faq, index) => (
            <fieldset key={faq.id} className="rounded-2xl border border-line p-4">
              <legend className="px-1 text-sm font-semibold">FAQ {index + 1}</legend>
              <div className="space-y-3">
                <label className="block text-sm font-medium">Câu hỏi<input maxLength={200} value={faq.question} onChange={(e) => setContent((c) => ({ ...c, faqs: (c.faqs || []).map((f) => f.id === faq.id ? { ...f, question: e.target.value } : f) }))} className="app-input mt-1" /></label>
                <label className="block text-sm font-medium">Câu trả lời<textarea maxLength={1000} rows={3} value={faq.answer} onChange={(e) => setContent((c) => ({ ...c, faqs: (c.faqs || []).map((f) => f.id === faq.id ? { ...f, answer: e.target.value } : f) }))} className="app-input mt-1" /></label>
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-surface-2 px-3 text-sm"><input type="checkbox" checked={faq.published} onChange={(e) => setContent((c) => ({ ...c, faqs: (c.faqs || []).map((f) => f.id === faq.id ? { ...f, published: e.target.checked } : f) }))} /> Xuất bản</label>
                  <button type="button" onClick={() => setContent((c) => ({ ...c, faqs: (c.faqs || []).filter((f) => f.id !== faq.id).map((f, order) => ({ ...f, order })) }))} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={15} /> Xóa</button>
                </div>
              </div>
            </fieldset>
          ))}
        </div>
        {!(content.faqs || []).length && <p className="mt-4 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có FAQ riêng. Trang Careers hiển thị 3 câu hỏi hướng dẫn nộp hồ sơ mặc định.</p>}
      </section>

      <section className="rounded-2xl bg-surface p-5 sm:p-7" aria-labelledby="news-heading">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><div className="flex items-center gap-2"><Newspaper size={19} className="text-primary" /><h2 id="news-heading" className="text-xl font-semibold">Newsroom</h2></div><p className="mt-1 text-sm text-muted">Bài nháp không xuất hiện công khai. Nội dung được lưu dạng văn bản, không nhận HTML.</p></div><button type="button" onClick={createArticle} className="app-button-secondary min-h-10"><FilePlus2 size={16} /> Tạo bài viết</button></div>
        <div className="mt-5 grid gap-3 lg:grid-cols-[.75fr_1.25fr]">
          <div className="space-y-2">{content.newsArticles.map((article) => <article key={article._id || article.slug || article.title} className={`rounded-xl border p-3 ${selectedArticleKey === (article._id || article.slug) ? 'border-primary bg-primary/[.04]' : 'border-line'}`}><div className="flex items-start justify-between gap-3"><button type="button" onClick={() => { setSelectedArticle({ ...article }); setSelectedArticleKey(article._id || article.slug); }} className="min-w-0 text-left"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${article.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>{article.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}</span><h3 className="mt-2 truncate font-semibold">{article.title || 'Bài viết chưa có tiêu đề'}</h3><p className="mt-1 text-xs text-muted">{article.category}</p></button><button type="button" aria-label={`Xóa ${article.title || 'bài viết'}`} onClick={() => removeArticle(article)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-rose-700 hover:bg-rose-50"><Trash2 size={15} /></button></div><button type="button" onClick={() => setArticleStatus(article, article.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')} className="mt-3 min-h-9 text-xs font-semibold text-primary">{article.status === 'PUBLISHED' ? 'Chuyển về bản nháp' : 'Đánh dấu xuất bản'}</button></article>)}</div>
          {selectedArticle ? <div className="space-y-4 rounded-2xl bg-bg p-4 sm:p-5">
            <label className="block text-sm font-medium">Tiêu đề<input maxLength={160} value={selectedArticle.title} onChange={(event) => updateArticle({ title: event.target.value, slug: slugify(event.target.value) })} className="app-input mt-2" /></label>
            <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Slug<input maxLength={180} value={selectedArticle.slug} onChange={(event) => updateArticle({ slug: slugify(event.target.value) })} className="app-input mt-2" /></label><label className="text-sm font-medium">Chuyên mục<input maxLength={60} value={selectedArticle.category} onChange={(event) => updateArticle({ category: event.target.value })} className="app-input mt-2" /></label></div>
            <label className="block text-sm font-medium">Tóm tắt<textarea maxLength={360} rows={3} value={selectedArticle.excerpt} onChange={(event) => updateArticle({ excerpt: event.target.value })} className="app-input mt-2" /></label>
            <label className="block text-sm font-medium">Nội dung<textarea maxLength={12000} rows={10} value={selectedArticle.body} onChange={(event) => updateArticle({ body: event.target.value })} className="app-input mt-2" /></label>
            <div className="grid gap-4 sm:grid-cols-2"><CareerAssetPicker label="Ảnh bìa bài viết" assetRole="culture" value={selectedArticle.coverImageUrl} onChange={(coverImageUrl) => updateArticle({ coverImageUrl })} /><label className="text-sm font-medium">Tên tác giả<input maxLength={100} value={selectedArticle.authorName} onChange={(event) => updateArticle({ authorName: event.target.value })} className="app-input mt-2" /></label></div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4"><span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${selectedArticle.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>{selectedArticle.status === 'PUBLISHED' ? 'Sẽ công khai khi lưu' : 'Chỉ lưu nội bộ'}</span><button type="button" onClick={() => { setSelectedArticle(null); setSelectedArticleKey(''); }} className="app-button-secondary min-h-10">Đóng biên tập</button></div>
          </div> : <div className="flex min-h-56 items-center justify-center rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">Chọn bài để biên tập hoặc tạo bài mới.</div>}
        </div>
      </section>
    </main>
  );
};

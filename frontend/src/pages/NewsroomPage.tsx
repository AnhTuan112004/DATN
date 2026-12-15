import {publicEnglish} from '../api/publicEnglish';
import { copyText } from '../components/common/usePublicLanguage';
/**
 * [Tuyển dụng & Cổng công khai] Trang Tin tức & Bản tin doanh nghiệp công khai (/newsroom) kèm bộ lọc chuyên mục và trang đọc bài viết.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Newspaper, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { careerContentApi } from '../api/careerContent';
import type { CareerNewsArticle } from '../api/careerContent';

export const NewsroomPage: React.FC = () => {
  const { slug } = useParams();
  const [articles, setArticles] = useState<CareerNewsArticle[]>([]);
  const [companyName, setCompanyName] = useState('PeopleInsight AI');
  const [brand, setBrand] = useState({ logoUrl: '', accentColor: '#635BFF' });
  const [category, setCategory] = useState(copyText('Tất cả','All'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const content = await careerContentApi.getPublic().then(publicEnglish);
      setArticles(content.newsArticles || []);
      if (content.companyName) setCompanyName(content.companyName);
      if (content.brand) setBrand(content.brand);
    } catch {
      setError(copyText("Chưa tải được bản tin. Kiểm tra kết nối rồi thử lại.","Could not load news."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const categories = useMemo(() => [copyText('Tất cả','All'), ...new Set(articles.map((article) => article.category))], [articles]);
  const filtered = category === copyText('Tất cả','All') ? articles : articles.filter((article) => article.category === category);
  const selected = slug ? articles.find((article) => article.slug === slug) : null;

  return (
    <main className="min-h-screen bg-bg text-fg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/careers" className="flex min-w-0 items-center gap-3 font-display text-lg font-bold tracking-tight" aria-label={`${companyName} Careers`}>
            <img src={brand.logoUrl || "/images/px18/brand-logos/logo-mark-color.svg"} alt="" className="h-9 max-w-32 object-contain" />
            <span className="truncate">{companyName} <span style={{ color: brand.accentColor }}>Careers</span></span>
          </Link>
          <Link to="/careers#jobs" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white">{copyText("Vị trí đang tuyển","Open roles")} <ArrowRight size={15} /></Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <Link to="/careers" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-primary"><ArrowLeft size={16} /> Careers</Link>
        <div className="mt-8 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[.16em]" style={{ color: brand.accentColor }}>Newsroom</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-6xl">{copyText("Tin tức & câu chuyện","News and stories")}</h1>
          <p className="mt-4 text-base leading-7 text-muted">{copyText("Nội dung do doanh nghiệp phê duyệt trước khi công bố.","Published by the company")}</p>
        </div>

        {loading ? <div role="status" className="mt-10 rounded-2xl bg-surface p-8 text-sm text-muted">{copyText("Đang tải bản tin…","Loading news…")}</div>
          : error ? <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900" role="alert"><p>{error}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-rose-300 px-3 text-sm font-semibold"><RefreshCw size={15} /> {copyText("Thử lại","Retry")}</button></div>
            : slug ? selected ? <article className="mt-10 max-w-4xl">
              {selected.coverImageUrl && <img src={selected.coverImageUrl} alt={`Ảnh bìa: ${selected.title}`} className="mb-8 aspect-[16/8] w-full rounded-3xl bg-surface-2 object-cover" />}
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted"><span className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary">{selected.category}</span>{selected.publishedAt && <time dateTime={selected.publishedAt}>{new Date(selected.publishedAt).toLocaleDateString('vi-VN')}</time>}</div>
              <h2 className="mt-5 font-display text-3xl font-semibold leading-tight sm:text-5xl">{selected.title}</h2>
              <p className="mt-5 border-l-2 border-primary pl-4 text-lg leading-8 text-muted">{selected.excerpt}</p>
              <div className="mt-8 space-y-5 text-base leading-8">{selected.body.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
              {selected.authorName && <p className="mt-8 text-sm text-muted">{copyText("Bởi","By")} {selected.authorName}</p>}
            </article> : <div className="mt-10 rounded-2xl bg-surface p-8"><h2 className="font-semibold">{copyText("Không tìm thấy bài viết","Article not found")}</h2><p className="mt-2 text-sm text-muted">{copyText("Bài viết có thể đã được gỡ hoặc địa chỉ không còn hiệu lực.","The article may have moved or been removed.")}</p><Link to="/newsroom" className="mt-4 inline-flex text-sm font-semibold text-primary">{copyText("Xem tất cả bản tin","All news")}</Link></div>
              : articles.length ? <>
                <div className="mt-10 flex gap-2 overflow-x-auto pb-2" role="group" aria-label={copyText("Lọc bản tin theo chuyên mục","Filter by category")}>{categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-medium ${category === item ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-fg'}`}>{item}</button>)}</div>
                <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{filtered.map((article) => <article key={article.id || article._id || article.slug} className="overflow-hidden rounded-2xl bg-surface">
                  {article.coverImageUrl ? <img src={article.coverImageUrl} alt={`Ảnh bìa: ${article.title}`} loading="lazy" decoding="async" className="aspect-[16/10] w-full bg-surface-2 object-cover" /> : <div className="grid aspect-[16/10] place-items-center bg-surface-2 text-primary"><Newspaper size={38} strokeWidth={1.4} /></div>}
                  <div className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-primary">{article.category}</p><h2 className="mt-3 text-xl font-semibold leading-snug">{article.title}</h2><p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">{article.excerpt}</p><Link to={`/newsroom/${article.slug}`} aria-label={`Đọc bài viết: ${article.title}`} className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary">{copyText("Đọc bài viết","Read article")} <ArrowRight size={15} /></Link></div>
                </article>)}</div>
              </> : <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center"><Newspaper size={28} className="mx-auto text-muted" /><h2 className="mt-4 text-lg font-semibold">{copyText("Chưa có bài viết được xuất bản","No published articles yet")}</h2><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted">{copyText("Bản tin sẽ xuất hiện tại đây sau khi được đội ngũ quản trị duyệt và công bố.","Check back for updates.")}</p></div>}
      </div>
    </main>
  );
};

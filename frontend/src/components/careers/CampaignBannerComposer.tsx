/**
 * [Tuyển dụng & Cổng công khai] Trình soạn biểu ngữ chiến dịch tuyển dụng nổi bật trong trang quản trị Nội dung Web.
 * @author nat
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileImage, FileText, Plus, Save, Trash2 } from 'lucide-react';
import { careerContentApi, type CareerCampaignBanner } from '../../api/careerContent';

const templates = [
  ['hiring', 'Mở vị trí mới'], ['culture', 'Văn hóa đội ngũ'], ['learning-week', 'Tuần lễ học tập'],
  ['townhall', 'Gặp gỡ toàn công ty'], ['wellbeing', 'Chăm sóc sức khỏe'], ['inclusion', 'Kết nối đa dạng'],
  ['product-update', 'Cập nhật sản phẩm'], ['recognition', 'Ghi nhận thành tựu'], ['community', 'Hoạt động cộng đồng'], ['year-end', 'Tổng kết năm'],
] as const;

const escapeXml = (value: string) => value.replace(/[<>&"']/g, (character) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[character] || character);
const wrapText = (value: string, maxCharacters: number) => {
  const words = value.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > maxCharacters && line) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > 1) {
    const lastLine = lines.at(-1) || '';
    const previousWords = (lines.at(-2) || '').split(' ');
    if (lastLine.split(' ').length === 1 && previousWords.length > 1) {
      const movedWord = previousWords.pop() || '';
      const balancedLastLine = `${movedWord} ${lastLine}`;
      const balancedFirstLine = previousWords.join(' ');
      if (balancedLastLine.length <= maxCharacters && balancedFirstLine) {
        lines[lines.length - 2] = balancedFirstLine;
        lines[lines.length - 1] = balancedLastLine;
      }
    }
  }
  return lines;
};

// [nat] Component giao diện CampaignBannerComposer (Campaign Banner Composer)
export const CampaignBannerComposer: React.FC = () => {
  const [templateId, setTemplateId] = useState<(typeof templates)[number][0]>('hiring');
  const [campaignName, setCampaignName] = useState('');
  const [headline, setHeadline] = useState('Cùng chúng tôi tạo nên điều mới');
  const [description, setDescription] = useState('Khám phá cơ hội và kết nối với đội ngũ PeopleInsight.');
  const [dateLabel, setDateLabel] = useState('');
  const [actionLabel, setActionLabel] = useState('Tìm hiểu thêm');
  const [savedCampaigns, setSavedCampaigns] = useState<CareerCampaignBanner[]>([]);
  const [campaignId, setCampaignId] = useState('');
  const [loadingDrafts, setLoadingDrafts] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedTemplate = templates.find(([id]) => id === templateId) || templates[0];
  const headlineLines = useMemo(() => wrapText(headline || 'Tiêu đề chiến dịch', 20), [headline]);
  const descriptionLines = useMemo(() => wrapText(description || 'Nội dung chiến dịch sẽ hiển thị tại đây.', 42), [description]);
  const templateUrl = `/images/art-v1-6/campaign-banner-templates/${templateId}.svg`;

  useEffect(() => {
    let active = true;
    careerContentApi.getCampaignBanners().then((campaigns) => {
      if (!active) return;
      const sorted = campaigns.slice().sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
      setSavedCampaigns(sorted);
      const latest = sorted[0];
      if (latest) {
        setCampaignId(latest.id); setTemplateId(latest.templateId); setCampaignName(latest.campaignName);
        setHeadline(latest.headline); setDescription(latest.description); setDateLabel(latest.dateLabel); setActionLabel(latest.actionLabel);
      }
    }).catch(() => {
      if (active) setError('Không tải được bản nháp banner. Hãy tải lại trang hoặc thử lại sau.');
    }).finally(() => { if (active) setLoadingDrafts(false); });
    return () => { active = false; };
  }, []);

  const openDraft = (campaign: CareerCampaignBanner) => {
    setCampaignId(campaign.id); setTemplateId(campaign.templateId); setCampaignName(campaign.campaignName);
    setHeadline(campaign.headline); setDescription(campaign.description); setDateLabel(campaign.dateLabel); setActionLabel(campaign.actionLabel);
    setError(''); setNotice('');
  };

  const startNewDraft = () => {
    setCampaignId(''); setTemplateId('hiring'); setCampaignName('');
    setHeadline(''); setDescription(''); setDateLabel(''); setActionLabel('Tìm hiểu thêm');
    setError(''); setNotice('');
  };

  const saveDraft = async () => {
    setError(''); setNotice('');
    if (headline.trim().length < 4 || description.trim().length < 10 || actionLabel.trim().length < 2 || headlineLines.length > 2 || descriptionLines.length > 2) {
      setError('Hoàn thiện nội dung và giữ tiêu đề/mô tả trong tối đa 2 dòng trước khi lưu nháp.');
      return;
    }
    setSavingDraft(true);
    try {
      const draft: CareerCampaignBanner = {
        id: campaignId || globalThis.crypto.randomUUID(), templateId, campaignName: campaignName.trim(),
        headline: headline.trim(), description: description.trim(), dateLabel: dateLabel.trim(), actionLabel: actionLabel.trim(),
      };
      const next = campaignId
        ? savedCampaigns.map((campaign) => campaign.id === campaignId ? draft : campaign)
        : [draft, ...savedCampaigns];
      const saved = await careerContentApi.saveCampaignBanners(next);
      setSavedCampaigns(saved.slice().sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()));
      setCampaignId(draft.id);
      setNotice('Đã lưu bản nháp trong hồ sơ doanh nghiệp. Nội dung chưa được xuất bản.');
    } catch {
      setError('Không lưu được bản nháp. Kiểm tra kết nối rồi thử lại.');
    } finally { setSavingDraft(false); }
  };

  const deleteDraft = async () => {
    if (!campaignId) return;
    setSavingDraft(true); setError(''); setNotice('');
    try {
      const saved = await careerContentApi.saveCampaignBanners(savedCampaigns.filter((campaign) => campaign.id !== campaignId));
      setSavedCampaigns(saved);
      startNewDraft();
      setNotice('Đã xóa bản nháp banner.');
    } catch { setError('Không xóa được bản nháp. Kiểm tra kết nối rồi thử lại.'); }
    finally { setSavingDraft(false); }
  };

  const buildSvg = async () => {
    const response = await fetch(templateUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Không tải được mẫu banner.');
    const source = await response.text();
    const tag = escapeXml(campaignName.trim() || selectedTemplate[1].toLocaleUpperCase('vi'));
    const titleNodes = headlineLines.map((line, index) => `<tspan x="96" dy="${index === 0 ? 0 : 62}">${escapeXml(line)}</tspan>`).join('');
    const bodyNodes = descriptionLines.map((line, index) => `<tspan x="98" dy="${index === 0 ? 0 : 34}">${escapeXml(line)}</tspan>`).join('');
    const dateNode = dateLabel.trim() ? `<text x="100" y="333" fill="#CBD5E1" font-size="19">${escapeXml(dateLabel.trim())}</text>` : '';
    const actionWidth = Math.min(500, Math.max(226, (actionLabel.trim() || 'Tìm hiểu thêm').length * 11 + 40));
    const overlay = `<g font-family="Arial, sans-serif"><rect x="58" y="42" width="590" height="356" rx="30" fill="#0B1024" fill-opacity=".78"/><rect x="94" y="70" width="360" height="32" rx="16" fill="#635BFF"/><text x="110" y="92" fill="#FFFFFF" font-size="15" font-weight="700" letter-spacing="1.5">${tag}</text><text x="96" y="171" fill="#FFFFFF" font-size="48" font-weight="700">${titleNodes}</text><text x="98" y="252" fill="#D9E2F2" font-size="22">${bodyNodes}</text>${dateNode}<rect x="96" y="344" width="${actionWidth}" height="48" rx="14" fill="#FFFFFF"/><text x="116" y="375" fill="#11142A" font-size="18" font-weight="700">${escapeXml(actionLabel.trim() || 'Tìm hiểu thêm')}</text></g>`;
    if (!source.includes('</svg>')) throw new Error('Mẫu banner SVG không hợp lệ.');
    return source.replace('</svg>', `${overlay}</svg>`);
  };

  const download = async (format: 'svg' | 'png') => {
    setError(''); setNotice('');
    if (headline.trim().length < 4 || description.trim().length < 10 || actionLabel.trim().length < 2) {
      setError('Nhập tiêu đề tối thiểu 4 ký tự, mô tả tối thiểu 10 ký tự và lời kêu gọi tối thiểu 2 ký tự.');
      return;
    }
    if (headlineLines.length > 2 || descriptionLines.length > 2) {
      setError('Nội dung quá dài so với mẫu banner. Hãy rút tiêu đề còn tối đa 2 dòng và mô tả còn tối đa 2 dòng để không mất chữ khi xuất.');
      return;
    }
    let objectUrl = '';
    try {
      const svg = await buildSvg();
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const filename = (campaignName.trim() || selectedTemplate[0]).toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || selectedTemplate[0];
      let output: Blob = svgBlob;
      if (format === 'png') {
        objectUrl = URL.createObjectURL(svgBlob);
        const image = new Image(); image.src = objectUrl;
        await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 440;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Không thể tạo bản PNG trong trình duyệt này.');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        output = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Không xuất được ảnh PNG.')), 'image/png'));
      }
      const downloadUrl = URL.createObjectURL(output);
      const link = document.createElement('a'); link.href = downloadUrl; link.download = `${filename}.${format}`; link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      setNotice(`Đã tải banner ${format.toUpperCase()}. Hãy kiểm tra dữ kiện và duyệt nội dung trước khi phát hành.`);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : 'Không xuất được banner. Vui lòng thử lại.');
    } finally { if (objectUrl) URL.revokeObjectURL(objectUrl); }
  };

  return <section aria-labelledby="campaign-banner-composer-title" className="rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <div className="flex items-start gap-3"><FileImage aria-hidden="true" className="mt-1 text-primary" size={20} /><div><h2 id="campaign-banner-composer-title" className="text-xl font-semibold">Campaign Banner Studio · ART15</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-muted">Biên tập nội dung lên 10 mẫu SVG có sẵn và xuất SVG/PNG 1280 × 440 ngay trên thiết bị. Đây là công cụ dựng bản nháp; việc tải ảnh không đồng nghĩa nội dung đã được phê duyệt hoặc phát hành.</p></div></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <form className="grid content-start gap-3" onSubmit={(event) => event.preventDefault()}>
        <label className="text-sm font-medium">Bản nháp đã lưu<select aria-label="Bản nháp đã lưu" value={campaignId} disabled={loadingDrafts || savingDraft} onChange={(event) => { const draft = savedCampaigns.find((campaign) => campaign.id === event.target.value); if (draft) openDraft(draft); else startNewDraft(); }} className="app-input mt-1"><option value="">{loadingDrafts ? 'Đang tải…' : 'Bản nháp mới'}</option>{savedCampaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.campaignName || campaign.headline}</option>)}</select></label>
        <label className="text-sm font-medium">Mẫu chiến dịch<select aria-label="Mẫu chiến dịch" value={templateId} onChange={(event) => setTemplateId(event.target.value as typeof templateId)} className="app-input mt-1">{templates.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label className="text-sm font-medium">Tên chiến dịch / nhãn<input aria-label="Tên chiến dịch" maxLength={32} value={campaignName} onChange={(event) => setCampaignName(event.target.value)} className="app-input mt-1" placeholder={selectedTemplate[1]} /></label>
        <label className="text-sm font-medium">Tiêu đề banner<input aria-label="Tiêu đề banner" required minLength={4} maxLength={40} value={headline} onChange={(event) => setHeadline(event.target.value)} className="app-input mt-1" /></label>
        <label className="text-sm font-medium">Nội dung<textarea aria-label="Nội dung banner" required minLength={10} maxLength={84} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="app-input mt-1" /></label>
        <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-medium">Thời gian / ngày<input aria-label="Thời gian chiến dịch" maxLength={60} value={dateLabel} onChange={(event) => setDateLabel(event.target.value)} className="app-input mt-1" placeholder="VD: 15–21 tháng 6" /></label><label className="text-sm font-medium">Lời kêu gọi<input aria-label="Lời kêu gọi" required minLength={2} maxLength={32} value={actionLabel} onChange={(event) => setActionLabel(event.target.value)} className="app-input mt-1" /></label></div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={loadingDrafts || savingDraft} onClick={() => void saveDraft()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold hover:bg-surface-2 disabled:opacity-60"><Save size={15} />{savingDraft ? 'Đang lưu…' : campaignId ? 'Cập nhật bản nháp' : 'Lưu bản nháp'}</button><button type="button" disabled={savingDraft} onClick={startNewDraft} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold hover:bg-surface-2 disabled:opacity-60"><Plus size={15} /> Bản nháp mới</button>{campaignId && <button type="button" disabled={savingDraft} onClick={() => void deleteDraft()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"><Trash2 size={15} /> Xóa nháp</button>}</div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void download('svg')} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold hover:bg-surface-2"><FileText size={15} /> Tải SVG</button><button type="button" onClick={() => void download('png')} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:brightness-105"><Download size={15} /> Tải PNG</button></div>
        {error && <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>}{notice && <p role="status" className="text-sm font-medium text-emerald-800">{notice}</p>}
      </form>
      <figure className="min-w-0 overflow-hidden rounded-2xl border border-line bg-[#10162F]">
        <div className="relative aspect-[32/11] min-h-36 overflow-hidden">
          <img src={templateUrl} alt={`${selectedTemplate[1]} · artwork banner vector nền`} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-y-0 left-0 flex w-[58%] flex-col justify-center bg-gradient-to-r from-[#0B1024]/95 via-[#0B1024]/80 to-transparent px-3 py-2 text-white sm:px-6 md:px-8">
            <span className="mb-1 w-fit max-w-full truncate rounded bg-[#635BFF] px-2 py-1 text-[7px] font-bold uppercase tracking-wide sm:text-[9px] md:text-xs">{campaignName.trim() || selectedTemplate[1]}</span>
            <h3 className="line-clamp-2 text-[11px] font-bold leading-tight sm:text-base md:text-2xl">{headline || 'Tiêu đề chiến dịch'}</h3>
            <p className="mt-1 line-clamp-2 text-[7px] leading-snug text-slate-100 sm:text-[10px] md:mt-2 md:text-sm">{description || 'Nội dung chiến dịch sẽ hiển thị tại đây.'}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 sm:mt-2 md:mt-3">{dateLabel.trim() && <span className="truncate text-[7px] text-slate-200 sm:text-[9px] md:text-xs">{dateLabel}</span>}<span className="w-fit max-w-full truncate rounded bg-white px-2 py-1 text-[7px] font-bold text-[#11142A] sm:text-[9px] md:px-3 md:py-1.5 md:text-xs">{actionLabel || 'Tìm hiểu thêm'}</span></div>
          </div>
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-slate-200"><span>{selectedTemplate[1]} · 1280 × 440</span><span className="rounded bg-amber-100 px-2 py-1 font-semibold text-amber-900">Bản nháp · cần duyệt</span></figcaption>
      </figure>
    </div>
  </section>;
};

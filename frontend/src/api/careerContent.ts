/**
 * [Tầng gọi API] Các hàm gọi API quản trị và hiển thị nội dung Website công khai (Careers CMS & Newsroom).
 * @author nat
 */
import { apiClient } from './client';

export interface CareerNewsArticle {
  id?: string;
  _id?: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  body: string;
  coverImageUrl: string;
  authorName: string;
  status: 'DRAFT' | 'PUBLISHED';
  publishedAt?: string | null;
}

export interface CareerOfficeStop {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  approvedForPublic: boolean;
}

export type CareerMediaCategory = 'TEAM' | 'OFFICE' | 'CULTURE';

export interface CareerMediaItem {
  id: string;
  category: CareerMediaCategory;
  source: 'COMPANY' | 'CONCEPT';
  title: string;
  altText: string;
  imageUrl: string;
  approvedForPublic: boolean;
  order: number;
}

export interface CareerProduct {
  teamName?: string;
  technologies?: string[];
  videoUrl?: string;
  videoApproved?: boolean;
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  source: 'COMPANY' | 'CONCEPT';
  externalUrl: string;
  status: 'DRAFT' | 'PUBLISHED';
  order: number;
}

export type CareerCampaignTemplate = 'hiring' | 'culture' | 'learning-week' | 'townhall' | 'wellbeing' | 'inclusion' | 'product-update' | 'recognition' | 'community' | 'year-end';

export interface CareerCampaignBanner {
  id: string;
  templateId: CareerCampaignTemplate;
  campaignName: string;
  headline: string;
  description: string;
  dateLabel: string;
  actionLabel: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CareerBenefitIcon = 'wellbeing' | 'flexible-work' | 'learning' | 'family-support' | 'time-off' | 'financial-wellness' | 'career-growth' | 'equipment' | 'community' | 'recognition' | 'mental-health' | 'workplace-comfort';

export interface CareerBenefit {
  id: string;
  title: string;
  description: string;
  icon: CareerBenefitIcon;
  published: boolean;
  order: number;
}

export interface CareerFaq {
  id: string;
  question: string;
  answer: string;
  published: boolean;
  order: number;
}

export interface PublicCareerAssistantResponse {
  scope: 'PUBLIC_CAREERS';
  answer: string;
  links: Array<{ label: string; href: string }>;
}

export interface CareerDepartmentHighlight {
  productsSummary?: string;
  workEnvironment?: string;
  memberStory?: string;
  storyConsent?: boolean;
  departmentId: string;
  introduction: string;
  accent: string;
  artworkUrl: string;
}

export interface CareerContent {
  brandLogoUrl: string;
  brandAccentColor: string;
  heroKicker: string;
  heroTitle: string;
  heroDescription: string;
  heroImageUrl: string;
  heroImageApprovedForPublic: boolean;
  departmentHighlights: CareerDepartmentHighlight[];
  officeTour: CareerOfficeStop[];
  mediaGallery: CareerMediaItem[];
  products: CareerProduct[];
  benefits?: CareerBenefit[];
  faqs?: CareerFaq[];
  campaignBanners: CareerCampaignBanner[];
  newsArticles: CareerNewsArticle[];
}

export interface PublicCareerContent {
  companyName: string;
  brand: { logoUrl: string; accentColor: string };
  hero: { kicker: string; title: string; description: string; imageUrl: string };
  departmentHighlights: CareerDepartmentHighlight[];
  mediaGallery: Array<Pick<CareerMediaItem, 'id' | 'category' | 'source' | 'title' | 'altText' | 'imageUrl'>>;
  products: Array<Pick<CareerProduct, 'teamName' | 'technologies' | 'videoUrl' | 'id' | 'title' | 'category' | 'description' | 'imageUrl' | 'source' | 'externalUrl'>>;
  benefits?: Array<Pick<CareerBenefit, 'id' | 'title' | 'description' | 'icon'>>;
  faqs?: Array<Pick<CareerFaq, 'id' | 'question' | 'answer'>>;
  officeTour: Array<Omit<CareerOfficeStop, 'approvedForPublic'>>;
  newsArticles: CareerNewsArticle[];
}

// [nat] Xây dựng tin tuyển dụng slug (buildJobSlug)
export const buildJobSlug = (job: { _id: string; title: string }) => {
  const base = String(job.title || 'vi-tri')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'vi-tri';
  return `${base}-${job._id}`;
};

export const careerContentApi = {
  getPublic: async () => (await apiClient.get<{ success: boolean; data: PublicCareerContent }>('/recruitment/public/content')).data.data,
  askCareerAssistant: async (question: string) => (await apiClient.post<{ success: boolean; data: PublicCareerAssistantResponse }>('/recruitment/public/career-assistant', { question })).data.data,
  getAdmin: async () => (await apiClient.get<{ success: boolean; data: CareerContent }>('/companies/career-content')).data.data,
  save: async (content: CareerContent) => (await apiClient.put<{ success: boolean; data: CareerContent }>('/companies/career-content', content)).data.data,
  getCampaignBanners: async () => (await apiClient.get<{ success: boolean; data: CareerCampaignBanner[] }>('/companies/career-content/campaign-banners')).data.data,
  saveCampaignBanners: async (campaignBanners: CareerCampaignBanner[]) => (await apiClient.put<{ success: boolean; data: CareerCampaignBanner[] }>('/companies/career-content/campaign-banners', { campaignBanners })).data.data,
  uploadAsset: async (file: File, assetRole: CareerAssetRole) => {
    const form = new FormData();
    form.append('file', file);
    form.append('assetRole', assetRole);
    const response = await apiClient.post<{ success: boolean; data: { url: string; assetRole: CareerAssetRole } }>('/companies/assets', form, {
      // Override apiClient's JSON default so Axios preserves the FormData body and supplies the multipart boundary.
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  },
};

export type CareerAssetRole = 'team' | 'office' | 'culture' | 'product' | 'department' | 'benefits' | 'recruitment' | 'banner' | 'event' | 'onboarding';

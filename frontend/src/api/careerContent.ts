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

export interface CareerDepartmentHighlight {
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
  campaignBanners: CareerCampaignBanner[];
  newsArticles: CareerNewsArticle[];
}

export interface PublicCareerContent {
  companyName: string;
  brand: { logoUrl: string; accentColor: string };
  hero: { kicker: string; title: string; description: string; imageUrl: string };
  departmentHighlights: CareerDepartmentHighlight[];
  mediaGallery: Array<Pick<CareerMediaItem, 'id' | 'category' | 'source' | 'title' | 'altText' | 'imageUrl'>>;
  products: Array<Pick<CareerProduct, 'id' | 'title' | 'category' | 'description' | 'imageUrl' | 'source' | 'externalUrl'>>;
  officeTour: Array<Omit<CareerOfficeStop, 'approvedForPublic'>>;
  newsArticles: CareerNewsArticle[];
}

export const careerContentApi = {
  getPublic: async () => (await apiClient.get<{ success: boolean; data: PublicCareerContent }>('/recruitment/public/content')).data.data,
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

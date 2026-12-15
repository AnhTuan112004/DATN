/**
 * [Tầng gọi API] Các hàm gọi API quản trị Kho Tri thức AI (RAG): tải lên và quản lý tài liệu nội quy.
 * @author nat
 */
import { apiClient } from './client';

export interface PolicyChunkItem {
  _id: string;
  companyId: string;
  title: string;
  content: string;
  category: string;
  sourceDocument?: string;
  createdAt?: string;
  updatedAt?: string;
}

// API quản lý Kho Tri thức Nội quy AI (RAG trên collection policyChunks)
export const policiesApi = {
  search: async (q = '', category = ''): Promise<{ success: boolean; data: PolicyChunkItem[] }> => {
    const res = await apiClient.get('/policies/search', {
      params: {
        ...(q ? { q } : {}),
        ...(category ? { category } : {}),
      },
    });
    return res.data;
  },

  create: async (payload: {
    title: string;
    content: string;
    category?: string;
    sourceDocument?: string;
  }): Promise<{ success: boolean; data: PolicyChunkItem }> => {
    const res = await apiClient.post('/policies', payload);
    return res.data;
  },

  uploadFile: async (formData: FormData, onProgress?: (percent: number) => void): Promise<{ success: boolean; message: string; data: PolicyChunkItem }> => {
    const res = await apiClient.post('/policies/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    });
    return res.data;
  },

  update: async (
    id: string,
    payload: { title?: string; content?: string; category?: string; sourceDocument?: string }
  ): Promise<{ success: boolean; data: PolicyChunkItem }> => {
    const res = await apiClient.patch(`/policies/${id}`, payload);
    return res.data;
  },

  remove: async (id: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.delete(`/policies/${id}`);
    return res.data;
  },
};

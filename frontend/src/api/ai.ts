/**
 * [Tầng gọi API] Hàm gọi API trò chuyện với Trợ lý HR AI nội bộ.
 * @author nat
 */
import { apiClient } from './client';

export interface ChatApiResponseData {
  success: boolean;
  type: 'template';
  tool: string;
  usedModel: string;
  latencyMs: number;
  markdown: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  tool?: string;
  usedModel?: string;
  latencyMs?: number;
  isError?: boolean;
  attachment?: {
    name: string;
    size?: number;
    type?: string;
  };
}

// [nat] Gửi trò chuyện AI tin nhắn (sendChatMessage)
export const sendChatMessage = async (
  message: string,
  model?: string,
  history: string[] = []
): Promise<ChatApiResponseData> => {
  const response = await apiClient.post<{ success: boolean; data: ChatApiResponseData }>(
    '/ai/chat',
    { message, model, history }
  );
  return response.data.data;
};

// [nat] Xử lý analyze document api (analyzeDocumentApi)
export const analyzeDocumentApi = async (
  data: FormData | { content: string; fileName?: string; question?: string; externalProcessingConsent?: boolean }
): Promise<any> => {
  const isFormData = data instanceof FormData;
  const response = await apiClient.post<{ success: boolean; data: any }>(
    '/ai/analyze-document',
    data,
    isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
  return response.data.data;
};


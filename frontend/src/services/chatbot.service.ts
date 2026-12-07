import { api } from '@/lib/axios';
import type { Job } from '@/types';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  mode?: string;
  reply: string;
  filters?: Record<string, unknown>;
  jobs: Job[];
}

export const chatbotService = {
  chat: (message: string, history: ChatTurn[] = [], lang?: 'VI' | 'EN') =>
    api
      .post<ChatResponse>('/chatbot/chat', { message, history, lang }, { timeout: 35000 })
      .then((res) => res.data),

  getHistory: () =>
    api
      .get<{ items: Array<{ role: 'user' | 'assistant'; content: string; jobs?: Job[] }> }>(
        '/chatbot/history',
      )
      .then((res) => res.data),

  clearHistory: () => api.delete<{ cleared: boolean }>('/chatbot/history').then((res) => res.data),
};

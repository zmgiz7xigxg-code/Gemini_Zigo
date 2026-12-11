export interface GroundingSource {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  sources?: GroundingSource[];
  usedSearch?: boolean;
  thinkingMode?: 'fast' | 'deep';
  studioMode?: StudioMode;
  estimatedTokens?: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface WalletSettings {
  vodafoneNumber: string;
  ownerName: string;
  ratePerSessionEgp: number;
  monetizationModel: 'subscription' | 'pay-per-session' | 'ads';
}

export interface UsageLedgerEntry {
  id: string;
  conversationTitle: string;
  createdAt: string;
  usedSearch: boolean;
  estimatedTokens: number;
  estimatedCreditEgp: number;
}

export interface LocalProfile {
  name: string;
  email: string;
}

export type ActiveView = 'chat' | 'wallet';
export type ThinkingMode = 'fast' | 'deep';
export type StudioMode = 'chat' | 'code' | 'game';
export type UILanguageCode = 'ar' | 'en' | 'fr' | 'es' | 'de' | 'tr' | 'zh' | 'hi';

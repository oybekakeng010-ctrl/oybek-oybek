export type UserRole = 'investigator' | 'citizen';

export type BotLanguage = 'uz' | 'ru' | 'kaa';

export type UrgencyLevel = 'low' | 'medium' | 'high' | 'critical';

export type IncidentStatus = 'new' | 'analyzing' | 'reviewed' | 'responded';

export interface AuthUser {
  id: string;
  role: UserRole;
  login: string;
  fullName: string;
  titleOrPhone: string;
  createdAt: string;
}

export interface AIAnalysisResult {
  videoSummary: string;
  applicantProfile: string;
  applicationPurpose: string;
  visualDetails: string;
  potentialOffense: string;
  legalLiability: string;
  urgencyLevel: UrgencyLevel;
  citedArticles: string[];
  disclaimer: string;
  analyzedAt: string;
  modelName: string;
}

export interface InvestigatorReply {
  id: string;
  investigatorName: string;
  message: string;
  sentAt: string;
  deliveredToTelegram: boolean;
  telegramStatusNote?: string;
}

export interface IncidentLocation {
  regionId: string;
  regionName: string;
  districtName: string;
  mfyName: string;
  lat: number;
  lng: number;
  accuracyMeters?: number;
  permissionGranted: boolean;
}

export interface IncidentReport {
  id: string;
  caseNumber: string;
  source: 'telegram_bot' | 'web_portal';
  citizenUserId?: string;
  telegramChatId?: number;
  telegramUsername?: string;
  applicantName: string;
  phoneNumber: string;
  language: BotLanguage;
  purpose: string;
  description: string;
  location: IncidentLocation;
  videoFilename?: string;
  videoMimeType?: string;
  isCircularVideo: boolean;
  status: IncidentStatus;
  aiAnalysis: AIAnalysisResult | null;
  aiError?: string;
  replies: InvestigatorReply[];
  createdAt: string;
  updatedAt: string;
}

export interface LegalDocument {
  id: string;
  title: string;
  codeType: 'Konstitutsiya' | 'Jinoyat kodeksi' | 'MJtK' | 'Fuqarolik kodeksi' | 'Boshqa adabiyot';
  articleRef: string;
  content: string;
  keywords: string[];
  addedBy: string;
  createdAt: string;
}

export interface BotStatusInfo {
  configured: boolean;
  pollingActive: boolean;
  botUsername: string | null;
  activeSessionsCount: number;
  lastError: string | null;
}

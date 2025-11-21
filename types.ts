
export enum View {
  LOGIN = 'LOGIN',
  REGISTER = 'REGISTER',
  VERIFY = 'VERIFY',
  DASHBOARD = 'DASHBOARD',
}

export enum DashboardTab {
  CHAT = 'CHAT',
  CALENDAR = 'CALENDAR',
  PROFILE = 'PROFILE',
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  liked?: boolean; // for feedback
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: number;
  messages: Message[];
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  timezone: string;
  avatarUrl?: string;
  botAvatarUrl?: string; // New field for Custom AI Avatar
  linkedIn?: string;
  github?: string;
  portfolio?: string;
  sessions?: ChatSession[]; // History of cleared chats
  contextData?: string; // Persisted RAG context
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO string
  end: string;   // ISO string
  attendees: string[];
  description?: string;
}

export interface AppSettings {
  persona: 'Professional' | 'Casual';
  contextData: string; // Simulates the RAG context (Resume text, etc)
  ttsLanguage: string;
  language: string; // 'en-US', 'ta-IN', 'ml-IN', 'hi-IN'
  resumeUrl?: string; // Added to track the uploaded file URL
}

export interface ChatRef {
  resetSession: () => void;
}

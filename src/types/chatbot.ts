/**
 * Types for THE ALERTER Offline Conversational Chatbot Engine
 */

import { Language } from './disaster';

export type ChatbotDisasterCategory =
  | 'floods'
  | 'cyclones'
  | 'heavy_rainfall'
  | 'landslides'
  | 'heatwaves'
  | 'cold_waves'
  | 'drought'
  | 'wildfires'
  | 'earthquakes'
  | 'tsunamis'
  | 'lightning'
  | 'chemical_emergencies'
  | 'preparedness'
  | 'first_aid'
  | 'evacuation'
  | 'emergency_kits'
  | 'safe_water'
  | 'shelters'
  | 'missing_persons'
  | 'recovery'
  | 'helplines';

export interface ChatbotFollowUp {
  label: string;
  query: string;
}

export interface ChatbotQAPair {
  id: string;
  category: ChatbotDisasterCategory;
  intent: string;
  questions: Record<Language, string>;
  keywords: Record<Language, string[]>;
  synonyms: Record<Language, string[]>;
  answers: Record<Language, string>;
  actionSteps?: Record<Language, string[]>;
  criticalNotice?: Record<Language, string>;
  followUps?: Record<Language, ChatbotFollowUp[]>;
  emergencyHelplines?: string[];
}

/**
 * Flat per-language knowledge base record (1,000 records = 250 topics x 4 languages)
 * Stored identically in Android SQLite (`disaster_knowledge_base.json`) and Web IndexedDB.
 */
export interface KnowledgeBaseRecord {
  recordId: string;
  topicId: string;
  category: ChatbotDisasterCategory;
  intent: string;
  language: Language;
  question: string;
  alternatePhrasings: string[];
  keywords: string[];
  answer: string;
  actionSteps: string[];
  criticalNotice?: string;
  emergencyHelplines: string[];
  source: string;
  isOfficialAlert: false;
}

export interface ChatbotFeedbackRecord {
  messageId: string;
  recordId?: string;
  query: string;
  language: Language;
  helpful: boolean;
  timestamp: string;
}

export interface ChatbotMatchResult {
  matched: boolean;
  qaPair?: ChatbotQAPair;
  matchedRecordId?: string;
  confidence: 'high' | 'moderate' | 'fallback';
  score: number;
  responseText: string;
  actionSteps?: string[];
  criticalNotice?: string;
  followUps?: ChatbotFollowUp[];
  helplineShortcuts?: string[];
  languageUsed: Language;
  storageSource?: 'android_sqlite' | 'indexeddb' | 'bundled_json';
  fallbackReason?: string;
}

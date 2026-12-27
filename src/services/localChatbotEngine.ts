/**
 * THE ALERTER - Offline-First Multilingual Disaster Chatbot Engine
 *
 * Searches the local 1,000-record multilingual disaster knowledge base FIRST
 * (Android SQLite FTS4 via AlerterNative bridge when running inside the APK,
 * or IndexedDB + in-memory TF-IDF / character-trigram semantic index on web).
 *
 * Zero internet calls are made for questions answered locally.
 * Guarantees strict language fidelity across English (en), Telugu (te), Tamil (ta), and Hindi (hi).
 */

import {
  ChatbotDisasterCategory,
  ChatbotFeedbackRecord,
  ChatbotFollowUp,
  ChatbotMatchResult,
  ChatbotQAPair,
  KnowledgeBaseRecord
} from '../types/chatbot';
import { Language } from '../types/disaster';
import {
  ALL_CHATBOT_QA,
  CHATBOT_CATEGORIES,
  buildFlatKnowledgeBaseRecords
} from '../data/chatbot';
import { indexedDbService } from './indexedDbService';

export interface KnowledgeBaseRuntimeStats {
  totalRecords: number;
  countsByLanguage: Record<Language, number>;
  categoryCount: number;
  storageEngine: 'Android SQLite' | 'Local IndexedDB' | 'Bundled Offline Store';
  ready: boolean;
}

interface AndroidNativeKnowledgeBridge {
  queryDisasterKnowledge?: (query: string, lang: string, category: string) => string;
  getKnowledgeBaseStats?: () => string;
  recordChatbotFeedback?: (
    messageId: string,
    recordId: string,
    queryText: string,
    language: string,
    helpful: boolean
  ) => boolean;
  dialEmergencyNumber?: (number: string) => boolean;
}

const getNativeBridge = (): AndroidNativeKnowledgeBridge | null => {
  if (typeof window === 'undefined') return null;
  const nativeObj = (window as unknown as { AlerterNative?: AndroidNativeKnowledgeBridge }).AlerterNative;
  return nativeObj || null;
};

// Stop-words across all 4 supported languages
const STOP_WORDS = new Set([
  // English
  'what', 'should', 'do', 'does', 'did', 'how', 'can', 'could', 'would', 'will',
  'is', 'are', 'was', 'were', 'be', 'the', 'a', 'an', 'i', 'we', 'you', 'my', 'me',
  'our', 'to', 'for', 'in', 'on', 'at', 'by', 'from', 'of', 'with', 'and', 'or',
  'if', 'when', 'where', 'why', 'who', 'during', 'after', 'before', 'about', 'tell',
  'please', 'help', 'safe', 'safety', 'disaster',
  // Telugu
  'ఏమిటి', 'చేయాలి', 'ఉండాలి', 'ఏది', 'ఎలా', 'ఎప్పుడు', 'కోసం', 'నుండి', 'నా', 'నేను',
  'లో', 'మరియు', 'యొక్క', 'సమయంలో', 'తర్వాత', 'ముందు', 'ఏమి',
  // Tamil
  'என்ன', 'செய்ய', 'வேண்டும்', 'இருக்க', 'எவ்வாறு', 'எப்போது', 'நான்', 'எனது',
  'ஒரு', 'மற்றும்', 'போது', 'பிறகு', 'முன்',
  // Hindi
  'क्या', 'करें', 'चाहिए', 'होना', 'कैसे', 'कब', 'मुझे', 'से', 'में', 'का', 'की', 'के',
  'और', 'पर', 'होता', 'दौरान', 'बाद', 'पहले', 'है', 'हैं', 'को'
]);

// Romanized Indian disaster terms & English paraphrase expansions for resilient offline semantic matching
const SYNONYM_EXPANSION: Record<string, string[]> = {
  // Romanized Telugu / Tamil / Hindi
  varada: ['flood', 'floodwater'],
  varadalu: ['flood', 'floodwater'],
  baadh: ['flood', 'floodwater'],
  badh: ['flood', 'floodwater'],
  vellam: ['flood', 'floodwater'],
  toofan: ['cyclone', 'storm'],
  tufan: ['cyclone', 'storm'],
  tufanu: ['cyclone', 'storm'],
  puyal: ['cyclone', 'storm'],
  bhukamp: ['earthquake', 'tremor'],
  bhukampam: ['earthquake', 'tremor'],
  nilanadukkam: ['earthquake', 'tremor'],
  bhooskhalan: ['landslide', 'mudslide'],
  aag: ['fire', 'wildfire'],
  thee: ['fire', 'wildfire'],
  mantalu: ['fire', 'wildfire'],
  bijli: ['lightning', 'thunder'],
  pidugu: ['lightning', 'thunder'],
  minnal: ['lightning', 'thunder'],
  loo: ['heatwave', 'heatstroke'],
  garmi: ['heatwave', 'sunstroke'],
  vadagali: ['heatwave', 'sunstroke'],
  sheetlahar: ['cold', 'wave', 'winter'],
  thand: ['cold', 'wave', 'hypothermia'],
  chali: ['cold', 'wave'],
  kulir: ['cold', 'wave'],
  sukha: ['drought', 'water', 'scarcity'],
  karuvu: ['drought', 'water', 'scarcity'],
  varatchi: ['drought', 'water', 'scarcity'],
  paani: ['water', 'drinking', 'boil'],
  neeru: ['water', 'drinking', 'boil'],
  thanneer: ['water', 'drinking', 'boil'],
  shivir: ['shelter', 'relief', 'camp'],
  saamp: ['snakebite', 'snake'],
  paamu: ['snakebite', 'snake'],
  pambu: ['snakebite', 'snake'],
  lapata: ['missing', 'person', 'lost'],
  // English colloquial synonyms
  quake: ['earthquake', 'tremor', 'shaking'],
  tremor: ['earthquake', 'aftershock'],
  typhoon: ['cyclone', 'storm'],
  hurricane: ['cyclone', 'storm'],
  mudslide: ['landslide', 'slope'],
  sunstroke: ['heatwave', 'heatstroke'],
  freezing: ['cold', 'wave', 'hypothermia', 'frostbite'],
  famine: ['drought', 'crop', 'scarcity'],
  toxic: ['chemical', 'gas', 'leak'],
  fumes: ['chemical', 'gas', 'smoke'],
  gobag: ['emergency', 'kit', 'survival'],
  bag: ['kit', 'evacuation'],
  camp: ['shelter', 'relief'],
  refuge: ['shelter', 'relief'],
  lost: ['missing', 'separated'],
  kid: ['child', 'infant'],
  baby: ['infant', 'child'],
  senior: ['elderly', 'aged'],
  grandparents: ['elderly', 'senior'],
  purify: ['boil', 'chlorine', 'water', 'safe'],
  clean: ['purify', 'disinfect', 'sanitize'],
  ambulance: ['108', '102', 'medical', 'helpline'],
  police: ['112', '100', 'helpline'],
  firefighter: ['101', 'fire', 'brigade'],
  number: ['helpline', '112', 'contact']
};

const CATEGORY_HINTS: Record<ChatbotDisasterCategory, string[]> = {
  floods: ['flood', 'floodwater', 'drown', 'submerged', 'waterlog', 'వరద', 'வெள்ளம்', 'बाढ़', 'जलभराव'],
  cyclones: ['cyclone', 'storm', 'hurricane', 'gale', 'landfall', 'తుఫాను', 'புயல்', 'चक्रवात', 'तूफान'],
  heavy_rainfall: ['rain', 'cloudburst', 'monsoon', 'downpour', 'వర్షం', 'క్లౌడ్', 'மழை', 'மேகவெடிப்பு', 'बारिश', 'बादल'],
  earthquakes: ['earthquake', 'quake', 'tremor', 'aftershock', 'drop cover', 'భూకంపం', 'நிலநடுக்கம்', 'भूकंप'],
  landslides: ['landslide', 'mudslide', 'slope', 'hillside', 'కొండచరియ', 'நிலச்சரிவு', 'भूस्खलन'],
  wildfires: ['fire', 'wildfire', 'forest fire', 'smoke', 'extinguisher', 'అగ్ని', 'కార్చిచ్చు', 'మంట', 'தீ', 'காட்டுத்தீ', 'आग', 'दावानल'],
  lightning: ['lightning', 'thunder', '30-30', 'damini', 'పిడుగు', 'ఉరుము', 'மின்னல்', 'இடி', 'बिजली', 'वज्रपात'],
  heatwaves: ['heatwave', 'heatstroke', 'sunstroke', 'dehydration', 'వడగాలి', 'ఎండదెబ్బ', 'வெப்ப அலை', 'लू', 'गर्मी'],
  cold_waves: ['cold wave', 'frost', 'hypothermia', 'frostbite', 'winter', 'చలిగాలి', 'చలి', 'குளிர்', 'शीतलहर', 'ठंड', 'पाला'],
  drought: ['drought', 'water scarcity', 'famine', 'crop failure', 'కరువు', 'வறட்சி', 'सूखा', 'अकाल'],
  tsunamis: ['tsunami', 'receding sea', 'tidal wave', 'incois', 'సునామీ', 'சுனாமி', 'सुनामी'],
  chemical_emergencies: ['chemical', 'gas leak', 'chlorine', 'ammonia', 'toxic', 'industrial', 'రసాయన', 'గ్యాస్ లీక్', 'இரசாயன', 'வாயு கசிவு', 'रासायनिक', 'गैस रिसाव'],
  first_aid: ['cpr', 'bleed', 'fracture', 'snake', 'chok', 'seizure', 'burn', 'first aid', 'electric shock', 'scorpion', 'ప్రథమ చికిత్స', 'సిపిఆర్', 'పాము', 'முதலுதவி', 'சிபிஆர்', 'प्राथमिक चिकित्सा', 'सीपीआर'],
  preparedness: ['prepare', 'preparedness', 'family plan', 'mock drill', 'generator', 'pre-monsoon', 'సన్నద్ధత', 'ప్రణాళిక', 'தயார்நிலை', 'तैयारी', 'योजना'],
  evacuation: ['evacuate', 'evacuation', 'lift', 'elevator', 'stair', 'high-rise', 'తరలింపు', 'ఖాళీ', 'வெளியேற்றம்', 'निकासी', 'खाली'],
  emergency_kits: ['kit', 'go-bag', 'go bag', 'survival bag', 'supplies', 'pack', 'కిట్', 'పెட்டி', 'किट', 'बैग'],
  safe_water: ['boil water', 'purify', 'chlorine tablet', 'sodis', 'ors', 'drinking water', 'well', 'తాగునీరు', 'మరిగించ', 'குடிநீர்', 'கொதிக்க', 'पेयजल', 'पानी उबाल', 'क्लोरीन'],
  shelters: ['shelter', 'relief camp', 'camp', 'refuge', 'శిబిరం', 'షెల్టర్', 'முகாம்', 'தங்குமிடம்', 'शिविर', 'आश्रय', 'शेल्टर'],
  missing_persons: ['missing', 'lost child', 'reunify', 'trapped', 'rubble', 'whistle', 'తప్పిపోయిన', 'காணாமல்', 'लापता', 'गुमशुदा', 'मलबे'],
  recovery: ['recovery', 'cleanup', 'mold', 'inspect home', 'insurance', 'lost document', 'dengue', 'scam', 'పునరుద్ధరణ', 'మరమ్మత్తు', 'மீட்பு', 'पुनर्वास', 'मरम्मत', 'सफाई'],
  helplines: ['112', '108', '102', '101', '100', '1070', '1077', '1098', '181', '1906', '1912', '1554', '139', '1033', '14416', 'helpline', 'హెల్ప్', 'உதவி எண்', 'हेल्पलाइन']
};

// Detects requests explicitly asking for live real-time weather/alerts that must NOT be fabricated
const LIVE_WEATHER_OR_ALERT_PATTERNS = [
  /\b(current|live|today'?s?|tomorrow'?s?|right now|forecast)\s+(temperature|weather|rain|alert|warning)\b/i,
  /\bwill it rain (today|tomorrow|now)\b/i,
  /\bwhat is the temperature (now|today)\b/i
];

interface IndexedRecord {
  record: KnowledgeBaseRecord;
  topic: ChatbotQAPair;
  questionLower: string;
  tokens: string[];
  trigrams: string[];
  tokenNorm: number;
  trigramNorm: number;
  tokenWeights: Map<string, number>;
  trigramWeights: Map<string, number>;
}

export class LocalChatbotEngine {
  private qaDatabase: ChatbotQAPair[];
  private flatRecords: KnowledgeBaseRecord[];
  private topicById: Map<string, ChatbotQAPair>;
  private recordByTopicLang: Map<string, KnowledgeBaseRecord>;
  private indexedRecords: IndexedRecord[] = [];
  private tokenIdf: Map<string, number> = new Map();
  private trigramIdf: Map<string, number> = new Map();
  private hydrationPromise: Promise<KnowledgeBaseRuntimeStats> | null = null;
  private storageEngine: KnowledgeBaseRuntimeStats['storageEngine'] = 'Bundled Offline Store';

  constructor(customQA?: ChatbotQAPair[]) {
    this.qaDatabase = customQA || ALL_CHATBOT_QA;
    this.flatRecords = buildFlatKnowledgeBaseRecords(this.qaDatabase);
    this.topicById = new Map(this.qaDatabase.map((t) => [t.id, t]));
    this.recordByTopicLang = new Map(
      this.flatRecords.map((r) => [`${r.topicId}::${r.language}`, r])
    );
    this.buildSemanticIndex();
  }

  /**
   * Hydrates the 1,000-record dataset into IndexedDB (Web) or checks SQLite (Android APK).
   * Safe to call multiple times; never makes an external internet call.
   */
  public async ensureLocalDatabaseReady(): Promise<KnowledgeBaseRuntimeStats> {
    if (this.hydrationPromise) return this.hydrationPromise;

    this.hydrationPromise = (async () => {
      const nativeBridge = getNativeBridge();
      if (nativeBridge?.getKnowledgeBaseStats) {
        try {
          const raw = nativeBridge.getKnowledgeBaseStats();
          const parsed = JSON.parse(raw);
          if (parsed && parsed.ready && parsed.totalRecords >= 1000) {
            this.storageEngine = 'Android SQLite';
            return {
              totalRecords: parsed.totalRecords,
              countsByLanguage: {
                en: parsed.countsByLanguage?.en || 250,
                te: parsed.countsByLanguage?.te || 250,
                ta: parsed.countsByLanguage?.ta || 250,
                hi: parsed.countsByLanguage?.hi || 250
              },
              categoryCount: parsed.categoryCount || CHATBOT_CATEGORIES.length,
              storageEngine: 'Android SQLite',
              ready: true
            };
          }
        } catch {
          // Fall through to IndexedDB hydration
        }
      }

      const importedCount = await indexedDbService.importKnowledgeRecords(this.flatRecords);
      if (importedCount >= this.flatRecords.length) {
        this.storageEngine = 'Local IndexedDB';
      } else {
        this.storageEngine = 'Bundled Offline Store';
      }

      return this.getRuntimeStats();
    })();

    return this.hydrationPromise;
  }

  public getRuntimeStats(): KnowledgeBaseRuntimeStats {
    const countsByLanguage: Record<Language, number> = { en: 0, te: 0, ta: 0, hi: 0 };
    const categories = new Set<string>();
    for (const r of this.flatRecords) {
      countsByLanguage[r.language] = (countsByLanguage[r.language] || 0) + 1;
      categories.add(r.category);
    }
    return {
      totalRecords: this.flatRecords.length,
      countsByLanguage,
      categoryCount: categories.size,
      storageEngine: this.storageEngine,
      ready: this.flatRecords.length > 0
    };
  }

  public getAllFlatRecords(): KnowledgeBaseRecord[] {
    return this.flatRecords;
  }

  /**
   * Detects script/language of user input.
   * Honors script when user writes in Telugu/Tamil/Hindi; otherwise uses the app's selected language.
   */
  public detectLanguage(text: string, fallbackLang: Language = 'en'): Language {
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
    if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    return fallbackLang;
  }

  /**
   * Strictly offline-first query resolution across all 1,000 multilingual records.
   */
  public async answerQuestion(
    rawQuery: string,
    userLang: Language = 'en',
    activeCategory?: ChatbotDisasterCategory
  ): Promise<ChatbotMatchResult> {
    const cleanQuery = rawQuery.trim();
    if (!cleanQuery) {
      return this.buildFallbackResult(userLang, 'empty_query');
    }

    const effectiveLang = this.detectLanguage(cleanQuery, userLang);

    // Guardrail: never invent live weather readings or live official disaster alerts
    if (LIVE_WEATHER_OR_ALERT_PATTERNS.some((rx) => rx.test(cleanQuery))) {
      return this.buildLiveDataGuardrailResult(effectiveLang);
    }

    // 1. Prefer native Android SQLite FTS4 engine when running inside the Android APK
    const nativeBridge = getNativeBridge();
    if (nativeBridge?.queryDisasterKnowledge) {
      try {
        const rawJson = nativeBridge.queryDisasterKnowledge(
          cleanQuery,
          effectiveLang,
          activeCategory || ''
        );
        const parsed = JSON.parse(rawJson);
        if (parsed && parsed.matched && parsed.responseText) {
          const matchedTopic = parsed.topicId ? this.topicById.get(parsed.topicId) : undefined;
          const followUps = matchedTopic
            ? this.buildFollowUps(matchedTopic, (parsed.languageUsed as Language) || effectiveLang)
            : [];
          return {
            matched: true,
            qaPair: matchedTopic,
            matchedRecordId: parsed.matchedRecordId,
            confidence: parsed.confidence === 'high' ? 'high' : 'moderate',
            score: Number(parsed.score) || 50,
            responseText: parsed.responseText,
            actionSteps: Array.isArray(parsed.actionSteps) && parsed.actionSteps.length > 0 ? parsed.actionSteps : undefined,
            criticalNotice: parsed.criticalNotice || undefined,
            followUps,
            helplineShortcuts: Array.isArray(parsed.helplineShortcuts) && parsed.helplineShortcuts.length > 0
              ? parsed.helplineShortcuts
              : ['112'],
            languageUsed: (parsed.languageUsed as Language) || effectiveLang,
            storageSource: 'android_sqlite'
          };
        }
      } catch (err) {
        console.warn('[LocalChatbotEngine] Native SQLite query fallback to local index:', err);
      }
    }

    // 2. Local offline TF-IDF + character-trigram semantic + keyword + intent search
    const normalizedRaw = cleanQuery.normalize('NFC').toLowerCase();
    const expandedQuery = this.expandQueryWithSynonyms(normalizedRaw);
    const qTokens = this.tokenize(expandedQuery);
    const qTrigrams = this.charTrigrams(normalizedRaw);
    const hintedCategories = this.detectHintedCategories(expandedQuery);

    const qTokenVec = this.buildWeightedVector(qTokens, this.tokenIdf);
    const qTrigramVec = this.buildWeightedVector(qTrigrams, this.trigramIdf);

    const isLatinInput = /[a-z]/i.test(cleanQuery);

    let bestItem: IndexedRecord | null = null;
    let bestScore = 0;
    let bestHadStrongSignal = false;

    for (const item of this.indexedRecords) {
      const rec = item.record;
      // Search records in the target language; also search English index when user writes Latin/Romanized text in TE/TA/HI mode
      const langEligible =
        rec.language === effectiveLang || (isLatinInput && effectiveLang !== 'en' && rec.language === 'en');
      if (!langEligible) continue;

      let score = 0;
      let keywordHits = 0;
      let exactOrAltHit = false;

      // A. Exact or substring question match
      if (normalizedRaw === item.questionLower) {
        score += 120;
        exactOrAltHit = true;
      } else if (
        normalizedRaw.includes(item.questionLower) ||
        (normalizedRaw.length >= 10 && item.questionLower.includes(normalizedRaw))
      ) {
        score += 85;
        exactOrAltHit = true;
      }

      // B. Alternate phrasings / synonyms match
      for (const alt of rec.alternatePhrasings) {
        const altL = alt.normalize('NFC').toLowerCase();
        if (altL.length >= 2 && (normalizedRaw.includes(altL) || altL.includes(normalizedRaw))) {
          score += 42;
          exactOrAltHit = true;
          break;
        }
      }

      // C. Keyword matching (reward longer multi-word keyword phrases higher)
      for (const kw of rec.keywords) {
        const kwL = kw.normalize('NFC').toLowerCase();
        if (kwL.length < 2) continue;
        if (normalizedRaw === kwL) {
          score += 60;
          keywordHits += 2;
        } else if (normalizedRaw.includes(kwL) || expandedQuery.includes(kwL)) {
          keywordHits += kwL.includes(' ') ? 1.5 : 1;
        }
      }
      if (keywordHits > 0) {
        score += Math.min(58, keywordHits * 20);
      }

      // D. Intent token match
      const intentWords = rec.intent
        .toLowerCase()
        .split('_')
        .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
      let intentHits = 0;
      for (const iw of intentWords) {
        if (expandedQuery.includes(iw)) intentHits++;
      }
      if (intentHits > 0) {
        score += Math.min(28, intentHits * 12);
      }

      // E. Category alignment bonus
      const categoryHinted = hintedCategories.has(rec.category);
      if (categoryHinted) {
        score += 14;
      }
      if (activeCategory && rec.category === activeCategory) {
        score += 12;
      }

      // F. Offline semantic TF-IDF token cosine similarity
      const tokenSim = this.cosineSim(qTokenVec.vec, qTokenVec.norm, item.tokenWeights, item.tokenNorm);
      score += tokenSim * 65;

      // G. Character 3-gram similarity (robust to Telugu/Tamil/Hindi inflections & typos)
      const trigramSim = this.cosineSim(
        qTrigramVec.vec,
        qTrigramVec.norm,
        item.trigramWeights,
        item.trigramNorm
      );
      score += trigramSim * 45;

      // Slight preference for direct target-language match over cross-language bridge
      if (rec.language === effectiveLang) {
        score += 3;
      }

      const hasStrongSignal =
        exactOrAltHit ||
        keywordHits >= 1 ||
        intentHits >= 1 ||
        categoryHinted ||
        tokenSim >= 0.24 ||
        trigramSim >= 0.36;

      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
        bestHadStrongSignal = hasStrongSignal;
      }
    }

    const CONFIDENCE_THRESHOLD = 30;
    if (!bestItem || !bestHadStrongSignal || bestScore < CONFIDENCE_THRESHOLD) {
      return this.buildFallbackResult(effectiveLang, 'no_high_confidence_match');
    }

    // STRICT MULTILINGUAL GUARANTEE:
    // If matched via an English/Romanized bridge while user's language is te/ta/hi,
    // look up the exact translated record for the SAME topicId in effectiveLang!
    const targetRecord =
      bestItem.record.language === effectiveLang
        ? bestItem.record
        : this.recordByTopicLang.get(`${bestItem.record.topicId}::${effectiveLang}`) || bestItem.record;

    const topic = this.topicById.get(targetRecord.topicId) || bestItem.topic;
    const finalLang = targetRecord.language;
    const followUps = this.buildFollowUps(topic, finalLang);

    return {
      matched: true,
      qaPair: topic,
      matchedRecordId: targetRecord.recordId,
      confidence: bestScore >= 52 ? 'high' : 'moderate',
      score: Math.round(bestScore * 10) / 10,
      responseText: targetRecord.answer,
      actionSteps: targetRecord.actionSteps.length > 0 ? targetRecord.actionSteps : undefined,
      criticalNotice: targetRecord.criticalNotice,
      followUps,
      helplineShortcuts: targetRecord.emergencyHelplines.length > 0 ? targetRecord.emergencyHelplines : ['112'],
      languageUsed: finalLang,
      storageSource: this.storageEngine === 'Local IndexedDB' ? 'indexeddb' : 'bundled_json'
    };
  }

  /**
   * Persists Helpful / Not Helpful user feedback locally (Android SQLite + IndexedDB).
   */
  public async recordFeedback(
    messageId: string,
    recordId: string | undefined,
    query: string,
    language: Language,
    helpful: boolean
  ): Promise<void> {
    const entry: ChatbotFeedbackRecord = {
      messageId,
      recordId,
      query,
      language,
      helpful,
      timestamp: new Date().toISOString()
    };

    const nativeBridge = getNativeBridge();
    if (nativeBridge?.recordChatbotFeedback) {
      try {
        nativeBridge.recordChatbotFeedback(
          messageId,
          recordId || '',
          query,
          language,
          helpful
        );
      } catch {
        // Continue to IndexedDB persistence
      }
    }

    await indexedDbService.saveChatbotFeedback(entry);
  }

  /**
   * Opens the phone dialer safely for India's 112 or other verified helplines.
   */
  public dialEmergencyHelpline(number: string): void {
    const sanitized = number.replace(/[^\d+]/g, '');
    if (!sanitized) return;
    const nativeBridge = getNativeBridge();
    if (nativeBridge?.dialEmergencyNumber) {
      const handled = nativeBridge.dialEmergencyNumber(sanitized);
      if (handled) return;
    }
    if (typeof window !== 'undefined') {
      window.location.href = `tel:${sanitized}`;
    }
  }

  public getQuestionsByCategory(category: ChatbotDisasterCategory): ChatbotQAPair[] {
    return this.qaDatabase.filter((qa) => qa.category === category);
  }

  private buildFollowUps(topic: ChatbotQAPair, lang: Language): ChatbotFollowUp[] {
    if (topic.followUps && topic.followUps[lang] && topic.followUps[lang].length > 0) {
      return topic.followUps[lang];
    }
    return this.qaDatabase
      .filter((q) => q.category === topic.category && q.id !== topic.id)
      .slice(0, 3)
      .map((sib) => ({
        label: sib.questions[lang] || sib.questions.en,
        query: sib.questions[lang] || sib.questions.en
      }));
  }

  private buildSemanticIndex(): void {
    const docCount = this.flatRecords.length;
    const tokenDf = new Map<string, number>();
    const trigramDf = new Map<string, number>();

    const rawDocs = this.flatRecords.map((rec) => {
      const combined = `${rec.question} ${rec.alternatePhrasings.join(' ')} ${rec.keywords.join(' ')} ${rec.category.replace(/_/g, ' ')} ${rec.intent.replace(/_/g, ' ')}`;
      const tokens = this.tokenize(combined);
      const trigrams = this.charTrigrams(`${rec.question} ${rec.keywords.join(' ')} ${rec.alternatePhrasings.join(' ')}`);

      for (const tok of new Set(tokens)) {
        tokenDf.set(tok, (tokenDf.get(tok) || 0) + 1);
      }
      for (const tri of new Set(trigrams)) {
        trigramDf.set(tri, (trigramDf.get(tri) || 0) + 1);
      }
      return { rec, tokens, trigrams };
    });

    this.tokenIdf = new Map();
    for (const [tok, df] of tokenDf.entries()) {
      this.tokenIdf.set(tok, Math.log((docCount + 1) / (df + 1)) + 1);
    }
    this.trigramIdf = new Map();
    for (const [tri, df] of trigramDf.entries()) {
      this.trigramIdf.set(tri, Math.log((docCount + 1) / (df + 1)) + 1);
    }

    this.indexedRecords = rawDocs.map(({ rec, tokens, trigrams }) => {
      const tVec = this.buildWeightedVector(tokens, this.tokenIdf);
      const gVec = this.buildWeightedVector(trigrams, this.trigramIdf);
      return {
        record: rec,
        topic: this.topicById.get(rec.topicId)!,
        questionLower: rec.question.normalize('NFC').toLowerCase(),
        tokens,
        trigrams,
        tokenWeights: tVec.vec,
        tokenNorm: tVec.norm,
        trigramWeights: gVec.vec,
        trigramNorm: gVec.norm
      };
    });
  }

  private expandQueryWithSynonyms(lowerText: string): string {
    const rawTokens = lowerText.split(/[^\p{L}\p{N}]+/gu).filter(Boolean);
    const extras: string[] = [];
    for (const tok of rawTokens) {
      const mapped = SYNONYM_EXPANSION[tok];
      if (mapped) extras.push(...mapped);
    }
    return extras.length > 0 ? `${lowerText} ${extras.join(' ')}` : lowerText;
  }

  private detectHintedCategories(expandedLower: string): Set<ChatbotDisasterCategory> {
    const hits = new Set<ChatbotDisasterCategory>();
    for (const [cat, hints] of Object.entries(CATEGORY_HINTS) as [ChatbotDisasterCategory, string[]][]) {
      if (hints.some((h) => expandedLower.includes(h))) {
        hits.add(cat);
      }
    }
    return hits;
  }

  private tokenize(text: string): string[] {
    return text
      .normalize('NFC')
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/gu)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  }

  private charTrigrams(text: string): string[] {
    const clean = text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
    if (clean.length < 3) return clean ? [clean] : [];
    const out: string[] = [];
    for (let i = 0; i <= clean.length - 3; i++) {
      const tri = clean.slice(i, i + 3);
      if (tri.trim().length >= 2) out.push(tri);
    }
    return out;
  }

  private buildWeightedVector(
    items: string[],
    idfMap: Map<string, number>
  ): { vec: Map<string, number>; norm: number } {
    const vec = new Map<string, number>();
    for (const item of items) {
      const w = idfMap.get(item) ?? 1;
      vec.set(item, (vec.get(item) || 0) + w);
    }
    let sumSq = 0;
    for (const v of vec.values()) sumSq += v * v;
    return { vec, norm: Math.sqrt(sumSq) };
  }

  private cosineSim(
    a: Map<string, number>,
    normA: number,
    b: Map<string, number>,
    normB: number
  ): number {
    if (normA === 0 || normB === 0) return 0;
    let dot = 0;
    const [small, large] = a.size <= b.size ? [a, b] : [b, a];
    for (const [k, v] of small.entries()) {
      const lv = large.get(k);
      if (lv !== undefined) dot += v * lv;
    }
    return dot / (normA * normB);
  }

  private buildLiveDataGuardrailResult(lang: Language): ChatbotMatchResult {
    const messages: Record<Language, string> = {
      en: 'This offline Disaster Assistant provides general safety instructions and cannot invent live weather readings or official disaster warnings. Please check the Home screen for live weather or the Disaster Alerts tab for verified official IMD/NDMA bulletins. In an active emergency, call 112 immediately.',
      te: 'ఈ ఆఫ్‌లైన్ విపత్తు సహాయకుడు సాధారణ భద్రతా సూచనలను మాత్రమే అందిస్తుంది—లైవ్ వాతావరణం లేదా అధికారిక విపత్తు హెచ్చరికలను సృష్టించదు. ధృవీకరించబడిన హెచ్చరికల కోసం "విపత్తు హెచ్చరికలు" ట్యాబ్ లేదా హోమ్ స్క్రీన్ చూడండి. తక్షణ అత్యవసరంలో 112కు కాల్ చేయండి.',
      ta: 'இந்த ஆஃப்லைன் பேரிடர் உதவியாளர் பொதுவான பாதுகாப்பு வழிமுறைகளை மட்டுமே வழங்குகிறது—நேரடி வானிலை அல்லது அதிகாரப்பூர்வ எச்சரிக்கைகளை உருவாக்காது. சரிபார்க்கப்பட்ட எச்சரிக்கைகளுக்கு முகப்பு அல்லது பேரிடர் எச்சரிக்கை பகுதியைப் பார்க்கவும். உடனடி ஆபத்திற்கு 112-ஐ அழைக்கவும்.',
      hi: 'यह ऑफ़लाइन आपदा सहायक केवल सामान्य सुरक्षा निर्देश देता है—यह लाइव मौसम या आधिकारिक आपदा चेतावनी नहीं बनाता। प्रमाणित मौसम व सरकारी अलर्ट के लिए होम या आपदा चेतावनी (Disaster Alerts) टैब देखें। तत्काल आपातकाल में 112 पर कॉल करें।'
    };
    return {
      matched: false,
      confidence: 'fallback',
      score: 0,
      responseText: messages[lang] || messages.en,
      languageUsed: lang,
      fallbackReason: 'live_data_not_fabricated',
      helplineShortcuts: ['112', '1077'],
      storageSource: this.storageEngine === 'Android SQLite' ? 'android_sqlite' : 'indexeddb'
    };
  }

  private buildFallbackResult(lang: Language, reason: string): ChatbotMatchResult {
    const fallbackMessages: Record<Language, string> = {
      en: 'I could not find an exact answer for that question in the offline disaster knowledge base (1,000 verified records). Try asking about floods, cyclones, earthquakes, landslides, fire, lightning, heatwaves, cold waves, drought, tsunami, chemical leaks, first aid, emergency kits, evacuation, safe drinking water, relief shelters, missing persons, recovery, or Indian helplines. For immediate life-threatening emergencies, call 112.',
      te: 'ఈ ప్రశ్నకు ఆఫ్‌లైన్ విపత్తు విజ్ఞాన భాండాగారంలో (1,000 రికార్డులు) ఖచ్చితమైన సమాధానం దొరకలేదు. వరదలు, తుఫానులు, భూకంపాలు, కొండచరియలు, అగ్నిప్రమాదాలు, పిడుగులు, వేడి/చలిగాలులు, కరువు, సునామీ, రసాయన లీక్, ప్రథమ చికిత్స, అత్యవసర కిట్, సురక్షిత తాగునీరు, సహాయక శిబిరాలు, తప్పిపోయిన వ్యక్తులు లేదా 112 హెల్ప్‌లైన్ గురించి అడగండి.',
      ta: 'இந்தக் கேள்விக்கான துல்லியமான பதில் ஆஃப்லைன் பேரிடர் தரவுத்தளத்தில் (1,000 பதிவுகள்) இல்லை. வெள்ளம், புயல், நிலநடுக்கம், நிலச்சரிவு, தீ, மின்னல், வெப்ப/குளிர் அலை, வறட்சி, சுனாமி, இரசாயனக் கசிவு, முதலுதவி, அவசர பெட்டி, குடிநீர், நிவாரண முகாம், காணாமல் போனவர்கள் அல்லது 112 எண் குறித்து கேளுங்கள்.',
      hi: 'इस प्रश्न का सटीक उत्तर ऑफ़लाइन आपदा ज्ञान भंडार (1,000 रिकॉर्ड) में उपलब्ध नहीं है। आप बाढ़, चक्रवात, भूकंप, भूस्खलन, आग, बिजली, लू/शीतलहर, सूखा, सुनामी, रासायनिक रिसाव, प्राथमिक चिकित्सा, आपातकालीन किट, सुरक्षित पानी, राहत शिविर, लापता व्यक्ति या 112 हेल्पलाइन के बारे में पूछ सकते हैं।'
    };

    const suggestedCategoryFollowUps: ChatbotFollowUp[] = CHATBOT_CATEGORIES.slice(0, 4).map((c) => ({
      label: c.name[lang] || c.name.en,
      query: c.suggestedPrompt[lang] || c.suggestedPrompt.en
    }));

    return {
      matched: false,
      confidence: 'fallback',
      score: 0,
      responseText: fallbackMessages[lang] || fallbackMessages.en,
      languageUsed: lang,
      fallbackReason: reason,
      followUps: suggestedCategoryFollowUps,
      helplineShortcuts: ['112', '108', '1077'],
      storageSource: this.storageEngine === 'Android SQLite' ? 'android_sqlite' : 'indexeddb'
    };
  }
}

export const localChatbotEngine = new LocalChatbotEngine();

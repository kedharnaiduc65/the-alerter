import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  User,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  PhoneCall,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Waves,
  Wind,
  Activity,
  Sun,
  Snowflake,
  Droplets,
  Droplet,
  Backpack,
  HeartPulse,
  Zap,
  Mountain,
  Flame,
  Radio,
  Compass,
  CloudRain,
  Home,
  Users,
  Maximize2,
  Minimize2,
  Layers,
  ThumbsUp,
  ThumbsDown,
  Database,
  Bell
} from 'lucide-react';
import { Language, ChatMessage } from '../types/disaster';
import { ChatbotDisasterCategory } from '../types/chatbot';
import { translations } from '../i18n/translations';
import { StorageService } from '../services/storage';
import { localChatbotEngine, KnowledgeBaseRuntimeStats } from '../services/localChatbotEngine';
import { CHATBOT_CATEGORIES, SUGGESTED_QUESTIONS_BY_LANG } from '../data/chatbot';

interface AssistantScreenProps {
  currentLang: Language;
  onLanguageChange?: (lang: Language) => void;
  onNavigateToTab?: (tab: 'home' | 'alerts' | 'assistant' | 'communication' | 'profile') => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Waves,
  Wind,
  Activity,
  Sun,
  Snowflake,
  Droplets,
  Droplet,
  Backpack,
  HeartPulse,
  PhoneCall,
  Zap,
  Mountain,
  Flame,
  Radio,
  ShieldCheck,
  Compass,
  CloudRain,
  AlertTriangle,
  Home,
  Users,
  RefreshCw
};

interface AssistantUiCopy {
  offlineReady: string;
  call112: string;
  topicsLabel: string;
  topicActive: string;
  reset: string;
  ask: string;
  actionChecklist: string;
  stepsWord: string;
  dialLabel: string;
  relatedTopics: string;
  helpfulPrompt: string;
  helpfulYes: string;
  helpfulNo: string;
  feedbackSaved: string;
  searchingOffline: string;
  generalGuidanceNote: string;
  viewOfficialAlerts: string;
  clearTitle: string;
  clearBody: string;
  cancel: string;
  clearConfirm: string;
  dial112Title: string;
  dial112Body: string;
  dial112Action: string;
  verifiedLocalLabel: string;
  sidebarFooter: string;
}

const UI_COPY: Record<Language, AssistantUiCopy> = {
  en: {
    offlineReady: 'Offline KB',
    call112: 'Call 112',
    topicsLabel: 'Disaster Topics',
    topicActive: 'Topic Active',
    reset: 'Reset',
    ask: 'Ask →',
    actionChecklist: 'Immediate Safety Steps',
    stepsWord: 'Steps',
    dialLabel: 'Emergency Dial:',
    relatedTopics: 'Related Safety Questions:',
    helpfulPrompt: 'Was this helpful?',
    helpfulYes: 'Helpful',
    helpfulNo: 'Not helpful',
    feedbackSaved: 'Feedback saved locally',
    searchingOffline: 'Searching 1,000 offline disaster records...',
    generalGuidanceNote: 'General safety guidance only — not a live official alert.',
    viewOfficialAlerts: 'Official Alerts',
    clearTitle: 'Clear Conversation?',
    clearBody: 'This clears your chat history and restores the offline welcome message. The 1,000-record offline knowledge base remains intact.',
    cancel: 'Cancel',
    clearConfirm: 'Clear Chat',
    dial112Title: 'Call National Emergency 112?',
    dial112Body: 'This opens your phone dialer with India’s National Emergency Number (112) for Police, Fire, and Ambulance. THE ALERTER does not automatically contact rescue services on your behalf—you must press Call in your dialer.',
    dial112Action: 'Open Dialer (112)',
    verifiedLocalLabel: 'Offline Safety Guide',
    sidebarFooter: '1,000 Offline Records · EN / TE / TA / HI'
  },
  te: {
    offlineReady: 'ఆఫ్‌లైన్ KB',
    call112: '112 కాల్',
    topicsLabel: 'విపత్తు అంశాలు',
    topicActive: 'అంశం ఎంపికైంది',
    reset: 'రీసెట్',
    ask: 'అడగండి →',
    actionChecklist: 'తక్షణ భద్రతా చర్యలు',
    stepsWord: 'దశలు',
    dialLabel: 'అత్యవసర కాల్:',
    relatedTopics: 'సంబంధిత భద్రతా ప్రశ్నలు:',
    helpfulPrompt: 'ఇది ఉపయోగపడిందా?',
    helpfulYes: 'ఉపయోగపడింది',
    helpfulNo: 'లేదు',
    feedbackSaved: 'అభిప్రాయం సేవ్ చేయబడింది',
    searchingOffline: '1,000 ఆఫ్‌లైన్ విపత్తు రికార్డులలో వెతుకుతోంది...',
    generalGuidanceNote: 'సాధారణ భద్రతా సూచన మాత్రమే — ఇది అధికారిక లైవ్ హెచ్చరిక కాదు.',
    viewOfficialAlerts: 'అధికారిక హెచ్చరికలు',
    clearTitle: 'చాట్ చరిత్రను తొలగించాలా?',
    clearBody: 'ఇది ప్రస్తుత సంభాషణను తొలగించి ఆఫ్‌లైన్ స్వాగత సందేశాన్ని పునరుద్ధరిస్తుంది. 1,000 రికార్డుల ఆఫ్‌లైన్ డేటాబేస్ అలాగే ఉంటుంది.',
    cancel: 'రద్దు',
    clearConfirm: 'తొలగించు',
    dial112Title: 'జాతీయ అత్యవసర నంబర్ 112కు కాల్ చేయాలా?',
    dial112Body: 'ఇది పోలీస్, ఫైర్ మరియు అంబులెన్స్ కోసం 112 నంబర్‌తో మీ ఫోన్ డయలర్‌ను తెరుస్తుంది. THE ALERTER స్వయంగా రెస్క్యూ సేవలకు కాల్ చేయదు—మీరే డయలర్‌లో కాల్ నొక్కాలి.',
    dial112Action: 'డయలర్ తెరవండి (112)',
    verifiedLocalLabel: 'ఆఫ్‌లైన్ భద్రతా మార్గదర్శి',
    sidebarFooter: '1,000 ఆఫ్‌లైన్ రికార్డులు · EN / తె / த / हि'
  },
  ta: {
    offlineReady: 'ஆஃப்லைன் KB',
    call112: '112 அழைப்பு',
    topicsLabel: 'பேரிடர் தலைப்புகள்',
    topicActive: 'தலைப்பு தேர்வு',
    reset: 'மீட்டமை',
    ask: 'கேள் →',
    actionChecklist: 'உடனடி பாதுகாப்பு படிகள்',
    stepsWord: 'படிகள்',
    dialLabel: 'அவசர அழைப்பு:',
    relatedTopics: 'தொடர்புடைய பாதுகாப்பு கேள்விகள்:',
    helpfulPrompt: 'இது பயனுள்ளதாக இருந்ததா?',
    helpfulYes: 'பயனுள்ளது',
    helpfulNo: 'இல்லை',
    feedbackSaved: 'கருத்து சேமிக்கப்பட்டது',
    searchingOffline: '1,000 ஆஃப்லைன் பேரிடர் பதிவுகளில் தேடுகிறது...',
    generalGuidanceNote: 'பொதுவான பாதுகாப்பு ஆலோசனை மட்டுமே — இது நேரடி அரசு எச்சரிக்கை அல்ல.',
    viewOfficialAlerts: 'அரசு எச்சரிக்கைகள்',
    clearTitle: 'உரையாடலை அழிக்கவா?',
    clearBody: 'இது தற்போதைய உரையாடலை நீக்கி வரவேற்பு செய்தியை மீட்டமைக்கும். 1,000 ஆஃப்லைன் தரவுகள் அப்படியே இருக்கும்.',
    cancel: 'ரத்து செய்',
    clearConfirm: 'அழி',
    dial112Title: 'தேசிய அவசர எண் 112-ஐ அழைக்கவா?',
    dial112Body: 'இது காவல்துறை, தீயணைப்பு மற்றும் ஆம்புலன்ஸ் உதவிக்கு 112 எண்ணுடன் உங்கள் டயலரைத் திறக்கும். THE ALERTER தானாக மீட்புப் படைகளைத் தொடர்பு கொள்ளாது—நீங்களே அழைப்பை உறுதி செய்ய வேண்டும்.',
    dial112Action: 'டயலரைத் திற (112)',
    verifiedLocalLabel: 'ஆஃப்லைன் பாதுகாப்பு வழிகாட்டி',
    sidebarFooter: '1,000 ஆஃப்லைன் பதிவுகள் · EN / తె / த / हि'
  },
  hi: {
    offlineReady: 'ऑफ़लाइन KB',
    call112: '112 कॉल',
    topicsLabel: 'आपदा विषय',
    topicActive: 'विषय सक्रिय',
    reset: 'रीसेट',
    ask: 'पूछें →',
    actionChecklist: 'तत्काल सुरक्षा कदम',
    stepsWord: 'कदम',
    dialLabel: 'आपातकालीन डायल:',
    relatedTopics: 'संबंधित सुरक्षा प्रश्न:',
    helpfulPrompt: 'क्या यह जानकारी उपयोगी थी?',
    helpfulYes: 'उपयोगी',
    helpfulNo: 'नहीं',
    feedbackSaved: 'प्रतिक्रिया सुरक्षित की गई',
    searchingOffline: '1,000 ऑफ़लाइन आपदा रिकॉर्ड में खोजा जा रहा है...',
    generalGuidanceNote: 'केवल सामान्य सुरक्षा सलाह — यह लाइव आधिकारिक चेतावनी नहीं है।',
    viewOfficialAlerts: 'आधिकारिक अलर्ट',
    clearTitle: 'चैट इतिहास साफ़ करें?',
    clearBody: 'यह वर्तमान बातचीत को साफ़ कर देगा और स्वागत संदेश वापस लाएगा। 1,000 रिकॉर्ड का ऑफ़लाइन ज्ञान भंडार सुरक्षित रहेगा।',
    cancel: 'रद्द करें',
    clearConfirm: 'चैट साफ़ करें',
    dial112Title: 'राष्ट्रीय आपातकालीन नंबर 112 पर कॉल करें?',
    dial112Body: 'यह पुलिस, फायर और एंबुलेंस के लिए 112 नंबर के साथ आपका फोन डायलर खोलेगा। THE ALERTER स्वतः बचाव सेवाओं को कॉल नहीं करता—आपको स्वयं डायलर से कॉल करना होगा।',
    dial112Action: 'डायलर खोलें (112)',
    verifiedLocalLabel: 'ऑफ़लाइन सुरक्षा गाइड',
    sidebarFooter: '1,000 ऑफ़लाइन रिकॉर्ड · EN / తె / த / हि'
  }
};

function getWelcomeMessage(lang: Language): string {
  const welcomes: Record<Language, string> = {
    en: 'Namaste! I am THE ALERTER Offline Disaster Assistant. I search 1,000 verified disaster safety Q&As stored locally on your device in English, Telugu, Tamil, and Hindi—working 100% offline with no internet required. Ask about floods, cyclones, earthquakes, landslides, fire, lightning, heatwaves, cold waves, drought, tsunami, chemical leaks, first aid, emergency kits, safe water, shelters, missing persons, or recovery.\n\nNote: This assistant provides general safety guidance. Check the Disaster Alerts tab for official government warnings, and dial 112 immediately for life-threatening emergencies.',
    te: 'నమస్కారం! నేను THE ALERTER ఆఫ్‌లైన్ విపత్తు సహాయకుడిని. ఇంగ్లీష్, తెలుగు, తమిళం మరియు హిందీలో మీ పరికరంలో స్థానికంగా భద్రపరచబడిన 1,000 విపత్తు భద్రతా ప్రశ్న-సమాధానాల నుండి ఇంటర్నెట్ లేకుండానే సమాధానం ఇస్తాను. వరదలు, తుఫానులు, భూకంపాలు, అగ్నిప్రమాదాలు, వేడి/చలిగాలులు, కరువు, సునామీ, రసాయన లీక్, ప్రథమ చికిత్స, సురక్షిత తాగునీరు, సహాయక శిబిరాలు లేదా తప్పిపోయిన వ్యక్తుల గురించి అడగండి.\n\nగమనిక: ఇది సాధారణ భద్రతా మార్గదర్శి మాత్రమే. అధికారిక హెచ్చరికల కోసం "విపత్తు హెచ్చరికలు" ట్యాబ్ చూడండి; తక్షణ ప్రాణాపాయంలో 112కు కాల్ చేయండి.',
    ta: 'வணக்கம்! நான் THE ALERTER ஆஃப்லைன் பேரிடர் உதவியாளர். ஆங்கிலம், தெலுங்கு, தமிழ் மற்றும் இந்தி ஆகிய நான்கு மொழிகளில் உங்கள் சாதனத்தில் சேமிக்கப்பட்டுள்ள 1,000 பேரிடர் பாதுகாப்புப் பதிவுகளிலிருந்து இணையம் இல்லாமலேயே பதிலளிப்பேன். வெள்ளம், புயல், நிலநடுக்கம், தீ, வெப்ப/குளிர் அலை, வறட்சி, சுனாமி, இரசாயனக் கசிவு, முதலுதவி, பாதுகாப்பான குடிநீர், நிவாரண முகாம் அல்லது காணாமல் போனவர்கள் பற்றி கேளுங்கள்.\n\nகுறிப்பு: இது பொதுவான பாதுகாப்பு வழிகாட்டி மட்டுமே. அதிகாரப்பூர்வ எச்சரிக்கைகளுக்கு "பேரிடர் எச்சரிக்கைகள்" பகுதியைப் பார்க்கவும்; உடனடி ஆபத்திற்கு 112-ஐ அழைக்கவும்.',
    hi: 'नमस्ते! मैं THE ALERTER ऑफ़लाइन आपदा सहायक हूँ। मैं अंग्रेजी, तेलुगु, तमिल और हिंदी में आपके डिवाइस में स्थानीय रूप से सहेजे गए 1,000 आपदा सुरक्षा प्रश्नों से बिना इंटरनेट के तुरंत उत्तर देता हूँ। बाढ़, चक्रवात, भूकंप, भूस्खलन, आग, बिजली, लू/शीतलहर, सूखा, सुनामी, रासायनिक रिसाव, प्राथमिक चिकित्सा, आपातकालीन किट, सुरक्षित पानी, राहत शिविर, लापता व्यक्ति या पुनर्वास के बारे में पूछें।\n\nनोट: यह सामान्य सुरक्षा मार्गदर्शन है। आधिकारिक सरकारी चेतावनियों के लिए "आपदा चेतावनी" टैब देखें और जानलेवा आपातकाल में तुरंत 112 पर कॉल करें।'
  };
  return welcomes[lang] || welcomes.en;
}

export const AssistantScreen: React.FC<AssistantScreenProps> = ({
  currentLang,
  onLanguageChange,
  onNavigateToTab,
  isExpanded = true,
  onToggleExpand
}) => {
  const [selectedLang, setSelectedLang] = useState<Language>(currentLang);
  const t = translations[selectedLang] || translations.en;
  const copy = UI_COPY[selectedLang] || UI_COPY.en;

  const [kbStats, setKbStats] = useState<KnowledgeBaseRuntimeStats>(() =>
    localChatbotEngine.getRuntimeStats()
  );
  const [isOfflineNetwork, setIsOfflineNetwork] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = StorageService.getChatHistory();
    if (saved && saved.length > 0) return saved;
    return [
      {
        id: 'msg-welcome',
        sender: 'assistant',
        text: getWelcomeMessage(currentLang),
        timestamp: 'Just now',
        category: 'general',
        confidence: 'high',
        helplineShortcuts: ['112', '108', '1077'],
        languageUsed: currentLang
      }
    ];
  });

  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ChatbotDisasterCategory | undefined>(undefined);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showDial112Modal, setShowDial112Modal] = useState(false);
  const [showTopicsMenu, setShowTopicsMenu] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Hydrate 1,000-record local knowledge base into IndexedDB / Android SQLite on mount
  useEffect(() => {
    let mounted = true;
    localChatbotEngine.ensureLocalDatabaseReady().then((stats) => {
      if (mounted) setKbStats(stats);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Track real online/offline network status accurately
  useEffect(() => {
    const handleOnline = () => setIsOfflineNetwork(false);
    const handleOffline = () => setIsOfflineNetwork(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync selectedLang if parent app language changes
  useEffect(() => {
    setSelectedLang(currentLang);
  }, [currentLang]);

  // If the chat only contains the welcome message, update its language immediately when language changes
  useEffect(() => {
    if (messages.length === 1 && messages[0].id.startsWith('msg-welcome')) {
      const updatedWelcome: ChatMessage[] = [
        {
          ...messages[0],
          text: getWelcomeMessage(selectedLang),
          languageUsed: selectedLang
        }
      ];
      setMessages(updatedWelcome);
      StorageService.saveChatHistory(updatedWelcome);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLang]);

  // Scroll to bottom on message updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleLanguageSwitch = (lang: Language) => {
    setSelectedLang(lang);
    if (onLanguageChange) {
      onLanguageChange(lang);
    }
  };

  const toggleExpandSteps = (msgId: string) => {
    setExpandedSteps((prev) => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  const handleFeedback = async (msg: ChatMessage, helpful: boolean) => {
    const feedbackVal: 'helpful' | 'not_helpful' = helpful ? 'helpful' : 'not_helpful';
    const updatedMessages = messages.map((m) =>
      m.id === msg.id ? { ...m, feedback: feedbackVal } : m
    );
    setMessages(updatedMessages);
    StorageService.saveChatHistory(updatedMessages);

    await localChatbotEngine.recordFeedback(
      msg.id,
      msg.recordId,
      msg.userQuery || '',
      msg.languageUsed || selectedLang,
      helpful
    );
  };

  const handleSendMessage = async (queryText: string) => {
    const cleanText = queryText.trim();
    if (!cleanText || isTyping) return;

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: cleanText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    StorageService.saveChatHistory(newHistory);
    setInputText('');
    setIsTyping(true);
    setShowTopicsMenu(false);

    // STRICT OFFLINE-FIRST: Always search the local 1,000-record database FIRST (zero internet calls)
    const result = await localChatbotEngine.answerQuestion(cleanText, selectedLang, selectedCategory);

    // Keep slight visual feedback transition so loading state is perceivable on fast devices
    await new Promise((resolve) => setTimeout(resolve, 140));

    const msgId = `asst-${Date.now()}`;
    const assistantMessage: ChatMessage = {
      id: msgId,
      sender: 'assistant',
      text: result.responseText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      category: result.qaPair?.category || selectedCategory || 'general',
      actionSteps: result.actionSteps,
      criticalNotice: result.criticalNotice,
      followUps: result.followUps,
      helplineShortcuts: result.helplineShortcuts,
      confidence: result.confidence,
      recordId: result.matchedRecordId,
      userQuery: cleanText,
      storageSource: result.storageSource,
      languageUsed: result.languageUsed
    };

    // Automatically expand immediate safety steps on new responses so urgent guidance is immediately visible
    if (result.actionSteps && result.actionSteps.length > 0) {
      setExpandedSteps((prev) => ({ ...prev, [msgId]: true }));
    }

    const finalHistory = [...newHistory, assistantMessage];
    setMessages(finalHistory);
    StorageService.saveChatHistory(finalHistory);
    setIsTyping(false);
  };

  const handleClearChat = () => {
    const resetWelcome: ChatMessage[] = [
      {
        id: `msg-welcome-${Date.now()}`,
        sender: 'assistant',
        text: getWelcomeMessage(selectedLang),
        timestamp: 'Just now',
        category: 'general',
        confidence: 'high',
        helplineShortcuts: ['112', '108', '1077'],
        languageUsed: selectedLang
      }
    ];
    setMessages(resetWelcome);
    StorageService.saveChatHistory(resetWelcome);
    setSelectedCategory(undefined);
    setShowClearConfirm(false);
  };

  const suggestedQuestions = SUGGESTED_QUESTIONS_BY_LANG[selectedLang] || SUGGESTED_QUESTIONS_BY_LANG.en;

  return (
    <div className="flex-1 min-h-0 flex flex-col h-full text-slate-800">
      {/* 1. COMPACT, HIGH-EFFICIENCY HEADER WITH ACCESSIBLE 112 EMERGENCY BUTTON */}
      <div className="bg-white rounded-2xl border border-sky-100 p-2.5 sm:p-3 shadow-xs mb-2 shrink-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Title & Local Knowledge Base Status */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 bg-emerald-600 text-white rounded-xl shadow-xs shrink-0">
              <Bot className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight truncate">
                  {t.assistant.title}
                </h1>
                <span
                  className="text-[9px] sm:text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0"
                  title={`${kbStats.totalRecords} offline records stored in ${kbStats.storageEngine}`}
                >
                  <Database className="w-2.5 h-2.5 text-emerald-600" />
                  <span>
                    {kbStats.totalRecords.toLocaleString()} {copy.offlineReady}
                    {isOfflineNetwork ? ' · Offline' : ''}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Action Tools: Emergency 112, Language Selector, Fullscreen, Clear */}
          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            {/* Accessible National Emergency 112 Shortcut */}
            <button
              type="button"
              onClick={() => setShowDial112Modal(true)}
              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] sm:text-xs font-bold inline-flex items-center gap-1 shadow-xs transition-colors shrink-0"
              aria-label="Call India National Emergency Helpline 112"
            >
              <PhoneCall className="w-3 h-3" />
              <span>{copy.call112}</span>
            </button>

            {/* Language Selector Pills */}
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
              {[
                { code: 'en', label: 'EN', title: 'English' },
                { code: 'te', label: 'తె', title: 'తెలుగు (Telugu)' },
                { code: 'ta', label: 'த', title: 'தமிழ் (Tamil)' },
                { code: 'hi', label: 'हि', title: 'हिन्दी (Hindi)' }
              ].map((langItem) => {
                const isSelected = selectedLang === langItem.code;
                return (
                  <button
                    key={langItem.code}
                    type="button"
                    onClick={() => handleLanguageSwitch(langItem.code as Language)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title={langItem.title}
                    aria-label={`Switch chatbot language to ${langItem.title}`}
                  >
                    {langItem.label}
                  </button>
                );
              })}
            </div>

            {/* Fullscreen / Wide Space Toggle */}
            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-all ${
                  isExpanded
                    ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
                title={isExpanded ? 'Normal Column View' : 'Full Screen Spacious View'}
                aria-label="Toggle Full Screen View"
              >
                {isExpanded ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-[10px]">Standard</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-[10px]">Full Space</span>
                  </>
                )}
              </button>
            )}

            {/* Clear History */}
            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs transition-colors"
              title={copy.clearTitle}
              aria-label="Clear chat history"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. RESPONSIVE TWO-COLUMN / SINGLE-COLUMN WRAPPER */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-2.5 h-full overflow-hidden">
        {/* DESKTOP SIDEBAR: ALL 21 DISASTER PLAYBOOKS */}
        {isExpanded && (
          <aside className="hidden lg:flex w-72 flex-col bg-white rounded-2xl border border-sky-100 p-3 shadow-2xs shrink-0 overflow-hidden h-full">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2 shrink-0">
              <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                {CHATBOT_CATEGORIES.length} {copy.topicsLabel}
              </span>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory(undefined)}
                  className="text-[10px] text-blue-600 font-semibold hover:underline"
                >
                  {copy.reset}
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1 text-xs">
              {CHATBOT_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.icon] || ShieldCheck;
                const isSelected = selectedCategory === cat.id;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      handleSendMessage(cat.suggestedPrompt[selectedLang] || cat.suggestedPrompt.en);
                    }}
                    className={`w-full text-left p-2 rounded-xl transition-all border flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold shadow-2xs'
                        : 'bg-slate-50/60 hover:bg-sky-50/80 border-slate-200/80 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`p-1 rounded-lg ${isSelected ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600'}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[11px] truncate">{cat.name[selectedLang] || cat.name.en}</span>
                    </div>
                    <span className="text-[10px] text-blue-600 font-semibold shrink-0">{copy.ask}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 mt-2 text-[10px] text-slate-400 text-center shrink-0">
              {copy.sidebarFooter}
            </div>
          </aside>
        )}

        {/* MAIN CHAT AREA */}
        <div className="flex-1 min-h-0 flex flex-col h-full overflow-hidden">
          {/* MOBILE / COMPACT TOPICS & SUGGESTED QUESTIONS RIBBON */}
          <div className="mb-2 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {/* Toggle Topics Drawer Button */}
              <button
                type="button"
                onClick={() => setShowTopicsMenu(!showTopicsMenu)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border shrink-0 transition-all ${
                  showTopicsMenu || selectedCategory
                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-2xs'
                    : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-200'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>
                  {selectedCategory ? copy.topicActive : `${copy.topicsLabel} (${CHATBOT_CATEGORIES.length})`}
                </span>
                {showTopicsMenu ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              {/* Horizontal Suggested Questions Ribbon */}
              {suggestedQuestions.slice(0, 8).map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-sky-50 text-sky-950 border border-sky-200 rounded-xl whitespace-nowrap text-[11px] font-medium transition-colors shadow-2xs shrink-0"
                >
                  <Sparkles className="w-3 h-3 text-sky-600 shrink-0" />
                  <span>{q}</span>
                </button>
              ))}
            </div>

            {/* Collapsible Mobile Topics Grid */}
            {showTopicsMenu && (
              <div className="mt-2 p-2.5 bg-white rounded-2xl border border-sky-200 shadow-lg grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto z-20">
                {CHATBOT_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.icon] || ShieldCheck;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        handleSendMessage(cat.suggestedPrompt[selectedLang] || cat.suggestedPrompt.en);
                      }}
                      className="p-1.5 bg-slate-50 hover:bg-emerald-50 text-slate-800 rounded-xl border border-slate-200 flex items-center gap-1.5 text-left text-[11px] font-medium transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="truncate">{cat.name[selectedLang] || cat.name.en}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* CHAT MESSAGES SCROLL CONTAINER */}
          <div className="flex-1 flex-grow min-h-0 h-full overflow-y-auto space-y-3 p-3 sm:p-4 bg-white/80 border border-sky-100 rounded-2xl shadow-2xs">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';
              const isWelcome = msg.id.startsWith('msg-welcome');
              const isExpandedSteps = !!expandedSteps[msg.id];
              const msgCopy = UI_COPY[msg.languageUsed || selectedLang] || copy;

              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 text-xs shadow-2xs ${
                      isUser
                        ? 'bg-slate-800 text-white'
                        : msg.confidence === 'fallback'
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  {/* Message Bubble */}
                  <div
                    className={`max-w-[88%] sm:max-w-[80%] rounded-2xl p-3 sm:p-3.5 text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-slate-900 text-white rounded-tr-xs shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs shadow-2xs'
                    }`}
                  >
                    {/* Critical Safety Notice */}
                    {msg.criticalNotice && (
                      <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-xl flex items-start gap-1.5 text-red-900 text-xs font-semibold">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{msg.criticalNotice}</span>
                      </div>
                    )}

                    {/* Primary Response Text */}
                    <div className="whitespace-pre-line leading-relaxed font-normal">{msg.text}</div>

                    {/* Immediate Safety Action Steps Card */}
                    {msg.actionSteps && msg.actionSteps.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => toggleExpandSteps(msg.id)}
                          className="w-full flex items-center justify-between text-xs font-bold text-emerald-800 hover:text-emerald-950 bg-emerald-50/70 hover:bg-emerald-100/60 p-2 rounded-xl transition-colors"
                        >
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            {msgCopy.actionChecklist} ({msg.actionSteps.length} {msgCopy.stepsWord})
                          </span>
                          {isExpandedSteps ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {isExpandedSteps && (
                          <ul className="mt-2 space-y-1.5 pl-2 pr-1 text-xs text-slate-700">
                            {msg.actionSteps.map((step, sIdx) => (
                              <li key={sIdx} className="flex items-start gap-2 leading-relaxed">
                                <span className="font-bold text-emerald-700 shrink-0">{sIdx + 1}.</span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {/* Emergency Helpline Direct Dials */}
                    {msg.helplineShortcuts && msg.helplineShortcuts.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                          <PhoneCall className="w-3 h-3 text-red-600" /> {msgCopy.dialLabel}
                        </span>
                        {msg.helplineShortcuts.map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => {
                              if (num === '112') {
                                setShowDial112Modal(true);
                              } else {
                                localChatbotEngine.dialEmergencyHelpline(num);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 font-bold border border-red-200 rounded-lg text-xs transition-colors"
                          >
                            <span>{num}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Follow-up Question Chips */}
                    {msg.followUps && msg.followUps.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                          {msgCopy.relatedTopics}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {msg.followUps.map((fu, fIdx) => (
                            <button
                              key={fIdx}
                              type="button"
                              onClick={() => handleSendMessage(fu.query)}
                              className="text-[11px] font-medium text-blue-700 hover:text-blue-900 bg-blue-50/80 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded-lg text-left transition-colors"
                            >
                              → {fu.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* General Safety vs Official Warning Distinction & Helpful/Not Helpful Feedback */}
                    {!isUser && !isWelcome && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] text-slate-500 bg-slate-50 border border-slate-200/70 rounded-lg px-2 py-1">
                          <span>{msgCopy.generalGuidanceNote}</span>
                          {onNavigateToTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateToTab('alerts')}
                              className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-bold shrink-0"
                            >
                              <Bell className="w-3 h-3" />
                              {msgCopy.viewOfficialAlerts}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[10px] text-slate-500 font-medium">
                            {msg.feedback ? msgCopy.feedbackSaved : msgCopy.helpfulPrompt}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleFeedback(msg, true)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                                msg.feedback === 'helpful'
                                  ? 'bg-emerald-600 text-white border-emerald-700'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-800'
                              }`}
                              aria-label="Mark answer as helpful"
                            >
                              <ThumbsUp className="w-3 h-3" />
                              <span>{msgCopy.helpfulYes}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFeedback(msg, false)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                                msg.feedback === 'not_helpful'
                                  ? 'bg-amber-600 text-white border-amber-700'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-900'
                              }`}
                              aria-label="Mark answer as not helpful"
                            >
                              <ThumbsDown className="w-3 h-3" />
                              <span>{msgCopy.helpfulNo}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Timestamp & Storage Badge */}
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-mono">{msg.timestamp}</span>
                      {!isUser && (
                        <span className="flex items-center gap-1 text-emerald-800">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>
                            {msgCopy.verifiedLocalLabel}
                            {msg.storageSource === 'android_sqlite' ? ' · SQLite' : ''}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-slate-500 italic pl-10">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                {copy.searchingOffline}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* INPUT FORM */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputText);
            }}
            className="mt-2.5 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.assistant.inputPlaceholder || 'Ask any disaster question (e.g. flood, earthquake, CPR)...'}
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs min-h-[44px]"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs min-h-[44px]"
            >
              <span>{t.assistant.send || 'Send'}</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* CLEAR CHAT CONFIRMATION MODAL */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-4 border border-slate-200 shadow-xl space-y-3">
            <h3 className="text-sm font-bold text-slate-900">{copy.clearTitle}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{copy.clearBody}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                className="px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs"
              >
                {copy.clearConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EMERGENCY 112 DIALER CONFIRMATION MODAL */}
      {showDial112Modal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-4 border border-red-200 shadow-xl space-y-3">
            <div className="flex items-center gap-2 text-red-700">
              <div className="p-2 bg-red-100 rounded-xl">
                <PhoneCall className="w-4 h-4 text-red-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{copy.dial112Title}</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{copy.dial112Body}</p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDial112Modal(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDial112Modal(false);
                  localChatbotEngine.dialEmergencyHelpline('112');
                }}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs inline-flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{copy.dial112Action}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

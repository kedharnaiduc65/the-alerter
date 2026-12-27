/**
 * THE ALERTER - Bundled Offline Disaster Knowledge Base
 * 250 unique disaster-safety topics x 4 languages (EN, TE, TA, HI) = 1,000 localized records.
 * Genuinely offline-first, zero remote API calls required.
 */

import {
  ChatbotDisasterCategory,
  ChatbotQAPair,
  KnowledgeBaseRecord
} from '../../types/chatbot';
import { Language } from '../../types/disaster';
import { FLOODS_QA } from './floods';
import { CYCLONES_QA } from './cyclones';
import { RAIN_AND_LANDSLIDES_QA } from './rainAndLandslides';
import { THERMAL_AND_FIRE_QA } from './thermalAndFire';
import { EARTHQUAKES_AND_TSUNAMIS_QA } from './earthquakesAndTsunamis';
import { FIRST_AID_QA } from './firstAid';
import {
  LIGHTNING_ADDITIONAL_QA,
  PREPAREDNESS_QA,
  EVACUATION_COMM_QA,
  EMERGENCY_KITS_QA,
  DISASTER_HELPLINES_QA
} from './preparednessAndKits';
import { COLD_WAVES_AND_DROUGHT_QA } from './coldWavesAndDrought';
import { CHEMICAL_AND_FIRE_QA } from './chemicalAndFire';
import { SAFE_WATER_AND_SHELTERS_QA } from './safeWaterAndShelters';
import { MISSING_PERSONS_AND_RECOVERY_QA } from './missingPersonsAndRecovery';
import { EXTENDED_EMERGENCY_OPS_QA } from './extendedEmergencyOps';

// Combine all modules into the master 250-topic bundle (1,000 multilingual records)
export const ALL_CHATBOT_QA: ChatbotQAPair[] = [
  ...FLOODS_QA,
  ...CYCLONES_QA,
  ...RAIN_AND_LANDSLIDES_QA,
  ...THERMAL_AND_FIRE_QA,
  ...EARTHQUAKES_AND_TSUNAMIS_QA,
  ...LIGHTNING_ADDITIONAL_QA,
  ...FIRST_AID_QA,
  ...PREPAREDNESS_QA,
  ...EVACUATION_COMM_QA,
  ...EMERGENCY_KITS_QA,
  ...DISASTER_HELPLINES_QA,
  ...COLD_WAVES_AND_DROUGHT_QA,
  ...CHEMICAL_AND_FIRE_QA,
  ...SAFE_WATER_AND_SHELTERS_QA,
  ...MISSING_PERSONS_AND_RECOVERY_QA,
  ...EXTENDED_EMERGENCY_OPS_QA
];

export const SUPPORTED_KB_LANGUAGES: Language[] = ['en', 'te', 'ta', 'hi'];

/**
 * Flatten the 250 multilingual topics into 1,000 canonical per-language records
 * suitable for Android SQLite, Web IndexedDB, and JSON asset bundling.
 */
export function buildFlatKnowledgeBaseRecords(
  topics: ChatbotQAPair[] = ALL_CHATBOT_QA
): KnowledgeBaseRecord[] {
  const records: KnowledgeBaseRecord[] = [];
  const seenRecordIds = new Set<string>();
  const seenLangQuestions = new Set<string>();

  topics.forEach((topic, index) => {
    const num = String(index + 1).padStart(4, '0');
    for (const lang of SUPPORTED_KB_LANGUAGES) {
      const recordId = `kb_${num}_${lang}`;
      const question = (topic.questions[lang] || '').trim();
      const answer = (topic.answers[lang] || '').trim();
      if (!question || !answer) continue;

      const dedupeKey = `${lang}::${question.toLowerCase()}`;
      if (seenRecordIds.has(recordId) || seenLangQuestions.has(dedupeKey)) {
        continue;
      }
      seenRecordIds.add(recordId);
      seenLangQuestions.add(dedupeKey);

      records.push({
        recordId,
        topicId: topic.id,
        category: topic.category,
        intent: topic.intent,
        language: lang,
        question,
        alternatePhrasings: Array.from(
          new Set((topic.synonyms?.[lang] || []).map((s) => s.trim()).filter(Boolean))
        ),
        keywords: Array.from(
          new Set((topic.keywords?.[lang] || []).map((k) => k.trim()).filter(Boolean))
        ),
        answer,
        actionSteps: (topic.actionSteps?.[lang] || []).map((s) => s.trim()).filter(Boolean),
        criticalNotice: topic.criticalNotice?.[lang]?.trim() || undefined,
        emergencyHelplines: topic.emergencyHelplines?.length ? topic.emergencyHelplines : ['112'],
        source: 'NDMA / IMD / Indian Red Cross Offline Safety Guidance',
        isOfficialAlert: false
      });
    }
  });

  return records;
}

export interface CategoryMetadata {
  id: ChatbotDisasterCategory;
  name: Record<Language, string>;
  icon: string;
  badgeColor: string;
  suggestedPrompt: Record<Language, string>;
}

export const CHATBOT_CATEGORIES: CategoryMetadata[] = [
  {
    id: 'floods',
    name: {
      en: 'Floods & Rising Water',
      te: 'వరదలు & నీటి ప్రవాహం',
      ta: 'வெள்ளம் & நீர் உயர்வு',
      hi: 'बाढ़ एवं जलभराव'
    },
    icon: 'Waves',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    suggestedPrompt: {
      en: 'What should I do during a flood?',
      te: 'వరద సమయంలో నేను ఏమి చేయాలి?',
      ta: 'வெள்ளத்தின் போது நான் என்ன செய்ய வேண்டும்?',
      hi: 'बाढ़ के दौरान मुझे क्या करना चाहिए?'
    }
  },
  {
    id: 'cyclones',
    name: {
      en: 'Cyclones & Storms',
      te: 'తుఫానులు & గాలివానలు',
      ta: 'புயல்கள் & சூறாவளி',
      hi: 'चक्रवात एवं आंधी तूफान'
    },
    icon: 'Wind',
    badgeColor: 'bg-teal-100 text-teal-800 border-teal-200',
    suggestedPrompt: {
      en: 'How do I prepare for a cyclone?',
      te: 'తుఫాను కోసం నేను ఎలా సిద్ధం కావాలి?',
      ta: 'புயலுக்கு எவ்வாறு தயாராவது?',
      hi: 'चक्रवात के लिए क्या तैयारी करें?'
    }
  },
  {
    id: 'heavy_rainfall',
    name: {
      en: 'Heavy Rain & Cloudbursts',
      te: 'భారీ వర్షాలు & క్లౌడ్‌బర్స్ట్',
      ta: 'கனமழை & மேகவெடிப்பு',
      hi: 'भारी बारिश एवं बादल फटना'
    },
    icon: 'CloudRain',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    suggestedPrompt: {
      en: 'What is a cloudburst and how can I survive it?',
      te: 'క్లౌడ్‌బర్ట్ అంటే ఏమిటి? దాని నుండి ఎలా రక్షించుకోవాలి?',
      ta: 'மேகவெடிப்பு என்றால் என்ன? அதிலிருந்து தப்பிப்பது எப்படி?',
      hi: 'बादल फटना (Cloudburst) क्या होता है और बचाव कैसे करें?'
    }
  },
  {
    id: 'earthquakes',
    name: {
      en: 'Earthquakes',
      te: 'భూకంపాలు',
      ta: 'நிலநடுக்கங்கள்',
      hi: 'भूकंप'
    },
    icon: 'Activity',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    suggestedPrompt: {
      en: 'What should I do during an earthquake?',
      te: 'భూకంపం సంభవించినప్పుడు నేను ఏమి చేయాలి?',
      ta: 'நிலநடுக்கத்தின் போது என்ன செய்ய வேண்டும்?',
      hi: 'भूकंप के दौरान क्या करना चाहिए?'
    }
  },
  {
    id: 'landslides',
    name: {
      en: 'Landslides & Slips',
      te: 'కొండచరియలు విరిగిపడటం',
      ta: 'நிலச்சரிவு',
      hi: 'भूस्खलन'
    },
    icon: 'Mountain',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    suggestedPrompt: {
      en: 'What are warning signs of a landslide?',
      te: 'కొండచరియలు విరిగిపడే ముందు కనిపించే సంకేతాలు ఏమిటి?',
      ta: 'நிலச்சரிவுக்கான எச்சரிக்கை அறிகுறிகள் யாவை?',
      hi: 'भूस्खलन (लैंडस्लाइड) के चेतावनी संकेत क्या हैं?'
    }
  },
  {
    id: 'wildfires',
    name: {
      en: 'Fire & Wildfires',
      te: 'అగ్నిప్రమాదం & కార్చిచ్చు',
      ta: 'தீ விபத்து & காட்டுத்தீ',
      hi: 'आग एवं जंगल की आग'
    },
    icon: 'Flame',
    badgeColor: 'bg-red-100 text-red-700 border-red-200',
    suggestedPrompt: {
      en: 'What should I do if caught in a forest fire?',
      te: 'అడవి మంటల్లో చిక్కుకుంటే ఏమి చేయాలి?',
      ta: 'காட்டுத்தீயில் சிக்கினால் என்ன செய்ய வேண்டும்?',
      hi: 'जंगल की आग में फंसने पर क्या करें?'
    }
  },
  {
    id: 'lightning',
    name: {
      en: 'Lightning & Thunder',
      te: 'పిడుగుపాటు & ఉరుములు',
      ta: 'இடி மற்றும் மின்னல்',
      hi: 'बिजली गिरना व वज्रपात'
    },
    icon: 'Zap',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    suggestedPrompt: {
      en: 'What is the 30-30 rule for lightning?',
      te: 'పిడుగుపాటుకు 30-30 నియమం అంటే ఏమిటి?',
      ta: 'மின்னலின் 30-30 விதி என்றால் என்ன?',
      hi: 'आकाशीय बिजली का 30-30 नियम क्या है?'
    }
  },
  {
    id: 'heatwaves',
    name: {
      en: 'Heatwaves & Sunstroke',
      te: 'వడగాలులు & ఎండదెబ్బ',
      ta: 'வெப்ப அலை & வெயில்',
      hi: 'लू एवं अत्यधिक गर्मी'
    },
    icon: 'Sun',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-200',
    suggestedPrompt: {
      en: 'How can I protect myself during a heatwave?',
      te: 'వడగాల్పుల నుండి నన్ను నేను ఎలా రక్షించుకోవాలి?',
      ta: 'வெப்ப அலையிலிருந்து என்னை எவ்வாறு பாதுகாப்பது?',
      hi: 'लू और गर्मी से कैसे बचें?'
    }
  },
  {
    id: 'cold_waves',
    name: {
      en: 'Cold Waves & Frost',
      te: 'చలిగాలులు & మంచు',
      ta: 'குளிர் அலை & பனி',
      hi: 'शीतलहर एवं पाला'
    },
    icon: 'Snowflake',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    suggestedPrompt: {
      en: 'What should I do to stay safe during a severe cold wave?',
      te: 'తీవ్రమైన చలిగాలుల సమయంలో సురక్షితంగా ఉండటానికి ఏమి చేయాలి?',
      ta: 'கடுமையான குளிர் அலையின் போது பாதுகாப்பாக இருக்க என்ன செய்ய வேண்டும்?',
      hi: 'गंभीर शीतलहर के दौरान सुरक्षित रहने के लिए मुझे क्या करना चाहिए?'
    }
  },
  {
    id: 'drought',
    name: {
      en: 'Drought & Water Scarcity',
      te: 'కరువు & నీటి కొరత',
      ta: 'வறட்சி & தண்ணீர் தட்டுப்பாடு',
      hi: 'सूखा एवं जल संकट'
    },
    icon: 'Droplets',
    badgeColor: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    suggestedPrompt: {
      en: 'How should households conserve water during a severe drought?',
      te: 'తీవ్ర కరువు సమయంలో కుటుంబాలు నీటిని ఎలా పొదుపు చేయాలి?',
      ta: 'கடும் வறட்சியின் போது குடும்பங்கள் தண்ணீரை எவ்வாறு சேமிக்க வேண்டும்?',
      hi: 'गंभीर सूखे के दौरान परिवार पानी की बचत कैसे करें?'
    }
  },
  {
    id: 'tsunamis',
    name: {
      en: 'Tsunami & Coastal Waves',
      te: 'సునామీ & తీరప్రాంత అలలు',
      ta: 'சுனாமி & கடல் அலைகள்',
      hi: 'सुनामी एवं तटीय लहरें'
    },
    icon: 'Radio',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    suggestedPrompt: {
      en: 'What is the most reliable natural warning of a tsunami?',
      te: 'సునామీ రాకకు అత్యంత నమ్మదగిన సహజ హెచ్చరిక ఏది?',
      ta: 'சுனாமியின் முக்கிய இயற்கை எச்சரிக்கை என்ன?',
      hi: 'सुनामी का सबसे बड़ा प्राकृतिक संकेत क्या है?'
    }
  },
  {
    id: 'chemical_emergencies',
    name: {
      en: 'Chemical & Gas Leaks',
      te: 'రసాయన & గ్యాస్ లీక్',
      ta: 'இரசாயன & வாயு கசிவு',
      hi: 'रासायनिक एवं गैस रिसाव'
    },
    icon: 'AlertTriangle',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    suggestedPrompt: {
      en: 'What should I do immediately during an industrial chemical or gas leak?',
      te: 'పారిశ్రామిక రసాయన లేదా గ్యాస్ లీక్ అయినప్పుడు వెంటనే ఏమి చేయాలి?',
      ta: 'தொழிற்சாலை இரசாயன அல்லது வாயு கசிவின் போது உடனடியாக என்ன செய்ய வேண்டும்?',
      hi: 'औद्योगिक रासायनिक या गैस रिसाव होने पर तुरंत क्या करना चाहिए?'
    }
  },
  {
    id: 'first_aid',
    name: {
      en: 'Basic First Aid',
      te: 'ప్రథమ చికిత్స',
      ta: 'முதலுதவி',
      hi: 'प्राथमिक चिकित्सा'
    },
    icon: 'HeartPulse',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    suggestedPrompt: {
      en: 'How do I perform emergency Hands-Only CPR on an adult?',
      te: 'పెద్దవారిపై ఎమర్జెన్సీ హ్యాండ్స్-ఓన్లీ సిపిఆర్ (CPR) ఎలా చేయాలి?',
      ta: 'முதியவருக்கு அவசர சிபிஆர் (CPR) செய்வது எப்படி?',
      hi: 'आपातकाल में CPR (छाती दबाना) कैसे करें?'
    }
  },
  {
    id: 'preparedness',
    name: {
      en: 'Emergency Preparedness',
      te: 'ముందస్తు సన్నద్ధత',
      ta: 'அவசர தயார்நிலை',
      hi: 'आपदा पूर्व तैयारी'
    },
    icon: 'ShieldCheck',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    suggestedPrompt: {
      en: 'How do I create a family disaster preparedness plan?',
      te: 'కుటుంబ విపత్తు సంసిద్ధత ప్రణాళికను ఎలా రూపొందించుకోవాలి?',
      ta: 'குடும்ப பேரிடர் அவசரத் திட்டத்தை எவ்வாறு உருவாக்குவது?',
      hi: 'परिवार के लिए आपदा पूर्व तैयारी योजना कैसे बनाएं?'
    }
  },
  {
    id: 'emergency_kits',
    name: {
      en: 'Emergency Survival Kit',
      te: 'అత్యవసర సర్వైవల్ కిట్',
      ta: 'அவசர கால கிட்',
      hi: 'आपातकालीन सर्वाइवल किट'
    },
    icon: 'Backpack',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    suggestedPrompt: {
      en: 'What items must be included in a 72-hour emergency survival kit?',
      te: '72 గంటల అత్యవసర సర్వైవల్ కిట్‌లో ఏ వస్తువులు ఉండాలి?',
      ta: '72 மணி நேர அவசர பெட்டியில் என்னென்ன பொருட்கள் இருக்க வேண்டும்?',
      hi: '72 घंटे की आपातकालीन किट में क्या-क्या होना चाहिए?'
    }
  },
  {
    id: 'evacuation',
    name: {
      en: 'Evacuation & Comm.',
      te: 'తరలింపు & కమ్యూనికేషన్',
      ta: 'வெளியேற்றம் & தகவல்',
      hi: 'सुरक्षित निकासी एवं संचार'
    },
    icon: 'Compass',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    suggestedPrompt: {
      en: 'When should I evacuate my home during a disaster?',
      te: 'విపత్తు సమయంలో నేను ఇంటిని ఎప్పుడు ఖాళీ చేయాలి?',
      ta: 'பேரிடரின் போது வீட்டை எப்போது காலி செய்ய வேண்டும்?',
      hi: 'आपदा में घर कब खाली करना चाहिए?'
    }
  },
  {
    id: 'safe_water',
    name: {
      en: 'Safe Drinking Water',
      te: 'సురక్షిత తాగునీరు',
      ta: 'பாதுகாப்பான குடிநீர்',
      hi: 'सुरक्षित पेयजल'
    },
    icon: 'Droplet',
    badgeColor: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    suggestedPrompt: {
      en: 'How long should I boil water to make it safe to drink after a disaster?',
      te: 'విపత్తు తర్వాత నీటిని తాగడానికి సురక్షితంగా చేయడానికి ఎంతసేపు మరిగించాలి?',
      ta: 'பேரிடருக்குப் பிறகு குடிநீரை பாதுகாப்பானதாக்க எவ்வளவு நேரம் கொதிக்க வைக்க வேண்டும்?',
      hi: 'आपदा के बाद पानी को पीने योग्य बनाने के लिए कितनी देर उबालना चाहिए?'
    }
  },
  {
    id: 'shelters',
    name: {
      en: 'Relief Shelters',
      te: 'సహాయక శిబిరాలు',
      ta: 'நிவாரண முகாம்கள்',
      hi: 'राहत शिविर एवं आश्रय'
    },
    icon: 'Home',
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    suggestedPrompt: {
      en: 'How do I find the nearest government relief camp or cyclone shelter?',
      te: 'సమీపంలోని ప్రభుత్వ సహాయక శిబిరం లేదా తుఫాను షెల్టర్‌ను ఎలా కనుగొనాలి?',
      ta: 'அருகிலுள்ள அரசு நிவாரண முகாம் அல்லது புயல் பாதுகாப்பு மையத்தை எவ்வாறு கண்டறிவது?',
      hi: 'सबसे नजदीकी सरकारी राहत शिविर या चक्रवात आश्रय स्थल कैसे खोजें?'
    }
  },
  {
    id: 'missing_persons',
    name: {
      en: 'Missing Persons',
      te: 'తప్పిపోయిన వ్యక్తులు',
      ta: 'காணாமல் போனவர்கள்',
      hi: 'लापता व्यक्ति एवं सहायता'
    },
    icon: 'Users',
    badgeColor: 'bg-pink-100 text-pink-800 border-pink-200',
    suggestedPrompt: {
      en: 'How do I report a missing family member during a disaster?',
      te: 'విపత్తు సమయంలో తప్పిపోయిన కుటుంబ సభ్యుడి గురించి ఎలా ఫిర్యాదు చేయాలి?',
      ta: 'பேரிடரின் போது காணாமல் போன குடும்ப உறுப்பினரைப் பற்றி எவ்வாறு புகார் அளிப்பது?',
      hi: 'आपदा के दौरान लापता परिवार के सदस्य की रिपोर्ट कैसे करें?'
    }
  },
  {
    id: 'recovery',
    name: {
      en: 'Recovery & Cleanup',
      te: 'పునరుద్ధరణ & శుభ్రత',
      ta: 'மீட்பு & பாதுகாப்பு',
      hi: 'आपदा के बाद पुनर्वास'
    },
    icon: 'RefreshCw',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-300',
    suggestedPrompt: {
      en: 'How should I safely inspect my home before entering after a flood, cyclone, or earthquake?',
      te: 'వరద, తుఫాను లేదా భూకంపం తర్వాత ఇంట్లోకి వెళ్లే ముందు సురక్షితంగా ఎలా తనిఖీ చేయాలి?',
      ta: 'வெள்ளம், புயல் அல்லது நிலநடுக்கத்திற்குப் பிறகு வீட்டிற்குள் நுழையும் முன் எவ்வாறு பாதுகாப்பாகச் சரிபார்ப்பது?',
      hi: 'बाढ़, चक्रवात या भूकंप के बाद घर में प्रवेश करने से पहले सुरक्षित जांच कैसे करें?'
    }
  },
  {
    id: 'helplines',
    name: {
      en: 'Emergency Helplines (112)',
      te: 'అత్యవసర హెల్ప్‌లైన్లు (112)',
      ta: 'அவசர உதவி எண்கள் (112)',
      hi: 'आपातकालीन हेल्पलाइन (112)'
    },
    icon: 'PhoneCall',
    badgeColor: 'bg-red-100 text-red-800 border-red-200',
    suggestedPrompt: {
      en: 'What is India’s 112 National Emergency Helpline?',
      te: 'భారతదేశ 112 జాతీయ అత్యవసర హెల్ప్‌లైన్ ఏమిటి?',
      ta: 'இந்தியாவின் 112 தேசிய அவசர எண் என்ன?',
      hi: 'भारत का 112 राष्ट्रीय आपातकालीन नंबर क्या है?'
    }
  }
];

export const SUGGESTED_QUESTIONS_BY_LANG: Record<Language, string[]> = {
  en: [
    'What should I do during a flood?',
    'What should I do during an earthquake?',
    'How do I prepare for a cyclone?',
    'How long should I boil water to make it safe to drink?',
    'How do I find the nearest government relief shelter?',
    'What should I do during a chemical or gas leak?',
    'How do I report a missing family member during a disaster?',
    'What should I put in a 72-hour emergency kit?',
    'How do I perform emergency Hands-Only CPR on an adult?',
    'What is India’s 112 National Emergency Helpline?'
  ],
  te: [
    'వరద సమయంలో నేను ఏమి చేయాలి?',
    'భూకంపం సంభవించినప్పుడు నేను ఏమి చేయాలి?',
    'తుఫాను కోసం నేను ఎలా సిద్ధం కావాలి?',
    'విపత్తు తర్వాత తాగునీటిని ఎంతసేపు మరిగించాలి?',
    'సమీపంలోని ప్రభుత్వ సహాయక శిబిరాన్ని ఎలా కనుగొనాలి?',
    'రసాయన లేదా గ్యాస్ లీక్ అయినప్పుడు వెంటనే ఏమి చేయాలి?',
    'విపత్తు సమయంలో తప్పిపోయిన కుటుంబ సభ్యుడి గురించి ఎలా ఫిర్యాదు చేయాలి?',
    'అత్యవసర కిట్‌లో ఏమేమి ఉండాలి?',
    'పెద్దవారిపై ఎమర్జెన్సీ సిపిఆర్ (CPR) ఎలా చేయాలి?',
    'భారతదేశ 112 జాతీయ అత్యవసర హెల్ప్‌లైన్ ఏమిటి?'
  ],
  ta: [
    'வெள்ளத்தின் போது நான் என்ன செய்ய வேண்டும்?',
    'நிலநடுக்கத்தின் போது நான் என்ன செய்ய வேண்டும்?',
    'புயலுக்கு எவ்வாறு தயாராவது?',
    'பேரிடருக்குப் பிறகு குடிநீரை எவ்வளவு நேரம் கொதிக்க வைக்க வேண்டும்?',
    'அருகிலுள்ள அரசு நிவாரண முகாமை எவ்வாறு கண்டறிவது?',
    'இரசாயன அல்லது வாயு கசிவின் போது உடனடியாக என்ன செய்ய வேண்டும்?',
    'காணாமல் போன குடும்ப உறுப்பினரைப் பற்றி எவ்வாறு புகார் அளிப்பது?',
    'அவசர கால பெட்டியில் என்ன இருக்க வேண்டும்?',
    'முதியவருக்கு அவசர சிபிஆர் செய்வது எப்படி?',
    'இந்தியாவின் 112 தேசிய அவசர எண் என்ன?'
  ],
  hi: [
    'बाढ़ के दौरान मुझे क्या करना चाहिए?',
    'भूकंप के दौरान मुझे क्या करना चाहिए?',
    'चक्रवात के लिए क्या तैयारी करें?',
    'आपदा के बाद पानी को सुरक्षित बनाने के लिए कितनी देर उबालें?',
    'सबसे नजदीकी सरकारी राहत शिविर कैसे खोजें?',
    'रासायनिक या गैस रिसाव होने पर तुरंत क्या करें?',
    'आपदा के दौरान लापता परिवार के सदस्य की रिपोर्ट कैसे करें?',
    'आपातकालीन किट में क्या-क्या होना चाहिए?',
    'आपातकाल में CPR (छाती दबाना) कैसे करें?',
    'भारत का 112 राष्ट्रीय आपातकालीन नंबर क्या है?'
  ]
};

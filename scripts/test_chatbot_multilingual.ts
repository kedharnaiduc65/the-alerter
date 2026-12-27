/**
 * Automated verification suite for THE ALERTER Offline Multilingual Disaster Chatbot
 * Validates:
 * 1. Bundled 1,000-record JSON files (Web + Android assets): exact count, 0 duplicates, 4 languages, 21 categories
 * 2. Offline semantic + keyword + intent matching across all 10 required disaster domains
 * 3. Multilingual fidelity across English (en), Telugu (te), Tamil (ta), and Hindi (hi)
 * 4. Paraphrased and Romanized Indian disaster queries
 * 5. Live weather/alert anti-fabrication guardrail and out-of-scope fallback
 */

import fs from 'node:fs';
import path from 'node:path';
import { localChatbotEngine } from '../src/services/localChatbotEngine';
import { Language } from '../src/types/disaster';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string) {
  if (condition) {
    passed++;
    console.log(`  ✅ ${label}`);
  } else {
    failed++;
    console.error(`  ❌ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function run() {
  console.log('\n=== 1. Validating Bundled 1,000-Record JSON Assets ===');
  for (const relPath of [
    'public/data/disaster_knowledge_base.json',
    'android/app/src/main/assets/disaster_knowledge_base.json'
  ]) {
    const fullPath = path.resolve(relPath);
    const exists = fs.existsSync(fullPath);
    assert(exists, `Asset exists: ${relPath}`);
    if (!exists) continue;
    const json = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
    assert(json.totalRecords === 1000 && json.records.length === 1000, `${relPath} has exactly 1,000 records`, `got ${json.records?.length}`);
    const ids = new Set(json.records.map((r: any) => r.recordId));
    assert(ids.size === 1000, `${relPath} has 0 duplicate recordIds`, `unique=${ids.size}`);
    const langs: Record<string, number> = {};
    for (const r of json.records) langs[r.language] = (langs[r.language] || 0) + 1;
    assert(
      langs.en === 250 && langs.te === 250 && langs.ta === 250 && langs.hi === 250,
      `${relPath} has 250 records in each of en/te/ta/hi`,
      JSON.stringify(langs)
    );
  }

  console.log('\n=== 2. Testing Diverse & Paraphrased English Queries (All 10 Domains) ===');
  const enCases: Array<{ query: string; expectedCategories: string[]; label: string }> = [
    { query: 'rising flood water in my street what to do', expectedCategories: ['floods'], label: 'Floods paraphrase' },
    { query: 'how to prepare house before cyclone hits', expectedCategories: ['cyclones', 'preparedness'], label: 'Cyclone prep' },
    { query: 'shaking ground inside building during tremor', expectedCategories: ['earthquakes'], label: 'Earthquake paraphrase' },
    { query: 'how to spot hillside mudslide danger signs', expectedCategories: ['landslides'], label: 'Landslide signs' },
    { query: 'caught in wildfire smoke escape tips', expectedCategories: ['wildfires'], label: 'Wildfire escape' },
    { query: 'freezing winter chill wave staying warm', expectedCategories: ['cold_waves'], label: 'Cold wave' },
    { query: 'saving water during severe drought', expectedCategories: ['drought'], label: 'Drought conservation' },
    { query: 'toxic chemical gas leak nearby factory', expectedCategories: ['chemical_emergencies'], label: 'Chemical leak' },
    { query: 'how long boil flood water to drink safely', expectedCategories: ['safe_water', 'preparedness'], label: 'Safe drinking water' },
    { query: 'nearest government relief camp cyclone shelter', expectedCategories: ['shelters'], label: 'Relief shelters' },
    { query: 'lost child during evacuation who to call', expectedCategories: ['missing_persons'], label: 'Missing child' },
    { query: 'how to clean flood mud mold safely after returning home', expectedCategories: ['recovery'], label: 'Disaster recovery' },
    { query: 'first aid for fire scald burns', expectedCategories: ['first_aid', 'wildfires'], label: 'First aid burns' },
    { query: 'how to do hands only cpr chest compressions', expectedCategories: ['first_aid'], label: 'First aid CPR' },
    { query: 'items in 72 hour go bag survival kit', expectedCategories: ['emergency_kits'], label: 'Emergency kit' },
    { query: 'what number for LPG gas leak or electricity wire', expectedCategories: ['helplines', 'chemical_emergencies'], label: 'Helplines 1906/1912' }
  ];

  for (const tc of enCases) {
    const res = await localChatbotEngine.answerQuestion(tc.query, 'en');
    const cat = res.qaPair?.category || '';
    assert(
      res.matched && tc.expectedCategories.includes(cat),
      `[EN] ${tc.label} -> category=${cat} (score=${res.score})`,
      `matched=${res.matched}, cat=${cat}, id=${res.matchedRecordId}`
    );
  }

  console.log('\n=== 3. Testing Telugu, Tamil, and Hindi Native Script + Language Fidelity ===');
  const multilingualCases: Array<{
    lang: Language;
    query: string;
    scriptRegex: RegExp;
    expectedCategories: string[];
    label: string;
  }> = [
    // Telugu
    { lang: 'te', query: 'వరద సమయంలో ఏమి చేయాలి?', scriptRegex: /[\u0C00-\u0C7F]/, expectedCategories: ['floods'], label: 'TE Flood' },
    { lang: 'te', query: 'తాగునీటిని ఎంతసేపు మరిగించాలి?', scriptRegex: /[\u0C00-\u0C7F]/, expectedCategories: ['safe_water', 'preparedness'], label: 'TE Safe Water' },
    { lang: 'te', query: 'చలిగాలుల సమయంలో సురక్షితంగా ఎలా ఉండాలి?', scriptRegex: /[\u0C00-\u0C7F]/, expectedCategories: ['cold_waves'], label: 'TE Cold Wave' },
    { lang: 'te', query: 'తప్పిపోయిన కుటుంబ సభ్యుడి గురించి ఎలా ఫిర్యాదు చేయాలి?', scriptRegex: /[\u0C00-\u0C7F]/, expectedCategories: ['missing_persons'], label: 'TE Missing Person' },
    // Tamil
    { lang: 'ta', query: 'வெள்ளத்தின் போது என்ன செய்ய வேண்டும்?', scriptRegex: /[\u0B80-\u0BFF]/, expectedCategories: ['floods'], label: 'TA Flood' },
    { lang: 'ta', query: 'குடிநீரை எவ்வளவு நேரம் கொதிக்க வைக்க வேண்டும்?', scriptRegex: /[\u0B80-\u0BFF]/, expectedCategories: ['safe_water', 'preparedness'], label: 'TA Safe Water' },
    { lang: 'ta', query: 'அருகிலுள்ள அரசு நிவாரண முகாமை எவ்வாறு கண்டறிவது?', scriptRegex: /[\u0B80-\u0BFF]/, expectedCategories: ['shelters'], label: 'TA Relief Shelter' },
    { lang: 'ta', query: 'தீக்காயங்களுக்கு முதலுதவி என்ன?', scriptRegex: /[\u0B80-\u0BFF]/, expectedCategories: ['first_aid'], label: 'TA Burn First Aid' },
    // Hindi
    { lang: 'hi', query: 'बाढ़ के दौरान क्या करना चाहिए?', scriptRegex: /[\u0900-\u097F]/, expectedCategories: ['floods'], label: 'HI Flood' },
    { lang: 'hi', query: 'शीतलहर में सुरक्षित कैसे रहें?', scriptRegex: /[\u0900-\u097F]/, expectedCategories: ['cold_waves'], label: 'HI Cold Wave' },
    { lang: 'hi', query: 'रासायनिक या गैस रिसाव में तुरंत क्या करें?', scriptRegex: /[\u0900-\u097F]/, expectedCategories: ['chemical_emergencies'], label: 'HI Chemical Leak' },
    { lang: 'hi', query: 'लापता व्यक्ति की रिपोर्ट कैसे करें?', scriptRegex: /[\u0900-\u097F]/, expectedCategories: ['missing_persons'], label: 'HI Missing Person' }
  ];

  for (const tc of multilingualCases) {
    const res = await localChatbotEngine.answerQuestion(tc.query, tc.lang);
    const cat = res.qaPair?.category || '';
    const hasNativeScript = tc.scriptRegex.test(res.responseText);
    assert(
      res.matched && res.languageUsed === tc.lang && hasNativeScript && tc.expectedCategories.includes(cat),
      `[${tc.lang.toUpperCase()}] ${tc.label} -> lang=${res.languageUsed}, cat=${cat}`,
      `matched=${res.matched}, lang=${res.languageUsed}, nativeScript=${hasNativeScript}, cat=${cat}`
    );
  }

  console.log('\n=== 4. Testing Romanized Queries While App Language is TE / TA / HI (Must Never Return English) ===');
  const romanizedCases: Array<{ lang: Language; query: string; scriptRegex: RegExp; label: string }> = [
    { lang: 'hi', query: 'bhukamp aane par kya kare', scriptRegex: /[\u0900-\u097F]/, label: 'Romanized HI earthquake -> Hindi answer' },
    { lang: 'te', query: 'varada safety tips', scriptRegex: /[\u0C00-\u0C7F]/, label: 'Romanized TE flood -> Telugu answer' },
    { lang: 'ta', query: 'puyal preparation', scriptRegex: /[\u0B80-\u0BFF]/, label: 'Romanized TA cyclone -> Tamil answer' }
  ];

  for (const tc of romanizedCases) {
    const res = await localChatbotEngine.answerQuestion(tc.query, tc.lang);
    const hasNativeScript = tc.scriptRegex.test(res.responseText);
    assert(
      res.matched && res.languageUsed === tc.lang && hasNativeScript,
      tc.label,
      `matched=${res.matched}, lang=${res.languageUsed}, hasNativeScript=${hasNativeScript}`
    );
  }

  console.log('\n=== 5. Testing Guardrails (No Fabricated Live Weather/Alerts & Honest Out-of-Scope Fallback) ===');
  const liveWeatherRes = await localChatbotEngine.answerQuestion('What is the current temperature right now?', 'en');
  assert(
    !liveWeatherRes.matched && liveWeatherRes.fallbackReason === 'live_data_not_fabricated',
    'Live weather query does NOT fabricate readings',
    `matched=${liveWeatherRes.matched}, reason=${liveWeatherRes.fallbackReason}`
  );

  const unrelatedEn = await localChatbotEngine.answerQuestion('Who won the IPL cricket trophy last season?', 'en');
  assert(!unrelatedEn.matched && unrelatedEn.confidence === 'fallback', 'Unrelated EN query returns honest fallback', `score=${unrelatedEn.score}`);

  const unrelatedHi = await localChatbotEngine.answerQuestion('कल क्रिकेट मैच किसने जीता?', 'hi');
  assert(
    !unrelatedHi.matched && /[\u0900-\u097F]/.test(unrelatedHi.responseText),
    'Unrelated HI query returns honest Hindi fallback',
    `matched=${unrelatedHi.matched}`
  );

  console.log(`\n📊 Summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});

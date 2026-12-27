/**
 * Generates and strictly validates the bundled 1,000-record offline disaster knowledge base JSON
 * for both Web (`public/data/disaster_knowledge_base.json`) and Android (`android/app/src/main/assets/disaster_knowledge_base.json`).
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_CHATBOT_QA,
  CHATBOT_CATEGORIES,
  SUPPORTED_KB_LANGUAGES,
  buildFlatKnowledgeBaseRecords
} from '../src/data/chatbot/index';

const records = buildFlatKnowledgeBaseRecords(ALL_CHATBOT_QA);

// Strict validation checks
const errors: string[] = [];

if (ALL_CHATBOT_QA.length !== 250) {
  errors.push(`Expected 250 unique topics, got ${ALL_CHATBOT_QA.length}`);
}

const topicIds = new Set<string>();
for (const topic of ALL_CHATBOT_QA) {
  if (topicIds.has(topic.id)) {
    errors.push(`Duplicate topic id: ${topic.id}`);
  }
  topicIds.add(topic.id);
}

if (records.length !== 1000) {
  errors.push(`Expected exactly 1,000 flattened records, got ${records.length}`);
}

const langCounts: Record<string, number> = { en: 0, te: 0, ta: 0, hi: 0 };
const catCounts: Record<string, number> = {};
const recordIds = new Set<string>();
const langQuestionPairs = new Set<string>();

for (const r of records) {
  langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  catCounts[r.category] = (catCounts[r.category] || 0) + 1;

  if (recordIds.has(r.recordId)) {
    errors.push(`Duplicate recordId: ${r.recordId}`);
  }
  recordIds.add(r.recordId);

  const lq = `${r.language}::${r.question.toLowerCase()}`;
  if (langQuestionPairs.has(lq)) {
    errors.push(`Duplicate (language, question): ${lq}`);
  }
  langQuestionPairs.add(lq);

  if (!r.question.trim() || !r.answer.trim() || !r.category) {
    errors.push(`Incomplete record: ${r.recordId}`);
  }
}

for (const lang of SUPPORTED_KB_LANGUAGES) {
  if (langCounts[lang] !== 250) {
    errors.push(`Expected 250 records for language '${lang}', got ${langCounts[lang]}`);
  }
}

for (const cat of CHATBOT_CATEGORIES) {
  if (!catCounts[cat.id] || catCounts[cat.id] < 4) {
    errors.push(`Category '${cat.id}' has insufficient records: ${catCounts[cat.id] || 0}`);
  }
}

if (errors.length > 0) {
  console.error('❌ Knowledge Base validation failed:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

const payload = {
  schemaVersion: 1,
  appName: 'THE ALERTER – Safer Communities • Stronger India',
  generatedAt: new Date().toISOString(),
  totalRecords: records.length,
  totalTopics: ALL_CHATBOT_QA.length,
  languages: SUPPORTED_KB_LANGUAGES,
  categories: CHATBOT_CATEGORIES.map((c) => c.id),
  sourceNote: 'Curated offline general disaster preparedness & safety guidance (NDMA / IMD / Indian Red Cross). Not live official disaster alerts.',
  records
};

const jsonStr = JSON.stringify(payload, null, 2);

const outputs = [
  path.resolve('public/data/disaster_knowledge_base.json'),
  path.resolve('android/app/src/main/assets/disaster_knowledge_base.json')
];

for (const outPath of outputs) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, jsonStr, 'utf-8');
  console.log(`✅ Wrote ${records.length} records (${(Buffer.byteLength(jsonStr) / 1024).toFixed(1)} KB) -> ${outPath}`);
}

console.log('📊 Language breakdown:', langCounts);
console.log('📊 Category breakdown (per-language records):', catCounts);

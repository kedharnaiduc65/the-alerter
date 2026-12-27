package com.bitchat.android.knowledge

import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.ln
import kotlin.math.sqrt

/**
 * Pure Kotlin offline-first multilingual disaster chatbot engine backed by SQLite.
 *
 * Uses:
 * 1) Script + Romanized Indian keyword language detection (en / te / ta / hi)
 * 2) Exact & substring question matching
 * 3) Keyword, alternate-phrasing, and intent matching
 * 4) Offline semantic TF-IDF token cosine + character trigram cosine similarity
 * 5) Strict language fidelity: never returns English if a translated record exists
 */
class OfflineDisasterChatbotEngine(
    private val db: DisasterKnowledgeDatabase
) {
    companion object {
        private val STOP_WORDS = setOf(
            "a", "an", "the", "is", "are", "was", "were", "be", "to", "of", "and",
            "in", "on", "for", "with", "at", "by", "from", "what", "how", "when",
            "where", "why", "who", "should", "i", "we", "you", "my", "our", "do",
            "does", "did", "can", "could", "would", "during", "after", "before", "if"
        )

        private val ROMANIZED_SYNONYMS = mapOf(
            "varada" to "flood",
            "varadalu" to "flood",
            "baadh" to "flood",
            "badh" to "flood",
            "vellam" to "flood",
            "toofan" to "cyclone",
            "tufan" to "cyclone",
            "tufanu" to "cyclone",
            "puyal" to "cyclone",
            "bhukamp" to "earthquake",
            "bhukampam" to "earthquake",
            "nilanadukkam" to "earthquake",
            "aag" to "fire",
            "thee" to "fire",
            "mantalu" to "fire",
            "bijli" to "lightning",
            "pidugu" to "lightning",
            "minnal" to "lightning",
            "loo" to "heatwave",
            "garmi" to "heatwave",
            "vadagali" to "heatwave",
            "sheetlahar" to "cold wave",
            "thand" to "cold wave",
            "chali" to "cold wave",
            "kulir" to "cold wave",
            "sukha" to "drought",
            "karuvu" to "drought",
            "varatchi" to "drought",
            "paani" to "water",
            "neeru" to "water",
            "thanneer" to "water",
            "shivir" to "shelter",
            "saamp" to "snakebite",
            "paamu" to "snakebite",
            "pambu" to "snakebite",
            "lapata" to "missing",
            "gas" to "chemical gas leak"
        )

        private val CATEGORY_HINTS = mapOf(
            "floods" to listOf("flood", "drown", "waterlog", "వరద", "வெள்ளம்", "बाढ़"),
            "cyclones" to listOf("cyclone", "storm", "hurricane", "తుఫాను", "புயல்", "चक्रवात"),
            "heavy_rainfall" to listOf("rain", "cloudburst", "monsoon", "వర్షం", "மழை", "बारिश", "बादल"),
            "earthquakes" to listOf("earthquake", "quake", "tremor", "aftershock", "భూకంపం", "நிலநடுக்கம்", "भूकंप"),
            "landslides" to listOf("landslide", "mudslide", "slope", "కొండచరియ", "நிலச்சரிவு", "भूस्खलन"),
            "wildfires" to listOf("fire", "wildfire", "smoke", "burn", "అగ్ని", "కార్చిచ్చు", "தீ", "आग"),
            "lightning" to listOf("lightning", "thunder", "30-30", "damini", "పిడుగు", "மின்னல்", "बिजली", "वज्रपात"),
            "heatwaves" to listOf("heatwave", "heatstroke", "sunstroke", "వడగాలి", "வெப்ப அலை", "लू", "गर्मी"),
            "cold_waves" to listOf("cold wave", "frost", "hypothermia", "winter", "చలి", "குளிர்", "शीतलहर", "ठंड"),
            "drought" to listOf("drought", "water scarcity", "famine", "crop", "కరువు", "வறட்சி", "सूखा"),
            "tsunamis" to listOf("tsunami", "tidal wave", "receding sea", "సునామీ", "சுனாமி", "सुनामी"),
            "chemical_emergencies" to listOf("chemical", "gas leak", "chlorine", "ammonia", "toxic", "రసాయన", "இரசாயன", "रासायनिक", "गैस"),
            "first_aid" to listOf("cpr", "bleed", "fracture", "snake", "chok", "seizure", "burn", "first aid", "ప్రథమ చికిత్స", "முதலுதவி", "प्राथमिक चिकित्सा"),
            "emergency_kits" to listOf("kit", "go-bag", "go bag", "survival bag", "కిట్", "பெட்டி", "किट"),
            "evacuation" to listOf("evacuate", "evacuation", "exit", "lift", "elevator", "తరలింపు", "வெளியேற்றம்", "निकासी"),
            "safe_water" to listOf("boil water", "purify", "chlorine tablet", "ors", "drinking water", "తాగునీరు", "குடிநீர்", "पेयजल", "पानी उबाल"),
            "shelters" to listOf("shelter", "relief camp", "camp", "శిబిరం", "షెల్టర్", "முகாம்", "शिविर", "आश्रय"),
            "missing_persons" to listOf("missing", "lost child", "reunify", "trapped", "తప్పిపోయిన", "காணாமல்", "लापता", "गुमशुदा"),
            "recovery" to listOf("recovery", "cleanup", "mold", "inspect home", "insurance", "document", "పునరుద్ధరణ", "மீட்பு", "पुनर्वास", "मरम्मत"),
            "helplines" to listOf("112", "108", "101", "1070", "1077", "1098", "1906", "helpline", "హెల్ప్", "உதவி எண்", "हेल्पलाइन")
        )
    }

    private var cachedRecords: List<DisasterKnowledgeRecord> = emptyList()
    private var tokenIdf: Map<String, Double> = emptyMap()
    private var trigramIdf: Map<String, Double> = emptyMap()
    private var indexedLoaded = false

    @Synchronized
    private fun ensureIndexLoaded() {
        if (indexedLoaded && cachedRecords.isNotEmpty()) return
        val all = db.getAllRecords()
        if (all.isEmpty()) return
        cachedRecords = all

        val docCount = all.size.toDouble()
        val tokenDf = HashMap<String, Int>()
        val trigramDf = HashMap<String, Int>()

        for (rec in all) {
            val combined = buildSearchText(rec)
            for (tok in tokenize(combined).toSet()) {
                tokenDf[tok] = (tokenDf[tok] ?: 0) + 1
            }
            for (tri in charTrigrams(combined).toSet()) {
                trigramDf[tri] = (trigramDf[tri] ?: 0) + 1
            }
        }

        tokenIdf = tokenDf.mapValues { (_, df) -> ln((docCount + 1.0) / (df + 1.0)) + 1.0 }
        trigramIdf = trigramDf.mapValues { (_, df) -> ln((docCount + 1.0) / (df + 1.0)) + 1.0 }
        indexedLoaded = true
    }

    fun detectScriptLanguage(query: String, preferredLang: String): String {
        val validPreferred = if (preferredLang in listOf("en", "te", "ta", "hi")) preferredLang else "en"
        for (ch in query) {
            val code = ch.code
            if (code in 0x0C00..0x0C7F) return "te"
            if (code in 0x0B80..0x0BFF) return "ta"
            if (code in 0x0900..0x097F) return "hi"
        }
        return validPreferred
    }

    fun query(rawQuery: String, preferredLang: String, filterCategory: String? = null): String {
        ensureIndexLoaded()
        val targetLang = detectScriptLanguage(rawQuery, preferredLang)
        val trimmed = rawQuery.trim()
        if (trimmed.isEmpty()) {
            return buildFallbackJson(targetLang, "empty_query")
        }

        val expandedQuery = expandRomanizedQuery(trimmed)
        val qLower = expandedQuery.lowercase()
        val qTokens = tokenize(expandedQuery)
        val qTrigrams = charTrigrams(expandedQuery)
        val hintedCategories = detectHintedCategories(qLower)

        // Search records in the target language first; also search English index if query is Latin script while UI is TE/TA/HI
        val isLatinQuery = trimmed.any { it in 'a'..'z' || it in 'A'..'Z' }
        val candidatePool = cachedRecords.filter { rec ->
            val categoryOk = filterCategory.isNullOrBlank() || rec.category == filterCategory
            val langOk = rec.language == targetLang || (isLatinQuery && targetLang != "en" && rec.language == "en")
            categoryOk && langOk
        }

        var bestRecord: DisasterKnowledgeRecord? = null
        var bestScore = 0.0
        var bestHadStrongSignal = false

        for (rec in candidatePool) {
            var score = 0.0
            var exactOrAltHit = false
            val recQuestionLower = rec.question.lowercase()

            // 1. Exact or near-exact question match
            if (recQuestionLower == qLower || recQuestionLower.contains(qLower) || qLower.contains(recQuestionLower)) {
                score += 65.0
                exactOrAltHit = true
            }

            // 2. Alternate phrasings / synonyms match
            for (alt in rec.alternatePhrasings) {
                val altL = alt.lowercase()
                if (altL.length >= 2 && (qLower.contains(altL) || altL.contains(qLower))) {
                    score += 36.0
                    exactOrAltHit = true
                    break
                }
            }

            // 3. Keyword overlap
            var keywordHits = 0
            for (kw in rec.keywords) {
                val kwL = kw.lowercase()
                if (kwL.length >= 2 && qLower.contains(kwL)) {
                    keywordHits++
                }
            }
            if (keywordHits > 0) {
                score += minOf(48.0, keywordHits * 18.0)
            }

            // 4. Category intent alignment
            val categoryHinted = rec.category in hintedCategories
            if (categoryHinted) {
                score += 14.0
            }

            // 5. Offline semantic TF-IDF token cosine similarity
            val recText = buildSearchText(rec)
            val recTokens = tokenize(recText)
            val tokenCosine = tfidfCosine(qTokens, recTokens, tokenIdf)
            score += tokenCosine * 58.0

            // 6. Character trigram similarity (resilient to inflections & spelling variations in EN/TE/TA/HI)
            val recTrigrams = charTrigrams("${rec.question} ${rec.keywords.joinToString(" ")} ${rec.alternatePhrasings.joinToString(" ")}")
            val trigramCosine = tfidfCosine(qTrigrams, recTrigrams, trigramIdf)
            score += trigramCosine * 42.0

            // Prefer records already in the user's target language on ties
            if (rec.language == targetLang) {
                score += 3.0
            }

            val hasStrongSignal = exactOrAltHit ||
                keywordHits >= 1 ||
                categoryHinted ||
                tokenCosine >= 0.24 ||
                trigramCosine >= 0.36

            if (score > bestScore) {
                bestScore = score
                bestRecord = rec
                bestHadStrongSignal = hasStrongSignal
            }
        }

        if (bestRecord == null || !bestHadStrongSignal || bestScore < 28.0) {
            return buildFallbackJson(targetLang, "no_local_match")
        }

        // Strict multilingual guarantee: if matched via English/Romanized bridge while targetLang != "en",
        // fetch the translated record for the exact same topic_id in targetLang!
        val finalRecord = if (bestRecord.language != targetLang) {
            db.getRecordByTopicAndLanguage(bestRecord.topicId, targetLang) ?: bestRecord
        } else {
            bestRecord
        }

        val confidence = if (bestScore >= 42.0) "high" else "moderate"

        return JSONObject().apply {
            put("matched", true)
            put("matchedRecordId", finalRecord.recordId)
            put("topicId", finalRecord.topicId)
            put("category", finalRecord.category)
            put("intent", finalRecord.intent)
            put("confidence", confidence)
            put("score", bestScore)
            put("responseText", finalRecord.answer)
            put("actionSteps", JSONArray(finalRecord.actionSteps))
            if (!finalRecord.criticalNotice.isNullOrBlank()) {
                put("criticalNotice", finalRecord.criticalNotice)
            }
            put("helplineShortcuts", JSONArray(finalRecord.emergencyHelplines))
            put("languageUsed", finalRecord.language)
            put("storageSource", "android_sqlite")
            put("source", finalRecord.source)
            put("isOfficialAlert", false)
        }.toString()
    }

    private fun buildFallbackJson(lang: String, reason: String): String {
        val message = when (lang) {
            "te" -> "క్షమించండి, ఈ ప్రశ్నకు నా ఆఫ్‌లైన్ విపత్తు విజ్ఞాన భాండాగారంలో (1,000 రికార్డులు) ఖచ్చితమైన సమాచారం దొరకలేదు. వరదలు, తుఫానులు, భూకంపాలు, అగ్నిప్రమాదాలు, వేడి/చలిగాలులు, కరువు, సునామీ, రసాయన లీక్, ప్రథమ చికిత్స, తాగునీరు, సహాయక శిబిరాలు, తప్పిపోయిన వ్యక్తులు లేదా హెల్ప్‌లైన్ల గురించి అడగండి. తక్షణ ప్రమాదంలో 112కు కాల్ చేయండి."
            "ta" -> "மன்னிக்கவும், இந்தக் கேள்விக்கான துல்லியமான பதில் எனது ஆஃப்லைன் பேரிடர் தரவுத்தளத்தில் (1,000 பதிவுகள்) இல்லை. வெள்ளம், புயல், நிலநடுக்கம், தீ, வெப்ப/குளிர் அலை, வறட்சி, சுனாமி, இரசாயனக் கசிவு, முதலுதவி, பாதுகாப்பான குடிநீர், நிவாரண முகாம் அல்லது அவசர எண்கள் குறித்து கேளுங்கள். உடனடி ஆபத்திற்கு 112-ஐ அழைக்கவும்."
            "hi" -> "क्षमा करें, इस प्रश्न का सटीक उत्तर मेरे ऑफ़लाइन आपदा ज्ञान भंडार (1,000 रिकॉर्ड) में उपलब्ध नहीं है। आप बाढ़, चक्रवात, भूकंप, भूस्खलन, आग, बिजली, लू/शीतलहर, सूखा, सुनामी, रासायनिक रिसाव, प्राथमिक चिकित्सा, सुरक्षित पानी, राहत शिविर, लापता व्यक्ति या हेल्पलाइन के बारे में पूछ सकते हैं। तत्काल खतरे में 112 डायल करें।"
            else -> "I could not find an exact match for that question in the offline disaster knowledge base (1,000 verified records). Try asking about floods, cyclones, earthquakes, landslides, fire, lightning, heatwaves, cold waves, drought, tsunami, chemical leaks, first aid, emergency kits, evacuation, safe water, relief shelters, missing persons, recovery, or Indian emergency helplines. For any immediate life-threatening emergency, call 112."
        }
        return JSONObject().apply {
            put("matched", false)
            put("confidence", "fallback")
            put("score", 0.0)
            put("responseText", message)
            put("helplineShortcuts", JSONArray(listOf("112", "108", "1077")))
            put("languageUsed", lang)
            put("storageSource", "android_sqlite")
            put("fallbackReason", reason)
        }.toString()
    }

    private fun expandRomanizedQuery(query: String): String {
        val tokens = query.lowercase().split(Regex("[\\s,?.!;:/()\\-]+")).filter { it.isNotBlank() }
        val extras = tokens.mapNotNull { ROMANIZED_SYNONYMS[it] }
        return if (extras.isEmpty()) query else "$query ${extras.joinToString(" ")}"
    }

    private fun detectHintedCategories(qLower: String): Set<String> {
        val hits = mutableSetOf<String>()
        for ((cat, hints) in CATEGORY_HINTS) {
            if (hints.any { qLower.contains(it) }) {
                hits.add(cat)
            }
        }
        return hits
    }

    private fun buildSearchText(rec: DisasterKnowledgeRecord): String {
        return "${rec.question} ${rec.alternatePhrasings.joinToString(" ")} ${rec.keywords.joinToString(" ")} ${rec.category.replace("_", " ")} ${rec.intent.replace("_", " ")}"
    }

    private fun tokenize(text: String): List<String> {
        return text.lowercase()
            .replace(Regex("[?.!,;:\"'()\\[\\]{}/\\\\\\-]"), " ")
            .split(Regex("\\s+"))
            .filter { it.length >= 2 && it !in STOP_WORDS }
    }

    private fun charTrigrams(text: String): List<String> {
        val clean = text.lowercase().replace(Regex("\\s+"), " ").trim()
        if (clean.length < 3) return if (clean.isNotEmpty()) listOf(clean) else emptyList()
        val result = ArrayList<String>(clean.length)
        for (i in 0..clean.length - 3) {
            val tri = clean.substring(i, i + 3)
            if (!tri.isBlank()) result.add(tri)
        }
        return result
    }

    private fun tfidfCosine(
        aItems: List<String>,
        bItems: List<String>,
        idfMap: Map<String, Double>
    ): Double {
        if (aItems.isEmpty() || bItems.isEmpty()) return 0.0
        val aVec = HashMap<String, Double>()
        for (item in aItems) {
            aVec[item] = (aVec[item] ?: 0.0) + (idfMap[item] ?: 1.0)
        }
        val bVec = HashMap<String, Double>()
        for (item in bItems) {
            bVec[item] = (bVec[item] ?: 0.0) + (idfMap[item] ?: 1.0)
        }

        var dot = 0.0
        var normA = 0.0
        var normB = 0.0
        for ((k, v) in aVec) {
            normA += v * v
            val bv = bVec[k]
            if (bv != null) dot += v * bv
        }
        for (v in bVec.values) {
            normB += v * v
        }
        if (normA == 0.0 || normB == 0.0) return 0.0
        return dot / (sqrt(normA) * sqrt(normB))
    }
}

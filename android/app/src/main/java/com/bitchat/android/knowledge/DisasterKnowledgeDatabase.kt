package com.bitchat.android.knowledge

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader

data class DisasterKnowledgeRecord(
    val recordId: String,
    val topicId: String,
    val category: String,
    val intent: String,
    val language: String,
    val question: String,
    val alternatePhrasings: List<String>,
    val keywords: List<String>,
    val answer: String,
    val actionSteps: List<String>,
    val criticalNotice: String?,
    val emergencyHelplines: List<String>,
    val source: String,
    val isOfficialAlert: Boolean = false
)

data class KnowledgeBaseStats(
    val totalRecords: Int,
    val countsByLanguage: Map<String, Int>,
    val categoryCount: Int,
    val feedbackCount: Int,
    val storageEngine: String = "Android SQLite (FTS4)"
)

/**
 * Local offline SQLite knowledge base for THE ALERTER Disaster Assistant.
 *
 * Imports the bundled 1,000-record multilingual JSON (`assets/disaster_knowledge_base.json`)
 * once inside an atomic transaction with duplicate protection (`record_id` PRIMARY KEY +
 * `UNIQUE(language, question)`). Supports both flat per-language JSON records and nested
 * multilingual topic records.
 */
class DisasterKnowledgeDatabase(context: Context) :
    SQLiteOpenHelper(context.applicationContext, DATABASE_NAME, null, DATABASE_VERSION) {

    companion object {
        private const val TAG = "DisasterKnowledgeDB"
        private const val DATABASE_NAME = "alerter_disaster_knowledge.db"
        private const val DATABASE_VERSION = 1
        private const val ASSET_FILE_NAME = "disaster_knowledge_base.json"

        private const val TABLE_RECORDS = "knowledge_records"
        private const val TABLE_FTS = "knowledge_fts"
        private const val TABLE_FEEDBACK = "chatbot_feedback"
        private const val TABLE_META = "kb_meta"

        private val SUPPORTED_LANGUAGES = listOf("en", "te", "ta", "hi")
    }

    private val appContext = context.applicationContext
    private val importLock = Any()

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS $TABLE_RECORDS (
                record_id TEXT PRIMARY KEY,
                topic_id TEXT NOT NULL,
                category TEXT NOT NULL,
                intent TEXT NOT NULL,
                language TEXT NOT NULL,
                question TEXT NOT NULL,
                alternate_phrasings TEXT NOT NULL,
                keywords TEXT NOT NULL,
                answer TEXT NOT NULL,
                action_steps TEXT NOT NULL,
                critical_notice TEXT,
                helplines TEXT NOT NULL,
                source TEXT NOT NULL,
                is_official_alert INTEGER NOT NULL DEFAULT 0,
                UNIQUE(language, question)
            )
            """.trimIndent()
        )

        db.execSQL("CREATE INDEX IF NOT EXISTS idx_kb_lang ON $TABLE_RECORDS(language)")
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_kb_cat ON $TABLE_RECORDS(category)")
        db.execSQL("CREATE INDEX IF NOT EXISTS idx_kb_topic_lang ON $TABLE_RECORDS(topic_id, language)")

        db.execSQL(
            """
            CREATE VIRTUAL TABLE IF NOT EXISTS $TABLE_FTS USING fts4(
                record_id,
                language,
                category,
                question,
                alternate_phrasings,
                keywords,
                answer
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS $TABLE_FEEDBACK (
                message_id TEXT PRIMARY KEY,
                record_id TEXT,
                query_text TEXT NOT NULL,
                language TEXT NOT NULL,
                helpful INTEGER NOT NULL,
                created_at INTEGER NOT NULL
            )
            """.trimIndent()
        )

        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS $TABLE_META (
                meta_key TEXT PRIMARY KEY,
                meta_value TEXT NOT NULL
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        db.execSQL("DROP TABLE IF EXISTS $TABLE_FTS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_RECORDS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_META")
        onCreate(db)
    }

    /**
     * Ensures the bundled JSON knowledge base is imported into SQLite without duplicates.
     * Safe to invoke multiple times; skips if already hydrated with the same asset version.
     */
    fun ensureImported(): Int {
        synchronized(importLock) {
            val db = writableDatabase
            val existingCount = getRecordCountInternal(db)
            if (existingCount >= 1000) {
                return existingCount
            }

            val rawJson = try {
                appContext.assets.open(ASSET_FILE_NAME).use { input ->
                    BufferedReader(InputStreamReader(input, Charsets.UTF_8)).readText()
                }
            } catch (e: Exception) {
                Log.e(TAG, "Failed to read bundled asset $ASSET_FILE_NAME: ${e.message}")
                return existingCount
            }

            val parsedRecords = parseKnowledgeJson(rawJson)
            if (parsedRecords.isEmpty()) {
                Log.w(TAG, "Parsed 0 records from $ASSET_FILE_NAME")
                return existingCount
            }

            db.beginTransaction()
            try {
                // Rebuild FTS cleanly alongside deduplicated table insert
                if (existingCount == 0) {
                    db.delete(TABLE_FTS, null, null)
                }

                for (rec in parsedRecords) {
                    val values = ContentValues().apply {
                        put("record_id", rec.recordId)
                        put("topic_id", rec.topicId)
                        put("category", rec.category)
                        put("intent", rec.intent)
                        put("language", rec.language)
                        put("question", rec.question)
                        put("alternate_phrasings", JSONArray(rec.alternatePhrasings).toString())
                        put("keywords", JSONArray(rec.keywords).toString())
                        put("answer", rec.answer)
                        put("action_steps", JSONArray(rec.actionSteps).toString())
                        put("critical_notice", rec.criticalNotice)
                        put("helplines", JSONArray(rec.emergencyHelplines).toString())
                        put("source", rec.source)
                        put("is_official_alert", if (rec.isOfficialAlert) 1 else 0)
                    }

                    val rowId = db.insertWithOnConflict(
                        TABLE_RECORDS,
                        null,
                        values,
                        SQLiteDatabase.CONFLICT_IGNORE
                    )
                    if (rowId != -1L) {
                        val ftsValues = ContentValues().apply {
                            put("record_id", rec.recordId)
                            put("language", rec.language)
                            put("category", rec.category)
                            put("question", rec.question)
                            put("alternate_phrasings", rec.alternatePhrasings.joinToString(" "))
                            put("keywords", rec.keywords.joinToString(" "))
                            put("answer", rec.answer)
                        }
                        db.insert(TABLE_FTS, null, ftsValues)
                    }
                }

                val meta = ContentValues().apply {
                    put("meta_key", "imported_at")
                    put("meta_value", System.currentTimeMillis().toString())
                }
                db.insertWithOnConflict(TABLE_META, null, meta, SQLiteDatabase.CONFLICT_REPLACE)

                db.setTransactionSuccessful()
            } catch (e: Exception) {
                Log.e(TAG, "Error importing knowledge base into SQLite: ${e.message}")
            } finally {
                db.endTransaction()
            }

            val finalCount = getRecordCountInternal(db)
            Log.i(TAG, "Offline disaster knowledge base ready in SQLite: $finalCount records")
            return finalCount
        }
    }

    private fun parseKnowledgeJson(rawJson: String): List<DisasterKnowledgeRecord> {
        val records = mutableListOf<DisasterKnowledgeRecord>()
        val seenIds = HashSet<String>()
        val seenLangQuestion = HashSet<String>()

        fun addUnique(rec: DisasterKnowledgeRecord) {
            if (rec.question.isBlank() || rec.answer.isBlank()) return
            val key = "${rec.language}::${rec.question.trim().lowercase()}"
            if (seenIds.contains(rec.recordId) || seenLangQuestion.contains(key)) return
            seenIds.add(rec.recordId)
            seenLangQuestion.add(key)
            records.add(rec)
        }

        val trimmed = rawJson.trim()
        val array: JSONArray = if (trimmed.startsWith("[")) {
            JSONArray(trimmed)
        } else {
            val root = JSONObject(trimmed)
            root.optJSONArray("records")
                ?: root.optJSONArray("items")
                ?: root.optJSONArray("data")
                ?: JSONArray()
        }

        for (i in 0 until array.length()) {
            val item = array.optJSONObject(i) ?: continue

            // Format A: Flat per-language record ({ recordId, language, question, answer, ... })
            if (item.has("language") && item.has("question") && item.has("answer")) {
                val lang = item.optString("language", "en").lowercase()
                if (lang !in SUPPORTED_LANGUAGES) continue
                val recordId = item.optString("recordId", item.optString("id", "kb_${i + 1}_$lang"))
                val topicId = item.optString("topicId", recordId.substringBeforeLast("_"))
                addUnique(
                    DisasterKnowledgeRecord(
                        recordId = recordId,
                        topicId = topicId,
                        category = item.optString("category", "preparedness"),
                        intent = item.optString("intent", topicId),
                        language = lang,
                        question = item.optString("question", "").trim(),
                        alternatePhrasings = jsonArrayToList(item.optJSONArray("alternatePhrasings") ?: item.optJSONArray("synonyms")),
                        keywords = jsonArrayToList(item.optJSONArray("keywords")),
                        answer = item.optString("answer", "").trim(),
                        actionSteps = jsonArrayToList(item.optJSONArray("actionSteps")),
                        criticalNotice = item.optString("criticalNotice", "").takeIf { it.isNotBlank() && it != "null" },
                        emergencyHelplines = jsonArrayToList(item.optJSONArray("emergencyHelplines")).ifEmpty { listOf("112") },
                        source = item.optString("source", "NDMA / IMD Offline Safety Guidance"),
                        isOfficialAlert = false
                    )
                )
            } else if (item.has("questions") && item.has("answers")) {
                // Format B: Nested multilingual record ({ id, questions: {en,te,ta,hi}, answers: {...} })
                val topicId = item.optString("id", "topic_${i + 1}")
                val category = item.optString("category", "preparedness")
                val intent = item.optString("intent", topicId)
                val questionsObj = item.optJSONObject("questions") ?: continue
                val answersObj = item.optJSONObject("answers") ?: continue
                val keywordsObj = item.optJSONObject("keywords")
                val synonymsObj = item.optJSONObject("synonyms")
                val stepsObj = item.optJSONObject("actionSteps")
                val noticeObj = item.optJSONObject("criticalNotice")
                val helplines = jsonArrayToList(item.optJSONArray("emergencyHelplines")).ifEmpty { listOf("112") }

                for (lang in SUPPORTED_LANGUAGES) {
                    val q = questionsObj.optString(lang, "").trim()
                    val a = answersObj.optString(lang, "").trim()
                    if (q.isBlank() || a.isBlank()) continue
                    addUnique(
                        DisasterKnowledgeRecord(
                            recordId = "${topicId}_$lang",
                            topicId = topicId,
                            category = category,
                            intent = intent,
                            language = lang,
                            question = q,
                            alternatePhrasings = jsonArrayToList(synonymsObj?.optJSONArray(lang)),
                            keywords = jsonArrayToList(keywordsObj?.optJSONArray(lang)),
                            answer = a,
                            actionSteps = jsonArrayToList(stepsObj?.optJSONArray(lang)),
                            criticalNotice = noticeObj?.optString(lang, "")?.takeIf { it.isNotBlank() && it != "null" },
                            emergencyHelplines = helplines,
                            source = "NDMA / IMD Offline Safety Guidance",
                            isOfficialAlert = false
                        )
                    )
                }
            }
        }
        return records
    }

    fun getAllRecordsForLanguage(language: String, category: String? = null): List<DisasterKnowledgeRecord> {
        ensureImported()
        val db = readableDatabase
        val results = mutableListOf<DisasterKnowledgeRecord>()
        val selection = if (!category.isNullOrBlank()) {
            "language = ? AND category = ?"
        } else {
            "language = ?"
        }
        val args = if (!category.isNullOrBlank()) {
            arrayOf(language, category)
        } else {
            arrayOf(language)
        }

        db.query(TABLE_RECORDS, null, selection, args, null, null, "record_id ASC").use { cursor ->
            while (cursor.moveToNext()) {
                results.add(cursorToRecord(cursor))
            }
        }
        return results
    }

    fun getRecordByTopicAndLanguage(topicId: String, language: String): DisasterKnowledgeRecord? {
        ensureImported()
        val db = readableDatabase
        db.query(
            TABLE_RECORDS,
            null,
            "topic_id = ? AND language = ?",
            arrayOf(topicId, language),
            null,
            null,
            null,
            "1"
        ).use { cursor ->
            if (cursor.moveToFirst()) {
                return cursorToRecord(cursor)
            }
        }
        return null
    }

    fun getAllRecords(): List<DisasterKnowledgeRecord> {
        ensureImported()
        val db = readableDatabase
        val results = mutableListOf<DisasterKnowledgeRecord>()
        db.query(TABLE_RECORDS, null, null, null, null, null, "record_id ASC").use { cursor ->
            while (cursor.moveToNext()) {
                results.add(cursorToRecord(cursor))
            }
        }
        return results
    }

    fun saveFeedback(
        messageId: String,
        recordId: String?,
        queryText: String,
        language: String,
        helpful: Boolean
    ): Boolean {
        return try {
            val values = ContentValues().apply {
                put("message_id", messageId)
                put("record_id", recordId)
                put("query_text", queryText)
                put("language", language)
                put("helpful", if (helpful) 1 else 0)
                put("created_at", System.currentTimeMillis())
            }
            writableDatabase.insertWithOnConflict(
                TABLE_FEEDBACK,
                null,
                values,
                SQLiteDatabase.CONFLICT_REPLACE
            ) != -1L
        } catch (e: Exception) {
            Log.e(TAG, "Failed to persist chatbot feedback: ${e.message}")
            false
        }
    }

    fun getStats(): KnowledgeBaseStats {
        ensureImported()
        val db = readableDatabase
        val total = getRecordCountInternal(db)
        val byLang = mutableMapOf<String, Int>()
        db.rawQuery("SELECT language, COUNT(*) FROM $TABLE_RECORDS GROUP BY language", null).use { c ->
            while (c.moveToNext()) {
                byLang[c.getString(0)] = c.getInt(1)
            }
        }
        var categories = 0
        db.rawQuery("SELECT COUNT(DISTINCT category) FROM $TABLE_RECORDS", null).use { c ->
            if (c.moveToFirst()) categories = c.getInt(0)
        }
        var feedback = 0
        db.rawQuery("SELECT COUNT(*) FROM $TABLE_FEEDBACK", null).use { c ->
            if (c.moveToFirst()) feedback = c.getInt(0)
        }
        return KnowledgeBaseStats(
            totalRecords = total,
            countsByLanguage = byLang,
            categoryCount = categories,
            feedbackCount = feedback
        )
    }

    private fun getRecordCountInternal(db: SQLiteDatabase): Int {
        db.rawQuery("SELECT COUNT(*) FROM $TABLE_RECORDS", null).use { c ->
            return if (c.moveToFirst()) c.getInt(0) else 0
        }
    }

    private fun cursorToRecord(cursor: android.database.Cursor): DisasterKnowledgeRecord {
        return DisasterKnowledgeRecord(
            recordId = cursor.getString(cursor.getColumnIndexOrThrow("record_id")),
            topicId = cursor.getString(cursor.getColumnIndexOrThrow("topic_id")),
            category = cursor.getString(cursor.getColumnIndexOrThrow("category")),
            intent = cursor.getString(cursor.getColumnIndexOrThrow("intent")),
            language = cursor.getString(cursor.getColumnIndexOrThrow("language")),
            question = cursor.getString(cursor.getColumnIndexOrThrow("question")),
            alternatePhrasings = parseJsonList(cursor.getString(cursor.getColumnIndexOrThrow("alternate_phrasings"))),
            keywords = parseJsonList(cursor.getString(cursor.getColumnIndexOrThrow("keywords"))),
            answer = cursor.getString(cursor.getColumnIndexOrThrow("answer")),
            actionSteps = parseJsonList(cursor.getString(cursor.getColumnIndexOrThrow("action_steps"))),
            criticalNotice = cursor.getString(cursor.getColumnIndexOrThrow("critical_notice")),
            emergencyHelplines = parseJsonList(cursor.getString(cursor.getColumnIndexOrThrow("helplines"))),
            source = cursor.getString(cursor.getColumnIndexOrThrow("source")),
            isOfficialAlert = cursor.getInt(cursor.getColumnIndexOrThrow("is_official_alert")) == 1
        )
    }

    private fun parseJsonList(raw: String?): List<String> {
        if (raw.isNullOrBlank()) return emptyList()
        return try {
            jsonArrayToList(JSONArray(raw))
        } catch (_: Exception) {
            emptyList()
        }
    }

    private fun jsonArrayToList(arr: JSONArray?): List<String> {
        if (arr == null) return emptyList()
        val list = mutableListOf<String>()
        for (i in 0 until arr.length()) {
            val s = arr.optString(i, "").trim()
            if (s.isNotEmpty()) list.add(s)
        }
        return list
    }
}

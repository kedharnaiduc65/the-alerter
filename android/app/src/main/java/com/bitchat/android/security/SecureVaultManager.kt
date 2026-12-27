package com.bitchat.android.security

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyInfo
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec

/**
 * Hardware-backed Android Keystore AES-256-GCM vault for THE ALERTER.
 *
 * Design guarantees:
 * - Master key is generated and stored inside AndroidKeyStore (never exported to JS or disk).
 * - Uses AES/GCM/NoPadding with a fresh 96-bit random IV per encryption and 128-bit auth tag.
 * - Envelope format: {"v":1,"kid":"<keyAlias>","iv":"<b64>","ct":"<b64>","aad":"<keyName>"}.
 *   Binding the record key name as GCM Additional Authenticated Data (AAD) prevents record-swap attacks.
 * - Never logs plaintext values, keys, or personal/medical data.
 * - Supports key rotation, individual record deletion, full vault wipe, and honest hardware status reporting.
 */
class SecureVaultManager(private val context: Context) {

    companion object {
        private const val ANDROID_KEYSTORE = "AndroidKeyStore"
        private const val PREFS_NAME = "alerter_secure_vault"
        private const val META_KEY_ACTIVE_ALIAS = "__alerter_active_key_alias__"
        private const val META_KEY_VERSION = "__alerter_vault_version__"
        private const val KEY_ALIAS_PREFIX = "the_alerter_vault_aes256_v"
        private const val DEFAULT_KEY_VERSION = 1
        private const val TRANSFORMATION = "AES/GCM/NoPadding"
        private const val GCM_TAG_LENGTH_BITS = 128
        private const val GCM_IV_LENGTH_BYTES = 12
        private const val MAX_KEY_NAME_LENGTH = 96
        private const val MAX_VALUE_BYTES = 256 * 1024 // 256 KB per record
        private val VALID_KEY_REGEX = Regex("^[a-zA-Z0-9._:-]{1,96}$")
    }

    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val keyStore: KeyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
    private val lock = Any()

    private fun currentKeyVersion(): Int = prefs.getInt(META_KEY_VERSION, DEFAULT_KEY_VERSION)

    private fun activeKeyAlias(): String {
        val stored = prefs.getString(META_KEY_ACTIVE_ALIAS, null)
        return if (!stored.isNullOrBlank() && stored.startsWith(KEY_ALIAS_PREFIX)) {
            stored
        } else {
            "$KEY_ALIAS_PREFIX${currentKeyVersion()}"
        }
    }

    private fun validateRecordKey(key: String) {
        require(key.length <= MAX_KEY_NAME_LENGTH && VALID_KEY_REGEX.matches(key)) {
            "Invalid vault record key format"
        }
        require(!key.startsWith("__alerter_")) {
            "Reserved vault metadata key"
        }
    }

    private fun getOrCreateKey(alias: String): SecretKey {
        synchronized(lock) {
            val existing = keyStore.getKey(alias, null)
            if (existing is SecretKey) {
                return existing
            }
            val keyGenerator = KeyGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_AES,
                ANDROID_KEYSTORE
            )
            val builder = KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P &&
                context.packageManager.hasSystemFeature(PackageManager.FEATURE_STRONGBOX_KEYSTORE)
            ) {
                // Prefer StrongBox when hardware supports it; gracefully fall back to TEE otherwise
                try {
                    builder.setIsStrongBoxBacked(true)
                    keyGenerator.init(builder.build())
                    return keyGenerator.generateKey()
                } catch (_: Exception) {
                    builder.setIsStrongBoxBacked(false)
                }
            }

            keyGenerator.init(builder.build())
            return keyGenerator.generateKey()
        }
    }

    private fun getExistingKey(alias: String): SecretKey? {
        return try {
            keyStore.getKey(alias, null) as? SecretKey
        } catch (_: Exception) {
            null
        }
    }

    /**
     * Encrypts and stores a UTF-8 string under the given record key.
     * Returns JSON status {"ok": true} or {"ok": false, "error": "..."}.
     */
    fun put(key: String, plaintext: String): String {
        return try {
            validateRecordKey(key)
            val bytes = plaintext.toByteArray(StandardCharsets.UTF_8)
            require(bytes.size <= MAX_VALUE_BYTES) { "Record exceeds maximum allowed size" }

            synchronized(lock) {
                val alias = activeKeyAlias()
                val secretKey = getOrCreateKey(alias)
                val cipher = Cipher.getInstance(TRANSFORMATION)
                cipher.init(Cipher.ENCRYPT_MODE, secretKey)
                val iv = cipher.iv
                require(iv != null && iv.size == GCM_IV_LENGTH_BYTES) {
                    "Keystore produced unexpected IV length"
                }
                cipher.updateAAD(key.toByteArray(StandardCharsets.UTF_8))
                val ciphertext = cipher.doFinal(bytes)

                val envelope = JSONObject().apply {
                    put("v", 1)
                    put("kid", alias)
                    put("iv", Base64.encodeToString(iv, Base64.NO_WRAP))
                    put("ct", Base64.encodeToString(ciphertext, Base64.NO_WRAP))
                }

                val committed = prefs.edit()
                    .putString(META_KEY_ACTIVE_ALIAS, alias)
                    .putString(key, envelope.toString())
                    .commit()

                JSONObject().apply {
                    put("ok", committed)
                    if (!committed) put("error", "storage_commit_failed")
                }.toString()
            }
        } catch (e: Exception) {
            JSONObject().apply {
                put("ok", false)
                put("error", e.javaClass.simpleName)
            }.toString()
        }
    }

    /**
     * Decrypts and returns the UTF-8 string stored under the given record key.
     * Returns JSON {"ok": true, "found": true, "value": "..."},
     * {"ok": true, "found": false}, or {"ok": false, "error": "tampered_or_missing_key"}.
     */
    fun get(key: String): String {
        return try {
            validateRecordKey(key)
            val rawEnvelope = prefs.getString(key, null)
                ?: return JSONObject().apply {
                    put("ok", true)
                    put("found", false)
                }.toString()

            val env = JSONObject(rawEnvelope)
            if (env.optInt("v", -1) != 1) {
                return JSONObject().apply {
                    put("ok", false)
                    put("error", "unsupported_envelope_version")
                }.toString()
            }

            val alias = env.optString("kid", "")
            val ivB64 = env.optString("iv", "")
            val ctB64 = env.optString("ct", "")
            if (alias.isBlank() || ivB64.isBlank() || ctB64.isBlank()) {
                return JSONObject().apply {
                    put("ok", false)
                    put("error", "corrupted_envelope")
                }.toString()
            }

            val secretKey = getExistingKey(alias)
                ?: return JSONObject().apply {
                    put("ok", false)
                    put("error", "missing_keystore_key")
                }.toString()

            val iv = Base64.decode(ivB64, Base64.NO_WRAP)
            val ciphertext = Base64.decode(ctB64, Base64.NO_WRAP)
            if (iv.size != GCM_IV_LENGTH_BYTES || ciphertext.isEmpty()) {
                return JSONObject().apply {
                    put("ok", false)
                    put("error", "invalid_ciphertext_format")
                }.toString()
            }

            val cipher = Cipher.getInstance(TRANSFORMATION)
            cipher.init(Cipher.DECRYPT_MODE, secretKey, GCMParameterSpec(GCM_TAG_LENGTH_BITS, iv))
            cipher.updateAAD(key.toByteArray(StandardCharsets.UTF_8))
            val plaintextBytes = cipher.doFinal(ciphertext)

            JSONObject().apply {
                put("ok", true)
                put("found", true)
                put("value", String(plaintextBytes, StandardCharsets.UTF_8))
            }.toString()
        } catch (_: javax.crypto.AEADBadTagException) {
            JSONObject().apply {
                put("ok", false)
                put("error", "authentication_tag_mismatch")
            }.toString()
        } catch (e: Exception) {
            JSONObject().apply {
                put("ok", false)
                put("error", e.javaClass.simpleName)
            }.toString()
        }
    }

    fun delete(key: String): Boolean {
        return try {
            validateRecordKey(key)
            prefs.edit().remove(key).commit()
        } catch (_: Exception) {
            false
        }
    }

    /**
     * Rotates to a new 256-bit Android Keystore AES-GCM key and re-encrypts all readable records.
     */
    fun rotateKey(): String {
        return synchronized(lock) {
            try {
                val oldAlias = activeKeyAlias()
                val nextVersion = currentKeyVersion() + 1
                val newAlias = "$KEY_ALIAS_PREFIX$nextVersion"
                val newKey = getOrCreateKey(newAlias)

                val allEntries = prefs.all.filterKeys { !it.startsWith("__alerter_") }
                val editor = prefs.edit()
                var migrated = 0

                for ((k, rawVal) in allEntries) {
                    if (rawVal !is String) continue
                    val getResult = JSONObject(get(k))
                    if (getResult.optBoolean("ok", false) && getResult.optBoolean("found", false)) {
                        val plaintext = getResult.optString("value", "")
                        val cipher = Cipher.getInstance(TRANSFORMATION)
                        cipher.init(Cipher.ENCRYPT_MODE, newKey)
                        cipher.updateAAD(k.toByteArray(StandardCharsets.UTF_8))
                        val ciphertext = cipher.doFinal(plaintext.toByteArray(StandardCharsets.UTF_8))
                        val envelope = JSONObject().apply {
                            put("v", 1)
                            put("kid", newAlias)
                            put("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
                            put("ct", Base64.encodeToString(ciphertext, Base64.NO_WRAP))
                        }
                        editor.putString(k, envelope.toString())
                        migrated++
                    }
                }

                editor.putInt(META_KEY_VERSION, nextVersion)
                editor.putString(META_KEY_ACTIVE_ALIAS, newAlias)
                val committed = editor.commit()

                if (committed && oldAlias != newAlias) {
                    try {
                        if (keyStore.containsAlias(oldAlias)) {
                            keyStore.deleteEntry(oldAlias)
                        }
                    } catch (_: Exception) {
                    }
                }

                JSONObject().apply {
                    put("ok", committed)
                    put("keyVersion", nextVersion)
                    put("reencryptedCount", migrated)
                }.toString()
            } catch (e: Exception) {
                JSONObject().apply {
                    put("ok", false)
                    put("error", e.javaClass.simpleName)
                }.toString()
            }
        }
    }

    /**
     * Destroys all encrypted records and deletes the vault's Android Keystore master keys.
     */
    fun clearAll(): Boolean {
        return synchronized(lock) {
            try {
                val aliasesToDelete = mutableListOf<String>()
                val aliases = keyStore.aliases()
                while (aliases.hasMoreElements()) {
                    val alias = aliases.nextElement()
                    if (alias.startsWith(KEY_ALIAS_PREFIX)) {
                        aliasesToDelete.add(alias)
                    }
                }
                val cleared = prefs.edit().clear().commit()
                for (alias in aliasesToDelete) {
                    try {
                        keyStore.deleteEntry(alias)
                    } catch (_: Exception) {
                    }
                }
                cleared
            } catch (_: Exception) {
                false
            }
        }
    }

    /**
     * Reports accurate runtime Keystore capabilities without exposing key material.
     */
    fun getSecurityStatus(): JSONObject {
        val status = JSONObject()
        return try {
            val alias = activeKeyAlias()
            val secretKey = getOrCreateKey(alias)
            var hardwareBacked = false
            var securityLevel = "software"

            try {
                val factory = SecretKeyFactory.getInstance(secretKey.algorithm, ANDROID_KEYSTORE)
                val keyInfo = factory.getKeySpec(secretKey, KeyInfo::class.java) as KeyInfo
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    when (keyInfo.securityLevel) {
                        KeyProperties.SECURITY_LEVEL_STRONGBOX -> {
                            hardwareBacked = true
                            securityLevel = "strongbox"
                        }
                        KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT -> {
                            hardwareBacked = true
                            securityLevel = "tee"
                        }
                        else -> {
                            hardwareBacked = false
                            securityLevel = "software"
                        }
                    }
                } else {
                    @Suppress("DEPRECATION")
                    hardwareBacked = keyInfo.isInsideSecureHardware
                    securityLevel = if (hardwareBacked) "hardware" else "software"
                }
            } catch (_: Exception) {
            }

            val recordCount = prefs.all.keys.count { !it.startsWith("__alerter_") }
            status.put("vaultAvailable", true)
            status.put("algorithm", "AES-256-GCM")
            status.put("keyStorage", "Android Keystore")
            status.put("hardwareBacked", hardwareBacked)
            status.put("securityLevel", securityLevel)
            status.put("keyVersion", currentKeyVersion())
            status.put("recordCount", recordCount)
            status.put("randomSource", SecureRandom().algorithm)
            status
        } catch (e: Exception) {
            status.put("vaultAvailable", false)
            status.put("error", e.javaClass.simpleName)
            status
        }
    }
}

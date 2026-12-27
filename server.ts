import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers (required for accurate client IP rate limiting in cloud hosting)
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Strict body size limit to prevent oversized payload DoS
app.use(express.json({ limit: '16kb' }));

// Security response headers (note: X-Frame-Options omitted to support AI Studio preview iframe)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// Simple sliding-window in-memory rate limiter for API routes (per IP)
interface RateEntry {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateEntry>();

function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${bucketName}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);

    if (!existing || now > existing.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      // Bound map growth under high cardinality
      if (rateBuckets.size > 5000) {
        for (const [k, v] of rateBuckets.entries()) {
          if (now > v.resetAt) rateBuckets.delete(k);
        }
      }
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests. Please wait before trying again.',
        retryAfterSeconds,
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

const assistantLimiter = createRateLimiter('assistant', 20, 60_000);
const authLimiter = createRateLimiter('auth', 5, 60_000);

const VALID_LANGUAGES = new Set(['en', 'te', 'ta', 'hi']);
const VALID_CATEGORIES = new Set([
  'general',
  'flood',
  'cyclone',
  'earthquake',
  'landslide',
  'fire',
  'wildfire',
  'lightning',
  'heatwave',
  'cold_wave',
  'drought',
  'tsunami',
  'chemical',
  'first_aid',
  'preparedness',
  'evacuation',
  'shelter',
  'water',
  'contacts',
  'recovery',
]);
const PHONE_REGEX = /^\+?[0-9]{10,15}$/;

// Initialize GoogleGenAI SDK (server-side only, using GEMINI_API_KEY from environment)
let genAI: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.log('[Server] Online assistant service initialized.');
  } else {
    console.warn('[Server] Online AI key not configured; offline guidance remains active.');
  }
} catch {
  console.warn('[Server] Could not initialize online assistant service.');
}

// Health check endpoint (minimal surface — never exposes env vars or secrets)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    aiAvailable: !!genAI,
    otpProviderConfigured: Boolean(process.env.OTP_PROVIDER_ENABLED === 'true' && process.env.SMS_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// -----------------------------------------------------------------
// Authentication Backend Boundary (Fail-Closed — No Fake OTPs!)
// -----------------------------------------------------------------

app.get('/api/auth/status', (_req: Request, res: Response) => {
  const otpConfigured = Boolean(
    process.env.OTP_PROVIDER_ENABLED === 'true' &&
      process.env.SMS_API_KEY &&
      process.env.SMS_SENDER_ID
  );
  res.json({
    serverAuthConfigured: otpConfigured,
    otpProviderConfigured: otpConfigured,
    providerName: otpConfigured ? process.env.OTP_PROVIDER_NAME || 'Configured SMS Provider' : undefined,
    message: otpConfigured
      ? 'Server-side OTP verification provider is configured.'
      : 'No SMS/OTP authentication provider is configured on this server. Offline guest mode, emergency guides, and 112 calling remain available without login.',
  });
});

app.post('/api/auth/request-otp', authLimiter, (req: Request, res: Response): void => {
  const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.replace(/[^\d+]/g, '') : '';
  if (!PHONE_REGEX.test(rawPhone)) {
    res.status(400).json({ error: 'Invalid mobile phone number format.' });
    return;
  }

  const otpConfigured = Boolean(
    process.env.OTP_PROVIDER_ENABLED === 'true' &&
      process.env.SMS_API_KEY &&
      process.env.SMS_SENDER_ID
  );

  if (!otpConfigured) {
    res.status(503).json({
      error: 'SMS OTP verification is not configured on this server yet. No verification code was sent.',
      available: false,
    });
    return;
  }

  // Real provider dispatch hook should be connected here (e.g., Twilio Verify / MSG91 / Firebase Auth).
  res.status(503).json({
    error: 'Configured SMS provider adapter is not yet connected in this build.',
    available: false,
  });
});

app.post('/api/auth/verify-otp', authLimiter, (req: Request, res: Response): void => {
  const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.replace(/[^\d+]/g, '') : '';
  const rawOtp = typeof req.body?.otp === 'string' ? req.body.otp.replace(/\D/g, '') : '';

  if (!PHONE_REGEX.test(rawPhone) || !/^\d{6}$/.test(rawOtp)) {
    res.status(400).json({ error: 'Invalid phone number or verification code format.' });
    return;
  }

  const otpConfigured = Boolean(
    process.env.OTP_PROVIDER_ENABLED === 'true' &&
      process.env.SMS_API_KEY &&
      process.env.SMS_SENDER_ID
  );

  if (!otpConfigured) {
    res.status(503).json({
      verified: false,
      error: 'SMS OTP verification backend is not configured. Phone number cannot be verified.',
    });
    return;
  }

  // Fail closed until real provider verification is implemented
  res.status(503).json({
    verified: false,
    error: 'Verification adapter is not yet connected.',
  });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// -----------------------------------------------------------------
// Disaster Assistant Online AI Endpoint (Validated, Rate-Limited, Timeout-Bounded)
// -----------------------------------------------------------------
app.post('/api/assistant', assistantLimiter, async (req: Request, res: Response): Promise<void> => {
  const rawQuery = req.body?.query;
  const rawLanguage = typeof req.body?.language === 'string' ? req.body.language.toLowerCase() : 'en';
  const rawCategory = typeof req.body?.category === 'string' ? req.body.category.toLowerCase() : 'general';

  if (!rawQuery || typeof rawQuery !== 'string') {
    res.status(400).json({ error: 'Query parameter is required' });
    return;
  }

  // eslint-disable-next-line no-control-regex
  const query = rawQuery.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (query.length < 2 || query.length > 500) {
    res.status(400).json({ error: 'Query must be between 2 and 500 characters.' });
    return;
  }

  const language = VALID_LANGUAGES.has(rawLanguage) ? rawLanguage : 'en';
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'general';

  if (!genAI) {
    res.status(503).json({
      error: 'Online AI service is not configured.',
      available: false,
    });
    return;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const langInstructions: Record<string, string> = {
      te: 'Respond in Telugu (తెలుగు). Use clear, disaster-safety Telugu vocabulary.',
      ta: 'Respond in Tamil (தமிழ்). Use clear, disaster-safety Tamil vocabulary.',
      hi: 'Respond in Hindi (हिंदी). Use clear, disaster-safety Hindi vocabulary.',
      en: 'Respond in English. Use clear, direct disaster-safety language.',
    };

    const langInstruction = langInstructions[language] || langInstructions.en;

    const systemPrompt = `You are THE ALERTER Disaster Assistant, an authoritative emergency response advisor for India.
Follow these rules strictly:
1. Provide concise, lifesaving, actionable emergency instructions based on National Disaster Management Authority (NDMA) and IMD protocols.
2. Never fabricate live official disaster alerts, live weather readings, or claim that rescue services have been contacted.
3. Structure your response into:
   - Immediate Actions (what to do RIGHT NOW in 2-4 bullet points)
   - Do's and Don'ts
   - Emergency Contacts (mention 112 National Emergency Helpline and 1077 District Control Room)
4. ${langInstruction}
5. Keep the tone calm, urgent, and practical. No filler or corporate greetings.`;

    const modelName = 'gemini-4-hydrogen';
    const generatePromise = genAI.models.generateContent({
      model: modelName,
      contents: `User Question: ${query}\nHazard Category: ${category}`,
      config: {
        systemInstruction: systemPrompt,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        const timeoutErr = new Error('Online AI service request timed out (25s)');
        timeoutErr.name = 'TimeoutError';
        reject(timeoutErr);
      }, 25000);
    });

    const response = await Promise.race([generatePromise, timeoutPromise]);
    if (timeoutId) clearTimeout(timeoutId);
    const aiText = (response.text || '').slice(0, 8000);

    res.json({
      success: true,
      source: modelName,
      text: aiText,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    if (timeoutId) clearTimeout(timeoutId);
    const isTimeout = err?.name === 'TimeoutError';
    // Log error class/timeout only — never log user query content
    console.warn('[Server] Assistant API error:', isTimeout ? 'timeout_25s' : err?.name || 'upstream_error');
    res.status(isTimeout ? 504 : 502).json({
      error: isTimeout ? 'Online AI service timed out' : 'Online AI service unavailable',
      available: false,
    });
  }
});

// Malformed JSON body error handler (prevents leaking stack traces)
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (err && err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload too large.' });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON request body.' });
    return;
  }
  next(err);
});

async function startServer() {
  if (!isProduction) {
    process.env.DISABLE_HMR = 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8 client still emits transport.connect() in middlewareMode; disable it cleanly
    // while keeping updateStyle, removeStyle, injectQuery, createHotContext, and ErrorOverlay intact.
    app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in preview middlewareMode */'
        );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-store');
        res.send(patched);
      } catch {
        next();
      }
    });

    app.use(vite.middlewares);
    console.log('[Server] Vite middleware mounted for development (HMR WebSocket disabled).');
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
    console.log('[Server] Static build served from /dist.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] THE ALERTER server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(() => {
  console.error('[Server] Failed to start server.');
  process.exit(1);
});

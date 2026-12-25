import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '8mb' }));

// Simple per-IP in-memory rate limiter for AI endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;

function rateLimitAI(req: Request, res: Response, next: NextFunction) {
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and try again.' });
  }
  bucket.count += 1;
  return next();
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', app: 'Kharcha 2.0', timestamp: new Date().toISOString() });
});

app.post('/api/ai/insights', rateLimitAI, async (req: Request, res: Response) => {
  try {
    const { summary, language } = req.body as {
      summary?: {
        totalIncome: number;
        totalExpenses: number;
        monthlyBudget: number;
        topCategories: Array<{ category: string; amount: number }>;
        upcomingBillsTotal: number;
        udhaarReceivable: number;
        udhaarPayable: number;
        transactionCount: number;
        recurringCandidates?: string[];
      };
      language?: 'en' | 'hi';
    };

    if (!summary || typeof summary.totalExpenses !== 'number') {
      return res.status(400).json({ error: 'Invalid financial summary payload.' });
    }

    const ai = getGeminiClient();
    const langInstruction =
      language === 'hi'
        ? 'Respond in simple, clear Hindi (Devanagari script) using INR (₹) formatting.'
        : 'Respond in clear, practical Indian English using INR (₹) formatting.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `You are a helpful personal finance analyst for Indian households using the Kharcha 2.0 app. ${langInstruction} Be concise, realistic, and never claim guaranteed returns or licensed financial advice. All insights must be framed as estimates based strictly on the provided numbers.`,
      input: `Analyze this monthly financial snapshot and return structured insights:\n${JSON.stringify(summary)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            overspendingRisk: { type: 'string', enum: ['low', 'moderate', 'high'] },
            insights: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  detail: { type: 'string' },
                  type: { type: 'string', enum: ['tip', 'warning', 'saving', 'pattern'] },
                },
                required: ['title', 'detail', 'type'],
              },
            },
            estimatedMonthlySavingPotential: { type: 'number' },
            disclaimer: { type: 'string' },
          },
          required: ['headline', 'overspendingRisk', 'insights', 'estimatedMonthlySavingPotential', 'disclaimer'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Empty response from insights model.' });
    }
    const parsed = JSON.parse(rawText);
    return res.json(parsed);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to generate insights.';
    return res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/receipt', rateLimitAI, async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType } = req.body as { imageBase64?: string; mimeType?: string };
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Missing receipt image data.' });
    }
    const allowedMime = ['image/jpeg', 'image/png', 'image/webp'];
    const safeMime = allowedMime.includes(mimeType || '') ? (mimeType as string) : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (cleanBase64.length > 6_000_000) {
      return res.status(413).json({ error: 'Receipt image is too large. Please upload under 4MB.' });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Extract receipt or bill details accurately for an Indian personal finance app. Return best-effort JSON. If a field is unclear, make a conservative blank/default. Categories must match one of: Food, Grocery, Shopping, Travel, Petrol, Electricity, Mobile Recharge, Internet, Rent, Education, Medical, Entertainment, Insurance, EMI, Personal Care, Other.',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: 'Extract total amount (INR number), date (YYYY-MM-DD), merchant/title, category, paymentMethod (Cash/UPI/Bank Transfer/Debit Card/Credit Card/Wallet/Other), and short notes.',
        },
      ],
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            amount: { type: 'number' },
            date: { type: 'string' },
            category: { type: 'string' },
            paymentMethod: { type: 'string' },
            notes: { type: 'string' },
          },
          required: ['title', 'amount', 'category'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Could not extract details from this receipt.' });
    }
    return res.json(JSON.parse(rawText));
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Receipt scanning failed.';
    return res.status(500).json({ error: msg });
  }
});

app.post('/api/ai/parse-voice', rateLimitAI, async (req: Request, res: Response) => {
  try {
    const { transcript, today } = req.body as { transcript?: string; today?: string };
    if (!transcript || typeof transcript !== 'string' || transcript.trim().length < 2) {
      return res.status(400).json({ error: 'Please provide a spoken or typed expense sentence.' });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `You parse short Indian English, Hindi, or Hinglish expense/income commands into structured JSON. Today's date is ${today || new Date().toISOString().slice(0, 10)}. Categories for expense: Food, Grocery, Shopping, Travel, Petrol, Electricity, Mobile Recharge, Internet, Rent, Education, Medical, Entertainment, Insurance, EMI, Personal Care, Other. Categories for income: Salary, Business, Freelancing, Rental, Interest, Other Income. Payment methods: Cash, UPI, Bank Transfer, Debit Card, Credit Card, Wallet, Other.`,
      input: `Parse this transaction command: "${transcript.slice(0, 300)}"`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['expense', 'income', 'transfer'] },
            amount: { type: 'number' },
            title: { type: 'string' },
            category: { type: 'string' },
            paymentMethod: { type: 'string' },
            date: { type: 'string' },
            notes: { type: 'string' },
          },
          required: ['type', 'amount', 'title', 'category', 'paymentMethod', 'date'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Could not parse voice command.' });
    }
    return res.json(JSON.parse(rawText));
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Voice parsing failed.';
    return res.status(500).json({ error: msg });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kharcha 2.0 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

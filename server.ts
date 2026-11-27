import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeNumber(val: unknown, min: number, max: number, fallback: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function extractGeminiError(err: unknown): { status: number; code: string; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
    return { status: 403, code: 'PERMISSION_DENIED', message: 'API key permission denied. Verify GEMINI_API_KEY in Secrets.' };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, code: 'RATE_LIMITED', message: 'AI quota reached temporarily. Please try again shortly.' };
  }
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) {
    return { status: 400, code: 'INVALID_REQUEST', message: 'Invalid AI request or API key configuration.' };
  }
  return { status: 500, code: 'AI_UPSTREAM_ERROR', message: 'Unable to reach AI planning service.' };
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    const ai = getAIClient();
    res.json({
      ok: true,
      aiConfigured: ai !== null,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/ai/plan', async (req, res) => {
    const ai = getAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const body = req.body ?? {};
    const language = body.language === 'fa' ? 'fa' : 'en';
    const role = sanitizeText(body.role, 40) || 'personal';
    const todayDate = sanitizeText(body.todayDate, 20) || new Date().toISOString().slice(0, 10);
    const availableMinutes = sanitizeNumber(body.availableMinutes, 30, 960, 240);
    const rawTasks = Array.isArray(body.tasks) ? body.tasks.slice(0, 25) : [];

    if (rawTasks.length === 0) {
      res.status(400).json({
        error: 'NO_TASKS',
        message: 'At least one active task is required to generate a schedule.',
      });
      return;
    }

    const tasks = rawTasks.map((t: Record<string, unknown>) => ({
      id: sanitizeText(t.id, 80),
      title: sanitizeText(t.title, 140),
      priority: sanitizeText(t.priority, 20),
      dueDate: sanitizeText(t.dueDate, 20),
      estimatedMinutes: sanitizeNumber(t.estimatedMinutes, 5, 480, 30),
      category: sanitizeText(t.category, 60),
    }));

    const langInstruction =
      language === 'fa'
        ? 'Respond strictly in natural, fluent Persian (Farsi). Keep taskId exact from input.'
        : 'Respond strictly in clear, concise English. Keep taskId exact from input.';

    const prompt = [
      `Create a realistic daily plan for ${todayDate}.`,
      `User role profile: ${role}.`,
      `Available focus budget today: ${availableMinutes} minutes.`,
      `Pending tasks JSON: ${JSON.stringify(tasks)}`,
      'Prioritize urgent/overdue items first, sequence deep work before routine admin, and leave realistic buffer time.',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: `You are FlowTask AI Planner, an expert productivity coach. ${langInstruction}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: '2-sentence overview of today plan.' },
              focusScoreNote: { type: Type.STRING, description: 'Short realistic workload assessment.' },
              timeBlocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    taskId: { type: Type.STRING },
                    taskTitle: { type: Type.STRING },
                    suggestedTime: { type: Type.STRING, description: 'Time range e.g. 09:00 - 09:45' },
                    durationMinutes: { type: Type.INTEGER },
                    reason: { type: Type.STRING },
                  },
                  required: ['taskId', 'taskTitle', 'suggestedTime', 'durationMinutes', 'reason'],
                },
              },
              tips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summary', 'focusScoreNote', 'timeBlocks', 'tips'],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.code, message: info.message });
    }
  });

  app.post('/api/ai/breakdown', async (req, res) => {
    const ai = getAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const body = req.body ?? {};
    const language = body.language === 'fa' ? 'fa' : 'en';
    const title = sanitizeText(body.title, 180);
    const description = sanitizeText(body.description, 500);
    const role = sanitizeText(body.role, 40) || 'personal';
    const estimatedMinutes = sanitizeNumber(body.estimatedMinutes, 5, 480, 45);

    if (!title) {
      res.status(400).json({ error: 'TITLE_REQUIRED', message: 'Task title is required.' });
      return;
    }

    const langInstruction =
      language === 'fa'
        ? 'Write all subtasks and advice in natural, clear Persian (Farsi).'
        : 'Write all subtasks and advice in natural, clear English.';

    const prompt = [
      `Break down this task into 3 to 6 concrete, actionable subtasks.`,
      `User role: ${role}`,
      `Task title: ${title}`,
      description ? `Task notes: ${description}` : '',
      `Current estimate: ${estimatedMinutes} minutes.`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: `You are FlowTask Task Architect. ${langInstruction}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subtasks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              suggestedMinutes: { type: Type.INTEGER },
              tip: { type: Type.STRING },
            },
            required: ['subtasks', 'suggestedMinutes', 'tip'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.code, message: info.message });
    }
  });

  app.post('/api/ai/insights', async (req, res) => {
    const ai = getAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const body = req.body ?? {};
    const language = body.language === 'fa' ? 'fa' : 'en';
    const role = sanitizeText(body.role, 40) || 'personal';
    const metrics = body.metrics && typeof body.metrics === 'object' ? body.metrics : {};

    const langInstruction =
      language === 'fa'
        ? 'Respond strictly in natural, encouraging Persian (Farsi).'
        : 'Respond strictly in clear, actionable English.';

    const prompt = [
      `Analyze the user's real productivity data and provide grounded coaching.`,
      `User role: ${role}`,
      `Metrics JSON: ${JSON.stringify(metrics).slice(0, 3000)}`,
      'Base every observation strictly on the provided numbers (completion rate, estimated vs actual minutes, overdue count, peak hours).',
    ].join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: `You are FlowTask Productivity Analyst. ${langInstruction}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              bottlenecks: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['headline', 'strengths', 'bottlenecks', 'recommendations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const info = extractGeminiError(err);
      res.status(info.status).json({ error: info.code, message: info.message });
    }
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(path.join(distDir, 'index.html'))) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`FlowTask server running at http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start FlowTask server:', err);
  process.exit(1);
});

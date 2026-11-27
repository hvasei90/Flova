import {
  AIDailyPlanResponse,
  AIInsightsResponse,
  AITaskBreakdownResponse,
  Category,
  Language,
  TaskItem,
  UserRole,
} from '../types/flowtask';
import { AnalyticsSnapshot } from './analyticsService';

export interface AIRequestResult<T> {
  data: T | null;
  error: string | null;
  isOfflineFallback?: boolean;
}

export async function requestAIDailyPlan(params: {
  tasks: TaskItem[];
  categories: Category[];
  role: UserRole;
  language: Language;
  todayDate: string;
  availableMinutes: number;
}): Promise<AIRequestResult<AIDailyPlanResponse>> {
  const pending = params.tasks.filter((t) => t.status !== 'completed');
  if (pending.length === 0) {
    return {
      data: null,
      error: params.language === 'fa' ? 'کار فعالی برای برنامه‌ریزی وجود ندارد.' : 'No active tasks available to schedule.',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      data: buildOfflinePlanFallback(pending, params.language, params.availableMinutes),
      error: null,
      isOfflineFallback: true,
    };
  }

  const catMap = new Map(params.categories.map((c) => [c.id, params.language === 'fa' ? c.nameFa : c.nameEn]));

  try {
    const res = await fetch('/api/ai/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: params.language,
        role: params.role,
        todayDate: params.todayDate,
        availableMinutes: params.availableMinutes,
        tasks: pending.slice(0, 20).map((t) => ({
          id: t.id,
          title: t.title,
          priority: t.priority,
          dueDate: t.dueDate,
          estimatedMinutes: t.estimatedMinutes,
          category: catMap.get(t.categoryId) ?? 'General',
        })),
      }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const msg = typeof errBody.message === 'string' ? errBody.message : `Error ${res.status}`;
      return {
        data: buildOfflinePlanFallback(pending, params.language, params.availableMinutes),
        error: msg,
        isOfflineFallback: true,
      };
    }

    const data = (await res.json()) as AIDailyPlanResponse;
    return { data, error: null, isOfflineFallback: false };
  } catch {
    return {
      data: buildOfflinePlanFallback(pending, params.language, params.availableMinutes),
      error: params.language === 'fa' ? 'ارتباط با سرور برقرار نشد.' : 'Could not reach AI service.',
      isOfflineFallback: true,
    };
  }
}

export async function requestAITaskBreakdown(params: {
  title: string;
  description: string;
  estimatedMinutes: number;
  role: UserRole;
  language: Language;
}): Promise<AIRequestResult<AITaskBreakdownResponse>> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      data: null,
      error:
        params.language === 'fa'
          ? 'خرد کردن هوشمند کار نیازمند اتصال اینترنت است.'
          : 'AI task breakdown requires an internet connection.',
    };
  }

  try {
    const res = await fetch('/api/ai/breakdown', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return {
        data: null,
        error: typeof errBody.message === 'string' ? errBody.message : 'Failed to break down task.',
      };
    }

    const data = (await res.json()) as AITaskBreakdownResponse;
    return { data, error: null };
  } catch {
    return {
      data: null,
      error: params.language === 'fa' ? 'خطا در ارتباط با سرویس هوش مصنوعی.' : 'Failed to connect to AI service.',
    };
  }
}

export async function requestAIInsights(params: {
  metrics: AnalyticsSnapshot;
  role: UserRole;
  language: Language;
}): Promise<AIRequestResult<AIInsightsResponse>> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      data: null,
      error:
        params.language === 'fa'
          ? 'تحلیل هوشمند عادت‌ها نیازمند اتصال اینترنت است.'
          : 'AI habit insights require an internet connection.',
    };
  }

  try {
    const res = await fetch('/api/ai/insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return {
        data: null,
        error: typeof errBody.message === 'string' ? errBody.message : 'Failed to analyze insights.',
      };
    }

    const data = (await res.json()) as AIInsightsResponse;
    return { data, error: null };
  } catch {
    return {
      data: null,
      error: params.language === 'fa' ? 'خطا در ارتباط با سرویس هوش مصنوعی.' : 'Failed to connect to AI service.',
    };
  }
}

function buildOfflinePlanFallback(
  pending: TaskItem[],
  lang: Language,
  budgetMinutes: number
): AIDailyPlanResponse {
  const priorityScore: Record<TaskItem['priority'], number> = {
    urgent: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  const sorted = [...pending].sort((a, b) => {
    const pDiff = priorityScore[b.priority] - priorityScore[a.priority];
    if (pDiff !== 0) return pDiff;
    return a.dueDate.localeCompare(b.dueDate);
  });

  const timeBlocks: AIDailyPlanResponse['timeBlocks'] = [];
  let currentMinutes = 9 * 60; // Start at 09:00
  let usedBudget = 0;

  for (const task of sorted) {
    if (usedBudget >= budgetMinutes || timeBlocks.length >= 6) break;
    const dur = Math.min(task.estimatedMinutes || 30, Math.max(15, budgetMinutes - usedBudget));
    const startH = String(Math.floor(currentMinutes / 60)).padStart(2, '0');
    const startM = String(currentMinutes % 60).padStart(2, '0');
    const endTotal = currentMinutes + dur;
    const endH = String(Math.floor(endTotal / 60)).padStart(2, '0');
    const endM = String(endTotal % 60).padStart(2, '0');

    timeBlocks.push({
      taskId: task.id,
      taskTitle: task.title,
      suggestedTime: `${startH}:${startM} - ${endH}:${endM}`,
      durationMinutes: dur,
      reason:
        lang === 'fa'
          ? `مرتب‌سازی بر اساس اولویت (${task.priority}) و تاریخ سررسید`
          : `Prioritized locally by ${task.priority} priority and due date`,
    });

    currentMinutes = endTotal + 10; // 10 min buffer
    usedBudget += dur;
  }

  return {
    summary:
      lang === 'fa'
        ? `برنامه محلی آفلاین برای ${timeBlocks.length} کار اولویت‌دار در مجموع ${usedBudget} دقیقه تنظیم شد.`
        : `Offline priority schedule arranged ${timeBlocks.length} top tasks totaling ${usedBudget} minutes.`,
    focusScoreNote:
      lang === 'fa'
        ? 'چیدمان بر پایه اولویت و زمان باقی‌مانده هدف روزانه انجام شده است.'
        : 'Ordered deterministically by priority and your daily focus budget.',
    timeBlocks,
    tips:
      lang === 'fa'
        ? ['کار فوری اول را در آرام‌ترین زمان روز انجام دهید.', 'بین بلوک‌های کاری ۱۰ دقیقه استراحت کوتاه بگذارید.']
        : ['Tackle your highest-priority block first before checking messages.', 'Keep a 10-minute buffer between blocks.'],
  };
}

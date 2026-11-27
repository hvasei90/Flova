import { Category, Language, TaskItem, TimeSession } from '../types/flowtask';
import { addDaysIso, getTodayIso, getWeekdayName } from '../utils/jalali';

export interface DailyTrendPoint {
  isoDate: string;
  label: string;
  focusMinutes: number;
  completedTasks: number;
}

export interface CategoryMetric {
  categoryId: string;
  name: string;
  color: string;
  totalTasks: number;
  completedTasks: number;
  trackedMinutes: number;
}

export interface EstimateComparisonItem {
  id: string;
  title: string;
  estimatedMinutes: number;
  actualMinutes: number;
}

export interface AnalyticsSnapshot {
  totalTasks: number;
  completedTasks: number;
  completionRatePct: number;
  completedTodayCount: number;
  overdueCount: number;
  todayFocusMinutes: number;
  sevenDayFocusMinutes: number;
  avgSessionMinutes: number;
  estimationAccuracyPct: number | null;
  peakWindow: string;
  weeklyTrend: DailyTrendPoint[];
  categoryMetrics: CategoryMetric[];
  recentComparisons: EstimateComparisonItem[];
}

export function computeAnalytics(
  tasks: TaskItem[],
  sessions: TimeSession[],
  categories: Category[],
  lang: Language
): AnalyticsSnapshot {
  const todayIso = getTodayIso();

  const totalTasks = tasks.length;
  const completedList = tasks.filter((t) => t.status === 'completed');
  const completedTasks = completedList.length;
  const completionRatePct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const completedTodayCount = completedList.filter((t) => {
    if (!t.completedAt) return false;
    const d = new Date(t.completedAt);
    const localIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return localIso === todayIso;
  }).length;

  const overdueCount = tasks.filter(
    (t) => t.status !== 'completed' && t.dueDate < todayIso
  ).length;

  // Sessions per local day
  const minutesByDay = new Map<string, number>();
  const hourBuckets = [0, 0, 0, 0]; // Morning 5-11, Midday 12-16, Evening 17-21, Night 22-4

  for (const s of sessions) {
    const d = new Date(s.startedAt);
    if (Number.isNaN(d.getTime())) continue;
    const localIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const mins = s.durationSeconds / 60;
    minutesByDay.set(localIso, (minutesByDay.get(localIso) ?? 0) + mins);

    const hr = d.getHours();
    if (hr >= 5 && hr <= 11) hourBuckets[0] += mins;
    else if (hr >= 12 && hr <= 16) hourBuckets[1] += mins;
    else if (hr >= 17 && hr <= 21) hourBuckets[2] += mins;
    else hourBuckets[3] += mins;
  }

  const todayFocusMinutes = Math.round(minutesByDay.get(todayIso) ?? 0);

  // Build 7-day window
  const weeklyTrend: DailyTrendPoint[] = [];
  let sevenDayFocusMinutes = 0;

  for (let offset = -6; offset <= 0; offset++) {
    const iso = addDaysIso(todayIso, offset);
    const focusMins = Math.round(minutesByDay.get(iso) ?? 0);
    sevenDayFocusMinutes += focusMins;

    const doneOnDay = completedList.filter((t) => {
      if (!t.completedAt) return false;
      const d = new Date(t.completedAt);
      const localIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return localIso === iso;
    }).length;

    weeklyTrend.push({
      isoDate: iso,
      label: getWeekdayName(iso, lang, true),
      focusMinutes: focusMins,
      completedTasks: doneOnDay,
    });
  }

  const avgSessionMinutes =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.durationSeconds / 60, 0) / sessions.length)
      : 0;

  // Estimation accuracy across tasks with both estimate > 0 and actual > 0
  const comparable = tasks.filter((t) => t.estimatedMinutes > 0 && t.actualMinutes > 0);
  let estimationAccuracyPct: number | null = null;
  if (comparable.length > 0) {
    const scores = comparable.map((t) => {
      const maxVal = Math.max(t.estimatedMinutes, t.actualMinutes);
      const diff = Math.abs(t.estimatedMinutes - t.actualMinutes);
      return Math.max(0, 1 - diff / maxVal);
    });
    estimationAccuracyPct = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);
  }

  const recentComparisons: EstimateComparisonItem[] = comparable
    .slice()
    .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1))
    .slice(0, 6)
    .map((t) => ({
      id: t.id,
      title: t.title,
      estimatedMinutes: t.estimatedMinutes,
      actualMinutes: t.actualMinutes,
    }));

  // Peak window
  const maxBucketIdx = hourBuckets.indexOf(Math.max(...hourBuckets));
  const peakWindowLabelsEn = ['Morning (05:00–12:00)', 'Afternoon (12:00–17:00)', 'Evening (17:00–22:00)', 'Night (22:00–05:00)'];
  const peakWindowLabelsFa = ['صبح (۰۵:۰۰ تا ۱۲:۰۰)', 'بعدازظهر (۱۲:۰۰ تا ۱۷:۰۰)', 'عصر (۱۷:۰۰ تا ۲۲:۰۰)', 'شب (۲۲:۰۰ تا ۰۵:۰۰)'];
  const peakWindow =
    sessions.length === 0
      ? lang === 'fa'
        ? 'ثبت نشده'
        : 'Not enough data'
      : lang === 'fa'
      ? peakWindowLabelsFa[maxBucketIdx]
      : peakWindowLabelsEn[maxBucketIdx];

  // Category metrics
  const categoryMetrics: CategoryMetric[] = categories.map((c) => {
    const catTasks = tasks.filter((t) => t.categoryId === c.id);
    const catSessions = sessions.filter((s) => s.categoryId === c.id);
    const trackedMinutes = Math.round(
      catSessions.reduce((acc, s) => acc + s.durationSeconds / 60, 0)
    );
    return {
      categoryId: c.id,
      name: lang === 'fa' ? c.nameFa : c.nameEn,
      color: c.color,
      totalTasks: catTasks.length,
      completedTasks: catTasks.filter((t) => t.status === 'completed').length,
      trackedMinutes,
    };
  });

  return {
    totalTasks,
    completedTasks,
    completionRatePct,
    completedTodayCount,
    overdueCount,
    todayFocusMinutes,
    sevenDayFocusMinutes,
    avgSessionMinutes,
    estimationAccuracyPct,
    peakWindow,
    weeklyTrend,
    categoryMetrics,
    recentComparisons,
  };
}

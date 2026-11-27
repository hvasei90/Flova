import React, { useState } from 'react';
import { BarChart3, Sparkles } from 'lucide-react';
import { useFlowTask } from '../context/FlowTaskContext';
import { requestAIInsights } from '../services/aiService';
import { AIInsightsResponse } from '../types/flowtask';
import { formatMinutes, formatNumber } from '../utils/jalali';

export const AnalyticsPage: React.FC = () => {
  const { preferences, analytics, t } = useFlowTask();
  const lang = preferences.language;

  const [insights, setInsights] = useState<AIInsightsResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const maxWeeklyFocus = Math.max(30, ...analytics.weeklyTrend.map((d) => d.focusMinutes));
  const maxCategoryMinutes = Math.max(
    15,
    ...analytics.categoryMetrics.map((c) => c.trackedMinutes)
  );

  const handleAnalyzeHabits = async () => {
    setAiLoading(true);
    setAiError('');
    const res = await requestAIInsights({
      metrics: analytics,
      role: preferences.role,
      language: lang,
    });
    setAiLoading(false);

    if (res.error || !res.data) {
      setAiError(res.error ?? 'Unable to generate habit insights.');
      return;
    }
    setInsights(res.data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.analytics.title}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.analytics.subtitle}
        </p>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.analytics.kpiCompletionRate}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatNumber(analytics.completionRatePct, lang)}%
          </p>
          <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {formatNumber(analytics.completedTasks, lang)} / {formatNumber(analytics.totalTasks, lang)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.analytics.kpiTotalFocus}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMinutes(analytics.sevenDayFocusMinutes, lang)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.analytics.kpiEstAccuracy}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {analytics.estimationAccuracyPct !== null
              ? `${formatNumber(analytics.estimationAccuracyPct, lang)}%`
              : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.analytics.kpiAvgSession}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMinutes(analytics.avgSessionMinutes, lang)}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
            {analytics.peakWindow}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Day Focus Trend */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.analytics.weeklyTrendTitle}
            </h2>
            <BarChart3 className="h-4 w-4 text-slate-400" />
          </div>

          <div className="flex h-48 items-end justify-between gap-2 pt-4">
            {analytics.weeklyTrend.map((point) => {
              const heightPct = Math.max(4, Math.round((point.focusMinutes / maxWeeklyFocus) * 100));
              return (
                <div key={point.isoDate} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    {point.focusMinutes > 0 ? formatNumber(point.focusMinutes, lang) : ''}
                  </span>
                  <div className="flex h-32 w-full max-w-[36px] items-end rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                    <div
                      className="w-full rounded-md bg-teal-600 transition-all dark:bg-teal-500"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {point.label}
                    </p>
                    <p className="text-[10px] tabular-nums text-slate-400">
                      {formatNumber(point.completedTasks, lang)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Category Distribution */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            {t.analytics.categoryBreakdownTitle}
          </h2>
          <div className="space-y-3.5">
            {analytics.categoryMetrics.map((cat) => {
              const widthPct = Math.round((cat.trackedMinutes / maxCategoryMinutes) * 100);
              return (
                <div key={cat.categoryId}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {cat.name}
                    </span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      {formatMinutes(cat.trackedMinutes, lang)} · {formatNumber(cat.completedTasks, lang)}/
                      {formatNumber(cat.totalTasks, lang)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(cat.totalTasks > 0 ? 4 : 0, widthPct)}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Estimated vs Actual */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
            {t.analytics.estVsActualTitle}
          </h2>
          {analytics.recentComparisons.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.common.noData}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.recentComparisons.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="truncate text-slate-800 dark:text-slate-200">{item.title}</span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                    {formatNumber(item.estimatedMinutes, lang)}{t.common.minShort} /{' '}
                    <strong className="text-teal-700 dark:text-teal-400">
                      {formatNumber(item.actualMinutes, lang)}{t.common.minShort}
                    </strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI Habit Coach */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t.analytics.aiCoachTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.analytics.aiCoachDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAnalyzeHabits}
              disabled={aiLoading}
              className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{aiLoading ? t.analytics.analyzing : t.analytics.generateInsights}</span>
            </button>
          </div>

          {aiError && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">{aiError}</p>
          )}

          {insights && (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {insights.headline}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {t.analytics.strengths}
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {insights.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {t.analytics.bottlenecks}
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {insights.bottlenecks.map((b, i) => (
                      <li key={i}>• {b}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t.analytics.recommendations}
                </p>
                <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {insights.recommendations.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

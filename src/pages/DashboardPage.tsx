import React, { useMemo, useState } from 'react';
import { ArrowRight, ArrowLeft, CalendarClock, CheckCircle2, Play, Plus, Sparkles } from 'lucide-react';
import { TaskModal } from '../components/TaskModal';
import { TaskRow } from '../components/TaskRow';
import { useFlowTask } from '../context/FlowTaskContext';
import { requestAIDailyPlan } from '../services/aiService';
import { AIDailyPlanResponse, TaskItem } from '../types/flowtask';
import { formatDateLocale, formatDurationClock, formatMinutes, formatNumber, getTodayIso } from '../utils/jalali';

export const DashboardPage: React.FC = () => {
  const {
    preferences,
    tasks,
    categories,
    t,
    analytics,
    timer,
    displayTimerSeconds,
    setActiveView,
    addTask,
    applySuggestedTimes,
    pushToast,
  } = useFlowTask();

  const lang = preferences.language;
  const isRtl = lang === 'fa';
  const todayIso = getTodayIso();

  const [quickTitle, setQuickTitle] = useState('');
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  const [aiPlan, setAiPlan] = useState<AIDailyPlanResponse | null>(null);
  const [aiPlanLoading, setAiPlanLoading] = useState(false);
  const [aiPlanError, setAiPlanError] = useState('');
  const [aiIsOfflineFallback, setAiIsOfflineFallback] = useState(false);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    const base =
      hr < 12
        ? t.dashboard.greetingMorning
        : hr < 17
        ? t.dashboard.greetingAfternoon
        : t.dashboard.greetingEvening;
    return preferences.displayName ? `${base}، ${preferences.displayName}` : base;
  }, [preferences.displayName, t]);

  const priorityQueue = useMemo(() => {
    const rank: Record<TaskItem['priority'], number> = { urgent: 4, high: 3, medium: 2, low: 1 };
    return tasks
      .filter((task) => task.status !== 'completed')
      .sort((a, b) => {
        const aDueTodayOrPast = a.dueDate <= todayIso ? 1 : 0;
        const bDueTodayOrPast = b.dueDate <= todayIso ? 1 : 0;
        if (aDueTodayOrPast !== bDueTodayOrPast) return bDueTodayOrPast - aDueTodayOrPast;
        const rDiff = rank[b.priority] - rank[a.priority];
        if (rDiff !== 0) return rDiff;
        return a.dueDate.localeCompare(b.dueDate);
      })
      .slice(0, 6);
  }, [tasks, todayIso]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    await addTask({
      title: trimmed,
      description: '',
      categoryId: categories[0]?.id ?? 'cat_work',
      priority: 'medium',
      status: 'todo',
      dueDate: todayIso,
      estimatedMinutes: 30,
      recurrence: 'none',
      subtasks: [],
    });
    setQuickTitle('');
  };

  const handleGeneratePlan = async () => {
    setAiPlanLoading(true);
    setAiPlanError('');
    const remainingBudget = Math.max(30, preferences.dailyGoalMinutes - analytics.todayFocusMinutes);
    const res = await requestAIDailyPlan({
      tasks,
      categories,
      role: preferences.role,
      language: lang,
      todayDate: todayIso,
      availableMinutes: remainingBudget,
    });
    setAiPlanLoading(false);

    if (res.data) {
      setAiPlan(res.data);
      setAiIsOfflineFallback(Boolean(res.isOfflineFallback));
      if (res.error) setAiPlanError(res.error);
    } else if (res.error) {
      setAiPlanError(res.error);
    }
  };

  const handleApplyTimes = async () => {
    if (!aiPlan?.timeBlocks?.length) return;
    await applySuggestedTimes(aiPlan.timeBlocks);
    pushToast(t.dashboard.appliedSuccess, undefined, 'success');
  };

  const focusPct = Math.min(
    100,
    Math.round((analytics.todayFocusMinutes / Math.max(1, preferences.dailyGoalMinutes)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Header + Quick Add */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
            {formatDateLocale(todayIso, lang, 'full')} · {t.roles[preferences.role]}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {greeting}
          </h1>
        </div>

        <form onSubmit={handleQuickAdd} className="flex w-full max-w-xl gap-2">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder={t.dashboard.quickAddPlaceholder}
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t.dashboard.quickAddButton}</span>
          </button>
        </form>
      </section>

      {/* Active Focus Banner */}
      {timer.isRunning && (
        <section className="flex items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 dark:border-teal-800 dark:bg-teal-950/40">
          <div className="min-w-0">
            <p className="text-xs font-medium text-teal-800 dark:text-teal-300">
              {t.dashboard.activeTimerBanner}
            </p>
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {timer.taskTitle || t.focus.noTaskSelected}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="font-mono text-lg font-semibold tabular-nums text-teal-800 dark:text-teal-300">
              {formatDurationClock(displayTimerSeconds, lang)}
            </span>
            <button
              type="button"
              onClick={() => setActiveView('focus')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap dark:bg-teal-600"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{t.dashboard.resumeFocus}</span>
            </button>
          </div>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.metrics.completedToday}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatNumber(analytics.completedTodayCount, lang)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.metrics.focusProgress}
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatMinutes(analytics.todayFocusMinutes, lang)}
            </p>
            <span className="text-xs font-medium tabular-nums text-teal-700 dark:text-teal-400">
              {formatNumber(focusPct, lang)}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{ width: `${focusPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.metrics.estAccuracy}
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {analytics.estimationAccuracyPct !== null
              ? `${formatNumber(analytics.estimationAccuracyPct, lang)}%`
              : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.dashboard.metrics.overdueCount}
          </p>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              analytics.overdueCount > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatNumber(analytics.overdueCount, lang)}
          </p>
        </div>
      </section>

      {/* Main 2-column Workspace Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Priority Queue */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.dashboard.priorityQueue}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.tasks.newTask}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('tasks')}
                className="inline-flex min-h-[38px] items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <span>{t.dashboard.viewAllTasks}</span>
                {isRtl ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {priorityQueue.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-teal-600/60" />
              <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.dashboard.emptyQueueTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {t.dashboard.emptyQueueDesc}
              </p>
            </div>
          ) : (
            <div>
              {priorityQueue.map((task) => (
                <TaskRow key={task.id} task={task} onEdit={(item) => setEditingTask(item)} />
              ))}
            </div>
          )}
        </section>

        {/* AI Daily Plan Panel */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {t.dashboard.aiPlanTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {t.dashboard.aiPlanDesc}
              </p>
            </div>
            <CalendarClock className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
          </div>

          <button
            type="button"
            onClick={handleGeneratePlan}
            disabled={aiPlanLoading}
            className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Sparkles className="h-4 w-4" />
            <span>{aiPlanLoading ? t.dashboard.regenerating : t.dashboard.generatePlan}</span>
          </button>

          {aiPlanError && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">{aiPlanError}</p>
          )}

          {aiPlan && (
            <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              {aiIsOfflineFallback && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  {t.dashboard.aiOfflineNotice}
                </p>
              )}
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {aiPlan.summary}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {aiPlan.focusScoreNote}
                </p>
              </div>

              <div className="space-y-2.5">
                {aiPlan.timeBlocks.map((block, i) => (
                  <div
                    key={`${block.taskId}_${i}`}
                    className="border-b border-slate-100 pb-2.5 last:border-b-0 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium tabular-nums text-teal-700 dark:text-teal-400">
                        {lang === 'fa' ? formatNumber(block.suggestedTime, 'fa') : block.suggestedTime}
                      </span>
                      <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {formatNumber(block.durationMinutes, lang)} {t.common.minShort}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">
                      {block.taskTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{block.reason}</p>
                  </div>
                ))}
              </div>

              {aiPlan.timeBlocks.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyTimes}
                  className="min-h-[42px] w-full rounded-xl border border-teal-600 px-4 py-2 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 dark:border-teal-500 dark:text-teal-300 dark:hover:bg-teal-950/60"
                >
                  {t.dashboard.applyToSchedule}
                </button>
              )}

              {aiPlan.tips?.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {aiPlan.tips.map((tip, i) => (
                    <li key={i}>• {tip}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      {(showNewModal || editingTask) && (
        <TaskModal
          initialTask={editingTask}
          onClose={() => {
            setShowNewModal(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
};

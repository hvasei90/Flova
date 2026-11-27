import React, { useState } from 'react';
import { Check, Pause, Play, RotateCcw, Timer, Trash2 } from 'lucide-react';
import { useFlowTask } from '../context/FlowTaskContext';
import { formatDateLocale, formatDurationClock, formatMinutes, formatNumber } from '../utils/jalali';

export const FocusPage: React.FC = () => {
  const {
    preferences,
    tasks,
    sessions,
    t,
    timer,
    displayTimerSeconds,
    startTimerForTask,
    toggleTimerRunning,
    resetTimer,
    switchTimerMode,
    switchPomodoroPhase,
    completeAndLogTimer,
    deleteTimeSession,
  } = useFlowTask();

  const lang = preferences.language;
  const [sessionNote, setSessionNote] = useState('');

  const activeTasks = tasks.filter((x) => x.status !== 'completed');

  const progressRatio = (() => {
    if (timer.mode === 'stopwatch') {
      const cycle = 3600; // 1h visual loop
      return (displayTimerSeconds % cycle) / cycle;
    }
    const total = Math.max(1, timer.targetSeconds);
    return Math.max(0, Math.min(1, (total - displayTimerSeconds) / total));
  })();

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  const handleTaskSelect = (taskId: string) => {
    if (!taskId) {
      startTimerForTask(null, timer.mode);
      return;
    }
    const found = tasks.find((x) => x.id === taskId) ?? null;
    startTimerForTask(found, timer.mode);
  };

  const handleLogSession = async () => {
    await completeAndLogTimer(sessionNote);
    setSessionNote('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.focus.title}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.focus.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Timer Card */}
        <section className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          {/* Mode Tabs */}
          <div className="grid w-full max-w-xs grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => switchTimerMode('pomodoro')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors ${
                timer.mode === 'pomodoro'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.focus.modePomodoro}
            </button>
            <button
              type="button"
              onClick={() => switchTimerMode('stopwatch')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors ${
                timer.mode === 'stopwatch'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.focus.modeStopwatch}
            </button>
          </div>

          {timer.mode === 'pomodoro' && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchPomodoroPhase('focus')}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
                  timer.phase === 'focus'
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {t.focus.phaseFocus} ({formatNumber(preferences.pomodoroFocusMinutes, lang)})
              </button>
              <button
                type="button"
                onClick={() => switchPomodoroPhase('break')}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
                  timer.phase === 'break'
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {t.focus.phaseBreak} ({formatNumber(preferences.pomodoroBreakMinutes, lang)})
              </button>
            </div>
          )}

          {/* Circular Progress Dial */}
          <div className="relative my-6 flex h-56 w-56 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 210 210">
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-slate-100 dark:text-slate-800"
              />
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="text-teal-600 transition-all duration-300 dark:text-teal-400"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {formatDurationClock(displayTimerSeconds, lang)}
              </span>
              <span className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                {timer.mode === 'pomodoro'
                  ? timer.phase === 'focus'
                    ? t.focus.phaseFocus
                    : t.focus.phaseBreak
                  : t.focus.modeStopwatch}
              </span>
            </div>
          </div>

          {/* Task Selector */}
          <div className="w-full space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.focus.selectTask}
              </label>
              <select
                value={timer.taskId ?? ''}
                onChange={(e) => handleTaskSelect(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">{t.focus.noTaskSelected}</option>
                {activeTasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
              placeholder={t.focus.sessionNotePlaceholder}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Controls */}
          <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={toggleTimerRunning}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {timer.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>
                {timer.isRunning
                  ? t.focus.pause
                  : timer.accumulatedSeconds > 0
                  ? t.focus.resume
                  : t.focus.start}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogSession}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-teal-600 px-4 py-2.5 text-sm font-medium text-teal-700 transition-colors hover:bg-teal-50 dark:border-teal-500 dark:text-teal-300 dark:hover:bg-teal-950/60"
            >
              <Check className="h-4 w-4" />
              <span>{t.focus.logSession}</span>
            </button>

            <button
              type="button"
              onClick={resetTimer}
              title={t.focus.reset}
              className="flex h-[46px] w-[46px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={t.focus.reset}
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Logged Sessions History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
            {t.focus.recentSessions}
          </h2>

          {sessions.length === 0 ? (
            <div className="py-14 text-center">
              <Timer className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-700" />
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                {t.focus.emptySessions}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sessions.slice(0, 15).map((s) => {
                const dateIso = s.startedAt.slice(0, 10);
                const mins = Math.max(1, Math.round(s.durationSeconds / 60));
                return (
                  <div key={s.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {s.taskTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDateLocale(dateIso, lang, 'short')} ·{' '}
                        {s.mode === 'pomodoro' ? t.focus.modePomodoro : t.focus.modeStopwatch}
                        {s.note ? ` · ${s.note}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-xs font-semibold tabular-nums text-teal-700 dark:text-teal-400">
                        {formatMinutes(mins, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteTimeSession(s.id)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

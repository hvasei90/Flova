import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { TaskModal } from '../components/TaskModal';
import { TaskRow } from '../components/TaskRow';
import { useFlowTask } from '../context/FlowTaskContext';
import { TaskItem } from '../types/flowtask';
import {
  formatDateLocale,
  formatMinutes,
  formatNumber,
  getMonthGrid,
  getTodayIso,
  GREGORIAN_MONTHS_EN,
  isoToJalali,
  JALALI_MONTHS_FA,
  parseIsoDate,
  WEEKDAYS_SHORT_EN,
  WEEKDAYS_SHORT_FA,
} from '../utils/jalali';

export const CalendarPage: React.FC = () => {
  const { preferences, tasks, t } = useFlowTask();
  const lang = preferences.language;
  const isRtl = lang === 'fa';
  const todayIso = getTodayIso();

  const [selectedIso, setSelectedIso] = useState(todayIso);

  const getInitialYM = (iso: string, language: 'en' | 'fa') => {
    if (language === 'fa') {
      const j = isoToJalali(iso);
      return j ? { year: j.jy, month: j.jm } : { year: 1405, month: 9 };
    }
    const g = parseIsoDate(iso);
    return g ? { year: g.gy, month: g.gm } : { year: 2026, month: 11 };
  };

  const [period, setPeriod] = useState(() => getInitialYM(todayIso, lang));

  useEffect(() => {
    setPeriod(getInitialYM(selectedIso, lang));
  }, [lang]);

  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showNewForDay, setShowNewForDay] = useState(false);

  const stepMonth = (delta: number) => {
    setPeriod((prev) => {
      let m = prev.month + delta;
      let y = prev.year;
      if (m < 1) {
        m = 12;
        y -= 1;
      } else if (m > 12) {
        m = 1;
        y += 1;
      }
      return { year: y, month: m };
    });
  };

  const jumpToToday = () => {
    setSelectedIso(todayIso);
    setPeriod(getInitialYM(todayIso, lang));
  };

  const cells = useMemo(() => getMonthGrid(period.year, period.month, lang), [period, lang]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const task of tasks) {
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [tasks]);

  const selectedDayTasks = useMemo(() => {
    const list = tasksByDate.get(selectedIso) ?? [];
    return [...list].sort((a, b) => {
      if (a.scheduledStart && b.scheduledStart) return a.scheduledStart.localeCompare(b.scheduledStart);
      if (a.scheduledStart) return -1;
      if (b.scheduledStart) return 1;
      return a.status === 'completed' ? 1 : -1;
    });
  }, [tasksByDate, selectedIso]);

  const dayPlannedMinutes = selectedDayTasks.reduce((sum, item) => sum + item.estimatedMinutes, 0);
  const dayCompletedCount = selectedDayTasks.filter((item) => item.status === 'completed').length;

  const weekdayHeaders = lang === 'fa' ? WEEKDAYS_SHORT_FA : WEEKDAYS_SHORT_EN;
  const monthLabel =
    lang === 'fa'
      ? `${JALALI_MONTHS_FA[period.month - 1]} ${formatNumber(period.year, 'fa')}`
      : `${GREGORIAN_MONTHS_EN[period.month - 1]} ${period.year}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.calendar.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lang === 'fa' ? t.calendar.subtitleJalali : t.calendar.subtitleGregorian}
          </p>
        </div>

        <button
          type="button"
          onClick={jumpToToday}
          className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {t.calendar.goToday}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Month Grid */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={t.calendar.prevMonth}
            >
              {isRtl ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {monthLabel}
            </h2>
            <button
              type="button"
              onClick={() => stepMonth(1)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={t.calendar.nextMonth}
            >
              {isRtl ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
            </button>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-400">
            {weekdayHeaders.map((w, i) => (
              <div key={i} className="py-1.5">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              const dayTasks = tasksByDate.get(cell.isoDate) ?? [];
              const pendingCount = dayTasks.filter((x) => x.status !== 'completed').length;
              const isSelected = cell.isoDate === selectedIso;

              return (
                <button
                  key={cell.isoDate}
                  type="button"
                  onClick={() => setSelectedIso(cell.isoDate)}
                  className={`flex min-h-[54px] flex-col items-center justify-between rounded-xl border p-1.5 transition-colors ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-100'
                      : cell.isToday
                      ? 'border-teal-300 bg-white text-teal-700 dark:border-teal-800 dark:bg-slate-900 dark:text-teal-300'
                      : cell.isCurrentMonth
                      ? 'border-transparent bg-slate-50/70 text-slate-800 hover:bg-slate-100 dark:bg-slate-800/40 dark:text-slate-200 dark:hover:bg-slate-800'
                      : 'border-transparent text-slate-400 hover:bg-slate-50 dark:text-slate-600 dark:hover:bg-slate-800/30'
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums">
                    {formatNumber(cell.dayNumber, lang)}
                  </span>
                  {dayTasks.length > 0 && (
                    <span
                      className={`text-[10px] font-medium tabular-nums ${
                        pendingCount > 0
                          ? 'text-teal-700 dark:text-teal-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {formatNumber(dayTasks.length, lang)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Day Agenda Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.calendar.agendaFor}
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
                {formatDateLocale(selectedIso, lang, 'full')}
              </h2>
              <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {t.calendar.totalEstimated}: {formatMinutes(dayPlannedMinutes, lang)} ·{' '}
                {t.calendar.completedCount}: {formatNumber(dayCompletedCount, lang)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowNewForDay(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600"
              aria-label={t.calendar.addForDay}
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-2">
            {selectedDayTasks.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {t.calendar.noTasksDay}
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewForDay(true)}
                  className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.calendar.addForDay}</span>
                </button>
              </div>
            ) : (
              selectedDayTasks.map((task) => (
                <TaskRow key={task.id} task={task} onEdit={(item) => setEditingTask(item)} />
              ))
            )}
          </div>
        </section>
      </div>

      {(showNewForDay || editingTask) && (
        <TaskModal
          initialTask={editingTask}
          defaultDueDate={selectedIso}
          onClose={() => {
            setShowNewForDay(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
};

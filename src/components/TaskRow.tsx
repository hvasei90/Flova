import React, { useState } from 'react';
import { Bell, Check, ChevronDown, ChevronUp, Edit3, Play, Repeat, Trash2 } from 'lucide-react';
import { useFlowTask } from '../context/FlowTaskContext';
import { formatTemplate } from '../i18n';
import { TaskItem } from '../types/flowtask';
import { formatDateLocale, formatNumber, formatTimeDisplay, getTodayIso } from '../utils/jalali';

interface TaskRowProps {
  task: TaskItem;
  onEdit: (task: TaskItem) => void;
}

export const TaskRow: React.FC<TaskRowProps> = ({ task, onEdit }) => {
  const {
    preferences,
    categories,
    t,
    toggleTaskCompletion,
    deleteTask,
    startTimerForTask,
    updateTask,
  } = useFlowTask();

  const [expanded, setExpanded] = useState(false);
  const lang = preferences.language;
  const isCompleted = task.status === 'completed';
  const todayIso = getTodayIso();
  const isOverdue = !isCompleted && task.dueDate < todayIso;

  const category = categories.find((c) => c.id === task.categoryId);
  const categoryName = category ? (lang === 'fa' ? category.nameFa : category.nameEn) : '';

  const priorityTextColor: Record<TaskItem['priority'], string> = {
    urgent: 'text-red-600 dark:text-red-400 font-semibold',
    high: 'text-amber-700 dark:text-amber-400 font-medium',
    medium: 'text-teal-700 dark:text-teal-400',
    low: 'text-slate-500 dark:text-slate-400',
  };

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;

  const toggleSubtask = async (subId: string) => {
    const nextSubs = task.subtasks.map((s) =>
      s.id === subId ? { ...s, completed: !s.completed } : s
    );
    await updateTask({ ...task, subtasks: nextSubs });
  };

  return (
    <div className="border-b border-slate-100 py-3.5 last:border-b-0 dark:border-slate-800/80">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => toggleTaskCompletion(task.id)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={task.title}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
              isCompleted
                ? 'border-teal-600 bg-teal-600 text-white'
                : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
            }`}
          >
            {isCompleted && <Check className="h-3.5 w-3.5" />}
          </span>
        </button>

        <div className="min-w-0 flex-1 pt-1">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onEdit(task)}
              className={`text-start text-sm font-medium leading-snug transition-colors hover:text-teal-700 dark:hover:text-teal-400 ${
                isCompleted
                  ? 'text-slate-400 line-through dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {task.title}
            </button>

            <div className="flex shrink-0 items-center gap-0.5">
              {!isCompleted && (
                <button
                  type="button"
                  onClick={() => startTimerForTask(task)}
                  title={t.tasks.startTimer}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-teal-700 transition-colors hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60"
                  aria-label={t.tasks.startTimer}
                >
                  <Play className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(task)}
                title={t.common.edit}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label={t.common.edit}
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                title={t.common.delete}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                aria-label={t.common.delete}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Zero-pill unboxed metadata with typographic separators */}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            {categoryName && <span>{categoryName}</span>}
            <span aria-hidden="true">·</span>
            <span className={priorityTextColor[task.priority]}>{t.priorities[task.priority]}</span>
            <span aria-hidden="true">·</span>
            <span className={`tabular-nums ${isOverdue ? 'font-medium text-red-600 dark:text-red-400' : ''}`}>
              {formatDateLocale(task.dueDate, lang, 'short')}
              {task.scheduledStart ? ` ${formatTimeDisplay(task.scheduledStart, lang)}` : ''}
              {isOverdue ? ` (${t.common.overdue})` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {formatTemplate(t.tasks.estVsActual, {
                est: formatNumber(task.estimatedMinutes, lang),
                act: formatNumber(task.actualMinutes, lang),
              })}
            </span>
            {task.recurrence !== 'none' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Repeat className="h-3 w-3" />
                  {t.recurrences[task.recurrence]}
                </span>
              </>
            )}
            {task.reminderAt && !task.reminderFired && !isCompleted && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400">
                  <Bell className="h-3 w-3" />
                </span>
              </>
            )}
            {task.isSample && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-slate-400 dark:text-slate-500">{t.common.sampleTag}</span>
              </>
            )}
          </div>

          {task.subtasks.length > 0 && (
            <div className="mt-2">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <span className="tabular-nums">
                  {formatTemplate(t.tasks.subtaskCount, {
                    done: formatNumber(completedSubtasks, lang),
                    total: formatNumber(task.subtasks.length, lang),
                  })}
                </span>
                {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              {expanded && (
                <ul className="mt-2 space-y-1 border-s border-slate-200 ps-3 dark:border-slate-700">
                  {task.subtasks.map((sub) => (
                    <li key={sub.id}>
                      <button
                        type="button"
                        onClick={() => toggleSubtask(sub.id)}
                        className="flex min-h-[34px] items-center gap-2 text-start text-xs"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            sub.completed
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {sub.completed && <Check className="h-3 w-3" />}
                        </span>
                        <span
                          className={
                            sub.completed
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-700 dark:text-slate-300'
                          }
                        >
                          {sub.title}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

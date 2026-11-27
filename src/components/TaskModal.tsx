import React, { useState } from 'react';
import { Check, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useFlowTask } from '../context/FlowTaskContext';
import { requestAITaskBreakdown } from '../services/aiService';
import { Subtask, TaskItem, TaskPriority, TaskRecurrence } from '../types/flowtask';
import { formatNumber, getTodayIso } from '../utils/jalali';
import { LocalizedDatePicker } from './LocalizedDatePicker';

interface TaskModalProps {
  initialTask?: TaskItem | null;
  defaultDueDate?: string;
  onClose: () => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  initialTask,
  defaultDueDate,
  onClose,
}) => {
  const { preferences, categories, t, addTask, updateTask, addCategory } = useFlowTask();
  const lang = preferences.language;

  const [title, setTitle] = useState(initialTask?.title ?? '');
  const [description, setDescription] = useState(initialTask?.description ?? '');
  const [categoryId, setCategoryId] = useState(
    initialTask?.categoryId ?? categories[0]?.id ?? 'cat_work'
  );
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'medium');
  const [dueDate, setDueDate] = useState(initialTask?.dueDate ?? defaultDueDate ?? getTodayIso());
  const [scheduledStart, setScheduledStart] = useState(initialTask?.scheduledStart ?? '');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(
    initialTask?.estimatedMinutes ?? 30
  );
  const [recurrence, setRecurrence] = useState<TaskRecurrence>(initialTask?.recurrence ?? 'none');
  const [reminderAt, setReminderAt] = useState(
    initialTask?.reminderAt ? initialTask.reminderAt.slice(0, 16) : ''
  );
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialTask?.subtasks ?? []);
  const [newSubtask, setNewSubtask] = useState('');

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, title: trimmed, completed: false },
    ]);
    setNewSubtask('');
  };

  const handleAIBreakdown = async () => {
    if (!title.trim()) {
      setErrorMsg(t.tasks.validation.titleRequired);
      return;
    }
    setErrorMsg('');
    setAiMessage('');
    setAiLoading(true);
    const res = await requestAITaskBreakdown({
      title: title.trim(),
      description: description.trim(),
      estimatedMinutes,
      role: preferences.role,
      language: lang,
    });
    setAiLoading(false);

    if (res.error || !res.data) {
      setAiMessage(res.error ?? 'Unable to break down task.');
      return;
    }

    const generated: Subtask[] = (res.data.subtasks ?? []).map((step, i) => ({
      id: `sub_ai_${Date.now()}_${i}`,
      title: step,
      completed: false,
    }));
    setSubtasks((prev) => [...prev, ...generated]);
    if (res.data.suggestedMinutes >= 5 && res.data.suggestedMinutes <= 480) {
      setEstimatedMinutes(res.data.suggestedMinutes);
    }
    if (res.data.tip) setAiMessage(res.data.tip);
  };

  const handleAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    const cat = await addCategory(trimmed);
    setCategoryId(cat.id);
    setNewCatName('');
    setShowNewCat(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg(t.tasks.validation.titleRequired);
      return;
    }
    if (estimatedMinutes < 5 || estimatedMinutes > 480) {
      setErrorMsg(t.tasks.validation.durationRange);
      return;
    }

    setSaving(true);
    try {
      const reminderIso = reminderAt ? new Date(reminderAt).toISOString() : undefined;
      if (initialTask) {
        await updateTask({
          ...initialTask,
          title: title.trim(),
          description: description.trim(),
          categoryId,
          priority,
          dueDate,
          scheduledStart: scheduledStart || undefined,
          estimatedMinutes,
          recurrence,
          reminderAt: reminderIso,
          reminderFired: reminderIso !== initialTask.reminderAt ? false : initialTask.reminderFired,
          subtasks,
        });
      } else {
        await addTask({
          title: title.trim(),
          description: description.trim(),
          categoryId,
          priority,
          status: 'todo',
          dueDate,
          scheduledStart: scheduledStart || undefined,
          estimatedMinutes,
          recurrence,
          reminderAt: reminderIso,
          reminderFired: false,
          subtasks,
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const priorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
  const recurrences: TaskRecurrence[] = ['none', 'daily', 'weekly'];
  const durationPresets = [15, 30, 45, 60, 90];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initialTask ? t.tasks.editTask : t.tasks.newTask}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label={t.common.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.tasks.fields.title}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.tasks.fields.titlePlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              autoFocus
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.tasks.fields.description}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.tasks.fields.descriptionPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.tasks.fields.category}
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCat((v) => !v)}
                  className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                >
                  + {t.tasks.fields.addCategory}
                </button>
              </div>
              {showNewCat ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder={t.tasks.fields.newCategoryPlaceholder}
                    className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="min-h-[44px] rounded-xl bg-teal-700 px-3 text-xs font-medium text-white"
                  >
                    {t.common.add}
                  </button>
                </div>
              ) : (
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'fa' ? c.nameFa : c.nameEn}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.tasks.fields.priority}
              </label>
              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {priorities.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`min-h-[36px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      priority === p
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {t.priorities[p]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <LocalizedDatePicker
              label={t.tasks.fields.dueDate}
              value={dueDate}
              onChange={setDueDate}
            />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.tasks.fields.scheduledStart}
              </label>
              <input
                type="time"
                value={scheduledStart}
                onChange={(e) => setScheduledStart(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.tasks.fields.estimatedMinutes}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="min-h-[44px] w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <div className="flex flex-wrap gap-1">
                  {durationPresets.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setEstimatedMinutes(mins)}
                      className={`min-h-[34px] rounded-lg px-2.5 text-xs tabular-nums transition-colors ${
                        estimatedMinutes === mins
                          ? 'bg-teal-700 text-white dark:bg-teal-600'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {formatNumber(mins, lang)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.tasks.fields.recurrence}
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {recurrences.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRecurrence(r)}
                    className={`min-h-[36px] rounded-lg px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      recurrence === r
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {t.recurrences[r]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.tasks.fields.reminder}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="datetime-local"
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              {reminderAt && (
                <button
                  type="button"
                  onClick={() => setReminderAt('')}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  {t.common.none}
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.tasks.fields.subtasks}
              </span>
              <button
                type="button"
                onClick={handleAIBreakdown}
                disabled={aiLoading}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 disabled:opacity-60 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{aiLoading ? t.tasks.fields.aiBreakingDown : t.tasks.fields.aiBreakdown}</span>
              </button>
            </div>

            {aiMessage && (
              <p className="mb-2 text-xs text-slate-600 dark:text-slate-300">{aiMessage}</p>
            )}

            <div className="mb-2 flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder={t.tasks.fields.subtaskPlaceholder}
                className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="flex min-h-[42px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                aria-label={t.common.add}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {subtasks.length > 0 && (
              <ul className="space-y-1.5">
                {subtasks.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/70"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSubtasks((prev) =>
                          prev.map((x) => (x.id === sub.id ? { ...x, completed: !x.completed } : x))
                        )
                      }
                      className="flex flex-1 items-center gap-2.5 text-start"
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
                            : 'text-slate-800 dark:text-slate-200'
                        }
                      >
                        {sub.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((x) => x.id !== sub.id))}
                      className="p-1 text-slate-400 hover:text-red-600"
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-teal-700 px-5 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

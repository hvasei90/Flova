import React, { useMemo, useState } from 'react';
import { ListChecks, Plus, Search } from 'lucide-react';
import { TaskModal } from '../components/TaskModal';
import { TaskRow } from '../components/TaskRow';
import { useFlowTask } from '../context/FlowTaskContext';
import { TaskItem } from '../types/flowtask';
import { getTodayIso } from '../utils/jalali';

type FilterTab = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed';
type SortKey = 'priority' | 'dueDate' | 'created';

export const TasksPage: React.FC = () => {
  const { preferences, tasks, categories, t } = useFlowTask();
  const lang = preferences.language;
  const todayIso = getTodayIso();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('priority');
  const [search, setSearch] = useState('');

  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priorityRank: Record<TaskItem['priority'], number> = {
      urgent: 4,
      high: 3,
      medium: 2,
      low: 1,
    };

    return tasks
      .filter((task) => {
        if (filter === 'today') return task.status !== 'completed' && task.dueDate === todayIso;
        if (filter === 'upcoming') return task.status !== 'completed' && task.dueDate > todayIso;
        if (filter === 'overdue') return task.status !== 'completed' && task.dueDate < todayIso;
        if (filter === 'completed') return task.status === 'completed';
        return true;
      })
      .filter((task) => (categoryFilter === 'all' ? true : task.categoryId === categoryFilter))
      .filter((task) => {
        if (!q) return true;
        return (
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        if (sortBy === 'priority') {
          const p = priorityRank[b.priority] - priorityRank[a.priority];
          if (p !== 0) return p;
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (sortBy === 'dueDate') {
          return a.dueDate.localeCompare(b.dueDate);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [tasks, filter, categoryFilter, sortBy, search, todayIso]);

  const filterTabs: FilterTab[] = ['all', 'today', 'upcoming', 'overdue', 'completed'];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.tasks.title}
        </h1>
        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap dark:bg-teal-600 dark:hover:bg-teal-500"
        >
          <Plus className="h-4 w-4" />
          <span>{t.tasks.newTask}</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 ps-10 pe-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">{t.tasks.allCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'fa' ? c.nameFa : c.nameEn}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="priority">{t.tasks.sortOptions.priority}</option>
              <option value="dueDate">{t.tasks.sortOptions.dueDate}</option>
              <option value="created">{t.tasks.sortOptions.created}</option>
            </select>
          </div>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.tasks.filters[tab]}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-2 dark:border-slate-800 dark:bg-slate-900">
        {filteredTasks.length === 0 ? (
          <div className="py-12 text-center">
            <ListChecks className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-700" />
            <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              {t.tasks.emptyTitle}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.tasks.emptyDesc}
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <TaskRow key={task.id} task={task} onEdit={(item) => setEditingTask(item)} />
          ))
        )}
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

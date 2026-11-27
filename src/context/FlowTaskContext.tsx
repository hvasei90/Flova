import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getTranslations, TranslationDict } from '../i18n';
import { AnalyticsSnapshot, computeAnalytics } from '../services/analyticsService';
import { dbService } from '../services/db';
import { showBrowserNotification } from '../services/notificationService';
import { buildSampleData, createDefaultPreferences, DEFAULT_CATEGORIES } from '../services/seedData';
import {
  ActiveTimerState,
  AppView,
  Category,
  Language,
  TaskItem,
  ThemeMode,
  TimeSession,
  TimerMode,
  UserPreferences,
  UserRole,
  WorkspaceBackup,
} from '../types/flowtask';
import { addDaysIso, getTodayIso } from '../utils/jalali';

const TIMER_STORAGE_KEY = 'flowtask_active_timer_v1';

export interface ToastNotice {
  id: string;
  title: string;
  body?: string;
  tone?: 'info' | 'success' | 'warning';
}

interface FlowTaskContextValue {
  isReady: boolean;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  preferences: UserPreferences;
  t: TranslationDict;
  tasks: TaskItem[];
  categories: Category[];
  sessions: TimeSession[];
  analytics: AnalyticsSnapshot;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, body?: string, tone?: ToastNotice['tone']) => void;
  timer: ActiveTimerState;
  displayTimerSeconds: number;
  startTimerForTask: (task: TaskItem | null, mode?: TimerMode) => void;
  toggleTimerRunning: () => void;
  resetTimer: () => void;
  switchTimerMode: (mode: TimerMode) => void;
  switchPomodoroPhase: (phase: 'focus' | 'break') => void;
  completeAndLogTimer: (note?: string) => Promise<void>;
  addTask: (input: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'actualMinutes'>) => Promise<TaskItem>;
  updateTask: (task: TaskItem) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskCompletion: (id: string) => Promise<void>;
  applySuggestedTimes: (updates: Array<{ taskId: string; suggestedTime: string }>) => Promise<void>;
  addCategory: (name: string, color?: string) => Promise<Category>;
  deleteTimeSession: (id: string) => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  completeOnboarding: (params: {
    displayName: string;
    language: Language;
    theme: ThemeMode;
    role: UserRole;
    dailyGoalMinutes: number;
    includeSamples: boolean;
  }) => Promise<void>;
  clearSampleData: () => Promise<void>;
  resetWorkspace: () => Promise<void>;
  exportBackup: () => Promise<WorkspaceBackup>;
  importBackup: (backup: WorkspaceBackup) => Promise<void>;
}

const FlowTaskContext = createContext<FlowTaskContextValue | null>(null);

function loadPersistedTimer(focusMins: number): ActiveTimerState {
  const defaultState: ActiveTimerState = {
    taskId: null,
    taskTitle: '',
    categoryId: 'cat_work',
    mode: 'pomodoro',
    phase: 'focus',
    isRunning: false,
    startedAtMs: null,
    accumulatedSeconds: 0,
    targetSeconds: focusMins * 60,
  };
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as ActiveTimerState;
    if (typeof parsed !== 'object' || parsed === null) return defaultState;
    return { ...defaultState, ...parsed };
  } catch {
    return defaultState;
  }
}

export const FlowTaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [preferences, setPreferences] = useState<UserPreferences>(() => createDefaultPreferences());
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [sessions, setSessions] = useState<TimeSession[]>([]);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const [timer, setTimer] = useState<ActiveTimerState>(() => loadPersistedTimer(25));
  const [nowMs, setNowMs] = useState(() => Date.now());

  const t = useMemo(() => getTranslations(preferences.language), [preferences.language]);

  const pushToast = useCallback((title: string, body?: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, body, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 6000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Load workspace from IndexedDB on boot
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [storedPrefs, storedCats, storedTasks, storedSessions] = await Promise.all([
          dbService.getPreferences(),
          dbService.getCategories(),
          dbService.getTasks(),
          dbService.getSessions(),
        ]);

        if (cancelled) return;

        let activePrefs = storedPrefs;
        if (!activePrefs) {
          activePrefs = createDefaultPreferences();
          await dbService.savePreferences(activePrefs);
        }

        let activeCats = storedCats;
        if (activeCats.length === 0) {
          activeCats = DEFAULT_CATEGORIES;
          await dbService.saveCategoriesBatch(activeCats);
        }

        setPreferences(activePrefs);
        setCategories(activeCats);
        setTasks(storedTasks);
        setSessions(storedSessions.sort((a, b) => (b.startedAt > a.startedAt ? 1 : -1)));
      } catch (err) {
        console.error('Failed initializing FlowTask IndexedDB:', err);
      } finally {
        if (!cancelled) setIsReady(true);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply HTML lang, dir, and dark theme cleanly
  useEffect(() => {
    const html = document.documentElement;
    html.lang = preferences.language;
    html.dir = preferences.language === 'fa' ? 'rtl' : 'ltr';

    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldDark =
        preferences.theme === 'dark' || (preferences.theme === 'system' && prefersDark);
      html.classList.toggle('dark', shouldDark);
    };

    applyTheme();
    if (preferences.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', applyTheme);
      return () => mq.removeEventListener('change', applyTheme);
    }
  }, [preferences.language, preferences.theme]);

  // Persist timer snapshot
  useEffect(() => {
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // Ignore storage quota errors
    }
  }, [timer]);

  // Tick timer every second when running
  useEffect(() => {
    if (!timer.isRunning) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer.isRunning]);

  const elapsedSeconds = useMemo(() => {
    if (!timer.isRunning || !timer.startedAtMs) return timer.accumulatedSeconds;
    const delta = Math.max(0, Math.floor((nowMs - timer.startedAtMs) / 1000));
    return timer.accumulatedSeconds + delta;
  }, [timer.isRunning, timer.startedAtMs, timer.accumulatedSeconds, nowMs]);

  const displayTimerSeconds = useMemo(() => {
    if (timer.mode === 'stopwatch') return elapsedSeconds;
    return Math.max(0, timer.targetSeconds - elapsedSeconds);
  }, [timer.mode, timer.targetSeconds, elapsedSeconds]);

  // Reminder checker every 20 seconds
  useEffect(() => {
    if (!isReady) return;
    const checkReminders = async () => {
      const now = Date.now();
      const dueReminders = tasks.filter(
        (task) =>
          task.status !== 'completed' &&
          task.reminderAt &&
          !task.reminderFired &&
          new Date(task.reminderAt).getTime() <= now
      );

      if (dueReminders.length === 0) return;

      for (const task of dueReminders) {
        const updated: TaskItem = { ...task, reminderFired: true, updatedAt: new Date().toISOString() };
        await dbService.saveTask(updated);
        setTasks((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));

        showBrowserNotification(t.appName, task.title);
        pushToast(
          preferences.language === 'fa' ? 'یادآور کار' : 'Task Reminder',
          task.title,
          'warning'
        );
      }
    };

    const interval = window.setInterval(checkReminders, 20000);
    checkReminders();
    return () => window.clearInterval(interval);
  }, [isReady, tasks, t.appName, preferences.language, pushToast]);

  const updatePreferences = useCallback(async (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next: UserPreferences = {
        ...prev,
        ...patch,
        id: 'user_prefs',
        updatedAt: new Date().toISOString(),
      };
      dbService.savePreferences(next).catch(console.error);
      return next;
    });
  }, []);

  const completeOnboarding = useCallback(
    async (params: {
      displayName: string;
      language: Language;
      theme: ThemeMode;
      role: UserRole;
      dailyGoalMinutes: number;
      includeSamples: boolean;
    }) => {
      const nextPrefs = createDefaultPreferences({
        ...preferences,
        displayName: params.displayName.trim(),
        language: params.language,
        theme: params.theme,
        role: params.role,
        dailyGoalMinutes: params.dailyGoalMinutes,
        onboardingCompleted: true,
        sampleDataSeeded: params.includeSamples,
        updatedAt: new Date().toISOString(),
      });

      await dbService.savePreferences(nextPrefs);
      setPreferences(nextPrefs);

      if (params.includeSamples) {
        const { tasks: sampleTasks, sessions: sampleSessions } = buildSampleData(
          params.role,
          params.language
        );
        await Promise.all([
          dbService.saveTasksBatch(sampleTasks),
          dbService.saveSessionsBatch(sampleSessions),
        ]);
        setTasks((prev) => [...sampleTasks, ...prev]);
        setSessions((prev) => [...sampleSessions, ...prev]);
      }
    },
    [preferences]
  );

  const addTask = useCallback(
    async (input: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt' | 'actualMinutes'>) => {
      const now = new Date().toISOString();
      const newTask: TaskItem = {
        ...input,
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        actualMinutes: 0,
        createdAt: now,
        updatedAt: now,
      };
      await dbService.saveTask(newTask);
      setTasks((prev) => [newTask, ...prev]);
      return newTask;
    },
    []
  );

  const updateTask = useCallback(async (task: TaskItem) => {
    const updated: TaskItem = { ...task, updatedAt: new Date().toISOString() };
    await dbService.saveTask(updated);
    setTasks((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    await dbService.deleteTask(id);
    setTasks((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const toggleTaskCompletion = useCallback(
    async (id: string) => {
      const target = tasks.find((x) => x.id === id);
      if (!target) return;
      const nowIso = new Date().toISOString();
      const isNowDone = target.status !== 'completed';

      const updated: TaskItem = {
        ...target,
        status: isNowDone ? 'completed' : 'todo',
        completedAt: isNowDone ? nowIso : undefined,
        updatedAt: nowIso,
      };

      await dbService.saveTask(updated);

      // Handle recurring tasks cleanly when marked completed
      let nextRecurring: TaskItem | null = null;
      if (isNowDone && target.recurrence !== 'none') {
        const baseDate = target.dueDate || getTodayIso();
        const nextDue =
          target.recurrence === 'daily' ? addDaysIso(baseDate, 1) : addDaysIso(baseDate, 7);
        nextRecurring = {
          ...target,
          id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          status: 'todo',
          dueDate: nextDue,
          actualMinutes: 0,
          completedAt: undefined,
          reminderFired: false,
          subtasks: target.subtasks.map((s) => ({ ...s, completed: false })),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        await dbService.saveTask(nextRecurring);
      }

      setTasks((prev) => {
        const mapped = prev.map((x) => (x.id === id ? updated : x));
        return nextRecurring ? [nextRecurring, ...mapped] : mapped;
      });
    },
    [tasks]
  );

  const applySuggestedTimes = useCallback(
    async (updates: Array<{ taskId: string; suggestedTime: string }>) => {
      const nowIso = new Date().toISOString();
      const map = new Map(updates.map((u) => [u.taskId, u.suggestedTime]));
      const changed: TaskItem[] = [];

      const nextList = tasks.map((task) => {
        const suggested = map.get(task.id);
        if (!suggested) return task;
        const match = /(\d{2}:\d{2})/.exec(suggested);
        if (!match) return task;
        const updated = { ...task, scheduledStart: match[1], updatedAt: nowIso };
        changed.push(updated);
        return updated;
      });

      if (changed.length > 0) {
        await dbService.saveTasksBatch(changed);
        setTasks(nextList);
      }
    },
    [tasks]
  );

  const addCategory = useCallback(async (name: string, color = '#0F766E') => {
    const trimmed = name.trim();
    const cat: Category = {
      id: `cat_${Date.now()}`,
      nameEn: trimmed,
      nameFa: trimmed,
      color,
    };
    await dbService.saveCategory(cat);
    setCategories((prev) => [...prev, cat]);
    return cat;
  }, []);

  const startTimerForTask = useCallback(
    (task: TaskItem | null, mode?: TimerMode) => {
      const chosenMode = mode ?? timer.mode;
      const targetSeconds = preferences.pomodoroFocusMinutes * 60;
      setNowMs(Date.now());
      setTimer({
        taskId: task?.id ?? null,
        taskTitle: task?.title ?? '',
        categoryId: task?.categoryId ?? 'cat_work',
        mode: chosenMode,
        phase: 'focus',
        isRunning: true,
        startedAtMs: Date.now(),
        accumulatedSeconds: 0,
        targetSeconds,
      });
      setActiveView('focus');
    },
    [preferences.pomodoroFocusMinutes, timer.mode]
  );

  const toggleTimerRunning = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setTimer((prev) => {
      if (prev.isRunning) {
        const delta = prev.startedAtMs ? Math.max(0, Math.floor((now - prev.startedAtMs) / 1000)) : 0;
        return {
          ...prev,
          isRunning: false,
          startedAtMs: null,
          accumulatedSeconds: prev.accumulatedSeconds + delta,
        };
      }
      return {
        ...prev,
        isRunning: true,
        startedAtMs: now,
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setNowMs(Date.now());
    setTimer((prev) => ({
      ...prev,
      isRunning: false,
      startedAtMs: null,
      accumulatedSeconds: 0,
      targetSeconds:
        prev.phase === 'focus'
          ? preferences.pomodoroFocusMinutes * 60
          : preferences.pomodoroBreakMinutes * 60,
    }));
  }, [preferences.pomodoroFocusMinutes, preferences.pomodoroBreakMinutes]);

  const switchTimerMode = useCallback(
    (mode: TimerMode) => {
      setNowMs(Date.now());
      setTimer((prev) => ({
        ...prev,
        mode,
        phase: 'focus',
        isRunning: false,
        startedAtMs: null,
        accumulatedSeconds: 0,
        targetSeconds: preferences.pomodoroFocusMinutes * 60,
      }));
    },
    [preferences.pomodoroFocusMinutes]
  );

  const switchPomodoroPhase = useCallback(
    (phase: 'focus' | 'break') => {
      setNowMs(Date.now());
      setTimer((prev) => ({
        ...prev,
        mode: 'pomodoro',
        phase,
        isRunning: false,
        startedAtMs: null,
        accumulatedSeconds: 0,
        targetSeconds:
          phase === 'focus'
            ? preferences.pomodoroFocusMinutes * 60
            : preferences.pomodoroBreakMinutes * 60,
      }));
    },
    [preferences.pomodoroFocusMinutes, preferences.pomodoroBreakMinutes]
  );

  const completeAndLogTimer = useCallback(
    async (note?: string) => {
      const now = Date.now();
      const totalSecs =
        timer.isRunning && timer.startedAtMs
          ? timer.accumulatedSeconds + Math.max(0, Math.floor((now - timer.startedAtMs) / 1000))
          : timer.accumulatedSeconds;

      // Minimum 60s if user clicks log right away on a test, or exact elapsed seconds (>= 10s)
      const recordedSeconds = Math.max(60, totalSecs);
      const endIso = new Date(now).toISOString();
      const startIso = new Date(now - recordedSeconds * 1000).toISOString();

      const linkedTask = timer.taskId ? tasks.find((x) => x.id === timer.taskId) : undefined;
      const session: TimeSession = {
        id: `session_${now}`,
        taskId: linkedTask?.id ?? null,
        taskTitle: linkedTask?.title || (preferences.language === 'fa' ? 'تمرکز عمومی' : 'General Focus'),
        categoryId: linkedTask?.categoryId ?? timer.categoryId,
        startedAt: startIso,
        endedAt: endIso,
        durationSeconds: recordedSeconds,
        mode: timer.mode,
        note: note?.trim() || undefined,
      };

      await dbService.saveSession(session);
      setSessions((prev) => [session, ...prev]);

      if (linkedTask) {
        const addedMins = Math.max(1, Math.round(recordedSeconds / 60));
        const updatedTask: TaskItem = {
          ...linkedTask,
          actualMinutes: (linkedTask.actualMinutes || 0) + addedMins,
          updatedAt: endIso,
        };
        await dbService.saveTask(updatedTask);
        setTasks((prev) => prev.map((x) => (x.id === updatedTask.id ? updatedTask : x)));
      }

      resetTimer();
      pushToast(t.focus.sessionLogged, session.taskTitle, 'success');
    },
    [timer, tasks, preferences.language, resetTimer, pushToast, t.focus.sessionLogged]
  );

  const deleteTimeSession = useCallback(async (id: string) => {
    await dbService.deleteSession(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const clearSampleData = useCallback(async () => {
    await dbService.clearSampleData();
    setTasks((prev) => prev.filter((x) => !x.isSample));
    setSessions((prev) => prev.filter((s) => !s.isSample));
    await updatePreferences({ sampleDataSeeded: false });
    pushToast(t.settings.sampleCleared, undefined, 'success');
  }, [updatePreferences, pushToast, t.settings.sampleCleared]);

  const resetWorkspace = useCallback(async () => {
    await dbService.resetAll();
    const freshPrefs = createDefaultPreferences();
    await Promise.all([
      dbService.savePreferences(freshPrefs),
      dbService.saveCategoriesBatch(DEFAULT_CATEGORIES),
    ]);
    setPreferences(freshPrefs);
    setCategories(DEFAULT_CATEGORIES);
    setTasks([]);
    setSessions([]);
    resetTimer();
  }, [resetTimer]);

  const exportBackup = useCallback(async () => {
    return dbService.exportBackup();
  }, []);

  const importBackup = useCallback(async (backup: WorkspaceBackup) => {
    await dbService.importBackup(backup);
    const [storedPrefs, storedCats, storedTasks, storedSessions] = await Promise.all([
      dbService.getPreferences(),
      dbService.getCategories(),
      dbService.getTasks(),
      dbService.getSessions(),
    ]);
    if (storedPrefs) setPreferences(storedPrefs);
    if (storedCats.length > 0) setCategories(storedCats);
    setTasks(storedTasks);
    setSessions(storedSessions.sort((a, b) => (b.startedAt > a.startedAt ? 1 : -1)));
  }, []);

  const analytics = useMemo(
    () => computeAnalytics(tasks, sessions, categories, preferences.language),
    [tasks, sessions, categories, preferences.language]
  );

  const value: FlowTaskContextValue = {
    isReady,
    activeView,
    setActiveView,
    preferences,
    t,
    tasks,
    categories,
    sessions,
    analytics,
    toasts,
    dismissToast,
    pushToast,
    timer,
    displayTimerSeconds,
    startTimerForTask,
    toggleTimerRunning,
    resetTimer,
    switchTimerMode,
    switchPomodoroPhase,
    completeAndLogTimer,
    addTask,
    updateTask,
    deleteTask,
    toggleTaskCompletion,
    applySuggestedTimes,
    addCategory,
    deleteTimeSession,
    updatePreferences,
    completeOnboarding,
    clearSampleData,
    resetWorkspace,
    exportBackup,
    importBackup,
  };

  return <FlowTaskContext.Provider value={value}>{children}</FlowTaskContext.Provider>;
};

export function useFlowTask(): FlowTaskContextValue {
  const ctx = useContext(FlowTaskContext);
  if (!ctx) throw new Error('useFlowTask must be used inside FlowTaskProvider');
  return ctx;
}

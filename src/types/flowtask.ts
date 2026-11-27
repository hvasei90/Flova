export type Language = 'en' | 'fa';
export type ThemeMode = 'light' | 'dark' | 'system';

export type UserRole =
  | 'school_student'
  | 'university_student'
  | 'teacher'
  | 'employee'
  | 'manager'
  | 'healthcare'
  | 'freelancer'
  | 'business_owner'
  | 'personal';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type TaskRecurrence = 'none' | 'daily' | 'weekly';
export type TimerMode = 'stopwatch' | 'pomodoro';

export type AppView = 'dashboard' | 'tasks' | 'calendar' | 'focus' | 'analytics' | 'settings';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD (Gregorian ISO storage)
  scheduledStart?: string; // HH:mm
  estimatedMinutes: number;
  actualMinutes: number;
  subtasks: Subtask[];
  recurrence: TaskRecurrence;
  reminderAt?: string; // ISO datetime string
  reminderFired?: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Category {
  id: string;
  nameEn: string;
  nameFa: string;
  color: string; // Hex or semantic key
}

export interface TimeSession {
  id: string;
  taskId: string | null;
  taskTitle: string;
  categoryId: string;
  startedAt: string; // ISO datetime
  endedAt: string; // ISO datetime
  durationSeconds: number;
  mode: TimerMode;
  note?: string;
  isSample?: boolean;
}

export interface UserPreferences {
  id: 'user_prefs';
  language: Language;
  theme: ThemeMode;
  role: UserRole;
  displayName: string;
  onboardingCompleted: boolean;
  dailyGoalMinutes: number;
  pomodoroFocusMinutes: number;
  pomodoroBreakMinutes: number;
  notificationsEnabled: boolean;
  sampleDataSeeded: boolean;
  updatedAt: string;
}

export interface ActiveTimerState {
  taskId: string | null;
  taskTitle: string;
  categoryId: string;
  mode: TimerMode;
  phase: 'focus' | 'break';
  isRunning: boolean;
  startedAtMs: number | null;
  accumulatedSeconds: number;
  targetSeconds: number;
}

export interface AIDailyPlanBlock {
  taskId: string;
  taskTitle: string;
  suggestedTime: string;
  durationMinutes: number;
  reason: string;
}

export interface AIDailyPlanResponse {
  summary: string;
  focusScoreNote: string;
  timeBlocks: AIDailyPlanBlock[];
  tips: string[];
}

export interface AITaskBreakdownResponse {
  subtasks: string[];
  suggestedMinutes: number;
  tip: string;
}

export interface AIInsightsResponse {
  headline: string;
  strengths: string[];
  bottlenecks: string[];
  recommendations: string[];
}

export interface WorkspaceBackup {
  version: number;
  exportedAt: string;
  tasks: TaskItem[];
  categories: Category[];
  timeSessions: TimeSession[];
  preferences: UserPreferences;
}

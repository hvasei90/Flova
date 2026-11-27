import React, { useRef, useState } from 'react';
import { Bell, Download, Globe, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useFlowTask } from '../context/FlowTaskContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showBrowserNotification,
} from '../services/notificationService';
import { ThemeMode, UserRole, WorkspaceBackup } from '../types/flowtask';

const ROLES: UserRole[] = [
  'school_student',
  'university_student',
  'teacher',
  'employee',
  'manager',
  'healthcare',
  'freelancer',
  'business_owner',
  'personal',
];

export const SettingsPage: React.FC = () => {
  const {
    preferences,
    tasks,
    t,
    updatePreferences,
    clearSampleData,
    resetWorkspace,
    exportBackup,
    importBackup,
    pushToast,
  } = useFlowTask();

  const { isInstalled } = usePWAInstall();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [notifPermission, setNotifPermission] = useState(getNotificationPermission);
  const [confirmReset, setConfirmReset] = useState(false);

  const hasSampleTasks = tasks.some((x) => x.isSample);

  const handleRequestNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      await updatePreferences({ notificationsEnabled: true });
      showBrowserNotification(t.appName, t.settings.testNotifBody);
    }
  };

  const handleTestNotification = () => {
    const sent = showBrowserNotification(t.appName, t.settings.testNotifBody);
    if (!sent) {
      pushToast(t.appName, t.settings.testNotifBody, 'info');
    }
  };

  const handleExport = async () => {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flowtask-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorkspaceBackup;
      await importBackup(parsed);
      pushToast(t.settings.importSuccess, undefined, 'success');
    } catch {
      pushToast(t.settings.importError, undefined, 'warning');
    } finally {
      e.target.value = '';
    }
  };

  const notifLabelMap = {
    granted: t.settings.notifGranted,
    denied: t.settings.notifDenied,
    default: t.settings.notifDefault,
    unsupported: t.settings.notifUnsupported,
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {t.settings.title}
      </h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Language & Theme */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.settings.appearanceSection}
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.settings.language}
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updatePreferences({ language: 'en' })}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors ${
                  preferences.language === 'en'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Globe className="h-4 w-4" />
                <span>English (LTR · Gregorian)</span>
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ language: 'fa' })}
                className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors ${
                  preferences.language === 'fa'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Globe className="h-4 w-4" />
                <span>فارسی (RTL · شمسی)</span>
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {t.settings.theme}
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updatePreferences({ theme: mode })}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                    preferences.theme === mode
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode === 'light' && <Sun className="h-3.5 w-3.5" />}
                  {mode === 'dark' && <Moon className="h-3.5 w-3.5" />}
                  <span>
                    {mode === 'light'
                      ? t.settings.themeLight
                      : mode === 'dark'
                      ? t.settings.themeDark
                      : t.settings.themeSystem}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Profile & Targets */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.settings.profileSection}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.settings.displayName}
              </label>
              <input
                type="text"
                value={preferences.displayName}
                onChange={(e) => updatePreferences({ displayName: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.settings.role}
              </label>
              <select
                value={preferences.role}
                onChange={(e) => updatePreferences({ role: e.target.value as UserRole })}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t.roles[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.settings.dailyGoal}
              </label>
              <input
                type="number"
                min={30}
                max={720}
                value={preferences.dailyGoalMinutes}
                onChange={(e) =>
                  updatePreferences({ dailyGoalMinutes: Math.max(30, Number(e.target.value) || 180) })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.settings.pomodoroFocus}
              </label>
              <input
                type="number"
                min={10}
                max={90}
                value={preferences.pomodoroFocusMinutes}
                onChange={(e) =>
                  updatePreferences({
                    pomodoroFocusMinutes: Math.max(10, Number(e.target.value) || 25),
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.settings.pomodoroBreak}
              </label>
              <input
                type="number"
                min={3}
                max={30}
                value={preferences.pomodoroBreakMinutes}
                onChange={(e) =>
                  updatePreferences({
                    pomodoroBreakMinutes: Math.max(3, Number(e.target.value) || 5),
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </section>

        {/* Notifications & PWA */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.settings.notificationsSection}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.settings.notifStatus}:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {notifLabelMap[notifPermission]}
            </span>
          </p>

          <div className="flex flex-wrap gap-2">
            {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 dark:bg-teal-600"
              >
                <Bell className="h-4 w-4" />
                <span>{t.settings.enableNotif}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleTestNotification}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              <span>{t.settings.testNotif}</span>
            </button>
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.settings.pwaSection}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isInstalled ? t.settings.pwaInstalled : t.settings.pwaBrowser}
            </p>
            <div className="mt-3">
              <PWAInstallButton />
            </div>
          </div>
        </section>

        {/* Storage, Backup & Reset */}
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.settings.syncSection}
          </h2>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t.settings.syncLocalNotice}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              <span>{t.settings.exportBackup}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Upload className="h-4 w-4" />
              <span>{t.settings.importBackup}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            {hasSampleTasks && (
              <button
                type="button"
                onClick={clearSampleData}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              >
                <Trash2 className="h-4 w-4" />
                <span>{t.settings.clearSampleData}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.settings.resetAll}</span>
            </button>
          </div>

          {confirmReset && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/60">
              <p className="text-sm font-semibold text-red-900 dark:text-red-200">
                {t.settings.resetConfirmTitle}
              </p>
              <p className="mt-1 text-xs text-red-700 dark:text-red-300">
                {t.settings.resetConfirmBody}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await resetWorkspace();
                    setConfirmReset(false);
                  }}
                  className="min-h-[40px] rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  {t.common.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Check, Globe, Moon, Sun } from 'lucide-react';
import { useFlowTask } from '../context/FlowTaskContext';
import { getTranslations } from '../i18n';
import { Language, ThemeMode, UserRole } from '../types/flowtask';
import { formatNumber } from '../utils/jalali';

const ALL_ROLES: UserRole[] = [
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

export const OnboardingModal: React.FC = () => {
  const { preferences, updatePreferences, completeOnboarding } = useFlowTask();

  const [language, setLanguage] = useState<Language>(preferences.language);
  const [theme, setTheme] = useState<ThemeMode>(preferences.theme);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('personal');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(180);
  const [includeSamples, setIncludeSamples] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const localT = getTranslations(language);

  const handleLangChange = (nextLang: Language) => {
    setLanguage(nextLang);
    updatePreferences({ language: nextLang });
  };

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    updatePreferences({ theme: nextTheme });
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await completeOnboarding({
        displayName,
        language,
        theme,
        role,
        dailyGoalMinutes,
        includeSamples,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const goalOptions = [90, 120, 180, 240, 300];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="my-auto w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="FlowTask" className="h-10 w-10 rounded-xl" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {localT.onboarding.welcome}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {localT.onboarding.subtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleFinish} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {localT.onboarding.languageLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleLangChange('en')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                    language === 'en'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>English (LTR)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLangChange('fa')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                    language === 'fa'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>فارسی (RTL)</span>
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {localT.onboarding.themeLabel}
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                    theme === 'light'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>{localT.settings.themeLight}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                    theme === 'dark'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  <span>{localT.settings.themeDark}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {localT.onboarding.nameLabel}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={localT.onboarding.namePlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                {localT.onboarding.goalLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {goalOptions.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyGoalMinutes(mins)}
                    className={`min-h-[40px] rounded-xl px-3 text-xs font-medium tabular-nums transition-colors ${
                      dailyGoalMinutes === mins
                        ? 'bg-teal-700 text-white dark:bg-teal-600'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {formatNumber(mins, language)} {localT.common.minShort}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
              {localT.onboarding.roleLabel}
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ALL_ROLES.map((r) => {
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-start text-xs font-medium transition-colors ${
                      active
                        ? 'border-teal-600 bg-teal-50 text-teal-900 dark:border-teal-500 dark:bg-teal-950/60 dark:text-teal-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {localT.roles[r]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <button
              type="button"
              onClick={() => setIncludeSamples((v) => !v)}
              className="flex w-full items-start gap-3 text-start"
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                  includeSamples
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                }`}
              >
                {includeSamples && <Check className="h-3.5 w-3.5" />}
              </span>
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {localT.onboarding.sampleLabel}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {localT.onboarding.sampleHint}
                </p>
              </div>
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[48px] w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            {localT.onboarding.startButton}
          </button>
        </form>
      </div>
    </div>
  );
};

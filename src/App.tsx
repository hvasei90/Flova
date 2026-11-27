import React from 'react';
import { AppShell } from './components/AppShell';
import { OnboardingModal } from './components/OnboardingModal';
import { FlowTaskProvider, useFlowTask } from './context/FlowTaskContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CalendarPage } from './pages/CalendarPage';
import { DashboardPage } from './pages/DashboardPage';
import { FocusPage } from './pages/FocusPage';
import { SettingsPage } from './pages/SettingsPage';
import { TasksPage } from './pages/TasksPage';

const FlowTaskRouter: React.FC = () => {
  const { isReady, activeView, preferences, t } = useFlowTask();

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        {t.common.loading}
      </div>
    );
  }

  return (
    <>
      <AppShell>
        {activeView === 'dashboard' && <DashboardPage />}
        {activeView === 'tasks' && <TasksPage />}
        {activeView === 'calendar' && <CalendarPage />}
        {activeView === 'focus' && <FocusPage />}
        {activeView === 'analytics' && <AnalyticsPage />}
        {activeView === 'settings' && <SettingsPage />}
      </AppShell>
      {!preferences.onboardingCompleted && <OnboardingModal />}
    </>
  );
};

export default function App() {
  return (
    <FlowTaskProvider>
      <FlowTaskRouter />
    </FlowTaskProvider>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { ExerciseVideoModal } from './components/ui/ExerciseVideoModal';
import { ToastContainer } from './components/ui/Toast';
import { AdminView } from './components/views/AdminView';
import { DashboardView } from './components/views/DashboardView';
import { DietView } from './components/views/DietView';
import { MembershipView } from './components/views/MembershipView';
import { ProfileView } from './components/views/ProfileView';
import { ProgressView } from './components/views/ProgressView';
import { WorkoutsView } from './components/views/WorkoutsView';
import { FitZoneProvider, useFitZone } from './store/useFitZoneStore';
import type { AppRoute, Exercise, WorkoutPlan } from './types';

function FitZoneApp() {
  const { currentUser } = useFitZone();
  const [activeRoute, setActiveRoute] = useState<AppRoute>('dashboard');
  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [inspectedExercise, setInspectedExercise] = useState<Exercise | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleNavigate = (route: AppRoute) => {
    setActiveRoute(route);
    if (route !== 'workouts') {
      setActivePlan(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPlan = (plan: WorkoutPlan) => {
    setActivePlan(plan);
    setActiveRoute('workouts');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!currentUser) {
    return (
      <>
        <AuthScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        onOpenSearch={() => setSearchOpen(true)}
      >
        {activeRoute === 'dashboard' && (
          <DashboardView
            onNavigate={handleNavigate}
            onStartPlan={handleStartPlan}
            onInspectExercise={setInspectedExercise}
          />
        )}
        {activeRoute === 'workouts' && (
          <WorkoutsView
            activePlan={activePlan}
            onSelectPlan={setActivePlan}
            onInspectExercise={setInspectedExercise}
          />
        )}
        {activeRoute === 'diet' && <DietView />}
        {activeRoute === 'progress' && <ProgressView />}
        {activeRoute === 'membership' && <MembershipView />}
        {activeRoute === 'profile' && <ProfileView />}
        {activeRoute === 'admin' && <AdminView />}
      </AppShell>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
        onInspectExercise={setInspectedExercise}
      />

      <ExerciseVideoModal
        exercise={inspectedExercise}
        onClose={() => setInspectedExercise(null)}
      />

      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <FitZoneProvider>
      <FitZoneApp />
    </FitZoneProvider>
  );
}

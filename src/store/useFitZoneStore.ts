import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { generateSalt, hashPassword, makeId, verifyPassword } from '../lib/crypto';
import { computeMacroTargets, futureDateISO, todayISO } from '../lib/date';
import { sendBrowserNotification } from '../lib/notifications';
import type {
  AppNotification,
  BodyMeasurement,
  Exercise,
  FitnessGoal,
  FitZoneDatabase,
  MealItem,
  MemberStatus,
  MembershipPlan,
  MembershipTierId,
  UserProfile,
  UserRole,
  WorkoutPlan,
  WorkoutReminder,
  WorkoutSessionLog,
} from '../types';
import { createInitialDatabase } from './seedData';

const STORAGE_KEY = 'fitzone_db_v1';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface SignupInput {
  name: string;
  email: string;
  password: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  heightCm: number;
  weightKg: number;
  fitnessGoal: FitnessGoal;
  role?: UserRole;
}

interface FitZoneContextValue {
  db: FitZoneDatabase;
  currentUser: UserProfile | null;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  pushToast: (message: string, tone?: ToastItem['tone']) => void;

  // Auth
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (input: SignupInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (patch: Partial<Omit<UserProfile, 'id' | 'passwordHash' | 'passwordSalt'>>) => void;

  // Workouts
  logWorkoutSession: (input: Omit<WorkoutSessionLog, 'id' | 'userId' | 'completedAt'>) => void;
  addWorkoutPlan: (plan: Omit<WorkoutPlan, 'id'>) => void;
  updateWorkoutPlan: (id: string, patch: Partial<Omit<WorkoutPlan, 'id'>>) => void;
  deleteWorkoutPlan: (id: string) => void;
  addExerciseToPlan: (planId: string, exercise: Omit<Exercise, 'id'>) => void;

  // Nutrition & Water
  addMeal: (meal: Omit<MealItem, 'id' | 'userId'>) => void;
  deleteMeal: (id: string) => void;
  getWaterToday: () => number;
  addWater: (deltaMl: number) => void;
  setWaterExact: (amountMl: number) => void;

  // Progress
  logWeight: (weightKg: number, bodyFatPct?: number, date?: string) => void;
  logMeasurement: (input: Omit<BodyMeasurement, 'id' | 'userId'>) => void;

  // Membership & Payments
  renewOrSwitchMembership: (tierId: MembershipTierId, billing: 'monthly' | 'annual', method: string) => void;
  updateMembershipPlan: (id: MembershipTierId, patch: Partial<Omit<MembershipPlan, 'id'>>) => void;

  // Admin
  toggleMemberStatus: (userId: string) => void;
  updateMemberAdmin: (userId: string, patch: { status?: MemberStatus; membershipTierId?: MembershipTierId; role?: UserRole }) => void;
  deleteMember: (userId: string) => void;

  // Reminders & Notifications
  addReminder: (input: Omit<WorkoutReminder, 'id' | 'userId'>) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  sendTestNotification: () => void;
}

const FitZoneContext = createContext<FitZoneContextValue | null>(null);

function loadInitialDb(): FitZoneDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FitZoneDatabase;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.workoutPlans)) {
        return parsed;
      }
    }
  } catch {
    // Corrupted storage falls back cleanly to initial seed
  }
  return createInitialDatabase();
}

export function FitZoneProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<FitZoneDatabase>(loadInitialDb);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Handle storage quota silently
    }
  }, [db]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = makeId('tst');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === db.currentUserId) ?? null,
    [db.users, db.currentUserId]
  );

  const appendNotification = (
    prev: FitZoneDatabase,
    userId: string,
    title: string,
    message: string,
    category: AppNotification['category']
  ): AppNotification[] => [
    {
      id: makeId('not'),
      userId,
      title,
      message,
      createdAt: new Date().toISOString(),
      read: false,
      category,
    },
    ...prev.notifications.slice(0, 49),
  ];

  // Check active workout reminders once per minute
  useEffect(() => {
    if (!currentUser) return;
    const firedKey = 'fitzone_fired_reminders';
    const interval = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const day = now.toLocaleDateString('en-US', { weekday: 'short' });
      const dateStr = todayISO();
      let fired: Record<string, boolean> = {};
      try {
        fired = JSON.parse(sessionStorage.getItem(firedKey) || '{}');
      } catch {
        fired = {};
      }
      db.reminders
        .filter((r) => r.userId === currentUser.id && r.enabled && r.time === hhmm && r.days.includes(day))
        .forEach((r) => {
          const stamp = `${r.id}_${dateStr}_${hhmm}`;
          if (!fired[stamp]) {
            fired[stamp] = true;
            try {
              sessionStorage.setItem(firedKey, JSON.stringify(fired));
            } catch {
              // ignore
            }
            sendBrowserNotification(`FITZONE Reminder`, r.title);
            pushToast(`Reminder: ${r.title}`, 'info');
            setDb((prev) => ({
              ...prev,
              notifications: appendNotification(prev, currentUser.id, 'Workout Reminder', r.title, 'reminder'),
            }));
          }
        });
    }, 25000);
    return () => clearInterval(interval);
  }, [currentUser, db.reminders, pushToast]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const normalized = email.trim().toLowerCase();
      const found = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!found) {
        return { ok: false, error: 'No account found for that email address.' };
      }
      const valid = await verifyPassword(password, found.passwordSalt, found.passwordHash);
      if (!valid) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      setDb((prev) => ({ ...prev, currentUserId: found.id }));
      pushToast(`Welcome back, ${found.name.split(' ')[0]}!`);
      return { ok: true };
    },
    [db.users, pushToast]
  );

  const signup = useCallback(
    async (input: SignupInput): Promise<{ ok: boolean; error?: string }> => {
      const normalized = input.email.trim().toLowerCase();
      if (!input.name.trim()) return { ok: false, error: 'Please enter your full name.' };
      if (!normalized.includes('@')) return { ok: false, error: 'Enter a valid email address.' };
      if (input.password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(input.password, salt);
      const id = makeId('usr');
      const draft: UserProfile = {
        id,
        name: input.name.trim(),
        email: normalized,
        passwordHash,
        passwordSalt: salt,
        role: input.role ?? 'member',
        age: Math.max(13, Math.min(100, Number(input.age) || 25)),
        gender: input.gender,
        heightCm: Math.max(120, Math.min(240, Number(input.heightCm) || 175)),
        currentWeightKg: Math.max(30, Math.min(250, Number(input.weightKg) || 72)),
        targetWeightKg: Math.max(30, Math.min(250, Number(input.weightKg) || 72)),
        fitnessGoal: input.fitnessGoal,
        activityLevel: 'Moderate',
        avatarUrl: '',
        status: 'active',
        membershipTierId: 'basic',
        membershipExpiry: futureDateISO(30),
        joinedAt: todayISO(),
        dailyCalorieTarget: 2200,
        dailyWaterTargetMl: 2800,
      };
      const macros = computeMacroTargets(draft);
      draft.dailyCalorieTarget = macros.calories;

      setDb((prev) => ({
        ...prev,
        users: [...prev.users, draft],
        weightEntries: [
          ...prev.weightEntries,
          { id: makeId('w'), userId: id, date: todayISO(), weightKg: draft.currentWeightKg },
        ],
        notifications: appendNotification(
          prev,
          id,
          'Welcome to FITZONE',
          `Your 30-day ${draft.membershipTierId.toUpperCase()} starter access is active. Explore your first workout plan.`,
          'system'
        ),
        currentUserId: id,
      }));
      pushToast(`Account created. Welcome to FITZONE, ${draft.name.split(' ')[0]}!`);
      return { ok: true };
    },
    [db.users, pushToast]
  );

  const logout = useCallback(() => {
    setDb((prev) => ({ ...prev, currentUserId: null }));
    pushToast('Signed out successfully.', 'info');
  }, [pushToast]);

  const updateProfile = useCallback(
    (patch: Partial<Omit<UserProfile, 'id' | 'passwordHash' | 'passwordSalt'>>) => {
      if (!currentUser) return;
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== currentUser.id) return u;
          const next = { ...u, ...patch };
          if (!patch.dailyCalorieTarget) {
            next.dailyCalorieTarget = computeMacroTargets(next).calories;
          }
          return next;
        }),
      }));
      pushToast('Profile updated.');
    },
    [currentUser, pushToast]
  );

  const logWorkoutSession = useCallback(
    (input: Omit<WorkoutSessionLog, 'id' | 'userId' | 'completedAt'>) => {
      if (!currentUser) return;
      const entry: WorkoutSessionLog = {
        ...input,
        id: makeId('log'),
        userId: currentUser.id,
        completedAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        workoutLogs: [entry, ...prev.workoutLogs],
        notifications: appendNotification(
          prev,
          currentUser.id,
          'Workout Completed',
          `Finished ${input.planTitle} · ${input.caloriesBurned} kcal burned in ${input.durationMin} min.`,
          'workout'
        ),
      }));
      pushToast(`Logged ${input.planTitle} (+${input.caloriesBurned} kcal)`);
    },
    [currentUser, pushToast]
  );

  const addWorkoutPlan = useCallback(
    (plan: Omit<WorkoutPlan, 'id'>) => {
      const created: WorkoutPlan = { ...plan, id: makeId('plan') };
      setDb((prev) => ({ ...prev, workoutPlans: [created, ...prev.workoutPlans] }));
      pushToast(`Added workout plan "${created.title}".`);
    },
    [pushToast]
  );

  const updateWorkoutPlan = useCallback(
    (id: string, patch: Partial<Omit<WorkoutPlan, 'id'>>) => {
      setDb((prev) => ({
        ...prev,
        workoutPlans: prev.workoutPlans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      pushToast('Workout plan updated.');
    },
    [pushToast]
  );

  const deleteWorkoutPlan = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        workoutPlans: prev.workoutPlans.filter((p) => p.id !== id),
      }));
      pushToast('Workout plan removed.', 'info');
    },
    [pushToast]
  );

  const addExerciseToPlan = useCallback(
    (planId: string, exercise: Omit<Exercise, 'id'>) => {
      setDb((prev) => ({
        ...prev,
        workoutPlans: prev.workoutPlans.map((p) =>
          p.id === planId
            ? { ...p, exercises: [...p.exercises, { ...exercise, id: makeId('ex') }] }
            : p
        ),
      }));
      pushToast(`Added ${exercise.name}.`);
    },
    [pushToast]
  );

  const addMeal = useCallback(
    (meal: Omit<MealItem, 'id' | 'userId'>) => {
      if (!currentUser) return;
      const item: MealItem = { ...meal, id: makeId('meal'), userId: currentUser.id };
      setDb((prev) => ({ ...prev, meals: [...prev.meals, item] }));
      pushToast(`Added ${meal.name} to ${meal.mealType}.`);
    },
    [currentUser, pushToast]
  );

  const deleteMeal = useCallback(
    (id: string) => {
      setDb((prev) => ({ ...prev, meals: prev.meals.filter((m) => m.id !== id) }));
      pushToast('Meal removed.', 'info');
    },
    [pushToast]
  );

  const getWaterToday = useCallback(() => {
    if (!currentUser) return 0;
    const today = todayISO();
    return db.waterLogs.find((w) => w.userId === currentUser.id && w.date === today)?.amountMl ?? 0;
  }, [currentUser, db.waterLogs]);

  const setWaterExact = useCallback(
    (amountMl: number) => {
      if (!currentUser) return;
      const today = todayISO();
      const clamped = Math.max(0, Math.min(8000, Math.round(amountMl)));
      setDb((prev) => {
        const exists = prev.waterLogs.some((w) => w.userId === currentUser.id && w.date === today);
        return {
          ...prev,
          waterLogs: exists
            ? prev.waterLogs.map((w) =>
                w.userId === currentUser.id && w.date === today ? { ...w, amountMl: clamped } : w
              )
            : [...prev.waterLogs, { userId: currentUser.id, date: today, amountMl: clamped }],
        };
      });
    },
    [currentUser]
  );

  const addWater = useCallback(
    (deltaMl: number) => {
      const current = getWaterToday();
      setWaterExact(current + deltaMl);
    },
    [getWaterToday, setWaterExact]
  );

  const logWeight = useCallback(
    (weightKg: number, bodyFatPct?: number, date = todayISO()) => {
      if (!currentUser) return;
      setDb((prev) => {
        const filtered = prev.weightEntries.filter(
          (w) => !(w.userId === currentUser.id && w.date === date)
        );
        const updatedEntries = [
          ...filtered,
          { id: makeId('w'), userId: currentUser.id, date, weightKg, bodyFatPct },
        ].sort((a, b) => a.date.localeCompare(b.date));
        return {
          ...prev,
          weightEntries: updatedEntries,
          users: prev.users.map((u) =>
            u.id === currentUser.id ? { ...u, currentWeightKg: weightKg } : u
          ),
        };
      });
      pushToast(`Weight logged: ${weightKg.toFixed(1)} kg`);
    },
    [currentUser, pushToast]
  );

  const logMeasurement = useCallback(
    (input: Omit<BodyMeasurement, 'id' | 'userId'>) => {
      if (!currentUser) return;
      setDb((prev) => ({
        ...prev,
        measurements: [
          ...prev.measurements,
          { ...input, id: makeId('m'), userId: currentUser.id },
        ].sort((a, b) => a.date.localeCompare(b.date)),
      }));
      pushToast('Body measurements saved.');
    },
    [currentUser, pushToast]
  );

  const renewOrSwitchMembership = useCallback(
    (tierId: MembershipTierId, billing: 'monthly' | 'annual', method: string) => {
      if (!currentUser) return;
      const plan = db.membershipPlans.find((p) => p.id === tierId);
      if (!plan) return;
      const amount = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
      const daysToAdd = billing === 'annual' ? 365 : 30;
      const currentExpiry = new Date(currentUser.membershipExpiry).getTime();
      const baseMs = Math.max(Date.now(), currentExpiry);
      const nextExpiry = new Date(baseMs + daysToAdd * 86400000).toISOString().slice(0, 10);
      const invoiceNo = `FZ-2026-${Math.floor(1100 + Math.random() * 8800)}`;

      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? { ...u, membershipTierId: tierId, membershipExpiry: nextExpiry, status: 'active' }
            : u
        ),
        payments: [
          {
            id: makeId('pay'),
            userId: currentUser.id,
            userName: currentUser.name,
            planId: tierId,
            planName: plan.name,
            amount,
            currency: 'USD',
            date: todayISO(),
            method,
            status: 'Paid',
            invoiceNo,
          },
          ...prev.payments,
        ],
        notifications: appendNotification(
          prev,
          currentUser.id,
          'Membership Renewed',
          `${plan.name} (${billing}) payment of $${amount} confirmed. Invoice ${invoiceNo}.`,
          'membership'
        ),
      }));
      pushToast(`${plan.name} membership active until ${nextExpiry}.`);
    },
    [currentUser, db.membershipPlans, pushToast]
  );

  const updateMembershipPlan = useCallback(
    (id: MembershipTierId, patch: Partial<Omit<MembershipPlan, 'id'>>) => {
      setDb((prev) => ({
        ...prev,
        membershipPlans: prev.membershipPlans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      pushToast('Membership tier updated.');
    },
    [pushToast]
  );

  const toggleMemberStatus = useCallback(
    (userId: string) => {
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u
        ),
      }));
      pushToast('Member status updated.');
    },
    [pushToast]
  );

  const updateMemberAdmin = useCallback(
    (
      userId: string,
      patch: { status?: MemberStatus; membershipTierId?: MembershipTierId; role?: UserRole }
    ) => {
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
      }));
      pushToast('Member record saved.');
    },
    [pushToast]
  );

  const deleteMember = useCallback(
    (userId: string) => {
      if (currentUser?.id === userId) {
        pushToast('You cannot remove your own active session account.', 'error');
        return;
      }
      setDb((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      }));
      pushToast('Member removed.', 'info');
    },
    [currentUser, pushToast]
  );

  const addReminder = useCallback(
    (input: Omit<WorkoutReminder, 'id' | 'userId'>) => {
      if (!currentUser) return;
      setDb((prev) => ({
        ...prev,
        reminders: [...prev.reminders, { ...input, id: makeId('rem'), userId: currentUser.id }],
      }));
      pushToast('Workout reminder saved.');
    },
    [currentUser, pushToast]
  );

  const toggleReminder = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    }));
  }, []);

  const deleteReminder = useCallback(
    (id: string) => {
      setDb((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
      pushToast('Reminder deleted.', 'info');
    },
    [pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, read: true } : n
      ),
    }));
  }, [currentUser]);

  const sendTestNotification = useCallback(() => {
    if (!currentUser) return;
    const sent = sendBrowserNotification(
      'FITZONE Push Check',
      'Workout reminders and session alerts are active.'
    );
    setDb((prev) => ({
      ...prev,
      notifications: appendNotification(
        prev,
        currentUser.id,
        'Notifications Verified',
        sent
          ? 'Browser push alert delivered successfully.'
          : 'In-app alert active. Enable browser notifications to receive OS banners.',
        'system'
      ),
    }));
    pushToast(sent ? 'Push notification delivered.' : 'In-app alert created.', 'info');
  }, [currentUser, pushToast]);

  const value: FitZoneContextValue = {
    db,
    currentUser,
    toasts,
    dismissToast,
    pushToast,
    login,
    signup,
    logout,
    updateProfile,
    logWorkoutSession,
    addWorkoutPlan,
    updateWorkoutPlan,
    deleteWorkoutPlan,
    addExerciseToPlan,
    addMeal,
    deleteMeal,
    getWaterToday,
    addWater,
    setWaterExact,
    logWeight,
    logMeasurement,
    renewOrSwitchMembership,
    updateMembershipPlan,
    toggleMemberStatus,
    updateMemberAdmin,
    deleteMember,
    addReminder,
    toggleReminder,
    deleteReminder,
    markNotificationRead,
    markAllNotificationsRead,
    sendTestNotification,
  };

  return React.createElement(FitZoneContext.Provider, { value }, children);
}

export function useFitZone(): FitZoneContextValue {
  const ctx = useContext(FitZoneContext);
  if (!ctx) throw new Error('useFitZone must be used inside FitZoneProvider');
  return ctx;
}

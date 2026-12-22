import type { FitnessGoal, UserProfile } from '../types';

export function todayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function offsetDateISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function futureDateISO(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function daysUntil(iso: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function computeBMI(weightKg: number, heightCm: number): { value: number; category: string } {
  if (!weightKg || !heightCm) return { value: 0, category: 'N/A' };
  const m = heightCm / 100;
  const bmi = Number((weightKg / (m * m)).toFixed(1));
  if (bmi < 18.5) return { value: bmi, category: 'Underweight' };
  if (bmi < 25) return { value: bmi, category: 'Optimal' };
  if (bmi < 30) return { value: bmi, category: 'Above Range' };
  return { value: bmi, category: 'Elevated' };
}

export function computeBMR(user: Pick<UserProfile, 'heightCm' | 'age' | 'gender'> & { weightKg: number }): number {
  const base = 10 * user.weightKg + 6.25 * user.heightCm - 5 * user.age;
  if (user.gender === 'Female') return Math.round(base - 161);
  return Math.round(base + 5);
}

export function computeMacroTargets(user: UserProfile): {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
} {
  const bmr = computeBMR({
    weightKg: user.currentWeightKg,
    heightCm: user.heightCm,
    age: user.age,
    gender: user.gender,
  });
  const multMap = {
    Sedentary: 1.25,
    Moderate: 1.45,
    Active: 1.62,
    Athlete: 1.8,
  } as const;
  const tdee = bmr * multMap[user.activityLevel];

  let calories = Math.round(tdee);
  let proteinRatio = 0.3;
  let carbsRatio = 0.42;
  let fatRatio = 0.28;

  const goalAdjust: Record<FitnessGoal, number> = {
    'Muscle Gain': 260,
    'Fat Loss': -420,
    Strength: 180,
    Endurance: 120,
    Maintenance: 0,
  };
  calories = Math.max(1400, Math.round((tdee + goalAdjust[user.fitnessGoal]) / 10) * 10);

  if (user.fitnessGoal === 'Fat Loss') {
    proteinRatio = 0.36;
    carbsRatio = 0.34;
    fatRatio = 0.3;
  } else if (user.fitnessGoal === 'Muscle Gain' || user.fitnessGoal === 'Strength') {
    proteinRatio = 0.31;
    carbsRatio = 0.45;
    fatRatio = 0.24;
  } else if (user.fitnessGoal === 'Endurance') {
    proteinRatio = 0.25;
    carbsRatio = 0.52;
    fatRatio = 0.23;
  }

  return {
    calories,
    proteinG: Math.round((calories * proteinRatio) / 4),
    carbsG: Math.round((calories * carbsRatio) / 4),
    fatG: Math.round((calories * fatRatio) / 9),
  };
}

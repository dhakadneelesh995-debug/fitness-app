import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Droplets,
  Flame,
  Play,
  Plus,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FITZONE_IMAGES } from '../../assets';
import { getGreeting, offsetDateISO, todayISO } from '../../lib/date';
import { useFitZone } from '../../store/useFitZoneStore';
import type { AppRoute, Exercise, WorkoutPlan } from '../../types';
import { SafeImage } from '../ui/SafeImage';

interface DashboardViewProps {
  onNavigate: (route: AppRoute) => void;
  onStartPlan: (plan: WorkoutPlan) => void;
  onInspectExercise: (exercise: Exercise) => void;
}

const WEEK_SCHEDULE = [
  { dayIdx: 1, short: 'Mon', focus: 'Chest & Push', planIndex: 0 },
  { dayIdx: 2, short: 'Tue', focus: 'Back & Pull', planIndex: 1 },
  { dayIdx: 3, short: 'Wed', focus: 'Core Conditioning', planIndex: 5 },
  { dayIdx: 4, short: 'Thu', focus: 'Lower Body Rack', planIndex: 2 },
  { dayIdx: 5, short: 'Fri', focus: 'Shoulders & Arms', planIndex: 4 },
  { dayIdx: 6, short: 'Sat', focus: 'Full-Body Foundation', planIndex: 3 },
  { dayIdx: 0, short: 'Sun', focus: 'Active Recovery', planIndex: 5 },
];

function ProgressRing({ percent }: { percent: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = c - (clamped / 100) * c;
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
      <circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke="#A3FF12"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export function DashboardView({
  onNavigate,
  onStartPlan,
  onInspectExercise,
}: DashboardViewProps) {
  const { db, currentUser, getWaterToday, addWater, pushToast } = useFitZone();
  const todayDayIdx = new Date().getDay();
  const [selectedDayIdx, setSelectedDayIdx] = useState(todayDayIdx);

  const userId = currentUser?.id ?? '';

  const userLogs = useMemo(
    () => (userId ? db.workoutLogs.filter((l) => l.userId === userId) : []),
    [db.workoutLogs, userId]
  );

  const last7DaysData = useMemo(() => {
    const items = [];
    for (let i = 6; i >= 0; i--) {
      const iso = offsetDateISO(i);
      const dayLabel = new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
      const burned = userLogs
        .filter((l) => l.completedAt.slice(0, 10) === iso)
        .reduce((sum, l) => sum + l.caloriesBurned, 0);
      const sessions = userLogs.filter((l) => l.completedAt.slice(0, 10) === iso).length;
      items.push({ day: dayLabel, iso, calories: burned, sessions });
    }
    return items;
  }, [userLogs]);

  if (!currentUser) return null;

  const today = todayISO();
  const todayLogs = userLogs.filter((l) => l.completedAt.slice(0, 10) === today);
  const todayBurned = todayLogs.reduce((sum, l) => sum + l.caloriesBurned, 0);
  const todayMinutes = todayLogs.reduce((sum, l) => sum + l.durationMin, 0);

  const waterMl = getWaterToday();
  const waterPct = Math.round((waterMl / Math.max(1, currentUser.dailyWaterTargetMl)) * 100);

  const todayMeals = db.meals.filter((m) => m.userId === currentUser.id && m.date === today);
  const caloriesIn = todayMeals.reduce((sum, m) => sum + m.calories, 0);

  const weeklyWorkouts = last7DaysData.reduce((s, d) => s + d.sessions, 0);
  const weeklyCalories = last7DaysData.reduce((s, d) => s + d.calories, 0);
  const burnGoal = 550;
  const burnDisplay = todayBurned > 0 ? todayBurned : Math.round(weeklyCalories / Math.max(1, weeklyWorkouts));
  const burnPct = Math.min(100, Math.round((burnDisplay / burnGoal) * 100));

  const selectedSchedule =
    WEEK_SCHEDULE.find((w) => w.dayIdx === selectedDayIdx) ?? WEEK_SCHEDULE[0];
  const scheduledPlan =
    db.workoutPlans[selectedSchedule.planIndex] ?? db.workoutPlans[0];

  const todayReminders = db.reminders
    .filter((r) => r.userId === currentUser.id && r.enabled)
    .slice(0, 3);

  const firstName = currentUser.name.split(' ')[0];

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111315]">
        <div className="grid items-stretch lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative z-10 flex flex-col justify-between p-6 sm:p-8 lg:p-10">
            <div>
              <p className="text-xs font-medium text-[#A3FF12]">
                {getGreeting()} · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </p>
              <h2
                className="mt-2 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-[#F4F5F6] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Welcome Neelesh dhakad
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#C8CDD5] sm:text-base">
                Focus: <span className="font-medium text-[#F4F5F6]">{scheduledPlan?.title}</span>.{' '}
                {currentUser.fitnessGoal} program active with{' '}
                <span className="font-mono text-[#A3FF12] tabular-nums">{weeklyWorkouts}</span>{' '}
                sessions completed in the last 7 days.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {scheduledPlan && (
                <button
                  type="button"
                  onClick={() => onStartPlan(scheduledPlan)}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#A3FF12] px-5 text-sm font-semibold text-[#08090A] transition-colors hover:bg-[#B6FF42] whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Start Today&apos;s Workout
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('diet')}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/12 bg-[#171A1E] px-4 text-sm font-medium text-[#F4F5F6] transition-colors hover:border-white/25 whitespace-nowrap shrink-0"
              >
                Log Nutrition
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative min-h-[210px] lg:min-h-[270px]">
            <SafeImage
              src={FITZONE_IMAGES.hero}
              alt="Today's featured gym training session"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-[#111315]/20 to-transparent lg:bg-gradient-to-r lg:from-[#111315] lg:via-transparent lg:to-transparent" />
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#9DA3AE]">
              <Flame className="h-3.5 w-3.5 text-[#A3FF12]" />
              <span>{todayBurned > 0 ? 'Burned Today' : 'Avg Session Burn'}</span>
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
              {burnDisplay} <span className="font-sans text-xs font-normal text-[#9DA3AE]">kcal</span>
            </div>
            <div className="mt-1 text-xs text-[#9DA3AE] tabular-nums">
              Goal {burnGoal} kcal
            </div>
          </div>
          <ProgressRing percent={burnPct} />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#9DA3AE]">
              <Trophy className="h-3.5 w-3.5 text-[#A3FF12]" />
              <span>Weekly Sessions</span>
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
              {weeklyWorkouts} <span className="font-sans text-xs font-normal text-[#9DA3AE]">/ 5</span>
            </div>
            <div className="mt-1 text-xs text-[#9DA3AE] tabular-nums">
              {weeklyCalories.toLocaleString()} kcal weekly
            </div>
          </div>
          <ProgressRing percent={(weeklyWorkouts / 5) * 100} />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#9DA3AE]">
              <Clock className="h-3.5 w-3.5 text-[#A3FF12]" />
              <span>Active Nutrition</span>
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
              {caloriesIn.toLocaleString()}
            </div>
            <div className="mt-1 text-xs text-[#9DA3AE] tabular-nums">
              of {currentUser.dailyCalorieTarget.toLocaleString()} kcal target
            </div>
          </div>
          <ProgressRing percent={(caloriesIn / Math.max(1, currentUser.dailyCalorieTarget)) * 100} />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#9DA3AE]">
                <Droplets className="h-3.5 w-3.5 text-[#A3FF12]" />
                <span>Water Intake</span>
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
                {(waterMl / 1000).toFixed(2)} <span className="font-sans text-xs font-normal text-[#9DA3AE]">L</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                addWater(250);
                pushToast('Added 250 ml water');
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#A3FF12]/40 bg-[#A3FF12]/10 text-[#A3FF12] transition-colors hover:bg-[#A3FF12] hover:text-[#08090A]"
              aria-label="Add 250ml water"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full bg-[#A3FF12] transition-transform duration-300"
              style={{ width: `${Math.min(100, waterPct)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Main Split: Weekly Workout Summary Chart + Schedule */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Weekly Summary */}
        <section className="rounded-2xl border border-white/8 bg-[#111315] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold tracking-wide text-[#F4F5F6]">
                Weekly Workout Summary
              </h3>
              <p className="mt-0.5 text-xs text-[#9DA3AE]">
                Calories burned across the past 7 days · {todayMinutes} min logged today
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-[#A3FF12] hover:underline whitespace-nowrap shrink-0"
            >
              View full analytics
            </button>
          </div>

          <div className="mt-6 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last7DaysData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9DA3AE', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6B7280', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#171A1E',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 12,
                    color: '#F4F5F6',
                    fontSize: 12,
                  }}
                  formatter={(value: unknown) => [`${value} kcal`, 'Burned']}
                />
                <Bar dataKey="calories" fill="#A3FF12" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Horizontal Day Scroller */}
          <div className="mt-6 border-t border-white/8 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[#9DA3AE]">Weekly Split Schedule</span>
              <span className="text-xs text-[#F4F5F6]">{selectedSchedule.focus}</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEK_SCHEDULE.map((slot) => {
                const active = slot.dayIdx === selectedDayIdx;
                const isToday = slot.dayIdx === todayDayIdx;
                return (
                  <button
                    key={slot.short}
                    type="button"
                    onClick={() => setSelectedDayIdx(slot.dayIdx)}
                    className={`flex flex-col items-center justify-center rounded-xl py-2.5 text-center transition-colors ${
                      active
                        ? 'bg-[#A3FF12] text-[#08090A]'
                        : 'border border-white/8 bg-[#171A1E] text-[#C8CDD5] hover:border-white/20'
                    }`}
                  >
                    <span className="text-[11px] font-semibold">{slot.short}</span>
                    {isToday && (
                      <span
                        className={`mt-1 text-[9px] font-medium ${
                          active ? 'text-[#08090A]/80' : 'text-[#A3FF12]'
                        }`}
                      >
                        Today
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Today's Exercise Schedule */}
        <section className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#111315] p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-bold tracking-wide text-[#F4F5F6]">
                  Today&apos;s Exercises
                </h3>
                <p className="mt-0.5 text-xs text-[#9DA3AE]">
                  {scheduledPlan?.title} · {scheduledPlan?.durationMin} min · {scheduledPlan?.level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('workouts')}
                className="text-xs font-medium text-[#A3FF12] hover:underline whitespace-nowrap shrink-0"
              >
                All plans
              </button>
            </div>

            <div className="mt-5 divide-y divide-white/6">
              {scheduledPlan?.exercises.slice(0, 5).map((ex, idx) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onInspectExercise(ex)}
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-xs text-[#A3FF12] tabular-nums">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#F4F5F6]">{ex.name}</div>
                      <div className="text-xs text-[#9DA3AE] tabular-nums">
                        {ex.sets} sets × {ex.reps} · Rest {ex.restSeconds}s
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-[#9DA3AE] hover:text-[#A3FF12] whitespace-nowrap shrink-0">
                    Form
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Reminders preview */}
          <div className="mt-5 border-t border-white/8 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#9DA3AE]">Active Reminders</span>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="text-xs text-[#A3FF12] hover:underline"
              >
                Manage
              </button>
            </div>
            {todayReminders.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No active reminders set.</p>
            ) : (
              <div className="space-y-2">
                {todayReminders.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#C8CDD5] truncate">
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#A3FF12]" />
                      <span className="truncate">{r.title}</span>
                    </span>
                    <span className="font-mono text-[#9DA3AE] tabular-nums pl-2">{r.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

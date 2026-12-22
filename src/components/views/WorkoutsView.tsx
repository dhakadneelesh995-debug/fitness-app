import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { resolveWorkoutImage } from '../../assets';
import { formatTimer } from '../../lib/date';
import { playTimerChime } from '../../lib/notifications';
import { useFitZone } from '../../store/useFitZoneStore';
import type { DifficultyLevel, Exercise, MuscleGroup, WorkoutPlan } from '../../types';
import { SafeImage } from '../ui/SafeImage';

interface WorkoutsViewProps {
  activePlan: WorkoutPlan | null;
  onSelectPlan: (plan: WorkoutPlan | null) => void;
  onInspectExercise: (exercise: Exercise) => void;
}

const LEVELS: ('All' | DifficultyLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const MUSCLES: ('All' | MuscleGroup)[] = ['All', 'Chest', 'Back', 'Shoulder', 'Arms', 'Legs', 'Abs'];

interface SetState {
  done: boolean;
  weightKg: string;
  reps: string;
}

export function WorkoutsView({
  activePlan,
  onSelectPlan,
  onInspectExercise,
}: WorkoutsViewProps) {
  const { db, currentUser, logWorkoutSession, pushToast } = useFitZone();
  const [levelFilter, setLevelFilter] = useState<'All' | DifficultyLevel>('All');
  const [muscleFilter, setMuscleFilter] = useState<'All' | MuscleGroup>('All');

  // Active workout tracking state
  const [setsMap, setSetsMap] = useState<Record<string, SetState[]>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restLeft, setRestLeft] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Initialize sets when entering a plan
  useEffect(() => {
    if (!activePlan) return;
    const next: Record<string, SetState[]> = {};
    activePlan.exercises.forEach((ex) => {
      const defaultWeight =
        ex.muscleGroup === 'Legs' ? '60' : ex.muscleGroup === 'Abs' ? '0' : '40';
      next[ex.id] = Array.from({ length: ex.sets }, () => ({
        done: false,
        weightKg: defaultWeight,
        reps: ex.reps.split('-')[0].replace(/\D/g, '') || '10',
      }));
    });
    setSetsMap(next);
    setElapsedSec(0);
    setRestLeft(0);
    setRestRunning(false);
  }, [activePlan]);

  // Session stopwatch
  useEffect(() => {
    if (!activePlan) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [activePlan]);

  // Rest countdown timer
  useEffect(() => {
    if (!restRunning) return;
    if (restLeft <= 0) {
      setRestRunning(false);
      playTimerChime();
      pushToast('Rest finished. Start your next set!', 'info');
      return;
    }
    const id = setTimeout(() => setRestLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [restRunning, restLeft, pushToast]);

  const filteredPlans = useMemo(() => {
    return db.workoutPlans.filter((p) => {
      const okLevel = levelFilter === 'All' || p.level === levelFilter;
      const okMuscle = muscleFilter === 'All' || p.muscleGroups.includes(muscleFilter);
      return okLevel && okMuscle;
    });
  }, [db.workoutPlans, levelFilter, muscleFilter]);

  const completedPlanIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    return new Set(
      db.workoutLogs
        .filter((l) => l.userId === currentUser.id)
        .map((l) => l.planId)
    );
  }, [db.workoutLogs, currentUser]);

  if (activePlan) {
    let totalSets = 0;
    let doneSets = 0;
    let totalVolume = 0;
    let estCalories = 0;
    const completedExercises: string[] = [];

    activePlan.exercises.forEach((ex) => {
      const arr = setsMap[ex.id] || [];
      totalSets += arr.length;
      let exHasDone = false;
      arr.forEach((s) => {
        if (s.done) {
          doneSets += 1;
          exHasDone = true;
          estCalories += ex.caloriesPerSet;
          totalVolume += (Number(s.weightKg) || 10) * (Number(s.reps) || 1);
        }
      });
      if (exHasDone) completedExercises.push(ex.name);
    });

    const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;

    const toggleSet = (ex: Exercise, setIdx: number) => {
      setSetsMap((prev) => {
        const current = [...(prev[ex.id] || [])];
        const nextDone = !current[setIdx].done;
        current[setIdx] = { ...current[setIdx], done: nextDone };
        if (nextDone) {
          setRestLeft(ex.restSeconds);
          setRestRunning(true);
        }
        return { ...prev, [ex.id]: current };
      });
    };

    const updateSetField = (exId: string, setIdx: number, field: 'weightKg' | 'reps', value: string) => {
      setSetsMap((prev) => {
        const current = [...(prev[exId] || [])];
        current[setIdx] = { ...current[setIdx], [field]: value };
        return { ...prev, [exId]: current };
      });
    };

    const handleFinishWorkout = () => {
      if (doneSets === 0) {
        pushToast('Complete at least one set before logging this session.', 'error');
        return;
      }
      logWorkoutSession({
        planId: activePlan.id,
        planTitle: activePlan.title,
        muscleGroups: activePlan.muscleGroups,
        durationMin: Math.max(1, Math.round(elapsedSec / 60)),
        caloriesBurned: Math.max(60, estCalories),
        setsCompleted: doneSets,
        totalVolumeKg: Math.round(totalVolume),
        exercisesCompleted: completedExercises,
      });
      onSelectPlan(null);
    };

    return (
      <div className="space-y-6 animate-view-enter">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectPlan(null)}
            className="inline-flex items-center gap-2 text-sm text-[#9DA3AE] transition-colors hover:text-[#F4F5F6]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to plans
          </button>

          <div className="flex items-center gap-4 text-xs text-[#C8CDD5] tabular-nums">
            <span className="flex items-center gap-1.5 font-mono">
              <Clock className="h-4 w-4 text-[#A3FF12]" />
              {formatTimer(elapsedSec)}
            </span>
            <span className="font-mono text-[#A3FF12]">{doneSets}/{totalSets} sets ({pct}%)</span>
          </div>
        </div>

        {/* Plan Header & Live Rest Timer */}
        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="rounded-2xl border border-white/10 bg-[#111315] p-6">
            <p className="text-xs text-[#A3FF12]">
              {activePlan.level} · {activePlan.muscleGroups.join(' · ')}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#F4F5F6]">
              {activePlan.title}
            </h2>
            <p className="mt-2 text-sm text-[#9DA3AE]">{activePlan.subtitle}</p>
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full bg-[#A3FF12] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111315] p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs text-[#9DA3AE]">
                <Timer className="h-4 w-4 text-[#A3FF12]" />
                Rest Countdown
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRestLeft((s) => s + 15);
                    setRestRunning(true);
                  }}
                  className="rounded-lg border border-white/10 bg-[#171A1E] px-2.5 py-1 text-[11px] text-[#C8CDD5] hover:border-white/25"
                >
                  +15s
                </button>
              </div>
            </div>
            <div className="my-2 font-mono text-4xl font-semibold text-[#F4F5F6] tabular-nums">
              {formatTimer(restLeft)}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (restLeft === 0) setRestLeft(60);
                  setRestRunning((r) => !r);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#A3FF12] py-2 text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
              >
                {restRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {restRunning ? 'Pause' : 'Start 60s'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestRunning(false);
                  setRestLeft(0);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#171A1E] text-[#9DA3AE] hover:text-[#F4F5F6]"
                aria-label="Reset timer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Exercises List with Interactive Sets */}
        <div className="space-y-4">
          {activePlan.exercises.map((ex, idx) => {
            const setRows = setsMap[ex.id] || [];
            return (
              <div
                key={ex.id}
                className="rounded-2xl border border-white/8 bg-[#111315] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/6 pb-4">
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-sm font-semibold text-[#A3FF12] tabular-nums pt-0.5">
                      0{idx + 1}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-[#F4F5F6]">{ex.name}</h3>
                      <p className="mt-0.5 text-xs text-[#9DA3AE]">
                        {ex.muscleGroup} · {ex.equipment} · Tempo {ex.tempo} · Rest {ex.restSeconds}s
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectExercise(ex)}
                    className="rounded-xl border border-white/10 bg-[#171A1E] px-3 py-1.5 text-xs font-medium text-[#F4F5F6] transition-colors hover:border-[#A3FF12]/50 whitespace-nowrap shrink-0"
                  >
                    Watch Form Guide
                  </button>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[360px] text-left text-xs">
                    <thead>
                      <tr className="text-[#6B7280]">
                        <th className="py-2 font-medium">Set</th>
                        <th className="py-2 font-medium">Weight (kg)</th>
                        <th className="py-2 font-medium">Reps</th>
                        <th className="py-2 text-right font-medium">Complete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {setRows.map((row, sIdx) => (
                        <tr key={sIdx}>
                          <td className="py-2.5 font-mono text-[#9DA3AE] tabular-nums">
                            {sIdx + 1}
                          </td>
                          <td className="py-2.5">
                            <input
                              type="number"
                              min={0}
                              value={row.weightKg}
                              onChange={(e) => updateSetField(ex.id, sIdx, 'weightKg', e.target.value)}
                              className="w-20 rounded-lg border border-white/10 bg-[#171A1E] px-2.5 py-1.5 font-mono text-xs text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5">
                            <input
                              type="number"
                              min={1}
                              value={row.reps}
                              onChange={(e) => updateSetField(ex.id, sIdx, 'reps', e.target.value)}
                              className="w-20 rounded-lg border border-white/10 bg-[#171A1E] px-2.5 py-1.5 font-mono text-xs text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => toggleSet(ex, sIdx)}
                              className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                                row.done
                                  ? 'bg-[#A3FF12] text-[#08090A]'
                                  : 'border border-white/12 bg-[#171A1E] text-[#C8CDD5] hover:border-[#A3FF12]/40'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {row.done ? 'Done' : 'Check'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#111315] p-5">
          <div className="text-sm text-[#C8CDD5] tabular-nums">
            Session total:{' '}
            <span className="font-semibold text-[#F4F5F6]">{Math.round(totalVolume).toLocaleString()} kg</span>{' '}
            volume ·{' '}
            <span className="font-semibold text-[#A3FF12]">{estCalories} kcal</span> est. burn
          </div>
          <button
            type="button"
            onClick={handleFinishWorkout}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#A3FF12] px-6 text-sm font-semibold text-[#08090A] transition-colors hover:bg-[#B6FF42]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Complete Workout
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F5F6]">
            Training Programs
          </h2>
          <p className="mt-1 text-sm text-[#9DA3AE]">
            Structured splits with animated form guides, live rest timer, and set tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/8 bg-[#111315] p-1 w-fit">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                levelFilter === lvl
                  ? 'bg-[#A3FF12] text-[#08090A]'
                  : 'text-[#9DA3AE] hover:text-[#F4F5F6]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Muscle Group Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {MUSCLES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMuscleFilter(m)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              muscleFilter === m
                ? 'border-[#A3FF12] bg-[#A3FF12]/12 text-[#A3FF12]'
                : 'border-white/10 bg-[#111315] text-[#C8CDD5] hover:border-white/25'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Plans Grid */}
      {filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-white/8 bg-[#111315] p-12 text-center">
          <p className="text-sm text-[#9DA3AE]">No workout plans match this filter combination.</p>
          <button
            type="button"
            onClick={() => {
              setLevelFilter('All');
              setMuscleFilter('All');
            }}
            className="mt-4 rounded-xl bg-[#A3FF12] px-4 py-2 text-xs font-semibold text-[#08090A]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredPlans.map((plan) => {
            const img = resolveWorkoutImage(plan.imageKey);
            const completedBefore = completedPlanIds.has(plan.id);
            return (
              <article
                key={plan.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#111315] transition-colors hover:border-white/20"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#171A1E]">
                  <SafeImage
                    src={img}
                    alt={plan.title}
                    label={plan.muscleGroups.join(' · ')}
                    variant={
                      plan.imageKey === 'shoulder' || plan.imageKey === 'arms'
                        ? plan.imageKey
                        : 'default'
                    }
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-transparent to-transparent" />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#9DA3AE]">
                      <span className="text-[#A3FF12] font-medium">{plan.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{plan.muscleGroups.join(', ')}</span>
                      {completedBefore && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F4F5F6]">Completed</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-2xl font-bold tracking-wide text-[#F4F5F6]">
                      {plan.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#9DA3AE]">
                      {plan.subtitle}
                    </p>
                  </div>

                  <div className="mt-5">
                    <div className="mb-4 flex items-center justify-between border-t border-white/8 pt-3 text-xs text-[#C8CDD5] tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#9DA3AE]" />
                        {plan.durationMin} min
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Flame className="h-3.5 w-3.5 text-[#A3FF12]" />
                        {plan.caloriesEst} kcal
                      </span>
                      <span>{plan.exercises.length} exercises</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectPlan(plan)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-4 py-2.5 text-xs font-semibold text-[#08090A] transition-colors hover:bg-[#B6FF42]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Start Workout
                      </button>
                      {plan.exercises[0] && (
                        <button
                          type="button"
                          onClick={() => onInspectExercise(plan.exercises[0])}
                          className="rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-xs font-medium text-[#F4F5F6] transition-colors hover:border-white/25 whitespace-nowrap shrink-0"
                        >
                          Preview
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

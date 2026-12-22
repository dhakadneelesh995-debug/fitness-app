import { useMemo, useState } from 'react';
import { ArrowRight, Dumbbell, Search, Users, Utensils } from 'lucide-react';
import { FOOD_RECOMMENDATIONS } from '../../store/seedData';
import { useFitZone } from '../../store/useFitZoneStore';
import type { AppRoute, Exercise } from '../../types';
import { Modal } from '../ui/Modal';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
  onInspectExercise: (ex: Exercise) => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
  onInspectExercise,
}: GlobalSearchModalProps) {
  const { db, currentUser } = useFitZone();
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const matchedPlans = db.workoutPlans.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.level.toLowerCase().includes(q) ||
        p.muscleGroups.some((m) => m.toLowerCase().includes(q))
    );

    const matchedExercises: Exercise[] = [];
    db.workoutPlans.forEach((plan) => {
      plan.exercises.forEach((ex) => {
        if (
          q &&
          (ex.name.toLowerCase().includes(q) ||
            ex.muscleGroup.toLowerCase().includes(q) ||
            ex.equipment.toLowerCase().includes(q))
        ) {
          if (!matchedExercises.some((existing) => existing.id === ex.id)) {
            matchedExercises.push(ex);
          }
        }
      });
    });

    const matchedFoods = FOOD_RECOMMENDATIONS.filter(
      (f) =>
        q &&
        (f.name.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.benefits.toLowerCase().includes(q))
    );

    const matchedMembers =
      currentUser?.role === 'admin' && q
        ? db.users.filter(
            (u) =>
              u.name.toLowerCase().includes(q) ||
              u.email.toLowerCase().includes(q) ||
              u.membershipTierId.toLowerCase().includes(q)
          )
        : [];

    return {
      plans: matchedPlans.slice(0, q ? 6 : 4),
      exercises: matchedExercises.slice(0, 6),
      foods: matchedFoods.slice(0, 5),
      members: matchedMembers.slice(0, 5),
    };
  }, [db.workoutPlans, db.users, currentUser?.role, q]);

  const totalCount =
    results.plans.length +
    results.exercises.length +
    results.foods.length +
    results.members.length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search FITZONE"
      subtitle="Find workout plans, exercises, nutrition recommendations, and members."
      maxWidthClass="max-w-xl"
    >
      <div className="relative mb-5">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9DA3AE]" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Chest, Pull-Up, Salmon, Advanced..."
          className="w-full rounded-xl border border-white/12 bg-[#0B0D0F] py-3 pl-10 pr-4 text-sm text-[#F4F5F6] placeholder-[#6B7280] focus:border-[#A3FF12] focus:outline-none"
        />
      </div>

      {totalCount === 0 ? (
        <div className="py-10 text-center text-sm text-[#9DA3AE]">
          No matches found for &ldquo;{query}&rdquo;. Try another keyword.
        </div>
      ) : (
        <div className="space-y-5">
          {results.plans.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium text-[#9DA3AE]">Workout Plans</h3>
              <div className="divide-y divide-white/6 rounded-xl border border-white/8 bg-[#171A1E]">
                {results.plans.map((plan) => (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => {
                      onNavigate('workouts');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Dumbbell className="h-4 w-4 shrink-0 text-[#A3FF12]" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#F4F5F6]">
                          {plan.title}
                        </div>
                        <div className="text-xs text-[#9DA3AE]">
                          {plan.level} · {plan.durationMin} min · {plan.muscleGroups.join(', ')}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.exercises.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium text-[#9DA3AE]">Exercises</h3>
              <div className="divide-y divide-white/6 rounded-xl border border-white/8 bg-[#171A1E]">
                {results.exercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      onInspectExercise(ex);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#F4F5F6]">{ex.name}</div>
                      <div className="text-xs text-[#9DA3AE]">
                        {ex.muscleGroup} · {ex.sets} × {ex.reps} · {ex.equipment}
                      </div>
                    </div>
                    <span className="text-xs text-[#A3FF12] whitespace-nowrap shrink-0">View form</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.foods.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium text-[#9DA3AE]">Nutrition & Foods</h3>
              <div className="divide-y divide-white/6 rounded-xl border border-white/8 bg-[#171A1E]">
                {results.foods.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => {
                      onNavigate('diet');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Utensils className="h-4 w-4 shrink-0 text-[#A3FF12]" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#F4F5F6]">{food.name}</div>
                        <div className="text-xs text-[#9DA3AE] tabular-nums">
                          {food.calories} kcal · {food.proteinG}g P · {food.carbsG}g C · {food.fatG}g F
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.members.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-medium text-[#9DA3AE]">Members</h3>
              <div className="divide-y divide-white/6 rounded-xl border border-white/8 bg-[#171A1E]">
                {results.members.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      onNavigate('admin');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Users className="h-4 w-4 shrink-0 text-[#A3FF12]" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#F4F5F6]">{member.name}</div>
                        <div className="text-xs text-[#9DA3AE]">
                          {member.email} · {member.membershipTierId} · {member.status}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

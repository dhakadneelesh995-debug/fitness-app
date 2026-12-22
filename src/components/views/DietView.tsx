import React, { useMemo, useState } from 'react';
import { Droplets, Minus, Plus, Trash2 } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { FITZONE_IMAGES } from '../../assets';
import { computeMacroTargets, todayISO } from '../../lib/date';
import { FOOD_RECOMMENDATIONS } from '../../store/seedData';
import { useFitZone } from '../../store/useFitZoneStore';
import type { FoodRecommendation, MealType } from '../../types';
import { Modal } from '../ui/Modal';
import { SafeImage } from '../ui/SafeImage';

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

export function DietView() {
  const { db, currentUser, addMeal, deleteMeal, getWaterToday, addWater } = useFitZone();
  const [modalOpen, setModalOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType>('Breakfast');
  const [name, setName] = useState('');
  const [serving, setServing] = useState('1 serving');
  const [calories, setCalories] = useState('400');
  const [proteinG, setProteinG] = useState('30');
  const [carbsG, setCarbsG] = useState('40');
  const [fatG, setFatG] = useState('12');
  const [foodFilter, setFoodFilter] = useState<'all' | 'goal'>('goal');
  const [targetSlotForRec, setTargetSlotForRec] = useState<MealType>('Lunch');

  const targets = useMemo(
    () =>
      currentUser
        ? computeMacroTargets(currentUser)
        : { calories: 2200, proteinG: 165, carbsG: 230, fatG: 68 },
    [currentUser]
  );

  const recommendations = useMemo(() => {
    if (!currentUser || foodFilter !== 'goal') return FOOD_RECOMMENDATIONS;
    return FOOD_RECOMMENDATIONS.filter((f) => f.bestFor.includes(currentUser.fitnessGoal));
  }, [foodFilter, currentUser]);

  if (!currentUser) return null;

  const today = todayISO();
  const todayMeals = db.meals.filter((m) => m.userId === currentUser.id && m.date === today);

  const totals = todayMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      proteinG: acc.proteinG + m.proteinG,
      carbsG: acc.carbsG + m.carbsG,
      fatG: acc.fatG + m.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  const waterMl = getWaterToday();
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, currentUser.dailyWaterTargetMl)) * 100));

  const macroChartData = [
    { name: 'Protein', value: Math.max(1, totals.proteinG * 4), grams: totals.proteinG, color: '#A3FF12' },
    { name: 'Carbs', value: Math.max(1, totals.carbsG * 4), grams: totals.carbsG, color: '#F4F5F6' },
    { name: 'Fat', value: Math.max(1, totals.fatG * 9), grams: totals.fatG, color: '#525B67' },
  ];

  const openAddMeal = (slot: MealType) => {
    setMealType(slot);
    setName('');
    setServing('1 serving');
    setCalories('350');
    setProteinG('28');
    setCarbsG('35');
    setFatG('10');
    setModalOpen(true);
  };

  const handleSaveMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addMeal({
      name: name.trim(),
      mealType,
      serving: serving.trim() || '1 serving',
      calories: Math.max(0, Number(calories) || 0),
      proteinG: Math.max(0, Number(proteinG) || 0),
      carbsG: Math.max(0, Number(carbsG) || 0),
      fatG: Math.max(0, Number(fatG) || 0),
      date: today,
      goalTag: currentUser.fitnessGoal,
    });
    setModalOpen(false);
  };

  const handleQuickAddFood = (food: FoodRecommendation) => {
    addMeal({
      name: food.name,
      mealType: targetSlotForRec,
      serving: food.serving,
      calories: food.calories,
      proteinG: food.proteinG,
      carbsG: food.carbsG,
      fatG: food.fatG,
      date: today,
      goalTag: currentUser.fitnessGoal,
    });
  };

  const macroRows = [
    { label: 'Protein', current: totals.proteinG, target: targets.proteinG, color: 'bg-[#A3FF12]' },
    { label: 'Carbs', current: totals.carbsG, target: targets.carbsG, color: 'bg-[#F4F5F6]' },
    { label: 'Fat', current: totals.fatG, target: targets.fatG, color: 'bg-[#64748B]' },
  ];

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Top Row: Macro Overview + Water Tracker */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <section className="rounded-2xl border border-white/8 bg-[#111315] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#A3FF12]">
                Personalized for {currentUser.fitnessGoal}
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
                {totals.calories.toLocaleString()} / {targets.calories.toLocaleString()}{' '}
                <span className="font-sans text-sm font-normal text-[#9DA3AE]">kcal</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openAddMeal('Lunch')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A3FF12] px-4 text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Meal
            </button>
          </div>

          <div className="mt-6 grid items-center gap-6 sm:grid-cols-[180px_1fr]">
            <div className="relative mx-auto h-[170px] w-[170px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroChartData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={78}
                    strokeWidth={0}
                  >
                    {macroChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171A1E',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 10,
                      color: '#F4F5F6',
                      fontSize: 12,
                    }}
                    formatter={(_v: unknown, _n: unknown, item: { payload?: { grams?: number; name?: string } }) => [
                      `${item?.payload?.grams ?? 0}g`,
                      item?.payload?.name ?? '',
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-lg font-semibold text-[#F4F5F6] tabular-nums">
                  {Math.max(0, targets.calories - totals.calories)}
                </span>
                <span className="text-[11px] text-[#9DA3AE]">kcal left</span>
              </div>
            </div>

            <div className="space-y-4">
              {macroRows.map((row) => {
                const pct = Math.min(100, Math.round((row.current / Math.max(1, row.target)) * 100));
                return (
                  <div key={row.label}>
                    <div className="mb-1.5 flex items-center justify-between text-xs tabular-nums">
                      <span className="font-medium text-[#F4F5F6]">{row.label}</span>
                      <span className="text-[#9DA3AE]">
                        <span className="font-mono text-[#F4F5F6]">{row.current}g</span> / {row.target}g ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Water Intake Tracker */}
        <section className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#111315] p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F5F6]">
                <Droplets className="h-4 w-4 text-[#A3FF12]" />
                Daily Water Intake
              </div>
              <span className="font-mono text-xs text-[#A3FF12] tabular-nums">{waterPct}%</span>
            </div>

            <div className="mt-4 font-display text-4xl font-bold text-[#F4F5F6] tabular-nums">
              {waterMl.toLocaleString()}{' '}
              <span className="font-sans text-sm font-normal text-[#9DA3AE]">
                / {currentUser.dailyWaterTargetMl.toLocaleString()} ml
              </span>
            </div>

            <div className="mt-4 grid grid-cols-8 gap-1.5" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, idx) => {
                const filled = waterMl >= ((idx + 1) / 8) * currentUser.dailyWaterTargetMl;
                return (
                  <div
                    key={idx}
                    className={`h-10 rounded-lg border transition-colors ${
                      filled
                        ? 'border-[#A3FF12]/60 bg-[#A3FF12]/25'
                        : 'border-white/8 bg-[#171A1E]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => addWater(-250)}
              className="flex h-10 items-center justify-center gap-1 rounded-xl border border-white/10 bg-[#171A1E] text-xs font-medium text-[#C8CDD5] hover:border-white/25"
            >
              <Minus className="h-3.5 w-3.5" />
              250ml
            </button>
            <button
              type="button"
              onClick={() => addWater(250)}
              className="flex h-10 items-center justify-center gap-1 rounded-xl bg-[#A3FF12] text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
            >
              <Plus className="h-3.5 w-3.5" />
              250ml
            </button>
            <button
              type="button"
              onClick={() => addWater(500)}
              className="flex h-10 items-center justify-center gap-1 rounded-xl border border-[#A3FF12]/40 bg-[#A3FF12]/10 text-xs font-semibold text-[#A3FF12] hover:bg-[#A3FF12]/20"
            >
              <Plus className="h-3.5 w-3.5" />
              500ml
            </button>
          </div>
        </section>
      </div>

      {/* Daily Meals Grid (Breakfast / Lunch / Snacks / Dinner) */}
      <section className="grid gap-4 md:grid-cols-2">
        {MEAL_TYPES.map((slot) => {
          const items = todayMeals.filter((m) => m.mealType === slot);
          const slotCals = items.reduce((sum, i) => sum + i.calories, 0);
          return (
            <div key={slot} className="rounded-2xl border border-white/8 bg-[#111315] p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-2xl font-bold tracking-wide text-[#F4F5F6]">
                    {slot}
                  </h3>
                  <p className="text-xs text-[#9DA3AE] tabular-nums">
                    {slotCals} kcal · {items.length} item{items.length === 1 ? '' : 's'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openAddMeal(slot)}
                  className="flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-[#171A1E] px-3 text-xs font-medium text-[#F4F5F6] hover:border-[#A3FF12]/50"
                >
                  <Plus className="h-3.5 w-3.5 text-[#A3FF12]" />
                  Add
                </button>
              </div>

              {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-[#6B7280]">
                  Nothing logged for {slot.toLowerCase()} yet.
                </div>
              ) : (
                <div className="divide-y divide-white/6">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#F4F5F6]">
                          {item.name}
                        </div>
                        <div className="mt-0.5 text-xs text-[#9DA3AE] tabular-nums">
                          {item.serving} · P {item.proteinG}g · C {item.carbsG}g · F {item.fatG}g
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-xs font-medium text-[#F4F5F6] tabular-nums">
                          {item.calories} kcal
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteMeal(item.id)}
                          className="text-[#6B7280] transition-colors hover:text-red-400"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Healthy Food Recommendations */}
      <section className="rounded-2xl border border-white/8 bg-[#111315] overflow-hidden">
        <div className="grid items-stretch border-b border-white/8 lg:grid-cols-[0.4fr_0.6fr]">
          <div className="relative min-h-[190px]">
            <SafeImage
              src={FITZONE_IMAGES.meal}
              alt="High-protein athlete salmon meal bowl"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-between p-6">
            <div>
              <p className="text-xs text-[#A3FF12]">Healthy Food Recommendations</p>
              <h3 className="mt-1 font-display text-3xl font-bold text-[#F4F5F6]">
                Fuel built around your target.
              </h3>
              <p className="mt-2 text-sm text-[#9DA3AE]">
                Tap any recommended meal below to log its exact macros straight into your daily plan.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-xl border border-white/8 bg-[#0B0D0F] p-1">
                <button
                  type="button"
                  onClick={() => setFoodFilter('goal')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    foodFilter === 'goal' ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
                  }`}
                >
                  For {currentUser.fitnessGoal}
                </button>
                <button
                  type="button"
                  onClick={() => setFoodFilter('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    foodFilter === 'all' ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
                  }`}
                >
                  All Foods
                </button>
              </div>
              <select
                value={targetSlotForRec}
                onChange={(e) => setTargetSlotForRec(e.target.value as MealType)}
                className="rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2 text-xs text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                aria-label="Target meal slot"
              >
                {MEAL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    Log to {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid gap-px bg-white/6 sm:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((food) => (
            <div key={food.id} className="flex flex-col justify-between bg-[#111315] p-5">
              <div>
                <div className="text-xs text-[#9DA3AE]">
                  {food.category} · {food.serving}
                </div>
                <h4 className="mt-1.5 text-sm font-semibold text-[#F4F5F6]">{food.name}</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#9DA3AE]">{food.benefits}</p>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-white/6">
                <span className="font-mono text-xs text-[#C8CDD5] tabular-nums">
                  {food.calories} kcal · {food.proteinG}g P
                </span>
                <button
                  type="button"
                  onClick={() => handleQuickAddFood(food)}
                  className="rounded-lg border border-[#A3FF12]/40 bg-[#A3FF12]/10 px-2.5 py-1.5 text-xs font-semibold text-[#A3FF12] transition-colors hover:bg-[#A3FF12] hover:text-[#08090A]"
                >
                  + Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Log Custom Meal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Meal"
        subtitle="Add custom nutrition macros directly to today's intake."
      >
        <form onSubmit={handleSaveMeal} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Meal Slot</label>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
              >
                {MEAL_TYPES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Serving Size</label>
              <input
                type="text"
                value={serving}
                onChange={(e) => setServing(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Food Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Grilled Chicken Bowl"
              className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Calories</label>
              <input
                type="number"
                min={0}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Protein (g)</label>
              <input
                type="number"
                min={0}
                value={proteinG}
                onChange={(e) => setProteinG(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Carbs (g)</label>
              <input
                type="number"
                min={0}
                value={carbsG}
                onChange={(e) => setCarbsG(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Fat (g)</label>
              <input
                type="number"
                min={0}
                value={fatG}
                onChange={(e) => setFatG(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#A3FF12] py-3 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            Save Meal Entry
          </button>
        </form>
      </Modal>
    </div>
  );
}

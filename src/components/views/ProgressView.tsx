import React, { useMemo, useState } from 'react';
import { Plus, Ruler, Scale } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatShortDate, offsetDateISO, todayISO } from '../../lib/date';
import { useFitZone } from '../../store/useFitZoneStore';
import { Modal } from '../ui/Modal';

export function ProgressView() {
  const { db, currentUser, logWeight, logMeasurement } = useFitZone();
  const [range, setRange] = useState<'weekly' | 'monthly'>('monthly');
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [measureModalOpen, setMeasureModalOpen] = useState(false);

  const [newWeight, setNewWeight] = useState('');
  const [newBodyFat, setNewBodyFat] = useState('');
  const [chestCm, setChestCm] = useState('104.5');
  const [waistCm, setWaistCm] = useState('80.5');
  const [armsCm, setArmsCm] = useState('38.2');
  const [thighsCm, setThighsCm] = useState('60.2');
  const [shouldersCm, setShouldersCm] = useState('120.0');

  const userId = currentUser?.id ?? '';

  const userWeights = useMemo(
    () =>
      userId
        ? db.weightEntries
            .filter((w) => w.userId === userId)
            .sort((a, b) => a.date.localeCompare(b.date))
        : [],
    [db.weightEntries, userId]
  );

  const userMeasurements = useMemo(
    () =>
      userId
        ? db.measurements
            .filter((m) => m.userId === userId)
            .sort((a, b) => a.date.localeCompare(b.date))
        : [],
    [db.measurements, userId]
  );

  const userLogs = useMemo(
    () =>
      userId
        ? db.workoutLogs
            .filter((l) => l.userId === userId)
            .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
        : [],
    [db.workoutLogs, userId]
  );

  if (!currentUser) return null;

  const cutoffIso = offsetDateISO(range === 'weekly' ? 7 : 30);
  const rangeLogs = userLogs.filter((l) => l.completedAt.slice(0, 10) >= cutoffIso);
  const totalBurned = rangeLogs.reduce((s, l) => s + l.caloriesBurned, 0);
  const totalVolume = rangeLogs.reduce((s, l) => s + l.totalVolumeKg, 0);
  const totalDuration = rangeLogs.reduce((s, l) => s + l.durationMin, 0);

  const weightChartData = (range === 'weekly' ? userWeights.slice(-4) : userWeights).map((w) => ({
    label: formatShortDate(w.date),
    weight: w.weightKg,
    bodyFat: w.bodyFatPct ?? null,
  }));

  const volumeChartData = rangeLogs
    .slice(0, range === 'weekly' ? 7 : 12)
    .reverse()
    .map((l) => ({
      label: formatShortDate(l.completedAt),
      calories: l.caloriesBurned,
      volume: l.totalVolumeKg,
    }));

  const latestM = userMeasurements[userMeasurements.length - 1];
  const prevM = userMeasurements.length >= 2 ? userMeasurements[userMeasurements.length - 2] : null;
  const firstW = userWeights[0]?.weightKg ?? currentUser.currentWeightKg;
  const weightDelta = Number((currentUser.currentWeightKg - firstW).toFixed(1));

  const openWeightModal = () => {
    setNewWeight(String(currentUser.currentWeightKg));
    setNewBodyFat(userWeights[userWeights.length - 1]?.bodyFatPct?.toString() ?? '');
    setWeightModalOpen(true);
  };

  const openMeasureModal = () => {
    if (latestM) {
      setChestCm(String(latestM.chestCm));
      setWaistCm(String(latestM.waistCm));
      setArmsCm(String(latestM.armsCm));
      setThighsCm(String(latestM.thighsCm));
      setShouldersCm(String(latestM.shouldersCm));
    }
    setMeasureModalOpen(true);
  };

  const handleSaveWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(newWeight);
    if (!w || w < 30 || w > 250) return;
    logWeight(w, newBodyFat ? Number(newBodyFat) : undefined, todayISO());
    setWeightModalOpen(false);
  };

  const handleSaveMeasure = (e: React.FormEvent) => {
    e.preventDefault();
    logMeasurement({
      date: todayISO(),
      chestCm: Number(chestCm) || 0,
      waistCm: Number(waistCm) || 0,
      armsCm: Number(armsCm) || 0,
      thighsCm: Number(thighsCm) || 0,
      shouldersCm: Number(shouldersCm) || 0,
    });
    setMeasureModalOpen(false);
  };

  const measureFields = latestM
    ? [
        { key: 'chestCm' as const, label: 'Chest', value: latestM.chestCm, prev: prevM?.chestCm },
        { key: 'waistCm' as const, label: 'Waist', value: latestM.waistCm, prev: prevM?.waistCm },
        { key: 'shouldersCm' as const, label: 'Shoulders', value: latestM.shouldersCm, prev: prevM?.shouldersCm },
        { key: 'armsCm' as const, label: 'Arms', value: latestM.armsCm, prev: prevM?.armsCm },
        { key: 'thighsCm' as const, label: 'Thighs', value: latestM.thighsCm, prev: prevM?.thighsCm },
      ]
    : [];

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Header & Range Toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F5F6]">
            Progress & Body Reports
          </h2>
          <p className="mt-1 text-sm text-[#9DA3AE]">
            Track body weight trends, muscle measurements, and total lifted volume.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/8 bg-[#111315] p-1">
            <button
              type="button"
              onClick={() => setRange('weekly')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                range === 'weekly' ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
              }`}
            >
              Weekly Report
            </button>
            <button
              type="button"
              onClick={() => setRange('monthly')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                range === 'monthly' ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
              }`}
            >
              Monthly Report
            </button>
          </div>
          <button
            type="button"
            onClick={openWeightModal}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A3FF12] px-4 text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Weight
          </button>
        </div>
      </div>

      {/* Report KPI Strip */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Current Weight</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
            {currentUser.currentWeightKg.toFixed(1)} <span className="font-sans text-xs font-normal text-[#9DA3AE]">kg</span>
          </div>
          <div className="mt-1 text-xs text-[#A3FF12] tabular-nums">
            {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg since start
          </div>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Sessions ({range === 'weekly' ? '7d' : '30d'})</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
            {rangeLogs.length}
          </div>
          <div className="mt-1 text-xs text-[#9DA3AE] tabular-nums">
            {totalDuration} total minutes
          </div>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Calories Burned</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
            {totalBurned.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-[#9DA3AE] tabular-nums">kcal in selected report</div>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Volume Lifted</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
            {totalVolume.toLocaleString()} <span className="font-sans text-xs font-normal text-[#9DA3AE]">kg</span>
          </div>
          <div className="mt-1 text-xs text-[#9DA3AE] tabular-nums">cumulative tonnage</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/8 bg-[#111315] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Weight Trend</h3>
              <p className="text-xs text-[#9DA3AE]">
                Target weight: {currentUser.targetWeightKg.toFixed(1)} kg
              </p>
            </div>
            <Scale className="h-4 w-4 text-[#A3FF12]" />
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weightChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="fzWeightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A3FF12" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#A3FF12" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#9DA3AE', fontSize: 11 }} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171A1E',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 12,
                    color: '#F4F5F6',
                    fontSize: 12,
                  }}
                  formatter={(v: unknown) => [`${v} kg`, 'Weight']}
                />
                <Area
                  type="monotone"
                  dataKey="weight"
                  stroke="#A3FF12"
                  strokeWidth={2.5}
                  fill="url(#fzWeightGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-white/8 bg-[#111315] p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Session Energy Output</h3>
            <p className="text-xs text-[#9DA3AE]">Calories burned per logged workout</p>
          </div>
          <div className="h-[250px] w-full">
            {volumeChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#6B7280]">
                Log workouts to chart energy output.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#9DA3AE', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 11 }} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    contentStyle={{
                      backgroundColor: '#171A1E',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 12,
                      color: '#F4F5F6',
                      fontSize: 12,
                    }}
                    formatter={(v: unknown) => [`${v} kcal`, 'Burned']}
                  />
                  <Bar dataKey="calories" fill="#F4F5F6" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      {/* Body Measurements */}
      <section className="rounded-2xl border border-white/8 bg-[#111315] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-2xl font-bold text-[#F4F5F6]">
              <Ruler className="h-4.5 w-4.5 text-[#A3FF12]" />
              Body Measurements
            </h3>
            <p className="text-xs text-[#9DA3AE]">
              {latestM ? `Latest snapshot recorded ${formatShortDate(latestM.date)}` : 'No snapshots yet.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openMeasureModal}
            className="rounded-xl border border-white/12 bg-[#171A1E] px-4 py-2 text-xs font-medium text-[#F4F5F6] hover:border-[#A3FF12]/50"
          >
            Update Measurements
          </button>
        </div>

        {measureFields.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-sm text-[#9DA3AE]">
            Log your first body measurement snapshot to compare growth over time.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {measureFields.map((m) => {
              const delta = m.prev != null ? Number((m.value - m.prev).toFixed(1)) : null;
              return (
                <div key={m.key} className="rounded-xl border border-white/6 bg-[#171A1E] p-4">
                  <div className="text-xs text-[#9DA3AE]">{m.label}</div>
                  <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F4F5F6] tabular-nums">
                    {m.value} <span className="text-xs font-normal text-[#6B7280]">cm</span>
                  </div>
                  {delta !== null && (
                    <div className={`mt-1 text-[11px] tabular-nums ${delta === 0 ? 'text-[#9DA3AE]' : 'text-[#A3FF12]'}`}>
                      {delta > 0 ? `+${delta}` : delta} cm vs prior
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Workout History Table */}
      <section className="rounded-2xl border border-white/8 bg-[#111315] overflow-hidden">
        <div className="border-b border-white/8 px-5 py-4 sm:px-6">
          <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Workout History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/6 text-xs text-[#6B7280]">
                <th className="px-6 py-3 font-medium">Session</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Muscles</th>
                <th className="px-4 py-3 text-right font-medium">Duration</th>
                <th className="px-4 py-3 text-right font-medium">Volume</th>
                <th className="px-6 py-3 text-right font-medium">Calories</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {userLogs.map((log) => (
                <tr key={log.id} className="transition-colors hover:bg-white/[0.02]">
                  <td className="px-6 py-3.5 font-medium text-[#F4F5F6]">{log.planTitle}</td>
                  <td className="px-4 py-3.5 text-xs text-[#9DA3AE] tabular-nums">
                    {formatShortDate(log.completedAt)}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#C8CDD5]">
                    {log.muscleGroups.join(', ')}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-[#C8CDD5] tabular-nums">
                    {log.durationMin} min
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-[#C8CDD5] tabular-nums">
                    {log.totalVolumeKg.toLocaleString()} kg
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-xs font-medium text-[#A3FF12] tabular-nums">
                    {log.caloriesBurned} kcal
                  </td>
                </tr>
              ))}
              {userLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#6B7280]">
                    No completed workouts recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Log Weight Modal */}
      <Modal
        open={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        title="Log Body Weight"
        subtitle="Record today's check-in to update your progress curve."
      >
        <form onSubmit={handleSaveWeight} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Weight (kg)</label>
              <input
                type="number"
                required
                step="0.1"
                min={30}
                max={250}
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Body Fat % (optional)</label>
              <input
                type="number"
                step="0.1"
                min={3}
                max={60}
                value={newBodyFat}
                onChange={(e) => setNewBodyFat(e.target.value)}
                placeholder="14.2"
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#A3FF12] py-3 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            Save Entry
          </button>
        </form>
      </Modal>

      {/* Log Measurements Modal */}
      <Modal
        open={measureModalOpen}
        onClose={() => setMeasureModalOpen(false)}
        title="Log Body Measurements"
        subtitle="Enter measurements in centimeters (cm)."
      >
        <form onSubmit={handleSaveMeasure} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: 'Chest', value: chestCm, set: setChestCm },
              { label: 'Waist', value: waistCm, set: setWaistCm },
              { label: 'Shoulders', value: shouldersCm, set: setShouldersCm },
              { label: 'Arms', value: armsCm, set: setArmsCm },
              { label: 'Thighs', value: thighsCm, set: setThighsCm },
            ].map((field) => (
              <div key={field.label}>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">{field.label} (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#A3FF12] py-3 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            Save Snapshot
          </button>
        </form>
      </Modal>
    </div>
  );
}

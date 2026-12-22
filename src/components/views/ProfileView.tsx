import React, { useRef, useState } from 'react';
import { Bell, Camera, LogOut, Plus, Trash2 } from 'lucide-react';
import { computeBMI, computeBMR, computeMacroTargets, getInitials } from '../../lib/date';
import { canUseBrowserNotifications, requestNotificationPermission } from '../../lib/notifications';
import { useFitZone } from '../../store/useFitZoneStore';
import type { FitnessGoal } from '../../types';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ProfileView() {
  const {
    db,
    currentUser,
    updateProfile,
    logout,
    addReminder,
    toggleReminder,
    deleteReminder,
    sendTestNotification,
    pushToast,
  } = useFitZone();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(currentUser?.name ?? '');
  const [age, setAge] = useState(String(currentUser?.age ?? 28));
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(currentUser?.gender ?? 'Male');
  const [heightCm, setHeightCm] = useState(String(currentUser?.heightCm ?? 178));
  const [targetWeightKg, setTargetWeightKg] = useState(String(currentUser?.targetWeightKg ?? 75));
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(currentUser?.fitnessGoal ?? 'Muscle Gain');
  const [activityLevel, setActivityLevel] = useState(currentUser?.activityLevel ?? 'Active');
  const [dailyWaterTargetMl, setDailyWaterTargetMl] = useState(
    String(currentUser?.dailyWaterTargetMl ?? 3000)
  );

  // Reminders state
  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('07:30');
  const [remDays, setRemDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);

  if (!currentUser) return null;

  const bmi = computeBMI(currentUser.currentWeightKg, currentUser.heightCm);
  const bmr = computeBMR({
    weightKg: currentUser.currentWeightKg,
    heightCm: currentUser.heightCm,
    age: currentUser.age,
    gender: currentUser.gender,
  });
  const macros = computeMacroTargets(currentUser);
  const userReminders = db.reminders.filter((r) => r.userId === currentUser.id);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        updateProfile({ avatarUrl: dataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || currentUser.name,
      age: Math.max(13, Math.min(100, Number(age) || currentUser.age)),
      gender,
      heightCm: Math.max(120, Math.min(240, Number(heightCm) || currentUser.heightCm)),
      targetWeightKg: Math.max(30, Math.min(250, Number(targetWeightKg) || currentUser.targetWeightKg)),
      fitnessGoal,
      activityLevel,
      dailyWaterTargetMl: Math.max(1000, Math.min(6000, Number(dailyWaterTargetMl) || 3000)),
    });
  };

  const handleEnablePush = async () => {
    const status = await requestNotificationPermission();
    if (status === 'granted') {
      pushToast('Browser push notifications enabled.');
      sendTestNotification();
    } else if (status === 'unsupported') {
      pushToast('Push notifications are not supported in this browser; in-app alerts remain active.', 'info');
    } else {
      pushToast('Notification permission denied. In-app alerts remain active.', 'info');
    }
  };

  const toggleRemDay = (d: string) => {
    setRemDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || remDays.length === 0) return;
    addReminder({
      title: remTitle.trim(),
      time: remTime,
      days: remDays,
      enabled: true,
    });
    setRemTitle('');
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Header Card */}
      <section className="flex flex-col gap-5 rounded-2xl border border-white/8 bg-[#111315] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="h-18 w-18 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-18 w-18 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A3FF12] to-[#3B7A00] font-display text-3xl font-extrabold text-[#08090A]">
                {getInitials(currentUser.name)}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#171A1E] text-[#F4F5F6] hover:border-[#A3FF12]"
              aria-label="Upload profile photo"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold text-[#F4F5F6]">{currentUser.name}</h2>
            <p className="text-sm text-[#9DA3AE]">
              {currentUser.email} · {currentUser.fitnessGoal}
            </p>
            <p className="mt-1 text-xs text-[#A3FF12] capitalize">
              {currentUser.role} account · {currentUser.membershipTierId} membership
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#171A1E] px-4 text-xs font-medium text-[#C8CDD5] hover:border-red-400/50 hover:text-red-400 whitespace-nowrap shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Edit Profile Form */}
        <section className="rounded-2xl border border-white/8 bg-[#111315] p-6">
          <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Personal Fitness Profile</h3>
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-4 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Age</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Height (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Fitness Goal</label>
                <select
                  value={fitnessGoal}
                  onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                >
                  <option value="Muscle Gain">Muscle Gain</option>
                  <option value="Fat Loss">Fat Loss</option>
                  <option value="Strength">Strength</option>
                  <option value="Endurance">Endurance</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-[#C8CDD5]">Activity Level</label>
                <select
                  value={activityLevel}
                  onChange={(e) =>
                    setActivityLevel(e.target.value as 'Sedentary' | 'Moderate' | 'Active' | 'Athlete')
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                >
                  <option value="Sedentary">Sedentary</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Active">Active</option>
                  <option value="Athlete">Athlete</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Daily Hydration Target (ml)</label>
              <input
                type="number"
                step="100"
                min={1000}
                max={6000}
                value={dailyWaterTargetMl}
                onChange={(e) => setDailyWaterTargetMl(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#A3FF12] px-6 py-2.5 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
            >
              Save Profile Changes
            </button>
          </form>
        </section>

        {/* Computed Metrics + Push Notifications */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/8 bg-[#111315] p-6">
            <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Computed Metrics</h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/6 bg-[#171A1E] p-4">
                <div className="text-xs text-[#9DA3AE]">BMI</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[#F4F5F6] tabular-nums">
                  {bmi.value}
                </div>
                <div className="text-[11px] text-[#A3FF12]">{bmi.category}</div>
              </div>
              <div className="rounded-xl border border-white/6 bg-[#171A1E] p-4">
                <div className="text-xs text-[#9DA3AE]">Basal Metabolic Rate</div>
                <div className="mt-1 font-mono text-2xl font-semibold text-[#F4F5F6] tabular-nums">
                  {bmr}
                </div>
                <div className="text-[11px] text-[#9DA3AE]">kcal / day rest</div>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-white/6 bg-[#171A1E] p-4 text-xs text-[#C8CDD5] tabular-nums">
              Daily target: <span className="font-semibold text-[#A3FF12]">{macros.calories} kcal</span> · Protein{' '}
              <span className="font-semibold text-[#F4F5F6]">{macros.proteinG}g</span> · Carbs{' '}
              <span className="font-semibold text-[#F4F5F6]">{macros.carbsG}g</span> · Fat{' '}
              <span className="font-semibold text-[#F4F5F6]">{macros.fatG}g</span>
            </div>
          </section>

          <section className="rounded-2xl border border-white/8 bg-[#111315] p-6">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#A3FF12]" />
              <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Push Notifications</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9DA3AE]">
              Enable browser push alerts so FITZONE can notify you when scheduled workouts arrive.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleEnablePush}
                className="rounded-xl bg-[#A3FF12] px-4 py-2 text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
              >
                {canUseBrowserNotifications() && Notification.permission === 'granted'
                  ? 'Push Enabled · Test Alert'
                  : 'Enable Push Alerts'}
              </button>
              <button
                type="button"
                onClick={sendTestNotification}
                className="rounded-xl border border-white/10 bg-[#171A1E] px-4 py-2 text-xs font-medium text-[#F4F5F6] hover:border-white/25"
              >
                Send In-App Alert
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Workout Reminders Manager */}
      <section className="rounded-2xl border border-white/8 bg-[#111315] p-6">
        <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">Workout Reminders</h3>
        <p className="mt-1 text-xs text-[#9DA3AE]">
          Schedule recurring training and hydration reminders across your week.
        </p>

        <form onSubmit={handleAddReminder} className="mt-5 grid gap-3 md:grid-cols-[1.4fr_0.5fr_1.4fr_auto] md:items-end">
          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Reminder Label</label>
            <input
              type="text"
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="Evening Leg Day"
              className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Time</label>
            <input
              type="time"
              value={remTime}
              onChange={(e) => setRemTime(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 font-mono text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Repeat Days</label>
            <div className="flex flex-wrap gap-1">
              {DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleRemDay(d)}
                  className={`rounded-lg px-2 py-2 text-[11px] font-medium transition-colors ${
                    remDays.includes(d)
                      ? 'bg-[#A3FF12] text-[#08090A]'
                      : 'border border-white/10 bg-[#171A1E] text-[#9DA3AE]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#A3FF12] px-4 text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        <div className="mt-5 divide-y divide-white/6 border-t border-white/8">
          {userReminders.map((rem) => (
            <div key={rem.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <div className="text-sm font-medium text-[#F4F5F6]">{rem.title}</div>
                <div className="text-xs text-[#9DA3AE] tabular-nums">
                  {rem.time} · {rem.days.join(', ')}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleReminder(rem.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    rem.enabled
                      ? 'bg-[#A3FF12]/15 text-[#A3FF12]'
                      : 'bg-white/5 text-[#6B7280]'
                  }`}
                >
                  {rem.enabled ? 'On' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteReminder(rem.id)}
                  className="text-[#6B7280] hover:text-red-400"
                  aria-label="Delete reminder"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          {userReminders.length === 0 && (
            <div className="py-6 text-center text-xs text-[#6B7280]">
              No workout reminders scheduled yet.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

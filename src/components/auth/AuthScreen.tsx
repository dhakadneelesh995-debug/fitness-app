import React, { useState } from 'react';
import { ArrowRight, Dumbbell, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { FITZONE_IMAGES } from '../../assets';
import { useFitZone } from '../../store/useFitZoneStore';
import type { FitnessGoal } from '../../types';
import { SafeImage } from '../ui/SafeImage';

export function AuthScreen() {
  const { login, signup } = useFitZone();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('alex@fitzone.app');
  const [password, setPassword] = useState('fitzone123');
  const [showPassword, setShowPassword] = useState(false);
  const [age, setAge] = useState('28');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [heightCm, setHeightCm] = useState('178');
  const [weightKg, setWeightKg] = useState('76');
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>('Muscle Gain');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await login(email, password)
          : await signup({
              name,
              email,
              password,
              age: Number(age),
              gender,
              heightCm: Number(heightCm),
              weightKg: Number(weightKg),
              fitnessGoal,
            });
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (role: 'member' | 'admin') => {
    setMode('login');
    setError('');
    if (role === 'member') {
      setEmail('alex@fitzone.app');
      setPassword('fitzone123');
    } else {
      setEmail('admin@fitzone.app');
      setPassword('admin123');
    }
  };

  return (
    <div className="min-h-screen bg-[#08090A] text-[#F4F5F6] lg:grid lg:grid-cols-[1.1fr_0.9fr]">
      {/* Visual Hero Panel */}
      <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <SafeImage
          src={FITZONE_IMAGES.hero}
          alt="FITZONE athletic training floor"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090A] via-[#08090A]/55 to-[#08090A]/30" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3FF12] text-[#08090A]">
            <Dumbbell className="h-5 w-5" />
          </div>
          <span className="font-display text-2xl font-extrabold tracking-wider text-[#F4F5F6]">
            FITZONE
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-medium tracking-wider text-[#A3FF12]">
            Strength · Nutrition · Recovery
          </p>
          <h1
            className="mt-3 font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-[#F4F5F6] xl:text-6xl"
            style={{ textWrap: 'balance' }}
          >
            Built for athletes who measure every rep.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-[#C8CDD5]">
            Structured training blocks, macro-accurate meal logging, body composition analytics,
            and membership management inside one high-contrast workspace.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/15 pt-6">
            <div>
              <div className="font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">6</div>
              <div className="mt-1 text-xs text-[#9DA3AE]">Full split programs</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">3</div>
              <div className="mt-1 text-xs text-[#9DA3AE]">Membership tiers</div>
            </div>
            <div>
              <div className="font-display text-3xl font-bold text-[#A3FF12] tabular-nums">24/7</div>
              <div className="mt-1 text-xs text-[#9DA3AE]">Live progress sync</div>
            </div>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex min-h-screen flex-col justify-center px-6 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3FF12] text-[#08090A]">
              <Dumbbell className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-extrabold tracking-wider text-[#F4F5F6]">
              FITZONE
            </span>
          </div>

          <h2 className="font-display text-3xl font-bold tracking-wide text-[#F4F5F6]">
            {mode === 'login' ? 'Sign in to FITZONE' : 'Create your athlete profile'}
          </h2>
          <p className="mt-1.5 text-sm text-[#9DA3AE]">
            {mode === 'login'
              ? 'Access your daily training schedule, nutrition targets, and analytics.'
              : 'Set up your personal goals to unlock calculated calorie and macro targets.'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-white/8 bg-[#111315] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-[#A3FF12] text-[#08090A]'
                  : 'text-[#9DA3AE] hover:text-[#F4F5F6]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                mode === 'signup'
                  ? 'bg-[#A3FF12] text-[#08090A]'
                  : 'text-[#9DA3AE] hover:text-[#F4F5F6]'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Rivera"
                  className="w-full rounded-xl border border-white/10 bg-[#111315] px-4 py-3 text-sm text-[#F4F5F6] placeholder-[#6B7280] focus:border-[#A3FF12] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-white/10 bg-[#111315] px-4 py-3 text-sm text-[#F4F5F6] placeholder-[#6B7280] focus:border-[#A3FF12] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-white/10 bg-[#111315] px-4 py-3 pr-11 text-sm text-[#F4F5F6] placeholder-[#6B7280] focus:border-[#A3FF12] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9DA3AE] hover:text-[#F4F5F6]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Age</label>
                    <input
                      type="number"
                      min={13}
                      max={100}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Height (cm)</label>
                    <input
                      type="number"
                      min={120}
                      max={240}
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Weight (kg)</label>
                    <input
                      type="number"
                      min={30}
                      max={250}
                      step="0.1"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                      className="w-full rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#C8CDD5]">Fitness Goal</label>
                    <select
                      value={fitnessGoal}
                      onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
                      className="w-full rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
                    >
                      <option value="Muscle Gain">Muscle Gain</option>
                      <option value="Fat Loss">Fat Loss</option>
                      <option value="Strength">Strength</option>
                      <option value="Endurance">Endurance</option>
                      <option value="Maintenance">Maintenance</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A3FF12] px-5 py-3 text-sm font-semibold text-[#08090A] transition-colors hover:bg-[#B6FF42] disabled:opacity-60"
            >
              <span>{loading ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Account Switcher for Testing Member & Admin Roles */}
          <div className="mt-7 border-t border-white/10 pt-5">
            <p className="mb-3 text-xs text-[#9DA3AE]">Quick fill saved accounts</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => quickFill('member')}
                className="rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-left transition-colors hover:border-[#A3FF12]/40"
              >
                <div className="text-xs font-semibold text-[#F4F5F6]">Member Account</div>
                <div className="mt-0.5 truncate text-[11px] text-[#9DA3AE]">alex@fitzone.app</div>
              </button>
              <button
                type="button"
                onClick={() => quickFill('admin')}
                className="rounded-xl border border-white/10 bg-[#111315] px-3 py-2.5 text-left transition-colors hover:border-[#A3FF12]/40"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F5F6]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#A3FF12]" />
                  Admin Account
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#9DA3AE]">admin@fitzone.app</div>
              </button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[#6B7280]">
              Accounts and logs are stored securely in your browser&apos;s local storage with salted SHA-256 password hashing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

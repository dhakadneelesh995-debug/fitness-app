import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Shield, Trash2 } from 'lucide-react';
import { formatFullDate } from '../../lib/date';
import { useFitZone } from '../../store/useFitZoneStore';
import type {
  DifficultyLevel,
  MembershipPlan,
  MembershipTierId,
  MuscleGroup,
  WorkoutPlan,
} from '../../types';
import { Modal } from '../ui/Modal';

type AdminTab = 'members' | 'plans' | 'memberships' | 'payments';

export function AdminView() {
  const {
    db,
    currentUser,
    toggleMemberStatus,
    updateMemberAdmin,
    deleteMember,
    addWorkoutPlan,
    updateWorkoutPlan,
    deleteWorkoutPlan,
    updateMembershipPlan,
  } = useFitZone();

  const [tab, setTab] = useState<AdminTab>('members');
  const [memberQuery, setMemberQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Workout Plan modal state
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);
  const [planTitle, setPlanTitle] = useState('');
  const [planSubtitle, setPlanSubtitle] = useState('');
  const [planLevel, setPlanLevel] = useState<DifficultyLevel>('Intermediate');
  const [planMuscle, setPlanMuscle] = useState<MuscleGroup>('Chest');
  const [planDuration, setPlanDuration] = useState('45');
  const [planCalories, setPlanCalories] = useState('380');

  // Membership Plan edit modal
  const [editingTier, setEditingTier] = useState<MembershipPlan | null>(null);
  const [tierMonthly, setTierMonthly] = useState('');
  const [tierAnnual, setTierAnnual] = useState('');
  const [tierTagline, setTierTagline] = useState('');

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return db.users.filter((u) => {
      const okStatus = statusFilter === 'all' || u.status === statusFilter;
      const okQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.membershipTierId.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [db.users, memberQuery, statusFilter]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111315] p-12 text-center">
        <Shield className="mx-auto h-8 w-8 text-[#9DA3AE]" />
        <h2 className="mt-3 font-display text-2xl font-bold text-[#F4F5F6]">Admin Access Required</h2>
        <p className="mt-1 text-sm text-[#9DA3AE]">
          Sign in with an administrator account to manage members, workouts, plans, and payments.
        </p>
      </div>
    );
  }

  const activeMembers = db.users.filter((u) => u.status === 'active').length;
  const inactiveMembers = db.users.length - activeMembers;
  const totalRevenue = db.payments
    .filter((p) => p.status === 'Paid')
    .reduce((sum, p) => sum + p.amount, 0);

  const openNewPlan = () => {
    setEditingPlan(null);
    setPlanTitle('');
    setPlanSubtitle('');
    setPlanLevel('Intermediate');
    setPlanMuscle('Chest');
    setPlanDuration('45');
    setPlanCalories('380');
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan: WorkoutPlan) => {
    setEditingPlan(plan);
    setPlanTitle(plan.title);
    setPlanSubtitle(plan.subtitle);
    setPlanLevel(plan.level);
    setPlanMuscle(plan.muscleGroups[0] || 'Chest');
    setPlanDuration(String(plan.durationMin));
    setPlanCalories(String(plan.caloriesEst));
    setPlanModalOpen(true);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planTitle.trim()) return;
    if (editingPlan) {
      updateWorkoutPlan(editingPlan.id, {
        title: planTitle.trim(),
        subtitle: planSubtitle.trim(),
        level: planLevel,
        muscleGroups: [planMuscle],
        durationMin: Math.max(10, Number(planDuration) || 45),
        caloriesEst: Math.max(50, Number(planCalories) || 350),
      });
    } else {
      const imgKey =
        planMuscle === 'Chest'
          ? 'chest'
          : planMuscle === 'Back'
            ? 'back'
            : planMuscle === 'Legs'
              ? 'legs'
              : planMuscle === 'Abs'
                ? 'abs'
                : planMuscle === 'Shoulder'
                  ? 'shoulder'
                  : 'arms';
      addWorkoutPlan({
        title: planTitle.trim(),
        subtitle: planSubtitle.trim() || `Structured ${planMuscle.toLowerCase()} focus session.`,
        level: planLevel,
        muscleGroups: [planMuscle],
        durationMin: Math.max(10, Number(planDuration) || 45),
        caloriesEst: Math.max(50, Number(planCalories) || 350),
        daysPerWeek: 3,
        imageKey: imgKey,
        exercises: [
          {
            id: `ex_new_${Date.now()}`,
            name: `${planMuscle} Compound Primary`,
            muscleGroup: planMuscle,
            equipment: 'Barbell / Dumbbells',
            sets: 4,
            reps: '8-10',
            restSeconds: 90,
            caloriesPerSet: 30,
            tempo: '3-1-1-0',
            videoCueType: planMuscle === 'Legs' ? 'squat' : planMuscle === 'Back' ? 'pull' : 'press',
            instructions: [
              'Establish a stable base and brace your core before starting.',
              'Perform each repetition through a controlled full range of motion.',
              'Maintain steady breathing and pause briefly at peak contraction.',
            ],
            formTip: 'Prioritize clean tempo over maximal load during early sets.',
            imageKey: imgKey,
          },
        ],
      });
    }
    setPlanModalOpen(false);
  };

  const openEditTier = (tier: MembershipPlan) => {
    setEditingTier(tier);
    setTierMonthly(String(tier.monthlyPrice));
    setTierAnnual(String(tier.annualPrice));
    setTierTagline(tier.tagline);
  };

  const handleSaveTier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTier) return;
    updateMembershipPlan(editingTier.id, {
      monthlyPrice: Math.max(1, Number(tierMonthly) || editingTier.monthlyPrice),
      annualPrice: Math.max(1, Number(tierAnnual) || editingTier.annualPrice),
      tagline: tierTagline.trim() || editingTier.tagline,
    });
    setEditingTier(null);
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Total Members</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
            {db.users.length}
          </div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Active Members</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#A3FF12] tabular-nums">
            {activeMembers}
          </div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Inactive Members</div>
          <div className="mt-2 font-display text-3xl font-bold text-amber-400 tabular-nums">
            {inactiveMembers}
          </div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-[#111315] p-5">
          <div className="text-xs text-[#9DA3AE]">Collected Revenue</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F5F6] tabular-nums">
            ${totalRevenue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/8 bg-[#111315] p-1">
          {(
            [
              { id: 'members', label: 'Members' },
              { id: 'plans', label: 'Workout Plans' },
              { id: 'memberships', label: 'Memberships' },
              { id: 'payments', label: 'Payments' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE] hover:text-[#F4F5F6]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'plans' && (
          <button
            type="button"
            onClick={openNewPlan}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#A3FF12] px-4 text-xs font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Workout Plan
          </button>
        )}
      </div>

      {/* Members Management */}
      {tab === 'members' && (
        <section className="overflow-hidden rounded-2xl border border-white/8 bg-[#111315]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-5 py-4">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Filter by name or email..."
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] py-2 pl-9 pr-3 text-xs text-[#F4F5F6] placeholder-[#6B7280] focus:border-[#A3FF12] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#0B0D0F] p-1 border border-white/8">
              {(['all', 'active', 'inactive'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    statusFilter === st ? 'bg-[#A3FF12] text-[#08090A]' : 'text-[#9DA3AE]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/6 text-xs text-[#6B7280]">
                  <th className="px-6 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Tier</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Expiry</th>
                  <th className="px-6 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-3.5">
                      <div className="font-medium text-[#F4F5F6]">{member.name}</div>
                      <div className="text-xs text-[#9DA3AE]">{member.email} · {member.role}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={member.membershipTierId}
                        onChange={(e) =>
                          updateMemberAdmin(member.id, {
                            membershipTierId: e.target.value as MembershipTierId,
                          })
                        }
                        className="rounded-lg border border-white/10 bg-[#171A1E] px-2.5 py-1.5 text-xs text-[#F4F5F6] capitalize focus:border-[#A3FF12] focus:outline-none"
                        aria-label={`Change tier for ${member.name}`}
                      >
                        <option value="basic">Basic</option>
                        <option value="premium">Premium</option>
                        <option value="pro">Pro</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleMemberStatus(member.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                          member.status === 'active'
                            ? 'bg-[#A3FF12]/15 text-[#A3FF12]'
                            : 'bg-red-500/15 text-red-400'
                        }`}
                      >
                        {member.status}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#9DA3AE] tabular-nums">
                      {formatFullDate(member.membershipExpiry)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteMember(member.id)}
                        disabled={member.id === currentUser.id}
                        className="text-[#6B7280] transition-colors hover:text-red-400 disabled:opacity-30"
                        aria-label={`Remove ${member.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Workout Plans Management */}
      {tab === 'plans' && (
        <section className="grid gap-4 md:grid-cols-2">
          {db.workoutPlans.map((plan) => (
            <div key={plan.id} className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#111315] p-5">
              <div>
                <div className="text-xs text-[#A3FF12]">
                  {plan.level} · {plan.muscleGroups.join(', ')} · {plan.durationMin} min
                </div>
                <h3 className="mt-1.5 font-display text-2xl font-bold text-[#F4F5F6]">{plan.title}</h3>
                <p className="mt-1 text-xs text-[#9DA3AE]">{plan.subtitle}</p>
                <div className="mt-3 text-xs text-[#C8CDD5] tabular-nums">
                  {plan.exercises.length} exercise{plan.exercises.length === 1 ? '' : 's'} · {plan.caloriesEst} kcal est.
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-white/6 pt-3">
                <button
                  type="button"
                  onClick={() => openEditPlan(plan)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171A1E] px-3 py-1.5 text-xs font-medium text-[#F4F5F6] hover:border-[#A3FF12]/50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Plan
                </button>
                <button
                  type="button"
                  onClick={() => deleteWorkoutPlan(plan.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171A1E] px-3 py-1.5 text-xs font-medium text-[#9DA3AE] hover:border-red-400/50 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Membership Tiers Management */}
      {tab === 'memberships' && (
        <section className="grid gap-4 md:grid-cols-3">
          {db.membershipPlans.map((tier) => (
            <div key={tier.id} className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#111315] p-5">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#F4F5F6]">{tier.name}</h3>
                <p className="mt-1 text-xs text-[#9DA3AE]">{tier.tagline}</p>
                <div className="mt-4 space-y-1 text-sm tabular-nums text-[#C8CDD5]">
                  <div>Monthly: <span className="font-mono font-semibold text-[#A3FF12]">${tier.monthlyPrice}</span></div>
                  <div>Annual: <span className="font-mono font-semibold text-[#F4F5F6]">${tier.annualPrice}</span></div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openEditTier(tier)}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-[#171A1E] py-2 text-xs font-medium text-[#F4F5F6] hover:border-[#A3FF12]/50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Pricing & Copy
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Payments Ledger */}
      {tab === 'payments' && (
        <section className="overflow-hidden rounded-2xl border border-white/8 bg-[#111315]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/6 text-xs text-[#6B7280]">
                  <th className="px-6 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {db.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#F4F5F6] tabular-nums">{p.invoiceNo}</td>
                    <td className="px-4 py-3.5 text-[#F4F5F6]">{p.userName}</td>
                    <td className="px-4 py-3.5 text-xs text-[#C8CDD5]">{p.planName}</td>
                    <td className="px-4 py-3.5 text-xs text-[#9DA3AE] tabular-nums">{formatFullDate(p.date)}</td>
                    <td className={`px-4 py-3.5 text-xs font-medium ${p.status === 'Paid' ? 'text-[#A3FF12]' : 'text-amber-400'}`}>
                      {p.status}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-[#F4F5F6] tabular-nums">
                      ${p.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Add / Edit Workout Plan Modal */}
      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? 'Edit Workout Plan' : 'New Workout Plan'}
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Plan Title</label>
            <input
              type="text"
              required
              value={planTitle}
              onChange={(e) => setPlanTitle(e.target.value)}
              placeholder="Upper Body Hypertrophy"
              className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Description</label>
            <textarea
              rows={2}
              value={planSubtitle}
              onChange={(e) => setPlanSubtitle(e.target.value)}
              placeholder="Key training objective..."
              className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Difficulty</label>
              <select
                value={planLevel}
                onChange={(e) => setPlanLevel(e.target.value as DifficultyLevel)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Primary Muscle</label>
              <select
                value={planMuscle}
                onChange={(e) => setPlanMuscle(e.target.value as MuscleGroup)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
              >
                {(['Chest', 'Back', 'Shoulder', 'Arms', 'Legs', 'Abs'] as const).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Duration (min)</label>
              <input
                type="number"
                value={planDuration}
                onChange={(e) => setPlanDuration(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Est. Calories</label>
              <input
                type="number"
                value={planCalories}
                onChange={(e) => setPlanCalories(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#A3FF12] py-3 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            {editingPlan ? 'Save Changes' : 'Create Workout Plan'}
          </button>
        </form>
      </Modal>

      {/* Edit Membership Tier Modal */}
      <Modal
        open={Boolean(editingTier)}
        onClose={() => setEditingTier(null)}
        title={editingTier ? `Edit ${editingTier.name} Tier` : 'Edit Tier'}
      >
        <form onSubmit={handleSaveTier} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Monthly Price ($)</label>
              <input
                type="number"
                value={tierMonthly}
                onChange={(e) => setTierMonthly(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#C8CDD5]">Annual Price ($)</label>
              <input
                type="number"
                value={tierAnnual}
                onChange={(e) => setTierAnnual(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3 py-2.5 text-sm text-[#F4F5F6] tabular-nums focus:border-[#A3FF12] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-[#C8CDD5]">Tagline</label>
            <input
              type="text"
              value={tierTagline}
              onChange={(e) => setTierTagline(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#171A1E] px-3.5 py-2.5 text-sm text-[#F4F5F6] focus:border-[#A3FF12] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#A3FF12] py-3 text-sm font-semibold text-[#08090A] hover:bg-[#B6FF42]"
          >
            Save Membership Plan
          </button>
        </form>
      </Modal>
    </div>
  );
}

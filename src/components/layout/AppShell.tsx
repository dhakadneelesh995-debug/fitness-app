import React, { useEffect, useState } from 'react';
import {
  Bell,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Search,
  Shield,
  TrendingUp,
  User,
  Utensils,
} from 'lucide-react';
import { getInitials } from '../../lib/date';
import { useFitZone } from '../../store/useFitZoneStore';
import type { AppRoute } from '../../types';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenSearch: () => void;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  dashboard: 'Dashboard',
  workouts: 'Workout Plans',
  diet: 'Diet & Nutrition',
  progress: 'Progress Tracker',
  membership: 'Membership',
  profile: 'Profile',
  admin: 'Admin Panel',
};

export function AppShell({ activeRoute, onNavigate, onOpenSearch, children }: AppShellProps) {
  const { db, currentUser, logout, markNotificationRead, markAllNotificationsRead } = useFitZone();
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpenSearch]);

  if (!currentUser) return null;

  const userNotifications = db.notifications.filter((n) => n.userId === currentUser.id);
  const unreadCount = userNotifications.filter((n) => !n.read).length;

  const navItems: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'workouts', label: 'Workouts', icon: Dumbbell },
    { id: 'diet', label: 'Nutrition', icon: Utensils },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'membership', label: 'Membership', icon: CreditCard },
    { id: 'profile', label: 'Profile', icon: User },
    ...(currentUser.role === 'admin'
      ? [{ id: 'admin' as AppRoute, label: 'Admin', icon: Shield }]
      : []),
  ];

  // 5 thumb-reachable primary destinations for mobile bottom bar
  const mobileTabs = [
    navItems[0],
    navItems[1],
    navItems[2],
    navItems[3],
    currentUser.role === 'admin' ? navItems[navItems.length - 1] : navItems[5],
  ];

  return (
    <div className="min-h-screen bg-[#08090A] text-[#F4F5F6] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/8 lg:bg-[#0B0D0F] lg:px-4 lg:py-6">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="mb-8 flex items-center gap-2.5 px-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3FF12] text-[#08090A]">
              <Dumbbell className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-2xl font-extrabold tracking-wider text-[#F4F5F6] whitespace-nowrap">
              FITZONE
            </span>
          </button>

          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#A3FF12] text-[#08090A]'
                      : 'text-[#9DA3AE] hover:bg-white/5 hover:text-[#F4F5F6]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/8 pt-4">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/5"
          >
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#A3FF12] to-[#4E8500] text-xs font-bold text-[#08090A]">
                {getInitials(currentUser.name)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-[#F4F5F6]">{currentUser.name}</div>
              <div className="truncate text-xs text-[#9DA3AE] capitalize">
                {currentUser.role} · {currentUser.membershipTierId}
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={logout}
            className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#9DA3AE] transition-colors hover:bg-white/5 hover:text-red-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (compact h-13 on mobile to stay well within 15% sticky height cap) */}
        <header className="sticky top-0 z-30 flex h-[52px] items-center justify-between gap-4 border-b border-white/8 bg-[#08090A]/90 px-4 backdrop-blur-md sm:px-6 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 lg:hidden shrink-0"
              aria-label="FITZONE home"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#A3FF12] text-[#08090A]">
                <Dumbbell className="h-4 w-4" />
              </div>
            </button>
            <h1 className="truncate font-display text-xl font-bold tracking-wide text-[#F4F5F6] sm:text-2xl">
              {ROUTE_TITLES[activeRoute]}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-[#111315] px-3 text-xs text-[#9DA3AE] transition-colors hover:border-white/20 hover:text-[#F4F5F6] whitespace-nowrap shrink-0"
              aria-label="Search app"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search plans, foods...</span>
              <span className="hidden md:inline font-mono text-[10px] text-[#6B7280] pl-1">⌘K</span>
            </button>

            {/* Notifications trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#111315] text-[#C8CDD5] transition-colors hover:border-white/20 hover:text-[#F4F5F6]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A3FF12] px-1 font-mono text-[10px] font-bold text-[#08090A] tabular-nums">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 top-11 z-40 w-[310px] overflow-hidden rounded-2xl border border-white/12 bg-[#111315] shadow-2xl sm:w-80 animate-view-enter">
                    <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
                      <span className="text-sm font-semibold text-[#F4F5F6]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-xs font-medium text-[#A3FF12] hover:underline"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-white/6 overflow-y-auto">
                      {userNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-[#9DA3AE]">
                          No alerts right now.
                        </div>
                      ) : (
                        userNotifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full px-4 py-3 text-left transition-colors hover:bg-white/5 ${
                              n.read ? 'opacity-65' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#F4F5F6]">{n.title}</span>
                              {!n.read && (
                                <span className="text-[10px] font-medium text-[#A3FF12]">New</span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#9DA3AE]">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('membership')}
              className="hidden sm:inline-flex h-9 items-center rounded-xl bg-[#A3FF12] px-3.5 text-xs font-semibold text-[#08090A] transition-colors hover:bg-[#B6FF42] whitespace-nowrap shrink-0"
            >
              {currentUser.membershipTierId === 'pro' ? 'Pro Member' : 'Upgrade Plan'}
            </button>
          </div>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-white/10 bg-[#0B0D0F]/95 backdrop-blur-md pb-safe lg:hidden"
        aria-label="Mobile navigation"
      >
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex h-full min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#A3FF12]' : 'text-[#9DA3AE]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

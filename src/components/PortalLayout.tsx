import React from 'react';
import {
  BookMarked,
  FolderDown,
  Home,
  LogOut,
  Receipt,
  User,
} from 'lucide-react';
import type { Student } from '../types';
import { MapolyLogo } from './ui';

export type NavTab = 'home' | 'materials' | 'my-materials' | 'transactions' | 'profile';

export interface NavItemConfig<T extends string = string> {
  id: T;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV_ITEMS: NavItemConfig<NavTab>[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'materials', label: 'Materials', shortLabel: 'Materials', icon: BookMarked },
  { id: 'my-materials', label: 'My Materials', shortLabel: 'Owned', icon: FolderDown },
  { id: 'transactions', label: 'Transactions', shortLabel: 'Payments', icon: Receipt },
  { id: 'profile', label: 'Profile', shortLabel: 'Profile', icon: User },
];

export function ShellLayout<T extends string>({
  portalLabel,
  userName,
  userMeta,
  topRightBadge,
  navItems,
  activeTab,
  onNavigate,
  onLogout,
  children,
}: {
  portalLabel: string;
  userName: string;
  userMeta: string;
  topRightBadge: string;
  navItems: NavItemConfig<T>[];
  activeTab: T;
  onNavigate: (tab: T) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const firstTab = navItems[0]?.id;

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F6F8F6] text-[#17211C] lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] xl:w-[260px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[#DCE3DE] lg:bg-white lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center gap-3 border-b border-[#DCE3DE] px-5 xl:px-6 py-5">
          <MapolyLogo size={36} />
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold leading-tight text-[#17211C]">
              MAPOLY Store
            </p>
            <p className="truncate text-[12px] text-[#5B6660]">{portalLabel}</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3.5 xl:p-4" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-[8px] px-3.5 text-[15px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F5132] text-white'
                    : 'text-[#17211C] hover:bg-[#F0F5F2]'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#DCE3DE] p-3.5 xl:p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-[14px] font-semibold text-[#17211C]">{userName}</p>
            <p className="truncate text-[13px] text-[#5B6660] tabular-nums">{userMeta}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-[8px] px-3.5 text-[14px] font-medium text-[#B42318] transition-colors hover:bg-[#FEF3F2] cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone/Tablet Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#DCE3DE] bg-[#0F5132] text-white pt-safe lg:hidden">
          <div className="flex h-[56px] items-center justify-between gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => firstTab && onNavigate(firstTab)}
              className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
            >
              <MapolyLogo size={32} inverted />
              <span className="truncate text-[16px] font-bold tracking-tight">
                MAPOLY Store
              </span>
            </button>
            <span className="shrink-0 text-[13px] font-medium text-white/90 tabular-nums whitespace-nowrap">
              {topRightBadge}
            </span>
          </div>
        </header>

        {/* Content */}
        <main className="mx-auto w-full max-w-[1160px] min-w-0 flex-1 px-4 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:px-8 lg:py-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Phone/Tablet Bottom Navigation (5 items) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DCE3DE] bg-white pb-safe lg:hidden"
      >
        <div className="mx-auto grid h-[64px] max-w-2xl grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                className={`relative flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] sm:text-[12px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#0F5132] font-semibold' : 'text-[#5B6660] hover:text-[#17211C]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-b-full bg-[#0F5132]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="w-full truncate text-center leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function PortalLayout({
  student,
  activeTab,
  onNavigate,
  onLogout,
  children,
}: {
  student: Student;
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  return (
    <ShellLayout
      portalLabel="Student Portal"
      userName={student.full_name}
      userMeta={`${student.matric_no} · ${student.level}`}
      topRightBadge={student.level}
      navItems={STUDENT_NAV_ITEMS}
      activeTab={activeTab}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      {children}
    </ShellLayout>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookMarked,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { formatDateTime } from '../api';
import type { AdminNotification, AdminUser } from '../adminTypes';
import { MapolyLogo } from './ui';

export type AdminNavTab =
  | 'admin-dashboard'
  | 'admin-students'
  | 'admin-lecturers'
  | 'admin-materials'
  | 'admin-withdrawals'
  | 'admin-accounting'
  | 'admin-settings';

const ADMIN_NAV_ITEMS: Array<{
  id: AdminNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'admin-students', label: 'Students', icon: GraduationCap },
  { id: 'admin-lecturers', label: 'Lecturers', icon: Users },
  { id: 'admin-materials', label: 'Materials', icon: BookMarked },
  { id: 'admin-withdrawals', label: 'Withdrawals', icon: Wallet },
  { id: 'admin-accounting', label: 'Accounting', icon: BarChart3 },
  { id: 'admin-settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({
  admin,
  activeTab,
  isProfileActive = false,
  unreadCount,
  notifications,
  onNavigate,
  onOpenProfile,
  onOpenWithdrawals,
  onMarkAllRead,
  onLogout,
  children,
}: {
  admin: AdminUser;
  activeTab: AdminNavTab;
  isProfileActive?: boolean;
  unreadCount: number;
  notifications: AdminNotification[];
  onNavigate: (tab: AdminNavTab) => void;
  onOpenProfile: () => void;
  onOpenWithdrawals: () => void;
  onMarkAllRead: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!bellOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBellOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [bellOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drawerOpen]);

  const handleSelectNav = (tab: AdminNavTab) => {
    setDrawerOpen(false);
    onNavigate(tab);
  };

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F6F8F6] text-[#17211C] lg:flex">
      {/* Laptop Left Sidebar (7 menu items) */}
      <aside className="hidden lg:flex lg:w-[252px] xl:w-[264px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[#DCE3DE] lg:bg-white lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center gap-3 border-b border-[#DCE3DE] px-5 py-5">
          <MapolyLogo size={36} />
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold leading-tight text-[#17211C]">
              MAPOLY Store
            </p>
            <p className="truncate text-[12px] font-medium text-[#5B6660]">Admin Portal</p>
          </div>
        </div>

        <nav
          className="flex flex-1 flex-col gap-1 overflow-y-auto p-3.5"
          aria-label="Admin navigation"
        >
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = !isProfileActive && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[8px] px-3.5 text-[15px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#0F5132] text-white' : 'text-[#17211C] hover:bg-[#F0F5F2]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'admin-withdrawals' && unreadCount > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                      active ? 'bg-[#F2A900] text-[#17211C]' : 'bg-[#B42318] text-white'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#DCE3DE] p-3.5">
          <div className="mb-3 px-2">
            <p className="truncate text-[14px] font-semibold text-[#17211C]">{admin.full_name}</p>
            <p className="truncate text-[12px] text-[#5B6660]">{admin.email}</p>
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
        {/* Top Bar (Phone/Tablet menu drawer + Notifications + Profile on all viewports) */}
        <header className="sticky top-0 z-30 border-b border-[#DCE3DE] bg-white pt-safe">
          <div className="flex h-[60px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open admin menu"
                className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[8px] border border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F0F5F2] cursor-pointer lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectNav('admin-dashboard')}
                className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer lg:hidden"
              >
                <MapolyLogo size={30} />
                <span className="truncate text-[15px] font-bold text-[#17211C]">Admin</span>
              </button>
              <p className="hidden truncate text-[14px] font-medium text-[#5B6660] lg:block">
                Moshood Abiola Polytechnic · Lecture Material Store Administration
              </p>
            </div>

            {/* Notification Bell + Profile at top right */}
            <div className="flex shrink-0 items-center gap-2">
              <div ref={bellRef} className="relative">
                <button
                  type="button"
                  onClick={() => setBellOpen((prev) => !prev)}
                  aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                  aria-expanded={bellOpen}
                  className="relative flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-[#DCE3DE] bg-white text-[#17211C] transition-colors hover:bg-[#F0F5F2] cursor-pointer"
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#B42318] px-1 text-[11px] font-bold text-white tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {bellOpen && (
                  <div
                    role="menu"
                    className="fixed left-4 right-4 top-[calc(64px+env(safe-area-inset-top,0px))] z-50 overflow-hidden rounded-[12px] border border-[#DCE3DE] bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[340px]"
                  >
                    <div className="flex items-center justify-between border-b border-[#DCE3DE] px-4 py-3">
                      <span className="text-[14px] font-semibold text-[#17211C]">
                        Withdrawal alerts
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={onMarkAllRead}
                          className="text-[12px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[14px] text-[#5B6660]">
                        No withdrawal alerts yet.
                      </p>
                    ) : (
                      <ul className="max-h-[300px] divide-y divide-[#DCE3DE] overflow-y-auto">
                        {notifications.slice(0, 8).map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setBellOpen(false);
                                onOpenWithdrawals();
                              }}
                              className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-[#F6F8F6] cursor-pointer ${
                                !n.read_at ? 'bg-[#F0F7F3]' : 'bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[13px] font-semibold text-[#17211C]">
                                  {n.title}
                                </span>
                                {!n.read_at && (
                                  <span
                                    className="h-2 w-2 shrink-0 rounded-full bg-[#B42318]"
                                    aria-label="Unread"
                                  />
                                )}
                              </div>
                              <p className="text-[13px] text-[#5B6660]">{n.message}</p>
                              <span className="text-[11px] text-[#5B6660]">
                                {formatDateTime(n.created_at)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="border-t border-[#DCE3DE] p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          onOpenWithdrawals();
                        }}
                        className="flex min-h-[40px] w-full items-center justify-center rounded-[8px] text-[13px] font-semibold text-[#0F5132] hover:bg-[#F0F5F2] cursor-pointer"
                      >
                        Review withdrawals
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenProfile}
                aria-current={isProfileActive ? 'page' : undefined}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border px-3 text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isProfileActive
                    ? 'border-[#0F5132] bg-[#0F5132] text-white'
                    : 'border-[#DCE3DE] bg-white text-[#17211C] hover:bg-[#F0F5F2]'
                }`}
              >
                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Profile</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full max-w-[1280px] min-w-0 flex-1 px-4 py-5 pb-safe sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Phone/Tablet Slide-Over Drawer (same 7 items + Profile + Logout) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-[#17211C]/50"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[min(290px,84vw)] flex-col border-r border-[#DCE3DE] bg-white pt-safe pb-safe shadow-xl">
            <div className="flex items-center justify-between border-b border-[#DCE3DE] px-4 py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <MapolyLogo size={32} />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold text-[#17211C]">MAPOLY Store</p>
                  <p className="truncate text-[12px] text-[#5B6660]">Admin Portal</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="flex h-[44px] w-[44px] items-center justify-center rounded-[8px] text-[#5B6660] hover:bg-[#F0F5F2] hover:text-[#17211C] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3" aria-label="Admin menu">
              {ADMIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = !isProfileActive && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[8px] px-3.5 text-[15px] font-medium transition-colors cursor-pointer ${
                      active ? 'bg-[#0F5132] text-white' : 'text-[#17211C] hover:bg-[#F0F5F2]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'admin-withdrawals' && unreadCount > 0 && (
                      <span
                        className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                          active ? 'bg-[#F2A900] text-[#17211C]' : 'bg-[#B42318] text-white'
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-[#DCE3DE] p-3">
              <div className="mb-2 px-2">
                <p className="truncate text-[14px] font-semibold text-[#17211C]">
                  {admin.full_name}
                </p>
                <p className="truncate text-[12px] text-[#5B6660]">{admin.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onLogout();
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-[8px] px-3.5 text-[14px] font-medium text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

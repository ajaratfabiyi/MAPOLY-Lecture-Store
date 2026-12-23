import React, { useCallback, useEffect, useState } from 'react';
import {
  BookMarked,
  LayoutDashboard,
  Receipt,
  ShieldAlert,
  User,
  Wallet,
} from 'lucide-react';
import { ApiError, apiRequest } from './api';
import type { MaterialItem, Student } from './types';
import type { Lecturer } from './lecturerTypes';
import type { AdminNotification, AdminUser } from './adminTypes';
import {
  PortalLayout,
  ShellLayout,
  type NavItemConfig,
  type NavTab,
} from './components/PortalLayout';
import { AdminLayout, type AdminNavTab } from './components/AdminLayout';
import {
  Button,
  ErrorBanner,
  InputField,
  MapolyLogo,
  SuccessToast,
} from './components/ui';
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  VerifyEmailPage,
} from './pages/AuthPages';
import {
  CheckoutPage,
  HomePage,
  MaterialDetailsPage,
  MaterialsPage,
} from './pages/StorePages';
import {
  MyMaterialsPage,
  ProfilePage,
  ReceiptPage,
  TransactionsPage,
} from './pages/AccountPages';
import {
  LecturerDashboardPage,
  LecturerForgotPasswordPage,
  LecturerLoginPage,
  LecturerMaterialAccountingPage,
  LecturerMaterialsPage,
  LecturerSetPasswordPage,
  LecturerVerifyEmailPage,
} from './pages/LecturerAuthAndCorePages';
import {
  LecturerBankAccountPage,
  LecturerProfilePage,
  LecturerTransactionsPage,
  LecturerWithdrawPage,
} from './pages/LecturerFinancePages';
import {
  AdminDashboardPage,
  AdminForgotPasswordPage,
  AdminLoginPage,
} from './pages/AdminAuthAndDashboardPages';
import {
  AdminAddLecturerPage,
  AdminLecturerDetailPage,
  AdminLecturersPage,
  AdminMaterialFormPage,
  AdminMaterialsPage,
  AdminStudentDetailPage,
  AdminStudentsPage,
} from './pages/AdminPeopleAndMaterialsPages';
import {
  AdminAccountingPage,
  AdminProfilePage,
  AdminSettingsPage,
  AdminWithdrawalsPage,
} from './pages/AdminOperationsPages';

const ADMIN_IDLE_TIMEOUT_MS = 15 * 60 * 1000;

type LectNavTab =
  | 'lect-dashboard'
  | 'lect-materials'
  | 'lect-withdraw'
  | 'lect-transactions'
  | 'lect-profile';

const LECTURER_NAV_ITEMS: NavItemConfig<LectNavTab>[] = [
  { id: 'lect-dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'lect-materials', label: 'Materials', shortLabel: 'Materials', icon: BookMarked },
  { id: 'lect-withdraw', label: 'Withdraw', shortLabel: 'Withdraw', icon: Wallet },
  { id: 'lect-transactions', label: 'Transactions', shortLabel: 'Ledger', icon: Receipt },
  { id: 'lect-profile', label: 'Profile', shortLabel: 'Profile', icon: User },
];

type Route =
  // Student routes
  | { name: 'login' }
  | { name: 'register' }
  | { name: 'forgot' }
  | { name: 'verify-email'; token: string }
  | { name: 'home' }
  | { name: 'materials' }
  | { name: 'material-detail'; id: number }
  | { name: 'checkout'; reference?: string }
  | { name: 'my-materials' }
  | { name: 'transactions' }
  | { name: 'receipt'; id: number }
  | { name: 'profile' }
  // Lecturer routes
  | { name: 'lect-login' }
  | { name: 'lect-set-password'; token: string }
  | { name: 'lect-forgot' }
  | { name: 'lect-verify-email'; token: string }
  | { name: 'lect-dashboard' }
  | { name: 'lect-materials' }
  | { name: 'lect-material-detail'; id: number }
  | { name: 'lect-withdraw' }
  | { name: 'lect-bank-account' }
  | { name: 'lect-transactions' }
  | { name: 'lect-profile' }
  // Admin routes
  | { name: 'admin-login' }
  | { name: 'admin-forgot' }
  | { name: 'admin-dashboard' }
  | { name: 'admin-students' }
  | { name: 'admin-student-detail'; id: number }
  | { name: 'admin-lecturers' }
  | { name: 'admin-lecturer-new' }
  | { name: 'admin-lecturer-detail'; id: number }
  | { name: 'admin-materials' }
  | { name: 'admin-material-new' }
  | { name: 'admin-material-edit'; id: number }
  | { name: 'admin-withdrawals' }
  | { name: 'admin-accounting' }
  | { name: 'admin-settings' }
  | { name: 'admin-profile' };

function isLecturerRoute(route: Route): boolean {
  return route.name.startsWith('lect-');
}

function isAdminRoute(route: Route): boolean {
  return route.name.startsWith('admin-');
}

function parseLocation(pathname: string, search = ''): Route {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  // Admin routes
  if (clean === '/login/admin') return { name: 'admin-login' };
  if (clean === '/admin/forgot-password') return { name: 'admin-forgot' };
  if (clean === '/admin' || clean === '/admin/dashboard') return { name: 'admin-dashboard' };
  if (clean === '/admin/students') return { name: 'admin-students' };
  const adminStudMatch = clean.match(/^\/admin\/students\/(\d+)$/);
  if (adminStudMatch) return { name: 'admin-student-detail', id: Number(adminStudMatch[1]) };
  if (clean === '/admin/lecturers') return { name: 'admin-lecturers' };
  if (clean === '/admin/lecturers/new') return { name: 'admin-lecturer-new' };
  const adminLectMatch = clean.match(/^\/admin\/lecturers\/(\d+)$/);
  if (adminLectMatch) return { name: 'admin-lecturer-detail', id: Number(adminLectMatch[1]) };
  if (clean === '/admin/materials') return { name: 'admin-materials' };
  if (clean === '/admin/materials/new') return { name: 'admin-material-new' };
  const adminMatMatch = clean.match(/^\/admin\/materials\/(\d+)$/);
  if (adminMatMatch) return { name: 'admin-material-edit', id: Number(adminMatMatch[1]) };
  if (clean === '/admin/withdrawals') return { name: 'admin-withdrawals' };
  if (clean === '/admin/accounting') return { name: 'admin-accounting' };
  if (clean === '/admin/settings') return { name: 'admin-settings' };
  if (clean === '/admin/profile') return { name: 'admin-profile' };

  // Lecturer routes
  if (clean === '/login/lect') return { name: 'lect-login' };
  if (clean === '/lect/set-password') {
    return { name: 'lect-set-password', token: params.get('token') || '' };
  }
  if (clean === '/lect/forgot-password') return { name: 'lect-forgot' };
  if (clean === '/lect/verify-email') {
    return { name: 'lect-verify-email', token: params.get('token') || '' };
  }
  if (clean === '/lect' || clean === '/lect/dashboard') return { name: 'lect-dashboard' };
  if (clean === '/lect/materials') return { name: 'lect-materials' };
  const lectMatMatch = clean.match(/^\/lect\/materials\/(\d+)$/);
  if (lectMatMatch) return { name: 'lect-material-detail', id: Number(lectMatMatch[1]) };
  if (clean === '/lect/withdraw') return { name: 'lect-withdraw' };
  if (clean === '/lect/bank-account') return { name: 'lect-bank-account' };
  if (clean === '/lect/transactions') return { name: 'lect-transactions' };
  if (clean === '/lect/profile') return { name: 'lect-profile' };

  // Student routes
  if (clean === '/verify-email') {
    return { name: 'verify-email', token: params.get('token') || '' };
  }
  if (clean === '/register') return { name: 'register' };
  if (clean === '/forgot-password') return { name: 'forgot' };
  if (clean === '/login') return { name: 'login' };
  if (clean === '/materials') return { name: 'materials' };
  const matMatch = clean.match(/^\/materials\/(\d+)$/);
  if (matMatch) return { name: 'material-detail', id: Number(matMatch[1]) };
  if (clean === '/checkout') return { name: 'checkout' };
  const checkoutRefMatch = clean.match(/^\/checkout\/([A-Za-z0-9-]+)$/);
  if (checkoutRefMatch) return { name: 'checkout', reference: checkoutRefMatch[1] };
  if (clean === '/my-materials') return { name: 'my-materials' };
  if (clean === '/transactions') return { name: 'transactions' };
  const receiptMatch = clean.match(/^\/receipts\/(\d+)$/);
  if (receiptMatch) return { name: 'receipt', id: Number(receiptMatch[1]) };
  if (clean === '/profile') return { name: 'profile' };
  return { name: 'home' };
}

function routeToPath(route: Route): string {
  switch (route.name) {
    case 'admin-login':
      return '/login/admin';
    case 'admin-forgot':
      return '/admin/forgot-password';
    case 'admin-dashboard':
      return '/admin/dashboard';
    case 'admin-students':
      return '/admin/students';
    case 'admin-student-detail':
      return `/admin/students/${route.id}`;
    case 'admin-lecturers':
      return '/admin/lecturers';
    case 'admin-lecturer-new':
      return '/admin/lecturers/new';
    case 'admin-lecturer-detail':
      return `/admin/lecturers/${route.id}`;
    case 'admin-materials':
      return '/admin/materials';
    case 'admin-material-new':
      return '/admin/materials/new';
    case 'admin-material-edit':
      return `/admin/materials/${route.id}`;
    case 'admin-withdrawals':
      return '/admin/withdrawals';
    case 'admin-accounting':
      return '/admin/accounting';
    case 'admin-settings':
      return '/admin/settings';
    case 'admin-profile':
      return '/admin/profile';
    case 'lect-login':
      return '/login/lect';
    case 'lect-set-password':
      return `/lect/set-password?token=${encodeURIComponent(route.token)}`;
    case 'lect-forgot':
      return '/lect/forgot-password';
    case 'lect-verify-email':
      return `/lect/verify-email?token=${encodeURIComponent(route.token)}`;
    case 'lect-dashboard':
      return '/lect/dashboard';
    case 'lect-materials':
      return '/lect/materials';
    case 'lect-material-detail':
      return `/lect/materials/${route.id}`;
    case 'lect-withdraw':
      return '/lect/withdraw';
    case 'lect-bank-account':
      return '/lect/bank-account';
    case 'lect-transactions':
      return '/lect/transactions';
    case 'lect-profile':
      return '/lect/profile';
    case 'login':
      return '/login';
    case 'register':
      return '/register';
    case 'forgot':
      return '/forgot-password';
    case 'verify-email':
      return `/verify-email?token=${encodeURIComponent(route.token)}`;
    case 'materials':
      return '/materials';
    case 'material-detail':
      return `/materials/${route.id}`;
    case 'checkout':
      return route.reference ? `/checkout/${route.reference}` : '/checkout';
    case 'my-materials':
      return '/my-materials';
    case 'transactions':
      return '/transactions';
    case 'receipt':
      return `/receipts/${route.id}`;
    case 'profile':
      return '/profile';
    case 'home':
    default:
      return '/';
  }
}

function activeNavForRoute(route: Route): NavTab {
  if (route.name === 'materials' || route.name === 'material-detail' || route.name === 'checkout') {
    return 'materials';
  }
  if (route.name === 'my-materials') return 'my-materials';
  if (route.name === 'transactions' || route.name === 'receipt') return 'transactions';
  if (route.name === 'profile' || route.name === 'verify-email') return 'profile';
  return 'home';
}

function activeLectNavForRoute(route: Route): LectNavTab {
  if (route.name === 'lect-materials' || route.name === 'lect-material-detail') {
    return 'lect-materials';
  }
  if (route.name === 'lect-withdraw' || route.name === 'lect-bank-account') {
    return 'lect-withdraw';
  }
  if (route.name === 'lect-transactions') return 'lect-transactions';
  if (route.name === 'lect-profile' || route.name === 'lect-verify-email') {
    return 'lect-profile';
  }
  return 'lect-dashboard';
}

function activeAdminNavForRoute(route: Route): AdminNavTab {
  if (route.name === 'admin-students' || route.name === 'admin-student-detail') {
    return 'admin-students';
  }
  if (
    route.name === 'admin-lecturers' ||
    route.name === 'admin-lecturer-new' ||
    route.name === 'admin-lecturer-detail'
  ) {
    return 'admin-lecturers';
  }
  if (
    route.name === 'admin-materials' ||
    route.name === 'admin-material-new' ||
    route.name === 'admin-material-edit'
  ) {
    return 'admin-materials';
  }
  if (route.name === 'admin-withdrawals') return 'admin-withdrawals';
  if (route.name === 'admin-accounting') return 'admin-accounting';
  if (route.name === 'admin-settings') return 'admin-settings';
  return 'admin-dashboard';
}

function ForcedLecturerPasswordChange({
  lecturer,
  onSuccess,
  onLogout,
}: {
  lecturer: Lecturer;
  onSuccess: (updated: Lecturer) => void;
  onLogout: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);
    try {
      await apiRequest('/lecturer/password', {
        method: 'PUT',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        }),
      });
      onSuccess({ ...lecturer, must_change_password: false });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to update password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="space-y-5 rounded-[12px] border border-[#F2A900]/50 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[#9A5B00]" aria-hidden="true" />
          <div>
            <h1 className="text-[20px] font-bold text-[#17211C]">Change temporary password</h1>
            <p className="mt-1 text-[14px] text-[#5B6660]">
              Your account was set up with a temporary password. Choose a personal password before
              accessing your lecturer dashboard.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <InputField
            label="Temporary password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            error={fieldErrors.current_password}
            required
          />
          <InputField
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            hint="At least 8 characters"
            error={fieldErrors.new_password}
            required
          />
          <InputField
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirm_password}
            required
          />
          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Save password &amp; continue
          </Button>
          <Button variant="ghost" fullWidth onClick={onLogout}>
            Log out
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [lecturer, setLecturer] = useState<Lecturer | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [adminUnreadCount, setAdminUnreadCount] = useState(0);
  const [booting, setBooting] = useState(true);
  const [route, setRoute] = useState<Route>(() =>
    parseLocation(window.location.pathname, window.location.search)
  );
  const [checkoutMaterial, setCheckoutMaterial] = useState<MaterialItem | null>(null);
  const [pendingVerifyLink, setPendingVerifyLink] = useState<string | null>(null);
  const [toast, setToast] = useState<string>('');

  const navigate = useCallback((next: Route, replace = false) => {
    const path = routeToPath(next);
    if (replace) {
      window.history.replaceState({}, '', path);
    } else if (`${window.location.pathname}${window.location.search}` !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const refreshAdminNotifications = useCallback(() => {
    apiRequest<{ notifications: AdminNotification[]; unread_count: number }>('/admin/notifications')
      .then((res) => {
        setAdminNotifications(res.notifications);
        setAdminUnreadCount(res.unread_count);
      })
      .catch(() => {
        // ignore if logged out
      });
  }, []);

  const handleMarkAllAdminNotificationsRead = useCallback(async () => {
    try {
      await apiRequest('/admin/notifications/read-all', { method: 'POST' });
      refreshAdminNotifications();
    } catch {
      // ignore
    }
  }, [refreshAdminNotifications]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const current = parseLocation(window.location.pathname, window.location.search);
    if (isAdminRoute(current)) {
      apiRequest<{ admin: AdminUser; unread_count: number }>('/admin/profile')
        .then((res) => {
          setAdmin(res.admin);
          setAdminUnreadCount(res.unread_count);
          refreshAdminNotifications();
          if (current.name === 'admin-login' || current.name === 'admin-forgot') {
            navigate({ name: 'admin-dashboard' }, true);
          }
        })
        .catch(() => {
          setAdmin(null);
        })
        .finally(() => setBooting(false));
    } else if (isLecturerRoute(current)) {
      apiRequest<{ lecturer: Lecturer }>('/lecturer/profile')
        .then((res) => {
          setLecturer(res.lecturer);
          if (current.name === 'lect-login' || current.name === 'lect-forgot') {
            navigate({ name: 'lect-dashboard' }, true);
          }
        })
        .catch(() => {
          setLecturer(null);
        })
        .finally(() => setBooting(false));
    } else {
      apiRequest<{ student: Student }>('/api/auth/me')
        .then((res) => {
          setStudent(res.student);
          if (
            current.name === 'login' ||
            current.name === 'register' ||
            current.name === 'forgot'
          ) {
            navigate({ name: 'home' }, true);
          }
        })
        .catch(() => {
          setStudent(null);
        })
        .finally(() => setBooting(false));
    }
  }, [navigate, refreshAdminNotifications]);

  const handleAdminLogout = useCallback(
    async (expired = false) => {
      try {
        await apiRequest('/admin/auth/logout', { method: 'POST' });
      } catch {
        // clear local state regardless
      }
      setAdmin(null);
      setAdminNotifications([]);
      setAdminUnreadCount(0);
      if (expired) {
        setToast('Session expired after 15 minutes of inactivity.');
      }
      navigate({ name: 'admin-login' }, true);
    },
    [navigate]
  );

  // 15-minute client-side idle timeout watcher for logged-in admins
  useEffect(() => {
    if (!admin) return;
    let timer = window.setTimeout(() => {
      void handleAdminLogout(true);
    }, ADMIN_IDLE_TIMEOUT_MS);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void handleAdminLogout(true);
      }, ADMIN_IDLE_TIMEOUT_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'touchstart'] as const;
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [admin, handleAdminLogout]);

  const handleAuthenticated = useCallback(
    (authedStudent: Student, verificationLink?: string) => {
      setStudent(authedStudent);
      if (verificationLink) {
        setPendingVerifyLink(verificationLink);
        setToast('Account created. A verification link has been sent to your email.');
      }
      navigate({ name: 'home' }, true);
    },
    [navigate]
  );

  const handleLecturerAuthenticated = useCallback(
    (authedLecturer: Lecturer) => {
      setLecturer(authedLecturer);
      navigate({ name: 'lect-dashboard' }, true);
    },
    [navigate]
  );

  const handleAdminAuthenticated = useCallback(
    (authedAdmin: AdminUser) => {
      setAdmin(authedAdmin);
      refreshAdminNotifications();
      navigate({ name: 'admin-dashboard' }, true);
    },
    [navigate, refreshAdminNotifications]
  );

  const handleVerified = useCallback((updated?: Student) => {
    if (updated) {
      setStudent(updated);
      setPendingVerifyLink(null);
    } else {
      apiRequest<{ student: Student }>('/api/auth/me')
        .then((res) => {
          setStudent(res.student);
          setPendingVerifyLink(null);
        })
        .catch(() => {
          // ignore if logged out
        });
    }
  }, []);

  const handleLecturerVerified = useCallback((updated?: Lecturer) => {
    if (updated) {
      setLecturer(updated);
    } else {
      apiRequest<{ lecturer: Lecturer }>('/lecturer/profile')
        .then((res) => {
          setLecturer(res.lecturer);
        })
        .catch(() => {
          // ignore if logged out
        });
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // clear local state regardless
    }
    setStudent(null);
    setCheckoutMaterial(null);
    setPendingVerifyLink(null);
    navigate({ name: 'login' }, true);
  }, [navigate]);

  const handleLecturerLogout = useCallback(async () => {
    try {
      await apiRequest('/lecturer/auth/logout', { method: 'POST' });
    } catch {
      // clear local state regardless
    }
    setLecturer(null);
    navigate({ name: 'lect-login' }, true);
  }, [navigate]);

  const handleStartCheckout = useCallback(
    (material: MaterialItem) => {
      setCheckoutMaterial(material);
      navigate({ name: 'checkout' });
    },
    [navigate]
  );

  const handleOpenVerifyLink = useCallback(
    (link: string) => {
      const parsed = new URL(link, window.location.origin);
      const token = parsed.searchParams.get('token') || '';
      navigate({ name: 'verify-email', token });
    },
    [navigate]
  );

  const handleOpenLectVerifyLink = useCallback(
    (link: string) => {
      const parsed = new URL(link, window.location.origin);
      const token = parsed.searchParams.get('token') || '';
      navigate({ name: 'lect-verify-email', token });
    },
    [navigate]
  );

  if (booting) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#F6F8F6] px-4 text-center">
        <MapolyLogo size={44} />
        <p className="text-[15px] font-medium text-[#5B6660]">Loading MAPOLY Lecture Store...</p>
      </div>
    );
  }

  // ===== ADMIN PORTAL =====
  if (isAdminRoute(route)) {
    if (!admin) {
      if (route.name === 'admin-forgot') {
        return <AdminForgotPasswordPage onGoLogin={() => navigate({ name: 'admin-login' })} />;
      }
      return (
        <>
          <AdminLoginPage
            onSuccess={handleAdminAuthenticated}
            onGoForgot={() => navigate({ name: 'admin-forgot' })}
            onGoStudentLogin={() => navigate({ name: 'login' })}
            onGoLecturerLogin={() => navigate({ name: 'lect-login' })}
          />
          {toast && <SuccessToast message={toast} onDismiss={() => setToast('')} />}
        </>
      );
    }

    return (
      <AdminLayout
        admin={admin}
        activeTab={activeAdminNavForRoute(route)}
        isProfileActive={route.name === 'admin-profile'}
        unreadCount={adminUnreadCount}
        notifications={adminNotifications}
        onNavigate={(tab) => navigate({ name: tab })}
        onOpenProfile={() => navigate({ name: 'admin-profile' })}
        onOpenWithdrawals={() => navigate({ name: 'admin-withdrawals' })}
        onMarkAllRead={handleMarkAllAdminNotificationsRead}
        onLogout={() => void handleAdminLogout(false)}
      >
        {(route.name === 'admin-dashboard' ||
          route.name === 'admin-login' ||
          route.name === 'admin-forgot') && (
          <AdminDashboardPage
            onOpenWithdrawals={() => navigate({ name: 'admin-withdrawals' })}
            onOpenAccounting={() => navigate({ name: 'admin-accounting' })}
            onOpenStudents={() => navigate({ name: 'admin-students' })}
            onOpenLecturers={() => navigate({ name: 'admin-lecturers' })}
            onOpenMaterials={() => navigate({ name: 'admin-materials' })}
            onRefreshMeta={refreshAdminNotifications}
          />
        )}

        {route.name === 'admin-students' && (
          <AdminStudentsPage
            onOpenStudent={(id) => navigate({ name: 'admin-student-detail', id })}
            onSuccessToast={(msg) => setToast(msg)}
          />
        )}

        {route.name === 'admin-student-detail' && (
          <AdminStudentDetailPage
            studentId={route.id}
            onBack={() => navigate({ name: 'admin-students' })}
            onSuccessToast={(msg) => setToast(msg)}
          />
        )}

        {route.name === 'admin-lecturers' && (
          <AdminLecturersPage
            onAddLecturer={() => navigate({ name: 'admin-lecturer-new' })}
            onOpenLecturer={(id) => navigate({ name: 'admin-lecturer-detail', id })}
          />
        )}

        {route.name === 'admin-lecturer-new' && (
          <AdminAddLecturerPage
            onBack={() => navigate({ name: 'admin-lecturers' })}
            onCreated={(id, msg) => {
              setToast(msg);
              navigate({ name: 'admin-lecturer-detail', id });
            }}
          />
        )}

        {route.name === 'admin-lecturer-detail' && (
          <AdminLecturerDetailPage
            lecturerId={route.id}
            onBack={() => navigate({ name: 'admin-lecturers' })}
            onSuccessToast={(msg) => setToast(msg)}
          />
        )}

        {route.name === 'admin-materials' && (
          <AdminMaterialsPage
            onAddMaterial={() => navigate({ name: 'admin-material-new' })}
            onEditMaterial={(id) => navigate({ name: 'admin-material-edit', id })}
            onSuccessToast={(msg) => setToast(msg)}
          />
        )}

        {route.name === 'admin-material-new' && (
          <AdminMaterialFormPage
            onBack={() => navigate({ name: 'admin-materials' })}
            onSaved={(msg) => {
              setToast(msg);
              navigate({ name: 'admin-materials' });
            }}
          />
        )}

        {route.name === 'admin-material-edit' && (
          <AdminMaterialFormPage
            materialId={route.id}
            onBack={() => navigate({ name: 'admin-materials' })}
            onSaved={(msg) => {
              setToast(msg);
              navigate({ name: 'admin-materials' });
            }}
          />
        )}

        {route.name === 'admin-withdrawals' && (
          <AdminWithdrawalsPage
            onRefreshMeta={refreshAdminNotifications}
            onSuccessToast={(msg) => setToast(msg)}
          />
        )}

        {route.name === 'admin-accounting' && (
          <AdminAccountingPage onSuccessToast={(msg) => setToast(msg)} />
        )}

        {route.name === 'admin-settings' && (
          <AdminSettingsPage onSuccessToast={(msg) => setToast(msg)} />
        )}

        {route.name === 'admin-profile' && (
          <AdminProfilePage
            admin={admin}
            onUpdated={(updated) => setAdmin(updated)}
            onLogout={() => void handleAdminLogout(false)}
            onSuccessToast={(msg) => setToast(msg)}
          />
        )}

        {toast && <SuccessToast message={toast} onDismiss={() => setToast('')} />}
      </AdminLayout>
    );
  }

  // ===== LECTURER PORTAL =====
  if (isLecturerRoute(route)) {
    if (route.name === 'lect-set-password') {
      return (
        <LecturerSetPasswordPage
          token={route.token}
          onGoLogin={() => navigate({ name: 'lect-login' })}
        />
      );
    }

    if (route.name === 'lect-verify-email') {
      return (
        <LecturerVerifyEmailPage
          token={route.token}
          isLoggedIn={Boolean(lecturer)}
          onVerified={handleLecturerVerified}
          onContinue={() =>
            navigate(lecturer ? { name: 'lect-profile' } : { name: 'lect-login' })
          }
        />
      );
    }

    if (!lecturer) {
      if (route.name === 'lect-forgot') {
        return <LecturerForgotPasswordPage onGoLogin={() => navigate({ name: 'lect-login' })} />;
      }
      return (
        <LecturerLoginPage
          onSuccess={handleLecturerAuthenticated}
          onGoForgot={() => navigate({ name: 'lect-forgot' })}
          onGoSetPasswordDemo={() =>
            navigate({ name: 'lect-set-password', token: 'demo_setup_2026' })
          }
          onGoStudentLogin={() => navigate({ name: 'login' })}
        />
      );
    }

    return (
      <ShellLayout
        portalLabel="Lecturer Portal"
        userName={lecturer.full_name}
        userMeta={lecturer.department_name}
        topRightBadge="Lecturer"
        navItems={LECTURER_NAV_ITEMS}
        activeTab={activeLectNavForRoute(route)}
        onNavigate={(tab) => navigate({ name: tab })}
        onLogout={handleLecturerLogout}
      >
        {lecturer.must_change_password ? (
          <ForcedLecturerPasswordChange
            lecturer={lecturer}
            onSuccess={(updated) => {
              setLecturer(updated);
              setToast('Password updated. Welcome to the Lecturer Portal.');
            }}
            onLogout={handleLecturerLogout}
          />
        ) : (
          <>
            {(route.name === 'lect-dashboard' || route.name === 'lect-login') && (
              <LecturerDashboardPage
                lecturer={lecturer}
                onWithdraw={() => navigate({ name: 'lect-withdraw' })}
                onViewTransactions={() => navigate({ name: 'lect-transactions' })}
              />
            )}

            {route.name === 'lect-materials' && (
              <LecturerMaterialsPage
                onOpenMaterial={(id) => navigate({ name: 'lect-material-detail', id })}
              />
            )}

            {route.name === 'lect-material-detail' && (
              <LecturerMaterialAccountingPage
                lecturer={lecturer}
                materialId={route.id}
                onBack={() => navigate({ name: 'lect-materials' })}
                onSuccessToast={(msg) => setToast(msg)}
              />
            )}

            {route.name === 'lect-withdraw' && (
              <LecturerWithdrawPage
                onManageBank={() => navigate({ name: 'lect-bank-account' })}
                onGoProfile={() => navigate({ name: 'lect-profile' })}
                onSuccessToast={(msg) => setToast(msg)}
              />
            )}

            {route.name === 'lect-bank-account' && (
              <LecturerBankAccountPage
                onBack={() => navigate({ name: 'lect-withdraw' })}
                onSuccessToast={(msg) => setToast(msg)}
              />
            )}

            {route.name === 'lect-transactions' && (
              <LecturerTransactionsPage
                lecturer={lecturer}
                onSuccessToast={(msg) => setToast(msg)}
              />
            )}

            {route.name === 'lect-profile' && (
              <LecturerProfilePage
                lecturer={lecturer}
                onUpdated={(updated) => setLecturer(updated)}
                onOpenVerifyLink={handleOpenLectVerifyLink}
                onLogout={handleLecturerLogout}
                onSuccessToast={(msg) => setToast(msg)}
              />
            )}
          </>
        )}

        {toast && <SuccessToast message={toast} onDismiss={() => setToast('')} />}
      </ShellLayout>
    );
  }

  // ===== STUDENT PORTAL =====
  if (route.name === 'verify-email') {
    return (
      <VerifyEmailPage
        token={route.token}
        isLoggedIn={Boolean(student)}
        onVerified={handleVerified}
        onContinue={() => navigate(student ? { name: 'profile' } : { name: 'login' })}
      />
    );
  }

  if (!student) {
    if (route.name === 'register') {
      return (
        <RegisterPage
          onSuccess={handleAuthenticated}
          onGoLogin={() => navigate({ name: 'login' })}
        />
      );
    }
    if (route.name === 'forgot') {
      return <ForgotPasswordPage onGoLogin={() => navigate({ name: 'login' })} />;
    }
    return (
      <LoginPage
        onSuccess={handleAuthenticated}
        onGoRegister={() => navigate({ name: 'register' })}
        onGoForgot={() => navigate({ name: 'forgot' })}
        onGoLecturerLogin={() => navigate({ name: 'lect-login' })}
        onGoAdminLogin={() => navigate({ name: 'admin-login' })}
      />
    );
  }

  return (
    <PortalLayout
      student={student}
      activeTab={activeNavForRoute(route)}
      onNavigate={(tab) => navigate({ name: tab })}
      onLogout={handleLogout}
    >
      {route.name === 'home' && (
        <HomePage
          student={student}
          onBrowseMaterials={() => navigate({ name: 'materials' })}
          onOpenMaterial={(id) => navigate({ name: 'material-detail', id })}
          onGoMyMaterials={() => navigate({ name: 'my-materials' })}
          onGoTransactions={() => navigate({ name: 'transactions' })}
          onOpenReceipt={(id) => navigate({ name: 'receipt', id })}
        />
      )}

      {route.name === 'materials' && (
        <MaterialsPage
          student={student}
          onOpenMaterial={(id) => navigate({ name: 'material-detail', id })}
          onStartCheckout={handleStartCheckout}
        />
      )}

      {route.name === 'material-detail' && (
        <MaterialDetailsPage
          materialId={route.id}
          onBack={() => navigate({ name: 'materials' })}
          onBuy={handleStartCheckout}
          onGoMyMaterials={() => navigate({ name: 'my-materials' })}
        />
      )}

      {route.name === 'checkout' && (
        <CheckoutPage
          material={checkoutMaterial}
          studentEmail={student.email}
          initialReference={route.reference || null}
          onBack={() => navigate({ name: 'materials' })}
          onGoMyMaterials={() => navigate({ name: 'my-materials' })}
          onOpenReceipt={(id) => navigate({ name: 'receipt', id })}
          onSuccessToast={(msg) => setToast(msg)}
        />
      )}

      {route.name === 'my-materials' && (
        <MyMaterialsPage
          onBrowseMaterials={() => navigate({ name: 'materials' })}
          onSuccessToast={(msg) => setToast(msg)}
        />
      )}

      {route.name === 'transactions' && (
        <TransactionsPage
          onBrowseMaterials={() => navigate({ name: 'materials' })}
          onOpenReceipt={(id) => navigate({ name: 'receipt', id })}
          onCheckPending={(reference) => navigate({ name: 'checkout', reference })}
        />
      )}

      {route.name === 'receipt' && (
        <ReceiptPage
          transactionId={route.id}
          onBack={() => navigate({ name: 'transactions' })}
          onSuccessToast={(msg) => setToast(msg)}
        />
      )}

      {route.name === 'profile' && (
        <ProfilePage
          student={student}
          pendingVerifyLink={pendingVerifyLink}
          onOpenVerifyLink={handleOpenVerifyLink}
          onLogout={handleLogout}
          onSuccessToast={(msg) => setToast(msg)}
        />
      )}

      {toast && <SuccessToast message={toast} onDismiss={() => setToast('')} />}
    </PortalLayout>
  );
}

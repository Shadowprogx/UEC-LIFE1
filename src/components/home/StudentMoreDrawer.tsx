import { memo, useMemo } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  ChevronRight,
  ClipboardList,
  Home,
  LogOut,
  MapPin,
  Moon,
  QrCode,
  Sun,
  Trophy,
  User,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { StudentProfile } from '../../types/student';
import type { AppView } from './types';
import { SideNavOverlayShell } from '../ui/SideNavOverlayShell';
import { PWAInstallButton } from '../ui/PWAInstallButton';

interface StudentMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: AppView;
  studentId: string;
  role: string;
  profile: StudentProfile;
  gpaValue: number;
  coursesCount: number;
  unreadCount: number;
  onNavigate: (view: AppView) => void;
  onOpenNotifications: () => void;
  onSignOut: () => void;
}

export const StudentMoreDrawer = memo(function StudentMoreDrawer({
  isOpen,
  onClose,
  activeView,
  studentId,
  role,
  profile,
  gpaValue,
  coursesCount,
  unreadCount,
  onNavigate,
  onOpenNotifications,
  onSignOut,
}: StudentMoreDrawerProps) {
  const { isDark, toggleTheme } = useTheme();

  const medallions = useMemo(
    () => ({
      gold: isDark
        ? { bg: 'rgba(245, 226, 172, 0.16)', fg: '#F5E2AC' }
        : { bg: 'rgba(227, 207, 169, 0.55)', fg: '#5C4318' },
      plum: isDark
        ? { bg: 'rgba(216, 205, 242, 0.16)', fg: '#D8CDF2' }
        : { bg: 'rgba(51, 32, 82, 0.12)', fg: '#332052' },
      teal: isDark
        ? { bg: 'rgba(71, 240, 206, 0.15)', fg: '#47F0CE' }
        : { bg: 'rgba(15, 138, 123, 0.13)', fg: '#0C6E62' },
    }),
    [isDark]
  );

  const handleSelectView = (view: AppView) => {
    onClose();
    onNavigate(view);
  };

  const navSections: Array<{
    title: string;
    items: Array<{
      view: AppView;
      label: string;
      icon: typeof Home;
      tone: 'gold' | 'plum' | 'teal';
      badge?: string;
      onClick?: () => void;
    }>;
  }> = [
    {
      title: 'Quick Jump',
      items: [
        {
          view: 'home',
          label: 'Home Dashboard',
          icon: Home,
          tone: 'plum',
        },
        {
          view: 'schedule',
          label: 'Weekly Schedule',
          icon: Calendar,
          tone: 'gold',
        },
        {
          view: 'qr',
          label: 'QR Attendance',
          icon: QrCode,
          tone: 'teal',
        },
        {
          view: 'map',
          label: '3D Campus Map',
          icon: MapPin,
          tone: 'plum',
        },
      ],
    },
    {
      title: 'Academics & Inbox',
      items: [
        {
          view: 'lectures',
          label: 'Courses & Slides',
          icon: BookOpen,
          tone: 'plum',
        },
        {
          view: 'assignments',
          label: 'Assignments',
          icon: ClipboardList,
          tone: 'gold',
        },
        {
          view: 'gpa',
          label: 'GPA Calculator',
          icon: Calculator,
          tone: 'teal',
        },
        {
          view: 'notifications',
          label: 'Gmail Announcements',
          icon: Bell,
          tone: 'gold',
          badge: unreadCount > 0 ? `${unreadCount}` : undefined,
          onClick: () => {
            onClose();
            onOpenNotifications();
          },
        },
      ],
    },
    {
      title: 'Campus Services',
      items: [
        {
          view: 'cafeteria',
          label: 'Campus Cafeteria',
          icon: UtensilsCrossed,
          tone: 'gold',
        },
        {
          view: 'padel',
          label: 'Padel Courts',
          icon: Trophy,
          tone: 'teal',
        },
        {
          view: 'campus-life',
          label: 'Campus Life & Events',
          icon: Users,
          tone: 'plum',
        },
      ],
    },
  ];

  const header = (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2.5">
        <button
          type="button"
          onClick={() => handleSelectView('profile')}
          className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
        >
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover shrink-0"
              style={{ border: '2px solid var(--border-tan)' }}
            />
          ) : (
            <div
              className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '2px solid var(--border-tan)',
                color: 'var(--text-accent)',
              }}
            >
              <User className="w-5 h-5" strokeWidth={1.9} />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)] truncate leading-snug group-hover:underline">
              {profile.name}
            </h2>
            <p className="ta-code-num text-[11px] font-sans font-bold text-[var(--text-accent)] truncate mt-0.5">
              {role || 'Student'} · {studentId} · Grp {profile.group}
            </p>
            <p className="text-[10.5px] font-sans font-medium text-[var(--text-secondary)] truncate">
              {profile.faculty || 'Computer Science & AI'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-opacity hover:opacity-85"
          style={{
            backgroundColor: 'var(--bg-subcard)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Compact Academic Snapshot */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { icon: Award, value: gpaValue.toFixed(2), label: 'CGPA' },
          { icon: Calendar, value: String(coursesCount), label: 'Courses' },
          { icon: UserCheck, value: '87.5%', label: 'Attend.' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-[12px] py-2 px-1.5 text-center"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div className="flex items-center justify-center gap-1">
                <Icon className="w-3 h-3 text-[var(--text-accent)]" />
                <span className="text-[12.5px] font-bold text-[var(--text-primary)] tabular-nums leading-none">
                  {stat.value}
                </span>
              </div>
              <p className="text-[9.5px] font-sans font-semibold text-[var(--text-secondary)] mt-1 leading-none">
                {stat.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <SideNavOverlayShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Student side navigation"
      header={header}
    >
      {navSections.map((section) => (
        <section key={section.title} className="space-y-1.5">
          <h3 className="px-2 text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
            {section.title}
          </h3>
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.view;
              const toneStyle = medallions[item.tone];
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => (item.onClick ? item.onClick() : handleSelectView(item.view))}
                  className="relative w-full px-2.5 py-2.5 rounded-[14px] flex items-center justify-between gap-2.5 text-left cursor-pointer transition-all hover:opacity-90 active:scale-[0.99]"
                  style={{
                    backgroundColor: active
                      ? isDark
                        ? 'rgba(245, 226, 172, 0.14)'
                        : 'rgba(51, 32, 82, 0.09)'
                      : 'transparent',
                    border: active
                      ? '1px solid var(--border-tan)'
                      : '1px solid transparent',
                  }}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full"
                      style={{ backgroundColor: 'var(--text-accent)' }}
                    />
                  )}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: toneStyle.bg,
                        color: toneStyle.fg,
                      }}
                    >
                      <Icon className="w-[17px] h-[17px]" />
                    </span>
                    <p className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] truncate leading-tight">
                      {item.label}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.badge && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[9.5px] font-sans font-extrabold whitespace-nowrap tabular-nums"
                        style={{
                          backgroundColor: 'var(--pill-active-bg)',
                          color: 'var(--pill-active-text)',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-secondary)] opacity-70" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {/* Preferences & Account */}
      <section className="space-y-1.5 pb-3">
        <h3 className="px-2 text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
          Preferences &amp; Account
        </h3>
        <div
          className="rounded-[16px] overflow-hidden divide-y"
          style={{
            backgroundColor: 'var(--bg-subcard)',
            border: '1px solid var(--border-color)',
          }}
        >
          <PWAInstallButton variant="row" />

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-opacity hover:opacity-85"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: medallions.gold.bg,
                  color: medallions.gold.fg,
                }}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </span>
              <span className="text-[12.5px] font-sans font-bold text-[var(--text-primary)] whitespace-nowrap">
                Appearance
              </span>
            </div>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10.5px] font-sans font-bold whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-accent)',
                border: '1px solid var(--border-color)',
              }}
            >
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer transition-opacity hover:opacity-85"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger-text)',
                }}
              >
                <LogOut className="w-4 h-4" />
              </span>
              <span className="text-[12.5px] font-sans font-bold text-[var(--status-danger-text)] whitespace-nowrap">
                Sign Out
              </span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-secondary)] opacity-70" />
          </button>
        </div>
      </section>
    </SideNavOverlayShell>
  );
});

import { memo, useMemo } from 'react';
import {
  CalendarDays,
  ChevronRight,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Mail,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { FACULTY_GROUPS, FacultyGroupCode } from '../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';
import type { FacultyTab } from './FacultyBottomNav';
import { AppSelect } from '../ui/AppSelect';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { SideNavOverlayShell } from '../ui/SideNavOverlayShell';

interface FacultyMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: FacultyTab;
  member: FacultyMemberProfile;
  availableMembers: FacultyMemberProfile[];
  selectedGroup: FacultyGroupCode;
  pendingSubmissionsCount: number;
  onSwitchMember: (member: FacultyMemberProfile) => void;
  onSelectGroup: (group: FacultyGroupCode) => void;
  onNavigate: (tab: FacultyTab) => void;
  onSignOut: () => void;
}

export const FacultyMoreDrawer = memo(function FacultyMoreDrawer({
  isOpen,
  onClose,
  activeTab,
  member,
  availableMembers,
  selectedGroup,
  pendingSubmissionsCount,
  onSwitchMember,
  onSelectGroup,
  onNavigate,
  onSignOut,
}: FacultyMoreDrawerProps) {
  const { isDark, toggleTheme } = useTheme();
  const isDoctor = member.role === 'Doctor';

  const memberOptions = useMemo(
    () =>
      availableMembers.map((m) => ({
        value: m.id,
        label: `${m.name} (${m.courseCode} — ${m.id})`,
      })),
    [availableMembers]
  );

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

  const handleSelect = (tab: FacultyTab) => {
    onClose();
    onNavigate(tab);
  };

  const navItems: Array<{
    tab: FacultyTab;
    label: string;
    icon: typeof LayoutDashboard;
    tone: 'gold' | 'plum' | 'teal';
    badge?: string;
  }> = [
    {
      tab: 'overview',
      label: 'Portal Overview',
      icon: LayoutDashboard,
      tone: 'plum',
    },
    {
      tab: 'sessions',
      label: isDoctor ? '14 Course Lectures' : '14 Course Sections',
      icon: CalendarDays,
      tone: 'gold',
    },
    {
      tab: 'grades',
      label: isDoctor ? 'Course Gradebook' : 'Labs & Grading',
      icon: FileSpreadsheet,
      tone: 'teal',
      badge:
        pendingSubmissionsCount > 0 ? `${pendingSubmissionsCount}` : undefined,
    },
    {
      tab: 'messages',
      label: 'Gmail Broadcast',
      icon: Mail,
      tone: 'plum',
    },
  ];

  const header = (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-12 h-12 rounded-[14px] overflow-hidden shrink-0"
            style={{ border: '1.5px solid var(--border-tan)' }}
          >
            <img
              src={member.courseImage}
              alt={member.courseTitle}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-[14.5px] font-serif font-bold text-[var(--text-primary)] truncate leading-snug">
              {member.name}
            </h2>
            <p className="ta-code-num text-[11px] font-sans font-bold text-[var(--text-accent)] truncate mt-0.5">
              {member.courseCode} · {member.id}
            </p>
            <p className="text-[10.5px] font-sans font-medium text-[var(--text-secondary)] truncate">
              {member.office}
            </p>
          </div>
        </div>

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

      <AppSelect
        id="faculty-drawer-switcher"
        ariaLabel={`Switch ${member.role} account`}
        value={member.id}
        options={memberOptions}
        onChange={(nextId) => {
          const found = availableMembers.find((m) => m.id === nextId);
          if (found) onSwitchMember(found);
        }}
      />
    </div>
  );

  return (
    <SideNavOverlayShell
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel={`${member.role} side navigation`}
      header={header}
    >
      {/* Navigation Links */}
      <section className="space-y-1.5">
        <h3 className="px-2 text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
          Quick Jump
        </h3>
        <div className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.tab;
            const toneStyle = medallions[item.tone];
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => handleSelect(item.tab)}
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

      {/* Active Group Switcher */}
      <section className="space-y-1.5">
        <div className="px-2 flex items-center justify-between">
          <h3 className="text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
            Active Group
          </h3>
          <span className="text-[10.5px] font-sans font-bold text-[var(--text-accent)]">
            Group {selectedGroup}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 px-1">
          {FACULTY_GROUPS.map((grp) => {
            const active = selectedGroup === grp;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  onSelectGroup(grp);
                  onClose();
                  onNavigate('sessions');
                }}
                className="h-[34px] rounded-[11px] text-[11.5px] font-sans font-bold cursor-pointer transition-all whitespace-nowrap"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--pill-active-bg)',
                        color: 'var(--pill-active-text)',
                      }
                    : {
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                      }
                }
              >
                Group {grp}
              </button>
            );
          })}
        </div>
      </section>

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

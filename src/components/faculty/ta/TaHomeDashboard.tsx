import { memo, useMemo } from 'react';
import {
  ArrowLeftRight,
  Bell,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Moon,
  QrCode,
  Sun,
  Users,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import {
  AssignmentItem,
  OutlookMessage,
  ScheduleSession,
} from '../../../data/campusData';
import { CURRENT_SEMESTER_WEEK } from '../../../data/courseSessionsData';
import {
  FACULTY_GROUPS,
  FACULTY_STUDENTS_BY_GROUP,
  FacultyGroupCode,
} from '../../../data/facultyGroupsData';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import type { TaMainTab } from './TaBottomNav';

interface TaHomeDashboardProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  schedulesByGroup: Record<FacultyGroupCode, ScheduleSession[]>;
  studentAssignments: AssignmentItem[];
  outlookMessages: OutlookMessage[];
  pendingOfficeHoursCount: number;
  onNavigate: (tab: TaMainTab) => void;
  onOpenSectionForGroup: (group: FacultyGroupCode, sessionNumber?: number) => void;
  onSwitchCourseAccount?: () => void;
}

export const TaHomeDashboard = memo(function TaHomeDashboard({
  member,
  selectedGroup,
  schedulesByGroup,
  outlookMessages,
  pendingOfficeHoursCount,
  onNavigate,
  onOpenSectionForGroup,
  onSwitchCourseAccount,
}: TaHomeDashboardProps) {
  const { isDark, toggleTheme } = useTheme();
  const isDoctor = member.role === 'Doctor';
  const sessionSingular = isDoctor ? 'Lecture' : 'Section';
  const sessionPlural = isDoctor ? 'Lectures' : 'Sections';

  const activeGroupSession = useMemo(() => {
    const list = schedulesByGroup[selectedGroup] || [];
    const roleMatch = list.find((s) =>
      isDoctor
        ? s.code === member.courseCode && s.type === 'Lecture'
        : s.code === member.courseCode &&
          (s.type === 'Lab' || s.type === 'Tutorial' || s.type === 'Practical')
    );
    if (roleMatch) return roleMatch;
    return list.find((s) => s.code === member.courseCode) || null;
  }, [schedulesByGroup, selectedGroup, member.courseCode, isDoctor]);

  const assignedGroups = isDoctor
    ? FACULTY_GROUPS
    : (member.assignedGroups ?? FACULTY_GROUPS.slice(0, 3));

  const unreadMessagesCount = useMemo(
    () => outlookMessages.filter((m) => m.unread).length,
    [outlookMessages]
  );

  const activeGroupStudentCount = FACULTY_STUDENTS_BY_GROUP[selectedGroup]?.length ?? 12;

  const workspaceTiles = [
    {
      title: sessionPlural,
      icon: CalendarDays,
      onClick: () => onNavigate('sections'),
      badgeCount: 0,
    },
    {
      title: 'Students',
      icon: Users,
      onClick: () => onNavigate('students'),
      badgeCount: 0,
    },
    {
      title: 'Assignments',
      icon: ClipboardList,
      onClick: () => onNavigate('assignments'),
      badgeCount: 0,
    },
    {
      title: 'Inbox & Q&A',
      icon: Mail,
      onClick: () => onNavigate('messages'),
      badgeCount: unreadMessagesCount + pendingOfficeHoursCount,
    },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden font-sans">
      {/* Enterprise Deep-Navy Header with Feathered Course Photo Background */}
      <header
        className="relative overflow-hidden shrink-0 px-4 pt-2.5 pb-3 text-white"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, #0D1635 0%, #091026 100%)'
            : 'linear-gradient(180deg, #101C42 0%, #0B1430 100%)',
          borderBottom: '1px solid rgba(148, 163, 184, 0.18)',
        }}
      >
        {/* Course Image Layer (No Nested GPU Mask Passes, Swaps Dynamically with Active Course) */}
        {member.courseImage && (
          <div
            key={member.courseCode}
            aria-hidden="true"
            className="uec-course-hero-fade absolute inset-0 pointer-events-none select-none"
          >
            <img
              src={member.courseImage}
              alt=""
              loading="eager"
              decoding="async"
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>
        )}

        {/* Precision Edge & Contrast Scrims for Crisp Typography & Controls */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(100deg, rgba(10, 17, 42, 0.90) 0%, rgba(12, 21, 50, 0.58) 54%, rgba(10, 17, 42, 0.78) 100%)'
              : 'linear-gradient(100deg, rgba(14, 24, 58, 0.88) 0%, rgba(16, 28, 66, 0.52) 54%, rgba(12, 22, 52, 0.74) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(13, 22, 53, 0.55) 0%, rgba(13, 22, 53, 0.08) 42%, rgba(9, 16, 38, 0.78) 100%)'
              : 'linear-gradient(180deg, rgba(16, 28, 66, 0.52) 0%, rgba(16, 28, 66, 0.08) 42%, rgba(11, 20, 48, 0.76) 100%)',
          }}
        />

        {/* Row 1: Brand Logo & Aligned Utility Controls */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <img
            src="/assets/aistudio/uec_logo_official_d32b3238.png"
            alt="University of East Capital"
            loading="eager"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            className="h-[23px] w-auto object-contain shrink-0"
          />

          <div className="flex items-center gap-1.5 shrink-0">
            {!isDoctor && member.secondaryCourse && onSwitchCourseAccount && (
              <button
                type="button"
                onClick={onSwitchCourseAccount}
                aria-label={`Switch to ${member.secondaryCourse.courseCode}`}
                title={`Switch to ${member.secondaryCourse.courseCode}`}
                className="h-[31px] px-2.5 rounded-[9px] inline-flex items-center gap-1.5 cursor-pointer transition-colors hover:bg-white/[0.14] active:scale-[0.97]"
                style={{
                  backgroundColor: 'rgba(11, 18, 44, 0.62)',
                  border: '1px solid rgba(147, 197, 253, 0.36)',
                }}
              >
                <ArrowLeftRight
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--ta-accent-bright)' }}
                  strokeWidth={1.9}
                />
                <span className="ta-code-num text-[11px] font-semibold text-slate-100 whitespace-nowrap">
                  {member.secondaryCourse.courseCode}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('messages')}
              aria-label="Open Student Gmail"
              className="relative w-[31px] h-[31px] rounded-[9px] flex items-center justify-center cursor-pointer text-slate-100 transition-colors hover:bg-white/[0.14] active:scale-[0.97]"
              style={{
                backgroundColor: 'rgba(11, 18, 44, 0.56)',
                border: '1px solid rgba(226, 232, 240, 0.22)',
              }}
            >
              <Bell className="w-[15px] h-[15px]" strokeWidth={1.8} />
              {unreadMessagesCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums"
                  style={{
                    backgroundColor: 'var(--ta-badge-bg)',
                    color: 'var(--ta-badge-text)',
                  }}
                >
                  {unreadMessagesCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-[31px] h-[31px] rounded-[9px] flex items-center justify-center cursor-pointer text-slate-100 transition-colors hover:bg-white/[0.14] active:scale-[0.97]"
              style={{
                backgroundColor: 'rgba(11, 18, 44, 0.56)',
                border: '1px solid rgba(226, 232, 240, 0.22)',
              }}
            >
              {isDark ? (
                <Sun className="w-[15px] h-[15px]" style={{ color: 'var(--ta-accent-bright)' }} strokeWidth={1.8} />
              ) : (
                <Moon className="w-[15px] h-[15px]" style={{ color: 'var(--ta-accent-bright)' }} strokeWidth={1.8} />
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Instructor Identity & Course Context (Cleanly Separated) */}
        <div
          className="relative z-10 mt-2.5 pt-2 flex items-center justify-between gap-2.5"
          style={{ borderTop: '1px solid rgba(226, 232, 240, 0.16)' }}
        >
          <div className="min-w-0 flex-1">
            <h1
              className="text-[17.5px] font-sans font-semibold tracking-[-0.02em] text-white leading-tight truncate"
              style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.60)' }}
            >
              {member.name}
            </h1>
            <div className="mt-1 flex items-center gap-1.5 min-w-0">
              <span
                className="ta-code-num px-1.5 py-[1px] rounded-[5px] text-[10px] font-semibold shrink-0"
                style={{
                  backgroundColor: 'rgba(37, 99, 235, 0.34)',
                  border: '1px solid rgba(147, 197, 253, 0.32)',
                  color: '#DBEAFE',
                }}
              >
                {member.courseCode}
              </span>
              <span
                className="text-[11.5px] font-medium text-slate-100/95 truncate"
                style={{ textShadow: '0 1px 4px rgba(0, 0, 0, 0.55)' }}
              >
                {member.courseTitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('more')}
            aria-label="Open side navigation menu"
            className="shrink-0 px-2.5 py-1 rounded-[9px] text-right cursor-pointer transition-colors hover:bg-white/[0.12]"
            style={{
              backgroundColor: 'rgba(11, 18, 44, 0.62)',
              border: '1px solid rgba(226, 232, 240, 0.22)',
            }}
          >
            <p className="ta-code-num text-[10.5px] font-semibold text-white leading-tight whitespace-nowrap">
              Group {selectedGroup}
            </p>
            <p className="ta-code-num text-[9.5px] font-medium text-slate-300 leading-tight whitespace-nowrap mt-0.5">
              {member.id}
            </p>
          </button>
        </div>
      </header>

      {/* Main Content Body: Fits Cleanly in 1 Mobile Viewport Without Scrolling */}
      <div className="flex-1 min-h-0 px-4 pt-2.5 pb-[72px] flex flex-col justify-between gap-2 overflow-hidden">
        {/* Zone 1: Current Section — Elevated Focus Card */}
        <section className="space-y-1.5 shrink-0">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[var(--text-secondary)]">
              Current {sessionSingular}
            </h2>
            <span className="text-[10.5px] font-medium text-[var(--text-secondary)] tabular-nums">
              Week {CURRENT_SEMESTER_WEEK} of 14
            </span>
          </div>

          <div
            className="relative overflow-hidden rounded-[15px] p-3"
            style={{
              background: isDark
                ? 'linear-gradient(180deg, #142147 0%, #101A38 100%)'
                : 'linear-gradient(180deg, #132148 0%, #0E1836 100%)',
              border: '1px solid rgba(148, 163, 184, 0.16)',
              boxShadow: isDark
                ? '0 6px 18px rgba(2, 6, 20, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.06)'
                : '0 6px 16px rgba(15, 23, 42, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
            }}
          >
            {/* Precision Left Accent Rule */}
            <span
              aria-hidden="true"
              className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full"
              style={{ backgroundColor: 'var(--ta-accent-solid)' }}
            />

            <div className="pl-2 flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <p
                  className="ta-code-num text-[10.5px] font-semibold tracking-[0.04em] uppercase leading-tight"
                  style={{ color: 'var(--ta-accent-bright)' }}
                >
                  {member.courseCode} · Group {selectedGroup}
                </p>
                <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-white leading-tight mt-0.5">
                  {sessionSingular} {CURRENT_SEMESTER_WEEK}
                </h3>
              </div>

              <div
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[7px] shrink-0"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(148, 163, 184, 0.16)',
                }}
              >
                <Users className="w-3.5 h-3.5 text-slate-300" strokeWidth={1.8} />
                <span className="text-[11px] font-semibold text-slate-100 tabular-nums">
                  {activeGroupStudentCount}
                </span>
              </div>
            </div>

            {activeGroupSession && (
              <div className="pl-2 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] font-medium text-slate-300">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.8} />
                  {activeGroupSession.startTime} – {activeGroupSession.endTime}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.8} />
                  {activeGroupSession.location}
                </span>
              </div>
            )}

            <div className="pl-2 mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenSectionForGroup(selectedGroup, CURRENT_SEMESTER_WEEK)}
                className="flex-1 h-[36px] px-3 rounded-[9px] inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold cursor-pointer active:scale-[0.98] transition-all whitespace-nowrap"
                style={{
                  background: 'var(--ta-cta-gradient)',
                  color: 'var(--ta-cta-ink)',
                  boxShadow: '0 2px 8px var(--ta-accent-glow), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                }}
              >
                <QrCode className="w-[14px] h-[14px] shrink-0" strokeWidth={1.9} />
                Open {sessionSingular} {CURRENT_SEMESTER_WEEK}
              </button>

              <button
                type="button"
                onClick={() => onOpenSectionForGroup(selectedGroup)}
                className="h-[36px] px-3 rounded-[9px] text-[12px] font-medium text-slate-200 hover:bg-white/[0.10] cursor-pointer transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                }}
              >
                All 14
              </button>
            </div>
          </div>
        </section>

        {/* Zone 2: Workspace — Clean Matte 2×2 Utility Cards */}
        <section className="space-y-1.5 shrink-0">
          <h2 className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[var(--text-secondary)] px-0.5">
            Workspace
          </h2>

          <div className="grid grid-cols-2 gap-2">
            {workspaceTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.title}
                  type="button"
                  onClick={tile.onClick}
                  className="ta-soft-card rounded-[13px] px-3 py-2.5 text-left flex flex-col justify-between gap-2 cursor-pointer active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--ta-accent-soft)',
                        color: 'var(--ta-accent-ink)',
                        border: '1px solid var(--ta-accent-soft-border)',
                      }}
                    >
                      <Icon className="w-[16px] h-[16px]" strokeWidth={1.8} />
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      {tile.badgeCount > 0 && (
                        <span
                          className="min-w-[17px] h-[17px] px-1 rounded-full text-[9.5px] font-bold flex items-center justify-center tabular-nums"
                          style={{
                            backgroundColor: 'var(--ta-badge-bg)',
                            color: 'var(--ta-badge-text)',
                          }}
                        >
                          {tile.badgeCount}
                        </span>
                      )}
                      <ChevronRight
                        className="w-3.5 h-3.5 text-[var(--text-secondary)] opacity-50 shrink-0"
                        strokeWidth={1.8}
                      />
                    </div>
                  </div>

                  <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] leading-tight truncate">
                    {tile.title}
                  </h3>
                </button>
              );
            })}
          </div>
        </section>

        {/* Zone 3: My Groups — Distinct Recessed Segmented Selector Tray */}
        <section className="space-y-1.5 shrink-0">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[var(--text-secondary)]">
              My Groups ({assignedGroups.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('sections')}
              className="text-[11px] font-semibold cursor-pointer hover:opacity-80 text-[var(--text-accent)] transition-opacity"
            >
              All {sessionPlural}
            </button>
          </div>

          <div
            className="rounded-[13px] p-1"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div
              className={
                assignedGroups.length > 3
                  ? 'flex gap-1 overflow-x-auto no-scrollbar snap-x snap-mandatory'
                  : 'grid grid-cols-3 gap-1'
              }
            >
              {assignedGroups.map((grp) => {
                const count = FACULTY_STUDENTS_BY_GROUP[grp]?.length ?? 0;
                const isSelected = grp === selectedGroup;
                return (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => onOpenSectionForGroup(grp)}
                    className={`relative rounded-[9px] py-2 px-1.5 flex flex-col items-center justify-center text-center gap-0.5 cursor-pointer transition-all active:scale-[0.98] ${
                      assignedGroups.length > 3
                        ? 'w-[calc((100%-8px)/3)] shrink-0 snap-start'
                        : ''
                    }`}
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-card)' : 'transparent',
                      border: isSelected
                        ? '1px solid var(--ta-accent-border)'
                        : '1px solid transparent',
                      boxShadow: isSelected ? 'var(--shadow-card)' : 'none',
                    }}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 inset-x-4 h-[2px] rounded-b-full"
                        style={{ backgroundColor: 'var(--ta-accent-solid)' }}
                      />
                    )}
                    <span
                      className="text-[9.5px] font-medium leading-none"
                      style={{
                        color: isSelected ? 'var(--ta-accent-ink)' : 'var(--text-secondary)',
                      }}
                    >
                      Group
                    </span>
                    <span className="text-[15.5px] font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-tight tabular-nums">
                      {grp}
                    </span>
                    <span className="text-[10px] font-medium text-[var(--text-secondary)] tabular-nums leading-none">
                      {count} Students
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
});

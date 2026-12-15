import { memo, useMemo } from 'react';
import {
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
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
import type { TaMainTab } from '../ta/TaBottomNav';

interface DoctorHomeDashboardProps {
  member: FacultyMemberProfile;
  selectedGroup: FacultyGroupCode;
  onSelectGroup: (group: FacultyGroupCode) => void;
  schedulesByGroup: Record<FacultyGroupCode, ScheduleSession[]>;
  studentAssignments: AssignmentItem[];
  outlookMessages: OutlookMessage[];
  pendingOfficeHoursCount: number;
  onNavigate: (tab: TaMainTab) => void;
  onOpenLectureForGroup: (group: FacultyGroupCode, sessionNumber?: number) => void;
}

export const DoctorHomeDashboard = memo(function DoctorHomeDashboard({
  member,
  selectedGroup,
  onSelectGroup,
  schedulesByGroup,
  outlookMessages,
  pendingOfficeHoursCount,
  onNavigate,
  onOpenLectureForGroup,
}: DoctorHomeDashboardProps) {
  const { isDark, toggleTheme } = useTheme();

  const activeLectureSession = useMemo(() => {
    const list = schedulesByGroup[selectedGroup] || [];
    const lectureMatch = list.find(
      (s) => s.code === member.courseCode && s.type === 'Lecture'
    );
    if (lectureMatch) return lectureMatch;
    return list.find((s) => s.code === member.courseCode) || null;
  }, [schedulesByGroup, selectedGroup, member.courseCode]);

  const unreadMessagesCount = useMemo(
    () => outlookMessages.filter((m) => m.unread).length,
    [outlookMessages]
  );

  const activeGroupStudentCount = FACULTY_STUDENTS_BY_GROUP[selectedGroup]?.length ?? 12;
  const totalStudentsCount = useMemo(
    () =>
      FACULTY_GROUPS.reduce(
        (sum, grp) => sum + (FACULTY_STUDENTS_BY_GROUP[grp]?.length ?? 0),
        0
      ),
    []
  );

  const goldFoil = isDark ? '#E5C16C' : '#B58931';

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Stately Academic Senate Crest Header */}
      <header className="px-4 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onNavigate('more')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <div
              className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
              style={{
                background: isDark
                  ? 'linear-gradient(145deg, #3D1221 0%, #240A13 100%)'
                  : 'linear-gradient(145deg, #63182D 0%, #420E1D 100%)',
                border: '1px solid rgba(229, 193, 108, 0.45)',
                boxShadow: '0 4px 12px rgba(66, 14, 29, 0.24)',
              }}
            >
              <img
                src="/assets/aistudio/IMG_357a61b9-4c94-46a2-a998-b9a5eb030ccb_41aee01e.png"
                alt="UEC"
                loading="eager"
                decoding="async"
                className="w-6 h-6 object-contain shrink-0"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Award className="w-3 h-3 shrink-0" style={{ color: goldFoil }} />
                <span
                  className="text-[9.5px] font-sans font-extrabold tracking-[0.14em] uppercase truncate"
                  style={{ color: goldFoil }}
                >
                  Faculty Senate
                </span>
              </div>
              <p className="ta-code-num text-[11px] font-sans font-extrabold text-[var(--text-primary)] leading-tight truncate mt-0.5">
                {member.courseCode} · {member.id}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              aria-label="Open Student Gmail"
              className="relative w-9 h-9 rounded-[11px] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <Bell className="w-[16px] h-[16px]" strokeWidth={2} />
              {unreadMessagesCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center tabular-nums"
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
              className="w-9 h-9 rounded-[11px] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: goldFoil,
                boxShadow: 'var(--shadow-card)',
              }}
            >
              {isDark ? <Sun className="w-[16px] h-[16px]" /> : <Moon className="w-[16px] h-[16px]" />}
            </button>
          </div>
        </div>

        {/* Engraved Doctoral Serif Masthead */}
        <div className="mt-2.5 flex items-end justify-between gap-2 pb-2" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <div className="min-w-0">
            <h1 className="text-[21px] font-serif font-bold tracking-tight text-[var(--text-primary)] leading-tight truncate">
              {member.name}
            </h1>
            <p className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)] truncate mt-0.5">
              {member.courseTitle}
            </p>
          </div>
          <span
            className="shrink-0 px-2.5 py-1 rounded-[8px] text-[10px] font-sans font-extrabold tracking-wider tabular-nums"
            style={{
              backgroundColor: 'var(--ta-accent-soft)',
              border: '1px solid var(--ta-accent-soft-border)',
              color: 'var(--text-accent)',
            }}
          >
            W{CURRENT_SEMESTER_WEEK}/14
          </span>
        </div>
      </header>

      {/* Main Single-Screen Prestige Body */}
      <div className="flex-1 min-h-0 px-4 pt-1.5 pb-[86px] flex flex-col justify-between gap-2.5">
        {/* Zone 1: Imperial Academic Burgundy Lecture Stage Card */}
        <section
          className="relative overflow-hidden rounded-[20px] p-3.5 shrink-0"
          style={{
            background: isDark
              ? 'linear-gradient(140deg, #561629 0%, #370C19 56%, #21070F 100%)'
              : 'linear-gradient(140deg, #64192E 0%, #481121 58%, #310A16 100%)',
            border: '1px solid rgba(229, 193, 108, 0.36)',
            boxShadow: isDark
              ? '0 16px 34px rgba(8, 2, 5, 0.62), inset 0 1px 0 rgba(246, 220, 155, 0.16)'
              : '0 14px 30px rgba(64, 15, 30, 0.28), inset 0 1px 0 rgba(246, 220, 155, 0.22)',
          }}
        >
          {/* Subtle Imperial Gold Ambient Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full opacity-20 blur-md"
            style={{
              background: 'radial-gradient(circle, #E5C16C 0%, transparent 72%)',
            }}
          />

          {/* Engraved Antique Gold Vertical Crest Pillar */}
          <span
            aria-hidden="true"
            className="absolute left-0 top-3.5 bottom-3.5 w-[3.5px] rounded-r-full"
            style={{
              background: 'linear-gradient(180deg, #F8E2A8 0%, #DFB75E 52%, #B5872E 100%)',
              boxShadow: '0 0 12px rgba(229, 193, 108, 0.45)',
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-3 pl-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[10px] font-sans font-extrabold tracking-[0.12em] uppercase"
                  style={{ color: '#F2D283' }}
                >
                  Lecture {CURRENT_SEMESTER_WEEK}
                </span>
                <span className="text-[10px] text-white/35">·</span>
                <span className="text-[10px] font-sans font-bold text-white/90">
                  Group {selectedGroup}
                </span>
              </div>

              <h2 className="text-[15.5px] font-serif font-bold text-[#FFF9F0] leading-snug truncate">
                {member.courseTitle}
              </h2>

              {activeLectureSession && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-sans text-[#EFE2D5]/85">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" style={{ color: '#E5C16C' }} />
                    {activeLectureSession.startTime}
                  </span>
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" style={{ color: '#E5C16C' }} />
                    {activeLectureSession.location}
                  </span>
                </div>
              )}
            </div>

            {/* Double-Framed Gold-Trimmed Course Medallion */}
            <div
              className="w-[60px] h-[60px] rounded-[13px] overflow-hidden shrink-0"
              style={{
                border: '1.5px solid rgba(229, 193, 108, 0.50)',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
              }}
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
          </div>

          <div className="relative z-10 flex items-center gap-2 mt-3 pl-2.5">
            <button
              type="button"
              onClick={() => onOpenLectureForGroup(selectedGroup, CURRENT_SEMESTER_WEEK)}
              className="ta-cta-shine flex-1 h-9 px-3 rounded-[10px] inline-flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-extrabold cursor-pointer active:scale-[0.97] transition-transform whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #F8E2A8 0%, #E5C16C 52%, #C99B3E 100%)',
                color: '#260B14',
                boxShadow: '0 6px 18px rgba(229, 193, 108, 0.28)',
              }}
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              Open Lecture {CURRENT_SEMESTER_WEEK}
            </button>

            <button
              type="button"
              onClick={() => onOpenLectureForGroup(selectedGroup)}
              className="h-9 px-3.5 rounded-[10px] text-[11.5px] font-sans font-bold text-[#FAF3E3] bg-white/10 hover:bg-white/16 border border-[#E5C16C]/30 cursor-pointer whitespace-nowrap"
            >
              All 14
            </button>
          </div>
        </section>

        {/* Zone 2: Architectural Chamfered Group Selector Strip (A1–C3) */}
        <section className="shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {FACULTY_GROUPS.map((grp) => {
              const active = grp === selectedGroup;
              return (
                <button
                  key={grp}
                  type="button"
                  onClick={() => onSelectGroup(grp)}
                  className="h-8 px-3 rounded-[10px] text-[11.5px] font-sans font-extrabold shrink-0 cursor-pointer transition-all active:scale-95 tabular-nums"
                  style={{
                    background: active ? 'var(--ta-cta-gradient)' : 'var(--bg-card)',
                    color: active ? 'var(--ta-cta-ink)' : 'var(--text-primary)',
                    border: active
                      ? '1px solid rgba(229, 193, 108, 0.45)'
                      : '1px solid var(--border-color)',
                    boxShadow: active ? '0 4px 12px var(--ta-accent-glow)' : 'none',
                  }}
                >
                  {grp}
                </button>
              );
            })}
          </div>
        </section>

        {/* Zone 3: Stately Academic Pillar Deck */}
        <section className="flex-1 min-h-0 flex flex-col justify-between gap-2">
          {/* Top Twin Engraved Pillar Cards */}
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => onNavigate('sections')}
              className="ta-soft-card relative overflow-hidden rounded-[18px] p-3.5 text-left flex flex-col justify-between cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-3.5 top-0 h-[2px] rounded-b-full"
                style={{
                  background: `linear-gradient(90deg, ${goldFoil}, transparent)`,
                  opacity: 0.7,
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <span
                  className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--ta-accent-soft)',
                    border: '1px solid var(--ta-accent-soft-border)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <BookOpen className="w-4 h-4" />
                </span>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-secondary)] opacity-75" />
              </div>

              <div className="mt-2">
                <p
                  className="text-[28px] font-serif font-extrabold leading-none tabular-nums"
                  style={{ color: 'var(--text-accent)' }}
                >
                  14
                </p>
                <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] mt-1">
                  Lectures
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="ta-soft-card relative overflow-hidden rounded-[18px] p-3.5 text-left flex flex-col justify-between cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-3.5 top-0 h-[2px] rounded-b-full"
                style={{
                  background: `linear-gradient(90deg, ${goldFoil}, transparent)`,
                  opacity: 0.7,
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <span
                  className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--ta-accent-soft)',
                    border: '1px solid var(--ta-accent-soft-border)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <Users className="w-4 h-4" />
                </span>
                <span
                  className="px-1.5 py-0.5 rounded-[7px] text-[9.5px] font-sans font-extrabold tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {selectedGroup} · {activeGroupStudentCount}
                </span>
              </div>

              <div className="mt-2">
                <p
                  className="text-[28px] font-serif font-extrabold leading-none tabular-nums"
                  style={{ color: 'var(--text-accent)' }}
                >
                  {totalStudentsCount}
                </p>
                <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] mt-1">
                  Students
                </p>
              </div>
            </button>
          </div>

          {/* Bottom Twin Executive Action Folios */}
          <div className="space-y-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="ta-soft-card w-full rounded-[15px] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer text-left"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--ta-accent-soft)',
                    color: 'var(--text-accent)',
                    border: '1px solid var(--ta-accent-soft-border)',
                  }}
                >
                  <ClipboardList className="w-[17px] h-[17px]" />
                </span>
                <span className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                  Assignments
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="ta-soft-card w-full rounded-[15px] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer text-left"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--ta-accent-soft)',
                    color: 'var(--text-accent)',
                    border: '1px solid var(--ta-accent-soft-border)',
                  }}
                >
                  <Mail className="w-[17px] h-[17px]" />
                </span>
                <span className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                  Student Gmail
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {unreadMessagesCount + pendingOfficeHoursCount > 0 && (
                  <span
                    className="min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-sans font-extrabold flex items-center justify-center tabular-nums"
                    style={{
                      backgroundColor: 'var(--ta-badge-bg)',
                      color: 'var(--ta-badge-text)',
                    }}
                  >
                    {unreadMessagesCount + pendingOfficeHoursCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              </div>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
});

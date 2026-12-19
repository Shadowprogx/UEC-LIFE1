import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  ChevronRight,
  FileSpreadsheet,
  GraduationCap,
  Lock,
  Sun,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  computeSemesterStats,
  computeTotalScore,
  CourseScoreBreakdown,
  GpaCourseRow,
  GRADE_POINTS,
  INITIAL_GPA_COURSES,
  LetterGrade,
  scoreToLetterGrade,
} from '../data/gpaData';
import {
  computeTerm1CourseworkScore,
  getCourseGradePolicy,
} from '../data/studentPortalServicesData';
import { CourseGradeDetailView } from './grades/CourseGradeDetailView';
import {
  LockedPortalSubView,
  MidtermResultsSubView,
} from './grades/AcademicPortalSubViews';

export type { CourseScoreBreakdown, GpaCourseRow, LetterGrade };
export {
  computeSemesterStats,
  computeTotalScore,
  GRADE_POINTS,
  INITIAL_GPA_COURSES,
  scoreToLetterGrade,
};

type GradesSubPage =
  | { type: 'overview' }
  | { type: 'course'; courseId: string }
  | { type: 'midterm-results' }
  | { type: 'final-results' }
  | { type: 'summer-results' }
  | { type: 'registration' }
  | { type: 'appeal' };

function getPerformanceColor(pct: number, isDark: boolean) {
  if (pct >= 85) {
    return isDark
      ? {
          bar: '#34D399',
          text: '#6EE7B7',
          bg: 'rgba(52, 211, 153, 0.14)',
        }
      : {
          bar: '#0F8A7B',
          text: '#0C6E62',
          bg: 'rgba(15, 138, 123, 0.12)',
        };
  }
  if (pct >= 75) {
    return isDark
      ? {
          bar: '#60A5FA',
          text: '#93C5FD',
          bg: 'rgba(96, 165, 250, 0.15)',
        }
      : {
          bar: '#2563EB',
          text: '#1D4ED8',
          bg: 'rgba(37, 99, 235, 0.11)',
        };
  }
  return isDark
    ? {
        bar: '#FBBF24',
        text: '#FDE68A',
        bg: 'rgba(251, 191, 36, 0.15)',
      }
    : {
        bar: '#D97706',
        text: '#B45309',
        bg: 'rgba(217, 119, 6, 0.12)',
      };
}

function getStandingFromPct(pct: number): string {
  if (pct >= 90) return 'Excellent';
  if (pct >= 82) return 'Very Good';
  if (pct >= 72) return 'Good Standing';
  return 'In Progress';
}

interface GpaCalculatorViewProps {
  courses: GpaCourseRow[];
  onBack: () => void;
  studentName?: string;
  studentId?: string;
  studentEmail?: string;
  studentGroup?: string;
}

export function GpaCalculatorView({
  courses,
  onBack,
  studentName = 'Shady Walid Taha Ahmed',
  studentId = '26100101',
}: GpaCalculatorViewProps) {
  const { isDark } = useTheme();
  const [subPage, setSubPage] = useState<GradesSubPage>({ type: 'overview' });

  const term1Stats = useMemo(() => {
    if (courses.length === 0) {
      return { avgCoursework: 0, avgCourseworkPct: 0, avgMidterm: 0 };
    }
    const totalCw = courses.reduce(
      (sum, c) => sum + computeTerm1CourseworkScore(c),
      0
    );
    const totalMidterm = courses.reduce((sum, c) => sum + c.scores.midterm, 0);
    const avgCoursework = totalCw / courses.length;
    const avgCourseworkPct = (avgCoursework / 60) * 100;
    const avgMidterm = totalMidterm / courses.length;
    return { avgCoursework, avgCourseworkPct, avgMidterm };
  }, [courses]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [subPage]);

  const goToOverview = () => setSubPage({ type: 'overview' });

  if (subPage.type === 'course') {
    const selectedCourse = courses.find((c) => c.id === subPage.courseId);
    if (selectedCourse) {
      return (
        <div className="uec-page-forward w-full">
          <CourseGradeDetailView
            course={selectedCourse}
            onBack={goToOverview}
          />
        </div>
      );
    }
  }

  if (subPage.type === 'midterm-results') {
    return (
      <div className="uec-page-forward w-full">
        <MidtermResultsSubView
          studentName={studentName}
          studentId={studentId}
          courses={courses}
          onBack={goToOverview}
        />
      </div>
    );
  }

  if (subPage.type === 'final-results') {
    return (
      <div className="uec-page-forward w-full">
        <LockedPortalSubView
          title="Final Results"
          statusLabel="Locked · Term 1"
          onBack={goToOverview}
        />
      </div>
    );
  }

  if (subPage.type === 'summer-results') {
    return (
      <div className="uec-page-forward w-full">
        <LockedPortalSubView
          title="Summer Results"
          statusLabel="Locked · Term 1"
          onBack={goToOverview}
        />
      </div>
    );
  }

  if (subPage.type === 'registration') {
    return (
      <div className="uec-page-forward w-full">
        <LockedPortalSubView
          title="Registration"
          statusLabel="Locked · Term 1"
          onBack={goToOverview}
        />
      </div>
    );
  }

  if (subPage.type === 'appeal') {
    return (
      <div className="uec-page-forward w-full">
        <LockedPortalSubView
          title="Submit Appeal"
          statusLabel="Appeals Closed"
          onBack={goToOverview}
        />
      </div>
    );
  }

  const redLockColor = isDark ? '#F87171' : '#DC2626';

  const portalGridCards: Array<{
    id: 'midterm-results' | 'final-results' | 'summer-results' | 'registration';
    title: string;
    icon: typeof FileSpreadsheet;
    iconColor: string;
    iconBg: string;
    iconBorder: string;
    locked?: boolean;
  }> = [
    {
      id: 'midterm-results',
      title: 'Midterm Results',
      icon: FileSpreadsheet,
      iconColor: isDark ? '#FDE68A' : '#9A6708',
      iconBg: isDark ? 'rgba(245, 196, 81, 0.15)' : 'rgba(197, 139, 23, 0.12)',
      iconBorder: isDark
        ? 'rgba(245, 196, 81, 0.30)'
        : 'rgba(197, 139, 23, 0.26)',
    },
    {
      id: 'final-results',
      title: 'Final Results',
      icon: Award,
      iconColor: isDark ? '#93C5FD' : '#1D4ED8',
      iconBg: isDark ? 'rgba(96, 165, 250, 0.14)' : 'rgba(37, 99, 235, 0.10)',
      iconBorder: isDark
        ? 'rgba(96, 165, 250, 0.28)'
        : 'rgba(37, 99, 235, 0.22)',
      locked: true,
    },
    {
      id: 'summer-results',
      title: 'Summer Results',
      icon: Sun,
      iconColor: isDark ? '#FDBA74' : '#C2410C',
      iconBg: isDark ? 'rgba(251, 146, 60, 0.15)' : 'rgba(234, 88, 12, 0.10)',
      iconBorder: isDark
        ? 'rgba(251, 146, 60, 0.28)'
        : 'rgba(234, 88, 12, 0.22)',
      locked: true,
    },
    {
      id: 'registration',
      title: 'Registration',
      icon: BookOpenCheck,
      iconColor: isDark ? '#6EE7B7' : '#0F766E',
      iconBg: isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(13, 148, 136, 0.11)',
      iconBorder: isDark
        ? 'rgba(52, 211, 153, 0.28)'
        : 'rgba(13, 148, 136, 0.22)',
      locked: true,
    },
  ];

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Bar */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-serif font-bold text-[21px] text-[var(--text-primary)] leading-tight truncate">
            Grades
          </h1>
        </div>
        <span className="text-[11.5px] font-sans font-bold text-[var(--text-accent)] shrink-0">
          Term 1 · Fall 2026
        </span>
      </div>

      <div className="px-5 space-y-5">
        {/* 1. Navy & Gold Term 1 Coursework Hero Card */}
        <section
          aria-label="Term 1 Coursework Summary"
          className="rounded-[22px] p-5 space-y-4 text-white"
          style={{
            background:
              'linear-gradient(145deg, #131E44 0%, #1D2B5E 56%, #2C215A 100%)',
            border: '1px solid rgba(245, 226, 172, 0.26)',
            boxShadow: '0 10px 26px rgba(15, 23, 56, 0.22)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p
                className="text-[11px] font-sans font-bold tracking-[0.08em] uppercase flex items-center gap-1.5"
                style={{ color: '#F5E2AC' }}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Term 1 Average</span>
              </p>
              <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="font-serif font-extrabold text-[38px] leading-none text-white">
                  {term1Stats.avgCoursework.toFixed(1)}
                </span>
                <span className="text-[14px] font-sans font-semibold text-white/70">
                  / 60
                </span>
              </div>
            </div>

            <span
              className="text-[11.5px] font-sans font-bold shrink-0 pt-0.5"
              style={{ color: '#6EE7B7' }}
            >
              {getStandingFromPct(term1Stats.avgCourseworkPct)}
            </span>
          </div>

          {/* Slim Gold Progress Rail */}
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, term1Stats.avgCourseworkPct)}%`,
                background: 'linear-gradient(90deg, #E5C169 0%, #F5E2AC 100%)',
              }}
            />
          </div>

          {/* Clean Hairline-Separated Metrics */}
          <div
            className="pt-3.5 grid grid-cols-3 tabular-nums"
            style={{ borderTop: '1px solid rgba(255, 255, 255, 0.12)' }}
          >
            <div>
              <p className="text-[10.5px] font-sans font-semibold text-white/65">
                Courses
              </p>
              <p className="text-[16px] font-sans font-extrabold text-white mt-0.5">
                {courses.length}
              </p>
            </div>
            <div
              className="pl-3.5"
              style={{ borderLeft: '1px solid rgba(255, 255, 255, 0.12)' }}
            >
              <p className="text-[10.5px] font-sans font-semibold text-white/65">
                Midterm Avg
              </p>
              <p
                className="text-[16px] font-sans font-extrabold mt-0.5"
                style={{ color: '#F5E2AC' }}
              >
                {term1Stats.avgMidterm.toFixed(1)}
                <span className="text-[11px] font-semibold text-white/60">
                  /20
                </span>
              </p>
            </div>
            <div
              className="pl-3.5"
              style={{ borderLeft: '1px solid rgba(255, 255, 255, 0.12)' }}
            >
              <p className="text-[10.5px] font-sans font-semibold text-white/65">
                Finals
              </p>
              <p className="text-[13.5px] font-sans font-bold text-[#FCA5A5] mt-1 inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-[#F87171]" />
                <span>Locked</span>
              </p>
            </div>
          </div>
        </section>

        {/* 2. Course Grades List (Each Row Opens Detailed Per-Item Page) */}
        <section aria-label="Courses" className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[11.5px] font-sans font-bold uppercase tracking-[0.07em] text-[var(--text-accent-muted)]">
              Courses
            </h2>
            <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
              Out of 60 · Term 1
            </span>
          </div>

          <div
            className="rounded-[20px] overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {courses.map((course, idx) => {
              const cwTotal = computeTerm1CourseworkScore(course);
              const cwPct = Math.min(100, Math.round((cwTotal / 60) * 100));
              const perf = getPerformanceColor(cwPct, isDark);
              const policy = getCourseGradePolicy(course.code);
              const isLast = idx === courses.length - 1;

              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() =>
                    setSubPage({ type: 'course', courseId: course.id })
                  }
                  className="w-full min-h-[78px] px-4 py-3.5 text-left transition-colors active:opacity-80 cursor-pointer block"
                  style={
                    !isLast
                      ? { borderBottom: '1px solid var(--border-color)' }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[14.5px] font-sans font-bold text-[var(--text-primary)] leading-snug truncate">
                        {course.title}
                      </h3>
                      <p className="text-[11.5px] font-sans text-[var(--text-secondary)] truncate mt-0.5 tabular-nums">
                        {course.code} · Mid {course.scores.midterm}/20
                        {policy.projectMax > 0
                          ? ` · Project /${policy.projectMax}`
                          : ` · CW /${policy.classworkMax}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right tabular-nums">
                        <p className="text-[14px] font-sans font-extrabold text-[var(--text-primary)] leading-none">
                          {cwTotal}
                          <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                            /60
                          </span>
                        </p>
                        <p
                          className="text-[10px] font-sans font-semibold mt-1"
                          style={{ color: redLockColor }}
                        >
                          Final Locked
                        </p>
                      </div>

                      <span
                        className="min-w-[44px] h-[30px] px-2 rounded-[9px] inline-flex items-center justify-center text-[11.5px] font-sans font-extrabold tabular-nums"
                        style={{
                          backgroundColor: perf.bg,
                          color: perf.text,
                        }}
                      >
                        {cwPct}%
                      </span>

                      <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
                    </div>
                  </div>

                  <div
                    className="mt-2.5 h-[3.5px] w-full rounded-full overflow-hidden"
                    style={{
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.07)'
                        : 'rgba(29, 30, 58, 0.08)',
                    }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${cwPct}%`,
                        backgroundColor: perf.bar,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Academic Portal Services */}
        <section aria-label="Academic Portal" className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[11.5px] font-sans font-bold uppercase tracking-[0.07em] text-[var(--text-accent-muted)]">
              Academic Portal
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {portalGridCards.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubPage({ type: item.id })}
                  className="min-h-[94px] rounded-[18px] p-3.5 text-left flex flex-col justify-between transition-transform active:scale-[0.98] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: item.iconBg,
                        border: `1px solid ${item.iconBorder}`,
                      }}
                    >
                      <Icon
                        className="w-[18px] h-[18px]"
                        style={{ color: item.iconColor }}
                      />
                    </span>

                    {item.locked ? (
                      <Lock
                        className="w-4 h-4 shrink-0"
                        style={{ color: redLockColor }}
                      />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                    )}
                  </div>

                  <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-snug mt-3">
                    {item.title}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Submit Appeal Row */}
          <button
            type="button"
            onClick={() => setSubPage({ type: 'appeal' })}
            className="w-full min-h-[58px] rounded-[18px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-transform active:scale-[0.99] cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-9 h-9 rounded-[11px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : 'rgba(220, 38, 38, 0.10)',
                  border: isDark
                    ? '1px solid rgba(248, 113, 113, 0.28)'
                    : '1px solid rgba(220, 38, 38, 0.22)',
                }}
              >
                <Lock
                  className="w-[17px] h-[17px]"
                  style={{ color: redLockColor }}
                />
              </span>
              <span className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                Submit Appeal
              </span>
            </div>

            <span
              className="text-[11px] font-sans font-bold uppercase tracking-[0.04em] shrink-0"
              style={{ color: redLockColor }}
            >
              Closed
            </span>
          </button>
        </section>
      </div>
    </div>
  );
}

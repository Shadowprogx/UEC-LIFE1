import { useMemo } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  FileText,
  FlaskConical,
  FolderKanban,
  Lock,
  MessageSquareQuote,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { GpaCourseRow } from '../../data/gpaData';
import {
  AssessmentCategoryGroup,
  computeTerm1CourseworkScore,
  getCourseCredits,
  getCourseDetailedAssessments,
  getPortalCourseCode,
} from '../../data/studentPortalServicesData';

interface AccentPalette {
  bar: string;
  text: string;
  softBg: string;
  border: string;
}

function getCategoryPalette(
  accent: AssessmentCategoryGroup['accent'],
  isDark: boolean
): AccentPalette {
  switch (accent) {
    case 'gold':
      return isDark
        ? {
            bar: '#F5C451',
            text: '#FDE68A',
            softBg: 'rgba(245, 196, 81, 0.14)',
            border: 'rgba(245, 196, 81, 0.28)',
          }
        : {
            bar: '#C58B17',
            text: '#92600A',
            softBg: 'rgba(197, 139, 23, 0.12)',
            border: 'rgba(197, 139, 23, 0.28)',
          };
    case 'blue':
      return isDark
        ? {
            bar: '#60A5FA',
            text: '#93C5FD',
            softBg: 'rgba(96, 165, 250, 0.14)',
            border: 'rgba(96, 165, 250, 0.28)',
          }
        : {
            bar: '#2563EB',
            text: '#1D4ED8',
            softBg: 'rgba(37, 99, 235, 0.10)',
            border: 'rgba(37, 99, 235, 0.24)',
          };
    case 'violet':
      return isDark
        ? {
            bar: '#A78BFA',
            text: '#C4B5FD',
            softBg: 'rgba(167, 139, 250, 0.14)',
            border: 'rgba(167, 139, 250, 0.28)',
          }
        : {
            bar: '#7C3AED',
            text: '#6D28D9',
            softBg: 'rgba(124, 58, 237, 0.10)',
            border: 'rgba(124, 58, 237, 0.24)',
          };
    case 'teal':
      return isDark
        ? {
            bar: '#2DD4BF',
            text: '#5EEAD4',
            softBg: 'rgba(45, 212, 191, 0.14)',
            border: 'rgba(45, 212, 191, 0.28)',
          }
        : {
            bar: '#0D9488',
            text: '#0F766E',
            softBg: 'rgba(13, 148, 136, 0.10)',
            border: 'rgba(13, 148, 136, 0.24)',
          };
  }
}

function getCategoryIcon(key: AssessmentCategoryGroup['key']) {
  switch (key) {
    case 'midterm':
      return FileText;
    case 'practical':
      return FlaskConical;
    case 'project':
      return FolderKanban;
    case 'classwork':
      return ClipboardCheck;
  }
}

function formatScoreValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

interface CourseGradeDetailViewProps {
  course: GpaCourseRow;
  onBack: () => void;
}

export function CourseGradeDetailView({
  course,
  onBack,
}: CourseGradeDetailViewProps) {
  const { isDark } = useTheme();
  const credits = getCourseCredits(course.code);
  const portalCode = getPortalCourseCode(course.code);
  const redLockColor = isDark ? '#F87171' : '#DC2626';

  const courseworkTotal = computeTerm1CourseworkScore(course);
  const courseworkPct = Math.min(100, Math.round((courseworkTotal / 60) * 100));
  const bonusScore = course.scores.bonus ?? 0;

  const categories = useMemo(
    () => getCourseDetailedAssessments(course),
    [course]
  );

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Compact Sticky Top Bar */}
      <div
        className="sticky top-0 z-20 px-5 pt-4 pb-3 flex items-center justify-between gap-2"
        style={{
          backgroundColor: isDark
            ? 'rgba(11, 16, 48, 0.96)'
            : 'rgba(239, 229, 206, 0.97)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Grades"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)] leading-none">
              {portalCode} · {credits} Cr · Term 1
            </p>
            <h1 className="font-serif font-bold text-[18px] text-[var(--text-primary)] leading-snug truncate mt-0.5">
              {course.title}
            </h1>
          </div>
        </div>

        <span
          className="px-2.5 h-[32px] rounded-[9px] inline-flex items-center justify-center text-[12px] font-sans font-extrabold tabular-nums shrink-0"
          style={{
            backgroundColor: isDark
              ? 'rgba(52, 211, 153, 0.16)'
              : 'rgba(15, 138, 123, 0.14)',
            color: isDark ? '#6EE7B7' : '#0C6E62',
          }}
        >
          {courseworkPct}%
        </span>
      </div>

      <div className="px-5 pt-4 space-y-4">
        {/* Prestigious Navy & Gold Coursework Hero */}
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
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className="text-[11px] font-sans font-bold uppercase tracking-[0.08em]"
                style={{ color: '#F5E2AC' }}
              >
                Term 1 Coursework
              </p>
              <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="font-serif font-extrabold text-[40px] leading-none text-white">
                  {formatScoreValue(courseworkTotal)}
                </span>
                <span className="text-[15px] font-sans font-semibold text-white/70">
                  / 60
                </span>
              </div>
            </div>

            <div className="text-right tabular-nums">
              <p className="text-[11px] font-sans font-semibold text-white/70">
                Final Exam
              </p>
              <div
                className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[9px] text-[11.5px] font-sans font-bold"
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.16)',
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  color: '#FCA5A5',
                }}
              >
                <Lock className="w-3 h-3 text-[#F87171]" />
                <span>40 Locked</span>
              </div>
            </div>
          </div>

          {/* Segmented 60 / 40 Visual Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <div
                className="h-2 flex-[6] rounded-full overflow-hidden"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${courseworkPct}%`,
                    background:
                      'linear-gradient(90deg, #E5C169 0%, #F5E2AC 100%)',
                  }}
                />
              </div>
              <div
                className="h-2 flex-[4] rounded-full"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.09)',
                  border: '1px dashed rgba(255, 255, 255, 0.22)',
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-sans text-white/75 tabular-nums">
              <span>Year Work + Midterm ({formatScoreValue(courseworkTotal)}/60)</span>
              <span>Final (Locked /40)</span>
            </div>
          </div>

          {/* Faculty Footer */}
          <div
            className="pt-3 flex items-center gap-2 text-[12px] font-sans text-white/80"
            style={{ borderTop: '1px solid rgba(255, 255, 255, 0.12)' }}
          >
            <UserCheck className="w-3.5 h-3.5 text-[#F5E2AC] shrink-0" />
            <span className="truncate">
              {course.doctorName}
              {course.taName ? ` · ${course.taName}` : ''}
            </span>
          </div>
        </section>

        {/* Itemized Grade Breakdown by Category */}
        <section aria-label="Itemized Grades" className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[11.5px] font-sans font-bold uppercase tracking-[0.07em] text-[var(--text-accent-muted)]">
              Detailed Marks
            </h2>
            <span className="text-[11px] font-sans font-semibold text-[var(--text-secondary)] tabular-nums">
              60 Graded · 40 Locked
            </span>
          </div>

          {categories.map((group) => {
            const palette = getCategoryPalette(group.accent, isDark);
            const Icon = getCategoryIcon(group.key);
            const groupPct = Math.min(
              100,
              Math.round((group.earned / group.max) * 100)
            );

            return (
              <div
                key={group.key}
                className="rounded-[20px] overflow-hidden"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {/* Category Header */}
                <div
                  className="px-4 py-3 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: palette.softBg,
                    borderBottom: `1px solid ${palette.border}`,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isDark
                          ? 'rgba(11, 16, 48, 0.55)'
                          : 'rgba(255, 255, 255, 0.78)',
                        border: `1px solid ${palette.border}`,
                      }}
                    >
                      <Icon
                        className="w-4 h-4"
                        style={{ color: palette.text }}
                      />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-tight truncate">
                        {group.title}
                      </h3>
                      <p className="text-[10.5px] font-sans text-[var(--text-secondary)] truncate mt-0.5">
                        {group.source}
                      </p>
                    </div>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <p
                      className="text-[14.5px] font-sans font-extrabold leading-none"
                      style={{ color: palette.text }}
                    >
                      {formatScoreValue(group.earned)}
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {' '}
                        / {group.max}
                      </span>
                    </p>
                    <p className="text-[10px] font-sans font-bold text-[var(--text-secondary)] mt-1">
                      {groupPct}%
                    </p>
                  </div>
                </div>

                {/* Individual Assessment Items */}
                <div>
                  {group.items.map((item, idx) => {
                    const itemPct = Math.min(
                      100,
                      Math.round((item.score / item.max) * 100)
                    );
                    const isLast = idx === group.items.length - 1;

                    return (
                      <div
                        key={item.id}
                        className="px-4 py-3 space-y-2"
                        style={
                          !isLast
                            ? { borderBottom: '1px solid var(--border-color)' }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)] leading-snug">
                              {item.label}
                            </p>
                            <p className="text-[11px] font-sans text-[var(--text-secondary)] mt-0.5">
                              {item.meta}
                            </p>
                          </div>

                          <div className="text-right tabular-nums shrink-0">
                            <span className="text-[13.5px] font-sans font-extrabold text-[var(--text-primary)]">
                              {formatScoreValue(item.score)}
                            </span>
                            <span className="text-[11.5px] font-sans font-semibold text-[var(--text-secondary)]">
                              {' '}
                              / {formatScoreValue(item.max)}
                            </span>
                          </div>
                        </div>

                        <div
                          className="h-1.5 w-full rounded-full overflow-hidden"
                          style={{
                            backgroundColor: isDark
                              ? 'rgba(255, 255, 255, 0.07)'
                              : 'rgba(29, 30, 58, 0.08)',
                          }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${itemPct}%`,
                              backgroundColor: palette.bar,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Bonus Row (if awarded) */}
          {bonusScore > 0 && (
            <div
              className="rounded-[18px] px-4 py-3.5 flex items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--status-bg)',
                border: '1px solid var(--status-border)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[var(--status-text)] shrink-0" />
                <span className="text-[13px] font-sans font-bold text-[var(--status-text)]">
                  Section Bonus
                </span>
              </div>
              <span className="text-[14px] font-sans font-extrabold text-[var(--status-text)] tabular-nums">
                +{formatScoreValue(bonusScore)} pts
              </span>
            </div>
          )}

          {/* LOCKED Final Exam Card (/ 40) */}
          <div
            className="rounded-[20px] p-4 flex items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: isDark
                ? '1px solid rgba(239, 68, 68, 0.28)'
                : '1px solid rgba(220, 38, 38, 0.22)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isDark
                    ? 'rgba(239, 68, 68, 0.14)'
                    : 'rgba(220, 38, 38, 0.10)',
                  border: isDark
                    ? '1px solid rgba(248, 113, 113, 0.32)'
                    : '1px solid rgba(220, 38, 38, 0.24)',
                }}
              >
                <Lock className="w-4.5 h-4.5" style={{ color: redLockColor }} />
              </span>
              <div className="min-w-0">
                <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-tight">
                  Final Exam
                </h3>
                <p
                  className="text-[11px] font-sans font-bold mt-0.5"
                  style={{ color: redLockColor }}
                >
                  Locked · Term 1
                </p>
              </div>
            </div>

            <span className="text-[13.5px] font-sans font-extrabold text-[var(--text-secondary)] tabular-nums shrink-0">
              — / 40
            </span>
          </div>
        </section>

        {/* Instructor Note */}
        {course.feedback && (
          <section
            aria-label="Instructor Feedback"
            className="rounded-[18px] p-4 space-y-2"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div className="flex items-center gap-2 text-[11px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
              <MessageSquareQuote className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              <span>Instructor Note</span>
            </div>
            <p className="text-[13px] font-sans text-[var(--text-primary)] leading-relaxed">
              {course.feedback}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Lock,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { GpaCourseRow } from '../../data/gpaData';
import {
  downloadMidtermResultsReport,
  getOfficialCourseTitle,
  getPortalCourseCode,
} from '../../data/studentPortalServicesData';

interface SubViewShellProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  children: React.ReactNode;
}

function SubViewShell({
  title,
  subtitle,
  onBack,
  children,
}: SubViewShellProps) {
  const { isDark } = useTheme();

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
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
            {subtitle && (
              <p className="text-[10.5px] font-sans font-bold uppercase tracking-[0.06em] text-[var(--text-accent-muted)] leading-none">
                {subtitle}
              </p>
            )}
            <h1 className="font-serif font-bold text-[19px] text-[var(--text-primary)] leading-snug truncate mt-0.5">
              {title}
            </h1>
          </div>
        </div>
      </div>

      <div className="px-5 pt-4 space-y-4">{children}</div>
    </div>
  );
}

function useTransientFeedback(durationMs = 2400) {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), durationMs);
    return () => window.clearTimeout(timer);
  }, [message, durationMs]);

  return { message, trigger: setMessage };
}

/* -------------------------------------------------------------------------- */
/* 1. MIDTERM RESULTS SUB-VIEW                                                */
/* -------------------------------------------------------------------------- */

interface MidtermResultsSubViewProps {
  studentName: string;
  studentId: string;
  courses: GpaCourseRow[];
  onBack: () => void;
}

export function MidtermResultsSubView({
  studentName,
  studentId,
  courses,
  onBack,
}: MidtermResultsSubViewProps) {
  const { isDark } = useTheme();
  const feedback = useTransientFeedback();

  const totalMidterm = useMemo(
    () => courses.reduce((sum, c) => sum + c.scores.midterm, 0),
    [courses]
  );
  const maxMidterm = courses.length * 20;

  const handleDownload = () => {
    downloadMidtermResultsReport(studentName, studentId, courses);
    feedback.trigger('Midterm results downloaded');
  };

  return (
    <SubViewShell title="Midterm Results" subtitle="Fall 2026" onBack={onBack}>
      {feedback.message && (
        <div
          className="rounded-[14px] px-3.5 py-2.5 flex items-center gap-2 text-[12px] font-sans font-semibold"
          style={{
            backgroundColor: 'var(--status-bg)',
            border: '1px solid var(--status-border)',
            color: 'var(--status-text)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Official Sheet Card */}
      <section
        className="rounded-[22px] p-4 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="pb-3 space-y-1"
          style={{
            borderBottom: isDark
              ? '2px solid rgba(245, 226, 172, 0.55)'
              : '2px solid #C5A059',
          }}
        >
          <h2 className="font-serif font-bold text-[19px] leading-snug text-[var(--text-primary)]">
            Midterm Results — Fall 2026 — {studentName}
          </h2>
          <p className="text-[11.5px] font-sans text-[var(--text-secondary)] tabular-nums">
            ID {studentId} · Out of 20 Marks per Course
          </p>
        </div>

        {/* Official Table */}
        <div
          className="rounded-[14px] overflow-hidden"
          style={{ border: '1px solid var(--border-color)' }}
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr
                style={{
                  backgroundColor: isDark ? '#0B1736' : '#102542',
                  color: '#FFFFFF',
                }}
              >
                <th className="py-3 px-3 text-[11.5px] font-sans font-bold">
                  Course
                </th>
                <th className="py-3 px-2 text-[11.5px] font-sans font-bold text-center">
                  Code
                </th>
                <th className="py-3 px-2 text-[11.5px] font-sans font-bold text-center">
                  Grade
                </th>
                <th className="py-3 px-2.5 text-[11.5px] font-sans font-bold text-center">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="font-sans text-[12.5px]">
              {courses.map((course, idx) => {
                const portalCode = getPortalCourseCode(course.code);
                const officialTitle = getOfficialCourseTitle(
                  course.code,
                  course.title
                );
                const isLast = idx === courses.length - 1;

                return (
                  <tr
                    key={course.id}
                    style={{
                      backgroundColor:
                        idx % 2 === 1
                          ? isDark
                            ? 'rgba(255, 255, 255, 0.025)'
                            : 'rgba(16, 37, 66, 0.025)'
                          : 'transparent',
                      borderBottom: isLast
                        ? undefined
                        : '1px solid var(--border-color)',
                    }}
                  >
                    <td className="py-3 px-3 font-medium text-[var(--text-primary)] leading-snug">
                      {officialTitle}
                    </td>
                    <td className="py-3 px-2 text-center text-[11.5px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                      {portalCode}
                    </td>
                    <td className="py-3 px-2 text-center font-extrabold text-[14px] text-[var(--text-primary)] tabular-nums">
                      {course.scores.midterm}
                    </td>
                    <td className="py-3 px-2.5 text-center text-[var(--text-secondary)]">
                      -
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary Strip */}
        <div
          className="px-3.5 py-2.5 rounded-[12px] flex items-center justify-between text-[12px] font-sans tabular-nums"
          style={{
            backgroundColor: 'var(--bg-subcard)',
            border: '1px solid var(--border-color)',
          }}
        >
          <span className="font-semibold text-[var(--text-secondary)]">
            Midterm Total
          </span>
          <span className="font-extrabold text-[var(--text-primary)]">
            {totalMidterm} / {maxMidterm}
          </span>
        </div>

        {/* Action Row */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-5 rounded-[12px] text-[12.5px] font-sans font-bold uppercase tracking-[0.04em] cursor-pointer transition-opacity active:opacity-80"
            style={{
              backgroundColor: 'transparent',
              border: '1.5px solid var(--border-tan)',
              color: 'var(--text-primary)',
            }}
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] px-5 rounded-[12px] inline-flex items-center gap-2 text-[12.5px] font-sans font-bold uppercase tracking-[0.04em] cursor-pointer transition-opacity active:opacity-85"
            style={{
              backgroundColor: isDark ? '#F5E2AC' : '#C5A059',
              color: '#141B34',
            }}
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </section>
    </SubViewShell>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. MINIMAL RED LOCK SCREEN (FINAL / SUMMER / REGISTRATION / APPEAL)        */
/* -------------------------------------------------------------------------- */

interface LockedPortalSubViewProps {
  title: string;
  statusLabel?: string;
  onBack: () => void;
}

export function LockedPortalSubView({
  title,
  statusLabel = 'Locked · Term 1',
  onBack,
}: LockedPortalSubViewProps) {
  const { isDark } = useTheme();

  return (
    <SubViewShell title={title} subtitle="Fall 2026" onBack={onBack}>
      <section
        className="mt-6 rounded-[24px] px-6 py-10 flex flex-col items-center justify-center text-center space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: isDark
            ? '1px solid rgba(239, 68, 68, 0.30)'
            : '1px solid rgba(220, 38, 38, 0.22)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="w-16 h-16 rounded-[20px] flex items-center justify-center"
          style={{
            backgroundColor: isDark
              ? 'rgba(239, 68, 68, 0.16)'
              : 'rgba(220, 38, 38, 0.11)',
            border: isDark
              ? '1px solid rgba(248, 113, 113, 0.42)'
              : '1px solid rgba(220, 38, 38, 0.30)',
          }}
        >
          <Lock
            className="w-8 h-8"
            style={{ color: isDark ? '#F87171' : '#DC2626' }}
          />
        </div>

        <div className="space-y-1">
          <h2 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
            {title}
          </h2>
          <p
            className="text-[12.5px] font-sans font-bold uppercase tracking-[0.06em]"
            style={{ color: isDark ? '#F87171' : '#DC2626' }}
          >
            {statusLabel}
          </p>
        </div>
      </section>
    </SubViewShell>
  );
}

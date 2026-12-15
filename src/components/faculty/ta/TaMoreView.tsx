import { memo, useMemo } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  LogOut,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';
import type { FacultyMemberProfile } from '../../../data/facultyPortalData';
import type { TaMainTab } from './TaBottomNav';
import { TA_ACCENT_OPTIONS } from './taAccentThemes';
import { PWAInstallButton } from '../../ui/PWAInstallButton';

interface AccentOptionItem {
  key: string;
  label: string;
  swatch: string;
  gradient: string;
  glow: string;
  checkInk: string;
}

interface TaMoreViewProps {
  member: FacultyMemberProfile;
  accentColor: string;
  accentOptions?: AccentOptionItem[];
  onChangeAccentColor: (accent: string) => void;
  onSwitchCourseAccount?: () => void;
  onNavigate: (tab: TaMainTab) => void;
  onSignOut: () => void;
}

export const TaMoreView = memo(function TaMoreView({
  member,
  accentColor,
  accentOptions = TA_ACCENT_OPTIONS,
  onChangeAccentColor,
  onSwitchCourseAccount,
  onNavigate,
  onSignOut,
}: TaMoreViewProps) {
  const { isDark, toggleTheme } = useTheme();

  const isDoctor = member.role === 'Doctor';

  const goldMedallion = { bg: 'var(--ta-accent-soft)', fg: 'var(--ta-accent-ink)' };

  const medallions = useMemo(
    () => ({
      theme: goldMedallion,
    }),
    []
  );

  return (
    <div className="space-y-4 pb-6">
      {/* TA Profile & Course Switcher */}
      <section
        className="rounded-[16px] p-4 space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >

        <div className="relative flex items-center gap-3.5">
          <div
            className="w-14 h-14 rounded-[16px] overflow-hidden shrink-0 shadow-sm"
            style={{
              border: '1.5px solid var(--border-tan)',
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
          <div className="min-w-0">
            <h2 className="text-[16px] font-serif font-bold text-[var(--text-primary)] truncate">
              {member.name}
            </h2>
            <p className="text-[11.5px] font-sans text-[var(--text-accent)] font-semibold truncate mt-0.5">
              {member.courseCode} · {member.courseTitle}
            </p>
            <p className="text-[11px] font-sans text-[var(--text-secondary)] truncate mt-0.5">
              {member.office} · {member.officeHours}
            </p>
          </div>
        </div>

        {!isDoctor && member.secondaryCourse && onSwitchCourseAccount && (
          <button
            type="button"
            onClick={onSwitchCourseAccount}
            className="ta-soft-card w-full px-3 py-2.5 rounded-[12px] flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--bg-subcard)',
              border: '1px solid var(--ta-accent-soft-border)',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-[9px] overflow-hidden shrink-0"
                style={{ border: '1px solid var(--border-color)' }}
              >
                <img
                  src={member.secondaryCourse.courseImage}
                  alt={member.secondaryCourse.courseTitle}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="ta-code-num text-[11px] font-sans font-semibold text-[var(--text-accent)] leading-tight truncate">
                  {member.secondaryCourse.courseCode}
                </p>
                <p className="text-[12px] font-sans font-semibold text-[var(--text-primary)] leading-tight truncate mt-0.5">
                  {member.secondaryCourse.courseTitle}
                </p>
              </div>
            </div>

            <span
              className="w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0"
              style={{
                background: 'var(--ta-cta-gradient)',
                color: 'var(--ta-cta-ink)',
              }}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
          </button>
        )}
      </section>

      {/* 5 Glowing Accent Color Selector (TA only; Doctor uses official UEC University theme) */}
      {!isDoctor && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
              Portal Glow Color
            </h3>
            <span className="text-[10.5px] font-sans font-bold text-[var(--text-accent)]">
              {accentOptions.find((o) => o.key === accentColor)?.label ?? accentOptions[0]?.label}
            </span>
          </div>
          <div
            role="radiogroup"
            aria-label="Choose portal glow color"
            className="rounded-[20px] p-3 grid grid-cols-5 gap-1.5"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            {accentOptions.map((opt) => {
              const selected = accentColor === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${opt.label} glow color`}
                  onClick={() => onChangeAccentColor(opt.key)}
                  className="flex flex-col items-center gap-1.5 py-2 rounded-[14px] cursor-pointer transition-transform active:scale-95"
                  style={{
                    backgroundColor: selected ? 'var(--bg-subcard)' : 'transparent',
                    border: selected ? `1px solid ${opt.swatch}` : '1px solid transparent',
                  }}
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center"
                    style={{
                      background: opt.gradient,
                      boxShadow: selected ? `0 0 8px ${opt.glow}` : 'none',
                    }}
                  >
                    {selected ? (
                      <Check
                        className="w-4 h-4"
                        style={{ color: opt.checkInk }}
                        strokeWidth={3}
                      />
                    ) : (
                      <Sparkles
                        className="w-3 h-3 opacity-60"
                        style={{ color: opt.checkInk }}
                      />
                    )}
                  </span>
                  <span className="text-[10px] font-sans font-bold text-[var(--text-secondary)] leading-none">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Group 1: Settings & Account */}
      <section className="space-y-2">
        <h3 className="px-1 text-[10.5px] font-sans font-bold tracking-[0.1em] uppercase text-[var(--text-secondary)]">
          Account
        </h3>
        <div
          className="rounded-[20px] overflow-hidden divide-y"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <PWAInstallButton variant="row" />

          <button
            type="button"
            onClick={toggleTheme}
            className="ta-soft-row w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: medallions.theme.bg,
                  color: medallions.theme.fg,
                }}
              >
                {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
              </span>
              <p className="text-[13px] font-sans font-bold text-[var(--text-primary)]">
                Appearance
              </p>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold"
              style={{
                backgroundColor: 'var(--bg-subcard)',
                color: 'var(--text-accent)',
                border: '1px solid var(--border-color)',
              }}
            >
              {isDark ? 'Dark' : 'Light'}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            className="ta-soft-row w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--status-danger-bg)',
                  color: 'var(--status-danger-text)',
                }}
              >
                <LogOut className="w-[18px] h-[18px]" />
              </span>
              <p className="text-[13px] font-sans font-bold text-[var(--status-danger-text)]">
                Sign Out
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0 opacity-70" />
          </button>
        </div>
      </section>
    </div>
  );
});

import { memo, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Home,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Users,
  X,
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

interface TaMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: TaMainTab;
  member: FacultyMemberProfile;
  accentColor: string;
  accentOptions?: AccentOptionItem[];
  onChangeAccentColor: (accent: string) => void;
  onSwitchCourseAccount?: () => void;
  onNavigate: (tab: TaMainTab) => void;
  onSignOut: () => void;
}

export const TaMoreDrawer = memo(function TaMoreDrawer({
  isOpen,
  onClose,
  activeTab,
  member,
  accentColor,
  accentOptions = TA_ACCENT_OPTIONS,
  onChangeAccentColor,
  onSwitchCourseAccount,
  onNavigate,
  onSignOut,
}: TaMoreDrawerProps) {
  const { isDark, toggleTheme } = useTheme();

  // Close drawer on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const isDoctor = member.role === 'Doctor';

  const medallions = useMemo(
    () => ({
      gold: { bg: 'var(--ta-accent-soft)', fg: 'var(--ta-accent-ink)' },
      teal: { bg: 'var(--ta-accent-soft)', fg: 'var(--ta-accent-ink)' },
      navy: { bg: 'var(--ta-accent-soft)', fg: 'var(--ta-accent-ink)' },
    }),
    []
  );

  const handleSelect = (tab: TaMainTab) => {
    onClose();
    onNavigate(tab);
  };

  const navSections: Array<{
    title: string;
    items: Array<{
      tab: TaMainTab;
      label: string;
      icon: typeof Home;
      tone: 'gold' | 'teal' | 'navy';
      urgentBadge?: string;
    }>;
  }> = [
    {
      title: 'Quick Jump',
      items: [
        {
          tab: 'home',
          label: 'Home',
          icon: Home,
          tone: 'gold',
        },
        {
          tab: 'schedule',
          label: 'Schedule',
          icon: CalendarDays,
          tone: 'navy',
        },
        {
          tab: 'students',
          label: 'Students',
          icon: Users,
          tone: 'teal',
        },
        {
          tab: 'assignments',
          label: 'Assignments',
          icon: ClipboardList,
          tone: 'gold',
        },
      ],
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isDoctor ? 'Doctor side navigation' : 'Teaching Assistant side navigation'}
          className="fixed inset-0 z-50 flex justify-center isolate"
        >
          {/* Container aligned with the 430px mobile frame */}
          <div
            className={`relative w-full max-w-[430px] h-[100svh] overflow-hidden flex ${
              isDoctor ? 'justify-start' : 'justify-end'
            }`}
          >
            {/* Group-faded frosted backdrop scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="absolute inset-0 bg-[#0B0D12]/60 backdrop-blur-[3px] cursor-pointer"
              aria-hidden="true"
            />

            {/* Slide-in Side Navigation Overlay Panel */}
            <motion.aside
              initial={{ x: isDoctor ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: isDoctor ? '-100%' : '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 38, mass: 0.9 }}
              className={`relative z-10 w-[86%] max-w-[336px] h-[100svh] flex flex-col overflow-hidden ${
                isDoctor ? 'rounded-r-[26px]' : 'rounded-l-[26px]'
              }`}
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderRight: isDoctor ? '1px solid var(--border-tan)' : undefined,
                borderLeft: !isDoctor ? '1px solid var(--border-color)' : undefined,
                boxShadow: isDark
                  ? isDoctor
                    ? '16px 0 42px rgba(0, 0, 0, 0.72)'
                    : '-10px 0 28px rgba(2, 6, 20, 0.48)'
                  : isDoctor
                    ? '16px 0 38px rgba(24, 26, 31, 0.18)'
                    : '-8px 0 24px rgba(15, 23, 42, 0.12)',
              }}
            >
              {/* Sticky Drawer Profile Header */}
              <div
                className="relative px-4 pt-4 pb-3.5 shrink-0 space-y-3"
                style={{
                  borderBottom: '1px solid var(--border-color)',
                  background: isDark
                    ? isDoctor
                      ? 'linear-gradient(180deg, rgba(94, 23, 42, 0.72) 0%, rgba(36, 17, 26, 0) 100%)'
                      : 'linear-gradient(180deg, rgba(20, 33, 71, 0.55) 0%, rgba(16, 25, 54, 0) 100%)'
                    : 'linear-gradient(180deg, var(--ta-accent-soft) 0%, rgba(255, 253, 248, 0) 100%)',
                }}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-[14px] overflow-hidden shrink-0"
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

                {/* TA Dual-Course Account Switch Button */}
                {!isDoctor && member.secondaryCourse && onSwitchCourseAccount && (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchCourseAccount();
                      onClose();
                    }}
                    className="ta-soft-card w-full px-3 py-2.5 rounded-[12px] flex items-center justify-between gap-2.5 text-left cursor-pointer active:scale-[0.98]"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--ta-accent-soft-border)',
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-[8px] overflow-hidden shrink-0"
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
              </div>

              {/* Scrollable Navigation Sections */}
              <div className="flex-1 overflow-y-auto no-scrollbar px-3.5 py-3 space-y-4">
                {navSections.map((section) => (
                  <section key={section.title} className="space-y-1.5">
                    <h3 className="px-2 text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
                      {section.title}
                    </h3>
                    <div className="space-y-1">
                      {section.items.map((item) => {
                        const Icon = item.icon;
                        const active = activeTab === item.tab;
                        const toneStyle = medallions[item.tone];
                        return (
                          <button
                            key={item.tab}
                            type="button"
                            onClick={() => handleSelect(item.tab)}
                            className="ta-soft-row relative w-full px-2.5 py-2.5 rounded-[14px] flex items-center justify-between gap-2.5 text-left cursor-pointer transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--ta-nav-pill)' : 'transparent',
                              border: active
                                ? '1px solid var(--border-tan)'
                                : '1px solid transparent',
                            }}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full"
                                style={{ backgroundColor: 'var(--border-tan)' }}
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
                              {item.urgentBadge && (
                                <span
                                  className="px-2 py-0.5 rounded-full text-[9.5px] font-sans font-extrabold whitespace-nowrap tabular-nums"
                                  style={{
                                    backgroundColor: 'var(--ta-badge-bg)',
                                    color: 'var(--ta-badge-text)',
                                  }}
                                >
                                  {item.urgentBadge}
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

                {/* Account & Preferences */}
                <section className="space-y-2 pb-2">
                  <h3 className="px-2 text-[10.5px] font-sans font-bold tracking-[0.09em] uppercase text-[var(--text-secondary)]">
                    {isDoctor ? 'Preferences' : 'Glow Color & Preferences'}
                  </h3>

                  {/* 5 Glowing Accent Color Picker (TA only; Doctor uses official UEC University theme) */}
                  {!isDoctor && (
                    <div
                      className="rounded-[16px] p-3 space-y-2.5"
                      style={{
                        backgroundColor: 'var(--bg-subcard)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-[9px] flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: 'var(--ta-accent-soft)',
                              color: 'var(--ta-accent-ink)',
                            }}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-[12px] font-sans font-bold text-[var(--text-primary)]">
                            Portal Glow Color
                          </span>
                        </div>
                        <span className="text-[10px] font-sans font-bold text-[var(--text-accent)]">
                          {accentOptions.find((o) => o.key === accentColor)?.label ?? accentOptions[0]?.label}
                        </span>
                      </div>

                      <div
                        role="radiogroup"
                        aria-label="Choose portal glow color"
                        className="grid grid-cols-5 gap-1.5"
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
                              className="flex flex-col items-center gap-1 py-1.5 rounded-[12px] cursor-pointer transition-transform active:scale-95"
                              style={{
                                backgroundColor: selected ? 'var(--bg-card)' : 'transparent',
                                border: selected
                                  ? `1px solid ${opt.swatch}`
                                  : '1px solid transparent',
                              }}
                            >
                              <span
                                className="w-6 h-6 rounded-full flex items-center justify-center transition-transform"
                                style={{
                                  background: opt.gradient,
                                  boxShadow: selected
                                    ? `0 0 8px ${opt.glow}`
                                    : 'none',
                                  transform: selected ? 'scale(1.06)' : 'scale(1)',
                                }}
                              >
                                {selected && (
                                  <Check
                                    className="w-3.5 h-3.5"
                                    style={{ color: opt.checkInk }}
                                    strokeWidth={3}
                                  />
                                )}
                              </span>
                              <span className="text-[9.5px] font-sans font-bold text-[var(--text-secondary)] leading-none">
                                {opt.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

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
                      className="ta-soft-row w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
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
                      className="ta-soft-row w-full px-3 py-2.5 flex items-center justify-between gap-2.5 text-left cursor-pointer"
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
              </div>
            </motion.aside>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
});

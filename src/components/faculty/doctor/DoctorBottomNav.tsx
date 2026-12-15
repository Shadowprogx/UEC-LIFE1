import { memo } from 'react';
import { motion } from 'motion/react';
import { CalendarDays, Home, SlidersHorizontal } from 'lucide-react';
import type { TaMainTab } from '../ta/TaBottomNav';

interface DoctorBottomNavProps {
  activeTab: TaMainTab;
  onSelectTab: (tab: TaMainTab) => void;
  isMoreOpen?: boolean;
  onToggleMore?: () => void;
}

export const DoctorBottomNav = memo(function DoctorBottomNav({
  activeTab,
  onSelectTab,
  isMoreOpen = false,
  onToggleMore,
}: DoctorBottomNavProps) {
  const isHighlighted = (slot: 'home' | 'schedule' | 'more') => {
    if (isMoreOpen) return slot === 'more';
    if (slot === 'home') {
      return (
        activeTab === 'home' ||
        activeTab === 'sections' ||
        activeTab === 'students' ||
        activeTab === 'assignments'
      );
    }
    if (slot === 'schedule') return activeTab === 'schedule';
    return (
      activeTab === 'more' ||
      activeTab === 'gradebook' ||
      activeTab === 'materials' ||
      activeTab === 'messages' ||
      activeTab === 'office-hours'
    );
  };

  const items: Array<{
    key: 'home' | 'schedule' | 'more';
    label: string;
    icon: typeof Home;
  }> = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'schedule', label: 'Schedule', icon: CalendarDays },
    { key: 'more', label: 'More', icon: SlidersHorizontal },
  ];

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+10px)] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-4 z-40 pointer-events-none">
      <nav
        aria-label="Doctor navigation"
        className="pointer-events-auto rounded-full p-1.5 backdrop-blur-xl"
        style={{
          backgroundColor: 'var(--ta-nav-bg)',
          border: '1px solid var(--ta-nav-border)',
          boxShadow: 'var(--nav-shadow), inset 0 1px 0 rgba(229, 193, 108, 0.16)',
        }}
      >
        <div className="grid grid-cols-3 items-center gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isHighlighted(item.key);
            const handlePress = () => {
              if (item.key === 'more' && onToggleMore) {
                onToggleMore();
                return;
              }
              onSelectTab(item.key);
            };
            return (
              <button
                key={item.key}
                type="button"
                onClick={handlePress}
                aria-expanded={item.key === 'more' ? isMoreOpen : undefined}
                aria-haspopup={item.key === 'more' ? 'dialog' : undefined}
                className="relative h-[44px] rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                style={{
                  color: active ? 'var(--ta-cta-ink)' : 'var(--ta-nav-inactive)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="doctor-capsule-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--ta-cta-gradient)',
                      boxShadow: '0 4px 16px var(--ta-accent-glow)',
                    }}
                  />
                )}
                <Icon
                  className="relative z-10 w-[17px] h-[17px] shrink-0"
                  strokeWidth={active ? 2.4 : 1.85}
                />
                <span
                  className={`relative z-10 text-[11.5px] font-sans leading-none ${
                    active ? 'font-extrabold' : 'font-semibold'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
});

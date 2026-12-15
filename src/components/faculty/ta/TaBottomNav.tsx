import { memo } from 'react';
import { motion } from 'motion/react';
import {
  CalendarDays,
  Home,
  Menu,
} from 'lucide-react';

export type TaMainTab =
  | 'home'
  | 'schedule'
  | 'sections'
  | 'students'
  | 'assignments'
  | 'gradebook'
  | 'materials'
  | 'more'
  | 'messages'
  | 'office-hours'
  | 'map';

interface TaBottomNavProps {
  activeTab: TaMainTab;
  onSelectTab: (tab: TaMainTab) => void;
  isMoreOpen?: boolean;
  onToggleMore?: () => void;
  moreBadgeCount?: number;
}

export const TaBottomNav = memo(function TaBottomNav({
  activeTab,
  onSelectTab,
  isMoreOpen = false,
  onToggleMore,
  moreBadgeCount = 0,
}: TaBottomNavProps) {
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
      activeTab === 'office-hours' ||
      activeTab === 'map'
    );
  };

  const items: Array<{
    key: 'home' | 'schedule' | 'more';
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'schedule', label: 'Schedule', icon: CalendarDays },
    { key: 'more', label: 'More', icon: Menu, badge: moreBadgeCount },
  ];

  return (
    <nav
      aria-label="Faculty navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 px-4 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+8px)] backdrop-blur-md"
      style={{
        backgroundColor: 'var(--ta-nav-bg)',
        borderTop: '1px solid var(--ta-nav-border)',
        boxShadow: 'var(--nav-shadow)',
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
              className="relative min-h-[46px] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors rounded-[10px] whitespace-nowrap"
              style={{
                color: active ? 'var(--ta-nav-active)' : 'var(--ta-nav-inactive)',
              }}
            >
              {active && (
                <motion.span
                  layoutId="ta-dock-active"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  className="absolute top-0 w-6 h-[2px] rounded-full"
                  style={{
                    backgroundColor: 'var(--ta-nav-active)',
                  }}
                />
              )}
              <div className="relative z-10 flex items-center justify-center">
                <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2 : 1.7} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums"
                    style={{
                      backgroundColor: 'var(--ta-badge-bg)',
                      color: 'var(--ta-badge-text)',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`relative z-10 text-[10.5px] font-sans leading-none whitespace-nowrap ${
                  active ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});

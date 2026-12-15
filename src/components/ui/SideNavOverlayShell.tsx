import { ReactNode, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from '../../context/ThemeContext';

interface SideNavOverlayShellProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel: string;
  header: ReactNode;
  children: ReactNode;
}

export function SideNavOverlayShell({
  isOpen,
  onClose,
  ariaLabel,
  header,
  children,
}: SideNavOverlayShellProps) {
  const { isDark } = useTheme();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          className="fixed inset-0 z-50 flex justify-center isolate"
        >
          {/* Container aligned with the 430px mobile frame */}
          <div className="relative w-full max-w-[430px] h-[100svh] overflow-hidden flex justify-end">
            {/* Group-faded frosted backdrop scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="absolute inset-0 bg-[#0B0F26]/55 backdrop-blur-[3px] cursor-pointer"
              aria-hidden="true"
            />

            {/* Slide-in Side Navigation Overlay Panel */}
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 38, mass: 0.9 }}
              className="relative z-10 w-[86%] max-w-[336px] h-[100svh] flex flex-col overflow-hidden rounded-l-[26px]"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                borderLeft: '1px solid var(--border-tan)',
                boxShadow: isDark
                  ? '-16px 0 42px rgba(4, 6, 22, 0.68)'
                  : '-16px 0 38px rgba(29, 30, 58, 0.22)',
              }}
            >
              {/* Sticky Drawer Header */}
              <div
                className="relative px-4 pt-4 pb-3.5 shrink-0"
                style={{
                  borderBottom: '1px solid var(--border-color)',
                  background: isDark
                    ? 'linear-gradient(180deg, rgba(44, 30, 92, 0.55) 0%, rgba(23, 28, 74, 0) 100%)'
                    : 'linear-gradient(180deg, rgba(227, 207, 169, 0.42) 0%, rgba(249, 245, 235, 0) 100%)',
                }}
              >
                {header}
              </div>

              {/* Scrollable Navigation Body */}
              <div className="flex-1 overflow-y-auto no-scrollbar px-3.5 py-3 space-y-4">
                {children}
              </div>
            </motion.aside>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

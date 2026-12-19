/**
 * Scroll-safe, zero-portal tactile feedback engine for UEC Life.
 *
 * Key guarantees:
 * - Zero `position: fixed` overlay layers (prevents floating/lagging boxes during scroll).
 * - Touch press feedback waits briefly so scroll/drag gestures never flash or stick.
 * - Immediately cancels on pointer drag (> 6px), native scroll, pointercancel, or blur.
 * - Single active control tracked at a time so adjacent icons never stay lit.
 */

const INTERACTIVE_SELECTOR = 'button, a[href], [role="button"]';
const TOUCH_PRESS_DELAY_MS = 28;
const RELEASE_ANIMATION_MS = 145;
const DRAG_CANCEL_PX = 6;

let initialized = false;
let reducedMotion = false;
let activeEl: HTMLElement | null = null;
let pressDelayTimer: number | null = null;
let releaseTimer: number | null = null;

function initReducedMotionWatcher(): void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion = mq.matches;
  const onChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
  };
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
  }
}

function isDisabledControl(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') {
    return true;
  }
  if (el.dataset.noTactile !== undefined || el.closest('[data-no-tactile]')) {
    return true;
  }
  return false;
}

function triggerHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(6);
    }
  } catch {
    // Ignore on browsers that disallow or omit vibration
  }
}

function computePressScale(rect: DOMRect): string {
  const maxDim = Math.max(rect.width, rect.height);
  if (maxDim <= 96) return '0.955';
  if (maxDim <= 240) return '0.972';
  return '0.985';
}

function clearTimers(): void {
  if (pressDelayTimer !== null) {
    window.clearTimeout(pressDelayTimer);
    pressDelayTimer = null;
  }
  if (releaseTimer !== null) {
    window.clearTimeout(releaseTimer);
    releaseTimer = null;
  }
}

function clearActiveTactile(): void {
  clearTimers();
  if (activeEl) {
    activeEl.classList.remove('uec-tactile-down', 'uec-tactile-release');
    activeEl.style.removeProperty('--uec-press-scale');
    activeEl = null;
  }
}

export function initTactileFeedback(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;
  initReducedMotionWatcher();

  // Remove any legacy fixed ripple layer if present
  const staleLayer = document.getElementById('uec-ripple-layer');
  if (staleLayer) staleLayer.remove();

  // Immediately clear tactile state on any scroll (including nested scroll containers)
  window.addEventListener('scroll', clearActiveTactile, { capture: true, passive: true });
  window.addEventListener('blur', clearActiveTactile, { passive: true });
  document.addEventListener('visibilitychange', clearActiveTactile, { passive: true });

  document.addEventListener(
    'pointerdown',
    (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;

      // Always reset any prior element first so two icons can never highlight together
      clearActiveTactile();

      const target = event.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!interactive || isDisabledControl(interactive)) return;

      const rect = interactive.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return;
      if (rect.width > window.innerWidth * 0.95 && rect.height > window.innerHeight * 0.65) {
        return;
      }

      const startX = event.clientX;
      const startY = event.clientY;
      const pressScale = computePressScale(rect);
      const isTouch = event.pointerType !== 'mouse';

      let cancelled = false;
      let finished = false;
      let pressedApplied = false;

      activeEl = interactive;

      const applyPress = () => {
        pressDelayTimer = null;
        if (cancelled || finished || !interactive.isConnected || activeEl !== interactive) return;
        pressedApplied = true;
        if (!reducedMotion) {
          interactive.style.setProperty('--uec-press-scale', pressScale);
          interactive.classList.remove('uec-tactile-release');
          interactive.classList.add('uec-tactile-down');
        }
      };

      if (isTouch) {
        pressDelayTimer = window.setTimeout(applyPress, TOUCH_PRESS_DELAY_MS);
      } else {
        applyPress();
      }

      const cleanupListeners = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleRelease);
        window.removeEventListener('pointercancel', handleCancel);
        window.removeEventListener('scroll', handleCancel, true);
        interactive.removeEventListener('pointerleave', handleCancel);
      };

      const handleCancel = () => {
        if (finished) return;
        finished = true;
        cancelled = true;
        cleanupListeners();
        if (activeEl === interactive) {
          clearActiveTactile();
        } else {
          interactive.classList.remove('uec-tactile-down', 'uec-tactile-release');
          interactive.style.removeProperty('--uec-press-scale');
        }
      };

      const handleMove = (moveEvent: PointerEvent) => {
        const dx = Math.abs(moveEvent.clientX - startX);
        const dy = Math.abs(moveEvent.clientY - startY);
        if (dx > DRAG_CANCEL_PX || dy > DRAG_CANCEL_PX) {
          handleCancel();
        }
      };

      const handleRelease = (upEvent: PointerEvent) => {
        if (finished) return;
        finished = true;
        cleanupListeners();

        const dx = Math.abs(upEvent.clientX - startX);
        const dy = Math.abs(upEvent.clientY - startY);
        if (cancelled || dx > DRAG_CANCEL_PX || dy > DRAG_CANCEL_PX || !interactive.isConnected) {
          if (activeEl === interactive) clearActiveTactile();
          return;
        }

        if (pressDelayTimer !== null) {
          window.clearTimeout(pressDelayTimer);
          pressDelayTimer = null;
        }

        triggerHaptic();

        if (!reducedMotion) {
          interactive.style.setProperty('--uec-press-scale', pressScale);
          interactive.classList.remove('uec-tactile-down');
          if (pressedApplied) {
            interactive.classList.add('uec-tactile-release');
            releaseTimer = window.setTimeout(() => {
              releaseTimer = null;
              interactive.classList.remove('uec-tactile-release');
              interactive.style.removeProperty('--uec-press-scale');
              if (activeEl === interactive) activeEl = null;
            }, RELEASE_ANIMATION_MS);
            return;
          }
        }

        if (activeEl === interactive) {
          clearActiveTactile();
        }
      };

      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerup', handleRelease, { once: true, passive: true });
      window.addEventListener('pointercancel', handleCancel, { once: true, passive: true });
      window.addEventListener('scroll', handleCancel, { capture: true, once: true, passive: true });
      interactive.addEventListener('pointerleave', handleCancel, { once: true, passive: true });
    },
    { passive: true, capture: true }
  );
}

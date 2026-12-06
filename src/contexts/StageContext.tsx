'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { STAGE_HEIGHT, STAGE_WIDTH } from '@/lib/v8-helpers';

export type PfTheme = 'violet' | 'claro';

interface StageContextValue {
  /** True on desktop/WebView teacher views (non-admin, viewport >= 768px) */
  isStage: boolean;
  /** True on mobile (< 768px) */
  isMobile: boolean;
  /** True on /admin routes */
  isAdmin: boolean;
  /** True after client hydration */
  mounted: boolean;
  /** Current theme ('violet' default or 'claro') */
  theme: PfTheme;
  toggleTheme: () => void;
  /** Sidebar collapsed state (opens expanded by default in v8) */
  sidebarMini: boolean;
  toggleSidebarMini: () => void;
  /** Temporarily collapses sidebar while virtual keyboard is open */
  pushKeyboardMini: () => void;
  popKeyboardMini: () => void;
  /** Portal mount point (#wv-stage when active, else null -> document.body) */
  portalContainer: HTMLElement | null;
  stageRef: (node: HTMLDivElement | null) => void;
}

const StageContext = createContext<StageContextValue>({
  isStage: false,
  isMobile: false,
  isAdmin: false,
  mounted: false,
  theme: 'violet',
  toggleTheme: () => {},
  sidebarMini: false,
  toggleSidebarMini: () => {},
  pushKeyboardMini: () => {},
  popKeyboardMini: () => {},
  portalContainer: null,
  stageRef: () => {},
});

export function useStage() {
  return useContext(StageContext);
}

const THEME_KEY = 'pf_theme';
const MINI_SESSION_KEY = 'pf_sidebar_mini';

export function StageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const isAdmin = pathname.startsWith('/admin');

  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [theme, setTheme] = useState<PfTheme>('violet');
  // PaperFlix v8 always opens expanded (mini = false); stays collapsed across routes once user collapses it
  const [sidebarMini, setSidebarMini] = useState(false);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const miniBeforeKbRef = useRef<boolean | null>(null);

  const stageRef = useCallback((node: HTMLDivElement | null) => {
    setStageEl(node);
  }, []);

  useLayoutEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);

    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === 'claro' || savedTheme === 'violet') {
        setTheme(savedTheme);
      }
      const savedMini = sessionStorage.getItem(MINI_SESSION_KEY);
      if (savedMini === '1') {
        setSidebarMini(true);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }

    setMounted(true);
    return () => window.removeEventListener('resize', check);
  }, []);

  const isStage = mounted && !isAdmin && !isMobile;

  // Apply html.wv-mode, html.<theme>, body.wv-body when in v8 teacher stage mode
  useLayoutEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    if (!isStage) {
      html.classList.remove('wv-mode', 'violet', 'claro');
      body.classList.remove('wv-body');
      return;
    }

    html.classList.add('wv-mode');
    html.classList.remove('violet', 'claro');
    html.classList.add(theme);
    body.classList.add('wv-body');

    return () => {
      html.classList.remove('wv-mode', 'violet', 'claro');
      body.classList.remove('wv-body');
    };
  }, [isStage, theme]);

  // Scale #wv-stage (1350 x 760) to fill viewport cleanly + pen/touch robustness
  useEffect(() => {
    if (!isStage || !stageEl) return;

    const adjustScale = () => {
      const k = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
      stageEl.style.zoom = String(k);
      window.dispatchEvent(new Event('wv-escala'));
    };

    adjustScale();
    window.addEventListener('resize', adjustScale);

    const isWritable = (t: EventTarget | null): boolean => {
      if (!(t instanceof Element)) return false;
      return !!t.closest('input, textarea, [contenteditable="true"]');
    };

    const onDragStart = (e: DragEvent) => e.preventDefault();
    const onSelectStart = (e: Event) => {
      if (!isWritable(e.target)) e.preventDefault();
    };
    const onContextMenu = (e: MouseEvent) => {
      if (!isWritable(e.target)) e.preventDefault();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) e.preventDefault();
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    };
    const onGesture = (e: Event) => e.preventDefault();
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) {
        e.preventDefault();
      }
    };

    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('selectstart', onSelectStart);
    document.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('gesturestart', onGesture);
    document.addEventListener('gesturechange', onGesture);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('resize', adjustScale);
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('selectstart', onSelectStart);
      document.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('gesturestart', onGesture);
      document.removeEventListener('gesturechange', onGesture);
      window.removeEventListener('keydown', onKeyDown);
      stageEl.style.zoom = '';
    };
  }, [isStage, stageEl]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: PfTheme = prev === 'claro' ? 'violet' : 'claro';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const toggleSidebarMini = useCallback(() => {
    setSidebarMini((prev) => {
      const next = !prev;
      miniBeforeKbRef.current = null;
      try {
        sessionStorage.setItem(MINI_SESSION_KEY, next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);

  const pushKeyboardMini = useCallback(() => {
    setSidebarMini((prev) => {
      if (miniBeforeKbRef.current === null) {
        miniBeforeKbRef.current = prev;
      }
      return true;
    });
  }, []);

  const popKeyboardMini = useCallback(() => {
    if (miniBeforeKbRef.current !== null) {
      const restore = miniBeforeKbRef.current;
      miniBeforeKbRef.current = null;
      setSidebarMini(restore);
    }
  }, []);

  return (
    <StageContext.Provider
      value={{
        isStage,
        isMobile,
        isAdmin,
        mounted,
        theme,
        toggleTheme,
        sidebarMini,
        toggleSidebarMini,
        pushKeyboardMini,
        popKeyboardMini,
        portalContainer: isStage ? stageEl : null,
        stageRef,
      }}
    >
      {children}
    </StageContext.Provider>
  );
}

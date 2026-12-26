import { useBlocker, useRouterState } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { GameExitConfirmDialog } from "./GameExitConfirmDialog";
import { isPlayExitDestination } from "./playExitOrigin";
import { isAllowedPlayFlowNavigation } from "./playExitNavigation";

export type GameExitGuard = {
  isActive: () => boolean;
  onQuit: () => void | Promise<void>;
  /** When true, `onQuit` already routes away (e.g. solo quiz). */
  handlesNavigation?: boolean;
};

type ActiveGameExitContextValue = {
  /** Register while an active game or quiz session is mounted. */
  setGuard: (guard: GameExitGuard | null) => void;
  /** Intercept exit (back, X, leave). Runs `onQuit` after confirmation. */
  requestExit: (afterQuit?: () => void | Promise<void>) => void;
  isGuarded: () => boolean;
  handlesNavigationAfterQuit: () => boolean;
};

const ActiveGameExitContext = createContext<ActiveGameExitContextValue | null>(null);

export function useGameExit(): ActiveGameExitContextValue {
  const ctx = useContext(ActiveGameExitContext);
  if (!ctx) {
    throw new Error("useGameExit must be used within ActiveGameExitProvider");
  }
  return ctx;
}

/** Optional access for layout chrome (back button) outside strict providers. */
export function useGameExitOptional(): ActiveGameExitContextValue | null {
  return useContext(ActiveGameExitContext);
}

export function useGameExitGuard(options: {
  when: boolean;
  onQuit: () => void | Promise<void>;
  handlesNavigation?: boolean;
}) {
  const { setGuard } = useGameExit();
  const onQuitRef = useRef(options.onQuit);
  onQuitRef.current = options.onQuit;

  useEffect(() => {
    if (!options.when) {
      setGuard(null);
      return;
    }
    const guard: GameExitGuard = {
      isActive: () => true,
      onQuit: () => onQuitRef.current(),
      handlesNavigation: options.handlesNavigation,
    };
    setGuard(guard);
    return () => setGuard(null);
  }, [options.handlesNavigation, options.when, setGuard]);
}

export function ActiveGameExitProvider({ children }: { children: ReactNode }) {
  const guardRef = useRef<GameExitGuard | null>(null);
  const afterQuitRef = useRef<(() => void | Promise<void>) | null>(null);
  const quittingRef = useRef(false);
  const exitingSessionRef = useRef(false);
  const blockerProceedRef = useRef<(() => void) | null>(null);
  const blockerResetRef = useRef<(() => void) | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const [sessionExiting, setSessionExiting] = useState(false);
  const [guardVersion, setGuardVersion] = useState(0);

  const isGuarded = useCallback(() => {
    if (exitingSessionRef.current || quittingRef.current) return false;
    const guard = guardRef.current;
    return Boolean(guard?.isActive());
  }, []);

  const handlesNavigationAfterQuit = useCallback(() => {
    return Boolean(guardRef.current?.handlesNavigation);
  }, []);

  const setGuard = useCallback((guard: GameExitGuard | null) => {
    guardRef.current = guard;
    setGuardVersion((v) => v + 1);
  }, []);

  const closeDialog = useCallback(() => {
    setDialogOpen(false);
    afterQuitRef.current = null;
    blockerProceedRef.current = null;
    blockerResetRef.current = null;
  }, []);

  const handleStay = useCallback(() => {
    if (quittingRef.current || exitingSessionRef.current) return;
    blockerResetRef.current?.();
    closeDialog();
  }, [closeDialog]);

  const clearGuard = useCallback(() => {
    guardRef.current = null;
    setGuardVersion((v) => v + 1);
  }, []);

  const beginSessionExit = useCallback(() => {
    exitingSessionRef.current = true;
    setSessionExiting(true);
    setDialogOpen(false);
    clearGuard();
  }, [clearGuard]);

  const runQuit = useCallback(async () => {
    if (quittingRef.current || exitingSessionRef.current) return;
    quittingRef.current = true;
    setQuitting(true);
    setDialogOpen(false);

    const proceed = blockerProceedRef.current;
    const resetBlocker = blockerResetRef.current;
    const after = afterQuitRef.current;
    const guard = guardRef.current;
    const handlesNavigation = Boolean(guard?.handlesNavigation);
    afterQuitRef.current = null;
    blockerProceedRef.current = null;
    blockerResetRef.current = null;

    beginSessionExit();

    try {
      if (guard?.isActive()) {
        await guard.onQuit();
      } else {
        await after?.();
      }

      if (handlesNavigation) {
        resetBlocker?.();
      } else if (proceed) {
        proceed();
      }
    } finally {
      quittingRef.current = false;
      setQuitting(false);
      exitingSessionRef.current = false;
      setSessionExiting(false);
    }
  }, [beginSessionExit]);

  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    if (!isPlayExitDestination(pathname)) return;
    exitingSessionRef.current = false;
    setSessionExiting(false);
  }, [pathname]);

  const requestExit = useCallback(
    (afterQuit?: () => void | Promise<void>) => {
      if (exitingSessionRef.current || quittingRef.current) return;
      if (!isGuarded()) {
        void (async () => {
          await afterQuit?.();
        })();
        return;
      }
      afterQuitRef.current = afterQuit ?? null;
      setDialogOpen(true);
    },
    [isGuarded],
  );

  const guardActive = isGuarded();

  const blocker = useBlocker({
    disabled: !guardActive || sessionExiting,
    withResolver: true,
    enableBeforeUnload: guardActive && !sessionExiting,
    shouldBlockFn: ({ current, next }) => {
      if (quittingRef.current || exitingSessionRef.current) return false;
      if (!guardRef.current?.isActive()) return false;
      if (isPlayExitDestination(next.pathname)) return false;
      if (isAllowedPlayFlowNavigation(current.pathname, next.pathname)) return false;
      return current.pathname !== next.pathname;
    },
  });

  useEffect(() => {
    if (quittingRef.current || exitingSessionRef.current) return;
    if (blocker.status !== "blocked") return;
    blockerProceedRef.current = blocker.proceed;
    blockerResetRef.current = blocker.reset;
    setDialogOpen(true);
  }, [blocker.status, blocker.proceed, blocker.reset, sessionExiting]);

  const value = useMemo(
    () => ({
      setGuard,
      requestExit,
      isGuarded,
      handlesNavigationAfterQuit,
    }),
    [setGuard, requestExit, isGuarded, handlesNavigationAfterQuit, guardVersion],
  );

  return (
    <ActiveGameExitContext.Provider value={value}>
      {children}
      <GameExitConfirmDialog
        open={dialogOpen}
        onStay={handleStay}
        onQuit={() => void runQuit()}
        quitting={quitting}
      />
    </ActiveGameExitContext.Provider>
  );
}

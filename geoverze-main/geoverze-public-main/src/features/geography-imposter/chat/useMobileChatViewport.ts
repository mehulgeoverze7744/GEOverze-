import { useEffect, useRef, useState } from "react";

/**
 * Tracks visual-viewport keyboard overlap on mobile and helps keep the page
 * scroll position stable while the chat composer is focused.
 */
export function useMobileChatViewport(enabled: boolean) {
  const [keyboardInset, setKeyboardInset] = useState(0);
  const lockedScrollY = useRef(0);
  const inputFocused = useRef(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const vv = window.visualViewport;
    if (!vv) return;

    const restoreIfDrifted = () => {
      if (Math.abs(window.scrollY - lockedScrollY.current) > 2) {
        window.scrollTo({ top: lockedScrollY.current, left: 0, behavior: "instant" });
      }
    };

    const updateInset = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardInset(inset);
      if (inputFocused.current && inset > 0) {
        restoreIfDrifted();
      }
    };

    vv.addEventListener("resize", updateInset);
    vv.addEventListener("scroll", updateInset);
    updateInset();

    return () => {
      vv.removeEventListener("resize", updateInset);
      vv.removeEventListener("scroll", updateInset);
    };
  }, [enabled]);

  const onInputFocus = () => {
    inputFocused.current = true;
    lockedScrollY.current = window.scrollY;
    const y = lockedScrollY.current;
    requestAnimationFrame(() => restoreWindowScrollY(y));
    requestAnimationFrame(() => requestAnimationFrame(() => restoreWindowScrollY(y)));
  };

  const onInputBlur = () => {
    inputFocused.current = false;
    const y = lockedScrollY.current;
    requestAnimationFrame(() => {
      setKeyboardInset(0);
      restoreWindowScrollY(y);
    });
  };

  return { keyboardInset, onInputFocus, onInputBlur };
}

function restoreWindowScrollY(y: number): void {
  if (Math.abs(window.scrollY - y) > 1) {
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }
}

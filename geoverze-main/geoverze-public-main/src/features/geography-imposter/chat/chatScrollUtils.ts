/** Scroll a list container to the bottom without touching document scroll. */
export function scrollListToBottom(el: HTMLElement, behavior: ScrollBehavior = "auto"): void {
  if (behavior === "smooth") {
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  } else {
    el.scrollTop = el.scrollHeight;
  }
}

/** Scroll so `target` is visible inside `container` (never scrolls the window). */
export function scrollListToChild(
  container: HTMLElement,
  target: HTMLElement,
  align: "center" | "nearest" = "center",
): void {
  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const relativeTop = targetRect.top - containerRect.top + container.scrollTop;

  let nextScrollTop = relativeTop;
  if (align === "center") {
    nextScrollTop = relativeTop - container.clientHeight / 2 + target.clientHeight / 2;
  } else {
    const bottom = relativeTop + target.clientHeight;
    if (relativeTop < container.scrollTop) {
      nextScrollTop = relativeTop;
    } else if (bottom > container.scrollTop + container.clientHeight) {
      nextScrollTop = bottom - container.clientHeight;
    } else {
      return;
    }
  }

  container.scrollTo({
    top: Math.max(0, nextScrollTop),
    behavior: "smooth",
  });
}

/** Capture / restore window scrollY around layout work (mobile focus jumps). */
export function lockWindowScrollY(): number {
  return window.scrollY;
}

export function restoreWindowScrollY(y: number): void {
  const apply = () => {
    if (Math.abs(window.scrollY - y) > 1) {
      window.scrollTo({ top: y, left: 0 });
    }
  };
  apply();
  requestAnimationFrame(apply);
}

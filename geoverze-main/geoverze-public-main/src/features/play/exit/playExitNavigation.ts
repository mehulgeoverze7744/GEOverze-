/**
 * When an active session is registered, allow normal in-flow navigations
 * (quiz result, review) without showing the quit dialog.
 */
export function isAllowedPlayFlowNavigation(currentPath: string, nextPath: string): boolean {
  if (currentPath === nextPath) return true;

  if (currentPath.startsWith("/gaming/quiz/") && nextPath.startsWith("/gaming/quiz/result")) {
    return true;
  }
  if (currentPath.startsWith("/gaming/quiz/") && nextPath.startsWith("/gaming/quiz/review")) {
    return true;
  }

  return false;
}
/**
 * When an active session is registered, allow normal in-flow navigations
 * (quiz result, review) without showing the quit dialog.
 */
export function isAllowedPlayFlowNavigation(currentPath: string, nextPath: string): boolean {
  if (currentPath === nextPath) return true;

  if (currentPath.startsWith("/play/quiz/") && nextPath.startsWith("/play/quiz/result")) {
    return true;
  }
  if (currentPath.startsWith("/play/quiz/") && nextPath.startsWith("/play/quiz/review")) {
    return true;
  }

  return false;
}
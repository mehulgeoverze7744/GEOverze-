/**
 * When an active session is registered, allow normal in-flow navigations
 * (quiz result, review) without showing the quit dialog.
 */
export function isAllowedPlayFlowNavigation(currentPath: string, nextPath: string): boolean {
  if (currentPath === nextPath) return true;

  if (currentPath.startsWith("/ggaming/quiz/") && nextPath.startsWith("/ggaming/quiz/result")) {
    return true;
  }
  if (currentPath.startsWith("/ggaming/quiz/") && nextPath.startsWith("/ggaming/quiz/review")) {
    return true;
  }

  return false;
}
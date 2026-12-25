/** Registered Ggaming hub — keep in sync with `src/routes/ggaming.index.tsx`. */
export const HOME_GGAMING_TO = "/ggaming" as const;

/** @deprecated Use HOME_GGAMING_TO */
export const HOME_LETS_PLAY_TO = HOME_GGAMING_TO;

function envDemoVideoUrl(): string {
  if (typeof import.meta === "undefined" || !import.meta.env) return "";
  return String(import.meta.env.VITE_GVRZE_DEMO_VIDEO_URL ?? "").trim();
}

/**
 * Accept only official YouTube watch / embed / shorts / youtu.be URLs.
 * Rejects empty values and unrelated hosts so a missing config cannot
 * redirect to an invented or third-party video.
 */
export function isOfficialYoutubeUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\//, "").split("/")[0] ?? "";
      return id.length > 0;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (url.pathname === "/watch") {
        const id = url.searchParams.get("v")?.trim() ?? "";
        return id.length > 0;
      }
      if (url.pathname.startsWith("/embed/") || url.pathname.startsWith("/shorts/")) {
        const id = url.pathname.split("/").filter(Boolean)[1] ?? "";
        return Boolean(id);
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveHomeDemoVideoUrl(raw?: string | null): string | null {
  const candidate = String(raw ?? "").trim();
  if (!candidate || !isOfficialYoutubeUrl(candidate)) return null;
  const url = new URL(candidate);
  url.protocol = "https:";
  return url.href;
}

/**
 * Demo destination: `VITE_GVRZE_DEMO_VIDEO_URL` first, then `fallback`
 * (`site.demoVideoUrl`). Returns null when unset — show "Demo coming soon".
 */
export function readConfiguredHomeDemoVideoUrl(fallback = ""): string | null {
  return resolveHomeDemoVideoUrl(envDemoVideoUrl() || fallback);
}

export function openHomeDemoVideo(
  url: string,
  open: typeof window.open = (...args) => window.open(...args),
): void {
  open(url, "_blank", "noopener,noreferrer");
}
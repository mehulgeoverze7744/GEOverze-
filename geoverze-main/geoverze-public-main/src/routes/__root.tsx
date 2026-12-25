import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { initAuthSync } from "@/lib/supabase/auth-sync";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { UniverseBackground } from "@/components/layout/UniverseBackground";
import { GeoButton } from "@/components/shared/GeoButton";
import { OfflineNotice } from "@/components/shared/OfflineNotice";
import { Toaster } from "@/components/ui/sonner";
import { RewardUnlockPopupHost } from "@/features/rewards/hooks/useRewardUnlockPopupQueue";

import { NotFoundPage } from "@/features/errors";
import { site } from "@/config/site";

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div
      id="gvrze-light"
      className="flex min-h-[80vh] flex-col items-center justify-center px-6 text-center"
    >
      <p className="eyebrow">Signal lost</p>
      <h1 className="mt-6 text-xl font-light tracking-tight text-foreground">
        This page didn't load
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-foreground/50">
        Something went wrong on our end. You can try again or head back home.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <GeoButton
          variant="primary"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </GeoButton>
        <GeoButton asChild variant="secondary">
          <a href="/">Go home</a>
        </GeoButton>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: `${site.name} — ${site.slogan}. ${site.tagline}.` },
      {
        name: "description",
        content: site.description,
      },
      { name: "author", content: site.name },
      { property: "og:site_name", content: site.name },
      { property: "og:url", content: site.url },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "color-scheme", content: "light" },
      { name: "theme-color", content: "#f5f6f8" },
      {
        name: "google-site-verification",
        content: "U3Oiz6IEvE9hRmGUvpIb38coVoVjzMQuzB7qFTWjU2o",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "preload",
        href: "/assets/home/gvrze-wordmark.png",
        as: "image",
        type: "image/png",
      },
      { rel: "canonical", href: site.url },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
      {
        href: "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;600;700&display=swap",
        rel: "stylesheet",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: site.name,
          slogan: `${site.slogan}. ${site.tagline}.`,
          url: site.url,
          description: site.description,
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  errorComponent: ErrorComponent as any,
});

const THEME_BOOTSTRAP = `html,body{background-color:#f5f6f8;color-scheme:light}body{isolation:isolate}#geoverze-universe-background{background-color:#f5f6f8}`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={{ backgroundColor: "#f5f6f8", colorScheme: "light" }}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const isAuthRoute = useRouterState({
    select: (state) => state.location.pathname.startsWith("/auth"),
  });

  // Restores the Supabase session (if any) and keeps useAuthStore in sync for
  // the lifetime of the app. Guarded internally, so this is safe to call on
  // every render/remount.
  useEffect(() => {
    return initAuthSync(queryClient);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {isAuthRoute ? null : <UniverseBackground />}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-6 focus:top-6 focus:z-[var(--z-skip)] focus:rounded-full focus:border focus:border-bronze/50 focus:bg-charcoal focus:px-5 focus:py-3 focus:text-[0.7rem] focus:uppercase focus:tracking-[var(--tracking-button)] focus:text-bronze"
        >
          Skip to content
        </a>
        <div className="gvrze-site-layout relative flex min-h-dvh flex-col">
          {isAuthRoute ? null : <Navbar />}
          <main id="main" className="gvrze-site-main flex-1">
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
          </main>
          {isAuthRoute ? null : <Footer />}
        </div>
        <OfflineNotice />
        <RewardUnlockPopupHost />
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

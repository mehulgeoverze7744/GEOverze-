import { Eye, UserCheck, UserX } from "lucide-react";
import { useEffect, useState } from "react";

import { GeoButton } from "@/components/shared";
import type { ImpPrivateInfo } from "../types";
import { geosus, geosusCard } from "../geosusTheme";

type RoleRevealOverlayProps = {
  privateInfo: ImpPrivateInfo;
  onDismiss: () => void;
};

const COUNTDOWN_SECS = 8;

/** Full-screen overlay shown once at game start so each player sees their word/role. */
export function RoleRevealOverlay({ privateInfo, onDismiss }: RoleRevealOverlayProps) {
  const [countdown, setCountdown] = useState(COUNTDOWN_SECS);

  useEffect(() => {
    if (countdown <= 0) {
      onDismiss();
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => c - 1), 1_000);
    return () => window.clearTimeout(id);
  }, [countdown, onDismiss]);

  const isImposter = privateInfo.role === "imposter";

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F5F6F7]/95 px-6 text-center backdrop-blur-sm">
      <div className="w-full max-w-md space-y-6">
        <div
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-4xl ${
            isImposter
              ? "border border-[#DC2626]/30 bg-[#FEF2F2] ring-2 ring-[#DC2626]/20"
              : "border border-[#16A34A]/30 bg-[#F0FDF4] ring-2 ring-[#16A34A]/20"
          }`}
        >
          {isImposter ? (
            <UserX className="h-9 w-9 text-[#DC2626]" strokeWidth={1.6} aria-hidden />
          ) : (
            <UserCheck className="h-9 w-9 text-[#16A34A]" strokeWidth={1.6} aria-hidden />
          )}
        </div>

        <div>
          <p className={geosus.label}>Your role</p>
          <h1
            className={`mt-2 text-3xl font-bold tracking-tight ${
              isImposter ? "text-[#DC2626]" : "text-[#16A34A]"
            }`}
          >
            {isImposter ? "IMPOSTER" : "REGULAR PLAYER"}
          </h1>
        </div>

        <div className={geosusCard("p-6")}>
          <p className={geosus.label}>
            {isImposter ? "Your word (different from theirs!)" : "The secret word"}
          </p>
          <p className={`mt-3 text-[2.2rem] font-bold tracking-tight ${geosus.text}`}>
            {privateInfo.received_word}
          </p>
          {isImposter && (
            <p className={`mt-3 text-[0.78rem] leading-relaxed ${geosus.muted}`}>
              You have a <em>related but different</em> word. Give plausible clues without revealing
              that your word differs from the others.
            </p>
          )}
          {!isImposter && (
            <p className={`mt-3 text-[0.78rem] leading-relaxed ${geosus.muted}`}>
              Give clever clues for this word. One player among you has a different but related word
              — figure out who!
            </p>
          )}
        </div>

        <div className={`flex items-center justify-center gap-2 text-[0.75rem] ${geosus.muted}`}>
          <Eye className="h-3.5 w-3.5" strokeWidth={1.7} aria-hidden />
          <span>Only you can see this · Auto-closing in {countdown}s</span>
        </div>

        <GeoButton variant="solid" size="lg" className="w-full" onClick={onDismiss}>
          I've memorised my word
        </GeoButton>
      </div>
    </div>
  );
}
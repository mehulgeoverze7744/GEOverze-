import { ArrowLeft, Loader2, Settings } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { PageShell } from "@/components/layout/PageShell";
import { AnimatedSection, GeoButton, SectionContainer } from "@/components/shared";
import { SessionHero } from "@/features/play/components/SessionHero";
import { thumbnailForGameType } from "@/features/play/data/sessionArtwork";
import { createImpRoom } from "../data/impRoomApi";
import { GEOSUS_PLAY_ROOT, GEOSUS_PLAY_ROOM } from "../geosusPaths";
import { geosus, geosusPanel } from "../geosusTheme";
import {
  DEFAULT_IMP_CAPACITY,
  IMP_CAPACITY_OPTIONS,
  IMP_CATEGORIES,
  IMP_DIFFICULTIES,
  type ImpCapacity,
  type ImpDifficulty,
  type ImpWordCategory,
} from "../types";

export function ImposterCreateScreen() {
  const navigate = useNavigate();
  const [maxPlayers, setMaxPlayers] = useState<ImpCapacity>(DEFAULT_IMP_CAPACITY);
  const [category, setCategory] = useState<ImpWordCategory | null>(null);
  const [difficulty, setDifficulty] = useState<ImpDifficulty>("medium");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const state = await createImpRoom(maxPlayers, category, difficulty);
      void navigate({
        to: GEOSUS_PLAY_ROOM,
        search: { room: state.room.id, code: state.room.room_code },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create room");
    } finally {
      setCreating(false);
    }
  };

  return (
    <PageShell>
      <SectionContainer
        size="narrow"
        className="pt-[var(--space-section-sm)] pb-[var(--space-section-sm)]"
      >
        <AnimatedSection>
          <Link
            to={GEOSUS_PLAY_ROOT}
            className={geosus.link}
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
            Back
          </Link>
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-sm">
            <SessionHero
              thumbnail={thumbnailForGameType("geography-imposter")}
              className="h-36 sm:h-44"
            />
          </div>
          <span className={`${geosus.chip} mt-5`}>Create room</span>
          <h1 className={`mt-4 text-[clamp(1.6rem,3.5vw,2.4rem)] font-semibold tracking-tight ${geosus.text}`}>
            GeoSus Room
          </h1>
          <p className={`mt-3 text-[0.88rem] leading-relaxed ${geosus.muted}`}>
            Configure your GeoSus room. You will receive a shareable code after creation.
          </p>
        </AnimatedSection>

        <AnimatedSection className="mt-8 space-y-5">
          {/* Max players */}
          <div className={geosusPanel()}>
            <h2 className={`flex items-center gap-2 text-[0.92rem] font-semibold ${geosus.text}`}>
              <Settings className="h-4 w-4 text-[#2563EB]" strokeWidth={1.9} aria-hidden />
              Max players
            </h2>
            <p className={`mt-1.5 text-[0.78rem] ${geosus.muted}`}>Minimum 3 · Maximum 16</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {IMP_CAPACITY_OPTIONS.map((n) => (
                <GeoButton
                  key={n}
                  variant={maxPlayers === n ? "solid" : "outline"}
                  size="sm"
                  onClick={() => setMaxPlayers(n)}
                >
                  {n}
                </GeoButton>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div className={geosusPanel()}>
            <h2 className={`text-[0.92rem] font-semibold ${geosus.text}`}>Difficulty</h2>
            <p className={`mt-1.5 text-[0.78rem] ${geosus.muted}`}>
              Easy uses familiar objects and food. Medium leans on professions and entertainment.
              Hard uses abstract or unusual pairs. The imposter still gets a related decoy word.
            </p>
            <div className="mt-3 flex gap-2">
              {IMP_DIFFICULTIES.map((d) => (
                <GeoButton
                  key={d.value}
                  variant={difficulty === d.value ? "solid" : "outline"}
                  size="sm"
                  onClick={() => setDifficulty(d.value)}
                >
                  {d.label}
                </GeoButton>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className={geosusPanel()}>
            <h2 className={`text-[0.92rem] font-semibold ${geosus.text}`}>Category</h2>
            <p className={`mt-1.5 text-[0.78rem] ${geosus.muted}`}>
              Leave on Mixed to draw from objects, food, animals, entertainment, geography, and more.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {IMP_CATEGORIES.map((cat) => (
                <button
                  key={String(cat.value)}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[0.78rem] text-left transition-all ${
                    category === cat.value
                      ? geosus.selectActive + " text-[#171717]"
                      : geosus.selectIdle
                  }`}
                >
                  <span className="text-base">{cat.emoji}</span>
                  <span className="font-medium">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>
        </AnimatedSection>

        <AnimatedSection className="mt-6">
          <GeoButton
            variant="solid"
            size="xl"
            className="w-full"
            onClick={() => void handleCreate()}
            disabled={creating}
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Creating room…
              </>
            ) : (
              "Create Room"
            )}
          </GeoButton>
        </AnimatedSection>
      </SectionContainer>
    </PageShell>
  );
}

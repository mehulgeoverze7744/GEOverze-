import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useMemo, type ReactNode } from "react";

import { PageShell } from "@/components/layout/PageShell";
import {
  AnimatedSection,
  EmptyState,
  GeoButton,
  SectionContainer,
  SkeletonBlock,
} from "@/components/shared";
import { MetaChip } from "./Badges";
import { CategoryCard } from "./CategoryCard";
import { GameTypeCard } from "./GameTypeCard";
import { QuizCard } from "./QuizCard";
import type { QuizCategory } from "../data/categories";
import { usePublishedQuizzes } from "../hooks/usePublishedQuizzes";
import { categoryMeta, isKnownCategoryId } from "../lib/categoryMeta";
import {
  getRoomCreateCategories,
  getRoomCreateLiveGameTypes,
} from "../lib/roomCreateCategories";

type RoomCreateQuizPickerProps = {
  hubTo: "/ggaming/pvp" | "/ggaming/multiplayer";
  createTo: "/ggaming/pvp/create" | "/ggaming/multiplayer/create";
  category: string | undefined;
  metaChip: string;
  headline: string;
  subtitle: string;
  creatingId: string | null;
  onSelectQuiz: (quizId: string) => void;
  beforeQuizGrid?: ReactNode;
};

/** Category-first quiz discovery for PvP / multiplayer room creation. */
export function RoomCreateQuizPicker({
  hubTo,
  createTo,
  category,
  metaChip,
  headline,
  subtitle,
  creatingId,
  onSelectQuiz,
  beforeQuizGrid,
}: RoomCreateQuizPickerProps) {
  const navigate = useNavigate();
  const { quizzes, loading, error, refetch } = usePublishedQuizzes();

  const browseCategories = useMemo(() => getRoomCreateCategories(), []);
  const liveGameTypes = useMemo(() => getRoomCreateLiveGameTypes(), []);

  const quizCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const quiz of quizzes) {
      counts.set(quiz.categoryId, (counts.get(quiz.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [quizzes]);

  const inCategory = useMemo(
    () => (category ? quizzes.filter((quiz) => quiz.categoryId === category) : []),
    [category, quizzes],
  );

  const openCategory = (picked: QuizCategory) => {
    void navigate({
      to: createTo,
      search: { category: picked.id },
    });
  };

  const backToCategories = () => {
    void navigate({
      to: createTo,
      search: { category: undefined },
    });
  };

  useEffect(() => {
    if (category && !isKnownCategoryId(category)) {
      void navigate({ to: createTo, search: { category: undefined }, replace: true });
    }
  }, [category, createTo, navigate]);

  const showingQuizzes = Boolean(category && isKnownCategoryId(category));
  const { title: categoryTitle, description: categoryDescription } = category
    ? categoryMeta(category)
    : { title: "", description: "" };

  return (
    <PageShell>
      <SectionContainer
        size="wide"
        className="pt-[var(--space-section-sm)] pb-[var(--space-section-sm)]"
      >
        <AnimatedSection>
          {showingQuizzes ? (
            <GeoButton
              type="button"
              variant="dark"
              size="sm"
              className="gap-2"
              onClick={backToCategories}
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
              Back to categories
            </GeoButton>
          ) : (
            <GeoButton asChild variant="dark" size="sm" className="gap-2">
              <Link to={hubTo}>
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                Back
              </Link>
            </GeoButton>
          )}
          <MetaChip tone="bronze" className="mt-5">
            {metaChip}
          </MetaChip>
          <h1 className="mt-4 text-[clamp(1.8rem,4vw,2.7rem)] font-semibold tracking-tight text-foreground">
            {showingQuizzes ? categoryTitle : headline}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-foreground/60 md:text-[0.9rem]">
            {showingQuizzes ? categoryDescription : subtitle}
          </p>
          {showingQuizzes ? (
            <p className="mt-2 text-[0.78rem] text-foreground/50">
              Choose a quiz below — a room is created only after you select one.
            </p>
          ) : null}
        </AnimatedSection>

        {beforeQuizGrid ? (
          <AnimatedSection className="mt-8">{beforeQuizGrid}</AnimatedSection>
        ) : null}

        <AnimatedSection className={beforeQuizGrid ? "mt-10" : "mt-10"}>
          {showingQuizzes && loading && quizzes.length === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonBlock key={i} className="h-52 rounded-2xl" />
              ))}
            </div>
          ) : showingQuizzes && error ? (
            <EmptyState
              title="Could not load quizzes"
              description={error}
              action={
                <GeoButton variant="solid" size="md" onClick={() => void refetch()}>
                  Try again
                </GeoButton>
              }
            />
          ) : showingQuizzes ? (
            inCategory.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {inCategory.map((quiz) => (
                  <div key={quiz.id} className="relative">
                    <QuizCard
                      quiz={quiz}
                      bookmarked={false}
                      onToggleBookmark={() => {}}
                      onPlay={(selected) => onSelectQuiz(selected.id)}
                    />
                    {creatingId === quiz.id ? (
                      <div className="absolute inset-0 grid place-items-center rounded-2xl bg-[oklch(0.12_0.006_60/0.72)]">
                        <Loader2 className="h-6 w-6 animate-spin text-bronze" aria-hidden />
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title={`No ${categoryTitle} quizzes yet`}
                description="Check back soon — new sets appear here as soon as they are published."
                action={
                  <GeoButton variant="solid" size="md" onClick={backToCategories}>
                    Back to categories
                  </GeoButton>
                }
              />
            )
          ) : (
            <div className="space-y-12">
              {liveGameTypes.length > 0 ? (
                <div>
                  <p className="eyebrow">Live games</p>
                  <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    Party &amp; deduction
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/60">
                    Draw &amp; Guess and GeoSus use their own room lobbies — open a game to create or
                    join with a code.
                  </p>
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {liveGameTypes.map((type) => (
                      <GameTypeCard key={type.id} type={type} />
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="eyebrow">Quiz categories</p>
                <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  Published quiz sets
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/60">
                  Pick a category, then choose a quiz to open your PvP or multiplayer room.
                </p>
                {loading && quizzes.length === 0 ? (
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <SkeletonBlock key={i} className="h-52 rounded-2xl" />
                    ))}
                  </div>
                ) : error ? (
                  <div className="mt-6">
                    <EmptyState
                      title="Could not load quizzes"
                      description={error}
                      action={
                        <GeoButton variant="solid" size="md" onClick={() => void refetch()}>
                          Try again
                        </GeoButton>
                      }
                    />
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {browseCategories.map((item) => (
                      <CategoryCard
                        key={item.id}
                        category={item}
                        onPlay={openCategory}
                        actionLabel="View quizzes"
                        availableQuizCount={quizCountByCategory.get(item.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </AnimatedSection>
      </SectionContainer>
    </PageShell>
  );
}
export type FeaturedHeroDestination =
  | { to: "/ggaming/quiz"; search: { quiz: string } }
  | { to: "/ggaming/draw-guess" }
  | { to: "/ggaming/geosus" }
  | { to: "/ggaming/catalogue" }
  | {
      to: "/ggaming/search";
      search: { q: string | undefined; category: string | undefined };
    };

type FeaturedHeroActionInput =
  | { kind: "quiz"; quizId: string }
  | {
      kind: "route";
      to: "/ggaming/search" | "/ggaming/catalogue" | "/ggaming/draw-guess" | "/ggaming/geosus";
      search?: { q: string | undefined; category: string | undefined };
    };

/** Same destinations the PLAY NOW control already uses, per slide. */
export function featuredHeroDestination(slide: {
  action: FeaturedHeroActionInput;
}): FeaturedHeroDestination {
  if (slide.action.kind === "quiz") {
    return { to: "/ggaming/quiz", search: { quiz: slide.action.quizId } };
  }
  if (slide.action.to === "/ggaming/draw-guess") return { to: "/ggaming/draw-guess" };
  if (slide.action.to === "/ggaming/geosus") return { to: "/ggaming/geosus" };
  if (slide.action.to === "/ggaming/catalogue") return { to: "/ggaming/catalogue" };
  return {
    to: slide.action.to,
    search: slide.action.search ?? { q: undefined, category: undefined },
  };
}

export type FeaturedHeroDestination =
  | { to: "/gaming/quiz"; search: { quiz: string } }
  | { to: "/gaming/draw-guess" }
  | { to: "/gaming/geosus" }
  | { to: "/gaming/catalogue" }
  | {
      to: "/gaming/search";
      search: { q: string | undefined; category: string | undefined };
    };

type FeaturedHeroActionInput =
  | { kind: "quiz"; quizId: string }
  | {
      kind: "route";
      to: "/gaming/search" | "/gaming/catalogue" | "/gaming/draw-guess" | "/gaming/geosus";
      search?: { q: string | undefined; category: string | undefined };
    };

/** Same destinations the PLAY NOW control already uses, per slide. */
export function featuredHeroDestination(slide: {
  action: FeaturedHeroActionInput;
}): FeaturedHeroDestination {
  if (slide.action.kind === "quiz") {
    return { to: "/gaming/quiz", search: { quiz: slide.action.quizId } };
  }
  if (slide.action.to === "/gaming/draw-guess") return { to: "/gaming/draw-guess" };
  if (slide.action.to === "/gaming/geosus") return { to: "/gaming/geosus" };
  if (slide.action.to === "/gaming/catalogue") return { to: "/gaming/catalogue" };
  return {
    to: slide.action.to,
    search: slide.action.search ?? { q: undefined, category: undefined },
  };
}

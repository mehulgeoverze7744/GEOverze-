export type FeaturedHeroDestination =
  | { to: "/play/quiz"; search: { quiz: string } }
  | { to: "/play/draw-guess" }
  | { to: "/play/geosus" }
  | { to: "/play/catalogue" }
  | {
      to: "/play/search";
      search: { q: string | undefined; category: string | undefined };
    };

type FeaturedHeroActionInput =
  | { kind: "quiz"; quizId: string }
  | {
      kind: "route";
      to: "/play/search" | "/play/catalogue" | "/play/draw-guess" | "/play/geosus";
      search?: { q: string | undefined; category: string | undefined };
    };

/** Same destinations the PLAY NOW control already uses, per slide. */
export function featuredHeroDestination(slide: {
  action: FeaturedHeroActionInput;
}): FeaturedHeroDestination {
  if (slide.action.kind === "quiz") {
    return { to: "/play/quiz", search: { quiz: slide.action.quizId } };
  }
  if (slide.action.to === "/play/draw-guess") return { to: "/play/draw-guess" };
  if (slide.action.to === "/play/geosus") return { to: "/play/geosus" };
  if (slide.action.to === "/play/catalogue") return { to: "/play/catalogue" };
  return {
    to: slide.action.to,
    search: slide.action.search ?? { q: undefined, category: undefined },
  };
}

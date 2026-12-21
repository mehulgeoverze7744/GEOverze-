import type { DrawPrompt, ImpWordPair } from "../data/partyWordBank.ts";
import type { PartyWordCategory, PartyWordDifficulty } from "../data/partyWordCategories.ts";

export type DrawPickInput = {
  words: readonly DrawPrompt[];
  difficulty: PartyWordDifficulty;
  /** Empty / omitted = mixed (every category). */
  categories?: readonly PartyWordCategory[];
  usedWords?: readonly string[];
  avoidCategory?: PartyWordCategory | null;
  limit?: number;
  random?: () => number;
};

export type ImpPickInput = {
  pairs: readonly ImpWordPair[];
  difficulty: PartyWordDifficulty;
  category?: PartyWordCategory | null;
  usedKeys?: readonly string[];
  avoidCategory?: PartyWordCategory | null;
  random?: () => number;
};

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

function matchingDrawPool(input: DrawPickInput, allowUsed: boolean): DrawPrompt[] {
  const selected = input.categories ?? [];
  const used = new Set((input.usedWords ?? []).map((word) => word.toLowerCase()));
  return input.words.filter((word) => {
    if (word.difficulty !== input.difficulty) return false;
    if (selected.length > 0 && !selected.includes(word.category)) return false;
    if (!allowUsed && used.has(word.word.toLowerCase())) return false;
    return true;
  });
}

function takeDistinctCategories<T extends { category: PartyWordCategory }>(
  pool: readonly T[],
  avoidCategory: PartyWordCategory | null | undefined,
  limit: number,
  random: () => number,
): T[] {
  const preferred = avoidCategory
    ? pool.filter((item) => item.category !== avoidCategory)
    : [...pool];
  const fallback = preferred.length >= limit ? preferred : [...pool];
  const shuffled = shuffle(fallback, random);
  const picked: T[] = [];
  const seen = new Set<PartyWordCategory>();

  for (const item of shuffled) {
    if (seen.has(item.category)) continue;
    picked.push(item);
    seen.add(item.category);
    if (picked.length >= limit) return picked;
  }

  for (const item of shuffled) {
    if (picked.includes(item)) continue;
    picked.push(item);
    if (picked.length >= limit) return picked;
  }

  return picked;
}

/** Mirrors `pick_draw_word_options`: mix categories, skip recent words, avoid last category. */
export function pickDrawWordOptions(input: DrawPickInput): DrawPrompt[] {
  const limit = input.limit ?? 3;
  const random = input.random ?? Math.random;
  const unused = matchingDrawPool(input, false);
  const fromUnused = takeDistinctCategories(unused, input.avoidCategory, limit, random);
  if (fromUnused.length >= Math.min(limit, unused.length) && fromUnused.length > 0) {
    return fromUnused.slice(0, limit);
  }
  const reused = matchingDrawPool(input, true);
  return takeDistinctCategories(reused, input.avoidCategory, limit, random).slice(0, limit);
}

export function impPairKey(pair: Pick<ImpWordPair, "actualWord" | "imposterWord">): string {
  return `${pair.actualWord}::${pair.imposterWord}`;
}

function matchingImpPool(input: ImpPickInput, allowUsed: boolean): ImpWordPair[] {
  const used = new Set(input.usedKeys ?? []);
  return input.pairs.filter((pair) => {
    if (pair.difficulty !== input.difficulty) return false;
    if (input.category && pair.category !== input.category) return false;
    if (!allowUsed && used.has(impPairKey(pair))) return false;
    return true;
  });
}

/** Mirrors `pick_imp_word_pair`: mix categories in Mixed mode, skip recent pairs. */
export function pickImpWordPair(input: ImpPickInput): ImpWordPair | null {
  const random = input.random ?? Math.random;
  const unused = matchingImpPool(input, false);
  const pool = unused.length > 0 ? unused : matchingImpPool(input, true);
  if (pool.length === 0) return null;
  const preferred =
    !input.category && input.avoidCategory
      ? pool.filter((pair) => pair.category !== input.avoidCategory)
      : pool;
  const source = preferred.length > 0 ? preferred : pool;
  return shuffle(source, random)[0] ?? null;
}

export function clueLeaksWord(clue: string, word: string): boolean {
  const clueNorm = clue.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const wordNorm = word.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (!clueNorm || !wordNorm) return false;
  if (clueNorm === wordNorm) return true;
  const wordParts = wordNorm.split(" ").filter((part) => part.length > 3);
  return clueNorm.split(" ").some((part) => part === wordNorm || wordParts.includes(part));
}

export function pairCluesAreSafe(pair: ImpWordPair): boolean {
  return (
    pair.actualClues.every((clue) => !clueLeaksWord(clue, pair.actualWord)) &&
    pair.imposterClues.every((clue) => !clueLeaksWord(clue, pair.imposterWord))
  );
}

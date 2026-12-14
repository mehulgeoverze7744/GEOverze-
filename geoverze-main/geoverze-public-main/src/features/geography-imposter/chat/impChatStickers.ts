export type ImpStickerCategory =
  "geosus" | "reactions" | "gaming" | "celebrations" | "funny" | "expressions";

export type ImpStickerDef = {
  id: string;
  label: string;
  category: ImpStickerCategory;
  src: string;
  alt: string;
};

const BASE = "/assets/play/geosus-stickers";

/** Keep IDs in sync with `is_valid_imp_sticker_id` in Supabase. */
export const IMP_STICKER_LIBRARY: ImpStickerDef[] = [
  {
    id: "geosus-detective",
    label: "Detective",
    category: "geosus",
    src: `${BASE}/geosus-detective.svg`,
    alt: "GeoSus detective with magnifying glass",
  },
  {
    id: "geosus-globe-wink",
    label: "Globe wink",
    category: "geosus",
    src: `${BASE}/geosus-globe-wink.svg`,
    alt: "Winking globe character",
  },
  {
    id: "geosus-map-zoom",
    label: "Map zoom",
    category: "geosus",
    src: "/assets/play/geography-imposter-thumbnail.jpg",
    alt: "GeoSus map zoom artwork",
  },
  {
    id: "react-laugh",
    label: "LOL",
    category: "reactions",
    src: `${BASE}/react-laugh.svg`,
    alt: "Laughing reaction",
  },
  {
    id: "react-shock",
    label: "Shocked",
    category: "reactions",
    src: `${BASE}/react-shock.svg`,
    alt: "Shocked reaction",
  },
  {
    id: "react-thumbs-up",
    label: "Thumbs up",
    category: "reactions",
    src: `${BASE}/react-thumbs-up.svg`,
    alt: "Thumbs up",
  },
  {
    id: "react-facepalm",
    label: "Facepalm",
    category: "reactions",
    src: `${BASE}/react-facepalm.svg`,
    alt: "Facepalm",
  },
  { id: "game-gg", label: "GG", category: "gaming", src: `${BASE}/game-gg.svg`, alt: "Good game" },
  {
    id: "game-sus",
    label: "Sus",
    category: "gaming",
    src: `${BASE}/game-sus.svg`,
    alt: "Suspicious",
  },
  {
    id: "game-clutch",
    label: "Clutch",
    category: "gaming",
    src: `${BASE}/game-clutch.svg`,
    alt: "Clutch play",
  },
  {
    id: "celebrate-trophy",
    label: "Trophy",
    category: "celebrations",
    src: `${BASE}/celebrate-trophy.svg`,
    alt: "Trophy",
  },
  {
    id: "celebrate-party",
    label: "Party",
    category: "celebrations",
    src: `${BASE}/celebrate-party.svg`,
    alt: "Party popper",
  },
  {
    id: "celebrate-fire",
    label: "On fire",
    category: "celebrations",
    src: `${BASE}/celebrate-fire.svg`,
    alt: "Fire streak",
  },
  {
    id: "funny-noodles",
    label: "Noodles",
    category: "funny",
    src: `${BASE}/funny-noodles.svg`,
    alt: "Silly noodles",
  },
  {
    id: "funny-derp",
    label: "Derp",
    category: "funny",
    src: `${BASE}/funny-derp.svg`,
    alt: "Derp face",
  },
  {
    id: "expr-thinking",
    label: "Thinking",
    category: "expressions",
    src: `${BASE}/expr-thinking.svg`,
    alt: "Thinking",
  },
  {
    id: "expr-sleepy",
    label: "Sleepy",
    category: "expressions",
    src: `${BASE}/expr-sleepy.svg`,
    alt: "Sleepy",
  },
];

export const IMP_STICKER_BY_ID: Record<string, ImpStickerDef> = Object.fromEntries(
  IMP_STICKER_LIBRARY.map((s) => [s.id, s]),
);

export const IMP_STICKER_CATEGORY_LABELS: Record<ImpStickerCategory, string> = {
  geosus: "GeoSus",
  reactions: "Reactions",
  gaming: "Gaming",
  celebrations: "Celebrations",
  funny: "Funny",
  expressions: "Expressions",
};

export function isValidImpStickerId(id: string): boolean {
  return id in IMP_STICKER_BY_ID;
}

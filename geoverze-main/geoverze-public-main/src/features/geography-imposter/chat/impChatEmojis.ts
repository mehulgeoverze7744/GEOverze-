const RECENT_KEY = "geosus-imp-chat-recent-emojis";
const RECENT_LIMIT = 24;

export const IMP_EMOJI_CATEGORIES: { id: string; label: string; emojis: string[] }[] = [
  {
    id: "recent",
    label: "Recent",
    emojis: [],
  },
  {
    id: "faces",
    label: "Faces",
    emojis: ["😀", "😂", "🤣", "😊", "😎", "🥳", "🤔", "😮", "😱", "🙄", "😴", "🤫"],
  },
  {
    id: "reactions",
    label: "Reactions",
    emojis: ["👍", "👎", "👏", "🙌", "🔥", "💯", "❤️", "💀", "🎯", "✅", "❌", "👀"],
  },
  {
    id: "gaming",
    label: "Gaming",
    emojis: ["🎮", "🏆", "🥇", "⚔️", "🕹️", "🎲", "🃏", "🧠", "🗺️", "🧭", "🔍", "🚨"],
  },
  {
    id: "geo",
    label: "Geo",
    emojis: ["🌍", "🌎", "🌏", "🗼", "🏔️", "🏝️", "🏛️", "🚀", "🛰️", "🌋", "🏜️", "🧊"],
  },
  {
    id: "symbols",
    label: "Symbols",
    emojis: ["⭐", "✨", "💬", "❓", "❗", "‼️", "⏳", "⌛", "🔔", "📍", "🧩", "🎉"],
  },
];

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e): e is string => typeof e === "string").slice(0, RECENT_LIMIT);
  } catch {
    return [];
  }
}

export function impChatRecentEmojis(): string[] {
  return readRecent();
}

export function recordImpChatEmoji(emoji: string): void {
  if (!emoji) return;
  const next = [emoji, ...readRecent().filter((e) => e !== emoji)].slice(0, RECENT_LIMIT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* quota / private mode */
  }
}

export function impEmojiCategoriesWithRecent(): typeof IMP_EMOJI_CATEGORIES {
  const recent = readRecent();
  return IMP_EMOJI_CATEGORIES.map((cat) =>
    cat.id === "recent"
      ? { ...cat, emojis: recent.length ? recent : ["👍", "😂", "🔥", "🗺️"] }
      : cat,
  );
}

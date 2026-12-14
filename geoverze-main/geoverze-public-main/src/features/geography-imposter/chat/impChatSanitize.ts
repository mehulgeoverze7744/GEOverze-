/** Strip control characters; preserve Unicode emoji, tab, and newline. */
export function sanitizeImpChatText(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const isAllowed = code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    if (isAllowed) out += ch;
  }
  return out.trim();
}

export const IMP_CHAT_TEXT_MAX = 200;
export const IMP_CHAT_EMOJI_MAX = 64;

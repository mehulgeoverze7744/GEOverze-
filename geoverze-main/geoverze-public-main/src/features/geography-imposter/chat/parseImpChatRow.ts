import type { ImpChatMessage, ImpChatMessageKind } from "../types";

export function parseImpChatRow(row: Record<string, unknown>): ImpChatMessage | null {
  const id = row.id;
  const user_id = row.user_id;
  const body = row.body;
  const created_at = row.created_at;
  if (typeof id !== "string" || typeof user_id !== "string" || typeof created_at !== "string") {
    return null;
  }

  const kindRaw = row.kind;
  const kind: ImpChatMessageKind | undefined =
    kindRaw === "text" || kindRaw === "emoji" || kindRaw === "sticker" || kindRaw === "reply"
      ? kindRaw
      : undefined;

  const sticker_id =
    typeof row.sticker_id === "string"
      ? row.sticker_id
      : row.sticker_id === null
        ? null
        : undefined;

  let reply_to: ImpChatMessage["reply_to"] = null;
  const replyRaw = row.reply_to;
  if (replyRaw && typeof replyRaw === "object" && replyRaw !== null) {
    const r = replyRaw as Record<string, unknown>;
    if (typeof r.id === "string" && typeof r.user_id === "string") {
      reply_to = {
        id: r.id,
        user_id: r.user_id,
        body_preview: typeof r.body_preview === "string" ? r.body_preview : "",
      };
    }
  } else if (typeof row.reply_to_id === "string" && typeof row.reply_to_user_id === "string") {
    reply_to = {
      id: row.reply_to_id,
      user_id: row.reply_to_user_id,
      body_preview: typeof row.reply_to_body_preview === "string" ? row.reply_to_body_preview : "",
    };
  }

  return {
    id,
    user_id,
    body: typeof body === "string" ? body : "",
    created_at,
    ...(kind ? { kind } : {}),
    ...(sticker_id !== undefined ? { sticker_id } : {}),
    ...(reply_to ? { reply_to } : {}),
  };
}

import { CornerUpLeft, Send, Smile, Sticker, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { GeoButton } from "@/components/shared";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

import {
  IMP_CHAT_EMOJI_MAX,
  IMP_CHAT_TEXT_MAX,
  sanitizeImpChatText,
} from "../chat/impChatSanitize";
import { impEmojiCategoriesWithRecent, recordImpChatEmoji } from "../chat/impChatEmojis";
import {
  IMP_STICKER_CATEGORY_LABELS,
  IMP_STICKER_LIBRARY,
  IMP_STICKER_BY_ID,
  isValidImpStickerId,
  type ImpStickerCategory,
} from "../chat/impChatStickers";
import {
  lockWindowScrollY,
  restoreWindowScrollY,
  scrollListToBottom,
  scrollListToChild,
} from "../chat/chatScrollUtils";
import { shouldAutoScrollChatOnUpdate } from "../chat/chatScrollPolicy";
import { useMobileChatViewport } from "../chat/useMobileChatViewport";
import { sendImpMessage } from "../data/impRoomApi";
import type { ImpChatMessage, ImpParticipant } from "../types";

type PickerMode = "emoji" | "sticker" | null;

type ImpDiscussionChatProps = {
  roomId: string;
  chat: ImpChatMessage[];
  participants: ImpParticipant[];
  myUserId: string;
  className?: string;
};

function displayKind(msg: ImpChatMessage): string {
  return msg.kind ?? (msg.reply_to ? "reply" : "text");
}

function previewText(msg: ImpChatMessage): string {
  if (displayKind(msg) === "sticker") return "[Sticker]";
  return msg.body;
}

export function ImpDiscussionChat({
  roomId,
  chat,
  participants,
  myUserId,
  className,
}: ImpDiscussionChatProps) {
  const isMobile = useIsMobile();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ImpChatMessage | null>(null);
  const [picker, setPicker] = useState<PickerMode>(null);
  const [stickerTab, setStickerTab] = useState<ImpStickerCategory>("geosus");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stickToBottomRef = useRef(true);
  const messageRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const lastChatLenRef = useRef(chat.length);
  const pageScrollLockRef = useRef(0);
  const { keyboardInset, onInputFocus, onInputBlur } = useMobileChatViewport(isMobile);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const grew = chat.length > lastChatLenRef.current;
    const lastMessage = chat.length > 0 ? chat[chat.length - 1] : undefined;
    const shouldScroll = shouldAutoScrollChatOnUpdate({
      messageCountGrew: grew,
      stickToBottom: stickToBottomRef.current,
      lastMessageUserId: lastMessage?.user_id,
      myUserId,
    });
    lastChatLenRef.current = chat.length;
    if (!shouldScroll) return;

    const scrollY = lockWindowScrollY();
    const run = () => {
      scrollListToBottom(el, grew ? "smooth" : "auto");
      restoreWindowScrollY(scrollY);
    };
    run();
    requestAnimationFrame(run);
    requestAnimationFrame(() => restoreWindowScrollY(scrollY));
  }, [chat, myUserId]);

  const getName = useCallback(
    (uid: string) => participants.find((p) => p.user_id === uid)?.display_name ?? "Unknown",
    [participants],
  );

  const scrollToMessage = useCallback((id: string) => {
    const container = listRef.current;
    const el = messageRefs.current.get(id);
    if (!container || !el) return;
    stickToBottomRef.current = false;
    const scrollY = lockWindowScrollY();
    scrollListToChild(container, el, "center");
    restoreWindowScrollY(scrollY);
    setHighlightId(id);
    window.setTimeout(() => setHighlightId(null), 1600);
  }, []);

  const sendPayload = async (payload: Parameters<typeof sendImpMessage>[1]) => {
    if (sending) return;
    setSending(true);
    stickToBottomRef.current = true;
    const scrollY = lockWindowScrollY();
    try {
      await sendImpMessage(roomId, payload);
      setInput("");
      setReplyTo(null);
      setPicker(null);
      restoreWindowScrollY(scrollY);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setSending(false);
    }
  };

  const sendText = async () => {
    const body = sanitizeImpChatText(input);
    if (!body) return;
    if (body.length > IMP_CHAT_TEXT_MAX) {
      toast.error(`Message too long (max ${IMP_CHAT_TEXT_MAX} characters)`);
      return;
    }
    if (replyTo) {
      await sendPayload({ kind: "reply", body, replyToId: replyTo.id });
      return;
    }
    const emojiHeavy = [...body].length <= 8 && /\p{Extended_Pictographic}/u.test(body);
    await sendPayload({
      kind: emojiHeavy && body.length <= IMP_CHAT_EMOJI_MAX ? "emoji" : "text",
      body,
    });
  };

  const insertEmoji = (emoji: string) => {
    recordImpChatEmoji(emoji);
    setInput((prev) => sanitizeImpChatText(prev + emoji).slice(0, IMP_CHAT_TEXT_MAX));
    if (isMobile) setPicker(null);
  };

  const sendEmojiOnly = async (emoji: string) => {
    recordImpChatEmoji(emoji);
    await sendPayload({ kind: "emoji", body: emoji });
  };

  const sendSticker = async (stickerId: string) => {
    if (!isValidImpStickerId(stickerId)) {
      toast.error("Unknown sticker");
      return;
    }
    await sendPayload({ kind: "sticker", stickerId });
  };

  const emojiGrid = (
    <div className="max-h-[min(280px,45vh)] overflow-y-auto overscroll-contain">
      {impEmojiCategoriesWithRecent().map((cat) =>
        cat.emojis.length === 0 ? null : (
          <div key={cat.id} className="mb-3">
            <p className="mb-1.5 text-[0.65rem] font-semibold uppercase tracking-wider text-foreground/45">
              {cat.label}
            </p>
            <div className="grid grid-cols-8 gap-0.5 sm:grid-cols-9">
              {cat.emojis.map((emoji) => (
                <button
                  key={`${cat.id}-${emoji}`}
                  type="button"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-xl transition-colors hover:bg-foreground/10"
                  onClick={() => insertEmoji(emoji)}
                  onDoubleClick={() => void sendEmojiOnly(emoji)}
                  aria-label={`Insert ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ),
      )}
    </div>
  );

  const stickerGrid = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(IMP_STICKER_CATEGORY_LABELS) as ImpStickerCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setStickerTab(cat)}
            className={cn(
              "rounded-full px-2.5 py-1 text-[0.68rem] font-medium transition-colors",
              stickerTab === cat
                ? "bg-[#2563EB]/15 text-[#171717]"
                : "bg-[#F5F6F7] text-[#667085] hover:bg-[#E5E7EB]/80",
            )}
          >
            {IMP_STICKER_CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>
      <div className="grid max-h-[min(240px,40vh)] grid-cols-4 gap-2 overflow-y-auto overscroll-contain sm:grid-cols-5">
        {IMP_STICKER_LIBRARY.filter((s) => s.category === stickerTab).map((sticker) => (
          <button
            key={sticker.id}
            type="button"
            title={sticker.label}
            onClick={() => void sendSticker(sticker.id)}
            className="flex aspect-square items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-1.5 transition-colors hover:border-[#2563EB]/35 hover:bg-[#2563EB]/5"
          >
            <img
              src={sticker.src}
              alt=""
              className="max-h-full max-w-full object-contain"
              draggable={false}
            />
          </button>
        ))}
      </div>
    </div>
  );

  const pickerBody = picker === "emoji" ? emojiGrid : picker === "sticker" ? stickerGrid : null;

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-2 overflow-hidden", className)}>
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label="Discussion messages"
        className="imp-chat-message-list min-h-[10rem] flex-1 space-y-2 overflow-y-auto overscroll-y-contain [overflow-anchor:none] rounded-xl border border-[#E5E7EB] bg-white p-3 touch-pan-y"
        onScroll={(event) => {
          const el = event.currentTarget;
          stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 56;
        }}
      >
        {chat.length === 0 && (
          <p className="py-6 text-center text-[0.78rem] text-[#667085]">
            No messages yet. Start the discussion!
          </p>
        )}
        {chat.map((msg) => {
          const isMe = msg.user_id === myUserId;
          const kind = displayKind(msg);
          const isReply = kind === "reply" || Boolean(msg.reply_to);
          const sticker =
            kind === "sticker" && msg.sticker_id ? IMP_STICKER_BY_ID[msg.sticker_id] : undefined;

          return (
            <div
              key={msg.id}
              ref={(node) => {
                if (node) messageRefs.current.set(msg.id, node);
                else messageRefs.current.delete(msg.id);
              }}
              data-message-id={msg.id}
              className={cn(
                "group flex flex-col transition-colors duration-500",
                isMe ? "items-end" : "items-start",
                highlightId === msg.id && "rounded-lg bg-[#2563EB]/10 ring-1 ring-[#2563EB]/25",
              )}
            >
              {!isMe && (
                <span className="mb-0.5 px-1 text-[0.68rem] font-medium text-[#667085]">
                  {getName(msg.user_id)}
                </span>
              )}
              <div className="relative max-w-[88%]">
                <button
                  type="button"
                  aria-label="Reply to message"
                  onClick={() => setReplyTo(msg)}
                  className={cn(
                    "absolute -top-1 z-10 rounded-full border border-foreground/10 bg-background/90 p-1 text-foreground/50 opacity-0 shadow-sm transition-opacity hover:text-foreground group-hover:opacity-100",
                    isMe ? "-left-8" : "-right-8",
                  )}
                >
                  <CornerUpLeft className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
                <div
                  className={cn(
                    "overflow-hidden rounded-2xl text-[0.84rem] leading-snug",
                    isReply && "border-l-2 border-[#2563EB]/40",
                    isMe
                      ? "rounded-tr-sm bg-[#2563EB]/15 text-[#171717]"
                      : "rounded-tl-sm bg-[#F5F6F7] text-[#171717]",
                    kind === "sticker" ? "px-2 py-2" : "px-3 py-2",
                  )}
                >
                  {msg.reply_to ? (
                    <button
                      type="button"
                      onClick={() => scrollToMessage(msg.reply_to!.id)}
                      className="mb-1.5 w-full rounded-lg bg-black/5 px-2 py-1 text-left text-[0.72rem] text-foreground/55 transition-colors hover:bg-black/10"
                    >
                      <span className="font-semibold text-foreground/70">
                        {getName(msg.reply_to.user_id)}
                      </span>
                      <span className="line-clamp-2">{msg.reply_to.body_preview}</span>
                    </button>
                  ) : null}
                  {kind === "sticker" && sticker ? (
                    <img
                      src={sticker.src}
                      alt={sticker.alt}
                      className="mx-auto h-24 w-24 object-contain sm:h-28 sm:w-28"
                      draggable={false}
                    />
                  ) : (
                    <p
                      className={cn(
                        "whitespace-pre-wrap break-words",
                        kind === "emoji" && "text-2xl leading-tight",
                      )}
                    >
                      {msg.body}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {replyTo ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#2563EB]/25 bg-[#2563EB]/8 px-3 py-2 text-[0.75rem]">
          <div className="min-w-0 flex-1 border-l-2 border-[#2563EB]/40 pl-2">
            <p className="font-semibold text-[#171717]">
              Replying to {getName(replyTo.user_id)}
            </p>
            <p className="line-clamp-1 text-[#667085]">{previewText(replyTo)}</p>
          </div>
          <button
            type="button"
            aria-label="Cancel reply"
            onClick={() => setReplyTo(null)}
            className="shrink-0 rounded-full p-1 text-foreground/45 hover:bg-foreground/10 hover:text-foreground"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>
      ) : null}

      <div
        className="imp-chat-composer shrink-0 flex items-center gap-1.5 sm:gap-2"
        style={
          isMobile && keyboardInset > 0
            ? { paddingBottom: `max(0px, ${keyboardInset}px)` }
            : undefined
        }
      >
        {isMobile ? (
          <>
            <GeoButton
              type="button"
              variant="ghost"
              size="md"
              className="shrink-0 px-2.5"
              aria-label="Open emoji picker"
              onClick={() => {
                pageScrollLockRef.current = lockWindowScrollY();
                setPicker((p) => (p === "emoji" ? null : "emoji"));
                requestAnimationFrame(() => restoreWindowScrollY(pageScrollLockRef.current));
              }}
            >
              <Smile className="h-5 w-5" strokeWidth={1.8} />
            </GeoButton>
            <GeoButton
              type="button"
              variant="ghost"
              size="md"
              className="shrink-0 px-2.5"
              aria-label="Open sticker picker"
              onClick={() => {
                pageScrollLockRef.current = lockWindowScrollY();
                setPicker((p) => (p === "sticker" ? null : "sticker"));
                requestAnimationFrame(() => restoreWindowScrollY(pageScrollLockRef.current));
              }}
            >
              <Sticker className="h-5 w-5" strokeWidth={1.8} />
            </GeoButton>
          </>
        ) : (
          <>
            <Popover
              open={picker === "emoji"}
              onOpenChange={(open) => setPicker(open ? "emoji" : null)}
            >
              <PopoverTrigger asChild>
                <GeoButton
                  type="button"
                  variant="ghost"
                  size="md"
                  className="shrink-0 px-2.5"
                  aria-label="Open emoji picker"
                >
                  <Smile className="h-5 w-5" strokeWidth={1.8} />
                </GeoButton>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="start"
                sideOffset={8}
                className="w-[min(340px,calc(100vw-2rem))] border-foreground/10 p-3"
              >
                {emojiGrid}
              </PopoverContent>
            </Popover>
            <Popover
              open={picker === "sticker"}
              onOpenChange={(open) => setPicker(open ? "sticker" : null)}
            >
              <PopoverTrigger asChild>
                <GeoButton
                  type="button"
                  variant="ghost"
                  size="md"
                  className="shrink-0 px-2.5"
                  aria-label="Open sticker picker"
                >
                  <Sticker className="h-5 w-5" strokeWidth={1.8} />
                </GeoButton>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                align="start"
                sideOffset={8}
                className="w-[min(360px,calc(100vw-2rem))] border-foreground/10 p-3"
              >
                {stickerGrid}
              </PopoverContent>
            </Popover>
          </>
        )}

        <input
          ref={inputRef}
          type="text"
          enterKeyHint="send"
          className="min-w-0 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-base text-[#171717] placeholder:text-[#667085]/50 focus:border-[#2563EB]/40 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 sm:text-sm"
          placeholder={replyTo ? "Write your reply…" : "Type a message…"}
          maxLength={IMP_CHAT_TEXT_MAX}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onFocus={onInputFocus}
          onBlur={onInputBlur}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void sendText();
            }
          }}
          disabled={sending}
        />
        <GeoButton
          variant="solid"
          size="md"
          className="shrink-0"
          onClick={() => void sendText()}
          disabled={!input.trim() || sending}
          aria-label="Send message"
        >
          <Send className="h-4 w-4" strokeWidth={1.9} aria-hidden />
        </GeoButton>
      </div>

      <Sheet
        open={isMobile && picker !== null}
        onOpenChange={(open) => {
          if (open) {
            pageScrollLockRef.current = lockWindowScrollY();
          } else {
            setPicker(null);
            restoreWindowScrollY(pageScrollLockRef.current);
          }
        }}
      >
        <SheetContent
          side="bottom"
          className="max-h-[min(70vh,520px)] rounded-t-2xl px-4 pb-6 pt-4"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <SheetHeader className="pb-2 text-left">
            <SheetTitle className="text-base">
              {picker === "emoji" ? "Emoji" : picker === "sticker" ? "Stickers" : "Chat"}
            </SheetTitle>
          </SheetHeader>
          {pickerBody}
        </SheetContent>
      </Sheet>
    </div>
  );
}

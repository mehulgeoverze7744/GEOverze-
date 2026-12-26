/** Whether a chat list update should trigger auto-scroll to the latest message. */
export function shouldAutoScrollChatOnUpdate(options: {
  messageCountGrew: boolean;
  stickToBottom: boolean;
  lastMessageUserId: string | undefined;
  myUserId: string;
}): boolean {
  if (!options.messageCountGrew) return options.stickToBottom;
  if (options.stickToBottom) return true;
  return options.lastMessageUserId === options.myUserId;
}
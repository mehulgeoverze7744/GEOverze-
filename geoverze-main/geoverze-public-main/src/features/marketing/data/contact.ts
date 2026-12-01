export type ContactChannel = {
  id: "general";
  emoji: string;
  title: string;
  description: string;
  href: string;
};

export const contactChannels: ContactChannel[] = [
  {
    id: "general",
    emoji: "✉️",
    title: "General",
    description: "support@gvrze.com",
    href: "mailto:support@gvrze.com",
  },
];
import { companyPhone } from "@/config/site";

export type ContactChannel = {
  id: "phone" | "general";
  emoji: string;
  title: string;
  description: string;
  href: string;
};

export const contactChannels: ContactChannel[] = [
  {
    id: "phone",
    emoji: "📞",
    title: "Phone",
    description: companyPhone.phoneDisplay,
    href: `tel:${companyPhone.phoneTel}`,
  },
  {
    id: "general",
    emoji: "✉️",
    title: "General",
    description: "support@gvrze.com",
    href: "mailto:support@gvrze.com",
  },
];
import type {
  ActiveSession,
  AuditEvent,
  NotificationTemplate,
  PlatformSettings,
} from "@/features/ops/types";

export interface AuditSummary {
  total: number;
  denied: number;
  failed: number;
  actors: number;
  last24h: number;
}

export function summarizeAudit(list: AuditEvent[]): AuditSummary {
  const cutoff = Date.now() - 86400000;
  return {
    total: list.length,
    denied: list.filter((event) => event.result === "denied").length,
    failed: list.filter((event) => event.result === "failed").length,
    actors: new Set(list.map((event) => event.actor)).size,
    last24h: list.filter((event) => Date.parse(event.at) >= cutoff).length,
  };
}

/** Static compose helpers — not usage statistics. */
export const notificationTemplates: NotificationTemplate[] = [
  {
    id: "TPL-01",
    name: "Maintenance window",
    type: "announcement",
    channel: "In-app",
    subject: "Scheduled maintenance on {{date}}",
    body: "GVRZE will be unavailable from {{start}} to {{end}} while we ship improvements.",
    updatedAt: "",
    usageCount: 0,
  },
  {
    id: "TPL-02",
    name: "Creator approved",
    type: "success",
    channel: "Email",
    subject: "You are now a verified GVRZE creator",
    body: "Congratulations {{creator}} — your verification is complete and publishing is unlocked.",
    updatedAt: "",
    usageCount: 0,
  },
  {
    id: "TPL-03",
    name: "Content removed",
    type: "warning",
    channel: "In-app",
    subject: "Your content was removed",
    body: "The item {{target}} was removed after a moderation review for {{reason}}.",
    updatedAt: "",
    usageCount: 0,
  },
  {
    id: "TPL-04",
    name: "Incident alert",
    type: "alert",
    channel: "Push",
    subject: "Service disruption",
    body: "We are investigating an incident affecting {{service}}. Follow status for updates.",
    updatedAt: "",
    usageCount: 0,
  },
  {
    id: "TPL-05",
    name: "Credit balance reset",
    type: "announcement",
    channel: "Email",
    subject: "Your monthly GEOcredits have refreshed",
    body: "{{credits}} credits were added to your balance for {{month}}.",
    updatedAt: "",
    usageCount: 0,
  },
];

/** Admin session listing is not stored in Postgres. */
export const activeSessions: ActiveSession[] = [];

export const defaultSettings: PlatformSettings = {
  platformName: "GVRZE",
  supportEmail: "support@geoverze.io",
  defaultLocale: "en-US",
  timezone: "UTC",
  tagline: "Explore the world, one question at a time.",
  primaryColor: "#B07A3C",
  logoUrl: "https://cdn.geoverze.io/brand/logo.svg",
  maintenanceMode: false,
  maintenanceNote: "",
  signupsOpen: true,
  quizMaxQuestions: 40,
  quizTimeLimit: 20,
  quizAutoPublish: false,
  rewardApprovalRequired: true,
  rewardMonthlyCap: 5,
  creditDailyCap: 500,
  creditExpiryDays: 365,
  creditResetCadence: "Monthly",
  trialDays: 14,
  gracePeriodDays: 7,
  proratedUpgrades: true,
  autoModeration: true,
  reportThreshold: 5,
  profanityFilter: true,
  requireMfa: true,
  ipAllowlist: false,
  sessionMinutes: 60,
};

export const featureFlags = [
  {
    id: "f1",
    name: "Creator marketplace",
    description: "Public creator storefronts",
    on: true,
    rollout: "100%",
  },
  {
    id: "f2",
    name: "Map-pin questions",
    description: "Interactive map answer type",
    on: true,
    rollout: "100%",
  },
  {
    id: "f3",
    name: "Live tournaments",
    description: "Scheduled realtime events",
    on: false,
    rollout: "0%",
  },
  {
    id: "f4",
    name: "AI question drafting",
    description: "Assisted question authoring",
    on: false,
    rollout: "10% internal",
  },
  {
    id: "f5",
    name: "Credit auto top-up",
    description: "Recurring credit purchases",
    on: true,
    rollout: "25%",
  },
  {
    id: "f6",
    name: "GVRZE Library comments",
    description: "Reader discussion threads",
    on: false,
    rollout: "Beta cohort",
  },
];

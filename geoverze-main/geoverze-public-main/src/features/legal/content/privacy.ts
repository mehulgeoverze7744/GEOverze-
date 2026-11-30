import { legalConfig } from "../legal-config";
import type { LegalSection } from "../types";

export const privacySections: LegalSection[] = [
  {
    id: "introduction",
    title: "Introduction",
    blocks: [
      {
        kind: "p",
        text: `GVRZE (“we”, “us”) operates gvrze.com, a geography learning platform with quizzes, the GVRZE Library, community features, membership plans, credits and rewards, and Gstore merchandise. This Privacy Policy explains how we collect, use, store, and share personal information when you visit the site, create an account, play, purchase, or contact us.`,
      },
      {
        kind: "p",
        text: "It applies to visitors, registered users, membership subscribers, Gstore customers, and anyone who emails support. By using GVRZE you acknowledge this policy. Where the law requires separate consent, we will seek it.",
      },
    ],
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    blocks: [
      {
        kind: "p",
        text: "What we collect depends on what you use. We collect only what is reasonably needed to operate the feature you choose.",
      },
      {
        kind: "list",
        items: [
          "Account: name, username, email address, password (stored through our authentication provider), country, profile fields you add, and age bracket where the product asks whether you are 18 or older.",
          "Authentication: sign-in events, session identifiers, and, if you use Google sign-in when enabled, information Google shares with us (such as name, email address, and profile image) through Google OAuth.",
          "Platform activity: quiz attempts, scores, streaks, achievements, progress, credits and credit transactions, leaderboard-related data, library views, likes and bookmarks, and community posts or interactions you submit.",
          "Membership: plan tier, billing interval, subscription status, renewal and cancellation flags, and payment references returned by our payment provider (not full card numbers).",
          "Gstore: customer name, email address, mobile number, delivery name and address, city, state, PIN code, country (India), product selections (including size and colour), order numbers, amounts, payment status, shipment status, courier references, and AWB/tracking information when available.",
          "Support: information you include in emails to support@gvrze.com.",
          "Technical: browser and device data needed to deliver pages, security logs, and preferences stored in your browser (including sign-in state via Supabase client storage).",
        ],
      },
    ],
  },
  {
    id: "how-we-use",
    title: "How we use information",
    blocks: [
      {
        kind: "p",
        text: "We use information to provide and improve the service, including to authenticate you, run quizzes and multiplayer modes, record progress and achievements, operate credits and rewards, enforce plan entitlements, process membership billing when enabled, create and fulfil Gstore orders, send transactional messages, prevent abuse and fraud, respond to support requests, and comply with law.",
      },
      {
        kind: "p",
        text: "We do not use your personal information for third-party advertising profiles. Optional analytics preference exists in settings and is off by default; turning it on does not by itself connect a separate advertising network unless we later describe one on this page.",
      },
    ],
  },
  {
    id: "sharing",
    title: "Sharing and service providers",
    blocks: [
      {
        kind: "p",
        text: "We use trusted providers to run GVRZE. They process information only as needed for their role:",
      },
      {
        kind: "list",
        items: [
          "Supabase — authentication, database, and application storage for account and platform data.",
          "Google — OAuth sign-in when that provider is enabled on the authentication service.",
          "Razorpay — payment processing for Gstore orders and membership checkout when Razorpay is configured (including order and subscription identifiers and payment status). Full card numbers, UPI credentials, and net-banking credentials are handled by Razorpay; we do not store them in our own database.",
          "Shiprocket — shipping fulfilment, courier assignment, AWB generation, and shipment tracking for physical Gstore orders when a shipment is created.",
          "Resend — transactional email (such as order and shipment updates) when Resend is configured with an API key.",
          "Website hosting and infrastructure — delivery of the site and related technical logs.",
        ],
      },
      {
        kind: "p",
        text: "We may disclose information if required by law, to protect users and the service, to investigate abuse, or to establish or defend legal claims. We do not sell personal information.",
      },
    ],
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    blocks: [
      {
        kind: "p",
        text: "Sign-in state and some preferences are stored in browser local storage through the Supabase client so your session can persist across page loads. These are functional, not advertising cookies.",
      },
      {
        kind: "p",
        text: "You can clear site data in your browser settings. Clearing it will sign you out and remove locally stored preferences.",
      },
    ],
  },
  {
    id: "retention-security",
    title: "Retention and security",
    blocks: [
      {
        kind: "p",
        text: "We keep information while your account is active and as needed to operate features, meet legal or accounting duties, resolve disputes, and prevent fraud. We do not publish a fixed retention schedule for every data type.",
      },
      {
        kind: "p",
        text: "Access to application data is restricted through authentication and database rules. No method of transmission or storage is completely secure. We work to protect information but cannot guarantee that unauthorised access will never occur.",
      },
    ],
  },
  {
    id: "rights",
    title: "Your rights and account deletion",
    blocks: [
      {
        kind: "p",
        text: `You may request access, correction, or deletion of personal information, or raise another privacy right available to you under applicable law, by emailing ${legalConfig.privacyEmail}. Describe your request clearly so we can verify your account.`,
      },
      {
        kind: "p",
        text: "There may not be an in-product delete-account control for every data type. We handle deletion requests through support. Some records may be retained where law, accounting, fraud prevention, security, or an unresolved dispute requires it. Deleting an account does not remove content that others have already received lawfully, such as a public community post.",
      },
      {
        kind: "p",
        text: "You can correct profile fields the product lets you edit. You may decline optional information that a screen does not require.",
      },
    ],
  },
  {
    id: "grievances",
    title: "Privacy grievances",
    blocks: [
      {
        kind: "p",
        text: `If you believe we have processed your personal information inconsistently with this policy or applicable law, contact ${legalConfig.privacyEmail} with “Privacy grievance” in the subject line. We will acknowledge genuine grievances and work to resolve them within a reasonable time. Applicable law may provide additional rights and forums, including under the Digital Personal Data Protection Act, 2023 and rules when in force.`,
      },
    ],
  },
  {
    id: "children",
    title: "Children’s privacy",
    blocks: [
      {
        kind: "p",
        text: "Prize-based competitive modes are limited to users who confirm they are 18 or older. Educational quizzes, the library, and much of the platform remain available without that confirmation. We do not routinely collect a full date of birth at registration.",
      },
      {
        kind: "p",
        text: `A parent or guardian who believes a child’s account should be restricted or removed may write to ${legalConfig.supportEmail}. Where the law requires deletion or restriction, we handle the request accordingly.`,
      },
    ],
  },
  {
    id: "international",
    title: "Processing outside India",
    blocks: [
      {
        kind: "p",
        text: "Supabase, Razorpay, Shiprocket, Resend, Google, and hosting providers may process information in India and in other countries where their infrastructure runs. Where the law requires a safeguard for cross-border processing, we rely on the provider arrangements and legal mechanisms applicable to those services.",
      },
    ],
  },
  {
    id: "updates-contact",
    title: "Changes and contact",
    blocks: [
      {
        kind: "p",
        text: `We post material changes on this page with an updated “Last updated” date. Continued use after changes may be subject to the updated policy and any consent the law requires. Privacy questions: ${legalConfig.privacyEmail}.`,
      },
    ],
  },
];
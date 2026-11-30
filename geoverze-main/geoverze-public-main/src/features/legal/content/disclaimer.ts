import { legalConfig } from "../legal-config";
import type { LegalSection } from "../types";

export const disclaimerSections: LegalSection[] = [
  {
    id: "educational-purpose",
    title: "Educational purpose",
    blocks: [
      {
        kind: "p",
        text: "GVRZE provides geography quizzes, library material, maps, and related information for learning and exploration. It is not a formal school, an accredited course, immigration advice, or professional travel or legal advice.",
      },
    ],
  },
  {
    id: "accuracy",
    title: "Accuracy of content",
    blocks: [
      {
        kind: "p",
        text: "We work to keep quizzes, articles, maps, and statistics useful and accurate. Political boundaries, place names, demographics, and rankings change. We do not guarantee that every item is complete, current, or error-free.",
      },
      {
        kind: "p",
        text: "Verify important facts with authoritative sources before relying on them for decisions that matter. Educational errors do not excuse a purchased product that is materially different from its product description; that situation is covered by the Refund & Replacement Policy.",
      },
    ],
  },
  {
    id: "results",
    title: "Quiz results and rankings",
    blocks: [
      {
        kind: "p",
        text: "Scores, streaks, achievements, credits, and rankings reflect activity under the rules of each mode. They are not academic qualifications, employment credentials, or proof of real-world expertise. Rankings can change when rules, data, or moderation actions change.",
      },
    ],
  },
  {
    id: "availability",
    title: "Platform availability",
    blocks: [
      {
        kind: "p",
        text: "Uninterrupted access is not guaranteed. Maintenance, outages, connectivity problems, defects, and interruptions at Supabase, Razorpay, Shiprocket, Resend, hosting providers, or other dependencies can limit or stop parts of the service.",
      },
    ],
  },
  {
    id: "third-parties",
    title: "Third-party services",
    blocks: [
      {
        kind: "p",
        text: "Accounts and application data use Supabase. Payments use Razorpay when configured. Physical fulfilment uses Shiprocket. Transactional email may use Resend. Google sign-in, when enabled, is handled through Google and Supabase. Each provider has its own terms and privacy practices.",
      },
      {
        kind: "p",
        text: "Links to other websites are not endorsements of those sites’ content or policies.",
      },
    ],
  },
  {
    id: "merchandise",
    title: "Gstore images and variations",
    blocks: [
      {
        kind: "p",
        text: "Product photographs, mockups, and on-screen colours are illustrative. Minor colour or finish variation between a screen and a physical item can occur. That does not excuse a product that is materially different in size, design, or variant from what you ordered.",
      },
    ],
  },
  {
    id: "membership-rewards",
    title: "Memberships, credits, and rewards",
    blocks: [
      {
        kind: "p",
        text: "Membership tiers, plan benefits, credit earning rates, and reward programmes follow the descriptions in the product at the time of use. Benefits can change for future periods as described in the Terms of Service. Credits are not cash and are not withdrawable unless a published rule expressly says otherwise.",
      },
      {
        kind: "p",
        text: "Monthly reward displays and promotional artwork do not guarantee that a specific physical prize or amount will be issued to any particular user.",
      },
    ],
  },
  {
    id: "shipping-payments",
    title: "Shipping and payments",
    blocks: [
      {
        kind: "p",
        text: "Physical delivery is within India only. Couriers, delivery estimates, and tracking depend on Shiprocket and partner carriers. Payment success, refunds, and chargebacks depend on Razorpay and your bank. We do not control those timelines.",
      },
    ],
  },
  {
    id: "liability",
    title: "Limitation of liability",
    blocks: [
      {
        kind: "p",
        text: `To the extent permitted by law, GVRZE is not liable for loss that was not a reasonably foreseeable result of our breach, or for decisions you make based solely on educational content. Nothing here excludes or limits liability that applicable Indian law does not allow to be excluded or limited, including consumer remedies for defective or misdescribed goods. Questions: ${legalConfig.supportEmail}.`,
      },
    ],
  },
];
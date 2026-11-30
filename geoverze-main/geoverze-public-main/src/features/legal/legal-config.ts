/**
 * Published legal metadata and confirmed contact details.
 * Do not invent entity name, registered address, or phone until confirmed.
 */

export const legalConfig = {
  serviceName: "GVRZE",
  siteUrl: "https://gvrze.com",
  supportEmail: "support@gvrze.com",
  privacyEmail: "support@gvrze.com",
  entityName: null as string | null,
  address: null as string | null,
  supportPhone: null as string | null,
  /**
   * Requested reporting window for visible transit damage (not a statutory limit).
   */
  defectReportWindow: "48 hours after delivery",
  governingLaw: "India",
  effectiveDate: "30 November 2026",
  lastUpdated: "30 November 2026",
} as const;

/** Items that must be confirmed with counsel / business before publication on legal pages. */
export const legalPublicationChecklist = [
  "Registered legal entity name (seller / operator) for e-commerce disclosures",
  "Registered or business address for Consumer Protection (E-Commerce) Rules disclosures",
  "Named grievance officer contact under applicable privacy rules (if required when DPDP Rules apply)",
  "Customer-support telephone number (if required or desired for publication)",
] as const;

export const legalRoutes = [
  { to: "/privacy-policy", label: "Privacy Policy" },
  { to: "/shipping-policy", label: "Shipping Policy" },
  { to: "/refund-policy", label: "Refund & Replacement Policy" },
  { to: "/disclaimer", label: "Disclaimer" },
  { to: "/terms-of-service", label: "Terms of Service" },
] as const;

export type LegalRoute = (typeof legalRoutes)[number]["to"];
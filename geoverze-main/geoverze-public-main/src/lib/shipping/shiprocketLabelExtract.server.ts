/** Extract label URL from Shiprocket label/AWB API JSON without logging secrets. */

export function extractShiprocketLabelUrl(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const candidates = [
    row["label_url"],
    row["file_url"],
    row["label"],
    row["pdf_link"],
    row["data"],
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.startsWith("http")) return c;
    if (c && typeof c === "object" && !Array.isArray(c)) {
      const inner = c as Record<string, unknown>;
      for (const key of ["label_url", "pdf_url", "url"] as const) {
        const v = inner[key];
        if (typeof v === "string" && v.startsWith("http")) return v;
      }
    }
  }
  return null;
}
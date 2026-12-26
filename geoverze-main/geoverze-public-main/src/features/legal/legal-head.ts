import { buildPageHead } from "@/lib/seo";

import { legalConfig } from "./legal-config";

export function legalHead(title: string, description: string, path: string) {
  const pageTitle = `${title} — ${legalConfig.serviceName}`;
  return buildPageHead({
    title: pageTitle,
    description,
    pathname: path,
  });
}
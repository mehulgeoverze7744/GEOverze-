import { breadcrumbJsonLd, buildPageHead, webPageJsonLd } from "@/lib/seo";

import { legalConfig } from "./legal-config";

export function legalHead(title: string, description: string, path: string) {
  const pageTitle = `${title} | GVRZE`;
  return buildPageHead({
    title: pageTitle,
    description,
    pathname: path,
    jsonLd: [
      webPageJsonLd({ name: title, description, pathname: path }),
      breadcrumbJsonLd([
        { name: "GVRZE", pathname: "/" },
        { name: title, pathname: path },
      ]),
    ],
  });
}
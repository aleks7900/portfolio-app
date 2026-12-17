// Single source of truth for site-wide Schema.org entities.
// Pages reference the business with `orgRef` instead of re-declaring it,
// so search engines see exactly one consistent entity.

const ORIGIN = "https://alex-lab.md";

export const ORG_ID = `${ORIGIN}/#organization`;
export const WEBSITE_ID = `${ORIGIN}/#website`;
export const ORG_NAME = "Alex-Lab";
export const orgRef = { "@id": ORG_ID } as const;

// Only profiles verified as belonging to the studio. Add LinkedIn / GitHub / Facebook
// here once the real profile URLs exist (never generic placeholders).
export const SAME_AS: string[] = ["https://t.me/alex_lab_webdev"];

const IN_LANGUAGE: Record<string, string> = { ru: "ru-RU", ro: "ro-RO", en: "en-US" };

export function inLanguage(lang: string): string {
  return IN_LANGUAGE[lang] ?? IN_LANGUAGE.ru;
}

/** https://alex-lab.md/service + "ro" -> https://alex-lab.md/service/ro ("/" -> https://alex-lab.md/ro) */
export function pageUrl(path: string, lang: string): string {
  const clean = path === "/" ? "" : path.replace(/\/+$/, "");
  return `${ORIGIN}${clean}/${lang}`;
}

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "@id": ORG_ID,
    name: ORG_NAME,
    url: `${ORIGIN}/`,
    logo: `${ORIGIN}/logo.png`,
    image: `${ORIGIN}/logo.png`,
    description:
      "Web development studio in Chișinău, Moldova: SPA and PWA web applications with React, TypeScript and Spring Boot.",
    email: "alex.lab.webdev@gmail.com",
    telephone: "+373 79 449 334",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Str. Pădurii 21/1",
      addressLocality: "Chișinău",
      addressCountry: "MD",
    },
    geo: { "@type": "GeoCoordinates", latitude: 47.0207, longitude: 28.8491 },
    areaServed: [
      { "@type": "Country", name: "Moldova" },
      { "@type": "Country", name: "Romania" },
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "18:00",
      },
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+373 79 449 334",
        email: "alex.lab.webdev@gmail.com",
        contactType: "customer service",
        areaServed: ["MD", "RO"],
        availableLanguage: ["ru", "ro", "en"],
      },
    ],
    sameAs: SAME_AS,
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: ORG_NAME,
    url: `${ORIGIN}/`,
    inLanguage: ["ru-RU", "ro-RO", "en-US"],
    publisher: orgRef,
  };
}

export type Crumb = { name: string; path: string };

/** Breadcrumbs with localized item URLs. First crumb is usually Home ("/"). */
export function breadcrumbSchema(crumbs: Crumb[], lang: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: pageUrl(c.path, lang),
    })),
  };
}

export function homeCrumb(lang: string): Crumb {
  return { name: lang === "ro" ? "Acasă" : lang === "en" ? "Home" : "Главная", path: "/" };
}

export function servicesCrumb(lang: string): Crumb {
  return { name: lang === "ro" ? "Servicii" : lang === "en" ? "Services" : "Услуги", path: "/service" };
}

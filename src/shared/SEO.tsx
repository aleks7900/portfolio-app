// SEO.tsx — Enterprise SEO component for React 19
import { useI18n } from "./i18n/i18n.tsx";
import { organizationSchema, websiteSchema } from "./schema.ts";

export type HreflangAlt = { lang: string; href: string };

export type SEOProps = {
  titleKey?: string;
  descriptionKey?: string;
  keywordsKey?: string | string[];
  title?: string;
  description?: string;
  keywords?: string | string[];
  pathname?: string;
  canonicalBase?: string;
  image?: string;
  ogImage?: string;
  ogType?: string;
  siteName?: string;
  noindex?: boolean;
  alternates?: HreflangAlt[];
  structuredData?: object | object[];
};

 
export const CANONICAL_ORIGIN = "https://alex-lab.md";

const DEFAULTS: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  ru: {
    title: "Alex-Lab — Разработка веб-приложений, SPA и PWA",
    description:
      "Alex-Lab: Профессиональная разработка веб-приложений, SPA, PWA на React, TypeScript и Spring Boot. Индивидуальные цифровые решения для бизнеса.",
    keywords: [
      "разработка веб-приложений",
      "создание сайтов",
      "react",
      "typescript",
      "spring boot",
      "spa",
      "pwa",
      "веб студия",
      "alex-lab",
    ],
  },
  ro: {
    title: "Alex-Lab — Dezvoltare aplicații web, SPA și PWA",
    description:
      "Alex-Lab: Dezvoltare profesională de aplicații web, SPA, PWA pe React, TypeScript și Spring Boot. Soluții digitale personalizate pentru afaceri.",
    keywords: [
      "dezvoltare aplicatii web",
      "creare site",
      "react",
      "typescript",
      "spring boot",
      "spa",
      "pwa",
      "agentie web",
      "alex-lab",
    ],
  },
  en: {
    title: "Alex-Lab — Web Application Development, SPA & PWA",
    description:
      "Alex-Lab: Modern full-stack web application engineering, SPA, PWA with React, TypeScript, and Spring Boot. Custom digital solutions for business.",
    keywords: [
      "web application development",
      "spa",
      "pwa",
      "react",
      "typescript",
      "spring boot",
      "custom software",
      "web agency",
      "alex-lab",
    ],
  },
};

const ensureArray = (v?: string | string[]) =>
  Array.isArray(v) ? v : v ? [v] : [];

const joinKeywords = (arr: string[]) =>
  Array.from(new Set(arr.map((s) => s.trim()).filter(Boolean))).join(", ");

const LANGS = ["ru", "ro", "en"] as const;

function cleanPath(p: string): string {
  if (!p || p === "/") return "";
  return p.replace(/\/+$/, "");
}

/** Path without query/hash, trailing slash and trailing language segment ("/service/en" -> "/service"). */
// eslint-disable-next-line react-refresh/only-export-components
export function stripLang(pathname: string): string {
  const path = pathname.split("?")[0].split("#")[0];
  const parts = cleanPath(path).split("/").filter(Boolean);
  const last = parts[parts.length - 1];
  if ((LANGS as readonly string[]).includes(last)) parts.pop();
  return parts.length ? `/${parts.join("/")}` : "";
}

/** Absolute URL of a page in a given language: ("/service", "ro") -> https://alex-lab.md/service/ro */
// eslint-disable-next-line react-refresh/only-export-components
export function localizedUrl(pathname: string, lang: string, base: string = CANONICAL_ORIGIN): string {
  return `${base}${stripLang(pathname)}/${lang}`;
}

/**
 * Canonical URL. With a language it is the self-referencing localized URL
 * (every language version is its own canonical page); without one it is the bare path.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function buildCanonical(pathname?: string, base: string = CANONICAL_ORIGIN, lang?: string): string {
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  if (lang) return localizedUrl(path, lang, base);
  const cleaned = stripLang(path);
  return `${base}${cleaned ? cleaned : "/"}`;
}

// eslint-disable-next-line react-refresh/only-export-components
export function buildDefaultAlternates(pathname?: string, base: string = CANONICAL_ORIGIN): HreflangAlt[] {
  const path = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  const cleanBase = stripLang(path);
  return [
    { lang: "x-default", href: `${base}${cleanBase ? cleanBase : "/"}` },
    ...LANGS.map((l) => ({ lang: l, href: `${base}${cleanBase}/${l}` })),
  ];
}

export default function SEO(props: SEOProps) {
  const { t, lang } = useI18n();
  const currentLang = lang in DEFAULTS ? lang : "ru";
  const def = DEFAULTS[currentLang] || DEFAULTS.ru;

  const title = props.titleKey ? t(props.titleKey) : props.title || def.title;
  const description = props.descriptionKey
    ? t(props.descriptionKey)
    : props.description || def.description;

  const kwFromKey = props.keywordsKey
    ? ensureArray(props.keywordsKey).flatMap((k) =>
        t(k)
          .split(",")
          .map((s) => s.trim())
      )
    : [];
  const keywords = joinKeywords([
    ...kwFromKey,
    ...ensureArray(props.keywords),
    ...def.keywords,
  ]);

  const origin = props.canonicalBase || CANONICAL_ORIGIN;
  const canonical = buildCanonical(props.pathname, origin, currentLang);

  const alternates = props.alternates || buildDefaultAlternates(props.pathname, origin);

  const ogImage = props.ogImage || props.image || `${CANONICAL_ORIGIN}/logo.png`;
  const ogType = props.ogType ?? "website";
  const siteName = props.siteName ?? "Alex-Lab";

  const pageLd = Array.isArray(props.structuredData)
    ? props.structuredData
    : props.structuredData
    ? [props.structuredData]
    : [];
  // Site-wide entities are emitted once per indexable page; pages reference them by @id.
  const ld = props.noindex ? pageLd : [organizationSchema(), websiteSchema(), ...pageLd];

  const robotsContent = props.noindex ? "noindex, nofollow" : "index, follow";

  return (
    <>
      {/* React 19 hoisted tags */}
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content={robotsContent} />
      {canonical && !props.noindex && <link rel="canonical" href={canonical} />}

      {/* Alternate hreflangs */}
      {!props.noindex &&
        alternates.map(({ lang: altLang, href }) => (
          <link
            key={altLang + href}
            rel="alternate"
            hrefLang={altLang}
            href={href}
          />
        ))}

      {/* Open Graph */}
      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      {canonical && !props.noindex && <meta property="og:url" content={canonical} />}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={siteName} />
      <meta property="og:image" content={ogImage} />
      <meta
        property="og:locale"
        content={
          currentLang === "ro"
            ? "ro_RO"
            : currentLang === "en"
            ? "en_US"
            : "ru_RU"
        }
      />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={ogImage} />

      {/* JSON-LD Structured Data */}
      {ld.map((obj, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(obj) }}
        />
      ))}
    </>
  );
}

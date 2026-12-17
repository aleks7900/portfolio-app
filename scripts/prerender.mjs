// Build-time prerendering for the SPA.
//
// Why: the server used to return the same empty index.html for every URL, so crawlers that do not
// run JavaScript (most AI crawlers, link previews) saw no content, and every URL claimed the homepage
// as canonical. This script renders each public route in each language with headless Chromium and
// writes the resulting HTML to dist/<route>/index.html, plus dist/404.html and dist/sitemap.xml.
//
// The browser still boots the normal SPA: main.tsx removes the prerendered <head> SEO tags
// (marked data-prerender) before React renders its own, so tags are never duplicated.
//
// Usage: node scripts/prerender.mjs   (after `vite build`; needs `npx playwright install chromium`)

import { createServer } from "node:http";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { extname, join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const ORIGIN = "https://alex-lab.md";
const LANGS = ["ru", "ro", "en"];
const CONCURRENCY = 4;

// ---------- route list (single source: App.tsx + SERVICES slugs) ----------
async function collectRoutes() {
  const app = await readFile(join(ROOT, "src/App.tsx"), "utf8");
  const paths = new Set();
  for (const m of app.matchAll(/<Route\s+path="([^"]+)"/g)) {
    const p = m[1];
    if (p.includes(":") || p === "*" || p.startsWith("/admin")) continue;
    paths.add(p);
  }
  const data = await readFile(join(ROOT, "src/data/data.ts"), "utf8");
  const servicesBlock = data.slice(data.indexOf("export const SERVICES"), data.indexOf("export const ADV"));
  for (const m of servicesBlock.matchAll(/slug:\s*"([^"]+)"/g)) paths.add(`/services/${m[1]}`);
  return [...paths].sort();
}

// ---------- tiny static server with SPA fallback ----------
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain", ".xml": "application/xml",
};

function startServer(shell) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const file = join(DIST, decodeURIComponent(url.pathname));
    try {
      if (!file.startsWith(DIST)) throw new Error("outside dist");
      const st = await stat(file);
      if (st.isFile()) {
        res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
        res.end(await readFile(file));
        return;
      }
    } catch { /* fall through to the SPA shell */ }
    res.writeHead(200, { "content-type": TYPES[".html"] });
    res.end(shell);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

// ---------- render one URL ----------
async function render(browser, base, path, shell) {
  const context = await browser.newContext({
    locale: "en-US",
    viewport: { width: 1280, height: 900 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  // Only our own origin: no backend API, analytics, chat widgets or fonts during the build.
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== base || u.pathname.startsWith("/api/")) return route.abort();
    return route.continue();
  });
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 60_000 });
  await page.waitForFunction(() => document.querySelector("#root")?.children.length > 0, null, { timeout: 30_000 });
  // Trigger scroll-reveal animations so below-the-fold content is visible in the snapshot.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);

  const snap = await page.evaluate(() => {
    const SEO_SEL = [
      "title", 'meta[name="description"]', 'meta[name="keywords"]', 'meta[name="robots"]',
      'link[rel="canonical"]', 'link[rel="alternate"][hreflang]',
      'meta[property^="og:"]', 'meta[name^="twitter:"]',
    ].join(",");
    const head = [...document.head.querySelectorAll(SEO_SEL)].map((el) => {
      const c = el.cloneNode(true);
      c.setAttribute("data-prerender", "");
      return c.outerHTML;
    });
    // Remove live-only nodes from the app root before serializing.
    const root = document.querySelector("#root").cloneNode(true);
    root.querySelectorAll("canvas").forEach((c) => c.remove());
    return {
      head: head.join("\n    "),
      root: root.innerHTML,
      lang: document.documentElement.lang || "en",
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
      finalPath: location.pathname,
    };
  });
  await context.close();

  const html = shell
    .replace(/<html lang="[^"]*">/, `<html lang="${snap.lang}">`)
    .replace("</head>", `    ${snap.head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${snap.root}</div>`);
  return { html, ...snap };
}

async function writePage(path, html) {
  const out = path === "/" ? join(DIST, "index.html") : join(DIST, path, "index.html");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
}

function sitemap(routes) {
  const url = (p, l) => `${ORIGIN}${p === "/" ? "" : p}/${l}`;
  const xdef = (p) => `${ORIGIN}${p}`;
  const entries = routes.flatMap((p) =>
    LANGS.map((l) => {
      const alts = [
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${xdef(p)}"/>`,
        ...LANGS.map((a) => `    <xhtml:link rel="alternate" hreflang="${a}" href="${url(p, a)}"/>`),
      ].join("\n");
      return `  <url>\n    <loc>${url(p, l)}</loc>\n${alts}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`;
}

function llmsTxt(pages) {
  const line = (p) => `- [${p.title.replace(/\s*\|\s*Alex-Lab$/, "")}](${p.url})${p.description ? `: ${p.description}` : ""}`;
  const group = (prefix) => pages.filter((p) => p.url.startsWith(`${ORIGIN}${prefix}`)).sort((a, b) => a.url.localeCompare(b.url)).map(line);
  const core = pages.filter((p) => !/\/(services|dev)\//.test(p.url)).sort((a, b) => a.url.localeCompare(b.url)).map(line);
  return `# Alex-Lab

> Web development studio in Chișinău, Moldova: websites, SPA and PWA web applications built with React, TypeScript and Spring Boot for small and medium businesses. Every page is available in Romanian (/ro), Russian (/ru) and English (/en).

Contact: alex.lab.webdev@gmail.com · +373 79 449 334 · Str. Pădurii 21/1, Chișinău

## Main pages
${core.join("\n")}

## Services
${group("/services/").join("\n")}

## Technology guides
${group("/dev/").join("\n")}
`;
}

async function main() {
  const shell = await readFile(join(DIST, "index.html"), "utf8");
  // Clean shell for client-only routes (admin); never indexed (robots.txt disallows /admin/).
  await writeFile(join(DIST, "app-shell.html"), shell);

  const routes = await collectRoutes();
  // Each language URL is its own canonical page; the bare URL is the x-default entry point.
  const jobs = [
    ...routes.flatMap((p) => LANGS.map((l) => ({ path: `${p === "/" ? "" : p}/${l}` }))),
    ...routes.map((p) => ({ path: p })),
    { path: "/__prerender-404", out: "404" },
  ];

  const server = await startServer(shell);
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const failures = [];
  const llms = []; // English pages for /llms.txt
  let done = 0;

  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      try {
        const r = await render(browser, base, job.path, shell);
        if (job.out === "404") await writeFile(join(DIST, "404.html"), r.html);
        else await writePage(job.path, r.html);
        if (job.path.endsWith("/en")) llms.push({ url: `${ORIGIN}${job.path}`, title: r.title, description: r.description });
        done++;
        if (done % 20 === 0) console.log(`prerendered ${done}…`);
      } catch (e) {
        failures.push(`${job.path}: ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await browser.close();
  server.close();

  await writeFile(join(DIST, "sitemap.xml"), sitemap(routes));
  await writeFile(join(DIST, "llms.txt"), llmsTxt(llms));
  console.log(`prerendered ${done} pages for ${routes.length} routes; sitemap: ${routes.length * LANGS.length} URLs`);
  if (failures.length) {
    console.error("prerender failures:\n" + failures.join("\n"));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

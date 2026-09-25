// Release gate for the generated site. Run after `eleventy` via `npm run check`.
// Exits non-zero on any failure and prints every failure it found.
import fs from "node:fs";
import path from "node:path";
import { decodeUtf8, findRuleMatches, hasCjk, integrityRules, leakRules, parseFrontMatter } from "./check-rules.mjs";

const srcRoot = path.resolve("src");
const outRoot = path.resolve("_site");
const site = JSON.parse(fs.readFileSync(path.join(srcRoot, "_data/site.json"), "utf8"));
const repos = JSON.parse(fs.readFileSync(path.join(srcRoot, "_data/repos.json"), "utf8"));
const failures = [];
const fail = (message) => failures.push(message);

const textExtensions = new Set([".html", ".css", ".js", ".mjs", ".json", ".xml", ".txt", ".md", ".njk", ".svg", ".map", ".webmanifest"]);
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
const isText = (file) => textExtensions.has(path.extname(file).toLowerCase());
const rel = (root, file) => path.relative(root, file).split(path.sep).join("/");
const routeOf = (file) => {
  const r = rel(outRoot, file);
  return r.endsWith("index.html") ? "/" + r.slice(0, -"index.html".length) : "/" + r;
};

// ---------------------------------------------------------------------------
// 1. Source tree: strict UTF-8, integrity, publication boundary.
// ---------------------------------------------------------------------------
const quarantined = [];
for (const file of walk(srcRoot).filter(isText)) {
  const name = rel(srcRoot, file);
  let text;
  try {
    text = decodeUtf8(fs.readFileSync(file));
  } catch {
    fail(`src/${name} is not valid UTF-8`);
    continue;
  }
  const fm = name.endsWith(".md") ? parseFrontMatter(text) : {};
  const isCode = /\.(?:m?js|cjs)$/.test(name); // ternaries use " ? "; code is scanned for leaks only
  if (isCode) {
    // fall through to the leak scan below
  } else if (fm.publication_state === "quarantined") {
    const section = fm.section || name.split("/").at(-2);
    const zh = name.endsWith(".zh.md") || fm.locale === "zh";
    const slug = path.basename(name, ".md").replace(/\.zh$/, "");
    quarantined.push({ name, route: `${zh ? "/zh" : ""}/${section}/${slug}/`, title: fm.title });
  } else {
    for (const hit of findRuleMatches(text, integrityRules)) fail(`src/${name}:${hit.line} content-integrity rule "${hit.id}" (${JSON.stringify(hit.sample)})`);
  }
  for (const hit of findRuleMatches(text, leakRules)) fail(`src/${name}:${hit.line} publication-boundary rule "${hit.id}"`);
}

// ---------------------------------------------------------------------------
// 2. Generated tree: same scans, plus per-page structure and metadata.
// ---------------------------------------------------------------------------
if (!fs.existsSync(outRoot)) {
  fail("_site/ does not exist; run the build first");
} else {
  const files = walk(outRoot);
  const htmlFiles = files.filter((f) => f.endsWith(".html"));
  const pages = new Map(); // route -> { file, html, indexable }

  for (const file of files.filter(isText)) {
    const name = rel(outRoot, file);
    let text;
    try {
      text = decodeUtf8(fs.readFileSync(file));
    } catch {
      fail(`_site/${name} is not valid UTF-8`);
      continue;
    }
    if (!/\.(?:m?js|cjs)$/.test(name)) {
      for (const hit of findRuleMatches(text, integrityRules)) fail(`_site/${name}:${hit.line} content-integrity rule "${hit.id}" (${JSON.stringify(hit.sample)})`);
    }
    for (const hit of findRuleMatches(text, leakRules)) fail(`_site/${name}:${hit.line} publication-boundary rule "${hit.id}"`);
    if (file.endsWith(".html")) {
      const noindex = /<meta name="robots" content="noindex/.test(text);
      pages.set(routeOf(file), { file, html: text, indexable: !noindex, name });
    }
  }

  // Quarantined entries must not be generated anywhere.
  for (const q of quarantined) {
    if (pages.has(q.route)) fail(`quarantined source src/${q.name} was generated at ${q.route}`);
    if (q.title && q.title.length > 1) {
      for (const [route, page] of pages) if (page.html.includes(q.title)) fail(`${route} mentions the title of quarantined source src/${q.name}`);
    }
  }

  // Required routes.
  for (const route of ["/", "/projects/", "/research/", "/writings/", "/notes/", "/downloads/", "/education/", "/about/", "/404.html"]) {
    if (!pages.has(route)) fail(`missing required page: ${route}`);
    if (route !== "/404.html" && !pages.has("/zh" + route)) fail(`missing required Chinese page: /zh${route}`);
  }
  for (const file of ["sitemap.xml", "feed.xml", "zh/feed.xml", "robots.txt", "assets/css/site.css", "assets/favicon.svg"]) {
    if (!fs.existsSync(path.join(outRoot, file))) fail(`missing required file: ${file}`);
  }

  // Per-page structure and metadata.
  const canonicalCount = new Map();
  for (const [route, page] of pages) {
    const { html } = page;
    const h1s = (html.match(/<h1[\s>]/g) || []).length;
    if (h1s !== 1) fail(`${route} has ${h1s} <h1> elements (expected 1)`);
    if (!/<html lang="[A-Za-z-]+"/.test(html)) fail(`${route} is missing <html lang>`);
    const title = html.match(/<title>([^<]*)<\/title>/);
    if (!title || !title[1].trim()) fail(`${route} has an empty <title>`);
    const desc = html.match(/<meta name="description" content="([^"]*)"/);
    if (!desc || !desc[1].trim()) fail(`${route} has an empty meta description`);
    const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
    const ogUrl = html.match(/<meta property="og:url" content="([^"]*)"/)?.[1];
    if (page.indexable) {
      const expected = site.url + route;
      if (canonicals.length !== 1) fail(`${route} has ${canonicals.length} canonical links (expected 1)`);
      else if (canonicals[0] !== expected) fail(`${route} canonical is ${canonicals[0]} (expected ${expected})`);
      if (ogUrl !== expected) fail(`${route} og:url is ${ogUrl} (expected ${expected})`);
      canonicalCount.set(expected, (canonicalCount.get(expected) || 0) + 1);
    } else {
      if (canonicals.length) fail(`${route} is noindex but declares a canonical`);
      if (ogUrl) fail(`${route} is noindex but declares og:url`);
    }
    const lang = html.match(/<html lang="([^"]+)"/)?.[1] || "";
    if (lang.toLowerCase().startsWith("zh") && !hasCjk(html)) fail(`${route} is lang=${lang} but contains no CJK text`);
    if (route.startsWith("/zh/") && lang !== "zh-CN") fail(`${route} is in the Chinese edition but has lang=${lang}`);
    if (page.indexable) {
      const hreflangs = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => ({ lang: m[1], href: m[2] }));
      if (!hreflangs.some((h) => h.href === site.url + route)) fail(`${route} lacks a self-referencing hreflang link`);
      for (const h of hreflangs) {
        const target = h.href.startsWith(site.url + "/") ? h.href.slice(site.url.length) : null;
        if (!target || !pages.has(target)) fail(`${route} hreflang=${h.lang} points at a missing page: ${h.href}`);
      }
      if (hreflangs.length && !hreflangs.some((h) => h.lang === "x-default")) fail(`${route} declares hreflang links without an x-default`);
    }

    // Internal links and resources.
    for (const match of html.matchAll(/\b(?:href|src)="([^"]*)"/g)) {
      const raw = match[1];
      if (!raw || raw.startsWith("mailto:") || /^[a-z]+:/i.test(raw)) continue;
      if (raw.startsWith("#")) {
        const id = raw.slice(1);
        if (id && !new RegExp(`\\sid="${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(html)) fail(`${route} links to missing fragment ${raw}`);
        continue;
      }
      if (!raw.startsWith("/")) {
        fail(`${route} uses a relative link ${JSON.stringify(raw)}; use root-relative links`);
        continue;
      }
      const [pathPart, fragment] = raw.split("?")[0].split("#");
      const target = pathPart.endsWith("/") ? path.join(outRoot, pathPart, "index.html") : path.join(outRoot, pathPart);
      if (!fs.existsSync(target)) {
        fail(`${route} has a broken internal link: ${raw}`);
        continue;
      }
      if (fragment && target.endsWith(".html")) {
        const targetHtml = fs.readFileSync(target, "utf8");
        if (!new RegExp(`\\sid="${fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(targetHtml)) fail(`${route} links to missing fragment ${raw}`);
      }
    }

    // Every GitHub link under the owner must point at a catalogued repository.
    for (const match of html.matchAll(new RegExp(`https://github\\.com/${repos.owner}(?:/([A-Za-z0-9_.-]+))?(?:[/?#][^"\\s<]*)?`, "g"))) {
      const repo = match[1];
      if (repo && !repos.repos.some((r) => r.name === repo)) fail(`${route} links to unknown repository ${match[0]}`);
    }
  }
  for (const [url, count] of canonicalCount) if (count > 1) fail(`canonical ${url} is claimed by ${count} pages`);

  // Sitemap ↔ indexable pages.
  const sitemapFile = path.join(outRoot, "sitemap.xml");
  if (fs.existsSync(sitemapFile)) {
    const xml = fs.readFileSync(sitemapFile, "utf8");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expected = new Set([...pages].filter(([, p]) => p.indexable).map(([route]) => site.url + route));
    if (new Set(locs).size !== locs.length) fail("sitemap.xml contains duplicate URLs");
    for (const loc of locs) if (!expected.has(loc)) fail(`sitemap.xml lists ${loc}, which is not an indexable page`);
    for (const url of expected) if (!locs.includes(url)) fail(`sitemap.xml is missing ${url}`);
    if (/404\.html/.test(xml)) fail("sitemap.xml must not list the 404 page");
  }
  const robots = fs.existsSync(path.join(outRoot, "robots.txt")) ? fs.readFileSync(path.join(outRoot, "robots.txt"), "utf8") : "";
  if (!robots.includes(`Sitemap: ${site.url}/sitemap.xml`)) fail("robots.txt does not advertise the sitemap");

  // Feed sanity, one feed per edition.
  for (const feedRel of ["feed.xml", "zh/feed.xml"]) {
    const feedFile = path.join(outRoot, feedRel);
    if (!fs.existsSync(feedFile)) continue;
    const xml = fs.readFileSync(feedFile, "utf8");
    if (!xml.startsWith("<?xml")) fail(`${feedRel} does not start with an XML declaration`);
    const ids = [...xml.matchAll(/<id>([^<]+)<\/id>/g)].map((m) => m[1]);
    if (new Set(ids).size !== ids.length) fail(`${feedRel} contains duplicate entry ids`);
    if (ids.length < 2) fail(`${feedRel} has no entries`);
    for (const link of [...xml.matchAll(/<link href="([^"]+)"/g)].map((m) => m[1])) {
      if (!link.startsWith(site.url + "/")) fail(`${feedRel} link is not absolute on the site origin: ${link}`);
      const route = link.slice(site.url.length);
      if (!route.endsWith("/feed.xml") && !pages.has(route)) fail(`${feedRel} links to a missing page: ${route}`);
    }
  }
  const zhPages = [...pages.keys()].filter((r) => r.startsWith("/zh/")).length;
  const enPages = [...pages.keys()].filter((r) => !r.startsWith("/zh/") && r !== "/404.html").length;

  // Repository catalog consistency.
  const names = repos.repos.map((r) => r.name);
  if (names.length !== repos.expectedCount) fail(`repos.json lists ${names.length} repositories, expected ${repos.expectedCount}`);
  if (new Set(names).size !== names.length) fail("repos.json has duplicate repository names");
  const groupIds = new Set(repos.groups.map((g) => g.id));
  for (const r of repos.repos) {
    if (!groupIds.has(r.group)) fail(`repos.json: ${r.name} uses unknown group ${r.group}`);
    if (!r.url.startsWith(`https://github.com/${repos.owner}/${r.name}`)) fail(`repos.json: ${r.name} has a mismatched url`);
    for (const key of ["story", "education"]) if (r[key] && !pages.has(r[key])) fail(`repos.json: ${r.name}.${key} points at missing page ${r[key]}`);
  }

  // Education rights gate: a download may only exist with evidence and scope.
  const eduDir = path.join(srcRoot, "content/education");
  if (fs.existsSync(eduDir)) {
    for (const file of fs.readdirSync(eduDir).filter((f) => f.endsWith(".md"))) {
      const fm = parseFrontMatter(fs.readFileSync(path.join(eduDir, file), "utf8"));
      if (!["none", "hold", "cleared"].includes(fm.artifactStatus)) fail(`education/${file}: artifactStatus must be none, hold, or cleared`);
      if (fm.artifactStatus === "cleared" && !(fm.downloadUrl && fm.licenseScope && fm.rightsEvidence)) fail(`education/${file}: cleared artifacts need downloadUrl, licenseScope, and rightsEvidence`);
      if (fm.artifactStatus !== "cleared" && fm.downloadUrl) fail(`education/${file}: downloadUrl is set but the artifact is not cleared`);
    }
  }

  if (!failures.length) {
    console.log(`Site checks passed: ${htmlFiles.length} HTML pages (${enPages} English, ${zhPages} Chinese), ${quarantined.length} quarantined source file(s) kept out of the build, ${names.length} repositories catalogued.`);
  }
}

if (failures.length) {
  console.error(`Site checks failed (${failures.length}):\n` + failures.map((x) => `- ${x}`).join("\n"));
  process.exit(1);
}

import fs from "node:fs";
import path from "node:path";

const root = path.resolve("_site");
const required = ["index.html", "projects/index.html", "research/index.html", "writings/index.html", "notes/index.html", "downloads/index.html", "about/index.html", "404.html"];
const failures = [];

for (const rel of required) {
  if (!fs.existsSync(path.join(root, rel))) failures.push(`missing required page: ${rel}`);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const htmlFiles = fs.existsSync(root) ? walk(root).filter((p) => p.endsWith(".html")) : [];
const badPatterns = [/[A-Za-z]:\\Documents\\/i, /localhost:\d+/i, /BEGIN (?:RSA |OPENSSH )?PRIVATE KEY/i];

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  for (const pattern of badPatterns) {
    if (pattern.test(html)) failures.push(`${path.relative(root, file)} matches forbidden output pattern ${pattern}`);
  }
  for (const match of html.matchAll(/href="(\/[^"]*)"/g)) {
    const href = match[1].split("#")[0].split("?")[0];
    if (!href || href.startsWith("/assets/")) continue;
    const target = href.endsWith("/") ? path.join(root, href, "index.html") : path.join(root, href.replace(/^\//, ""));
    if (!fs.existsSync(target)) failures.push(`${path.relative(root, file)} has broken internal link: ${href}`);
  }
}

if (failures.length) {
  console.error("Site checks failed:\n" + failures.map((x) => `- ${x}`).join("\n"));
  process.exit(1);
}

console.log(`Site checks passed: ${htmlFiles.length} HTML files, ${required.length} required routes.`);

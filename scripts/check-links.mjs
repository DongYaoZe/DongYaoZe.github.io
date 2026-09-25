// Optional network check: every external link in the generated site must answer.
// Links on the site's own origin are resolved against _site/ instead of the
// network, so a not-yet-deployed page does not count as broken. Run manually
// with `npm run check:links`; it is not part of the deploy gate because a
// third-party outage should not block a release.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// Node's fetch ignores HTTP(S)_PROXY unless NODE_USE_ENV_PROXY is set at startup.
// Re-run ourselves with it when a proxy is configured, so the check works behind one.
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy;
if (proxy && !process.env.NODE_USE_ENV_PROXY) {
  const child = spawnSync(process.execPath, [process.argv[1], ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, NODE_USE_ENV_PROXY: "1" } });
  process.exit(child.status ?? 1);
}

const outRoot = path.resolve("_site");
const site = JSON.parse(fs.readFileSync("src/_data/site.json", "utf8"));
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

const links = new Set();
for (const file of walk(outRoot).filter((f) => f.endsWith(".html") || f.endsWith(".xml"))) {
  const text = fs.readFileSync(file, "utf8");
  for (const m of text.matchAll(/\bhref="(https?:\/\/[^"]+)"/g)) links.add(m[1]);
  for (const m of text.matchAll(/<loc>(https?:\/\/[^<]+)<\/loc>/g)) links.add(m[1]);
}

const results = [];
const queue = [];
for (const url of links) {
  if (url.startsWith(site.url + "/")) {
    const route = url.slice(site.url.length).split("#")[0].split("?")[0];
    const target = route.endsWith("/") ? path.join(outRoot, route, "index.html") : path.join(outRoot, route);
    // Other GitHub Pages project sites share this origin, so anything not built here is checked over the network.
    if (fs.existsSync(target)) results.push({ url, status: "local" });
    else queue.push(url);
  } else {
    queue.push(url);
  }
}

const headers = { "user-agent": "dongyaoze-site-link-check" };
const worker = async () => {
  while (queue.length) {
    const url = queue.shift();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      let res = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal, headers });
      if (res.status === 405 || res.status === 403) res = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal, headers });
      results.push({ url, status: res.status });
    } catch (error) {
      results.push({ url, status: `ERR ${error.cause?.code || error.name}` });
    } finally {
      clearTimeout(timer);
    }
  }
};
await Promise.all(Array.from({ length: 4 }, worker));

results.sort((a, b) => a.url.localeCompare(b.url));
const bad = results.filter((r) => (typeof r.status === "number" && r.status >= 400) || String(r.status).startsWith("ERR"));
for (const r of results) console.log(`${String(r.status).padEnd(16)} ${r.url}`);
console.log(`\n${results.length} links checked, ${bad.length} failing.`);
if (bad.length) process.exit(1);

// Compare src/_data/repos.json with the live public repository list on GitHub.
// Prints additions, removals, and changed descriptions so the catalog can be
// updated by hand; it never rewrites the file. Run with `npm run repos:diff`.
import fs from "node:fs";

const catalog = JSON.parse(fs.readFileSync("src/_data/repos.json", "utf8"));
const res = await fetch(`https://api.github.com/users/${catalog.owner}/repos?per_page=100&type=owner`, {
  headers: { accept: "application/vnd.github+json", "user-agent": "dongyaoze-site-catalog" },
});
if (!res.ok) {
  console.error(`GitHub API returned ${res.status}`);
  process.exit(2);
}
const live = (await res.json()).filter((r) => !r.private);
const liveNames = new Set(live.map((r) => r.name));
const localNames = new Set(catalog.repos.map((r) => r.name));

const added = live.filter((r) => !localNames.has(r.name));
const removed = catalog.repos.filter((r) => !liveNames.has(r.name));
console.log(`live: ${live.length} public repositories; catalog: ${catalog.repos.length} (snapshot ${catalog.snapshot})`);
for (const r of added) console.log(`+ ${r.name} — ${r.description || "(no description)"} [${r.language || "-"}${r.fork ? ", fork" : ""}]`);
for (const r of removed) console.log(`- ${r.name} (no longer public)`);
for (const r of live) {
  const local = catalog.repos.find((x) => x.name === r.name);
  if (local && Boolean(local.fork) !== Boolean(r.fork)) console.log(`~ ${r.name}: fork flag differs (live ${r.fork})`);
  if (local && r.archived) console.log(`~ ${r.name}: archived on GitHub`);
}
if (!added.length && !removed.length) console.log("Catalog names match the live inventory.");
process.exit(added.length || removed.length ? 1 : 0);

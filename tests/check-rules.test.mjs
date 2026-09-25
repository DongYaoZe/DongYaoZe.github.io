import test from "node:test";
import assert from "node:assert/strict";
import { decodeUtf8, hasCjk, integrityRules, leakRules, matchingRuleIds, parseFrontMatter } from "../scripts/check-rules.mjs";

const integrity = (text) => matchingRuleIds(text, integrityRules);
const leaks = (text) => matchingRuleIds(text, leakRules);

test("ordinary prose with question marks passes", () => {
  assert.deepEqual(integrity("What changed? The public page explains the result. Why not? Because."), []);
  assert.deepEqual(integrity("Is it (really?) done"), []);
});

test("URL query strings are not mistaken for loss", () => {
  assert.deepEqual(integrity("https://github.com/DongYaoZe?tab=repositories and /graph.html?q=x"), []);
  assert.ok(integrity("Chapters 1?9").includes("question-between-alphanumerics"));
});

test("intact Unicode passes byte-for-byte", () => {
  const text = "清明 · α × — “quoted” 15 × 15 (Zα)^2";
  assert.deepEqual(integrity(text), []);
  assert.equal(decodeUtf8(Buffer.from(text, "utf8")), text);
});

test("the demonstrated ASCII-loss shapes are rejected", () => {
  assert.ok(integrity("????????").includes("repeated-question-run"));
  assert.ok(integrity("A 15?15 board").includes("question-between-alphanumerics"));
  assert.ok(integrity("some ?finished? search logic").includes("wrapped-word-question"));
  assert.ok(integrity("public ? active").includes("question-as-separator"));
  assert.ok(integrity("term (Z?)^2").includes("question-before-power"));
  assert.ok(integrity("?? ? ? ? ? ?quoted?").length >= 2);
});

test("stored mojibake and replacement characters are rejected", () => {
  assert.ok(integrity("Â·").includes("mojibake-fingerprint"));
  assert.ok(integrity("â€œquotedâ€").includes("mojibake-fingerprint"));
  assert.ok(integrity("caf\uFFFD").includes("replacement-character"));
});

test("invalid UTF-8 bytes throw", () => {
  assert.throws(() => decodeUtf8(Buffer.from([0xc3, 0x28])));
});

test("publication-boundary rules catch local paths, task ids, and token shapes", () => {
  assert.ok(leaks("C:\\Users\\example\\private.txt").includes("windows-drive-path"));
  assert.ok(leaks("D:/Documents/example/file").includes("windows-forward-slash-path"));
  assert.ok(leaks("/home/example/projects/site").includes("posix-home-path"));
  assert.ok(leaks("outputs/PS014/check.txt").includes("internal-task-path"));
  assert.ok(leaks("see PS014").includes("internal-task-id"));
  assert.ok(leaks("http://localhost:8080/").includes("localhost"));
  assert.ok(leaks("BEGIN OPENSSH PRIVATE KEY").includes("private-key-marker"));
  assert.ok(leaks("github_pat_abcdefghijklmnopqrstuvwxyz123456").includes("github-fine-grained-token"));
  assert.ok(leaks("api_key = abcdefghijklmnop1234").includes("secret-assignment"));
});

test("publication-boundary rules leave ordinary public text alone", () => {
  assert.deepEqual(leaks("Repository: https://github.com/DongYaoZe/gomoku-lab and a PS5 game"), []);
  assert.deepEqual(leaks("The token budget was 768 tokens per answer."), []);
});

test("flat front matter parses and ignores comments", () => {
  const fm = parseFrontMatter("---\n# note\ntitle: \"Hello: world\"\npublication_state: quarantined\n---\nbody");
  assert.equal(fm.title, "Hello: world");
  assert.equal(fm.publication_state, "quarantined");
  assert.equal(fm["# note"], undefined);
});

test("CJK detection", () => {
  assert.ok(hasCjk("线性代数"));
  assert.ok(!hasCjk("linear algebra"));
});

test("content permalinks follow the locale convention", async () => {
  const { createRequire } = await import("node:module");
  const { eleventyComputed } = createRequire(import.meta.url)("../src/content/content.11tydata.js");
  const permalink = eleventyComputed.permalink;
  assert.equal(permalink({ section: "projects", page: { fileSlug: "gomoku-lab" } }), "/projects/gomoku-lab/");
  assert.equal(permalink({ section: "projects", page: { fileSlug: "gomoku-lab.zh" } }), "/zh/projects/gomoku-lab/");
  assert.equal(permalink({ section: "writings", locale: "zh", page: { fileSlug: "poem" } }), "/zh/writings/poem/");
  assert.equal(permalink({ section: "writings", publication_state: "quarantined", page: { fileSlug: "poem" } }), false);
  assert.equal(permalink({ section: "notes", externalOnly: true, page: { fileSlug: "card.zh" } }), false);
});

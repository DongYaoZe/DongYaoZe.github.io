// Shared rules for the release gate. Kept dependency-free so `npm run check`
// needs nothing beyond Node itself.
import { TextDecoder } from "node:util";

const decoder = new TextDecoder("utf-8", { fatal: true });

/** Decode bytes as UTF-8, throwing on any invalid sequence. */
export function decodeUtf8(buffer) {
  return decoder.decode(buffer);
}

/**
 * Content-integrity rules. They target the demonstrated failure class
 * (non-ASCII text collapsing to literal "?" at a shell boundary) plus the
 * classic mojibake signatures, without banning ordinary question marks.
 */
export const integrityRules = [
  { id: "replacement-character", pattern: /\uFFFD/u },
  { id: "c1-control-character", pattern: /[\u0080-\u009F]/u },
  { id: "mojibake-fingerprint", pattern: /(?:Ã[\u0080-\u00BF]|Â[\u0080-\u00BF]|â€|ðŸ|锟斤拷|鈥)/u },
  { id: "repeated-question-run", pattern: /\?{2,}/u },
  // "15?15" and "1?9" are loss; "example.com/a?tab=x" is a query string and passes.
  { id: "question-between-alphanumerics", pattern: /[\p{L}\p{N}]\?(?![\p{L}\p{N}_-]+=)[\p{L}\p{N}]/u },
  { id: "wrapped-word-question", pattern: /\?[\p{L}\p{N}][\p{L}\p{N} _-]{0,80}\?/u },
  { id: "question-as-separator", pattern: /\s\?\s/u },
  { id: "question-before-power", pattern: /\?\)\^/u },
];

/**
 * Publication-boundary rules. Anything matching these must never reach the
 * public tree: local paths, internal task identifiers, secrets.
 */
export const leakRules = [
  { id: "windows-drive-path", pattern: /\b[A-Za-z]:\\[^\s"'<>]{2,}/ },
  { id: "windows-forward-slash-path", pattern: /\b[A-Za-z]:\/(?:Users|Documents|Desktop|Downloads|repos?|work|projects?)\//i },
  { id: "posix-home-path", pattern: /(?:\/home|\/Users)\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/ },
  { id: "localhost", pattern: /\blocalhost(?::\d+)?\b|\b127\.0\.0\.1\b/i },
  { id: "internal-task-id", pattern: /\bPS\d{3}\b/ },
  { id: "internal-task-path", pattern: /(?:^|[\s"'(\\/])(?:tasks|outputs)\/PS\d{3}/ },
  { id: "private-key-marker", pattern: /BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY/ },
  { id: "github-token", pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { id: "github-fine-grained-token", pattern: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { id: "aws-access-key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "slack-token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { id: "openai-style-key", pattern: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { id: "secret-assignment", pattern: /\b(?:api[_-]?key|secret|token|password)\s*[:=]\s*["']?[A-Za-z0-9+/_=-]{16,}/i },
];

export function matchingRuleIds(text, rules) {
  return rules.filter(({ pattern }) => pattern.test(text)).map(({ id }) => id);
}

/** First match per rule with a 1-based line number, for readable reports. */
export function findRuleMatches(text, rules) {
  const hits = [];
  for (const { id, pattern } of rules) {
    const match = pattern.exec(text);
    if (!match) continue;
    const line = text.slice(0, match.index).split("\n").length;
    hits.push({ id, line, sample: match[0].slice(0, 40) });
  }
  return hits;
}

/** Minimal flat front-matter reader: `key: value` lines only, comments ignored. */
export function parseFrontMatter(text) {
  const match = text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    data[kv[1]] = kv[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return data;
}

/** True when the text contains at least one CJK ideograph or kana. */
export function hasCjk(text) {
  return /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u.test(text);
}

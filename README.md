# Personal site

A quiet, Markdown-first portfolio and notebook for GitHub Pages: projects, research notebooks, writing, study notes, selected downloads, and a catalog of educational works. Live at <https://dongyaoze.github.io/>.

## Stack

- [Eleventy 3](https://www.11ty.dev/) at build time
- Nunjucks layouts and Markdown content
- one hand-written CSS file, no client-side JavaScript, no analytics
- a dependency-free release gate (`scripts/check-site.mjs`) that must pass before deployment
- GitHub Actions deployment to Pages

The generated `_site/` directory is disposable and is not committed.

## Local preview

Requirements: Node.js 24 (the GitHub workflow uses the same major version).

```bash
npm ci
npm run dev
```

Eleventy prints the local preview URL. For a production-equivalent check:

```bash
npm run check
```

That command rebuilds the site, runs the unit tests for the gate rules, and then verifies the generated output (see "Release gate" below). Two optional commands need the network:

```bash
npm run check:links   # every external link in the generated site must answer
npm run repos:diff    # compare src/_data/repos.json with the live GitHub inventory
```

## Information architecture

- `/` — home: identity, a short curated list of starting points, the six-section directory
- `/projects/` — project stories plus a grouped catalog of every public repository
- `/research/` — research notebooks with separate project-status and conclusion-status labels
- `/writings/` — essays, poetry, fiction, in the original language
- `/notes/` — curated entrance to study notes; graph-connected notes are read in Polymath
- `/downloads/` — rights-cleared artifacts only
- `/education/` — secondary catalog of books, solution sets, and translations with rights status
- `/about/` — public biography, contact route, publishing principles
- `/sitemap.xml`, `/feed.xml` and `/zh/feed.xml` (Atom), `/robots.txt`, `/404.html` (noindex)
- `/zh/…` — the Chinese edition of every page above

Section labels and blurbs live in `src/_data/sections.json`; the homepage starting points in `src/_data/home.json`; the repository catalog in `src/_data/repos.json`.

## Chinese edition (中文版)

Every page exists in two editions: English at the root and Simplified Chinese under `/zh/`. English URLs never change. Index pages are single templates paginated over `src/_data/locales.json`, so one file produces both `/projects/` and `/zh/projects/`; their copy and every interface string live in `src/_data/i18n.js`. Each page links its counterpart with `hreflang` and a header switch, and each edition has its own Atom feed (`/feed.xml`, `/zh/feed.xml`).

A content entry gets a Chinese edition by adding a twin file with the same slug and a `.zh.md` suffix (for example `gomoku-lab.md` and `gomoku-lab.zh.md`), with `lang: zh-CN` and Chinese front matter. A file may also declare `locale: zh` to belong to the Chinese edition alone. When a twin is missing, catalog links fall back to the English page and the Chinese index simply omits the entry. Chinese one-liners for the repository catalog are the `oneLinerZh` and `labelZh` fields in `src/_data/repos.json`; section labels are in `src/_data/sections.json`; homepage picks carry `whyZh` in `src/_data/home.json`.

The release gate requires every Chinese route to declare `lang="zh-CN"` and contain CJK text, every indexable page to carry a self-referencing `hreflang` plus `x-default`, and both feeds to resolve.

## Adding content

Entries live under `src/content/<section>/` as ordinary Markdown files. Their URL is `/<section>/<file-slug>/`, so a published filename must never change. Start from this front matter:

```yaml
---
layout: layouts/item.njk
title: Clear public title
summary: One or two sentences used on cards, in metadata, and in the feed.
date: 2026-08-20
kind: Project story
section: projects
status: active
tags: [projects]
lang: en
---
```

### Common fields

| Field | Purpose |
| --- | --- |
| `title`, `summary`, `date` | Public title, standalone description, publication date (`YYYY-MM-DD`). |
| `updated` | Optional date of the last substantial revision; shown on the page and used in the feed. |
| `kind` | Reader-facing type such as `Essay`, `Research notebook`, `Knowledge system`, `Font`. |
| `section` | `projects`, `research`, `writings`, `notes`, `downloads`, or `education`. Drives the URL and the current-section cue in the navigation. |
| `status` | Optional short public status such as `active`, `maintained`, `experimental`. Never internal workflow state. |
| `tags` | Must include the section name. |
| `lang` | Page language, `en` or `zh-CN`; applied to the document. |
| `repository`, `live`, `education` | Optional links rendered as chips: canonical repository, live site, catalog record. |
| `externalUrl` + `externalOnly: true` | An outbound card whose canonical page lives elsewhere (for example a Polymath note). No page is generated here. |
| `ogType` | Optional; `article` for research and writing entries. |

### Research fields

Research pages keep two axes apart. `project_status` (`exploratory`, `active`, `paused`, `completed`, `archived`) describes the work; `conclusion_status` (`none`, `pending`, `negative`, `mixed`, `tentative-support`, `supported-in-scope`, `externally-validated`) describes only the reported evidence. Also set `entry_type`, `publication_status`, `evidence_availability`, an optional one-sentence `question`, and keep an `updated` date and a change log. Planned candidates must read as planned, not as completed work.

### Writings provenance fields

`authorship` (`original` or `translation`), `editorial_material` (`none`, `human-edited`, `ai-assisted`, `mixed`), `text_integrity` (`verified`, `recovered-verified`, `partial`, `corrupt`, `unverified`), `publication_state` (`public`, `quarantined`, `draft`, `retired`), and `form: poetry` for verse layout. Original text and later commentary must be separate sections on the page.

### Editorial states

`publication_state: quarantined` removes an entry from every collection and suppresses its page while the file stays in the tree with a comment explaining what is needed. The release gate refuses to build a quarantined route and refuses generated text that shows the corruption signature. Two poems are currently quarantined because every non-ASCII character in them was lost before the first commit; they must be restored from the author's original copy, never reconstructed from memory or style.

### Education records

Records in `src/content/education/` use `layouts/education.njk` and flat fields: `educationType` (`book`, `solution-set`, `translation`, `edition`), `upstreamTitle`, `upstreamCreators`, `upstreamEdition`, `role`, `workLang`, `workStatus`, `rightsStatus`, `rightsNote`, `licenseNote`, `artifactStatus` (`none`, `hold`, `cleared`), and `order`. A `downloadUrl` is only allowed with `artifactStatus: cleared`, `licenseScope`, and `rightsEvidence`; the gate enforces this. A public repository is not redistribution permission.

### Repository catalog

`src/_data/repos.json` is a hand-curated snapshot of the public repository inventory: group, one-line purpose, labels, and links to a story or catalog record when one exists. Keep `expectedCount` in step with the number of entries. `npm run repos:diff` reports additions and removals on GitHub so the file can be updated by hand; the gate also fails on any GitHub link that points at a repository missing from the catalog.

## Release gate

`npm run check` fails the build when any of the following holds:

- a file under `src/` or `_site/` is not valid UTF-8, contains U+FFFD, C1 controls, or classic mojibake, or shows the literal-`?` loss signature (`??`, `15?15`, `?word?`, ` ? `, `?)^`);
- any public text matches a publication-boundary rule: local Windows or POSIX paths, `localhost`, internal task identifiers, private-key markers, or common token shapes;
- a quarantined entry has been generated, or its title appears anywhere in the output;
- a page lacks exactly one `<h1>`, a language attribute, a title, or a description, or a Chinese route is not `lang="zh-CN"` with CJK text;
- an indexable page lacks a self-referencing `hreflang` link with an `x-default`, or an `hreflang` target is missing;
- an indexable page lacks exactly one self-referencing canonical URL and a matching `og:url`, or the 404 page claims one;
- a root-relative link, resource, or fragment does not resolve, or a relative link is used;
- the sitemap does not equal the set of indexable pages, or `robots.txt` does not advertise it;
- the feed has duplicate ids or links to a missing page;
- the repository catalog is inconsistent, or a GitHub link points outside it;
- an education record breaks the download rule above.

Always write content files as UTF-8. The original corruption came from piping text through a Windows PowerShell session with an ASCII output encoding; the gate exists so that class of loss can never deploy again.

## GitHub Pages deployment

`.github/workflows/deploy-pages.yml` builds `_site/`, runs the full check, and deploys with GitHub's official Pages actions. Pushing to `main` deploys. The build job has read-only permissions; only the deploy job can write Pages.

## Design notes

Ink-and-paper palette, serif display type, system sans-serif body text with CJK fallbacks, responsive grids, visible keyboard focus, a skip link, reduced-motion handling, automatic dark mode, and a print stylesheet. Light-theme secondary text meets the 4.5:1 contrast threshold on card backgrounds. There are no web-font requests.

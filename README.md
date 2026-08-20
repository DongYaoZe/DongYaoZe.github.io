# Personal site

A quiet, Markdown-first portfolio and writings hub for GitHub Pages. The first version intentionally contains only public-safe sample content; substantive material should arrive through a separate editorial pass.

## Stack

- [Eleventy 3](https://www.11ty.dev/) at build time
- Nunjucks layouts and Markdown content
- one hand-written CSS file
- no client-side framework and no production database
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

That command rebuilds the site and verifies required routes, internal links, and a small set of accidental-private-output patterns.

## Information architecture

- `/` — Home
- `/projects/` — public repositories, tools, project stories
- `/research/` — selected research narratives and exploratory work
- `/writings/` — essays, poetry, fiction, longer project narratives
- `/notes/` — study notes
- `/downloads/` — intentionally public redistributable artifacts
- `/about/` — concise public biography and site purpose

## Adding content

Entries live under `src/content/<section>/` and are ordinary Markdown files. Start from this front matter shape:

```yaml
---
layout: layouts/item.njk
title: Clear public title
summary: One or two sentences used on index cards and in metadata.
date: 2026-08-20
kind: Project story
section: projects
status: active
tags: [projects, featured]
sample: false
lang: en
---
```

### Content fields

| Field | Purpose |
| --- | --- |
| `title` | Public page title. |
| `summary` | Short standalone description for indexes and metadata. |
| `date` | Publication date in `YYYY-MM-DD`. |
| `kind` | Human-readable type such as `Essay`, `Research note`, `Project story`, or `Download`. |
| `section` | URL/index section: `projects`, `research`, `writings`, `notes`, or `downloads`. |
| `status` | Optional public status such as `active`, `archived`, or `draft narrative`. Do not encode private workflow state here. |
| `tags` | Must include the section name; add `featured` when the home page should show the item. |
| `sample` | `true` only for scaffold/example material. |
| `lang` | Page language such as `en` or `zh-CN`; the layout applies it to the document. |

Optional fields can be added as the editorial model matures, for example `repository`, `externalUrl`, `downloadUrl`, `license`, `version`, or `series`. Prefer stable public URLs. Never mirror a private directory into `src/content` automatically.

## Editorial ingestion rule

Treat publication as an explicit selection process:

1. Copy only material that has been reviewed for public release.
2. Rewrite local paths, internal codenames, issue references, and private repository links before adding the page.
3. Put downloadable binaries in a deliberate public release location rather than bulk-copying source folders.
4. Run `npm run check` and the repository secret scan before each release.

This repository is a publishing surface, not a backup of personal working directories.

## GitHub Pages deployment

The included `.github/workflows/deploy-pages.yml` builds `_site/` and deploys it with GitHub's official Pages actions.

For a future `<username>.github.io` repository:

1. Push this repository to the `main` branch of `<username>.github.io`.
2. In **Settings → Pages**, choose **GitHub Actions** as the source.
3. Push to `main` or run the workflow manually.

No remote is created by this bootstrap task. Add the remote only when the intended public repository and account are confirmed.

## Design notes

The visual system uses an ink-and-paper palette, serif display type, system sans-serif body text, CJK fallbacks, responsive grids, visible keyboard focus, a skip link, reduced-motion handling, and automatic dark mode. There are no web-font requests or analytics by default.

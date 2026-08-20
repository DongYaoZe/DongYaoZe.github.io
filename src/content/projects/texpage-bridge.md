---
layout: layouts/item.njk
title: TeXPage Bridge + DeepSeek Harness Plugin
summary: A low-privilege cloud-build broker for Git worktrees, now exposed as an official DeepSeek Harness/Cordis plugin surface.
date: 2026-08-20
kind: Agent infrastructure
section: projects
status: public ? active
tags: [projects, featured]
lang: en
---
`texpage-bridge` separates ordinary editing agents from privileged browser, Git and cloud-build state. A central broker freezes a worktree snapshot, queues the build, drives a persistent TeXPage-compatible compiler session, downloads artifacts centrally, and returns only sanitized paths and QA metadata.

The repository now also contains a plugin for the official **DeepSeek Harness** (`dsh`) / Cordis ecosystem, while retaining a generic Agent Skill interface as a fallback.

- Repository: <https://github.com/DongYaoZe/texpage-bridge>
- DeepSeek Harness integration: `integrations/deepseek-harness/texpage-bridge/`
- Security boundary: callers do not receive browser cookies, Git credentials, signed artifact URLs, or private project registries.

The plugin tracks a developer-preview ecosystem, so compatibility is tested explicitly instead of assuming a permanently stable ABI.

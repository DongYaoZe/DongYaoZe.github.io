---
layout: layouts/item.njk
title: TeXPage Bridge and DeepSeek Harness plugin
summary: A low-privilege cloud-build broker for Git worktrees, now exposed as an official DeepSeek Harness/Cordis plugin surface.
date: 2026-08-20
kind: Agent infrastructure
section: projects
status: active
repository: https://github.com/DongYaoZe/texpage-bridge
tags: [projects]
lang: en
---
`texpage-bridge` separates ordinary editing agents from privileged browser, Git and cloud-build state. A central broker freezes a worktree snapshot into a temporary root commit, queues the build, drives a persistent TeXPage-compatible compiler session through one long-lived Chromium broker, downloads artifacts centrally, and returns only sanitized paths and QA metadata.

The repository also contains a plugin for the official **DeepSeek Harness** (`dsh`) / Cordis ecosystem, while retaining a generic Agent Skill interface as a fallback.

- Security boundary: callers do not receive browser cookies, Git credentials, signed artifact URLs, or private project registries.
- Concurrency: different projects compile in parallel across a fixed pool of broker-owned browser windows; the same project is serialized so two snapshots cannot race one remote branch.
- Release discipline: one formal source release corresponds to one newly reserved cloud version, and a failed publish is recovered with an ordinary build rather than another reservation.

The plugin tracks a developer-preview ecosystem, so compatibility is tested explicitly instead of assuming a permanently stable ABI.

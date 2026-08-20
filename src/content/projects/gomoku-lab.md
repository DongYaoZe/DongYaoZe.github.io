---
layout: layouts/item.njk
title: Gomoku Lab
summary: A 15?15 Gomoku course project spanning heuristic search, Minimax, MCTS and AlphaZero-style experiments, with a newly regression-tested VCF solver.
date: 2026-08-20
kind: AI course project
section: projects
status: public ? maintained
tags: [projects]
lang: en
---
`gomoku-lab` is an older course project that became useful again because some ?finished? search logic was not actually correct.

A 2026 maintenance pass reproduced a VCF (Victory by Continuous Fours) bug: the original code could confuse the absence of a real winning completion with a forcing line, mishandle double threats, and ignore optional forbidden-move legality. The corrected search now counts legal immediate winning completions, treats two completions as an unstoppable double threat, recurses only through a unique forced block, prioritizes the side-to-move's immediate win, and regression-tests state restoration.

Seven deterministic VCF tests now cover these semantics.

Repository: <https://github.com/DongYaoZe/gomoku-lab>

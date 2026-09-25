---
layout: layouts/item.njk
title: Polymath
summary: 一个已部署的学习图谱，正在成为大学学习笔记、课程关系与技术博客的家。
date: 2026-08-20
kind: 知识系统
section: projects
status: 进行中
repository: https://github.com/DongYaoZe/polymath-project
live: https://dongyaoze.github.io/polymath-project/
tags: [projects]
lang: zh-CN
---
Polymath 最初是一个交互式课程知识图谱，现在也在成为大学笔记与博客文章的公开阅读层。

站点由三部分组成：用于导航的公开学习图谱、作为长期内容的 Markdown 笔记与博客，以及只留在读者自己浏览器里、不进入仓库的个人学习进度。笔记与图谱节点双向链接：图谱中的课程通向它的笔记，笔记也能回到它的课程。

发布边界是有意为之的：网站可以呈现一个有用的**派生学习图谱**，而原始培养方案数据、来源标识与批量重建元数据都不进入公开仓库。客户端"加密"不被当作保护手段：浏览器能解密的东西，抓取器也能。

静态构建只用 Python 标准库，通过 GitHub Pages 部署，不需要仓库密钥。

属于这个图谱的学习笔记会先作为可阅读的页面发布，只有在确有价值时才提供可下载文件。本站的[学习笔记](/zh/notes/)栏目是它们的精选入口。

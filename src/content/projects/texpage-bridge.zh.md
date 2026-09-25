---
layout: layouts/item.njk
title: TeXPage Bridge 与 DeepSeek Harness 插件
summary: 一个面向 Git 工作树的低权限云端编译代理，现已作为官方 DeepSeek Harness/Cordis 插件接口提供。
date: 2026-08-20
kind: 智能体基础设施
section: projects
status: 进行中
repository: https://github.com/DongYaoZe/texpage-bridge
tags: [projects]
lang: zh-CN
---
`texpage-bridge` 把普通的编辑智能体与高权限的浏览器、Git 和云端编译状态隔离开。一个中心代理把工作树快照冻结为临时根提交，把构建排入队列，通过一个长期存活的 Chromium 代理驱动与 TeXPage 兼容的编译会话，集中下载产物，只把净化后的路径与质量检查元数据返回给调用方。

仓库还包含一个面向官方 **DeepSeek Harness**（`dsh`）/ Cordis 生态的插件，同时保留通用的 Agent Skill 接口作为后备。

- 安全边界：调用方不会拿到浏览器 Cookie、Git 凭据、签名产物 URL 或私有项目注册表。
- 并发：不同项目可在一组固定的、由代理持有的浏览器窗口中并行编译；同一项目串行化，避免两个快照争抢同一个远程分支。
- 发布纪律：一次正式的源码发布对应一个新预留的云端版本；发布失败时用普通构建恢复，而不是再预留一个版本。

插件跟踪的是一个开发者预览生态，因此兼容性通过显式测试保证，而不是假定远程 ABI 永远稳定。

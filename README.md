<p align="center">
  <a href="https://blog.xlmy.net/">
    <img src="static/landscape.svg" width="272" alt="山谷里的小屋">
  </a>
</p>

<h1 align="center">Blog Rec · 技术与生活札记</h1>

<p align="center">记录编程实践、网络运维、硬件维修和日常生活中的发现。</p>

<p align="center">
  <a href="https://blog.xlmy.net/"><strong>阅读博客</strong></a> ·
  <a href="https://blog.xlmy.net/archives/">文章归档</a> ·
  <a href="https://blog.xlmy.net/tags/">标签</a> ·
  <a href="https://blog.xlmy.net/search/">全文搜索</a> ·
  <a href="https://blog.xlmy.net/index.xml">订阅 RSS</a>
</p>

## 文章选读

- [企业网管笔记](https://blog.xlmy.net/posts/网管笔记/)　从近 300 人办公区的布线和网段规划，写到同事说“又上不了网了”时的排查顺序。
- [Docker 常用命令与实践](https://blog.xlmy.net/posts/docker常用命令与实践/)　按搭建开发环境的顺序，整理镜像管理、容器配置和端口映射。
- [学修电路板时踩过的坑](https://blog.xlmy.net/posts/维修日常/)　从认识仪表到定位故障，记下动手换件前要做的检查。
- [生活里的实用小事](https://blog.xlmy.net/posts/个人生活中一些实用的技巧/)　从出门随身带什么，到怎么让办公和午休更舒服。

## 关于项目

Blog Rec 是一个用 **Hugo** 和 **PaperMod** 搭建的中文个人博客。每篇文章和配图保存在 `content/posts/` 下的独立目录里，可以直接编辑 Markdown，也可以通过 [Sveltia CMS](https://blog.xlmy.net/admin/) 写作。GitHub Actions 负责测试和构建，静态站点由 GitHub Pages 托管。

## 本地运行

首次使用请安装 Git、Node.js（版本见 [`.nvmrc`](.nvmrc)）、curl 和 tar。在 Windows PowerShell 中执行以下命令。

```powershell
git clone --branch main https://github.com/sxby0825/blog-Rec.git
Set-Location .\blog-Rec
npm.cmd ci
npm.cmd run setup
npm.cmd run dev
```

打开[本地博客](http://localhost:1313/)或[本地后台](http://localhost:1313/admin/)。之后在项目目录运行 `npm.cmd run dev` 即可。Linux 用户用 `cd blog-Rec` 进入目录，将 `npm.cmd` 换成 `npm`。

## 维护文档

- **[换机与部署指南](docs/new-device.md)**　从 GitHub 恢复项目、在多台设备间同步写作、重新部署网站。
- [上线与维护](docs/operations.md)　管理文章与配图、配置 Pages、排查故障、核对旧稿。
- [发布检查](docs/release-readiness.md)　核对公开范围、站点地址和上线结果。

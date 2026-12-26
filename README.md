# Blog Rec

Hugo 负责生成静态站，PaperMod 提供中文页面，Sveltia CMS 在浏览器里编辑 Markdown。原稿保留在 `blogmd/`。站点只读取 `content/` 中的文章。

**先写作，再确认读者能看到什么。** GitHub Pages 发布地址为 [Blog Rec](https://sxby0825.github.io/blog-Rec/)，[文章管理](https://sxby0825.github.io/blog-Rec/admin/) 随站发布。本地构建默认保留 `https://blog.xlmy.net/`，主域保留导航。首次安装见下文，发布步骤见[维护指南](docs/operations.md)和[发布检查](docs/release-readiness.md)。

| 用途 | PowerShell 命令 | 结果 |
| --- | --- | --- |
| 本地写作 | `npm.cmd run dev` | [博客](http://localhost:1313/) 和 [CMS](http://localhost:1313/admin/)，含草稿和未来文章 |
| 核对公开范围 | `npm.cmd run preview` | [发布预览](http://localhost:1315/)，含后台，排除草稿、未来文章和过期文章 |
| 核对原稿 | `npm.cmd run audit:notes` | 对照本地原稿与实际站内文章，提示缺失文件和改动 |
| 回归检查 | `npm.cmd test` | 检查模板、文章渲染、搜索、中文路径、附件和发布规则 |
| 试构建 | `npm.cmd run build` | 重新生成并检查 `public/`，默认使用博客域名 |
| 发布构建 | `npm.cmd run release` | 默认使用 `https://blog.xlmy.net/`，只生成文件，不上传 |

## 查看和核对旧文

运行 `npm.cmd run dev`，打开[本地归档](http://localhost:1313/archives/)。`blogmd/` 保存迁移时的 49 份原稿。后台编辑、删除的是 `content/posts/` 中的站内稿。新建或导入的文章默认保存为草稿，当前公开范围可在[发布预览](http://localhost:1315/archives/)查看。

前一轮只建了 38 个页面，其中 13 篇为节选。这次补建 11 篇，扩写 13 篇，另外修订 18 篇、核对保留 7 篇。站内稿沿用原文件名生成的路径，按正文拟标题。例如 `Spring初学笔记.md` 的原题和内容是 sqlmap，目录仍是 `spring初学笔记`。

**需要逐字对照时看原稿。** 站内稿做了分段、补图和改写。部分缺失截图用文字、表格或示意图说明。部分高风险操作和清单改为原理、防护或故障复盘，个人信息和连接凭据做了相应处理。技术文章中的本机地址、命令和已确认的示例口令按原样保留，切勿将示例口令用于真实服务。

- 在文件管理器中打开 `.tools/迁移核对.html`，可以按标题、原文件名、处理情况、图片和关键词筛选。展开一篇可直接查看原始 MD、站内 MD 与本地预览。`.tools/迁移核对.csv` 记录逐篇路径和 SHA-256。
- `.tools/full-migration-20261226/originals.zip` 保存 49 份原稿和 66 张本地原图。`site-before.zip` 是本次修改前的文章及 README，`site-after.zip` 保存复核后的 `content/posts/`，包括演示文、栏目文件和 153 张配图。
- 这些核对文件和备份是本机快照，不随 Git 同步，也不会随文章编辑更新。旧的 `.tools/blog-rec-drafts.zip` 等仍是早期快照。发布范围以当前 `content/posts/` 和最新一次正式构建为准。

### 日后查漏

`npm.cmd run audit:notes` 只读原稿与文章，把结果写入 `.tools/notes-audit.json`。它核对每份原稿对应的文章文件、标题和非空正文，提示空目录、冲突、残留节选标题以及导入器未扫描的子目录 MD。若本机保留 `.tools/notes-baseline.json`，还会列出相对本次快照的改动及缺失原稿。之后正常写作出现的哈希变化只作提示。没有原稿目录的检出副本仍可运行 `npm.cmd test`。

文件匹配不能判断文字含义是否等同。变动后用核对清单对照两版正文，运行 `npm.cmd test` 验证实际渲染和附件。导入试算只判断是否会写入，遇到已经存在的空目录也会跳过。

## 本机启动

在 PowerShell 中执行以下命令。依赖已经安装过时，每次只需要启动预览。

```powershell
Set-Location 'D:\web_test\blog-Rec'
npm.cmd run dev
```

- 打开 [博客首页](http://localhost:1313/)，可以浏览归档、标签和搜索。开发模式会显示草稿及未来日期的文章，保存文件后页面自动更新。
- 打开 [文章管理](http://localhost:1313/admin/)，按下文的本地仓库方式编辑文章。
- 在启动服务的终端按 `Ctrl+C` 停止。执行导入、测试或构建可另开一个 PowerShell 窗口，并切换到相同目录。

## 新电脑首次安装

自动安装脚本支持 Windows 和 Linux 的 x64、arm64。本机使用 Windows x64、Node.js 22.20.0、npm 11.6.1。项目要求 Node.js 22.13.0 或更高版本，建议使用 `.nvmrc` 中的版本。需要 Git、curl 和 tar，首次安装需能访问 npm 和 GitHub。

```powershell
node --version
npm.cmd ci
npm.cmd run setup
npm.cmd test
npm.cmd run dev
```

`npm.cmd ci` 使用锁文件安装依赖。`setup` 校验下载文件的 SHA-256，将 Hugo 0.173.1 安装到 `.tools/hugo/`，将 PaperMod 修订版 `2ede2cdb9cdb` 安装到 `themes/PaperMod/`，再用 Vite 打包 Sveltia CMS 5.22.0。无需全局安装 Hugo 或启动 CMS 代理。Linux 使用 `npm` 代替 `npm.cmd`。

从 Git 获取项目时，另行复制自己备份的 `blogmd/`。仅运行示例站或写新文章无需原稿。若下载失败，检查网络后重新执行 `npm.cmd run setup`。若提示版本不匹配，先备份并移走提示中的依赖目录，再重试。

## 从原稿到草稿

### 先看效果，不写入文章目录

```powershell
npm.cmd run import:check
npm.cmd run preview:notes
```

检查命令只更新 `.tools/import-report.json`。报告给出原文件、目标路径、处理状态、本地图片引用、疑似 HTML 和是否用修改时间补日期。`preview:notes` 在 `.tools/` 复制当前站点内容并临时加入原稿，打开 [原稿预览](http://localhost:1314/) 即可查看。它可以和 1313 端口的日常预览同时运行。已存在的文章优先，修改后需重启这份预览。正常按 `Ctrl+C` 退出时会清理临时副本。不要在临时目录里改稿。

原稿中有 14 篇使用了共 61 个本地图片路径，另有 344 处外部图片引用。后来补回的 66 张图片放在 `blogmd/原文件名/` 里。整理稿中用到的照片、截图和示意图都和各自的 `index.md` 放在一起。点正文图片可以打开本地大图。原稿保留旧路径，核对站点显示请用 1313 的写作预览。

本次本地记录在 `.tools/full-migration-20261226/`。`文章核对.csv` 逐篇记录处理情况，`本地原图.csv` 列出 66 张原图的去向，`原稿图片引用.csv` 记录原稿中的图片引用和处理结果，`配图来源.csv` 列出 153 张站内图片的来源与校验值。152 张在正文中显示，另 1 张在后台模板文章里通过文字链接打开。原图可能被合并、裁剪或留在本地归档。缺失的课程海报已用文字目录代替，无关截图和失效占位图未采用。其中 82 张源自网页资料或旧稿外链，显示和放大都使用站内副本，图注可保留来源链接。图片来源记录与使用授权分开核对。

`layouts/posts/_markup/render-image.html` 为本地图片预留尺寸。SVG 使用根元素的像素宽高，保留按比例显示的图片原有行为。

以下命令只列出原始 Markdown 里的本地图片路径。要检查整理稿里的图片，运行 `npm.cmd test`。

```powershell
Get-Content -Raw -Encoding UTF8 .tools/import-report.json |
  ConvertFrom-Json |
  ForEach-Object { $_ } |
  Where-Object { $_.localImages.Count -gt 0 } |
  Select-Object file, target, localImages
```

### 确认后再导入

先试一篇。文件名包含空格或括号时保留引号。

```powershell
npm.cmd run import -- "个人生活中一些实用的技巧.md"
```

以下命令会把没有对应站内文章的首层原稿写成草稿，不会执行文字润色或修复图片。如果曾经从后台删除文章，批量导入可能会重新创建同名草稿。日常写作和预览无需执行导入。

```powershell
npm.cmd run import
```

导入脚本读取 `blogmd/` 第一层的 UTF-8 `.md` 文件，扩展名不区分大小写。支持标准 YAML 头部、这批旧稿中省略开头 `---` 的写法和普通 Markdown。标题依次取元数据、一级标题、文件名。保留作者、描述、标签、分类和正文。无时区的日期按东八区解释，缺日期时取文件修改时间。旧主题的 `layout` 和其他自定义字段不自动迁移。

每篇写入 `content/posts/<目录名>/index.md`，默认 `draft: true`。目录名从文件名生成，保留中文，英文字母转为小写，连续标点或空格转为短横线。重复执行会跳过已有目录及同名的 `.md` 文件。不同原稿生成相同目录名时会先报错，请调整冲突的文件名。导入后直接编辑 `content/posts/`，后续更改原稿不会自动同步。

- 把每篇文章的图片放在该篇 `index.md` 旁。例如 `![截图](1.png)` 指向同目录的 `1.png`。带子目录的引用需保留相对路径，或修改正文。脚本不下载外链、不复制图片。
- Hugo 保持 `unsafe: false`。预览提示 `Raw HTML omitted` 时，请核对正文，将要显示的图片、链接改写成 Markdown，把要展示的 HTML 示例放入代码块。报告的 `htmlToCheck` 是初筛，代码示例也可能命中。
- 原稿和本地报告已加入 `.gitignore`。**导入后的草稿可被 Git 跟踪**。公开仓库中的源码仍可见，提交前请核对个人信息、密钥、外链和转载授权。

## 写作与管理

### 在其他设备上编辑

1. 部署成功后，用可信设备打开 [Pages 后台](https://sxby0825.github.io/blog-Rec/admin/)。登录页公开，写入需要 GitHub 账号有权向 `sxby0825/blog-Rec` 的 `main` 分支提交。
2. 在 GitHub 创建有到期日的细粒度个人访问令牌，仅选择 `sxby0825/blog-Rec`，给 **Contents** 授予 **Read and write**。在 Sveltia 内置的 GitHub 访问令牌入口登录。不要把令牌放进文件、网址、截图或聊天记录。
3. 保存会提交到 `main`。启用 `DEPLOY_PAGES=true` 后，Actions 验证成功会自动部署。**草稿正文及附件在公开仓库里也可见**。写完从用户菜单退出，确认回到登录页。令牌丢失时立即在 GitHub 撤销。
4. 切回本地写作前先检查工作区，保留未提交的修改，再同步最新的 `main` 并刷新编辑器。详细设置见[上线与维护](docs/operations.md)。

### 在本机编辑

1. 启动 `npm.cmd run dev`，在桌面版 Chrome 或 Edge 打开 [后台](http://localhost:1313/admin/)。
2. 点击“使用本地仓库”，选择包含 `.git`、`hugo.yaml`、`content/` 的项目根目录 `D:\web_test\blog-Rec`，按浏览器提示允许读写。不要选 `blogmd/` 或 `public/`。
3. 在“内容 → 文章”中点击标题编辑已有文章，或点“新建”。在正文工具栏点“图片”可插图，优先选“条目资源”，让图片随文章存放。点击“保存”或按 `Ctrl+S` 写入本地文件。
4. 准备公开时关闭“草稿”开关，确认写作时间已到并保存。临时下架时重新打开“草稿”并保存。永久删除可在文章列表勾选条目，点“删除”并确认。
5. 另开 PowerShell 运行 `npm.cmd run preview`，在 [1315 归档](http://localhost:1315/archives/) 核对公开范围。用“使用本地仓库”保存只写入本机。核对变更并推送源码到远程 `main` 后，Actions 才会构建。

本地模式无需 GitHub 令牌。登录方式和文章字段见 `static/admin/config.yml`。

不用后台也可以执行以下命令创建文章，模板会生成 `content/posts/my-first-note/index.md`。将 `my-first-note` 换为希望使用的目录名。

```powershell
npm.cmd run hugo -- new content posts/my-first-note
```

## 测试与发布

```powershell
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw '测试失败，停止发布' }
npm.cmd run release
```

测试会单独构建现有文章，核对搜索索引、目录锚点、本地图片和代码块渲染。随后在隔离目录测试原稿导入，检查元数据、命名冲突、重复导入、后台路径和草稿清理。无原稿时使用测试样本。构建会清理 `public/` 中过期的页面，只应在该目录存放生成物。开发预览和构建都只在本机运行。

本地模拟 Pages 发布用 `npm.cmd run release -- --baseURL https://sxby0825.github.io/blog-Rec/`。脚本优先读取 `--baseURL`，其次是环境变量 `HUGO_BASEURL`，最后读取 `hugo.yaml` 中的 `https://blog.xlmy.net/`。Actions 启用 Pages 后自动取部署地址。

正式构建校验后台入口、配置和打包资源，排除草稿、未来和过期文章，并检查站点地址、RSS、搜索索引和站点地图。`static/uploads/` 是公开目录，包括仅被草稿引用的全局图片。Pages 只部署 `public/` 中的文件。源码仓库排除 `public/`、`static/admin/cms/`、原稿、本地工具和依赖。

## 目录速查

| 位置 | 用途 |
| --- | --- |
| `hugo.yaml` | 站点名、首页文案、菜单、语言、时区、主题、搜索与域名 |
| `config/production/hugo.yaml`、`scripts/admin.mjs` | 限制后台发布范围、校验资源和站点路径、处理全局图片并清理下架文件 |
| `.github/workflows/site.yml` | 自动测试，按需启用 Pages 发布 |
| `docs/operations.md` | 首次上线、日常发布和故障处理 |
| `blogmd/` | 原始 Markdown，仅本地保存 |
| `content/posts/` | 文章和各自的附件，一个目录一篇 |
| `content/archives.md`、`content/search.md` | 归档和搜索入口 |
| `content/tags/`、`content/categories/` | 标签与分类页标题 |
| `archetypes/posts/` | 命令行新文章模板 |
| `layouts/_partials/`、`assets/css/extended/` | 首页模板和样式覆盖，定制时修改这里 |
| `static/` | 图标、插画和公共资源 |
| `static/admin/`、`cms/` | 后台入口、字段配置和打包源码。修改打包源码后运行 `npm.cmd run cms` |
| `scripts/`、`tests/` | 环境安装、Hugo 启动、导入工具和自动化测试 |
| `.tools/`、`themes/PaperMod/`、`node_modules/` | 本地工具、报告和可重新安装的依赖 |
| `public/` | 静态构建产物，可重新生成 |

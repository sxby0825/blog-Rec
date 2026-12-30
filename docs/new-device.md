# Blog Rec 换机与部署指南

**只换电脑，做完前两节就能继续写作。** 博客由 GitHub Pages 托管，旧电脑关机不影响访问。沿用原仓库和域名时，保留现有 Pages、DNS 和反向代理设置即可。只想在浏览器里改稿，直接看第 4 节。

[源码仓库](https://github.com/sxby0825/blog-Rec) · [线上博客](https://blog.xlmy.net/) · [文章管理](https://blog.xlmy.net/admin/) · [发布记录](https://github.com/sxby0825/blog-Rec/actions/workflows/site.yml)

## 1. 换机前检查旧电脑

在旧电脑的项目目录执行下面两行。旧电脑已无法使用时，直接从第 2 节开始，能取回的内容以 GitHub 上的 `main` 为准。

```powershell
git fetch origin
git status --short --branch
```

- 如果只显示 `## main...origin/main`，本地 `main` 已和远端一致。若列出了文件，请按第 3 节检查并提交要同步的内容。出现 `ahead` 表示还有提交没推送。推送后到 GitHub 确认最新文章和图片都在。
- **单独检查 `blogmd/`。** 克隆无法取回原稿、`.tools/` 下的本机报告和未推送的修改。需要保留的原稿和私人草稿请单独拷走。仓库里的 `content/posts/` 已包含站内文章，无需重新导入。
- `node_modules/`、Hugo、PaperMod、后台打包文件和 `public/` 可以重新生成。旧电脑转手前，退出 GitHub 和后台，撤销该设备不再使用的令牌。

## 2. 在新电脑上恢复写作环境

安装 Git 和自带 npm 的 Node.js。Node.js 版本以仓库的 [`.nvmrc`](https://github.com/sxby0825/blog-Rec/blob/main/.nvmrc) 为准（当前为 `22.20.0`）。确认能运行 `curl` 和 `tar`，并能连接 GitHub 和 npm。自动安装支持 Windows 和 Linux 的 x64、arm64。使用 macOS 时，可按第 4 节在线写作。

在准备存放项目的**上一级目录**打开 PowerShell，逐行执行。遇到报错先停下，修好后从失败的命令继续。

```powershell
git clone --branch main https://github.com/sxby0825/blog-Rec.git
Set-Location .\blog-Rec
npm.cmd ci
npm.cmd run setup
npm.cmd test
npm.cmd run dev
```

Linux 用 `cd blog-Rec` 进入目录，把 `npm.cmd` 换成 `npm`。`ci` 按锁文件安装依赖，`setup` 下载并校验 Hugo 和 PaperMod，再打包 Sveltia CMS。日常启动只需 `npm.cmd run dev`。同步后若 `package-lock.json` 有变化，先重跑 `ci` 和 `setup`。

### 怎样确认恢复成功

1. 在[本地首页](http://localhost:1313/)点开一篇文章，检查正文和配图。
2. 用桌面版 Edge 或 Chrome 进入[本地后台](http://localhost:1313/admin/)，选“使用本地仓库”，授权包含 `.git` 和 `hugo.yaml` 的整个 `blog-Rec` 文件夹。看到文章列表即可编辑。
3. 本地模式无需令牌，保存只写入这台电脑。使用期间保持终端运行，用完按 `Ctrl+C` 停止。

## 3. 在多台电脑之间写作和发布

### 动笔前先同步

在项目根目录运行 `git status -sb`。确认当前是 `main`，且没有待处理的本地修改，再执行以下命令。用过在线后台后也要先同步。若 1313 服务已在运行，只需同步后刷新页面。

```powershell
git pull --ff-only
npm.cmd run dev
```

### 写作和预览

在本地后台的“文章”里新建或修改文章，也可以直接编辑 `content/posts/文章目录/index.md`。图片放在同一目录。要公开时关闭“草稿”，核对写作时间（上海时区）。

未保存的修改直接看后台预览面板；“打开博客”链接仍是已部署版本。本地保存后 1313 自动更新，但不会自动提交到 GitHub。线上 GitHub 模式保存会提交到 `main` 并触发现有流水线，无需本机构建；等待同一提交的测试和部署成功，再刷新博客。具体时效、正文兼容规则和缓存排查见[维护指南](operations.md#1-日常写作)。

另开一个终端进入项目目录，运行 `npm.cmd run preview`，在[发布预览](http://localhost:1315/)检查文章和图片。1313 能看到草稿和未来文章，1315 排除草稿、未来和过期文章。

### 提交和发布

**第一次提交前**，用 `git config user.name` 和 `git config user.email` 核对署名。为空或不对时，替换引号里的内容再执行下面两行。希望隐藏私人邮箱时，可用 GitHub 个人设置中提供的 `noreply` 邮箱。

```powershell
git config --local user.name "你的署名"
git config --local user.email "你的 GitHub 提交邮箱"
```

将 `my-note` 换成实际文章目录名。在项目目录逐行执行，测试通过后再暂存。

```powershell
npm.cmd test
git status --short
git add -- "content/posts/my-note/"
git diff --cached --stat
```

确认清单只含这次要公开的文件后，再提交和推送。首次推送按提示登录有仓库写入权限的 GitHub 账号。

```powershell
git commit -m "更新博客文章和配图"
git push origin main
```

在[发布记录](https://github.com/sxby0825/blog-Rec/actions/workflows/site.yml)打开这次提交，确认 `deploy` 成功，再到线上博客核对文章。若提示分支分叉或推送被拒绝，先保留本地修改，核对远端新增内容，合并差异后再推送。不要强制覆盖远端。

## 4. 只想在另一台设备上改文章

用可信设备打开[线上后台](https://blog.xlmy.net/admin/)，无需安装开发环境。在 GitHub 个人设置的 **Developer settings → Personal access tokens → Fine-grained tokens** 创建短期令牌，只选 `sxby0825/blog-Rec`，授予 **Contents → Read and write**。只在后台的 GitHub 令牌登录框中使用，完成后退出。

**线上保存会直接提交到公开仓库的 `main`。** 草稿正文和附件在 GitHub 上也可见。`static/uploads/` 中的文件即使只给草稿使用，也会发布到网站。私人内容留在本机，令牌不要写进文件或提交记录。

## 5. 需要重新部署时

### 沿用原站，重新发布一次

1. 当仓库已开启 Pages 自动部署时，推送到 `main` 就会触发发布。若只想重发当前版本，打开 **Actions → Blog → Run workflow**，选择 `main` 运行。当前没有定时任务，定时文章到点后也要重新构建。
2. 如果只有 `build` 成功、`deploy` 被跳过，检查 **Settings → Pages → Source** 是否为 **GitHub Actions**，以及 **Settings → Secrets and variables → Actions → Variables** 中的仓库变量 `DEPLOY_PAGES` 是否为 `true`。修正后重新运行。
3. 部署成功后核对首页、文章图片、搜索和后台。现有反向代理已映射 Pages 的 `/blog-Rec/`，正式地址保持 `https://blog.xlmy.net/`，不要再追加仓库名。

### 改用自己的静态服务器

在项目根目录先运行 `npm.cmd test`，通过后再运行 `npm.cmd run release`。它只生成并检查本地 `public/`，不会上传。确认输出的站点地址正确后，只把 **`public/` 里的内容**同步到站点根目录，让 `index.html`、`posts/`、`assets/`、`admin/` 同级。配置 HTTPS、目录首页和 `404.html`，再将域名或反向代理指向新站。

若同时更换网址，请改用 `npm.cmd run release -- --baseURL "新站完整网址"`，把引号内的文字换为实际的 HTTPS 地址，包含子路径和末尾的 `/`。换服务器后，线上后台仍写入原仓库。若连仓库也要换，需同步调整 `static/admin/config.yml`、`scripts/admin.mjs` 和相关测试。

## 常见问题

| 遇到的情况 | 怎么处理 |
| --- | --- |
| 安装失败或后台空白 | 用 `node --version` 核对版本，检查 `curl`、`tar` 和网络。依次重跑 `npm.cmd ci` 和 `npm.cmd run setup`。 |
| 本地能看，线上没有 | 先看 1315 预览，再查草稿、日期、是否已推送到 `main` 和对应的 `deploy` 结果。 |
| 图片或样式丢失 | 检查图片是否已提交、文件名大小写、构建地址和上传目录。检查 `HUGO_BASEURL` 是否覆盖了 `hugo.yaml`。 |

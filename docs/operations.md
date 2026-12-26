# Blog Rec 上线与维护

Sveltia CMS 与 Hugo 静态站一起部署。可以从 [Pages 后台](https://sxby0825.github.io/blog-Rec/admin/) 编辑公开仓库 `sxby0825/blog-Rec` 的 `main` 分支，也可以在本机直接编辑项目目录。网站阅读和登录页公开，写入权限由 GitHub 控制。

## 1. 日常写作

### 远程编辑

1. 用有权直接写入 `main` 的账号打开 GitHub 的 **Settings → Developer settings → Personal access tokens → Fine-grained tokens**，创建短期令牌。资源所有者选 `sxby0825`，在 **Only select repositories** 中只选 `blog-Rec`。仓库权限只给 **Contents → Read and write**，保留自动附带的 **Metadata** 只读权限。
2. 在可信设备核对地址为 `https://sxby0825.github.io/blog-Rec/admin/`。选 Sveltia 的 GitHub 访问令牌登录，把令牌仅填在内置登录框。站点未启用第三方 OAuth。不要把令牌存进站点、仓库、链接、聊天或截图。
3. 保存会提交到 `main`。开启 `DEPLOY_PAGES=true` 后，**Actions → Blog** 会自动测试、构建并部署。等待部署成功再刷新博客。草稿、未来和过期文章不在博客显示，**公开仓库中的源码、提交历史和附件仍可见**。
4. 编辑后在用户菜单退出登录，确认回到登录页，清除剪贴板。不要在共享设备上保存登录状态。设备遗失、令牌泄露或不再需要时，在 GitHub 撤销令牌。
5. 切回本机前查看 `git status`，先保留本地改动。在已跟踪 `origin/main` 的干净 `main` 分支执行 `git pull --ff-only`，有分叉时先处理差异。刷新本地后台后再编辑，避免用旧稿覆盖远端修改。

### 本地编辑

- 新电脑从仓库根目录运行 `npm.cmd ci`、`npm.cmd run setup`。Node 版本见 `.nvmrc`。Linux 把 `npm.cmd` 换成 `npm`。安装需要联网，日常预览使用本地工具和已打包的 CMS。
- 在第一个终端执行 `npm.cmd run dev`。打开 [本地后台](http://localhost:1313/admin/)，在桌面版 Chrome 或 Edge 选择“使用本地仓库”，授权包含 `hugo.yaml` 的项目根目录。浏览器重启后可能需要重新授权。界面跟随浏览器语言，必要时在偏好设置里切换简体中文。
- 新建文章默认是草稿。正文优先用 Markdown，图片选“条目资源”，保存后检查 `content/posts/文章目录/index.md` 和同目录图片。公用图片可以放 `static/uploads/`，**即使只在草稿中使用也会公开**。文件名大小写要与引用一致。
- 在 [写作预览](http://localhost:1313/) 检查排版和图片。首次发布前确认标题、网址和日期。已发布文章尽量保持目录稳定，修改地址时用 Hugo 的 `aliases` 保留原链接。
- 准备发布时关闭草稿，保存。在第二个终端执行 `npm.cmd run preview`，打开 [发布预览](http://localhost:1315/)。这里使用生产配置，含 [后台](http://localhost:1315/admin/)。按 `Ctrl+C` 停止对应预览。本地仓库模式只写文件，核对并推送修改后才会触发 Actions。
- 想保留文章但暂时撤下时，打开文章的“草稿”开关并保存。删除时在列表勾选文章，点击“删除”并确认。下架后若本地预览仍能打开旧链接，在对应终端按 `Ctrl+C`，再重新运行该预览命令。线上撤下还需重新构建并同步删除旧文件。
- 这次的 ZIP 是一次性交付文件。以后执行 `npm.cmd run release` 只更新 `public/`，每次发布都应使用本次生成的内容。

站点以 `Asia/Shanghai` 解释本地日期。到达发布时间或过期时间后需要**重新构建和部署**，仅等待时钟变化不会更新线上静态文件。当前没有设置定时任务。原稿的预览与导入另见 [README](../README.md)，日常写作无需重复导入。

## 2. 第一次上线前

1. 站点名、简介和首页文案可在 `hugo.yaml` 修改。中文配置使用 `zh` 翻译、`zh-Hans-CN` 区域设置和中日韩文字计数。不要直接修改 `themes/PaperMod/`，样式和模板覆盖分别放在 `assets/css/extended/` 和 `layouts/`。
2. 核对 `git status --short --untracked-files=all`。公开前检查源码、文档、草稿、截图与附件。只提交源码，排除令牌、环境文件、原稿、工具、依赖、主题下载目录、`static/admin/cms/` 和 `public/`。
3. Pages 项目路径为 `/blog-Rec/`，使用 Pages 返回的完整地址。原有 `blog.xlmy.net` 仍为默认构建地址，保留 `xlmy.net` 导航和 DNS。迁移域名或子目录后重新构建。
4. 将博客的站点根目录指向构建产物，勿将整个项目目录对外开放。

## 3. 选择一种发布方式

### 通用静态托管

在 Windows 的 PowerShell 里执行以下命令。运行测试失败时先排查，再重新构建。发布命令只写本机文件。

```powershell
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw '测试失败，停止发布' }
npm.cmd run release
if ($LASTEXITCODE -ne 0) { throw '构建失败，请勿上传 public' }
Get-Content -Raw -Encoding UTF8 public/index.json | ConvertFrom-Json | ForEach-Object { $_ } | Select-Object title, permalink
```

核对构建输出中的地址为 `https://blog.xlmy.net/`，再把 `public/` **里面的文件**部署到博客子域名的独立站点根目录。优先使用能整体替换版本的发布方式，避免已撤下的网页和图片在服务器上残留。将未知路径交给 `404.html` 并返回 404，保留目录索引。不要给所有请求统一返回首页。

如果托管平台从 Git 自动构建，在仓库根目录使用与 `.nvmrc` 一致的 Node 版本，默认使用 `hugo.yaml` 的博客地址。若托管端设置了 `HUGO_BASEURL`，它会覆盖配置文件。平台输出目录填 `public`。若平台已执行 `npm ci`，可省略重复安装。

```sh
npm ci && npm run setup && npm test && npm run release
```

全新检出时使用完整的 `npm run setup`。单独执行 `setup:site` 只安装 Hugo 和主题，还需要 `npm run cms` 生成后台和 `.tools/cms-bundle.json`。正式构建核对入口、配置和 Vite 文件哈希，拒绝多余、缺失或被改动的后台文件。

### GitHub Pages

`.github/workflows/site.yml` 默认只测试和试构建。主分支是 `main`，合并请求不会发布。使用其他平台时保持 `DEPLOY_PAGES` 未设置。

1. 把检查过的源码提交推送到自己的仓库。在 Actions 的 **Blog** 工作流确认测试和试构建成功。仓库需允许 GitHub Actions。
2. 若仓库支持 Pages，在 **Settings → Pages** 将发布来源设为 **GitHub Actions**。使用自定义域名时按平台指引配置 DNS 和 HTTPS。
3. 在 **Settings → Secrets and variables → Actions → Variables** 添加仓库变量 `DEPLOY_PAGES`，值为 `true`。只在准备公开站点时启用。
4. 在 **Actions → Blog → Run workflow** 选择 `main` 运行。工作流读取 Pages 实际地址，构建、检查并上传 `public/`。成功后按部署记录里的地址验收。以后推送到 `main` 会触发同样流程。

删除该变量可以停止后续自动发布，已上线内容仍会保留。本机模拟项目路径时运行 `npm.cmd run release -- --baseURL https://sxby0825.github.io/blog-Rec/`。部署时保留整个 `public/admin/`，包括 `cms/assets/` 下的懒加载脚本、字体和 WebAssembly 文件。

## 4. 发布后验收

| 检查项 | 通过条件 |
| --- | --- |
| 首页和中文文章 | HTTPS 正常，手机和桌面都能打开。刷新文章直达链接，图片、目录和主题切换正常 |
| 导航和搜索 | 首页、归档、标签都在正确子目录。搜索已发布标题或正文能打开对应文章 |
| 公开范围 | 检查首页、`index.json`、`index.xml` 和 `sitemap.xml`。草稿不出现，链接没有指向本机 |
| 后台与错误页 | 在项目路径下核对 `admin/`、`admin/config.yml`、`admin/cms/editor.js` 返回 200，令牌登录入口可见，随机不存在的地址返回 404 |
| 旧版本 | 已下架页面和附件的旧链接不可访问。必要时清理托管平台缓存 |

修正内容时编辑源文件并重新构建，直接改动 `public/` 会在下次构建时被覆盖。若误公开了有效凭据，立即撤销并更换，再检查源码历史、旧产物和缓存。

## 5. 日常维护和排障

- **每次发布**都运行测试，检查新文章、旧地址和公开范围。若测试在旧稿导入阶段报错，根据文件名检查本地 `blogmd/`。正文和代码示例里的 HTML 应使用 Markdown 或代码围栏，不建议全站放宽渲染限制。
- **升级依赖**时每次只动一组。Node 版本见 `.nvmrc`，npm 依赖和锁文件一起更新。升级 CMS 时同步核对 `static/admin/config.yml` 的 schema 版本，重新执行 `npm.cmd run setup`，并在新建的测试草稿上检查保存和图片路径。
- **升级 Hugo 或 PaperMod**时更新 `scripts/setup.mjs` 的版本、提交号和对应校验值。单独备份并移走旧的 `.tools/hugo/` 或 `themes/PaperMod/` 后重装。不要清空整个 `.tools/`。工作流的第三方动作固定到提交号，升级时同时更新版本注释并复测。
- **后台打不开**时核对项目路径和结尾的 `/admin/`，检查配置、脚本和懒加载资源请求。确认运行过 `npm.cmd run setup`，修改打包源码后重新运行 `npm.cmd run cms` 和构建。**文章未出现**时检查草稿、发布时间、过期时间、Actions 和缓存。**线上丢样式或图片**时检查 `baseURL`、子路径、文件名大小写及上传目录。

# Blog Rec 上线与维护

[Blog Rec](https://blog.xlmy.net/) 和 [Sveltia CMS](https://blog.xlmy.net/admin/) 随同一份静态站部署。在线编辑写入公开仓库 `sxby0825/blog-Rec` 的 `main` 分支，也可以在本机直接编辑项目目录。网站阅读和登录页公开，写入权限由 GitHub 控制。

## 1. 日常写作

### 预览、保存和上线不是同一件事

| 想看到什么 | 怎么操作 | 何时能看到 |
| --- | --- | --- |
| 尚未保存的编辑 | 打开后台文章的预览面板，直接修改标题、正文或图片 | 编辑器随当前输入更新，不提交、不构建，也不会把未保存内容发给普通访客 |
| 本地保存后的 Hugo 页面 | 保持 `npm.cmd run dev` 运行，保存到本地仓库后查看 1313 | 文件变化触发本地重新渲染；不会自动提交或发布到 GitHub |
| 线上保存后的正式博客 | GitHub 模式保存到 `main`，在 **Actions → Blog** 找到同一提交，确认测试和 `deploy` 成功，再刷新博客 | 自动流水线通常按分钟等待，排队、构建和部署时间另计；不需要在本机手工构建 |

后台“打开博客”链接由 `preview_path` 生成，只打开**上次部署的页面**，不是未保存预览。面板使用 CMS 当前正文和资源，样式接近博客；Hugo 特有语法、代码高亮、最终排版与公开范围以 1315 生产预览为准。新建文章需关闭“草稿”，日期不能在未来，已过期内容仍排除。

正文支持 Markdown 和能转换成 Markdown 的富文本。保存前会检查原始 HTML 和换行短代码，报错时按提示的正文行号修改。摘要标记 `<!--more-->` 后可直接跟正文。图片用 `![说明](图片地址)`，简单表格用 Markdown 表格。

- 表格单元格内换行用 `{{< br >}}`，富文本里选“插入 → 表格内换行”。只支持无参数写法。
- 演示 HTML 时，将 `<br>` 等标签放在行内代码或代码块中即可。
- 演示短代码时，在行内代码或代码块中写 `{{</* br */>}}`，Hugo 页面会显示字面值 `{{< br >}}`。Hugo 在解析 Markdown 前就会执行未转义的短代码，反引号和代码围栏都无法阻止执行。

### 远程编辑

1. 用有权直接写入 `main` 的账号打开 GitHub 的 **Settings → Developer settings → Personal access tokens → Fine-grained tokens**，创建短期令牌。资源所有者选 `sxby0825`，在 **Only select repositories** 中只选 `blog-Rec`。仓库权限只给 **Contents → Read and write**，保留自动附带的 **Metadata** 只读权限。
2. 在可信设备核对地址为 `https://blog.xlmy.net/admin/`，也可使用原独立入口 `https://sxby0825.github.io/blog-Rec/admin/`。选 Sveltia 的 GitHub 访问令牌登录，把令牌仅填在内置登录框。站点未启用第三方 OAuth。不要把令牌存进站点、仓库、链接、聊天或截图。
3. 保存会提交到 `main`。开启 `DEPLOY_PAGES=true` 后，**Actions → Blog** 会自动测试、构建并部署。核对这次保存对应的提交，而非重跑旧提交；测试失败时不会继续发布。等待部署成功再刷新博客。草稿、未来和过期文章不在博客显示，**公开仓库中的源码、提交历史和附件仍可见**。
4. 编辑后在用户菜单退出登录，确认回到登录页，清除剪贴板。不要在共享设备上保存登录状态。设备遗失、令牌泄露或不再需要时，在 GitHub 撤销令牌。
5. 切回本机前查看 `git status`，先保留本地改动。在已跟踪 `origin/main` 的干净 `main` 分支执行 `git pull --ff-only`，有分叉时先处理差异。刷新本地后台后再编辑，避免用旧稿覆盖远端修改。

### 本地编辑

- 新电脑按[换机与部署指南](new-device.md)从 GitHub 克隆项目并安装依赖。日常预览使用本地工具和已打包的 CMS。
- 在第一个终端执行 `npm.cmd run dev`。打开 [本地后台](http://localhost:1313/admin/)，在桌面版 Chrome 或 Edge 选择“使用本地仓库”，授权包含 `hugo.yaml` 的项目根目录。浏览器重启后可能需要重新授权。界面跟随浏览器语言，必要时在偏好设置里切换简体中文。
- 新建文章默认是草稿。正文优先用 Markdown，图片选“条目资源”，保存后检查 `content/posts/文章目录/index.md` 和同目录图片。公用图片可以放 `static/uploads/`，**即使只在草稿中使用也会公开**。文件名大小写要与引用一致。
- 在 [写作预览](http://localhost:1313/) 检查排版和图片。首次发布前确认标题、网址和日期。已发布文章尽量保持目录稳定，修改地址时用 Hugo 的 `aliases` 保留原链接。
- 准备发布时关闭草稿，保存。在第二个终端执行 `npm.cmd run preview`，打开 [发布预览](http://localhost:1315/)。这里使用生产配置，含 [后台](http://localhost:1315/admin/)。按 `Ctrl+C` 停止对应预览。本地仓库模式只写文件，核对并推送修改后才会触发 Actions。
- 想保留文章但暂时撤下时，打开文章的“草稿”开关并保存。删除时在列表勾选文章，点击“删除”并确认。下架后若本地预览仍能打开旧链接，在对应终端按 `Ctrl+C`，再重新运行该预览命令。线上撤下还需重新构建并同步删除旧文件。
- 也可以运行 `npm.cmd run hugo -- new content posts/my-first-note` 创建文章。把 `my-first-note` 换成新目录名，随后编辑 `content/posts/my-first-note/index.md`。

站点以 `Asia/Shanghai` 解释本地日期。到达发布时间或过期时间后需要**重新构建和部署**，仅等待时钟变化不会更新线上静态文件。当前没有设置定时任务。原稿的核对与导入见本文第 6 节。

### 保存了，为什么前台还是旧的

1. 确认保存目标：本地仓库只写本机；线上 GitHub 保存要在 `main` 看见对应的新提交。
2. 打开该提交的 Blog 运行。`npm test` 中的实际文章构建使用 `--panicOnWarning`，原始 HTML 等告警会阻止部署；`build/release` 只警告时也可能退出 0，不能用它代替测试通过。先修复报错，不关闭告警或跳过测试。
3. 测试通过但只有试构建时，核对 Pages 来源、`DEPLOY_PAGES=true`、`main` 分支及 `github-pages` 环境审批。保持正式 `baseURL` 为 `https://blog.xlmy.net/`，不要为了 Pages 把正式包改为 `/blog-Rec/` 子路径。
4. 成功部署后仍旧，再核对部署提交、文章地址、草稿与日期；然后刷新页面，必要时在浏览器网络面板检查文档及 `/index.json` 的响应、ETag/Last-Modified 和缓存头，区分 Pages、正式域名代理和浏览器缓存。

2026-12-30 只读检查曾见正式代理 `Cache-Control: no-cache, max-age=600`、Pages `max-age=600`。`no-cache` 表示使用前须再验证，不是“不存缓存”；这些是当时响应，不是本仓库可修改的服务器配置。构建、部署、节点缓存和刷新共同决定可见时间，不能承诺所有访客秒级更新。已打开的页面不会自行换内容。没有加入访客轮询仓库、常驻服务、额外授权或定时任务；代理/CDN 政策需由服务器管理员另行核对。

## 2. 第一次上线前

1. 站点名、简介和首页文案可在 `hugo.yaml` 修改。中文配置使用 `zh` 翻译、`zh-Hans-CN` 区域设置和中日韩文字计数。不要直接修改 `themes/PaperMod/`，样式和模板覆盖分别放在 `assets/css/extended/` 和 `layouts/`。
2. 核对 `git status --short --untracked-files=all`。公开前检查源码、文档、草稿、截图与附件。只提交源码，排除令牌、环境文件、原稿、工具、依赖、主题下载目录、`static/admin/cms/` 和 `public/`。
3. `blog.xlmy.net/` 已反向代理至 Pages 项目目录 `/blog-Rec/`。正式构建使用 `hugo.yaml` 的根地址，保留 `xlmy.net` 导航和 DNS。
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
2. 在 **Settings → Pages** 将发布来源设为 **GitHub Actions**。此部署沿用现有反向代理。
3. 在 **Settings → Secrets and variables → Actions → Variables** 添加仓库变量 `DEPLOY_PAGES`，值为 `true`。只在准备公开站点时启用。
4. 在 **Actions → Blog → Run workflow** 选择 `main` 运行。工作流确认 Pages 可用后执行 `npm run release`，检查并上传 `public/`。以后推送到 `main` 会触发同样流程。部署成功后在 `https://blog.xlmy.net/` 验收。

删除该变量可以停止后续自动发布，已上线内容仍会保留。旧 Pages 首页和文章通过 `layouts/_partials/extend_head.html` 跳转到博客域名，保留查询和锚点。后台保留独立入口和相对资源路径。

## 4. 发布后验收

| 检查项 | 通过条件 |
| --- | --- |
| 首页和中文文章 | HTTPS 正常，手机和桌面都能打开。刷新文章直达链接，图片、目录和主题切换正常 |
| 导航和搜索 | 首页、归档、标签都在正确子目录。搜索已发布标题或正文能打开对应文章 |
| 公开范围 | 检查首页、`index.json`、`index.xml` 和 `sitemap.xml`。草稿不出现，链接没有指向本机 |
| 后台与错误页 | 核对 `/admin/`、`/admin/config.yml`、`/admin/cms/editor.js` 返回 200，令牌登录入口可见，文章预览指向博客根域名，随机不存在的地址返回 404 |
| 旧版本 | 已下架页面和附件的旧链接不可访问。必要时清理托管平台缓存 |

修正内容时编辑源文件并重新构建，直接改动 `public/` 会在下次构建时被覆盖。若误公开了有效凭据，立即撤销并更换，再检查源码历史、旧产物和缓存。

## 5. 日常维护和排障

- **每次发布**都运行测试，检查新文章、旧地址和公开范围。若测试在旧稿导入阶段报错，根据文件名检查本地 `blogmd/`。正文和代码示例里的 HTML 应使用 Markdown 或代码围栏，不建议全站放宽渲染限制。
- **升级依赖**时每次只动一组。Node 版本见 `.nvmrc`，npm 依赖和锁文件一起更新。升级 CMS 时同步核对 `static/admin/config.yml` 的 schema 版本，重新执行 `npm.cmd run setup`，并在新建的测试草稿上检查保存和图片路径。
- **升级 Hugo 或 PaperMod**时更新 `scripts/setup.mjs` 的版本、提交号和对应校验值。单独备份并移走旧的 `.tools/hugo/` 或 `themes/PaperMod/` 后重装。不要清空整个 `.tools/`。工作流的第三方动作固定到提交号，升级时同时更新版本注释并复测。
- **后台打不开**时核对项目路径和结尾的 `/admin/`，检查配置、脚本和懒加载资源请求。确认运行过 `npm.cmd run setup`，修改打包源码后重新运行 `npm.cmd run cms` 和构建。**文章未出现**时检查草稿、发布时间、过期时间、Actions 和缓存。**线上丢样式或图片**时检查 `baseURL`、子路径、文件名大小写及上传目录。

## 6. 核对与导入旧文

**仅在有本地原稿并且需要查漏或导入时使用。** `blogmd/` 保存旧稿，Git 会忽略它。Hugo 和后台读取 `content/posts/`。换机后可以直接编辑现有文章，日常写作无需导入。

### 先核对，不改文章

| PowerShell 命令 | 结果 |
| --- | --- |
| `npm.cmd run audit:notes` | 对照原稿与站内稿，报告写入 `.tools/notes-audit.json`。列出缺失文件、空正文、冲突、节选标题和未映射的子目录原稿 |
| `npm.cmd run import:check` | 试算第一层 Markdown 文件的导入结果，查看 `.tools/import-report.json` 中的目标路径、本地图片、疑似 HTML 及日期来源 |
| `npm.cmd run preview:notes` | 在临时副本里预览已有文章和新增草稿。打开[原稿预览](http://localhost:1314/)，查看后按 `Ctrl+C` 退出。修改源文件后需重启，勿编辑临时副本 |

旧稿与站内稿的文字、标题和配图可能有差异。若有 `.tools/notes-baseline.json`，核对脚本也会标出相对基线的改动。文件匹配无法判断两版含义是否一致。旧电脑上的 `.tools/迁移核对.html` 可查看当时的逐篇对照，历史快照见[发布检查](release-readiness.md)。这些本机记录不随 Git 同步。

已确认移除的四篇文章仍可能被报告为缺失，具体名单见[发布检查第 1 节](release-readiness.md)。`audit:notes` 遇到缺失会返回非零状态。核对新增差异即可，**批量执行 `npm.cmd run import` 会把已删除的旧稿重新建成草稿**。

### 只导入选定的原稿

把文件名替换成 `blogmd/` 第一层实际存在的 UTF-8 Markdown 文件名。先检查报告，确认目标路径无误后再写入。

```powershell
npm.cmd run import:check -- "原稿文件名.md"
npm.cmd run import -- "原稿文件名.md"
```

- 脚本接受普通 Markdown、标准 YAML 头部和旧稿中省略开头 `---` 的写法。标题依次取元数据、一级标题、文件名。无时区的时间按东八区解释，缺少日期时使用文件修改时间。
- 文件名生成文章目录名，保留中文，英文字母转小写，连续标点或空格转为短横线。已有同名目录（含空目录）或同名 `.md` 文件会跳过。批量导入遇到重名时会在写入前报错。
- 新稿写入 `content/posts/目录名/index.md`，默认 `draft: true`。后续直接改站内稿，修改原稿不会自动同步。导入保留作者、描述、标签、分类和正文，不迁移旧主题布局。
- 图片需自行复制到文章目录，检查相对路径和大小写。原始 HTML 默认不渲染，图片请写成 `![说明](图片名.png)`，HTML 示例请放入代码块。
- 用 `npm.cmd run dev` 查看[本地归档](http://localhost:1313/archives/)，再运行 `npm.cmd test` 核对渲染和附件。提交前检查个人信息、示例凭据和图片授权。公开仓库中的草稿和附件也可见。

# Blog Rec 发布检查

**正式入口为 [Blog Rec](https://blog.xlmy.net/)，[后台](https://blog.xlmy.net/admin/) 随博客部署。** GitHub Pages 发布 `public/` 的内容，主域 `xlmy.net` 继续提供导航。构建命令只生成本地文件，不改动服务器或 DNS。更换电脑见[换机与部署指南](new-device.md)，日常写作与原稿导入见[维护指南](operations.md)。

## 2026-12-30 自动发布与预览修复

- **原因已区分：** 后台 GitHub 保存已能提交并触发 `main` 的 Blog 工作流；此前公开运行在 `npm test` 失败，后续构建/部署跳过，而不是缺少自动发布触发。三篇近期编辑稿含原始 HTML，与 `unsafe: false` 和实际文章校验的 `--panicOnWarning` 冲突。本地 `release` 退出 0 且只有告警，不能证明 CI 成功。
- **内容边界：** 当前源码 44 篇；作者删除的文章和仅存于 `blogmd/` 的四篇不恢复。下方 45 篇/301 个代码块等为 **2026-12-26 历史快照**，不是本次验收数量。
- **实施：** 保留 Hugo/PaperMod 固定安装、CMS 5.22.0、静态托管、生产草稿/未来/过期过滤及 Actions 最小权限。后台增加未保存预览提示和保存前 Markdown 语法树校验，正文由 CMS 自带 widget 安全渲染。仅新增固定无参数 `br` 短代码支持表格换行，不启用原始 HTML，不升级 CMS 或引入另一份 React。
- **转换核对：** 《逆向 AI 笔记本》39 个单元格换行一一替换为固定短代码；《汇编与 OD 入门教程》7 张居中表格共 64 行、191 个单元格和 3 张图片，文字、顺序、对齐、图片地址/alt 均保留（原 HTML 有一行省略 `<tr>` 起始标签和最后未闭合行，按实际单元格归组保留）；《理利用网络上的骚操作》保留 10 个外层条目、18 个勾选状态、13 个链接、强调和原有嵌套层级。块间空白改为 Markdown 列表间隔，移除来源页面包装类、空 id、分享器标记及链接 `rel` 等非正文属性；不改写正文。转换前后以 Git 原版本核对结构清单，不将内容快照哈希设为日后编辑的发布门槛。
- **首轮测试：** `npm.cmd ci`、`npm.cmd run setup` 成功；`npm.cmd test` 19/19 通过，实际 44 篇文章、312 个围栏及缩进代码块逐块核对。仍使用 `--panicOnWarning`，没有关闭、忽略或降级文章告警。原校验仅计围栏代码，已用同一 Markdown 语法树补足缩进代码，保留代码内容和实际输出的严格比较。
- **审查返修复测：** 再次运行 `npm.cmd run setup` 和 `npm.cmd test`，21/21 通过（44 篇、312 个代码块）。用固定版 Hugo 对照短代码跨节点参数、行内及围栏示例和摘要标记；代码比对仅还原明确转义的 `br` 字面值，改动其他文字或空格仍会失败。测试还要求工作流必须包含 `npm test` 且先于正式构建。下列四次构建均已重跑，结果不变。
- **返修浏览器复测：** 隔离后台按行号拦截围栏内带参数、正文跨节点参数、行内未转义短代码和 `<!--more--><br>`。摘要后紧跟正文、转义短代码和 HTML 代码示例可保存，刷新后保留，表格换行正常。根路径和子路径索引各 44 篇，无隔离编辑内容；隔离生产样例的 8 个未公开页面及附件仍为 404。本次没有改动文章或线上配置。
- **生产构建实测：** `npm.cmd run build`、`npm.cmd run release`、显式 `--baseURL https://example.org/blog/` 试构建分别退出 0，均为 44 篇、无 Hugo 告警；最后再次 `release` 恢复正式根地址产物。上述命令仅生成本地文件，不表示远程 Actions 或 Pages 已成功发布。后台配置/资源哈希、路径、生产文件边界与下架清理仍由现有检查执行。
- **结构与隔离实测：** 相对 `69585bc`，39 个换行以外的首篇源码不变；另两篇转换区域外的正文与 front matter 不变（统一 CRLF 比较，清理一条转换图片行继承的单个行尾空格）。逐一比对 191 个原表格单元格、居中对齐、3 张图片及全部围栏代码；嵌套条目的规范化结构、文字、强调、13 个链接和 18 个任务状态摘要一致。隔离样例的草稿、未来、过期和已删除文章及随文附件共 8 个目标均为 HTTP 404，首页/归档/搜索索引/RSS/站点地图均无样例内容；根路径与子路径共 12 个前后台入口/资源返回 200。额外 6 个源码或未知路径返回 404。本地测试服务器使用再验证缓存头，仅用于检查，不能代表线上代理策略。
- **后台浏览器实测：** Kettu 视口恢复后，使用实际打包的 CMS 5.22.0 和其原生 `test-repo` 隔离后端完成自动验收，生产配置仍为 GitHub。未保存的标题、正文和图片替换立即进入预览，图片可解码；标题中的 HTML 作为文本显示，不生成标签。富文本修改图片 alt 后返回 Markdown，表格、固定换行及任务状态保留。原始 HTML 点击保存被明确拦截，围栏/行内 HTML 代码则可保存；刷新后隔离条目仍存在。浏览器记录中未见 GitHub 写请求，项目文件未被演示编辑改动。该后端只写此浏览器的数据，不证明真实 GitHub 或本地文件系统保存成功。
- **前台浏览器实测：** 1315 首页/归档/索引为 44 篇，按标题和表格正文搜索均能找到文章，明暗切换及导航正常。三篇转换稿的后台预览无兼容告警；19 张逆向表格中的 39 个换行实际渲染为 `br`，汇编教程的 7 张转换表格保留 64 行、191 单元格及居中对齐，3 张转换图片可解码；网络文章显示 18 个任务、10 个勾选及嵌套列表。390 像素手机宽度下三篇正文不撑开整页，宽表格可局部横向滚动。根/子路径后台相对入口、配置与动态脚本加载成功，浏览器再次检查生产样例的 8 个未公开页面/附件均 404，首页/归档/索引/RSS/站点地图无样例或未保存内容。以上为浏览器交互与 DOM/布局检查，不声称像素级对照或所有历史外链可用。
- **本地更新与目录选择边界：** 在 `.tools/` 隔离内容源的 Hugo watcher 中只保存样例文件，当前打开页面自动出现新文字，无需手工构建或刷新；服务重建记录为 19 ms，此数字不是线上承诺。本地选择目录曾在浏览器 `showDirectoryPicker` 阶段返回 `AbortError`，尚未进入 CMS 仓库校验；安装包支持 worktree 的 `.git` 文件，未以此改动仓库结构或绕过权限。后续改用隔离后端自动验收，不再要求用户人工测试。正式本地仓库的文件选择/授权保存仍未实测，线上缓存、最新提交的 Actions/Pages 部署同样未验证。
- **已知依赖风险：** `npm audit` 仍报告基线已有的 5 项（3 moderate、2 high），位于固定 CMS 的 `svgo → css-select/css-what/domutils` 链路；未执行 `audit fix` 或顺带升级 CMS。自定义预览不直接渲染用户 HTML，保留 `sanitize_preview: true` 和 CMS 自带 widget，但这不等于已消除上游 SVG/CSS 解析风险，依赖升级需另行评估与回归。
- **线上待办：** 本次不推送、不重跑远程流水线、不执行 Pages 部署，不获取令牌。实际变量、环境审批、最新修复部署及代理/CDN 策略需用户另行操作。静态发布按流水线等待，不能承诺已打开页面或所有访客秒级同步。操作区别见[维护指南](operations.md#1-日常写作)。

## 1. 历史发布范围（2026-12-26）

| 项目 | 核对结果 |
| --- | --- |
| 文章 | 已移除默认演示文，按作者确认的工作区保留 45 篇，草稿 0 篇。今后新建、导入的文章仍默认保存为草稿 |
| 访问入口 | 首页分页、文章列表、归档、搜索和首页 RSS 的 45 个文章地址一致。站点地图包含全部文章。重启本地服务后，已删除的 5 个文章地址在 1313 和 1315 均返回 404 |
| 配图 | 150 张随文图片逐一匹配 `.tools/full-migration-20261226/配图来源.csv` 的 SHA-256。149 张在正文显示，1 张从文字链接打开。82 张来自网页资料或旧稿外链，读者查看和放大图片均使用博客站内文件。来源链接的可访问性和使用授权未逐一核实 |
| 文件 | 博客主体 289 个文件。后台另含 `admin/index.html`、`admin/config.yml`、`admin/cms/editor.js` 及 Vite 打包资源。排除原稿、本地工具、凭据和构建清单。正文保留本机命令和地址示例。《Linux 运维笔记》中的数据库与监控口令经作者确认为示例 |
| 页面验收 | 使用本地静态文件在 1366 和 390 像素宽度各打开 45 篇，检查了全部配图、656 个目录锚点、301 个代码块和 97 张表格。核对 3,397 处站内 HTML 引用和 467 处 XML 引用，11 个后续分页的 canonical 均指向当页 |
| 线上状态 | 本地构建和后台入口验证不代表 Pages 已上线。以 Actions 部署结果和 HTTPS 实测为准。主域导航站保持不变 |

`blogmd/` 仍保存 49 份原稿。`npm.cmd run audit:notes` 会将以下 4 份原稿列为缺少站内稿，均已确认移除。日常管理通过本地或 Pages 后台进行，无需重新批量导入。

- `Spring初学笔记.md`
- `canners-Box高质量工具总结.md`
- `sqlmap-tamer脚本.md`
- `个人AI轻量级编程方案.md`

`static/uploads/` 是公共目录，即使文件没有被引用也能进入网站。Git 的忽略规则不能过滤网站内容。正式构建排除草稿、未来文章和已过期文章，但公开仓库中的草稿、图片、附件及提交历史对外可见。

## 2. 架构和常用维护位置

Sveltia CMS 可通过浏览器读写本地 Markdown 和附件，也可通过 GitHub 令牌提交到 `main`。Vite 负责打包后台。Hugo 读取 `content/`，结合 PaperMod 和本项目的模板、样式生成静态站。

| 维护事项 | 位置和命令 |
| --- | --- |
| 站点、菜单、时区、首页和搜索字段 | `hugo.yaml`，首页模板在 `layouts/_partials/home_info.html`，样式在 `assets/css/extended/journal.css`。通过项目覆盖文件维护主题 |
| 文章和入口 | `content/posts/<目录>/index.md` 和同目录附件，栏目文件为 `_index.md`。归档、搜索在 `content/archives.md`、`content/search.md`，标签和分类在 `content/tags/`、`content/categories/` |
| 写作与导入 | `archetypes/posts/`、`static/admin/config.yml`、`cms/`。`npm.cmd run dev` 使用 1313，含草稿、未来文章和后台。`scripts/notes.mjs` 处理旧稿，`npm.cmd run import:check` 会更新本机报告，`npm.cmd run preview:notes` 在 1314 预览临时副本，两者需要本地原稿 |
| 发布范围 | `npm.cmd run preview` 使用 1315。`config/production/hugo.yaml` 单独挂载后台，保留公共资源并清除旧产物。`scripts/admin.mjs` 核对后台配置和打包清单，按部署地址生成站点链接和文章预览路径。`scripts/hugo.mjs`、`scripts/build.mjs` 和 `scripts/site.mjs` 负责构建和产物检查 |
| 依赖和回归 | `.nvmrc`、`package.json`、`package-lock.json`、`scripts/setup.mjs` 固定版本和下载校验值。回归在 `tests/blog.test.mjs`、`tests/site.test.mjs`。自动构建见 `.github/workflows/site.yml` |

## 3. 域名和托管

- 反向代理将 `https://blog.xlmy.net/` 映射到 GitHub Pages 的 `/blog-Rec/`。正式构建按域名根目录生成页面、资源和后台预览链接。
- `hugo.yaml` 已指定博客地址。显式 `--baseURL` 的优先级最高，其次是环境变量 `HUGO_BASEURL`。两者都省略时使用配置文件。变更地址或子目录后重新构建。
- `static/admin/config.yml` 指向 `sxby0825/blog-Rec` 的 `main` 分支。在线只接受 GitHub 访问令牌，令牌只授权此仓库的 Contents 读写。本地模式无需登录。退出和切换前同步见[维护指南](operations.md)。

## 4. 发布和验收

首次安装执行 `npm.cmd ci` 和 `npm.cmd run setup`。在项目根目录清除当前终端的 `HUGO_BASEURL` 覆盖值后，用下列命令核对正式构建。

```powershell
npm.cmd test
if ($LASTEXITCODE -ne 0) { throw '测试失败，停止发布' }
npm.cmd run release
if ($LASTEXITCODE -ne 0) { throw '构建失败，请勿上传现有产物' }
```

确认输出的站点地址、后台地址和收录数量。Pages 通过工作流部署 `public/` 的内容，确保 `index.html`、`posts/`、`assets/` 和 `admin/` 同级。只提交源码。写作预览用 1313，核对公开范围用 1315。到达发布日期或过期时间后须重新构建并部署。

### 选择 Pages 时的自动部署条件

`.github/workflows/site.yml` 监听推送到 `main`、目标分支为 `main` 的拉取请求，以及手动运行。先检出代码，按 `.nvmrc` 安装 Node，执行 `npm ci`、`npm run setup`、`npm test`。下表是对工作流文件的静态核对。

| 条件 | 结果 |
| --- | --- |
| 拉取请求、手动运行选其他分支，或未启用发布变量 | 跳过读取 Pages 地址，用 `https://example.org/blog/` 试构建，不上传、不部署 |
| `vars.DEPLOY_PAGES == 'true'`、`github.ref == 'refs/heads/main'` 且事件不是 `pull_request` | `configure-pages` 成功后执行 `npm run release`，沿用 `hugo.yaml` 的根地址。构建成功且 Pages 地址非空才上传 `public/` |
| `build` 成功且 `pages_url` 非空，仍满足主分支与非拉取请求条件 | `deploy` 在 `github-pages` 环境运行，使用 `pages: write` 和 `id-token: write` 权限 |

启用前先核对仓库权限、Actions、Pages 发布来源和环境保护规则。5 个外部动作都固定到 40 位提交号，逐一读取的 `action.yml` 与版本注释所指标签内容一致。关闭自动发布时移除变量并核对在运行的任务，已有线上版本会继续存在。详细操作见[维护指南](operations.md)。

### 上线后验收

1. 在正式 HTTPS 地址打开首页、文章直达链接、归档、标签、搜索和手机视图。检查 CSS、脚本、图片、目录定位、主题切换，确认路径前缀和大小写正确。
2. 核对 CSS、搜索脚本、`/landscape.svg`、`/index.json`、中文文章配图、分页、RSS 和站点地图。内部链接不应含 `/blog-Rec/`。在[后台](https://blog.xlmy.net/admin/) 检查令牌登录入口和资源，文章预览应指向 `https://blog.xlmy.net/posts/…`。
3. 检查旧 Pages 首页和文章跳转时保留查询和锚点，[旧后台](https://sxby0825.github.io/blog-Rec/admin/) 仍能独立加载。随机不存在的路径和已下架资源应返回 404。

## 5. 历史核对记录

下面各节保留旧文仍为草稿时的测试结果和隔离复测方法。涉及文章数量、默认地址和文件数的旧数据仅对应当时的快照，当前结果见第 1 节。

### 2026 年 12 月 26 日补齐旧文后、公开旧文前的复测

- `npm.cmd run audit:notes` 和 `npm.cmd run import:check` 分别核对现有文章和新增计划。49 份原稿对应 49 份站内稿，无新增计划。49 份 MD 与 66 张本地原图的内容校验值未变。
- `npm.cmd test` 共 13 项通过，含实际文章、迁移核对和 SVG 尺寸测试。桌面 1366 和手机 390 像素宽各检查了 50 个文章页，694 个目录锚点、305 个代码块、100 张表格、152 处正文图片及 1 张链接配图可核对。36 张 SVG 能解码。逐页比对 50 篇文章末尾的文本，均与站内 Markdown 一致。未逐一验证站外资料链接。
- 根目录和子目录分别执行隔离的生产构建，使用本地测试地址，不上传。两次各生成 33 个文件，搜索和首页 RSS 各只含 1 篇演示文，未发现草稿标题、原稿或配图内容，未生成后台。
- `.tools/full-migration-20261226/` 中的 `checked.json`、`tail-check.json`、`restore-check.json` 和 `production-check.json` 保存本次复测数据。以下独立安装和托管检查为同日较早的历史记录，文中提到的 39 篇、86 张图均指当时的快照。

### 最初的独立安装环境

在 Windows x64、PowerShell 7.6.6 上核对了 Node.js 22.20.0、npm 11.6.1、Git 2.51.0、curl 8.13.0 和 tar 3.8.4。Node 满足 `package.json` 的 `>=22.13.0` 并与 `.nvmrc` 一致。`npm.cmd ls --depth=0 --offline` 显示 Sveltia CMS 5.22.0、Vite 8.4.6、yaml 2.9.1，与锁文件一致。安装脚本校验通过，Hugo 为 0.173.1，PaperMod 修订号以 `2ede2cdb9cdb` 开头。

### 在独立副本复测

即使还没有 Git 提交，也可从原项目根目录用以下 PowerShell 命令按 Git 可见清单制作本地副本。先审查清单，临时目录中会包含草稿和配图，请放在私有设备上。安装需要联网。两次构建分别保留在临时目录的 `root` 和 `sub`，不会覆盖原项目的 `public/`。

```powershell
$source = (Get-Location).Path
$files = @(git --no-optional-locks -c core.quotepath=false ls-files --cached --others --exclude-standard)
if ($LASTEXITCODE -ne 0 -or 'package.json' -notin $files) { throw '请在项目根目录核对文件清单' }
$review = [IO.Directory]::CreateTempSubdirectory('blog-review-').FullName
$copy = Join-Path $review 'site'
foreach ($file in $files) {
  $target = Join-Path $copy $file
  [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
  [IO.File]::Copy((Join-Path $source $file), $target, $false)
}
Push-Location -LiteralPath $copy -ErrorAction Stop
try {
  npm.cmd ci
  if ($LASTEXITCODE -ne 0) { throw '依赖安装失败' }
  npm.cmd run setup
  if ($LASTEXITCODE -ne 0) { throw '安装站点或打包后台失败' }
  npm.cmd test
  if ($LASTEXITCODE -ne 0) { throw '测试失败' }
  npm.cmd run build -- --baseURL https://example.org/
  if ($LASTEXITCODE -ne 0) { throw '根路径失败' }
  [IO.Directory]::Move((Join-Path $copy 'public'), (Join-Path $review 'root'))
  npm.cmd run build -- --baseURL https://example.org/review-blog/
  if ($LASTEXITCODE -ne 0) { throw '子路径失败' }
  [IO.Directory]::Move((Join-Path $copy 'public'), (Join-Path $review 'sub'))
  Write-Output $review
} finally {
  Pop-Location
}
```

### 旧文补齐前的实测结果

| 检查 | 结果 |
| --- | --- |
| 新检出模拟 | 初始无 `.git/`、原稿、本地工具、依赖、主题、CMS 包和产物。`npm.cmd ci` 安装 87 个包。`npm.cmd run setup:site` 后可单独试构建，`npm.cmd run setup` 后可运行完整测试 |
| 两套回归 | 无原稿和有 49 篇原稿副本分别运行 `npm.cmd test`，均为 11/11，跳过 0。核对 39 篇文章、303 个代码块。原稿导入测试分别临时生成 1 篇样本、49 篇草稿，正式索引中的草稿均为 0 |
| 实际原稿试算 | 在含原稿副本运行 `npm.cmd run import:check`，扫描 49 篇，跳过 38 篇，预计新增 11 篇。14 篇有本地图片引用，35 篇可能含 HTML，0 篇使用文件修改时间。未写入原项目文章 |
| 根路径和 `/review-blog/` | 每组 16 个 HTML（含 5 个跳转页）、8 个 XML、1 个搜索 JSON、1 个 robots.txt、CSS 和 JS 各 1 个、静态图片 5 张。按实际文件名区分大小写，逐组核对 207 处站内 HTML 引用（含 19 处锚点）、40 处 XML 引用及搜索结果，未发现缺失或越出子目录的站内链接 |
| SEO 与范围 | 每组 16 个 canonical、11 个 Open Graph 地址、8 段可解析 JSON-LD、10 个站点地图地址。robots.txt 指向对应站点地图，搜索和首页 RSS 均只收录演示文。生产输出未发现本机地址。含原稿和无原稿两份子路径产物逐文件哈希一致 |
| 地址与发布拦截 | 默认 `npm.cmd run release`、HTTP、示例域名、空主机名段等在写入前退出 1。分别用临时 `HUGO_BASEURL` 和 `--baseURL` 传入离线测试地址，正向 `release` 仅生成隔离文件。命令行优先，保留子目录并补尾斜杠。脚本不验证域名所有权、DNS 或证书 |
| 发布时间 | 用 Hugo `--clock` 固定为上海时间 2026 年 12 月 25 日 07:59:59 和 08:00:01，演示文和索引同步从 0 篇变为 1 篇。隔离的 12 篇样本全部显示后，按生产规则重建保留 9 篇，草稿、未来、过期文章及其附件均被清除 |

### 已修复和生效范围

- **旧稿日期。** 原来 `2026-02-29` 会通过试算，写出后 Hugo 退出 1。`scripts/notes.mjs` 现在按原始年月日和时分秒回查日历，在批量写入前拒绝不存在的日期。保留合法闰日、东八区时间、显式偏移和毫秒，5 个合法样本经 Hugo 内存构建通过。
- **地址与本地文件。** 修复空域名段绕过校验的问题，保留自定义域名和内网 HTTPS 用法。原先误入 `static/` 的 `.env`、嵌套 `.git` 等能随构建输出。现在 `build` 和 `release` 在 Hugo 启动前排查静态目录，跳过本地后台，生成后再检查产物。11 种误放样本均在生成前被拦截。检查依据文件名，无法替代人工审图和正文脱敏。
- **分页 canonical。** `npm.cmd run build` 和 `npm.cmd run release` 在 Hugo 完成后，只修正 `page/N/index.html`（N 从 2 开始）中具有当前 PaperMod 列表和上一页标记、唯一 canonical 恰好指向对应列表首页的普通文件。路径来自产物目录遍历，不按 HTML 链接写文件。九篇样本在根路径、子路径和离线发布构建中均按 8＋1 分页，首页列表、文章列表和中文标签第二页分别指向自身。自定义 canonical、普通文章和第一页别名保留。裸 Hugo 命令及 `dev`、`preview` 不执行这一步。
- **错误页。** 根目录 `hugo.yaml` 只给 `/404` 设置 `robotsNoIndex`。根路径和子路径的 `404.html` 均为 `noindex, nofollow`，首页和普通文章仍为 `index, follow`。页面标记不能替代托管端的 HTTP 404 状态。

### 旧文补齐前的本机浏览器抽验

以下为本次配套的浏览器核对记录，文章和配图在修复期间未改动。

- 1313 的首页和索引发现 39 篇文章，访问 68 个内链页面。正文图片 85 处，另 1 张通过文内链接访问，86/86 张可解码。站内页面与资源请求零失败。CMS 可打开本地仓库选择页，未授权或写入。
- 生产根路径和 `/review-blog/` 都验证了按标题和正文搜索、打开演示文、明暗切换、390 像素宽度和目录定位。两组各查 38 个草稿页和 86 个附件地址，**每组 124/124 均返回 404**。三条后台路径在两组中均返回 404。
- **未验证**实际远程仓库、Linux 托管运行器、真实 Actions 和 Pages 部署、DNS、证书、缓存、CMS 授权保存、全部外链可用性、图片授权和异地整站恢复。以上数字均为本次快照，不能代替实际上线验收。

## 6. 故障排查

| 现象 | 先查哪里 |
| --- | --- |
| 博客子域名无法访问 | 先核对托管端站点绑定、DNS 解析目标和证书，确认编辑的是博客子域名 |
| 安装失败或后台空白 | 核对 Node、网络、下载校验值和后台子路径。执行完整 `npm.cmd run setup`，检查 `.tools/cms-bundle.json` 和 `static/admin/cms/`，再重新构建 |
| 导入报日期错误 | 按提示文件核对年月日、闰年、时区和时分秒。先在副本重跑 `npm.cmd run import:check` |
| 发布地址或本地文件检查失败 | 检查地址优先级、协议、空域名段、目录前缀和报错文件位置。把私密文件移出公开范围，再重新构建。不要继续使用失败后残留的 `public/` |
| 搜索不到文章或图片丢失 | 检查草稿、发布时间、过期时间和 `index.json`。核对路径大小写、相对附件、站点子目录和缓存。改地址后完整重建 |
| 页面下架后仍能访问 | 核对实际上传目录、旧版本残留、CDN 和缓存。检查未知路径是否误返回首页 200 |
| Pages 只有试构建 | 按第 4 节核对事件、分支、变量、读取地址步骤和环境权限。未决定使用 Pages 时保持现状 |

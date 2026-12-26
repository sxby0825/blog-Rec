---
title: "初学 FluxAdmin：从运行 FluxPanel 到开发第一个页面"
date: 2025-08-26T18:24:00+08:00
draft: false
tags:
  - 开发
  - 经验
categories: []
---

第一次接触一个开源后台，我总想先弄明白两件事。怎么在本机把项目跑起来？要改一个功能，应该从哪个文件下手？这次我拿 FluxPanel 练手，从安装依赖开始，顺着一次请求读后端代码，最后写了一个登录页面。

<!--more-->

[![FluxAdmin 的演示首页，左侧展开系统管理，中间是项目和动态，右侧是快捷导航和雷达图](flux-dashboard.webp)](flux-dashboard.webp)

*这是 [FluxPanel 仓库](https://github.com/Richard0403/FluxPanel)里的[演示首页](https://github.com/user-attachments/assets/64560c6f-76b7-48d5-8ba0-60d48d612c9e)。项目叫 FluxPanel，左上角写着 FluxAdmin。*

第一次打开这个后台，我会先找两个地方。左边“系统管理”里有“用户管理”，后面就拿它跟一次请求。“系统工具”里可以找到“代码生成”和“系统接口”，我想自己添个页面时，先从这里看起。

## 先把开发环境准备好

我在 GitHub 上发现的 [FluxPanel](https://github.com/Richard0403/FluxPanel) 是在 ruoyi-vue-python 基础上开发的，后端用 [FastAPI](https://fastapi.tiangolo.com/)。吸引我的是 Python 的类型提示、异步编程和自动生成的接口文档。刚上手时，能一边读代码一边调接口，理解起来快得多。

我用到的工具有 [Python](https://www.python.org/downloads/windows/)、[Git](https://git-scm.com/downloads)、Navicat Premium、phpStudy 和 [PyCharm](https://linux.do/t/topic/653353)。管理软件包时我也用过 [WingetUI](https://wingetui.com/)，不熟悉 Git 命令时可以配合 [GitHub Desktop](https://github.com/robotze/GithubDesktopZhTool)。

### 切换 Node.js 版本

不同项目依赖的 Node.js 版本可能不一样。我用 [nvm](https://github.com/nvm-sh/nvm) 安装和切换版本，装好后再配置环境变量。

```bash
nvm ls available  #查可装版本
nvm ls #查以安装版本
nvm use #切换版本
#下载失败的话切换到国内镜像如下手动安装直接复制到nvm目录下改名就行
nvm node_mirror https://npmmirror.com/mirrors/node/ 
nvm npm_mirror https://npmmirror.com/mirrors/npm/ 
```

下载依赖不顺利时，我会检查系统环境变量和 IDE 里的代理设置。Python 解释器也可以在 IDE 设置里选。

- 前端执行 `npm install` 后，依赖装在 `node_modules`。`package.json` 记录项目依赖和版本要求，`package-lock.json` 锁定实际安装的版本。
- Python 项目我习惯用 `项目目录/venv/` 或 `.venv/`，在里面的 `lib` 或 `site-packages` 查看依赖。不用虚拟环境时，包就会装到系统的 Python 环境里。

## 导入项目并启动服务

我先在命令行切到准备存放代码的目录，用 Git 拉取项目。接着用 PyCharm 和 GitHub Desktop 打开同一目录，在小皮面板里启动测试要用的 MySQL 和 Redis。

刚学 Git 时，我最常用的功能是对比前后的修改，出了问题还能回到之前的版本。参与开源项目时，我通常先 fork，再 clone 到本机。需要跟进主分支的改动时，我会先同步 `main`，再在自己的分支上开发。完成后推送分支，向上游提交 Pull Request，等待审核。

### 把几张 Git 窗口换成一张对照表

我原来截了克隆、同步和提交流程，几个窗口都有项目名，光凭名字还真容易点混。拿一次页面修改举例，我会这样核对。

| 动作 | 先认哪一份代码 | 做完怎么核对 |
| --- | --- | --- |
| Fork | 上游项目和自己账号下的副本 | 仓库所有者已经不同 |
| Clone | 自己的远程副本和电脑里的工作目录 | 编辑器和桌面客户端打开的是同一个目录 |
| Sync | 上游主分支和自己维护的主分支 | 看提交历史，确认需要的变更已经出现 |
| Push | 本地功能分支和同名远程分支 | 远程能看见刚刚提交的改动 |
| Pull Request | 自己的功能分支和希望合入的目标分支 | 先看差异文件，再看审核和合并状态 |

“同步过了”很容易让人误会。我会再补一句同步的是哪两个分支。否则主分支虽然更新了，手里正在改的文件还可能是昨天那一份。

### Windows 终端

后来我常用 PowerShell 7，配合 PSReadLine、PSCompletions、Terminal-Icons 和 posh-git 使用。下面两条命令分别打开终端历史文件和启动配置文件。

```powershell
notepad "$env:APPDATA\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt"
notepad $profile
```

### 前端依赖和启动命令

```bash
# 进入前端目录
cd flux-frontend

# 安装依赖
npm install 或 yarn --registry=https://registry.npmmirror.com

# 建议不要直接使用 cnpm 安装依赖，会有各种诡异的 bug。可以通过如下操作解决 npm 下载速度慢的问题
npm install --registry=https://registry.npmmirror.com

# 启动服务
npm run dev 或 yarn dev
```

### 后端依赖、数据库和启动命令

```bash
# 进入后端目录
cd flux-backend
# 安装依赖环境, 建议使用aconda， python版本推荐3.11
pip3 install -r requirements.txt

# 配置环境
在.env.dev（开发环境）文件中配置开发环境的数据库和redis，
.env.prod未正式环境使用， 复制.env.prod-templates文件改名即可

# 运行sql文件
1.新建数据库flux-data(默认，可修改)
2.使用命令或数据库连接工具运行sql文件夹下的flux-data.sql

# 运行后端
python3 app.py --env=dev

```

### 在浏览器里检查运行结果

前后端都启动后，我会按 `F12` 打开开发者工具。

- 页面布局不对，先在“元素”里看 HTML 结构和 CSS 样式。
- 页面报错时，到“控制台”读日志、看 JavaScript 错误。
- 接口没有返回预期数据时，我最常用“网络”面板，对照请求耗时、状态码和资源大小。
- 调试登录时，还会检查 Cookie、LocalStorage、SessionStorage、请求头和证书信息。

```text
# 默认账号密码
账号：admin
密码：admin123

# 浏览器访问
地址：http://localhost:80
```

### 页面能打开，接口却没返回数据

先在 Network 里确认是哪一个请求，再对照状态、请求头、载荷和响应。登录页加载成功，只能说明前端资源到了。验证码有没有返回图片数据，提交以后有没有拿到令牌，刷新后是不是还认得这次登录，都要从各自那条请求往下看。

如果要把这段过程写给别人看，我会把请求方法、路径中的业务名、返回字段和状态留下来，Cookie、令牌和个人信息遮掉。后面那段登录练习正好能用这几项核对。

## 从一次请求看后端结构

读用户管理模块时，我会并排打开两个窗口，一个放浏览器的“网络”面板，另一个放编辑器。先在页面上查一次用户，记下请求路径，再从 `api.js` 找到对应的后端路由。这样翻目录时，每一步都知道要找什么。

[![用户管理请求从 index.vue 经 api.js 到后端路由，再经过 controller.py、service.py 和 dao.py 访问 MySQL](request-path.svg)](request-path.svg)

想知道服务怎么启动，就看 `app.py` 和 `server.py`。要找管理端和移动端的路由，就看 `router_manager.py`。接着顺着请求往下读，控制器接收请求，服务层处理业务，最后由 DAO 访问数据。

图里只画了查数据库这条路。登录、导入或生成代码时，还可能碰到 Redis、文件存储和外部服务。至于多个模块都会用到的配置、异常处理、中间件和工具类，我会直接翻下面的目录表。

### 回到完整的后端架构

[![原稿架构图从应用入口经管理端、移动端路由分到控制器、服务和 DAO，下方列有 MySQL、Redis、文件存储和外部 API。](backend-map.svg)](backend-map.svg)

*[在新页面放大后端总图](backend-map.svg)。原图很宽，按入口、路由、控制器、服务和数据访问层依次看。*

刚才查用户，只经过了图里的一条支线。把画面放大，中间那排控制器还有角色、菜单、部门、代码生成、数据导入、表格管理和表单构建。旁边另有移动端的登录控制器。要是同一个名字找到了两份实现，我先看这次请求从管理端还是移动端进来。

图里还有一组不属于某张业务表的目录。`config/` 管配置，`utils/` 放公共工具，`exceptions/` 和 `middlewares/` 处理异常和中间件，`mcp_server/` 对接外部服务。碰到好几个页面一起报相同的错，我会先确认它们有没有共用这一层。

### flux-backend 目录

| 目录 | 用途 |
| --- | --- |
| `config/` | 配置管理，定义应用、数据库、JWT 等各种配置类 |
| `router/` | 统一注册和管理 API 路由 |
| `module_admin/` | 系统管理模块，包含用户、角色、菜单等核心业务功能 |
| `module_gen/` | 代码生成模块，自动生成前后端 CRUD 代码 |
| `module_app/` | 移动端应用模块，处理微信等移动端相关功能 |
| `module_website/` | 官网模块，处理产品官网页面展示（`home_controller.py:26-44`） |
| `module_task/` | 管理系统定时任务 |
| `mcp_server/` | AI 集成模块，基于 MCP 协议实现 AI 问答功能 |
| `sub_applications/` | 子应用管理，挂载静态文件等子应用 |
| `utils/` | 存放各模块共用的工具函数 |
| `sql/` | 数据库脚本，包含初始化数据和表结构 |
| `exceptions/` | 定义全局异常处理逻辑 |
| `middlewares/` | 中间件，处理请求拦截、日志记录等 |

### 根目录的文件

- `server.py` 是 FastAPI 应用入口，`app.py` 是 Uvicorn 启动脚本。
- `.env.prod-templates` 是配置模板。我会把它复制一份，命名为 `.env.dev`，用于开发环境。
- `requirements.txt` 列出 Python 依赖。

## 在 flux-frontend 里找页面

前端源码集中在 `/src`。我通常先在 `views` 找到页面，再看它用到了哪些布局和公共组件。

| 目录 | 我会到这里找什么 |
| --- | --- |
| `/src/views` | `system/` 系统管理、`monitor/` 监控、`tool/` 代码生成等工具、`dashboard/` 仪表板和 `register.vue` 注册页面 |
| `/src/layout` | `components/AppMain.vue` 主内容区、`components/Navbar` 导航栏、`components/TagsView/` 标签页 |
| `/src/components` | `HeaderSearch/` 搜索组件和 `ImportData/` 数据导入组件 |
| `/src/assets/styles` | `index.scss` 全局样式、`sidebar.scss` 侧边栏样式和 `variables.module.scss` 变量 |
| `/src/utils` | 参数和路径处理等通用函数 |

根目录的 `package.json` 管依赖和脚本，`index.html` 是应用的 HTML 入口。

## 调用接口和生成代码

### 先用接口文档测试

我当时从“系统工具”菜单进入接口文档，用 `Try it out` 测试业务接口。项目集成了 OAuth2 和 JWT。登录后，我在测试环境里检查 `Authorization` 和返回的 JSON 数据，确认接口能正常工作，再接到 Web、小程序或 App 上。

[![FastAPI 官方 Swagger UI 示例，GET 路径下列出必填的 item_id 和查询参数 q，右上是 Try it out，下面列出 200 与 422 两种响应](fastapi-docs.png)](fastapi-docs.png)

*截自 [FastAPI 教程的示例界面](https://fastapi.tiangolo.com/img/index/index-01-swagger-ui-simple.png)。这里用的是教程里的商品接口，和前面跟读的用户列表是两个例子。*

读这张接口文档，先看两个参数的位置。`item_id` 在路径的花括号里，下面标了 `path`，旁边还有红色的必填提示。`q` 下面写的是 `query`。再往下能看到 200 和 422，那是文档列出的响应情形。要看刚才那次请求究竟返回了哪一个，我会去看实际响应。

| 关注点 | 我在 FastAPI 项目里看到的做法 |
| --- | --- |
| 资源路径 | 用 `/items/`、`/users/{id}` 等路径表示资源 |
| HTTP 方法 | 用 `GET` 获取信息，`POST` 提交表单，`PUT` 更新资源，`DELETE` 删除资源 |
| 状态码 | 由框架或业务代码返回相应的 HTTP 状态码，如 200、401、404、422 |
| 无状态性 | 每个请求独立处理，不依赖前一个请求的状态 |
| 数据格式 | 示例中的请求体和响应体采用 JSON 格式 |

### 按数据库表结构生成基础功能

在“系统工具 → 代码生成”里选好业务表，就能生成基础的增删改查代码。我会先把这部分跑通，再按业务需求修改。

[![FluxPanel 系统工具里的代码生成页，列表中有一张 car_info 表，表描述为小车信息，实体为 CarInfo](generator-table.png)](generator-table.png)

*[项目演示图中的业务表](https://github.com/user-attachments/assets/5725f43e-7de5-464f-9fa2-bdf49c720ae5)。列表里只有一行，正好可以把 `car_info`、“小车信息”和 `CarInfo` 对起来。*

选表以后，我最关心的是哪些字段能改、哪些只要显示。翻到“字段信息”这一页，不妨从上往下只读三行。

[![字段信息局部，car_name 和 car_type 在插入、编辑、列表和查询四列都打了勾，create_time 只勾了列表和查询](generator-fields.png)](generator-fields.png)

*截自 FluxPanel 的[字段配置示例](https://github.com/user-attachments/assets/cdf24d54-b281-4d79-a59a-a32580701e3b)。*

`car_name` 和 `car_type` 都能在插入、编辑、列表和查询四列看到勾。到了 `create_time`，前两个勾没了，后两个还在。这样再回头看页面，列表里能看见创建时间，编辑表单里却没有这一项，就知道该去哪里核对了。

回到前面那张用户列表，生成结果里先找 `index.vue` 和 `api.js`，再找后端的 `controller.py`、`service.py`、`dao.py`。这几份文件正好能把页面和数据库串起来。要核对页面收到的字段，就把 `vo.py` 和 `do.py` 放在一起读。

| 文件 | 作用 |
| --- | --- |
| `controller.py` | API 控制器，处理 HTTP 请求和响应 |
| `service.py` | 服务层，处理具体业务 |
| `dao.py` | 数据访问层，直接与数据库交互 |
| `do.py` | 数据对象（Data Object），对应数据库表结构 |
| `vo.py` | 视图对象（View Object），用于传递 API 请求和响应中的数据 |
| `index.vue` | Vue 页面组件，提供增删改查界面 |
| `api.js` | API 客户端模块，封装与后端的 HTTP 通信 |

我当时按下面的顺序放置文件。

1. 把 `python\*` 下的代码放到 `flux-backend\module_admin`，把 `Vue` 下的代码放到 `\flux-frontend\src`。
2. 执行生成的 SQL 文件，核对 `sys_menu` 和 `sys_table` 中新增的记录，检查是否重复。
3. 在 `flux-backend/router/router_manager.py` 注册路由。少了这一步，后端接口就访问不到。
4. 到“系统管理 → 菜单管理”调整菜单样式和接口路径。

## 用登录页面串起前后端

这个例子用 HTML 写表单，通过 Axios 把数据异步提交到后端，再处理返回结果。

### 页面代码

```html
<!--需要先加载axios依赖-->
<script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>
<!--demoform表单-->
 <form class="account-form">
                            <div class="form-floating mb-3">
                                <input type="text" class="form-control" id="floatingInput"
                                    placeholder="name@example.com">
                                <label for="floatingInput">账号</label>
                            </div>
                            <div class="form-floating">
                                <input type="password" class="form-control" id="floatingPassword"
                                    placeholder="Password">
                                <label for="floatingPassword">密码</label>
                            </div>
                        
                            <div class="form-floating mb-3">
                                <input type="text" class="form-control" id="captchaInput" placeholder="验证码">
                                <label for="captchaInput">验证码</label>
                                <img id="captchaImg" src="" alt="验证码" style="cursor:pointer;margin-top:10px;">
                            </div>

                            <div class="form-group">
                                <div class="d-flex justify-content-between flex-wrap pt-sm-2">
                                    <div class="checkgroup">
                                        <input type="checkbox" name="remember" id="remember">
                                        <label for="remember">Remember Me</label>
                                    </div>
                                    <a href="forgot-pass.html">Forgot Password?</a>
                                </div>
                            </div>
                            <div class="form-group">
                                <button class="d-block default-btn move-top"><span>Signin Now</span></button>
                            </div>
                        </form>
```

### 请求和响应处理

```javascript
// 等待页面完全加载后再执行
document.addEventListener('DOMContentLoaded', function() {

    // 验证码加载函数
    function loadCaptcha() {
        axios.get('http://127.0.0.1:9099/captchaImage')
            .then(function (response) {
                const captchaImg = document.getElementById('captchaImg');
                captchaImg.src = 'data:image/png;base64,' + response.data.img;
                captchaImg.setAttribute('data-uuid', response.data.uuid);
            })
            .catch(function () {
                document.getElementById('captchaImg').src = '';
            });
    }

    // 页面加载时获取验证码
    loadCaptcha();

    // 验证码图片点击刷新
    const captchaImg = document.getElementById('captchaImg');
    if (captchaImg) {
        captchaImg.onclick = loadCaptcha;
    }

    // 表单提交事件
    const form = document.querySelector('.account-form');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();

            const username = document.getElementById('floatingInput').value;
            const password = document.getElementById('floatingPassword').value;
            const code = document.getElementById('captchaInput').value;
            const uuid = document.getElementById('captchaImg').getAttribute('data-uuid');

            // 验证必填项
            if (!username || !password || !code) {
                alert('请填写完整的登录信息');
                return;
            }

            const params = new URLSearchParams();
            params.append('grant_type', 'password');
            params.append('username', username);
            params.append('password', password); // 直接使用明文密码，不加密
            params.append('code', code);
            params.append('uuid', uuid);

            axios.post('http://127.0.0.1:9099/login', params, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            })
            .then(function (response) {
                const data = response.data;
                if (data.token) {
                    // 保存token和其他用户信息
                    localStorage.setItem('access_token', data.access_token);
                    if (data.user_info) {
                        localStorage.setItem('user_info', JSON.stringify(data.user_info));
                    }
                    if (data.username) {
                        localStorage.setItem('username', data.username);
                    }

                    alert('登录成功');
                    // 跳转到author页面
                    window.location.href = 'author.html';
                } else {
                    alert('登录失败：未获取到访问令牌');
                }
            })
            .catch(function (error) {
                console.error('登录错误:', error);
                alert('登录失败: ' + (error.response?.data?.msg || error.response?.data?.detail || error.message));
                loadCaptcha(); // 刷新验证码
            });
        });
    }
});
```

当时调试登录时，我在开发者工具里看到了成功提示。回头再读这段代码，我会分两步检查。先确认接口返回的 JSON 里有哪些字段，再看页面根据哪些字段判断登录成功或显示错误提示。

这段旧例子里，条件判断写的是 `data.token`，保存时读的却是 `data.access_token`。两个名字对不上，单看成功提示没法确认保存结果。复用时要对照自己那一版接口的字段。后面调试 GET、PUT 请求，我也会这样把请求、响应和页面变化逐项对照。

## 开发过程中用到的工具

我在 VS Code 里用 GitHub Copilot，命令行里用 OpenCode，配合 OMO、[CLIProxyAPIPlus](https://github.com/router-for-me/CLIProxyAPIPlus) 和 OpenSpec。这里留了当时的[配置文件](https://pan.xlmy.net/%E5%B8%B8%E7%94%A8%E8%BD%AF%E4%BB%B6/%E5%BF%85%E5%A4%87/VibeCoding)，也可以用 [OCCM](https://github.com/icysaintdx/OpenCode-Config-Manager) 管理配置。

项目规则一般写在项目目录的 `*.md` 文件里，技能文件放在 `.\opencode\skills` 中。

### OpenCode 配置路径

```shell
%UserProfile%\.config\opencode\opencode.json  #主配置文件 (opencode.json)
%UserProfile%\.local\share\opencode\auth.json   #auth凭证位置
%USERPROFILE%\.config\opencode\oh-my-opencode.jsonc  #OMO 插件配置文件 (oh-my-opencode.jsonc)
%USERPROFILE%\.cache\opencode	#缓存目录
```

### 常用命令

```shell
/model # 切换当前使用的 AI 模型或查看模型列表
/seesion # 查看后台任务
/new  #新建任务
/timeline # 时间检查点与回退
/init # 分析项目结构生成md文件配合openspec
/share # 将当前对话导出为 Markdown 或生成分享链接
opencode update # 在终端检查并更新工具到最新版本
```

整理方案时，我会用 [NotebookLM](https://notebooklm.google.com/) 归纳资料，再用 [PasteMD](https://github.com/RICHQAQ/PasteMD) 粘贴到 Word 里调整细节。

[![PasteMD 项目演示的一帧，左边为含代码和公式的 Markdown，右边是 WPS 文字中的标题、列表和表格，右下角显示粘贴结果。](pastemd-demo.png)](pastemd-demo.png)

*取自 [PasteMD 项目演示](https://github.com/RICHQAQ/PasteMD/blob/main/docs/gif/demo.gif)。这里的接收端是 WPS 文字。*

这张图让我想起一个常见的小麻烦。复制一份技术文档，普通段落很少出错，最容易散掉的是表格、代码和公式。图里右侧的表格已经分成三列，说明这一部分的格式带过来了。至于后面的代码缩进和公式，还得分别翻到对应位置再看。

## 从 Web 扩展到 Flutter

我的电脑配置一般，移动端开发用 VS Code、[蓝叠模拟器](https://www.bluestacks.com/?&lang=zh-hant)和 [Android SDK Tools](https://developer.android.com/studio?hl=zh-cn)。配好环境变量后，下面这些命令就能直接调用了。

```dart
# --- HTTP Proxy Settings ---
systemProp.http.proxyHost=127.0.0.1  
systemProp.http.proxyPort=7890
$env:HTTP_PROXY="http://127.0.0.1:7890"
```

做个人小项目时，我喜欢用 Flutter 写多端界面，用 FastAPI 处理 REST 请求并生成接口文档，用 MySQL 保存用户和业务数据，部署时再用 Docker 和 Nginx。

以登录为例，Flutter 把请求发给 FastAPI。后端验证通过后生成 JWT，返回给 Flutter。后面的请求带上这个令牌，后端完成校验，再读取 MySQL 中的数据并把结果返回给前端。

[![Flutter 登录请求由 FastAPI 核验并返回 JWT，后续请求经过权限校验后读取 MySQL，结果返回客户端。](flutter-login.svg)](flutter-login.svg)

这次练习给我最大的收获，是知道了一个功能应该从哪里读起。下次再碰到陌生项目，我还是会先跑起来，找一条具体的请求，顺着它走一遍。AI 能帮我快速找文件，最后还得自己弄懂代码为什么写在这里。

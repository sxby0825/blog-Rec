---
title: "从接口到手机端，我用过的自动化测试工具"
date: 2021-03-22T16:58:00+08:00
draft: false
author: Believe firmly
tags: []
categories: []
---

做自动化测试时，我最想省下的是反复填参数、发请求、核对结果的时间。下面先说我怎么选工具，再用两个例子讲讲实际做法。一个是让 JMeter 逐行读取 CSV 用例，另一个是在 Android 设备上做稳定性测试。

<!--more-->

## 接口测试和持续构建

- **Apifox** 的中文界面用起来很顺手。我当时用的版本需要登录，所以还会搭配 **Postman**。这里有一份 [Postman 中文化资料](https://github.com/hlmd/Postman-cn)。
- 用 **HttpRunner** 时，我把 HTTP 请求写在 YAML 或 JSON 脚本里。同一份脚本可以用来做自动化测试、性能测试、线上监控和持续集成。
- 接触 **TestProject** 时，我最关心它怎么和 Selenium、Appium 配合。测试 Web、Android 和 iOS 应用时，可以录制操作、使用社区插件，也可以通过 SDK 写测试或生成代码。当时还记了 WeTest 作为配套工具。
- 我用 **Jenkins** 把定时任务、编译、打包、分发和部署放进持续构建流程，也会串起单元测试、接口测试、性能测试和发布验证。这些年接触过的 Java、C# 和 PHP 项目里，用过的构建工具有 Ant、Maven 和 Gradle。版本管理用过 SVN 和 Git，也从 GitHub 和 Bitbucket 拉过代码。
- 有些重复的人工操作可以交给 **RPA** 工具去做。我当时看过影刀和 UiPath。

### 从提交到交付

[![左侧 GitHub 和 Ansible 连到 Jenkins，右侧交付区域有两台 Web 服务器和 HAProxy，上方是访问者。](jenkins-ci.png)](jenkins-ci.png)

*旧笔记里的 CI 与 CD 示意图，保留原图上的 Devopsbar.com 署名。 [旧稿原图](https://1.bp.blogspot.com/-QMXHJINJ3O4/XaPz_7phNZI/AAAAAAAAAN0/Bo1Ndfd7T7cx_kQILZvyYYLaWZ_lU6nCACLcBGAsYHQ/s1600/1.JPG)*

这张图把 CI 放在左边，CD 放在右边。左边从仓库和构建任务说起，右边才是访问者实际接触的服务。构建任务通过以后，我还会拿一条正常的接口用例去核对部署后的返回值。两次检查的对象不同，报错时找的记录也不同。

## 用 JMeter 读取 CSV 用例

我先用 Excel 插件、Python 或在线转换工具整理测试数据，再把用例放进 CSV 文件。这样换一组数据时，测试流程可以继续沿用。

拿旧表里开头两条用例做练习。`C0001` 查商品，`C0003` 提交注册信息。在 CSV 里，每条用例占一行。两行的 `methods` 分别填 `GET` 和 `POST`，`expectValue` 则填各自的预期结果。前一列决定走哪个控制器，后一列用来核对响应。

[![CSV 表的开头两条用例，C0001 和 C0003 的名称是 getSku 和 register，请求方法分别是 GET 和 POST。](csv-columns.png)](csv-columns.png)

*截取用例表的左半边，参数和预期返回值没有放进图里。*

[![JMeter 每轮读取一行 CSV，按 methods 选择 GET 或 POST，再用本行的 expectValue 做响应断言](csv-branches.svg)](csv-branches.svg)

### 用例字段

| CSV 字段 | 用途 |
| --- | --- |
| `${caseSeq}` | 用例编号 |
| `${apiType}` | API 类型 |
| `${apiSeq}` | API 版本号 |
| `${apiName}` | API 名称 |
| `${priority}` | 优先级 |
| `${url}` | API 路径 |
| `${methods}` | 请求方法 |
| `${parameter}` | 请求参数 |
| `${expectValue}` | 预期值，用于响应断言 |

[![用例表前两行分别为 C0001 和 C0003，下半是 JMeter 的变量名、忽略首行和允许引号设置](csv-fields.png)](csv-fields.png)

*上面是旧用例表的开头，下面是[CSV 数据文件设置](https://ftp.bmp.ovh/imgs/2021/06/82b1a467c97f848d.png)的局部。*

拿手指顺着表头划一遍。第七列是 `methods`，第八列是 `parameter`，最后一列才是 `expectValue`。再看下面的红框，变量名排的也是这个顺序。这个例子已经手填了变量名，文件里又保留了表头，所以“忽略首行”选了 `True`。第一条用例读出来，编号应该是 `C0001`。

### 按请求方法分流

1. 添加循环控制器，在它下面添加“CSV 数据文件设置”。
2. 添加两个 If 控制器，用字段 `${methods}` 区分请求方法。判断条件分别是 `"${methods}"=="GET"` 和 `"${methods}"=="POST"`。
3. 在两个控制器下面分别添加请求和响应断言。用例名称都按 `${caseSeq}_ ${apiSeq}_${apiName}` 组织，断言通过 `${expectValue}` 读取预期值。
4. POST 参数是 JSON 时，在 HTTP 信息头管理器中把 `Content-Type` 设为 `application/json`。

[![循环控制器下有 CSV 数据文件设置、GET 请求和 POST 请求，右侧选中 GET 条件](if-controller.png)](if-controller.png)

*[If 控制器原图](https://ftp.bmp.ovh/imgs/2021/06/6e7007256d0a2841.png)。左边选中 GET 分支，右边红框里用的正是第七列的值。*

接着只盯住 `parameter` 这一列。对照下面的两段截图，上半段的 GET 请求把它接在路径的问号后面，下半段的 POST 请求把它放在“消息体数据”里。两条用例用的列名相同，填进请求的位置却不同。

[![上方的 GET 路径包含问号和参数变量，下方 POST 的路径只有 url，参数变量放在消息体数据里](request-parameters.png)](request-parameters.png)

*截自这份练习里的[GET 请求](https://ftp.bmp.ovh/imgs/2021/06/e1ccef238042f50a.png)和[POST 请求](https://ftp.bmp.ovh/imgs/2021/06/504bd39b873f6fff.png)。*

**还有一个红框容易看错。** 旧图里 `${expectValue}` 写在 `Custom failure message` 里，上面的“测试模式”列表却是空的。前者管断言失败时显示什么，后者才列出要匹配的内容。只填下面这一格，不能说明响应已经和预期值比过了。

[![旧版响应断言面板，上方测试模式列表为空，底部红框标记的是自定义失败消息](response-check.png)](response-check.png)

*[旧稿的断言截图](https://ftp.bmp.ovh/imgs/2021/06/3363679693da74ea.png)，可对照 [JMeter 响应断言说明](https://jmeter.apache.org/usermanual/component_reference.html#Response_Assertion)里的两项设置。*

如果报告里少了一条用例，我会先对照 CSV 核对用例编号，再检查那一行的请求方法。两个控制器只识别 `GET` 和 `POST`，拼错了就可能两个分支都没走到。如果请求已经发出，断言却没通过，我再把预期值和实际响应放在一起比较。

### 测试线程之间共享 Cookie

```text
1.修改apache-jmeter-5.2.1/bin/jmeter.properties文件，把CookieManager.save.cookies设置为true，并去掉前面的注释#号.
2.在BeanShell后置处理程序中使用__setProperty()函数将COOKIE_XXXX设置为全局变量。 
${__setProperty(PHPSESSID,${COOKIE_PHPSESSID},)}
3.在HTTP Cookie管理器中通过__P()函数获取全局变量Cookie，并加入到Cookie管理器中。注意名称和在请求中的cookie名称保持一致。
${__P(PHPSESSID)}
```

[![JMeter 后置处理程序里用三行变量表达式写入属性，左侧红框标记了所在节点。](postprocessor.png)](postprocessor.png)

*旧截图中的示例变量与上面的 PHPSESSID 名称不同。 [旧稿原图](https://pic.rmb.bdstatic.com/bjh/707fb78cc65469450f7ffd9f37cc70b0.png)*

[![Cookie 管理器的三行变量，名称、值、域分三列，域均为 localhost。](cookie-values.png)](cookie-values.png)

*旧图只截取配置区域。 [旧稿原图](https://pic.rmb.bdstatic.com/bjh/7ffe9fef97c22de356acc3df2d5f8722.png)*

把两张图放在一起读，能看见上面从 Cookie 变量取值、下面通过属性名读回去。两处的行序不同，核对时我按名字找。图里的三个名字是旧项目的例子，代码块里的 `PHPSESSID` 是另一组记录。共享属性会影响同一进程里的其他线程，多个测试账号并行时要留意会话是否串在了一起。

## Android 专项测试

Monkey 可以在模拟器或真机上发送一系列伪随机事件，包括按键、触摸和手势。我用它做压力和稳定性测试。

```text
adb shell monkey -p com.test.app --throttle 100 --ignore-crashes --ignore-timeouts --ignore-security-exceptions --ignore-native-crashes --monitor-native-crashes --pct-appswitch -v -v -v 1000000>d:\b.log
```

下面是当时记下的参数含义和日志设置。

```text
p指定包名 throttle操作延时 ignore-crashes即使应用程序崩溃，Monkey依然会发送事件 ignore-timeouts同上ANR  --ignore-security-exceptions同上证书许可 --monitor-native-crashes 用于指定是否监视并报告应用程序发生崩溃的本地代码 --pct-appswitch 作为最大程度覆盖包中全部Activity -v -v -v 1000000>d:\b.log 日志级别 Level 2并保存到d:\b.log
```

我还用过 Airtest 做自动化操作，用 QNET 模拟弱网。至于 SoloPi，我主要关注录制回放、性能测试和一机多控这几项功能。

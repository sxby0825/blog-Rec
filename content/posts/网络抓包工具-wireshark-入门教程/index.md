---
title: "Wireshark 入门笔记"
date: 2018-11-08T22:56:00+08:00
draft: false
author: Believe firmly
tags:
  - web技术
categories: []
---

列表里两条蓝色的 DNS 记录，一条在问，一条在答，它们就是一对吗？我刚学 Wireshark 时，先练习在列表里找记录，再展开协议字段，最后对照原始字节。下面就从这三个区域读起。

<!--more-->

## 从列表读到原始字节

刚打开软件，满眼都是菜单和按钮。我会先找绿色的过滤栏。往下是数据包列表，选中一行，中间的详情和底下的字节区就都跟着这一行走。

[![Wireshark 旧版窗口，左侧依次标出显示过滤器、封包列表、封包详情、十六进制数据和底栏](window-areas.png)](window-areas.png)

*这是早期版本的窗口。底部标成了“地址栏”，仔细看右侧的 `Packets` 和 `Displayed`，这里其实是状态栏。本文的截图可以点开放大。*

换一份记录，拿一条 DNS 查询练手。先看列表里选中的第 3 行记录，协议栏写着 `DNS`。再看中间的 `Queries`，展开后能读到 `Name: en.wikipedia.org`。点中这个字段，最下方就会高亮对应的那一段字节。

[![Wireshark 第 3 行是一条 DNS 查询，详情中选中 en.wikipedia.org，底部高亮这个名称对应的字节](dns-query.png)](dns-query.png)

*[MeekMark 的 Wireshark 截图](https://commons.wikimedia.org/wiki/File:Wireshark_Example_Decode.png)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。*

刚上手时，我以为上、中、下三个区域各有一份数据。顺着这条 DNS 查询看下来，才发现它们展示的是同一个数据包。列表告诉我选中了哪一包，详情解释每个字段的含义，字节区标出这个字段在原始数据里的位置。

| 窗口区域 | 我在这里看什么 |
| --- | --- |
| 显示过滤栏（Display Filter） | 输入条件，缩小当前列表的范围 |
| 数据包列表（Packet List） | 按编号和时间定位记录，对照源地址、目的地址、协议、长度和摘要。不同颜色有助于区分记录 |
| 数据包详情（Packet Details） | 展开选中数据包的协议层，逐项查看字段 |
| 数据包字节（Packet Bytes） | 对照数据包的十六进制内容 |
| 状态栏 | 查看当前捕获和显示的相关信息 |

再看下面两条蓝色记录。第 271 行和第 277 行的 `Protocol` 都是 DNS。读 `Info` 里的 `query` 和 `query response`，才知道哪条在问、哪条在答。

要判断问答能不能配成一对，还得区分列表行号和 DNS 查询编号。第 277 行的 `0x4dbe` 在第 272 行也出现过。我会先回到第 272 行核对域名和地址。

[![DNS 列表局部，第 271 行是 0x30ee，第 272 行查询和第 277 行应答的编号都是 0x4dbe，中间夹着 TCP 和 HTTP 记录](packet-rows.png)](packet-rows.png)

*这里省去了地址列。颜色跟着着色规则走，换一套规则就可能变，读记录时还是看列名和内容。*

## 捕获过滤与显示过滤

分清两种过滤器，我先问自己，数据包已经存下来了吗？如果有了记录，只想在列表里看 DNS 查询和应答，就在主窗口的显示过滤栏输入 `dns`。清空条件，刚才隐藏的行又会出现。

如果只打算记录一部分流量，我会到 `Capture → Capture Filters` 管理捕获过滤器，在开始捕获前选好条件。被它排除的数据包没写进这份记录，事后改显示过滤条件也找不回来。两种过滤器的语法也有区别，可以对照 [Wireshark 的过滤说明](https://www.wireshark.org/docs/wsug_html_chunked/ChWorkDisplayFilterSection.html)。

下面两张 Wireshark 截图说的都是**显示过滤**。第一张直接在列表上方写条件。

[![显示过滤栏的近照，红箭头指向手工输入的筛选条件，示例中的公网地址已遮挡](filter-entry.png)](filter-entry.png)

第二张从选中的字段出发。右键菜单里的“准备过滤器”会把拼好的表达式放到过滤栏，方便先看一眼。

[![旧版中文右键菜单，“作为过滤器应用”下方是“准备过滤器”，子菜单能看到选中、非选中和组合选项。](filter-menu.png)](filter-menu.png)

它上面那行“作为过滤器应用”则会立刻筛选列表。[官方手册里的菜单对照](https://www.wireshark.org/docs/wsug_html_chunked/ChUsePacketListPaneSection.html)也把这两项分开列了。

### 常用显示过滤表达式

下面按协议、地址、端口、HTTP 和逻辑运算分组。端口一组里，“愿端口”指的是源端口。逗号和括号后的中文是字段说明。

```text
1. 协议过滤

比如TCP，只显示TCP协议。

2. IP 过滤

比如 ip.src ==192.168.1.102 显示源地址为192.168.1.102，

ip.dst==192.168.1.102, 目标地址为192.168.1.102

3. 端口过滤

tcp.port ==80,  端口为80的

tcp.srcport == 80,  只显示TCP协议的愿端口为80的。

4. Http模式过滤

http.request.method=="GET",   只显示HTTP GET方法的。

http.request 	(显示所有HTTP请求数据包)

http.response  (显示所有HTTP响应数据包))

5. 逻辑运算符为 AND/ OR

常用的过滤表达式
```

## HTTP 请求方法

看 HTTP 记录时，我会先看请求方法，弄清客户端希望服务器做什么。

| 方法 | 请求的用途 |
| --- | --- |
| OPTIONS | 询问目标资源支持哪些通信选项 |
| GET | 获取资源 |
| HEAD | 获取与 GET 对应的响应头，不取响应正文 |
| POST | 提交数据，交给服务端处理 |
| DELETE | 请求删除指定的资源 |
| PUT | 用提交的内容创建或替换指定资源 |
| TRACE | 查看接收方实际收到的请求，便于对照传输过程中发生的变化 |
| CONNECT | 请求建立隧道，常见于代理连接 |

第一项的完整方法名是 OPTIONS。以前记成了 OPTION，漏了末尾的 S。

## 对照协议字段阅读数据包

回到开头那条 DNS 查询，我关心的是域名。换成一条明文 HTTP 请求，我想看的就是方法和路径。下面这张旧图选中的是第 29 帧，列表里已经能看到 `GET`，展开最下面的 `Hypertext Transfer Protocol` 就能接着读。

[![旧版 Wireshark 将第 29 帧的以太网、IPv4、TCP 和 HTTP 详情与左侧的 OSI 分层示意放在一起](protocol-stack.png)](protocol-stack.png)

有根箭头容易让人误会。图里把 `Frame` 连到了物理层，这一行实际显示的是整帧的摘要，包含帧号和长度。读详情时，我会从 `Ethernet II` 开始对协议，也不用把七层模型硬凑成七行。

| 详情面板中的名称 | 我会查看的内容 |
| --- | --- |
| `Frame` | 整帧的概况 |
| `Ethernet II` | 以太网帧头部信息 |
| `Internet Protocol Version 4` | IPv4 数据包的头部信息 |
| `Transmission Control Protocol` | TCP 报文段的头部信息 |
| `Hypertext Transfer Protocol` | 应用层的 HTTP 消息 |

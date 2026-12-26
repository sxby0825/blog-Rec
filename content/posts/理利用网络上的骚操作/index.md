---
title: "我折腾过的网络服务：代理、远程联机、图床和软路由"
date: 2020-11-07T10:20:00+08:00
draft: false
description: "从手机流量账单写到家用网络，保留 NAT、多人联机、Traccar 安装与脱敏配置、图床和云服务记录。"
author: Believe firmly
tags:
  - web技术
  - 网络
categories: []
---

想和远方的朋友一起玩本地双人游戏，出门在外又想随时查看家里的文件。我折腾网络服务，大多是从这些小需求开始的。后来博客里的图片一批批失效，我才意识到，自己手里留着源文件有多重要。

<!--more-->

## 当年折腾的流量和代理

### 本地和云端各做了什么

旧文第一节叫“免流”。那时候套餐里有定向流量，我想弄明白，为什么手机上显示传了这么多数据，运营商的账单却记成了另一个数。手机按应用统计，套餐按计费规则结算，中间还可能经过代理和云服务器。单看其中一张截图，很容易把几个不同的数当成一回事。

| 当时查看的位置 | 能看见什么 | 还缺哪一块 |
| --- | --- | --- |
| 手机本地 | 应用和系统各用了多少流量 | 套餐归类、结算时间和优惠规则 |
| 运营商账单 | 普通流量、定向流量与费用 | 具体是应用里的哪一次操作 |
| 云服务器 | 入站和出站流量、连接时间 | 手机端的资费和实际体验 |

有些网页里的视频、封面和正文来自不同位置，用户看上去只打开了一个页面。要核对账单，我会把套餐规则、统计周期和当时的操作放在一起看，最后以实际结算为准。

### 服务端、客户端和中间这一段

我把 Squid、Tiny、GOST、SS、SSR、V2Ray 和 KCPTUN 的资料记在了一起，还抄过服务端和客户端的配置。时间一长，最容易弄混的是哪台机器在接收连接、哪台机器在主动访问，以及自己眼前这个界面属于哪一端。

旧笔记里提到协议、传输和混淆。排查自己的网络，我会把应用看到的地址、代理实际连到的服务和最终计费分开记。某一端显示连接成功，只能说明这一段完成了。远端有没有收到，得去看另一端的记录。

## 让家里的服务在外面也能用

当时对比过 nps 和 frp。家里要访问的是文件、网页还是一台电脑的桌面，决定了需要的入口。先把家庭设备、出口路由、云端服务和随身电脑画在一张纸上，再在各自旁边写端口用途。管理界面和真正提供服务的端口容易记混，单独列开就好认了。

我会只给自己的设备留必要的访问权限。用来管理路由器、网盘和服务器的后台都单独保护，临时联机结束后也记得回收授权。

## 代理列表和连通性

旧记录里有一段读列表的脚本，后面紧跟着几张软件窗口。现在我更关心每个窗口里的“成功”到底指哪件事。

| 旧笔记里的条目 | 我希望保留的观察 |
| --- | --- |
| 本地监听和上游服务 | 程序是否正常启动，日志能否区分本机和远端 |
| Socks Proxy Checker | 在那个时间点，连接是否能建立 |
| Unfx Proxy Checker | 同样的环境里，延迟有没有明显变化 |
| Gather Proxy | 列表的状态、类型和时间是否仍然对应得上 |

公共列表很容易过期，地址和延迟也说明不了谁在保管数据。日常登录和文件传输，我只用自己信任的网络。要重看一段测试，把当时的时间、网络和目标服务名称留住更有价值。

## 一台云主机上，我还放过什么

### 站点、文件和反向代理

[![nginxWebUI 旧版站点设置窗口，上半区为协议和监听端口等站点选项，下半区有位置和代理目标](webui-site.webp)](webui-site.webp)

*旧图的站点编辑区。 [旧稿原图](http://www.nginxwebui.cn/img/server.jpeg)*

图上半部分是站点本身的设置，下半部分才是不同路径转给哪个服务。对我这种隔一段时间才回来看面板的人，留着这一张图，就能想起为什么域名能打开、某个目录却一直报错。

文件中转我记过 Serv-U 和 FTP。个人网盘那一栏有 OneManager-php 和 OneDrive，下载器还记过 aria2。面板安装、磁盘分区和下载服务原来抄在同一块。真换机器时，先确认挂载位置和备份，再决定要恢复哪些服务，省得重装一次把文件位置弄丢。

### 编程、消息和监控

[![JupyterLab 的两个窗口叠在一起，左侧有文件树，右侧并排放置启动器、笔记本和图表](jupyterlab.webp)](jupyterlab.webp)

*[Jupyter 项目的界面示例](https://jupyter.org/)。*

JupyterLab 最让我喜欢的是左边翻文件、右边留着图和笔记，一段实验代码和结果能放在一起看。小硬件那边我还留过 MQTT 消息服务和 OTA 升级的想法。设备连接是否正常、升级包是哪一版、服务占了多少资源，分别交给连接记录、版本记录和 Beszel 这类监控面板。

## 异地联机时先看看 NAT

我用 [NatTypeTester](https://github.com/HMBSbige/NatTypeTester/releases/) 看当前网络的 NAT 类型。当时记下了四种情况。

| 类型 | 我用来区分它们的特点 |
| --- | --- |
| Full Cone NAT | 完全圆锥型，外部主机连接已有映射时限制较少 |
| Restricted Cone NAT | 地址限制圆锥型，限制外部主机的地址 |
| Port Restricted Cone NAT | 除了地址，还要看端口 |
| Symmetric NAT | 和不同的公网主机通信时，分别建立对应的映射 |

我用过 [ZeroTier](https://www.zerotier.com/) 做异地组网。共享内网网段时，要对照云面板的路由、转发设备上的配置和随身电脑上的静态路由。还试过 [EasyN2N](https://bugxia.com/357.html)，搭起来方便，但我当时对它的安全性有顾虑，只拿来临时联机。

### 和朋友一起玩本地游戏

有些双人游戏只支持本地游玩。[Parsec](https://web.parsec.app/) 可以共享画面，把朋友的按键也传过来。后来我感觉延迟比最初大了些，不过还能一起玩。

想让几个人共用一台电脑时，我还试过 ASTER。多接一套显示器、键盘和鼠标，就能多一个工作位置。麦克风、音响和手柄按需要加。显示器可以用 VGA、DVI、HDMI 或 DP，也可以考虑 USB、无线或局域网连接的外接显示设备。

[![ASTER 旧版座席面板，左边是设备，右边的两列分别有显示器 1.1、1.2 和各自的键鼠](aster-seats.png)](aster-seats.png)

*图里两列绿色区域对应两个工作位置。 [旧稿原图](https://pic.rmb.bdstatic.com/bjh/1f3a1dee4dcf20240e0e1b544d5970e6.png)*

### 一机多开和一机多访

多开要解决的是谁用哪一套键盘、鼠标和屏幕。远程访问要解决的却是谁在登录、会话是否保留、上一个人有没有东西没保存。旧笔记还记了任务管理器里的用户页。看一台电脑上有几个会话，我会先去那里核对，再决定是不是可以重启。

[![任务管理器的用户页有两行记录，右侧并排显示 CPU、内存、磁盘、网络和 GPU 的用量。](user-sessions.png)](user-sessions.png)

*旧稿的用户页，姓名和头像替换为 A、B。*

这张图里的两行各有自己的资源用量。哪怕眼前只有一个桌面，另一行的程序还可能在工作。重启之前，得先确定另一位使用者已经存好文件。

## Traccar 和家庭设备

[Traccar](https://www.traccar.org/) 是开源 GPS 定位系统，[后端项目](https://github.com/traccar/traccar) 用 Java 开发。我当时测试的精度在 10 米左右，安卓、苹果设备和浏览器插件用起来都很方便。

[![Traccar 旧版下载页的两张手机端卡片，左边是 Android 客户端，右边是 iOS 客户端](traccar-clients.png)](traccar-clients.png)

*截取自[当时的客户端下载页截图](https://ftp.bmp.ovh/imgs/2021/06/07b273086a4f4432.png)，现在的入口可以看 [Traccar 官网](https://www.traccar.org/client/)。*

我把手机和服务器分开记。图里这两个客户端装在自己的手机上，下面的安装记录对应服务端。回头翻笔记时，记住当时手里拿的是哪台设备，就不会在手机端的下载页里找 Linux 安装包。

搭测试环境时，我先准备好 JDK 和 MySQL。当时记下的 Web 端口是 `8020`，定位服务端口是 `5055`。

```bash
wget https://github.com/traccar/traccar/releases/download/v4.12/traccar-linux-64-4.12.zip
unzip traccar-linux-*.zip
./traccar.run	
vim traccar.xml
cp traccar.xml /opt/traccar/conf/ 
systemctl start traccar
```

我在 `traccar.xml` 里记录了默认配置位置、Web 端口、地理编码开关、数据库连接和服务超时设置。

### 旧配置里的两处端口记录

正文当时写的是 `8020`，下面这份 XML 的 `web.port` 却写着 `8082`。这两个数字在原记录里就不一致。我把它们都留着，排查时以那台机器实际加载的配置和监听结果为准。`5055` 是另一项定位服务端口，别与网页端口混在一起。

```xml
<?xml version='1.0' encoding='UTF-8'?>

<!DOCTYPE properties SYSTEM 'http://java.sun.com/dtd/properties.dtd'>

<properties>

    <entry key="config.default">./conf/default.xml</entry>

    <entry key='web.port'>8082</entry>

    <entry key='geocoder.enable'>false</entry>

    <entry key='database.driver'>com.mysql.jdbc.Driver</entry>
    <entry key='database.url'>[DATABASE_URL]</entry>
    <entry key='database.user'>[DATABASE_USER]</entry>
    <entry key='database.password'>[DATABASE_PASSWORD]</entry>
    
    <entry key='server.timeout'>120</entry>

</properties>
```

连接串、账号和口令的位置用方括号代替，不能直接照抄。家里使用定位服务，要先和参与的人约定谁能看、留多久、什么时候停止共享。

## 博客图片失效以后

从 2024 年开始，我博客里的图片陆续打不开了。丢一张软件首页的截图还好。要是丢了一张接线图，正文又只剩一句“按图接好”，连我自己回头看都得重新猜一遍。

当时我考虑过 GitHub 和七牛云，用 PicGo 配合 githubPlus 插件上传图片。传完能看到预览，就觉得这事办完了。后来才发现，文章里留下的只是一个地址。一旦地址失效，能不能把图补回去，就得看自己还留没留原图。

那时记下的 CDN 地址格式是 `https://cdn.jsdelivr.net/gh/myxiaoshen/mypic/`，其中 `gh/` 后面对应仓库路径。我还用 FTP 备份和中转文件，把博客当作随时能翻的备忘录。

[![原始照片、图纸和来源说明另行备份，网页使用的图片随 index.md 放在文章目录里并用相对路径引用](article-media.svg)](article-media.svg)

现在我的习惯是把配图和文章放在一起。比如这张图就叫 `article-media.svg`，和 `index.md` 在同一个目录。换电脑时把整个目录一起带走，预览一遍就知道有没有漏文件。原图、能接着编辑的图纸和出处，我还会另外备份。

现在写教程，我还会多写一句，交代哪根线接哪个口，或者保存后应该看到什么结果。下回哪怕只剩文字，也能对着设备一步步核对。

## 定时任务、文件中转和博客

我还试过青龙面板一类的定时工具。吸引我的地方一开始是签到、话费和流量提醒，后来发现日常最需要的还是备份和文件中转。博客挂一份经常要翻的资料，换台电脑就能接着看。

## Cloudflare 和网络服务

负载均衡和反向代理我试过 nginxWebUI，在线编程用 JupyterLab，轻量监控用 Beszel，DNS 管理看过 AdGuard。用 Cloudflare 时，我关注的是 DNS、静态资源托管、DDoS 防护、WAF 和无服务器函数，也收藏了 [awesome-cloudflare](https://github.com/zhuima/awesome-cloudflare)。

## AI 接口和共享测试平台

[![旧版 One API 示意图，用户连到中间的网关，右边按接口类型分出了四条线](api-routing.png)](api-routing.png)

*旧稿中的请求分发示意。 [旧稿原图](https://s3.bmp.ovh/imgs/2024/05/15/5910f8ca70c6e6d4.jpg)*

我把这张图从左往右读。左边是自己写的应用，中间负责统一接口，右边才是不同服务。除了兼容请求格式，我还想把费用分开记，知道哪个项目用了多少、什么时候应该停用一把旧密钥。截图里保留服务名称和调用关系就够了。

旧文还夹着一页多人在线测试平台的记录。共享终端确实省了每个人都装一套环境的麻烦，不过训练环境、日常账号和真实业务资料得分开。谁能开会话，记录存多久，活动结束谁来清理，这几件事比界面长什么样更值得记。

## 软路由的妙用

软路由的搭建我参考过 [Vedio Talk](https://www.vediotalk.com/)。路由管理用爱快，插件用 LEDE，家庭服务器上还可以用 KVM。我当时也折腾过基于 OneDrive 的个人网盘。家里宽带的地址会变化，所以还记了 DDNS 和 [WayHome](https://github.com/zhangtory/WayHome)。


[![软路由旧菜单的三个局部，分别写着 AdGuard Home、动态 DNS 和磁盘监控。](router-menu.png)](router-menu.png)

*从当年的插件菜单截了三行，并排放在一起。*

这三项当初都在同一个很长的菜单里。想看域名解析，就去找 AdGuard Home。家里换了公网地址，翻动态 DNS。共享目录忽然写不进去，再去看磁盘监控。把要解决的问题写在旁边，换了主题也不怕菜单位置变了。

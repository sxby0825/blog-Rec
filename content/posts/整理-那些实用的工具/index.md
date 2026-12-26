---
title: "我常用的软件、网页和手机应用（已停更）"
date: 2021-03-06T22:03:00+08:00
draft: false
description: "把几代电脑和手机里的下载器、浏览器插件、开发工具、书签、Sublime Text 快捷键与 uTools 插件放在一起。"
author: Believe firmly
tags:
  - 实用技术
  - 工具
categories: []
---

这份清单已经停更了，留下的是我当时用过或想试的软件，以及那时的版本和感受。找名字时可以直接翻[电脑工具](#电脑上常备的工具)、[网页书签](#我常翻的网页)和[手机应用](#手机里的旧清单)。文末另有 [Sublime Text 3 快捷键](#sublime-text-3-快捷键)和 [uTools 插件](#按用途查找-utools-插件)。

<!--more-->

## 从下载器到蓝牙控制台

最早我只想写百度网盘、花刺代理和 IDM。网盘里堆着压缩包，浏览器还在下几个大文件，想找上次用的那个软件，得把下载目录翻个遍。干脆把用过的、想试的都记在一篇里，慢慢就攒成了这个大杂烩。

IDM 给我的第一印象是多线程下载很快，后来 Motrix 和迅雷精简版也进了清单。碰到蓝牙耳机和电脑配对的事，我会想起 BlueSoleil 那个集中管理设备的界面。名字不一定记得准，记住它当时解决了哪件麻烦事，下次才好找。

## 电脑上常备的工具

| 用途 | 我的选择 |
| --- | --- |
| 系统状态和磁盘占用 | TrafficMonitor 看温度，SpaceSniffer 看文件占用，Wise Care 365 做清理 |
| 软件维护 | IObit Uninstaller Portable 卸载程序，R-Studio 恢复数据，File_Analysis 2.8 观察软件行为 |
| 下载和共享 | IDM、Motrix、迅雷精简版，局域网共享用 okshare |
| 文件搜索 | Listary，配上 uTools 和 Quicker 用起来很顺手 |
| 文档和翻译 | PDFelement 编辑 PDF，TTime 和有道做 OCR 翻译，DragKing 选中文字就能复制 |
| 开发 | Navicat 管理数据库，GitHub 桌面客户端管理仓库，xJavaFxTool 提供常用 Web 工具 |
| 影音和录屏 | PotPlayer 64、ZY Player，录 GIF 用 LICEcap，录屏用 Bandicam |
| 桌面操作 | MouseInc 鼠标手势、护眼工具和 Windows 10 的全屏开始菜单 |

### 网络和设备

- **蓝牙。** 设备多的时候，我用 BlueSoleil 管理连接，也用过 nRF Connect 调试蓝牙。
- **流量和域名解析。** 控制网络流量用过 NetLimiter，管理 DNS 时研究过 DNSCrypt 和 AdGuard Home。
- **系统防护。** 我用过火绒 5.0，配合自己设置的规则。

遇到软件只认 HTTP 代理、手里却只有 SOCKS5 的情况，我试过 Polipo。Windows 上还用过 CCProxy 8.0。

设备定位和单片机开发另有用途。前者我记下的是服务端工具 Traccar，后者用的是 Arduino。

当时我也收集了 Sandboxie 和轻量虚拟系统，方便在隔离环境里试软件。VirtualHardwares 用来临时模拟硬件信息，重启后就能恢复。

### 沙盘里改了什么

[![旧图把浏览器等程序、沙盘和磁盘里的文件分成三组，用黄色边框标出隔离区域](sandbox.jpg)](sandbox.jpg)

*当时收藏的 Sandboxie 示意图。 [旧稿原图](https://pic1.zhimg.com/80/8903aa937e2344060fa77579e8a2019c_hd.jpg)*

我喜欢这张图的画法。左边是几个程序，右边的蓝格子代表系统、程序和文档，红格子代表新写入的内容。先看上排，红格子分散在两处。再看下排，红格子都集中到了黄色边框里。

试软件时，我通常得回答两个问题。设置写到哪里去了？关掉程序以后，刚导出的文件还找得到吗？退出前得分清哪些文件要留下，哪些临时改动可以一起清掉。

### 代理、带宽和 DNS

旧清单里，Polipo 和 CCProxy 放在一组，DNSCrypt 与 AdGuard Home 放在另一组。前一组是因为软件能用的代理类型不同，后一组是我在折腾域名解析。把两类设置全记成“连不上网”，下次换电脑肯定要再排查一遍。

我还抄了一行换算。`1 Byte = 8 bit`，所以同样一段时间里，`128 MB` 的数据量对应 `1024 Mbit`。看下载器时先看清大写的 B 和小写的 b，再看双方是不是都按每秒来算，才好跟服务商写的带宽比较。

我当时把加速服务、KCPTUN、BBR 和锐速放在同一页，有的要两端配合，有的只涉及一边。没有线路、时间和测试文件的信息，那几张速度图就只能当一次使用记录。

### 火绒、浏览器和日常调试

火绒 5.0 那一栏，我当时特别标了自定义策略。火绒剑用来看本地文件和连接变化，dnSpy 用来读自己要查的 DLL，x64dbg 与 OD 则放在进程调试那一组。试一款新工具时，先记它平常会碰哪些文件和网络服务，卸载以后就有了对照。

浏览器里留过广告过滤、Ghostery、计时掌控者、文库阅读和 CSDN、豆瓣的页面增强插件。Telegram、网盘助手和几个临时网络服务也曾经挤在一起。现在我会把账号同步和浏览器权限单独核一遍，尤其是能读取所有页面内容的扩展。

### 从表格切换到关系图

我还留了一张 Maltego 的旧界面。图里只有几条线，同一条目分出的几支一眼就看明白了。整理软件清单时，我更喜欢表格，按用途找名字很快。要说明好几项资料为什么会放在一起，连线就比多加一列备注直观。

[![Maltego 的关系图局部，顶端的条目按连线分成几支，名称和联系方式已遮挡](tool-graph.png)](tool-graph.png)

## 我常翻的网页

- **导航和搜索**　[搜索主页](https://www.ujuji.com/#/)、[网址导航](https://heji.ru/)、[查看网站历史页面](http://www.wayback.com/)、[隐私搜索](https://mijisou.com/)、[找相似网站](https://www.similarsites.com/)、[飞猪盘搜索](https://www.feizhupan.com/)
- **开发和系统**　[组网科技](https://www.vediotalk.com/)、[软件资源](https://www.dr-farfar.com/)、[Poe](http://poe.com/)、[程序员工具箱](https://tool.lu)、[在线开发环境](https://accounts.goorm.io/)、[文件分析](http://www.virscan.org/language/zh-cn/)、[浏览器插件](https://chrome.zzzmh.cn/#ext)
- **图文和影音**　[稿件素材](https://www.gaoding.com/templates)、[在线影音剪辑](https://mp3cut.net/cn/)、[GIF 转换](https://www.aconvert.com/)、[在线图片编辑](http://www.uupoop.com/)、[图片上色](https://paintschainer.preferred.tech/index_zh.html)
- **日常查询**　[不死鸟分享站](https://iao.su/)、[动漫资料](https://www.agefans.tv/)、[淘宝](https://ai.taobao.com/)、[全历史](https://www.allhistory.com/)、[虫洞传文件](https://wormhole.app/)、[药品数据库](https://druginfo.nlm.nih.gov/drugportal/name/Aripiprazole)

### 没有归进导航页的书签

| 当时记下的事 | 留下的入口 |
| --- | --- |
| 翻安全文章、查一条公开通告 | [FreeBuf](https://www.freebuf.com/)、[国家信息安全漏洞库](http://www.cnnvd.org.cn/) |
| 找以前存过的文件 | [大力盘](https://www.dalipan.com/)，和上面的飞猪盘放在同一类 |
| 给文档换格式或做一张印章样图 | [PDFdo](http://www.pdfdo.com/)、[图章样式](http://www.makepic.net/Tool/Signet.html) |
| 核对美国电话区号 | [按州排列的区号表](https://www.allareacodes.com/area_code_listings_by_state.htm) |

这些地址是停更前留下的书签。做文件转换时，我会把能公开的练习材料和正式合同、证件照片分开。

另外几页记的是临时邮箱和国内外短信平台，其中一份国外清单还抄了两遍。临时收件箱换了人，注册时那个能收到消息的地址，日后未必还能拿来找回账号。长期要用的服务，我会用自己能一直管理的邮箱和手机。

### 网页整理、局域网和随身设备

蓝天采集器是我整理网页时记的，和站长工具、网页历史版本放在一起。后来我发现，只留一条网址，一旦换站或者原作者删掉图片，收藏夹里就只剩一个标题。对自己有权保存的资料，我会把正文、作者、出处和配图放在同一个目录。

宿舍或办公室突然变卡时，我以前第一反应是有人占满带宽。现在我先把同步盘、下载队列和本机连接看一遍，再找网络管理员核对出口。Acunetix 那一页、各类字典、远程管理工具和测试报告都属于另一类资料，要写清适用环境与授权范围。

做蓝牙小实验时，我记了 nRF Connect。想折腾遥控车、报警器，就去翻 ESP8266 和 Arduino 那一栏。另有一组是 Traccar、局域网共享 okshare、移动硬盘启动和 Windows To Go。共享和定位都要先说清楚谁可以看、什么时候结束。

## 手机里的旧清单

[![手机应用清单里，摩拜单车右边是“更新”，三国杀右边是“打开”，下方还有一行怀念游戏的备注](phone-list.png)](phone-list.png)

*从当时保存的手机长截图里截出两行。*

最让我怀念的反倒是《三国杀》下面那行字。当时坏坏猫搜索、开发者助手、看准、酷安、摩拜单车和游戏都装在同一部手机里。现在再看“更新”和“打开”这两个绿色按钮，还能想起这份清单原来是用来装回手机软件的。

手机上我还记过后台相机、设备设置和系统备份。换机时先想清楚需要恢复的是应用、资料还是某项权限，省得把相机、麦克风和位置权限跟着旧配置一起全开了。

## 日常软件和实验工具补记

- 桌面清理之外，旧稿记作 `lirs` 的护眼工具、全屏开始菜单、鼠标手势这几样影响的是每天坐在电脑前的手感。
- 看本地视频用 PotPlayer，录几秒操作用 LICEcap，长一点的演示再交给 Bandicam。旧清单还记着 M3U8 播放列表工具。
- Universal Radio Hacker、轻量虚拟系统、Arduino、OpenSpeedy 和 CE 当时都放在实验工具里。无线电记录、虚拟机镜像和自己写的测试程序，我会分开存。
- AI0*0、Cherry Studio 和 LobeChat 是后来补进来的大模型客户端。服务配置和聊天记录最好各自备份，截图里别把自己的访问凭据也带上。

## Sublime Text 3 快捷键

在项目里找文件、跳到某一行，或是一次改好几处相同的词，我最常翻这张表。下面记的是当时在 Windows 和 Ubuntu 下用的键位，不同版本和个人设置可能有差别。

| 快捷键 | 我常用的操作 |
| --- | --- |
| `Ctrl+Shift+P` | 打开命令面板 |
| `Ctrl+P` | 搜索项目中的文件 |
| `Ctrl+G` | 跳到指定行 |
| `Ctrl+W` | 关闭当前文件 |
| `Ctrl+Shift+W` | 关闭所有已打开的文件 |
| `Ctrl+Shift+V` | 粘贴并调整格式 |
| `Ctrl+D` | 选中一个词，重复按可继续选中下一处相同的词 |
| `Ctrl+L` | 选中当前行，重复按可继续向下选行 |
| `Ctrl+Shift+L` | 将选区拆分到多行 |
| `Ctrl+Shift+Enter` | 在当前行上方插入新行 |
| `Ctrl+F` | 查找内容 |
| `Ctrl+Shift+F` | 在多个文件中查找 |
| `Ctrl+H` | 替换内容 |
| `Ctrl+R` | 跳到指定方法或符号 |
| `Ctrl+N` | 新建文件 |
| `Ctrl+K+B` | 显示或隐藏侧栏 |
| `Ctrl+/` | 注释当前行 |
| `Alt+Shift+数字` | 分屏显示 |
| `Alt+数字` | 切换到对应编号的文件 |
| `Ctrl+Shift+上下键` | 向上或向下移动所选行 |

## 按用途查找 uTools 插件

- **图片和 PDF**　图片转 PDF、图片压缩、ImgURL 图床、PDF 转换器、OCR 文字识别。
- **浏览和搜索**　浏览器历史记录搜索、书签搜索、网页快开。
- **日常查询**　CPU、显卡和硬盘天梯图，汇率换算、地图工具集、计算稿纸、人民币大写转换。
- **翻译**　“翻译”和“易翻翻译”两款插件。
- **编程**　程序员手册、Ctool、超级连点器、文本代码对比、随机测试数据生成。
- **随手用的小功能**　超级粘贴、备忘快贴、悬浮窗口和 FileShare 文件共享。

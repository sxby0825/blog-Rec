---
title: "企业网管笔记"
date: 2020-03-12T09:28:00+08:00
draft: false
author: Believe firmly
tags:
  - web技术
  - 笔记
categories: []
---

实习时，我负责一个近 300 人办公区的电脑和网络维护。同事一句“又上不了网了”，可能只说一台电脑，也可能是整间办公室都断了网。我得先弄清影响范围，再决定从哪儿查起。

<!--more-->

当时的接线和网段规划放在前面。遇到具体问题，也可以直接翻到这几处。

- 网络时通时断，先看[局域网故障排查](#局域网故障排查)，再看怎样[回查网络故障](#回查网络故障)。
- 一台电脑启动不了，查[系统修复](#系统修复)和[引导修复](#引导修复和活动分区)。一批电脑要装系统，查[批量部署](#用-gho-和-pxe-批量部署)。
- 接手一台交换机，按厂商对照[基本操作](#基本操作)、[端口与 VLAN](#交换机端口和-vlan)、[路由和访问控制](#路由和访问控制)。

## 当时的办公网络

办公室有三条百兆光纤，爱快做主路由，LEDE 跑在虚拟机里做二级转发。往下接的是可管理的千兆交换机，分支用 H3C 和 TP 的二层交换机。无线部分有 AP 和无线控制器，录像用海康的设备。

[![办公网络简图，三条光纤接爱快，下面两条 LAN 分别接有线交换机和无线接入设备](office-lan.svg)](office-lan.svg)

图里是有线和无线两条接入线路。办公室断网时，我通常先问同事，同一间屋里插网线的电脑和连 Wi-Fi 的手机，哪个还能上网？只要有一边正常，就能沿着出问题的那条线往上查。

当时选工具得先看预算。管理网络配置这方面，我看过 [netsim-studio](https://github.com/myxiaoshen/netsim-studio/tree/xs)，电脑上常备 IPop、Wireshark、easytshrk、EasyTier 和 NetworkManager。这里也留一份[爱快文档](https://www.ikuai8.com/zhic/ymgn/lyym.html)。

### 快速搭建内网的设备清单

这是当时为快速搭网记的设备清单。现场到底要多少接入口、留多少上联，还得看具体布线。

| 用途 | 当时记下的型号和配置 |
| --- | --- |
| 布线 | 六类网线约 8 根，另备若干超五类网线 |
| 接入交换机 | H3-S1224、H3-S1024、fast24 |
| 软路由 | i3-4160，3.60 GHz，3793 MB 内存，网卡按现场情况选 |
| 分流交换机 | SG1016DT |
| 核心交换机 | s1820ec，当时主要用二层功能 |
| 网管交换机 | 水星（MERCURY）SG116D Pro，16 口全千兆 |
| 无线接入 | 小规模用 TP-AC100，大一些的场地看小贝 |

选企业网络设备时，我觉得 H3C 的价格比较合适，配置也容易上手。华为和思科的设备我也接触过。思科用起来不错，选型时还得一起考虑价格和配置难度。

## 网络术语在现场怎么用

### 地址、路由和网段

- 看**地址**时，要结合它出现的位置来理解。服务监听地址写成 `0.0.0.0`，通常表示监听本机所有 IPv4 接口。`255.255.255.255` 用作目标地址时表示本地广播。
- 设置**静态路由**时，我先确定走哪个 LAN 口，外网则选 WAN 口。再写二级路由下的目标地址和子网，最后把二级路由的 IP 填为下一跳。当时做网段直通时填的是 `0.0.0.0`。路由器按路由表选择转发路径。

  这里没写清“直通”时填的是哪个字段，不能把这个值和上一条的监听地址混为一谈。
- 用 **VLAN** 按部门划分逻辑网段，便于管理，也能缩小网络异常的影响范围。小公司有时用带 VLAN 隔离功能的二层交换机就够了。
- 我把 **VPN** 的连接方式记成端到端、站到端和站到站。接触过的协议有 L2TP、OpenVPN 和 IPSec VPN。有些软路由同时提供客户端和服务端，适合异地办公。
- 接入广域网时，**NAT**（网络地址转换）可以让内网主机使用外部地址访问互联网，也能缓解地址不足的问题。
- 主机在局域网里广播 **ARP** 请求，根据目标 IP 查询物理地址。收到应答后，主机会把这组对应关系暂存在本机的 ARP 缓存里。

### 端口汇聚和镜像

要把几条物理链路合起来用，考虑的是**端口汇聚**。它把多个物理端口组合成一条逻辑链路，主要用于增加带宽和提供备份。

只想观察某些端口的流量时，用的是**端口镜像**。它把数据包复制到指定端口，方便监控和排障。

### 爱快和 LEDE 的三种搭法

这三种接法里，我都用主路由提供 DHCP 服务。LEDE 的网络配置路径在旧笔记里记作 `etc/config/network`。

1. 用爱快内置的虚拟机运行 LEDE。
2. 部署双软路由。当时记录的连接顺序是终端 → LEDE → 爱快 → PVE。
3. 分别装在两台物理机上，两端用 LAN 口连接，爱快做主路由，LEDE 做旁路由。

第二种保留的是当时记的连接顺序，没画出虚拟机和宿主机的关系，不能据此判断每一跳的实际接线。

### 挑硬件时我会看什么

- 核心交换机看背板带宽、吞吐量和端口扩展能力。只需要二层管理时，可以选带 Web 界面的型号。
- 流量大、端口多的机房可以考虑交换机堆叠，便于统一管理。
- 服务器对外提供服务，又需要保留日志时，可以考虑带硬盘插槽的防火墙。
- 有打印管控需求时用打印控制器。局域网里业务多时，可以通过虚拟化平台集中管理。

### 网络组件与应用场景

刚接手网络时，我习惯按层次背设备和协议。真到现场，先弄清哪两台设备在通信、哪一步出了问题，反而容易查。下面从电脑到网关，再到传输、应用和网络边界，最后一张表按要查的问题列工具。层级沿用当时的 OSI 记法。

#### 从电脑到网关

| 组件或协议 | 主要作用 | 常见层级和相关技术 |
| --- | --- | --- |
| 网卡（NIC） | 让电脑接入有线或无线网络，收发数据帧 | 第 1、2 层，Ethernet、Wi-Fi、MAC 地址 |
| 集线器（Hub） | 把一个端口收到的信号复制到其他端口 | 第 1 层，物理信号 |
| 二层交换机（Switch） | 在局域网内根据 MAC 地址转发数据帧 | 第 2 层，Ethernet、VLAN |
| 无线接入点（AP） | 将无线终端接入局域网 | 第 1、2 层，802.11 和 Ethernet |
| 路由器（Router） | 按路由表在不同网络之间转发数据包 | 第 3 层，IPv4、IPv6、OSPF、BGP、RIP |
| IP | 规定网络地址和数据包的格式 | 第 3 层，IPv4 和 IPv6 |
| ICMP | 传递差错信息，辅助诊断网络问题 | 第 3 层，常见于 ping 和路由跟踪 |

#### 传输和基础服务

| 协议或服务 | 在网络里做什么 |
| --- | --- |
| TCP | 在传输层提供可靠、有序的字节流 |
| UDP | 在传输层发送数据报，协议自身不保证送达 |
| QUIC | 在 UDP 之上实现传输功能 |
| DNS | 提供域名解析等服务 |
| DHCP | 给终端分配 IP 地址等网络参数 |
| NTP | 帮助设备同步时间 |

#### 应用和数据服务

| 组件 | 主要作用 | 当时接触的协议或工具 |
| --- | --- | --- |
| Web 服务器 | 接收网站请求并返回内容 | Nginx、Apache，HTTP 和 HTTPS |
| 内容分发网络（CDN） | 让用户从合适的节点获取内容 | HTTP、HTTPS、DNS 解析 |
| 对等网络（P2P） | 节点之间直接共享资源 | BitTorrent、eDonkey |
| 数据库服务器 | 保存和查询业务数据 | SQL*Net、TDS，视数据库而定 |
| 邮件服务器 | 发送和接收邮件 | SMTP 发信，POP3 或 IMAP 收信 |
| API | 让不同程序交换数据 | REST 常用 HTTP，gRPC 常用 HTTP/2 |
| WebSocket | 保持连接，让双方实时收发消息 | WebSocket |

#### 网络边界和代理

| 组件 | 处理什么问题 | 相关协议或技术 |
| --- | --- | --- |
| 防火墙（Firewall） | 按规则放行或拦截流量 | 第 3、4 层的 IP、TCP、UDP 过滤，以及第 7 层的 HTTP 过滤 |
| NAT 网关 | 转换网络地址，必要时也转换端口 | 第 3、4 层，NAT |
| 正向代理（Forward Proxy） | 代表客户端向外发起请求 | HTTP、HTTPS、SOCKS5 |
| 反向代理（Reverse Proxy） | 代表后端服务器接收请求，再向后转发 | HTTP、HTTPS |
| 负载均衡器（Load Balancer） | 把流量分配给多台服务器 | 第 4 层的 TCP、UDP，或第 7 层的 HTTP、HTTPS |
| VPN 网关 | 为远程接入或异地组网提供隧道 | IPsec、SSL/TLS、OpenVPN |
| API 网关 | 为多个服务提供统一的请求入口 | HTTP、HTTPS、REST、gRPC |

#### 排查时常用的工具

| 想查什么 | 我会用的工具 |
| --- | --- |
| 数据帧和各层协议字段 | Wireshark |
| 对端能否响应 ICMP 回显请求 | ping |
| 数据包经过哪些路由节点 | traceroute 或 tracert，常涉及 ICMP 和 UDP |
| 域名解析结果 | nslookup 或 dig |
| HTTP 和 HTTPS 请求及响应 | curl 或 Postman |
| 本机的网络连接和套接字状态 | netstat 或 ss |

## 规划局域网

在这套网络里，路由器负责连接内外网、划分 VLAN，路由和防火墙规则也配在上面。交换机上联路由器，下联终端。确定子网掩码后，我用站长工具或者 NetworkManager 算出可用地址范围，再从中划出 DHCP 地址池。

我当时把有线和无线分给两条 LAN 线路，空闲的 LAN 口也可以做扩展绑定。WAN 口则根据带宽需求增加拨号线路，剩余端口可以考虑划分 VLAN 或做链路聚合。

### 财务等需要稳定网络的区域

财务转账时尤其怕网络波动。我考虑过三种做法，先要弄清担心的是哪一段。

| 现场需求 | 当时考虑的办法 |
| --- | --- |
| 外网线路独立 | 单独接一条宽带 |
| 内网流量隔离 | 在主路由或三层交换机上划分独立 VLAN |
| 减少其他业务挤占带宽 | 用可管理的交换机分配带宽 |

监控方面，我用过海康录像设备和 PoE 一体机，设备多时再加 PoE 交换机。不方便铺设 PoE 的地方，当时还记过继电器和 15 V 供电方案，具体接法没有写下。大屏显示则根据场景选 HDMI 切换器、分配器或画面分割器。

### 员工终端管理

我在微软代理商工作时学过域管理。它和 Windows 的集成很好，但在我们当时的环境里维护起来并不轻松。下面几份资料帮我理清了域控的工作原理。

- [创建 AD 域管理名单](https://zhuanlan.zhihu.com/p/157879429)
- [域管理教程](https://zhuanlan.zhihu.com/p/162161338)
- [限制软件安装](https://blog.csdn.net/lhfeng/article/details/4307432)
- [推送安装包](https://www.cnblogs.com/AlexanderYao/p/4513548.html)

后来我也看过 IP-guard、iMonitor、威眼和[神目监控](https://pan.xlmy.net/%E5%B8%B8%E7%94%A8%E8%BD%AF%E4%BB%B6/%E7%BB%B4%E6%8A%A4%E5%B7%A5%E5%85%B7/)。只做巡检、病毒防护、软件和启动项管理时，我会考虑 360 企业版或火绒企业版。

### 按业务规模管理机器

- 业务量大时，可以用 VMware vCenter 或 Kubernetes 做集群管理。刚接触集群时，我觉得前者更容易上手。
- 业务少或主要管理物联网设备时，我会在软路由上做 ARP 绑定并写清备注。多条宽带叠加的环境，还要核对 WAN 分流和对应的端口映射。
- 走 DevOps 流程时，可以用 [Jpom](https://gitee.com/dromara/Jpom) 统一管理 Linux 服务器和容器打包。

### 路由器和二层交换机各管哪一段

在这间办公室里，爱快负责路由，接入交换机负责二层转发。从一台电脑出发，先访问同一 VLAN、同一网段内的另一台电脑，再访问外网，就能看出两者的分工。

| 对照项 | 路由器 | 二层交换机 |
| --- | --- | --- |
| 连接范围 | 连接不同网段，承担内外网之间的转发 | 把同一局域网里的电脑、打印机等设备接在一起 |
| 转发依据 | 查看目的 IP 地址，查路由表决定下一跳 | 查看目的 MAC 地址，结合所在 VLAN 和 MAC 地址表转发数据帧 |
| 地址分配与转换 | 在这套网络中，主路由提供 DHCP 服务，内网主机可通过 NAT 共用公网地址 | 终端各自保留内网地址，增加接入口不会给每台电脑分配一个公网地址 |
| 管理和防护 | 在爱快上配置防火墙和转发规则 | 用 VLAN 划分接入范围，具体功能取决于型号 |
| 性能和选型 | 看外网带宽、转发能力和要启用的功能 | 看端口数量、速率、上联带宽和背板带宽 |

同一网段内的传输和访问外网走的路径不同。遇到网速慢，我会先确认慢的是哪一段。采购时也得按端口和功能比较，单凭设备名称很难判断哪台更快、哪台更贵。

### 企业宽带接入方式

这几种接入方式是我早期做方案时收集的。回头看，值得比较的是现场能用什么线路、要传多远，以及有多少人共用带宽。

| 接入方式 | 当时考虑的场景 | 优点和限制 |
| --- | --- | --- |
| ADSL | 家庭和中小企业 | 接线简单，投入较小，覆盖面较广。线路质量会影响使用体验 |
| VDSL | 酒店、中小企业办公和 IP 电话 | 短距离接入速率较高，距离和配线质量对速率影响较大，还要核对设备兼容性 |
| HomePNA | 利用家庭电话线组网 | 施工简单，方便共享上网。传输距离有限，长距离接入另需考虑 ADSL、VDSL 等方案 |
| MMDS | 中小企业、集团和城市个人用户 | 当时看重的是成本较低。多人共用同一无线信道时，每个人能分到的带宽有限 |

## Windows 常用命令

这组速记开头是名称解析、路由和端口，中间混有系统维护，末尾几行是域管理。括号里的话是旁注。跳数只能作当时的经验参考，单靠它不能判断快慢或通断。

还有几处要分开看。ARP 缓存和路由表是两份记录，结束进程那行把映像名称选项和进程号混写了，端口转发也有参数断开的地方。这里还夹着重置和域角色变更操作，不能整段照抄。

```cmd
nslookup -qt=txt ip dns（查询服务器的dns响应,-qt或者-type查看解析值）
CHCP 65001 #切换编码防止乱码
tracert  （检查路由情况一般10个以内为正常，10-15为较慢，30以上算作无法访问）
netstat -anoq | findstr pid（配合任务管理器分析本地软件流量动向带管道符可以筛选）-r是查看路由表
route -p add 192.168.1.0 mask 255.255.255.0 192.168.192.10（add添加一条静态路由指向 delete 是删除）
takeown /f 文件夹名称 /r （打开权限）
msconfig（查看系统配置）
systeminfo （查看系统信息）
netsh winsock reset （重置网卡）
sfc/scannow （修复系统）
arp (-a查看路由表，-d删除路由表缓存)
tracert server(查看ip跃点，到改ip经过了那些路由ip)
taskkill /F /IM PID /T (强制关闭进程树)
telnet server port （测试服务端口连通性）
netsh interface portproxy add v4tov4 listenport=80 listen address=192.168.154.129 connectport=9999 connectaddress=192.168.154.129 （把192的80端口转发到192的9999端口）
netsh interface portproxy show all  （显示系统中的转发规则列表）
netsh interface portproxy reset （清除所有当前的端口转发规则）
ping 192.168.*.255 然后使用arp -a （查看活跃的ip地址）
netdom query fsmo ##查询当前连的ad域
repadmin /replsum  #查看ad域整体状态
repadmin /syncall /APed ##同步到域
Move-ADDirectoryServerOperationMasterRole -Identity "DC-W2K16" -OperationMasterRole 0,1,2,3,4  ##域控转移 -force是强制
```

### 系统修复

系统损坏较轻时，我先试下面这组命令。

```bash
sfc /SCANNOW   ##扫描系统文件到日志文件
Dism /Online /Cleanup-Image /ScanHealth    #扫描全部系统文件和系统映像文件是否与官方版本一致
Dism /Online /Cleanup-Image /CheckHealth   #检查损害文件
DISM /Online /Cleanup-image /RestoreHealth  #联机下载并修复已损坏的系统文件

```

需要本地镜像时，先准备和当前系统版本匹配的镜像，把 `sources` 目录下的 `install.wim` 复制到 C 盘根目录。再建一个 `REP` 文件夹作为挂载目录，位置可以按需调整。

下例中的索引是 1。这里只留下挂载和卸载的命令，中间如何使用挂载的文件修复系统没有展开。

```bash
ATTRIB C:\install.wim -R & DISM.exe /Mount-Image /ImageFile:C:\install.wim /Index:1 /MountDir:C:\REP
```

修复后卸载镜像。以后再遇到问题，可以先试前一组修复命令。

```bash
DISM.exe /Unmount-Image /MountDir:C:\REP /Discard

```

### 离线修复

挂载 ISO 后，我会从输出中找到与系统版本对应的映像索引。当时用的 Windows 10 专业版，在那份镜像里可能对应 `Index: 6`。

```
DISM /Get-WimInfo /WimFile:X:\sources\install.wim
```

这里说的“离线”指修复文件取自本地镜像。下面仍在运行中的系统或安全模式下操作，用的是上一段举例的索引，不能套到每份镜像上。

```
DISM /Online /Cleanup-Image /RestoreHealth /Source:X:\sources\install.wim:6 /LimitAccess
```

涉及驱动时，我习惯在升级或重装前用 Dism++ 备份驱动，或者先创建还原点。

## 电脑重装与维护

### 镜像和启动盘

我常查的镜像来源有 [423 精简镜像](https://www.423down.com/win10)、[MSDN 的 ISO 镜像](https://msdn.itellyou.cn/)和[第三方 GHO 镜像](http://www.aichunjing.com/)。PE 用过微 PE、优启通、Edgeless PE、USBOS、FirPE 和 USM。

老电脑有时认不出硬盘，我会试试 2003 PE。服务器装得多时，我偏向 [USBOS](http://www.aichunjing.com/soft/960.html)，里面有不少阵列卡驱动。常用软件可以用 IT 天空的软件安装助理来装，也可以自己封装 GHO，前提是符合公司的正版化要求。

直接安装 Windows 时，我用过软碟通，也用 Ventoy 把多个 ISO 放在同一块 U 盘上。卡在 Windows 启动画面时，我试过先拔掉外设，进系统再插回去，也试过重置 BIOS。如果 BIOS 设置保存不住，我会检查电池。

### 防止软件意外退出

这份旧记录只对应当时的一个应用，涉及系统注册表。排查软件退出原因时，别把这段设置当作通用修复办法。

```bash
Windows Registry Editor Version 5.00

[HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Image File Execution Options\RayLink.exe]
"GlobalFlag"=dword:00000200

[HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion\SilentProcessExit\RayLink.exe]
"MonitorProcess"="RayLink.exe"
"ReportingMode"=dword:00000001
```

### 用 WinBit 在局域网内装机

没带 U 盘时，PXE 网络启动很方便。我会提前提醒同事备份重要资料。公司常用的软件和文件已经封装在专用的 GHO 镜像里，装机时用这份镜像，就省去了逐台安装软件的时间。

### 引导修复和活动分区

这里把当时用过的两种办法记在一起。活动分区那段对应 MBR 的场景，后面两条例子则分别标了 BIOS 和 UEFI。PE 里看到的盘符要按实际分区辨认。

1. 我在 PE 里用 DiskGenius 选中主硬盘，重建主引导记录（MBR）。能借助 U 盘进入系统后，再到磁盘管理里设置 C 盘为活动分区。
2. 也用过 PE 的引导修复工具和 Dism++ x86。下面是当时记下的微软修复命令。

```cmd
bcdboot 启动分区 /s 系统分区 /f 启动类型 /l 显示语言如果要修复如下MBR系统 
bcdboot C:\Windows /s E: /f BIOS /l zh-CN   ##MBR
bcdboot C:\Windows /s F: /f UEFI /l zh-CN   ##GPT
```

### 系统和驱动工具

- 系统维护用过 Wise Care、微软常用运行库、WPS 快速重装和 360 管家提取版。遇到资源管理器异常时，我会用 `taskkill` 重启 Explorer。
- 防护方面，我用过 360，也试过火绒 5.0 配合自定义规则。遇到本机断网，还用过 360 急救箱和火绒断网修复。
- 磁盘管理和数据恢复用 DiskGenius。驱动方面用过 360 驱动和驱动总裁，我更习惯后者。
- 外出维护时，我会带 USB 宝盒、两套精明鼠寻线仪、宝工网线钳、绿联外设、MLC 的 USB 3.0 U 盘、超五类和六类网线、尼龙扎带、清洁套装及 K18 信号检测仪。

### Windows 服务器维护

当时为处理 IIS 的内存占用问题，我把重启时间定在凌晨四点，用的命令是 `at 04:00 /every:M,T,W,Th,F,S,Su cmd /c shutdown -r -t 60`。

这条记录针对整台服务器，和单独重启 IIS 的影响范围不同。

需要同时做本地和云端备份时，我试过 Iperius Backup，用过它的 FTP 传输和定时备份功能。我还考虑过用 Veritas Backup Exec 保护重要业务，Windows Server 自带的备份工具也是一个选择。

### 电脑硬件维修记录

碰上开不了机、内存容量不对这类问题，我会先记下自检停在哪一步，再从下面几方面排查。

- **观察。** 断电后，我先看各个部件有没有插好，再检查电容和电阻的引脚、板上的铜箔，以及有没有烧焦或开裂的痕迹。
- **清洁。** 主板积灰、板卡金手指氧化，都可能影响接触。以前我用过毛刷清理积灰，也记过用橡皮擦清理金手指的办法。
- **替换。** 比如开机自检报内存错误，或者识别出来的容量不对，我会用确认正常的同类部件做对照，看看故障是否跟着部件走。
- **检测。** 我用过 BIOS 自检和主板诊断卡定位主板故障。磁盘坏道另行检查。
- **复位。** 以前我还记过给主板 CMOS 放电的做法。不同主板的复位方式有差异，要对照对应型号的说明书。

[![红色 TL460s Plus 排错卡，周围的圆形插图分别标注电源、CPU、主板、内存、硬盘和显卡。](card-labels.jpg)](card-labels.jpg)

*旧资料里的排错卡示意，图中的标注对应不同硬件。 [旧稿原图](https://img.alicdn.com/imgextra/i4/68727132/TB2_Y8jaV55V1Bjy0FnXXc5XFXa_!!68727132.jpg)*

我会把主板和排错卡的型号一起抄在维修单上。这张卡的两位数码管在右下角，上方是指示灯。图里围了一圈配件，适合拿来认位置。哪一项真正有问题，还要对照对应主板的自检说明和换件前后的现象。

### Windows 激活记录

当时记下的工具有 [HEU KMS 系列](https://github.com/zbezj/HEU_KMS_Activator) 和 [云萌](https://cmwtat.cloudmoe.com/cn.html)。下面是我用过的许可管理命令，混有占位符、重复行和外部脚本。企业设备的许可和版本变更要遵守公司的正版化要求。

```bash
slmgr.vbs -upk
slmgr.vbs -ipk xxxxx
slmgr.vbs -ipk xxxxx
slmgr.vbs -ato  -dti电话  ##通过kms密钥可以升级https://kms.coder.date/
slmgr /dlv #查看激活剩余次数
wmic path softwarelicensingservice get OA3xOriginalProductKey  #密钥提取
dism /online /get-targeteditions ##查看可以升级的版本
dism /online /set-edition:ServerStandard /productkey:N69G4-B89J2-4G8F4-WWYCC-J464C /accepteula  ###win转换版本需要用kms密钥
irm https://get.activated.win | iex  #一句话激活
slmgr.vbs -rearm  #重置许可
```

### 音响设备排查

我先检查 USB 接口和音频插孔，再检查驱动。Realtek 的默认目录是 `C:\Program Files\Realtek\Audio\HDA`。

更新驱动后，有时系统里会找不到音频设备。主板声卡模组、英特尔智音技术 OED 和新驱动可能不兼容。这时我会核对 Realtek Audio Universal Service 和 Intel 集成驱动的版本，必要时卸载驱动。有还原点的话，直接还原原来的驱动配置就方便多了。

[![两份驱动列表的局部，上半标有英特尔智音技术 OED 和 Realtek Audio Universal Service，下半标有数字麦克风和 Realtek Audio](audio-drivers.png)](audio-drivers.png)

*同一份[驱动排查笔记](https://s11.ax1x.com/2024/01/02/pijS30x.png)里的两个窗口，截取红框附近的条目，上下排在一起。*

后来我再看这张图，最想提醒自己的是别只盯着“声卡”两个字。上面那份列表把 OED 放到了“主板”下面，Realtek 的服务又列在“其它类型”里。要是报修单只写了“更新过声卡驱动”，等我回头排查，还得问一遍到底动了哪一项。

## 批量装机和机房现场经验

### 用 GHO 和 PXE 批量部署

有条件的话，设备出厂时就配好增霸卡，后面维护会省事。用网刻时，我把客户机和网刻服务器接到同一台交换机，在 BIOS 里把网络启动调到第一位。老主板要先确认是否支持 PXE。

当时我觉得 iVentoy 容易上手，批量装二十台也够用。喜欢命令行的可以看 [yuzly](https://www.cnblogs.com/yuzly/p/10582254.html) 的记录。服务器则可以用厂商的管理工具，比如戴尔 OME。把 iDRAC 接到同一个局域网后，先批量配置 RAID，再通过 iVentoy 或其他 PXE 工具推送安装包。

应答文件的制作我参考了作者[记性不太好](https://www.bilibili.com/video/BV1Nr421t7wW/?spm_id_from=333.999.0.0&vd_source=5d57f1d5a07897badfa1853b48fb0529)的教程，也留下了自己工作中做的 [Windows Server 2022 自动应答文件](https://pan.xlmy.net/%E7%8E%AF%E5%A2%83%E7%B1%BB/PXE%E8%A3%85%E6%9C%BA/%E8%87%AA%E5%8A%A8%E5%BA%94%E7%AD%94%E6%96%87%E4%BB%B6)。装好后需要批量测试时，我会用 Ansible 分发脚本。机器少的话，用 MobaXterm 或 Xshell 的批量终端就很方便。

在学生机房或对账户唯一性要求不高的办公环境里，我也用过再生龙 Clonezilla，教程可以看 [ET Wang 老師](https://www.youtube.com/watch?v=7ntrncEliEA&list=PL98snzVO_LX6qiumQcDpy8NIAS4yWHMOl)。测试江南的 NewBoom 时，我遇到过一些问题，后来换成了 WinBit。

### 在低温机房里装系统

有几次我得上门离线装软件，机房空调开得很足，光是站在机器旁等安装就够冷的。能走 HDM 远程控制台挂载 ISO，或者有云 KVM 时，事情简单得多。条件有限时，我试过下面几种接法。

如果服务依赖固定地址，我会先和管理员确认网段，记好静态内网 IP，免得装完服务才发现地址指错了。

#### 用无线网卡远程连接

我给服务器接一块 Linux 能直接识别的无线网卡，让它连到笔记本共享的 Wi-Fi。需要联网下载依赖时，笔记本再连手机热点。当时我用 Xshell 连接服务器，它的 IP 地址末尾是 `137.40`。

#### 用网线直接传文件

没有无线网卡，又碰上离线的 Linux 认不出 NTFS 格式的 U 盘时，我就用网线把笔记本和服务器直连，把两端的地址设在同一网段，这样就能传文件了。

#### 把无线网络共享给有线连接

有时文件传完了，装到一半却发现还缺几个依赖。这时我参考过 iamjingong 的办法，让笔记本一边连手机热点，一边通过网线给服务器共享网络。

[![手机热点经 Wi-Fi 连接笔记本，笔记本把网络共享到以太网口，服务器用网线接入](shared-network.svg)](shared-network.svg)

最容易看错的是笔记本上的两块网卡。无线端负责上网，在网络适配器里把这条连接共享给以太网。然后打开“以太网 → 属性”，记下有线这一端的 IPv4 地址。当时我看到的是 `192.168.137.1`，所以服务器的网关也填这个地址。换台电脑，就得重新看一遍。

#### 用采集卡和无线键鼠

有无线采集卡和无线键鼠，就能坐在机房外面装机了。我会先看服务器的视频接口，采集卡大多是 HDMI，有时还得带 VGA 转接设备和 USB 扩展坞。能在机房旁边找到工位就更好了。

另一种搭法是用采集卡配合 Barrier 共享键鼠。Windows 做服务端，Linux 端我记的安装命令是 `snap install barrier`，也可以看看 `apt` 或 `yum`。

## Cisco、H3C 和华为命令对照

想少做些重复配置时，我也会用[网络设备生成工具](https://www.netconf.cloud/)。查表时可以先在最右边找要做的事，再横向找设备对应的那一列。

> 下面的表按用途对照不同厂商的命令。旧稿里有些拼写和空格还需核实，功能相近的命令也未必完全等价。这里按原样保留，查阅时要对照设备型号和系统版本。

### 基本操作

例如想核对修改有没有保存，就把“查看已保存的配置”和“显示当前配置”两行放在一起读。

| Cisco | H3C | 华为 | 用途 |
| --- | --- | --- | --- |
| `no` | `undo` | `undo` | 取消当前设置 |
| `show` | `display` | `display` | 查看信息 |
| `exit` | `quit` | `quit` | 返回上一级 |
| `hostname` | `sysname` | `sysname` | 设置主机名 |
| `en, config terminal` | `system-view` | `system-view` | 进入全局模式 |
| `delete` | `delete` | `delete` | 删除文件 |
| `reload` | `reboot` | `reboot` | 重启 |
| `write` | `save` | `save` | 保存当前配置 |
| `username` | `local-user` | `local-user` | 创建用户 |
| `shutdown` | `shutdown` | `shutdown` | 关闭端口 |
| `show version` | `display version` | `display version` | 显示当前系统版本 |
| `show startup-config` | `display  saved-configuration` | `display  saved-configuration` | 查看已保存的配置 |
| `show running-config` | `display  current-configuration` | `display  current-configuration` | 显示当前配置 |
| `no debug all` | `ctrl+d` | `ctrl+d` | 关闭所有调试输出 |
| `erase startup-config` | `reset saved-configuration` | `reset saved-configuration` | 删除配置 |
| `end` | `return` | `return` | 退到用户视图 |
| `exit` | `logout` | `logout` | 登出 |
| `logging` | `info-center` | `info-center` | 配置信息中心 |
| `line` | `user-interface` | `user-interface` | 进入线路配置（用户接口）模式 |
| `start-config` | `saved-configuration` | `saved-configuration` | 启动配置 |
| `running-config` | `current-configuration` | `current-configuration` | 当前配置 |
| `host` | `ip host` | `ip host` | 设置主机名与 IP 地址的对应关系 |

### 交换机端口和 VLAN

对着表查命令时，批量端口范围的英文是 `range`，接入模式是 `access`，优先级的值写作 `value`。表里的 `rang`、`acces`、`vlaue` 是这三个词的误拼。“默认开启”和“不支持”要结合具体机型看。

| Cisco | H3C | 华为 | 用途 |
| --- | --- | --- | --- |
| `enable password` | `set authentication  password simple` | `set authentication  password simple` | 配置明文密码 |
| `interface type/number` | `interface type/number` | `interface type/number` | 进入接口 |
| `interface vlan 1` | `interface vlan 1` | `interface vlan 1` | 进入 VLAN 接口，配置管理地址 |
| `interface rang` | `interface ethID to ID` | `interface ethID to ID` | 批量选择多个端口 |
| `enabl esecret` | `super password` | `super password` | 设置特权口令 |
| `duplex (half\|full\|auto)` | `duplex (half\|full\|auto)` | `duplex (half\|full\|auto)` | 设置接口双工模式 |
| `speed (10/100/1000)` | `speed (10/100/1000)` | `speed (10/100/1000)` | 配置端口速率 |
| `switchport mode trunk` | `port link-type trunk` | `port link-type trunk` | 设置 Trunk 端口 |
| `vlan ID /no vlan ID` | `vlan batch ID /undo vlan batch ID` | `vlan batch ID /undo vlan batch ID` | 添加或删除 VLAN |
| `switchport access  vlan` | `port default vlan ID` | `port acces vlan ID` | 将端口加入 VLAN |
| `show interface` | `display interface` | `display interface` | 查看接口 |
| `show vlan ID` | `display vlan ID` | `display vlan ID` | 查看 VLAN |
| `encapsulation` | `link-protocol` | `link-protocol` | 封装协议 |
| `channel-group 1 mode on` | `port link-aggregation  group 1` | `port link-aggregation  group 1` | 链路聚合 |
| `ip routing` | `默认开启` | `默认开启` | 开启三层交换的路由功能 |
| `no switchport` | `不支持` | `不支持` | 开启接口三层功能 |
| `vtp domain` | `GVRP` | `GVRP` | 在交换机之间动态管理 VLAN 信息 |
| `spanning-tree vlan ID  root primary` | `stp instance id root primary` | `stp instance id root primary` | 配置 STP 根网桥 |
| `spanning-tree vlan ID  priority` | `stp primary vlaue` | `stp primary vlaue` | 配置网桥优先级 |
| `show spanning-tree` | `dis stp brief` | `dis stp brief` | 查看 STP 配置 |

### 路由和访问控制

静态路由要看目标网段、掩码和下一跳。表里的默认路由只列了前半段。RIP 一行还并列了自动汇总和水平分割，这两项作用不同。

| Cisco | H3C | 华为 | 用途 |
| --- | --- | --- | --- |
| `ip route 0.0.0.0  0.0.0.0` | `ip route-static  0.0.0.0 0.0.0.0` | `ip route-static  0.0.0.0 0.0.0.0` | 配置默认路由 |
| `ip route 目标网段+掩码 下一跳` | `ip route-static 目标网段+掩码 下一跳` | `ip route-static 目标网段+掩码 下一跳` | 配置静态路由 |
| `show ip route` | `display ip  routing-table` | `display ip  routing-table` | 查看路由表 |
| `router rip /network 网段` | `rip /network 网段` | `rip /network 网段` | 启用 RIP 并宣告网段 |
| `router ospf` | `ospf` | `ospf` | 启用 OSPF |
| `network ip 反码 area <area-id>` | `area  <area-id>` | `area  <area-id>` | 配置 OSPF 区域 |
| `no auto-summary` | `rip split-horizon` | `rip split-horizon` | RIP 路由设置。左列是自动汇总，另两列是水平分割 |
| `show ip protocol` | `display ip protocol` | `display ip protocol` | 查看路由协议 |
| `access-list 1-99  permit/deny IP` | `rule id permit source  IP` | `rule id permit source  IP` | 标准访问控制列表 |
| `access-list 100-199  permit/deny protocol source IP+反码  destination IP+反码 operator operan` | `rule  {normal\|special}{permit\|deny}{tcp\|udp}source {<ip wild>\|any}destination  <ip wild>\|any}[operate]` | `rule  {normal\|special}{permit\|deny}{tcp\|udp}source {<ip wild>\|any}destination  <ip wild>\|any}[operate]` | 扩展访问控制列表 |
| `standby group-number  ip virtual-ip` | `vrrp vrid number  virtual-ip` | `vrrp vrid number  virtual-ip` | 设置 HSRP 或 VRRP 组的虚拟 IP |
| `standby group-number  priority` | `vrrp vrid number  priority` | `vrrp vrid number  priority` | 设置 HSRP 或 VRRP 优先级 |
| `standby group-number  preempt` | `vrrp vrid number  preempt-mode` | `vrrp vrid number  preempt-mode` | 设置 HSRP 或 VRRP 抢占模式 |
| `standby group-number  track` |  |  | 配置端口跟踪 |
| `ip nat inside source  static` | `nat server global  <ip> [port] inside <ip> port [protocol]` | `nat server global  <ip> [port] inside <ip> port [protocol]` | 配置静态地址转换 |

### H3C 三层交换机基础配置

先看前三组网关和接入口，再看上联。按这段开头的分配，VLAN 14 用 1 到 8 口，VLAN 15 用 9 到 16 口，VLAN 16 用 17 到 22 口。24 口留给上联，23 口另作公共设备示例。

后半段删除示例的端口号与这份分配对不上，文字写“端口 14”，紧接的单口命令却指向 4 口。那里要当作独立速记来读。

```bash

system 
#分vlan
[H3C]vlan 14
[H3C]quit
[H3C]vlan 15
[H3C]quit
[H3C]vlan 16
[H3C]quit
#进入vlan并创建网关
[H3C]int vlan 14
[H3C-vlan14]ip add 192.168.14.1 255.255.255.0
[H3C]quit
[H3C]int vlan 15
[H3C-vlan15]ip add 192.168.15.1 255.255.255.0
[H3C]quit
[H3C]int vlan 16
[H3C-vlan16]ip add 192.168.16.1 255.255.255.0
[H3C]quit
#所有端口默认都属于vlan1需要分端口到指定vlan
[H3C]vlan 14
[H3C-vlan14]port GigabitEthernet 1/0/1 to GigabitEthernet 1/0/8
[H3C-vlan14]quit
[H3C]vlan 15
[H3C-vlan15]port GigabitEthernet 1/0/9 to GigabitEthernet 1/0/16
[H3C-vlan15]quit
[H3C]vlan 16
[H3C-vlan16]port GigabitEthernet 1/0/17 to GigabitEthernet 1/0/22
[H3C-vlan16]quit
#保留24流量汇入入口，把他配置到默认的vlan1中（交换路由）
dis vlan 1
int vlan 1 
ip add 192.168.1.2 255.255.255.0
quit
vlan 1
port GigabitEthernet 1/0/24
quit

#配置路由指向的一级路由器
ip route-static 0.0.0.0 0.0.0.0 192.168.1.1 
quit
save

#放行公共设施如vpn设备是23号端口
int e1/0/23 //进电口e，光口g
port link-type trunk //把23端口设为TRUNK端口 
port trunk permit vlan all //23端口为所有VLAN使用前面加undo是删除

##常用命令
显示交换机版本号
[H3C]dis version
显示全部VLAN配置信息
[H3C]dis vlan all
修改交换机名称
[H3C]sysname ehong
可以查看总的配置。
[H3C]Dis cu
显示有哪些vlan
[H3C]dis vlan
查看指定VLAN信息
[H3C]dis vlan 14
删除VLAN16
先删接口 如删除端口14
[H3C]vlan 16
[H3C-vlan16]undo port GigabitEthernet 1/0/4
[H3C-vlan16]quit
批量删除VLAN16端口
[H3C]vlan 16
[H3C-vlan16]undo port GigabitEthernet 1/0/4 to GigabitEthernet 1/0/16
[H3C-vlan16]quit
再删除配置接口(IP和子掩码)
[H3C]vlan 16
[H3C-vlan16]undo int vlan 16
[H3C-vlan16]quit
删除VLAN
[H3C]undo vlan 16
将交换机端口14加到Vlan 14
[H3C]int g1/0/14
[H3C-GigabitEthernet1/0/14]port access vlan 14
[H3C-GigabitEthernet1/0/14]quit
```

### 华为三层交换机基础配置

这一段换成 VLAN 70、80 和 90。先看三个 VLAN 接口，再看单个接入口、端口组和两处 Trunk。端口组里有一处连写，最后一处光口命令列的是 70、80、90，行尾注释却写成 70、338、440。

```
<HW>system 

[HW]vlan 70  //新建vlan70 并进入

[HW-vlan70]quit 

[HW]vlan batch 80 90  //新建vlan 80 90 

[HW]interface vlanif 70  
[HW-vlanif]ip address 192.168.70.1  255.255.255.0 //配置交换机管理地址
[HW-vlanif]quit 

[HW]interface vlanif 80
[HW-vlanif]ip address 192.168.80.1  255.255.255.0 
[HW-vlanif]quit 

[HW]interface vlanif 90
[HW-vlanif]ip address 192.168.90.1  255.255.255.0 
[HW-vlanif]quit 


[HW]ip route-static 0.0.0.0  0.0.0.0  192.168.1.1 //配置交换机上级路由 


[HW]interface ethernet 0/0/1   //进入网口1 

##Access类型的端口只能属于1个VLAN，一般用于连接计算机的端口。
##Trunk类型的端口可以允许多个VLAN通过，可以接收和发送多个VLAN的报文，一般用于交换机之间连接的端口。
##Hybrid类型的端口可以允许多个VLAN通过，可以接收和发送多个VLAN的报文，可以用于交换机之间连接，也可以用于连接用户的计算机。
[HW-Eth0/0/1]port link-type access//将网口1定义为access口 

[HW-Eth0/0/1]port default vlan 80 //将vlan80加入网口1 

[HW-Eth0/0/1]quit 

[HW]port-group group    //新建端口组group 

[HW-group--group]group-m ethernet0/0/2 to eth 0/0/20  //将网口2到网口20加入端口组 

[HW-group-group]port link-type-access  //将端口组定义为access口 

[HW-group-group]port default vlan 90  //将vlan90加入该端口组 
 
[HW-group-group]quit 

[HW]interface ethernet 0/0/21  //进入网口21 

[HW-Eth0/0/21]port link-type trunk//将网口21定义为trunk口 

[HW-Eth0/0/21]port trunk allow-pass vlan 80 90//该端口仅允许vlan80 90通过 

[HW-Eth0/0/21]quit 

[HW]interface gigabitethernet 0/0/1  //进入光口1 

[HW-G0/0/1]port link-type trunk   //将光口1定义为trunk端口 

[HW-G0/0/1]port trunk allow-pass vlan 70 80 90   //该端口允许vlan70,338,440通过。 

[HW-G0/0/1]quit 

[HW]save  //保存

##常用命令
//查看vlan
display vlan 或者 dis vlan
//查看当前配置
display  current-configuration 或者 display cu
//查看已保存配置
display saved-configuration  或者  display sa
//查看版本
display version
```

## 企业网络和常见故障

### VPN 和双机热备

我当时更倾向于 OpenVPN。把 VPN 部署在路由器上，可以把异地办公室连在一起，员工在家也可以用客户端接入。想省去一部分搭建工作时，我还考虑过蒲公英和 FCN。

做 Windows 双机热备时，我看过 ROSE、全球盾双机热备和 HA4Win。Linux 上也有开源方案可选，在我当时接触的项目里，采用这类方案的成本更低。

[![两台服务器的 A 口向上接交换机，中间有 RJ45 和 RS232 连线，下面各有一条 HBA 线路通到共享磁盘阵列。](ha-ports.png)](ha-ports.png)

*旧文中的一种共享磁盘阵列接法，裁去两侧的黑边。*

我看这种接线图时，习惯把线分成三排。上面是两台服务器到交换机的以太网线，中间标了 RJ45 交叉双绞线和 RS232 交叉串口线，下面是两块 HBA 卡各自到共享磁盘阵列的连线。这是当时存下的一种拓扑。回到自己的设备，还得对照实际采用的产品和接口。

[![示意图上半行由主机 A 对外提供服务，主机 B 待命。下半行由主机 B 接管，还需从客户端复核读写。](service-switch.svg)](service-switch.svg)

*按笔记重绘的主备切换示意，省略了具体产品的同步和仲裁配置。*

比如办公室用一套文件服务。切换之前，员工通过原来的入口读写文件。切换之后，我会在员工电脑上重新打开共享目录，核对刚才保存的那份文档，再做一次受控的读写检查。管理界面能看见备用机在线，和员工已经能接着工作要分别确认。

### 局域网故障排查

- **先查终端。** 我用过 ComIntRep。手动排查时，会检查 DNS 缓存和地址、IP 冲突、ARP 波动、Winsock 和 MAC 地址老化。
- **再查线路和设备。** 回到现场，用寻线仪查线，再看交换机的运行情况。需要远程管理服务器时，也可以配合 DDNS。
- **分清共享方式。** 如果同事说的是共享文件打不开，还得看文件放在哪里、通过什么方式共享。我用过 FTP、工作组共享和 SMB 文件及打印机共享，也试过在路由器上搭私有云，或者直接用 NAS。
- **可移动存储。** 处理 U 盘和内存卡时，我记了 U 盘量产网、SDFormatter 和 Magoshare Data Recovery。

### Hyper-V 和 VMware 异常修复

Hyper-V 出问题时，我先检查 SCSI 控制器、虚拟机设置和母盘文件夹权限。下面依次记了删除保存状态和调整虚拟盘父子关系。第二行有特殊横线，检查点和母盘的对应关系也不能只凭文件名认定。如果还不行，先备份虚拟机，再重置配置文件。

```powershell
Remove-VMSavedState TestVM && Get-VMSnapshot TestVM | Remove-VMSavedState
Set-VHD "检查点.avhdx" -ParentPath "母盘.vhdx" –ignoreidmismatch
```

VMware 这边，我试过打开虚拟机目录，删除以 `.lck` 结尾的文件。修复 `.vmdk` 时，我先用 `cd` 进入 VMware Workstation 的安装目录，再运行下面的命令。

```cmd
     vmware-vdiskmanager -R  "修复.vmdk文件的位置"
```

如果这些办法都没能恢复虚拟机，我会优先把数据取出来。能启动就进入 PE，不能启动时就把虚拟盘移出来，挂到新系统上取数据。

## 我用过的企业应用

公司的专线和空闲电脑能派上不少用场。下面是我做网管时接触过的几类服务。

### 爱快软路由

当时用的是 x86 设备，内存和硬盘各在 1 GB 以上。除了直接买路由器，也可以自己搭软路由或刷入 BIN 固件。我的环境里，爱快默认把 LAN1 绑定到板载的 `eth0` 上，因此外网线接独立网卡，再用另一条线把电脑和软路由连起来。

[![爱快内外网设置的局部，网卡一栏依次显示 eth2、wan2 和网卡信息，接入方式为静态 IP](wan-card.png)](wan-card.png)

*截自[爱快旧版界面](https://www.ikuai8.com/attached/php/upload/image/20181018/1539847351470869.png)，地址已遮去。*

如果要给机箱背面的网口贴个标签，我会把这里的两种名字写在一起。图里 `eth2` 是系统里的网卡名，`wan2` 是爱快里对应的线路名。换一台机器，这两个编号未必还碰巧一样。

### ManageEngine 管理工具

公司没有强制使用 AD 域，同事希望能自主设置电脑，爱快后台也能满足一部分管理需求，所以当时没有部署域控制器。ManageEngine 的产品里，我主要关注下面几项。

- ADManager 管理域和入域工作。
- OpUtils 8 用于网管日常维护。
- OpManager 用于网络结构和设备管理。
- ServiceDesk 用于企业资产和事件管理。

这一系列还涵盖流量和日志分析、问题管理和变更管理。

比如同事说“打印不了”，我会先把设备编号和工单放在一起。要查打印机现在的地址和接入情况，就翻 OpUtils、OpManager 这类记录。要查上次谁换过设备、问题怎么解决，就回到 ServiceDesk 找历史工单。旧图里的三个工具窗口虽然已经打不开，设备、事件和处理人这三栏仍然有用。

### Splunk 与 T-Pot

Splunk 能收集应用、服务器和网络设备的日志，建立索引并把数据可视化。遇到故障或安全事件时，可以把几处记录放在一起看。

我当时在虚拟机里部署 T-Pot 蜜罐，记下的要求是至少 4 GB 内存、64 GB 磁盘空间和网络连接。一种装法是挂载 ISO 联网安装，另一种是先装 Ubuntu Server 18.04，再运行项目提供的安装脚本。

```text
https://github.com/dtag-dev-sec/tpotce
```

### 远程维护与录像管理

远程协助我用过 TeamViewer，也记录了网络人和向日葵的[远程 LAN 连接教程](https://jingyan.baidu.com/article/9faa7231e7c98b473d28cb4c.html)。海康威视的后台和批量配置工具比较直观，部署和端口映射也方便。

### Samba 文件和打印机共享

Samba 在 Linux 和 UNIX 上实现 SMB 协议。局域网里不同电脑可以通过它共享文件和打印机。下面是文件共享的记录。

```
yum  install  samba  //安装
smbpasswd  -a  user  //将user用户(用户可新建并设置权限)加入Samba的配置文件中，并为该用户设置密码
service  smb  start //启动
```

打印机共享另外记了一份[配置参考](https://www.cnblogs.com/h2zZhou/p/5494988.html)。

### Cacti、OA 和 DNS

Cacti 用 PHP 开发，主要通过 SNMP 收集 Linux、Windows 服务器以及路由器、交换机的运行数据，用来观察性能和流量。办公自动化方面，我还接触过通达 OA。

[![Cacti 从左侧设备采集数据，底部 RRDtool 负责数据记录和绘图，MySQL 保存模板和配置，顶端是浏览器](cacti-parts.png)](cacti-parts.png)

*这张[Cacti 组成图](https://img-blog.csdn.net/20180112103844461)里，我会先看底下两个圆柱。*

同事问“这台交换机昨晚的流量曲线在哪儿”，我就从左边的交换机顺着图找到 RRDtool。换成“这张图用的是哪个模板”，目光就要往右挪，看 MySQL 那一侧。一个是采集回来的数值，一个是怎么组织这些数据。

DNS 方面，我关注的是广告、跟踪和查询隐私。没有用 VPN 提供的 DNS 时，我会考虑在 AdGuard Home 上配置证书，通过 DNS over HTTPS 或 DNS over TLS 加密查询。

**回查曲线时**，我先看 SNMP 对应的 CPU、内存、进程和网卡流量有没有同时中断，再看 RRDtool 的记录是否连续。CactiFans V1.0 是当时还留过的安装资料。

**回看 DNS 设置时**，笔记里的 DoH、DoT 分别对应前面的 DNS over HTTPS 和 DNS over TLS。它们涉及域名查询这一段，不能据此判断整次网页访问的隐私情况。

## 网络安全和资产管理

### 防火墙与 Web 防护

过滤 IP 和协议时，可以用爱快、360 等路由器自带的防火墙规则，也可以单独部署深信服、天融信或绿盟的设备。

Web 层的恶意请求和注入拦截交给 WAF。云锁装在服务器端后，电脑和手机都能查看动态。比较免费版本时，我个人更喜欢云锁，它支持 Windows 和 Linux 的远程批量管理，也方便回查攻击事件。

### 入侵检测与流量分析

了解入侵检测（IDS）和入侵防御（IPS）时，我记下了两个项目。

- [流影 FlowShadow](https://abyssalfish-os.github.io/)
- [OSSIM](https://www.alienvault.com/products/ossim) 把多种安全管理和入侵检测工具集成到一个开源平台里。

做流量可视化时，我还看过 [IVRE](https://ivre.rocks/)。

[![流影界面局部，左边的流带在中间按事件类型汇合，再流向不同目标，下方是一段时间分布。](flow-view.png)](flow-view.png)

*流影项目演示图局部，地址列已遮挡。*

这张图中间按类型分栏，下面还有时间分布。要回查“上午突然卡了一阵”，先在时间轴里找那一段，再看看哪些类别有变化，最后结合设备分配记录确认范围。图上某一条带子比较宽，说明它在当前统计里显眼，离找出业务故障原因还差几步。

### IT 资产管理

- [SeMF](https://github.com/xiongjungit/SecurityManageFramwork-SeMF) 把资产、账号、知识库等企业内网管理功能放在了一起。
- [Snipe-IT](https://snipeitapp.com/) 主要用于 IT 资产跟踪、生命周期管理和人员管理。
- 另一套开源组合是 [GLPI](https://github.com/glpi-project/glpi) 和 FusionInventory。

### 回查网络故障

Panabit NTM 可以回看故障发生时的流量，沿着记录找到相关设备和人员。对我来说，查清原因、让业务系统稳定下来才是目的。

## 网管也会接到的杂活

公司偶尔还让我剪视频。对我这种刚入门的人来说，万兴神剪手里现成的场景、素材和表情包帮了不少忙。

处理照片时，我把常用的 Photoshop 插件按用途记在一起。

| 用途 | 插件 |
| --- | --- |
| 证件照 | 雅点证照大师 |
| 人像修饰和磨皮 | DR5 |
| 管理字体 | Fontags |
| 抠图 | Topaz ReMask |
| 工笔画和水墨效果 | 工笔画笔刷工具 |
| 打光和光晕 | 光束大师 |

多人一起填表时，我用过[雷鸟 365](https://www.leiniao365.com/)，设置单元格权限后，每个人只需要编辑自己的那一行。

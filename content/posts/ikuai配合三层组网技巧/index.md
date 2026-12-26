---
title: "（转）爱快与 Cisco、华为交换机的 VLAN 组网"
date: 2019-07-11T10:44:00+08:00
draft: false
author: Believe firmly
tags:
  - 网络
categories: []
---

同样是把交换机接到爱快下面，终端的默认网关可能在爱快上，也可能在交换机上。下面先看 Cisco 2960 的二层接入，再看三层交换机怎样转发，最后用华为 S3700 把接线、地址池和终端信息对一遍。

<!--more-->

原文为《VLAN 设置（X86）》，文中标注的日期是 2018 年 8 月 3 日。

## VLAN 和网关怎么对应

VLAN（Virtual Local Area Network）的中文名是虚拟局域网。它把同一个局域网里的设备按逻辑划分到不同网段。配置前应先对照交换机说明书，确认设备支持 VLAN。使用爱快 AP 时，另可参考 [AP SSID VLAN 设置](https://www.ikuai8.com/support_article.php?id=0000000457)。

我先在终端上看默认网关，再沿网线往上找。交换机只做二层转发时，Trunk 口上联爱快的 LAN 口，两端的 VLAN ID 要一一对应。爱快用 `VLAN` 加数字来命名，每个 VLAN 的虚拟 IP 地址就是这组电脑的网关。

[![两种接法对照，二层交换机通过 Trunk 上联爱快，三层交换机自己提供 VLAN 网关，爱快负责回程](gateway.svg)](gateway.svg)

如果网关设在三层交换机上，还得看回程。终端的数据包经交换机送到爱快，应答包回来时，爱快又怎么知道该往哪里送？答案就在指向内网网段的回程路由里。

## Cisco 2960 接入爱快

### 二层交换机的端口分配

在这台 Cisco 2960 上，我把线分成接电脑的和接路由器的两类。电脑接 F0/2 就进 VLAN 2，接 F0/3 就进 VLAN 3。通往爱快 LAN 口的那根线接 F0/24，两组流量都从这根线上走。

[![Cisco 2960 的 F0/24 上联爱快，F0/2 接入 VLAN 2，F0/3 接入 VLAN 3，VLAN 4 未画接入口](cisco-ports.svg)](cisco-ports.svg)

沿着 F0/2 往上看，电脑接入 VLAN 2，经过 F0/24 到爱快。换成 F0/3，接入的 VLAN 变了，上联端口仍是同一个。

[![爱快的 VLAN 设置，两行都是 lan1，vlan3 的地址为 192.168.33.1，vlan2 的地址为 192.168.22.1](lan1-vlans.png)](lan1-vlans.png)

*[爱快原图](https://www.ikuai8.com/attached/php/upload/image/20180105/1515119831102866.png)。从右边的线路列往左读，两行都走 `lan1`，网关却各有一个。*

这里最容易看错的是左边的“编号”和它旁边的 VLAN ID。第一行编号是 1，实际的 VLAN ID 是 3。要核对接在 F0/2 上的那台电脑，得找第二行的 `vlan2`，网关是 `192.168.22.1`。

原计划划分三个 VLAN。前几行创建 VLAN 2 和 VLAN 3，接下来把两个接入口分别划进去。最后一行的 Trunk 允许列表还包含 VLAN 4，例子没有展开它的接入配置。

```text
Switch(config)#vlan 2 
Switch(config-vlan)#exit
Switch(config)#vlan 3
Switch(config-vlan)#exit
Switch(config)#interface fastEthernet 0/2
Switch(config-if)#switchport mode access

Switch(config-if)#switchport access vlan2        //创建VLAN2
Switch(config-if)#exit
Switch(config)#interace fastEthernet 0/3
Switch(config-if)#switchport mode access

Switch(config-if)#switchport access vlan3       //创建VLAN3
Switch(config-if)#exit
Switch(config)#interface fastEthernet 0/24      //修改0/24口，设置TRUNK，允许VLAN通过。
Switch(config-if)#switchport mode trunk
Switch(config-if)#switchport trunk allowed vlan 2,3,4
```

## 由三层交换机承担路由的示例

下面换了一套地址和设备。前一例由爱快给终端当网关，这一例先由三层交换机接手。

这段配置要分清 `R1` 上的两个地址。`172.16.100.1` 在 VLAN 2 这一侧，`172.16.1.2` 配在上联口。检查去程时看交换机的默认路由，检查回程时看爱快能不能把流量送回 `172.16.100.0/24`。

```text
R1#conf t
R1(config)#vlan 2
R1(config)#exit
R1(config)#interface fastEthernet 1/0
R1(config-if)#switchport mode access

R1(config-if)#switchport access vlan 2                      //接口1/0创建VLAN2
R1(config-if)#exit
R1(config)#int vlan 2
R1(config-if)#ip add 172.16.100.1 255.255.255.0                //配置VLAN的IP地址
R1(config-if)#exit
R1(config)#interface fastEthernet 0/0
R1(config)#no switchport                                //开启路由接口
R1(config)#no shutdown                                           
R1(config-if)#ip address 172.16.1.2 255.255.255.0              //给路由接口配置IP地址
R1(config-if)#exit
R1(config)#ip route  0.0.0.0 0.0.0.0 fastEthernet 0/0                  //做一条让任意IP地址走三层交换机路由接口的静态路由
```

[![爱快静态路由，线路 lan1，目的地址 172.16.100.0，掩码 255.255.255.0，网关 172.16.1.2](route-to-lan.png)](route-to-lan.png)

把[爱快上的这条路由](https://www.ikuai8.com/attached/php/upload/image/20180105/1515119564951515.png)读成一句话就好记了。要回 `172.16.100.0/24`，从 `lan1` 交给 `172.16.1.2`。这也解释了为什么“网关”一栏填的是交换机靠近爱快的那个地址。

## 华为 S3700 接入爱快

这次用 S3700 做二层接入，由爱快分配 IP 地址。按原例的接线说明，20 号口接终端，属于 VLAN 20。18 号口做 Trunk，上联爱快的 LAN 口。

> 接线说明和提示符有一处出入。进入 `Ethernet 0/0/20` 后，两行提示符都写着 `0/0/18`。上面 Cisco 段落的 `interace` 是 `interface` 的误拼，这里的端口号则关系到哪条线接电脑、哪条线上联，要对照实际接线确认。

```text
[ikuai_test]vlan 20
[ikuai_test-vlan20]q                         //创建VLAN20
[ikuai_test]inter Ethernet 0/0/20

[ikuai_test-Ethernet0/0/18]port link-type access
[ikuai_test-Ethernet0/0/18]port default vlan 20       //E0/0/20加入到VLAN20
[ikuai_test]inter Ethernet 0/0/18

[ikuai_test-Ethernet0/0/18]port link-type trunk    
[ikuai_test-Ethernet0/0/18]port tr al vlan al        //E0/0/18设置为TRUNK，并允许所有VLAN通过
```

再看爱快。这一例换到了 `lan2`。我把 VLAN 表、DHCP 地址池和电脑上的连接详情放在一起，先找网关，再看分给电脑的地址。

[![上半是 lan2 上的 vlan20，地址 192.168.20.1，下半是对应的 DHCP 地址池，从 192.168.20.2 到 192.168.20.254](lan2-vlan-dhcp.png)](lan2-vlan-dhcp.png)

*上半截取自[爱快的 VLAN 设置](https://www.ikuai8.com/attached/php/upload/image/20170926/1506410372210951.png)，下半是同一份教程里的[DHCP 记录](https://www.ikuai8.com/attached/php/upload/image/20170926/1506410382138275.png)。*

1. 在 VLAN 表里，`vlan20` 的地址是 `192.168.20.1`。
2. 在 DHCP 记录里，分给终端的地址从 `192.168.20.2` 到 `192.168.20.254`，网关仍是 `192.168.20.1`。
3. 在这台电脑的[连接详情](https://www.ikuai8.com/attached/php/upload/image/20170926/1506410403504834.png)里，IPv4 地址是 `192.168.20.2`。再往下看，“默认网关”和“DHCP 服务器”两行都是 `192.168.20.1`。

[![终端的 IPv4 信息，地址以 .2 结尾，默认网关和 DHCP 服务器都以 .1 结尾](client-vlan20.png)](client-vlan20.png)

## 配置后仍然不通时怎么查

- **按二层方式接入时**，检查 Trunk 口是否连到爱快的 LAN 口，两端的 VLAN ID 是否一致。如果交换机配置了管理 IP，还要排查地址冲突。
- **按三层方式接入时**，检查爱快上的静态路由是否指向交换机下方的网段。线路要选实际连接的 LAN 口，不能选“自动”。

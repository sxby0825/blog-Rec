---
title: "（转）爱快路由与华为三层交换机对接实战"
date: 2019-07-11T10:58:00+08:00
draft: false
author: Believe firmly
tags:
  - 网络
categories: []
---

电脑接在三层交换机下面，为什么在爱快上看到的却是交换机的 MAC 地址？跨过三层设备后，爱快直接相连的是交换机。要让数据能回到终端、再让爱快认出终端，是两件事。这篇转文用华为交换机说明静态路由和“跨三层应用”各管哪一段，以及它们和 Web 认证的关系。

<!--more-->

原文为《跨三层对接：爱快路由对接华为三层设备》，文中标注的日期是 2019 年 1 月 22 日。

## 线路和地址的对应关系

顺着电脑访问外网的方向看，途中要经过两个网关。电脑先把跨网段流量交给 `192.168.200.1`，这是交换机的内网接口。交换机再把需要走默认路由的流量交给爱快，也就是 `192.168.15.1`。

[![爱快的 192.168.15.1 与华为交换机的 192.168.15.55 相连，另一侧 VLAN 200 给电脑提供网关 192.168.200.1](return-route.svg)](return-route.svg)

反过来，从爱快往下看，先遇到的是交换机上联口。下面设置回程路由和查询终端信息，都会用到这个口的地址。

| 位置 | 接口或地址 | 用途 |
| --- | --- | --- |
| 爱快路由 | `192.168.15.1` | 交换机默认路由的下一跳 |
| 华为交换机上联 | `G0/0/1`，VLAN 100 | 连接爱快，VLAN 接口地址是 `192.168.15.55` |
| 华为交换机下联 | `G0/0/2`，VLAN 200 | 连接内网，终端网关是 `192.168.200.1` |

## 在爱快上设置回程路由和 SNMP

1. 在“网络设置 → 静态路由”里配置回程路由。目的网段填终端所在的 `192.168.200.0/24`，下一跳填与爱快直连的交换机上联地址 `192.168.15.55`。
2. 进入“应用工具 → 跨三层应用”，勾选开启服务。
3. SNMP 服务器 IP 填交换机的上联地址 `192.168.15.55`。本例使用默认监听端口 `161`，协议版本选 V2，团体名与交换机端保持一致。

[![静态路由表的一行，lan1 到 192.168.200.0/24，网关 192.168.15.55，状态已启用](static-route.png)](static-route.png)

*[爱快静态路由原图](https://www.ikuai8.com/attached/php/upload/image/20190110/1547113549721026.png)。这里最值得对照的是“目的地址”和“网关”两列。*

同一个 `192.168.15.55`，在两处设置里回答了两个问题。回到终端网段的包交给谁？交给这台交换机。要查终端信息，爱快又问谁？问的也是这台交换机。

[![爱快跨三层应用前后对照，左边显示正在检测，右边显示正常，两边的服务器 IP 和端口相同](snmp-status.png)](snmp-status.png)

*左边是[正在检测](https://www.ikuai8.com/attached/php/upload/image/20190110/1547113554556604.png)，右边是[检测正常](https://www.ikuai8.com/attached/php/upload/image/20190110/1547113640841204.png)，均截自爱快原教程。*

交换机尚未启用 SNMP 时，爱快可能会显示异常。这版教程记的是每隔 5 到 10 秒检测一次，等交换机配置完成，再回来看“功能状态”这一行。

## 华为交换机配置

对照接线图看配置时，我先把接口和 VLAN 配成两对。`G0/0/1` 属于 VLAN 100，上联爱快。`G0/0/2` 属于 VLAN 200，下接内网。地址池和终端网关对应 VLAN 200，交换机的默认路由则指向爱快。

> 地址池里的网络地址和网关都写成了同一主机地址，和前面列出的网段起始地址有别。下联口的 `accesss` 指的是 Access 模式。SNMP 团体名那行的注释与命令里的 `read` 不一致，核对访问权限时应分清只读和读写。

```text
<Huawei>sy                                                               # 进入系统视图
[Huawei]dhcp enable                                                      # 开启dhcp服务
[Huawei]ip pool aa                                                       # 创建地址池aa
[Huawei-ip-pool-aa]network  192.168.200.1  mask  255.255.255.0           # 子网IP和掩码
[Huawei-ip-pool-aa]gateway-list 192.168.200.1                            # 网关地址
[Huawei-ip-pool-aa]dns-list 223.5.5.5 114.114.114.114                    # 配置DNS列表
[Huawei]vlan 100                                                         # 创建vlan100
[Huawei-vlan100]quit                                                     # 退出
[Huawei]int vlan 100                                                     # 进入vlan 100端口
[Huawei-Vlanif100]ip address 192.168.15.55 255.255.255.0                 # 为vlan 100配置IP地址
[Huawei-Vlanif100]quit                                                   # 退出
[Huawei]vlan 200                                                         # 创建vlan200
[Huawei-vlan200]quit                                                     # 退出
[Huawei]int vlan 200                                                     # 进入vlan 200端口
[Huawei-Vlanif200]ip address 192.168.200.1 255.255.255.0                 # 为vlan 200配置IP地址
[Huawei-Vlanif200]dhcp select global                                     # DHCP获取范围从全局global获取
[Huawei-Vlanif200]quit                                                   # 退出
[Huawei]int g0/0/1                                                       # 进入端口1（1口为上联爱快的口）
[Huawei-GigabitEthernet0/0/1]port link-type access                       # 设置端口为access模式
[Huawei-GigabitEthernet0/0/1]port  default  vlan 100                     # 设置端口为vlan100
[Huawei-GigabitEthernet0/0/1]quit                                        # 退出
[Huawei]int g0/0/2                                                       # 进入端口（2口为下联内网的口）
[Huawei-GigabitEthernet0/0/2]port link-type accesss                      # 设置端口为access模式
[Huawei-GigabitEthernet0/0/2]port  default vlan 200                      # 设置端口为vlan200
[Huawei-GigabitEthernet0/0/2]quit                                        # 退出
[Huawei]ip route-static 0.0.0.0 0.0.0.0 192.168.15.1                     # 配置静态路由
[Huawei]snmp-agent                                                       # 使能SNMP Agent服务
[Huawei]snmp-agent sys-info version v2c                                  # 配置SNMP的协议版本为SNMPv2c
[Huawei]snmp-agent community read  public                                # 配置设备的只写权限及团体名
<Huawei>save                                                             # 保存配置 
```

## 核对终端信息

我会用同一台电脑做前后对照。先记下它的 IP、网关和 MAC 地址，确认它接在 VLAN 200 这一侧。接着查看爱快“跨三层应用”的服务状态。等下一轮检测完成，再回到终端监控页，按这台电脑的 IP 找到记录，核对 MAC 地址。

[![同一台电脑在 Windows 连接详情和爱快终端监控中都显示 192.168.200.254，物理地址的末两组均为 45 和 61](same-client.png)](same-client.png)

*左边是[电脑的连接详情](https://www.ikuai8.com/attached/php/upload/image/20190110/1547113654391576.png)，右边是[爱快的终端监控](https://www.ikuai8.com/attached/php/upload/image/20190110/1547113661831352.png)。图中遮去了部分物理地址。*

这次找到的是 `192.168.200.254`。看左边的“物理地址”，末尾是 `45-61`。再到右边红框里找同一个 IP，下一行的末尾是 `45:61`。两边的分隔符不同，核对时要逐组比完整的六组数字。只比末尾两组，适合快速找行。

如果网络不通，我先对照接线图检查去程和回程。网络已经连通，监控里却仍然只看得到上联设备时，再核对 SNMP 服务器的地址、版本和团体名。图里能核实的是终端信息，Web 认证是否通过还要看实际认证结果。

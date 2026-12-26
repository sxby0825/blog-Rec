---
title: "Ansible 入门笔记"
date: 2019-05-07T21:33:00+08:00
draft: false
author: Believe firmly
tags:
  - 实用技术
  - 笔记
categories: []
---

我第一次用两台虚拟机练习 Ansible，还没来得及写主机清单，就遇到了麻烦。虚拟机明明选了桥接模式，怎么还是上不了网？

<!--more-->

## 虚拟机桥接后连不上网

两台虚拟机要先能联网。我在 Kali 上先看 `/etc/network/interfaces`，确认网卡怎样取得地址，再到 `/etc/resolv.conf` 检查 DNS。

```text
# The loopback network interface
auto lo
iface lo inet loopback
 
# The primary network interface
# 这里通过ifocnfig判断网卡类型选择
auto eth0 
iface eth0 inet dhcp
```

这次问题出在桥接目标上。宿主机有好几块网卡，虚拟机却选了“自动”。我先确认宿主机正通过哪块网卡上网，再把桥接目标改成那块网卡，重置网络后重启电脑。配置注释里的 `ifocnfig` 指的是 `ifconfig`。

```bash
service networking restart
```

换到 CentOS 7，我用 `ip add` 记下 MAC 地址，找到对应网卡，修改 `/etc/sysconfig/network-scripts/ifcfg-ensXX`，再重置网卡。

```text
ONBOOT=yes
```

[![CentOS 配置文件的两处红框，上方是已隐藏具体地址的 HWADDR，下方是 DEVICE 和 ONBOOT=yes](ifcfg-ens33.png)](ifcfg-ens33.png)

*截自[当时参考的网卡配置照片](https://img2018.cnblogs.com/blog/16027/201905/16027-20190531171524865-552757814.png)，中间省去了一段，硬件地址已遮挡。*

这两个红框管的是两件事。上面的 `HWADDR` 让我能对照网卡的 MAC 地址，下面的 `ONBOOT=yes` 表示开机时启用这块网卡。照片里的设备叫 `ens33`，所以我笔记里写的 `ensXX`，在这台机器上就对应 `ens33`。

## 准备测试环境

| 角色 | 系统 | IP 地址 |
| --- | --- | --- |
| 管理端 | Kali Linux 2.0，用 pip 安装 Ansible | `192.168.3.10` |
| webnode | CentOS 7.5 | `192.168.3.12` |

[![桥接实验中的两台虚拟机，Kali 管理端 192.168.3.10 通过 SSH 连接 CentOS 节点 192.168.3.12](bridge.svg)](bridge.svg)

图里有两种线。下方两条线表示虚拟机怎样接入网络，横向箭头表示谁管理谁。主机清单放在 `.10` 上，清单里的 webnode 指向 `.12`。接下来就按箭头的方向准备 SSH 连接。

先在管理端生成 SSH 密钥。

```bash
ssh-keygen -t rsa
```

再把公钥同步到 webnode。下面“或”字两边是两种写法，后者明确指定了远端用户。

```text
ssh-copy-id -i ~/.ssh/id_rsa  192.168.3.12或 sudo ssh-copy-id root@192.168.3.12

```

下面是 Ansible 的默认配置目录。其中的 `hosts` 文件就是主机清单，方括号里写组名，下一行列出组内的主机，这里是 webnode。目录或文件不存在时，我分别用 `mkdir` 和 `touch` 创建。

```text
/etc/ansible
```

## 命令参数和帮助

```text
ansible
-m MOD_NAME      #模块名   如:ping
-a MOD_ARGS      #模块执行的参数
-f FORKS         #生成几个子进行程执行
-C               #(不执行，模拟跑)
-u Username      #某主机的用户名
-c  CONNection   #连接方式（default smart）
```

下面两次测试的目标都是清单里的所有主机。第一行交给 yum 模块处理软件包，第二行要用管道筛选进程，所以选 shell 模块。两行里模块名和传给模块的参数正好能一一对照。

```text
ansible all -m yum -a "name=ansible state=installed" 

ansible all -m shell -a "ps |grep ansible"
```

我用 `ansible-doc` 查帮助。加上 `-l` 可以列出可用模块及其简介，在 `-s` 后面加上模块名，就能查看该模块的说明。

## 常用模块

模块的选项用 `=` 赋值。我按操作对象把常用模块分成几组。

### copy 和 fetch

**从管理端发出去**用 `copy`。`src` 指定源路径，`dest` 指定目标路径。复制目录时，我会特别留意 `src` 末尾有没有 `/`。有斜杠时复制里面的内容，没有时把目录一起复制过去。

`content=''` 可以指定新文件的内容。`owner`、`group` 和 `mode` 分别设置属主、属组和权限。

**从远端取回来**用 `fetch`。这时 `src` 指远端文件，`dest` 指本地接收目录。

### command 和 shell

执行普通命令时可以用 `command`。命令里有管道等 Shell 语法时，我会用 `shell`。

### file、yum 和 service

| 模块 | 我常查的参数 |
| --- | --- |
| `file` | `path` 是目标路径。`state` 设为 `directory` 表示目录，`link` 表示软链接 |
| `yum` | `name` 是软件包名，`enablerepo` 和 `disablerepo` 控制软件源，`state` 的 `installed` 和 `removed` 分别对应安装和移除 |
| `service` | `name` 是服务名，`enabled` 用 `true` 或 `false` 控制开机启动，`state` 管理服务的启动、停止和重启 |

我在旧笔记里抄的 `state` 是 `started，stoped，restarted`。其中 `stoped` 少写了一个 `p`，对照 [Ansible 的 service 模块文档](https://docs.ansible.com/projects/ansible/latest/collections/ansible/builtin/service_module.html)，停止服务的值拼作 `stopped`。同一页还把 `command` 记成过 `commnad`。翻旧截图时遇到这两个词，可以和上表对照。

### script

把脚本写在本地，再发到远程主机执行。

```bash
ansible all -m script -a "/root/test.sh"
```

## 用 Playbook 组织多机任务

一条命令能说清楚的事，用单个模块就够了。要让几台机器按顺序配合，我就把目标主机组、每一步的操作和期望状态写进 Playbook，用 YAML 组织起来。任务可以在不同主机组之间切换，也可以同步或异步执行。

## 当时用过的快速部署方案

下面另外记了两套面板的安装方式和一份集群管理资料，和上面的 Ansible 练习可以分开看。

### WDCP

```bash
yum install -y wget
wget http://dl.wdlinux.cn/files/lanmp_v3.2.tar.gz
tar zxvf lanmp_v3.2.tar.gz
sh lanmp.sh
```

### 宝塔

```bash
yum install -y wget && wget -O install.sh http://download.bt.cn/install/install_6.0.sh && bash install.sh
```

### 旗鱼云梯

集群管理的做法记在这份[教程](https://blog.csdn.net/leo12036okokok/article/details/89521670)里。

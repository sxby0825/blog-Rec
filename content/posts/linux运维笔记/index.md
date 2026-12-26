---
title: "Linux 运维笔记"
date: 2021-03-21T09:28:00+08:00
draft: false
author: Believe firmly
tags:
  - 笔记
  - linux
categories: []
---

做运维那段时间，我接触最多的是 CentOS 7。装系统、配网卡、搭服务时用到的命令，我都顺手记了下来。机器跑起来以后，查性能、扩磁盘和管容器的记录也收在这里。

<!--more-->

学运维时，我更喜欢读文字教程。遇到问题，搜一个关键词就能翻到当时用过的命令。只管一台机器时，有合适的图形化工具我就用，既省时间，也少些误操作。批量处理时，我更习惯用静默方式执行，再通过面板统一管理。

后来 CentOS 7 停止维护，我也把 Rocky Linux 和红帽的发行版列入了备选。

| 遇到的问题 | 可以从哪里查起 |
| --- | --- |
| 新机器接入网络 | [网卡配置](#普通网卡与绑定网卡)和[用户组](#用户与用户组) |
| 系统起不来 | [安装与救援](#服务器安装与救援)，再分普通分区和 LVM |
| 服务入口要切换 | [Nginx 和 Keepalived](#用-nginx-和-keepalived-做高可用)的主备地址 |
| 网站变慢 | [带宽和进程](#带宽和进程)、[内存状态](#内存和进程状态)和 [CPU 采样](#用-perf-找出-cpu-时间花在哪里) |
| 磁盘快满了 | [日志用量](#系统日志和磁盘用量)、[加盘](#挂载新磁盘扩容)和[已有卷扩容](#虚拟机和云环境下的-xfslvm-扩容) |
| 找不到容器里的配置 | [中间件路径](#中间件配置路径)和[服务对应的 Pod](#从节点到服务) |

> 这篇笔记跨了好几个系统版本。有些命令和中文备注写在同一行，不能整段复制执行。尤其是分区、格式化和修改启动项的记录，里面的设备名和路径只适用于当时的环境。

[![运维技能图谱左侧列 Linux 基础、服务搭建和系统管理，右侧列运维监控、脚本编程和云计算虚拟化](operations-map.jpg)](operations-map.jpg)

*旧稿开头的技能图谱。 [旧稿原图](http://5b0988e595225.cdn.sohucs.com/images/20190314/5dca82d53165496d831b98a63f46a460.jpeg)*

图左边三枝，从装系统、搭基础服务到管进程和磁盘，也是我用单台机器练习时最常翻的地方。右边才是监控、脚本和虚拟化。比如网站突然变慢，我先从左下角的系统管理查进程和内存，再去右上角的监控看变化是从什么时候开始的。

## Linux 环境配置

### 查看基础配置

这一组可以分三段读。开头是硬件、内存和磁盘，中间是系统信息、校时和 Vim，后半段是 X11、定时任务、后台程序和 Cockpit。

发行版信息和内核版本要分开看，`/etc/redhat-release` 记录的是发行版信息。X11 部分的 `systeamcal` 指的是 `systemctl`。后面的 Java 例子把输出写进了文件。

```bash
lscpu 列cpu
lsof  列文件
lsblk 列磁盘
lsusb 列usb设备
lspci 列总线
cat /proc/cpuinfo | grep "cpu"  //查看cpu核心
free -h //查内存
df -Th //查存储
tar czvf xxx.tar //压缩目录
tar zxvf xxx.tar //解压缩
zip -r xxx.zip //压缩目录
unzip -o xxx.zip -d /tmp/ //解压缩d路径
dmidecode -s system-product-name //查看是否是虚拟机
uname -a //处理器位数
cat /etc/os-release  //获取系统信息
cat /etc/redhat-release  //查看系统内核版本
w //查看登录用户
dmesg //查启动模块通常用来排查驱动与内核是否加载
#时区配置: /etc/chrony.conf
#增加国内的 ntp 服务器，或是指定其他常用的时间服务器pool cn.pool.ntp.org iburst
timedatectl set-timezone Asia/Shanghai
yum install chrony 
timedatectl status
systemctl enable chronyd --now
##vim粘贴问题，编辑 ~/.vimrc 文件，加入如下代码： if has('mouse') set mouse-=a endif
:set mouse-=a
###x11远程桌面
sudo yum install xorg-x11-apps xorg-x11-xauth xorg-x11-fonts-* xorg-x11-font-utils xorg-x11-fonts-Type1 xclock ##依赖
sudo vim /etc/ssh/sshd_config 
##AllowTcpForwarding=yes 
##X11Forwarding=yes
##X11UseLocalhost=yes
##X11DisplayOffset=10
#改配置文件启用X11，最后重启ssh，xclock测试
service sshd restart | systeamcal sshd restart
xclock
##root下连不上
sudo cp ~/.Xauthority /root
##定时任务运行crontab -e命令编辑cron文件，添加每10分钟执行一次并写入log文件
*/10 * * * * /root/network.sh >> /home/wwwlogs/oult.log 
##java程序后台如果 不想产生日志可以用>/dev/null  
nohup java -jar jar包名  >output 2>&1 &
##web官方图形化组件
##cockpit-storaged cockpit-docker cockpit-machines libvirt   对应存储docker与kvm，libvirt需要开服务
yum install -y cockpit cockpit-storaged
systemctl enable --now  cockpit.socket
```

### MySQL 外部访问

这段旧记录把本机登录、修改账户范围和授权写在一起。更新语句的引号没有闭合，示例的授权范围也很宽，不能当作通用的数据库访问配置。

```sql
mysql -h 127.0.0.1 -u root -p    //登录mysql
use mysql;
update user set host = '%' where user = 'root
FLUSH PRIVILEGES;
GRANT ALL PRIVILEGES ON *.* TO 'root'@'%'WITH GRANT OPTION;
```

### VNC 图形界面

前半段是桌面和 VNC 服务，后半段才是中文显示设置。注释里夹着另一套包管理工具的写法。

```bash
##先安装图形化桌面环境
yum -y groupinstall "X Window System"
yum groupinstall "Xfce" #apt install xfce4 xfce4-goodies
yum install tigervnc-server #apt:tigervnc-standalone-server
#vnc中文显示~/.vnc/xstartup
export LANG=zh_CN.UTF-8
export LANGUAGE=zh_CN:zh
export LC_ALL=zh_CN.UTF-8
chmod +x ~/.vnc/xstartup
```

### 网络策略

前两行看端口和网卡。`ethtool` 的 `-S` 用来看统计信息，和旁注的指示灯闪烁是两件事。往下是转发、防火墙、IPv6 和无线连接的不同场景。关闭防护、整体放行和只放行指定来源影响范围不同，不能混作一套策略。

```bash
lsof -i:3128 ##查看3128端口
ethtool <-S闪烁> <-s eth0 speed 1000 降级千兆>##查看网卡状态最后yes为启用用于判断服务器插入的网线接口与控制
sysctl -w net.ipv4.ip_forward=1  #开启ip转发
sed -i "s/SELINUX=enforcing/SELINUX=disabled/g" /etc/selinux/config  #关闭selinux
##防火墙常用
systemctl stop firewalld.service  #防火墙关闭
systemctl disable  firewalld.service #防火墙自启关闭
sudo iptables-save > /etc/iptables/rules.v4  #防火墙永久生效，查询iptables -L 清空iptables -F
sudo iptables -P INPUT ACCEPT && sudo iptables -P FORWARD ACCEPT && sudo iptables -P OUTPUT ACCEPT #放行所有端口
iptables -I INPUT -s ***.***.***.*** -j DROP #封停一个ip

iptables -I INPUT -p tcp --dport 6666 -j ACCEPT #开启某端口 DROP禁用某个口

iptables -I INPUT -p tcp --dport 6666 -s 40.83.76.6 -j ACCEPT #指定某个ip能访问6666端口

traceroute -p 8080 192.168.10.11 #路由端口追踪

# 修改/etc/sysctl.conf禁用某一个指定接口的IPv6(例如：eth0, lo)
net.ipv6.conf.lo.disable_ipv6 = 1
net.ipv6.conf.eth0.disable_ipv6 = 1
echo 1 > /proc/sys/net/ipv6/conf/all/disable_ipv6
echo 1 > /proc/sys/net/ipv6/conf/default/disable_ipv6
##连接无线网卡
iw dev  #查网卡
ifconfig wlan0 up #激活或者用ip link set wlan0 up 
iw wlan0 link 
iw wlan0 scan | grep SSID #扫描
iwconfig wlan0 essid  key  ##连接wifi或wpa_supplicant -B -i wlan0 -c <(wpa_passphrase "ssid""psk") 
dhclient wlan0 #开启网卡dhcp服务
```

### 网络配置

前几行是主机名、网卡和名称解析，后面几行来自不同环境的网络服务管理记录。文件路径和命令混排，路由选项前的横线也有排版问题。

```bash
/etc/sysconfig/network  #主机名配置文件或hostnamectl set-hostname “主机名”
ifconfig eth0  down   #down关闭 up启动 ip route与route -n查网关
service network restart#重启网络ifconfig xx down-up开停网卡
/etc/resolv.conf  #dns目录
/etc/hosts #hosts目录
hostnamectl set-hostname 新主机名#改主机名称
#操作网络服务
systemctl stop NetworkManager
service networking restart
systemctl restart network
route add –net 192.168.0.0/24 gw 172.16.7.3  #添加一条路由delete删除
```

### 代理设置

```bash
vim /etc/profile   #设置代理
export http_proxy='http://192.168.18.11:7891'    
export https_proxy='http://192.168.18.11:7891'    
export http_proxy
export https_proxy 
source /etc/profile
```

设置全局代理时，我编辑的是 `/etc/environment`。下面用的是另一组地址。读这个文件时要区分环境变量的键值对和 Shell 里的 `export` 语句。

```bash
export http_proxy="http://192.168.0.32:1080/"
export https_proxy="http://192.168.0.32:1080/"
```

### 普通网卡与绑定网卡

普通网卡这一段用的文件名是 `/etc/sysconfig/network-scripts/ifcfg-ethx:x`。前面记地址、网关和 DNS，末尾两行才是网卡作为绑定成员时的设置。

```bash
      DEVICE=ethx:x #网卡接口
	  NAME=em1
	  TYPE=Ethernet#有线Wireless无线 Bind绑定 Team类似聚合
      BOOTPROTO=static   #这里可以用dhcp
      IPADDR=   #IP地址 
      NETMASK=  #子网掩码 
      GATEWAY=  #网关 
      ONBOOT=YES   #是否开机启用 
      UUID=#网卡id通过nmcli con show 查看
      HWADDR=...... MAC 
      PEERDNS=no #手动设置dns可以yes dhcp分配
      DNS1=114.114.114.114         
      DNS2=8.8.8.8     
      ###下方是bond模式主要配置
      MASTER=bond0
      SLAVE=yes
```

再看虚拟网卡 `ifcfg-bond0`。成员网卡指向的主设备名，正好对应这里的设备名。例子中的 `mode=1` 是主备模式，一条链路工作，另一条备用。旁注里的“负载”容易让人误以为两条链路会同时分担流量。

```bash
DEVICE=bond0
NAME=bond0
TYPE=Bond
BONDING_MASTER=yes
BOOTPROTO=static
IPADDR=
NETMASK=
GATEWAY=
ONBOOT=yes
NM_CONTROLLED=no
BONDING_OPTS="mode=1 miimon=100" #平衡mode=0 负载mode=1
```

设置 `mode` 时也可以修改 `/etc/modprobe.d/bonding.conf`。

```shell
alias bond0 bonding
options bond0 mode=1 miimon=100
```

保存后执行下面的命令。

```bash
modprobe bonding
```

### 用户与用户组

```bash
adduser <username>   #创建用户
userdel <username>   #删除用户
usermod -l newuser olduser #修改用户名称 
passwd <username>   #设置密码
groups wuliang     #查询用户属于那个组
gpasswd -a <username> wheel   #授予sudo权限 -d删除组权限
lid -g wheel     #列出wheel组的权限用户
chown -R 用户名:用户组 文件名 #分用户组R递归

用户列表文件：/etc/passwd
用户组列表文件：/etc/group

```

## 服务器安装与救援

这几条是我维护自己机器时的记录。先分清是本机账户、已装系统，还是安装介质出了问题。菜单文字和设备编号沿用当时的写法。

- **忘记本机密码时**，在启动菜单按 `e`，在 Linux 启动行末尾加上 `init=/bin/sh`，把 `ro` 改为 `rw`，再按 `Ctrl+X`。启动并更改密码后，我用 `touch /.autorelabel` 处理 SELinux 重新标记。
- **误删系统文件时**，我会用镜像进入救援模式。挂载光盘后，当时记下的路径是 `Trou3 → Re2 救援 → 1 → chroot /mnt/sysimage`。也可以通过 LiveCD 挂载原磁盘排查。
- **安装程序找不到镜像时**，在安装界面按 `e` 或 `Tab`，检查 `vmlinuz initrd=initrd.img inst.stage2=hd:/dev/sdb4 quiet`。把 `hd:` 后的路径改成实际的镜像挂载目录，用 `ls /dev` 查看设备，也可以用 U 盘的卷标 `LABEL=CENTOS7`，再按 `Ctrl+X`。

### 用 LiveCD 挂载磁盘

我用过 Veket 和 Ubuntu。挂载 ISO 后，先看原系统的分区布局。普通分区的例子里，挂载对象是磁盘上的第一个分区。

```sh
fdisk -l ##查看原系统分区
mount /dev/sda1 /mnt/system #挂载分区
```

如果原系统用的是 LVM，要先识别卷组和逻辑卷。下面挂到同一目录的对象换成了根逻辑卷。

```sh
modprobe dm-mod #加载LVM模块
vgscan && vgchange -ay  ##扫码与激活lvm卷
lvdisplay #查看逻辑卷这个时候就能看到原磁盘路径了
mount /dev/centos/root /mnt/system #挂载分区
chroot /mnt/system /bin/bash #进入全局终端环境
sync #做了操作记得写入磁盘
```

### RAID 阵列的取舍

比较 RAID 方案时，我主要看可用容量、冗余和读写表现。下面用相同容量的磁盘作比较，n 表示磁盘总数。

| 阵列 | 组合方式 | 容量和冗余 |
| --- | --- | --- |
| RAID 0 | 多块磁盘合并使用 | 可用容量为各盘容量之和，读写速度快，但没有冗余。任何一块盘损坏都可能丢失全部数据 |
| RAID 1 | 两块盘互为镜像 | 一块盘损坏后仍可运行。容量受较小的盘限制，性能也受较慢的盘影响 |
| RAID 10 | 至少四块盘，两两做镜像后再组合 | 每组互备，便于扩展，可用空间约为总容量的一半 |
| RAID 5 | 至少三块盘，用校验信息提供冗余 | 可用容量相当于 n−1 块盘，读性能好，写入有额外开销。盘数越多，越要考虑仅允许一块盘损坏是否够用 |
| RAID 6 | 提供双盘冗余 | 可用容量相当于 n−2 块盘。磁盘较多时，我会考虑这种方案 |

拿四块一样大的盘来比。图里每一竖列代表一块盘，横着读一行，就能看出同样的空间里放了些什么。

[![四盘阵列对照，RAID 10 的第一行是 A、A、B、B，RAID 5 的第一行是 A、B、C 和校验块 P，下一行的 P 换了位置](raid-blocks.svg)](raid-blocks.svg)

左边是两对镜像，第一行放下了 A 和 B 各两份。右边同样四格，能放下 A、B、C 三块数据和一块校验信息 `P`。顺着右图往下看，`P` 的位置还会变。四块盘里，可用容量相当于三块。校验信息加起来占了一块盘的空间，分散在不同的盘上。

有些服务器可以直接在 BIOS 中配置阵列。老机器上我用过 `Ctrl+R` 进入阵列卡界面，当时记的菜单顺序是 `F2 → clear → create → advanced → Diskcache`，创建后选择阵列，再进 `initialization → fast lnit`。

菜单名沿用旧机器上的速记。清除和初始化都可能影响已有数据，不能照着这串菜单处理在用的阵列。

## 桌面系统与开发环境

当时我的主力系统是 deepin。软件和驱动安装起来方便，软件包和源也好管理。界面用起来顺手，我能把更多时间花在工作上。

### 软件源和版本切换

我当时用过的 deepin 软件源如下。

```bash
deb [by-hash=force] https://mirrors.tuna.tsinghua.edu.cn/deepin panda main contrib non-free
```

这是 Kali 的软件源。

```bash
 deb http://mirrors.tuna.tsinghua.edu.cn/kali kali-rolling main contrib non-free
```

下面以 Python 为例。这里改动的是系统默认入口，涉及删除和重建链接，影响范围不止一个项目。

```bash
python                             # 查看当前系统默认python2版本

cd /usr/bin                       # 进入/usr/bin目录   

ls -l | grep python             # 显示所有名字中包含python的文件

sudo rm -rf python

sudo ln -s /usr/bin/python3 /usr/bin/python   # 把python的指向改为python3即可

python                             # 查看当前系统默认python3版本
```

### Git 基础环境

第一段记的是提交身份和 SSH 连接。用户名、邮箱对应提交记录，公钥和连接测试对应远程访问。

```bash
绑定用户：
git config --global user.name "xxx"
git config --global user.email "xxx@gmail.com"
设置SSH key：
ssh-keygen -t rsa -C "your_email@youremail.com" 

打开github，找到账户里面添加SSH，把id_rsa.pub内容复制到key里面。

测试命令：
ssh -T git@github.com
```

接下来是把本地项目传到 GitHub 的记录。中间穿插了一条带代理的克隆示例，后面几种下载地址也是分别举例，和新建仓库的步骤要分开读。

```bash
mkdir demo
cd demo
echo "# demo" >> README.md
git init //把这个目录变成Git可以管理的仓库
git clone https://github.com/AppCanOpenSource/666.git --config http.proxy='http://127.0.0.1:1080'  #更改socks5代理 http和https同理
#wget -e "http_proxy=http://192.168.18.11:7890" http://www.subversion.org.cn/svnbook/1.4/  也可以指定代理
git add README.md //文件添加到仓库
git add . //不但可以跟单一文件，还可以跟通配符，更可以跟目录。一个点就把当前目录下所有未追踪的文件全部add了（空目录不会被添加）
git status //查看当前工作区的状态（需提交的变更）
git commit -m "提交说明" //把文件提交到仓库
git remote add origin git@github.com:hxf0663/demo.git //关联远程仓库
git push -u origin master //将本地主分支推到远程(如无远程主分支则创建，用于初始化远程仓库)
git push origin master //将本地主分支推到远程主分支
下载操作：
git pull origin master //把远程库更改拉到本地仓库
git clone git@github.com:hxf0663/demo.git //克隆远程仓库到本地
git clone https://github.com/hxf0663/demo.git //克隆远程仓库到本地
git clone https://github.com/hxf0663/demo //克隆远程仓库到本地

git branch //列出，-d删除
```

### 安装 Java 和 Python

开头两行安装 Java 运行和开发环境。接下来的 Python 3.7.4 摘录从依赖写到编译，中间省去了源码解包、进入目录等衔接。末行是指定软件源的参数。

```bash
sudo apt-get install default-jre  //jre安装
sudo apt-get install default-jdk  //jdk安装
sudo apt install -y make build-essential libssl-dev  zlib1g-dev
sudo apt install -y libbz2-dev libreadline-dev libsqlite3-dev wget curl llvm
sudo apt install -y libncurses5-dev  libncurses5-dev xz-utils tk-dev
wget https://www.python.org/ftp/python/3.7.4/Python-3.7.4.tgz
./configure --enable-optimizations
make -j8 && sudo make altinstall
curl https://bootstrap.pypa.io/get-pip.py -o get-pip.py  //下载安装脚本
sudo python get-pip.py
yum install python-pip
pip install docker-compose
-i https://pypi.tuna.tsinghua.edu.cn/simple  #指定pip install 源
```

### 安装 Docker

Debian 的软件源、CentOS 的安装记录和启动报错后的处理混在了同一段。开头有特殊横线，重定向符和文件名也被隔开。结尾两行另记容器更新，和安装步骤分开看。

```bash
curl -fsSL https://download.docker.com/linux/debian/gpg | sudo apt-key add –
echo 'deb https://download.docker.com/linux/debian stretch stable'> 
curl -fsSL https://get.docker.com | bash -s docker --mirror Aliyun #centos 78 
/etc/apt/sources.list.d/docker.list
apt-get remove docker docker-engine docker.io containerd runc
apt-get install apt-transport-https  ca-certificates   curl  gnupg2  software-properties-common
apt-get update
sudo apt install docker-ce

mv daemon.json daemon.conf#重启报错去到/etc/docker下改名
或
1. 修改 /etc/docker/daemon.json
{ "storage-driver": "devicemapper" }
2. 修改 /etc/sysconfig/docker-storage
DOCKER_STORAGE_OPTIONS="--selinux-enabled --log-driver=journald --signature-verification=false"
#更新docker
docker run -d --name watchtower -v /var/run/docker.sock:/var/run/docker.sock containrrr/watchtower --cleanup
docker-compose pull && docker-compose up -d
```

### 开发环境里的常用操作

我喜欢把 Web 开发环境放在虚拟机里。既能让桌面系统清爽一些，也方便在环境出问题时恢复镜像。下面第一段是这套搭法，第二段说的是小程序和前端调试。

```bash
jetbrains系列的软件一套安装好，vim用不惯的用submit，web开发环境建议安装在一个虚拟的centos不需要gui，而且跟线上生产环境也更为接近。如果安装再主系统这会让它变得臃肿并且复杂，而且一旦发生灾难性故障，环境也是分分钟挂掉，关键问题是环境经常会出各种神奇的问题，解决起来浪费大量的时间。虚拟机中配置好环境在设置一个镜像备份出现问题的时候就可以直接恢复了。后期通过jetbrains全家桶SSH与SFTP的连接就可以高效的进行开发了。

小程序与前端开发调试推荐使用HBuilder X +微信开发者工具，多使用F12调试和ide的断点与个个中间件的错误日志排查问题。
```

在 Linux 桌面上，我最常用的是下面几款工具。

| 用途 | 工具 |
| --- | --- |
| 通过 FTP 传输文件 | FileZilla |
| 编写 PHP 代码 | PhpStorm |
| 编写 Python 代码 | PyCharm |
| 测试 API | Postman |
| 做性能测试 | Locust |
| 抓包和排查网络问题 | tcpdump |

以前的软件清单里还单列过 Web 测试。读自己应用的请求时，我把浏览器里的记录、Wireshark 里的协议和服务端日志分开对照。检查主机配置时还记过 Lynis。涉及测试账号、访问范围和报告的内容留在对应项目里，和日常桌面软件分开管理。

无线电相关的依赖安装记录也放在这里。

```text
无线电依赖：sudo apt-get install gnuradio gnuradio-dev gr-osmosdr gr-osmosdr  hackrf 
```

### 服务和网络管理

用 `systemctl` 管服务时，我把查看状态、立即启停、开机是否启动分开记。下面开头几行只列了子命令。

```
 status #查状态
 restart #重启
 start  #启动
 stop #停止
 enable   #开机自启
 disable  #开机关闭
 list-units #列出本机所有服务
systemctl set-default multi-user.target ##开机不开启图形
systemctl set-default graphical.target  ##开机启动图形
setterm                 ##文本界面设定color   

```

使用 `service` 时，查看各项服务状态的选项是 `--status-all`。下面的写法把横线和空格混在了一起。

```
service –status -all 
```

用 `nmcli` 管理网络。先看连接名，再对照两块网卡各自的地址。`192.168.229.143` 属于私有地址范围，`1.1.1.1` 不在私有地址范围内。两行旁边的 Public 和 Private 标注容易让人读反。

```sh
nmcli con show  #查网卡
nmcli con add con-name ens37 type ethernet ifname ens37#激活网卡
nmcli con modify ens33 ipv4.addresses 192.168.229.143/24 ipv4.gateway 192.168.229.2 ipv4.method manual autoconnect yes ##配置Public IP
nmcli con modify ens37 ipv4.addresses 1.1.1.1/24 ipv4.method manual autoconnect yes ##配置Private IP 
##生效
nmcli con up ens33
nmcli con up ens37
nmcli con show
```

## 服务器管理工具

我按手头要处理的事情来选工具。服务器资源允许时，面板可以省下不少重复操作。

- 做**系统管理**时，Ajenti 和 Webmin 可以用来配置 DNS、DHCP 等服务。单机也可以选 [宝塔](https://baota.sbs/)、[mdserver-web](https://github.com/midoks/mdserver-web)、支持离线部署的 [1Panel](https://github.com/1Panel-dev/1Panel)，或者手动搭 [LNMP](https://lnmp.org/install.html)。
- 需要**批量部署**时，我用 Ansible 或 [Semaphore](https://github.com/semaphoreui/semaphore)。**远程维护**时，如果只想传文件、跑几条命令，[BatchShell](http://www.batchshell.cn/) 很方便。SSH 客户端用过 Xshell、FinalShell 和 MobaXterm。
- 做**监控**时，我接触过 [Prometheus](https://yyzq.cf/?id=167)、Zabbix 和 Netdata。运维管理还有旗鱼云梯、云帮手和 phpStudy。VPS **探针**有哪吒和 ServerStatus，Linux 域控可以看看 [UCS](https://www.univention.com/)。
- 管理**容器**可以用 Portainer，搭建 Kubernetes 时可以选 kubeasz 或 KuboardSpray。项目的**自动发布**交给 Jenkins。
- 整理**日志**时，我留意过一款轻量工具 [Loki](https://blog.csdn.net/weixin_52270081/article/details/124801308)，也记下了 ELK、[SIEM Log360](https://www.manageengine.jp/products/Log360/) 和 [Splunk](https://www.splunk.com/zh-hans_cn/download/splunk-enterprise.html)。
- 我用 Navicat Premium 远程管理**数据库**。要在网页上管理 **Redis**，可以用 redis-manager。
- 做**服务优化和加速**时，我记下了百度云和 SuCloud 宿云的 CDN 服务，还留了 [Nginx](https://blog.csdn.net/houjinkai/article/details/81201027) 和 [Apache](https://www.cnblogs.com/jager/p/4371259.html) 两篇参考资料。
- 在 **Web 防护**方面，我接触过防火墙、百度 OpenRASP 和 GOODWAF。Windows 端的组合是火绒和 ESET。
- 我用 Keepalived 和 VRRP 做高可用。至于**负载均衡**，四层用 LVS 或 HAProxy，七层用 Nginx。Web 管理工具有 [haproxy-wi](https://github.com/hap-wi/roxy-wi) 和 nginxWebUI。

### 用 Nginx 和 Keepalived 做高可用

我考虑过两种搭法。

- 两台机器跑 HAProxy 和 Keepalived，后面再接两台 Nginx 服务器。
- 只用两台机器，每台都跑 Nginx 和 Keepalived。

我试过第二种，这里留一份[部署参考](https://cloud.tencent.com/developer/article/1923720)。安装部分先记软件包，再记离线编译。自启动那行用竖线连了两种写法，不能当作一条完整指令。

```sh
yum install -y keepalived  #安装keepalived 离线如下
# cd /usr/local/src
# tar -zxvf keepalived-1.2.18.tar.gz
# cd keepalived-1.2.18
# ./configure --prefix=/usr/local/keepalived
# make && make install
# mkdir /etc/keepalived
# cp /usr/local/keepalived/etc/keepalived/keepalived.conf /etc/keepalived/
# cp /usr/local/keepalived/etc/rc.d/init.d/keepalived /etc/init.d/
# cp /usr/local/keepalived/etc/sysconfig/keepalived /etc/sysconfig/
# ln -s /usr/local/sbin/keepalived /usr/sbin/
# ln -s /usr/local/keepalived/sbin/keepalived /sbin/
systemctl enable keepalived | chkconfig keepalived on #自启
vim /etc/keepalived/keepalived.conf #配置文件路径
```

读下面两段配置时，我会先把三个地址的末尾圈起来。`.133` 和 `.134` 各属于一台机器，只有 `.130` 在两段配置的 `virtual_ipaddress` 里都出现了。

[![一次 Keepalived 切换示意，虚拟 IP 192.168.50.130 从节点 A 的 192.168.50.133 转到节点 B 的 192.168.50.134](keepalived-vip.svg)](keepalived-vip.svg)

假设备机已经接管，客户端仍访问 `192.168.50.130`。变的是哪台机器持有这个地址。这样再看 `mcast_src_ip`，就好记多了，这里写的是各自的本机地址。

主节点（MASTER）的地址是 `192.168.50.133`。

```sh
# vi /etc/keepalived/keepalived.conf
! Configuration File for keepalived
global_defs {
	## keepalived 自带的邮件提醒需要开启 sendmail 服务。 建议用独立的监控或第三方 SMTP
	router_id liuyazhuang133 ## 标识本节点的字条串，通常为 hostname
} 
## keepalived 会定时执行脚本并对脚本执行的结果进行分析，动态调整 vrrp_instance 的优先级。如果脚本执行结果为 0，并且 weight 配置的值大于 0，则优先级相应的增加。如果脚本执行结果非 0，并且 weight配置的值小于 0，则优先级相应的减少。其他情况，维持原本配置的优先级，即配置文件中 priority 对应的值。
vrrp_script chk_nginx {
	script "/etc/keepalived/nginx_check.sh" ## 检测 nginx 状态的脚本路径
	interval 2 ## 检测时间间隔
	weight -20 ## 如果条件成立，权重-20
}
## 定义虚拟路由， VI_1 为虚拟路由的标示符，自己定义名称
vrrp_instance VI_1 {
	state MASTER ## 主节点为 MASTER， 对应的备份节点为 BACKUP
	interface eth0 ## 绑定虚拟 IP 的网络接口，与本机 IP 地址所在的网络接口相同， 我的是 eth0
	virtual_router_id 33 ## 虚拟路由的 ID 号， 两个节点设置必须一样， 可选 IP 最后一段使用, 相同的 VRID 为一个组，他将决定多播的 MAC 地址
	mcast_src_ip 192.168.50.133 ## 本机 IP 地址
	priority 100 ## 节点优先级， 值范围 0-254， MASTER 要比 BACKUP 高
	nopreempt ## 优先级高的设置 nopreempt 解决异常恢复后再次抢占的问题
	advert_int 1 ## 组播信息发送间隔，两个节点设置必须一样， 默认 1s
	## 设置验证信息，两个节点必须一致
	authentication {
		auth_type PASS
		auth_pass 1111 ## 真实生产，按需求对应该过来
	}
	## 将 track_script 块加入 instance 配置块
	track_script {
		chk_nginx ## 执行 Nginx 监控的服务
	} #
	# 虚拟 IP 池, 两个节点设置必须一样
	virtual_ipaddress {
		192.168.50.130 ## 虚拟 ip，可以定义多个
	}
}
```

备用节点（BACKUP）的地址是 `192.168.50.134`。对着主节点看，两边的虚拟路由编号相同，网卡名和优先级却各有各的值。

```sh
# vi /etc/keepalived/keepalived.conf
! Configuration File for keepalived
global_defs {
	router_id liuyazhuang134
}
vrrp_script chk_nginx {
	script "/etc/keepalived/nginx_check.sh"
	interval 2
	weight -20
}
vrrp_instance VI_1 {
	state BACKUP
	interface eth1
	virtual_router_id 33
	mcast_src_ip 192.168.50.134
	priority 90
	advert_int 1
	authentication {
		auth_type PASS
		auth_pass 1111
	}
	track_script {
		chk_nginx
	}
	virtual_ipaddress {
		192.168.50.130
	}
}
```

我把检测脚本放在 `/etc/keepalived/nginx_check.sh`，并在 `keepalived.conf` 中引用它。脚本发现 Nginx 停止后先尝试启动。如果仍然起不来，就结束本机的 Keepalived 进程，让虚拟 IP 切换到备用节点。

下面两次统计进程时，选项前的横线写法不一致。图里展示的是预期的接管关系。

```sh
# vi /etc/keepalived/nginx_check.sh
#!/bin/bash
A=`ps -C nginx –no-header |wc -l`
if [ $A -eq 0 ];then
/usr/local/nginx/sbin/nginx
sleep 2
if [ `ps -C nginx --no-header |wc -l` -eq 0 ];then
	killall keepalived
fi
fi
```

### ProxySQL 配置

这段以已有主从库和 ProxySQL 为前提。写组编号是 1，读组编号是 0。先对照组号和服务器，再看监控记录、用户和查询规则。示例里两条规则的匹配范围有重叠，不能只按写在纸上的先后推断分流结果。授权和口令也只作旧例保留。

```shell
##前置条件需要安装mysql服务端与proxysql并配置好读写分离
#先主从库创建账户并设置权限，这个权限可能设置%尽量对应host
create user 'monitor'@'%' identified with mysql_native_password by 'Monitor@123.com';
grant all privileges on *.* to 'monitor'@'%' with grant option;
create user 'proxysql'@'%' identified with mysql_native_password by '123456';
grant all privileges on *.* to 'proxysql'@'%' with grant option;
FLUSH PRIVILEGES;
#下面都是配置proxysql
mysql -uadmin -padmin -h127.0.0.1 -p6032
#创建组ProxySQL会根据server的read_only的取值将服务器进行分组。read_only=0的server，master被分到编号为1的写组，read_only=1的server，slave则分到编号为0的读组

insert into mysql_replication_hostgroups (writer_hostgroup,reader_hostgroup,comment) values (1,0,'proxy');
load mysql servers to runtime;
save mysql servers to disk;
select * from mysql_replication_hostgroups;
#加主节点
 insert into mysql_servers(hostgroup_id,hostname,port) values (1,'10.2.0.6',3306);
 insert into mysql_servers(hostgroup_id,hostname,port) values (0,'10.2.0.7',3306);
 load mysql servers to runtime;
  save mysql servers to disk;
  select * from mysql_servers;
#对应监控账户
use monitor
set mysql-monitor_username='monitor';
set mysql-monitor_password='Monitor@123.com';
load mysql variables to runtime;
save mysql variables to disk;
#状态检查
select * from monitor.mysql_server_connect_log;
#对外vip端口与账号
insert into mysql_users (username,password,default_hostgroup,transaction_persistent) values ('proxysql','123456',1,1);
load mysql users to runtime;
save mysql users to disk;
## 添加读写分离规则
insert into mysql_query_rules(rule_id,active,match_pattern,destination_hostgroup,apply) values(3,1,'^select .* for update$',1,1);
insert into mysql_query_rules(rule_id,active,match_pattern,destination_hostgroup,apply) values(2,1,'^select',0,1);
load mysql query rules to runtime;
save mysql query rules to disk

```

### 数据分析和存储

做 BI 分析时，我接触过 FineBI 和 Power BI。存储方面有 MinIO（S3）、Samba、NAS 和 SAN，我也接触过 Windows 上的 iSCSI 部署。

> 这是 Linux 连接共享存储的旧记录。开头假设的服务器地址和连接命令里的地址不同。末尾刚建完分区，格式化目标却写成了整盘。两处都不能直接套用。

```bash
##假设已配置好共享存储服务器，IP为10.211.55.18。
##配置iscsi连接共享存储
yum install -y iscsi-initiator-utils*
##输出targetname
iscsiadm -m discovery -t st -p 20.27.178.253
##连接共享存储
iscsiadm -m node -o new -T iqn.1991-05.com.microsoft:t1-test-target -p 20.27.178.253:3260 ##手动创建新的连接
iscsiadm -m node -T iqn.1991-05.com.microsoft:t1-test-target -p 20.27.178.253 -l
##开机映射
iscsiadm -m node -T iqn.1991-05.com.microsoft:t1-test-target -p 20.27.178.253 --op update -n node.startup -v automatic  
###parted对网络盘分区
parted /dev/sdc  #对/dev/sdc进行分区，lsblk和fidsk -l可以查看
print    #打印信息，从中可以看出这个磁盘大小和分区格式
mklabel gpt   
mkpart primary 0% 100%
print #从中可以看出这个磁盘分区格式已经变了成GPT了
mkfs.xfs /dev/sdc##后续格式化然后挂载就行
```

部署 PHP 或 Java 环境时，我还用过支持离线安装的 [OneinStack](https://oneinstack.com/)。

### 服务器初始化配置

开头是 CentOS 7 软件源和缓存，中间是常用依赖，后半段以 Oracle 12c 为例记离线包。注释里的 npm 和实际的 RPM 包混在了一起，包名占位符也有拼写问题。末行会忽略依赖并强制安装，尤其要留意目标系统是否匹配。

```bash
#安装下载yum源
wget -O /etc/yum.repos.d/CentOS-Base.repo http://mirrors.aliyun.com/repo/Centos-7.repo
#下载epel源
wget -O /etc/yum.repos.d/epel.repo http://mirrors.aliyun.com/repo/epel-7.repo
#清空原本yum缓存
yum clean all 
#生成新的阿里云的yum缓存，加速下载预热数据
yum makecache
#补齐
yum install epel-release bash-completion bash-completion-extras
#常用工具包与依赖
yum  install "Development Tools"
yum install epel-release
yum  install net-tools lrzsz wget url 
yum install libpcap-devel tc-devel
#离线整合npm资源以Oracle12c为例
repotrack binutils compat-libcap1 compat-libstdc++-33 compat-libstdc++-33.i686 glibc glibc.i686 \
  glibc-devel glibc-devel.i686 ksh libaio libaio.i686 libaio-devel libaio-devel.i686 libX11 libX11.i686 \
  libXau libXau.i686 libXi libXi.i686 libXtst libXtst.i686 libgcc libgcc.i686 libstdc++ libstdc++.i686 \
  libstdc++-devel libstdc++-devel.i686 libxcb libxcb.i686 make nfs-utils net-tools smartmontools sysstat \
  unixODBC unixODBC-devel gcc gcc-c++ libXext libXext.i686 zlib-devel zlib-devel.i686 unzip wget vim epel-release
  #yum也可以 使用downloadonly选项的时候记得把原有的依赖先卸载掉不然不会下载remove
  yum install --downloadonly --downloaddir=/path/to/download <pacjage -name>
  yum localinstall *.rpm -y ##安装
#查看包是否安装没有的话需要手动npm -ivh安装
yum list installed 
rpm -qa | grep libaio
#强制安装rpm包U 升级 i安装 这里要注意原rpm的包一定要和目标环境一致如果不一致会出现系统功能故障
rpm -Uvh *.rpm --nodeps --force
```

### 本地 YUM 源

这里仅摘了挂载镜像和重建缓存的部分，软件源指向哪个目录没有写在这两行里。

```shell
mount -o loop /tmp/image.iso /mnt/cdrom #-o loop 吧镜像当做磁盘挂载
yum clean all && yum makecache #清除与重建缓存
```

### 用 NFS 共享局域网目录

前面是服务器导出目录，后面是客户端查询和挂载。原例的导出目录和挂载时的远端路径不同，要分开核对。

```shell
yum install nfs-utils
vim /etc/exports##写入 /home/cdrom <共享网段>/8(rw,sync)
service nfs restart
showmount -e 192.168.17.81  #客户端查询
mount <nfs服务器>:/opt/ky01 /mnt/cdrom#客户端挂载nfs最后和上面一样更改一下yum本地源就行
```

### Nginx 配置模板

先看两个监听端口。80 端口把请求转到 HTTPS，443 端口处理证书、日志和反向代理。后端地址是占位符，片段中也没给出 `$connection_upgrade` 的定义。

```nginx
# =========================================================
# Server 1: HTTP (80) -> 强制跳转 HTTPS
# =========================================================
server {
    listen 80;
    server_name api.xlmy.net;


    # 其他所有流量跳转到 HTTPS
    location / {
        return 301 https://$host$request_uri;
    }
}

# =========================================================
# Server 2: HTTPS (443) -> 反向代理核心业务
# =========================================================
server {
    listen 443 ssl http2;
    server_name api.xlmy.net;

    # --- SSL 极简配置  ---
    ssl_certificate     /www/server/panel/vhost/cert/api.xlmy.net/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/api.xlmy.net/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    # --- 日志配置 ---
    access_log  /www/wwwlogs/api.xlmy.net.log;
    error_log   /www/wwwlogs/api.xlmy.net.error.log;

    # --- 反向代理配置 ---
    location / {
        # 修改这里：填写 B 主机的 IP 和端口
        proxy_pass http://B主机IP:830; 
        
        # 传递域名和真实IP给后端 (必须)
    	proxy_set_header X-Real-IP $remote_addr;
    	proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    	proxy_set_header REMOTE-HOST $remote_addr;
   		proxy_set_header Upgrade $http_upgrade;
    	proxy_set_header Connection $connection_upgrade;

        # --- 你要求的超时配置 ---
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_read_timeout 300s;
        
        # 防止由后端错误导致的 Nginx 报错中断
        proxy_next_upstream error timeout invalid_header http_500 http_502 http_503 http_504;
    }

    # --- 安全配置：禁止访问敏感文件 ---
    location ~ ^/(\.user.ini|\.htaccess|\.git|\.env|\.svn|\.project|LICENSE|README.md) {
        return 404;
    }
}
```

## 日常排查与维护

### 带宽和进程

如果是带宽突然占满，先看哪块网卡上有流量。如果要找出哪个程序在占用资源，再对着进程列表和端口看。

我用 iftop 看网络带宽。当时在 CentOS 上是从[项目网站](http://www.ex-parrot.com/~pdw/iftop/)下载源码包，再用 make 编译。末行的网卡名写作 `etho`，网段选项之后也没有写具体范围。

```
yum install flex byacc  libpcap ncurses ncurses-devel libpcap-devel

tar zxvf iftop-0.17.tar.gz

cd iftop-0.17

./configure

make && make install

//日常用法 i 指定网卡，P使host信息及端口信息默认就都显示，F指定网段监控，b使流量图形条默认就显示
iftop -i etho -P -F
```

排查进程时，我把 `ps`、`top`、`netstat` 和 `ss` 的结果放在一起看。这里留一份[用法参考](https://www.cnblogs.com/hunttown/p/5452253.html)。

```bash
ps -ef 查找主进程 
ps -aux --sort -pcpu,-pmem | grep name | head -n 10
//查询所有的进程并进行排序后面用-指定排序规则 管道筛选与name相关的进程 管道筛选出前10条
ps -TSmp  pid 搜索进程的线程并列出Sid等其他信息
ps -axfj 列出所有进程并显示各种id号树结构显示

netstat -antlp或-anulp ##查看tcp或udp的端口监听
netstat -tunlpa |grep 端口号 ##查看端口对应的程序

ss -lspa##查看socks套字节信息后面+t查看tcp +u查看udp

top ##-p pid 筛选进程 M 内存占比排序、C显示路径、P cup占比排序（默认）、N 以PID排序、q 退出

```

排查时，我会把进程、文件、权限和启动项放在一起核对。这里既有只读检查，也有停止进程、改权限和删除文件的速记。末尾关于删除父目录的文字有歧义，尤其不能据此删除系统目录。

```text
kill -STOP 先尝试停止进程
killall -9 name 关闭与name相关的进程
kill -9 -pid  关闭pid进程组
pkill -s sid 杀掉session组, 配合ps -axuf查看sid
whereis和which命令查找此进程文件位置并且检查/root/.ssh或用ls -l /proc/{pid号}/exe查看pid所在的进程
find 路径 -name 文件没  查文件是否存在
crontab -l查看是否有定时任务可疑的通过-rf删除
chattr +ia -ia 开启解除锁定i权限
chmod –R 权限设置 777 000 
history 查看历史记录
rkhunter --check  查毒
chkconfig iptables on 防火墙开启
systemctl stop ？ 停止某服务
rm 删除与病毒相关的父目录/etc，检查/root/.ssh/路径的ssh文件
ls -l  /etc/init.d   查看启动项 
```

### 用 tcpdump 分析网络流量

在自己维护的网络里排查时，先看抓取的是哪块网卡、哪一类流量。

```
c捕获多少包，nn显示端口，i指定网卡，dst到，and拼接， src指定ip。
tcpdump -c 10 -nn -i eth0 tcp dst port 22  #
tcpdump -c 10 -nn -i eth0 icmp and src 192.168.100.62
```

再看包里的具体内容。下面的例子仍是一次抓取，没有指定要读取的抓包文件。

```
-XX：输出包的头部数据	
tcpdump -c 2 -q -XX -vvv -nn -i eth0 tcp dst port 22

```

下面记的是从文件末尾 10 行开始跟踪新增内容。这里按文本行计数，一行不一定对应一个数据包。

```
tail -10f /文件名 
```

### 内存和进程状态

下面两行都从 `ps` 输出里筛选记录。第一行按内存占用排序取第一条。第二行带有粘连的选项和弯引号，取的还是父进程编号。它可能误伤父进程，不能当作清理僵尸进程的通用办法。

```shell
    ps -aux| grep -v "USER" |sort -n -r -k 4 |awk 'NR==1{ print $0}' #查看内存占用最大的进程

    ps -e -o ppid,stat|grep Z|cut-d ””  -f2|xargs kill -9 # 关闭僵尸进程
```

看进程列表时，我先看表示状态的大写字母，再看后面有没有附加标记。

| 状态 | 含义 |
| --- | --- |
| `D` | 不可中断的睡眠，常见于等待 I/O 的进程 |
| `R` | 正在运行，或已在运行队列中等待调度 |
| `S` | 可中断的睡眠，正在等待某个条件成立或收到信号 |
| `T` | 进程已停止运行 |
| `W` | 正在换页，见于早期内核 |
| `X` | 进程已死亡 |
| `Z` | 僵尸进程。进程已经终止，仍在等待父进程回收 |

看完主状态，再看紧跟着的小写字母或符号。比如大写 S 说的是睡眠状态，小写 s 另有含义，表示会话首进程。

| 附加标记 | 含义 |
| --- | --- |
| `<` | 优先级较高 |
| `N` | 优先级较低 |
| `L` | 有页面锁定在内存中 |
| `s` | 会话首进程 |
| `l` | 多线程进程 |
| `+` | 属于前台进程组 |

原笔记在 T 旁记了 `SIGSTOP`、`SIGSTP`、`SIGTIN` 和 `SIGTOU`，其中有些名称的拼写还需核对。在 Z 旁记的是 `wait4()`，多线程一项还提到了 `CLONE_THREAD` 和 NPTL 的 pthreads。

用 `free -m` 查看内存占用。`vmstat x` 里的 `x` 表示每隔多少秒更新一次数据。

下面三种取值对应不同的缓存范围，最后一种合并了前两种。读到这里，要分清文件缓存和进程占用的内存。

```bash 
sync     #先将内存刷出，避免数据丢失
echo 1 > /proc/sys/vm/drop_caches #释放pagecache
echo 2 > /proc/sys/vm/drop_caches #释放dentry和inode
echo 3 > /proc/sys/vm/drop_caches #释放pagecache、dentry和inode
```

再看两个用 nohup 运行 Shell 命令的例子。避免挂断和转到后台是两件事，第一行没有单独写出后台运行标记。

```bash
nohup wget site.com/file.zip  //该指令表示不做挂断操作，后台下载
nohup ping -c 10 baidu.com  //会在同一个目录下生成一个名称为 nohup.out 的文件，其中包含了正在运行的程序的输出内容
```

### 用 perf 找出 CPU 时间花在哪里

CPU 占用过高时，我一般先用 `top` 或 `htop` 找出占用最高的进程。要弄清这个进程把时间花在哪个函数上，还得看调用栈。下面是用 `perf` 采集堆栈的记录。

开头注释用 30 秒解释采样时长。下面两条实际记录分别是 120 秒和 60 秒，前一条看系统调用，后一条采指定进程的调用栈。

```shell
##perf record表示记录，-F 99表示每秒99次，-p 25633是进程号 -a全部，-g表示记录调用栈，sleep 30则是持续30秒，参数信息可以视情况调整，-e是使用内置模块分析。生成的数据采集文件在当前目录下，名称为perf.data
perf list #列出可用模块
#了解进程的内存使用情况，找到内存泄漏的原因。brk(),mmap() 或者是用memory:malloc,free程序分析内存
 perf record -e syscalls:sys_enter_brk -a -g -- sleep 120
#直接采样程序的堆栈数据用于CPU分析
 perf record -F 99 -p 25633  -g -- sleep 60 
```

我用 [FlameGraph](https://github.com/brendangregg/FlameGraph.git) 里的 `stackcollapse` 脚本整理 `perf` 的采样结果，再把数据画成火焰图。

```shell
##使用脚本perf解析堆栈信息到文件
perf script -i /root/perf.data > /root/perf.unfold
##用 stackcollapse-perf.pl 将 perf 解析出的内容 perf.unfold 中的符号进行折叠
./stackcollapse-perf.pl /root/perf.unfold > /root/perf.folded
##生成火焰图
./flamegraph.pl /root/perf.folded > /root/perf.svg
##火焰图生成一句话
perf script | ../FlameGraph/stackcollapse-perf.pl  | ../FlameGraph/flamegraph.pl > mygraph.svg

```

假设一共采集了 100 个 CPU 样本。最下层的 `main` 占满整行。往上一层，调用栈经过 `render` 的有 70 个，经过 `save` 的有 30 个。再看 `render` 上方，70 个样本中有 45 个经过 `layout`，另外 25 个经过 `paint`。

[![CPU 火焰图示例，main 占全部 100 次采样，render 和 save 占 70 和 30 次，render 上面是 45 次 layout 和 25 次 paint](cpu-samples.svg)](cpu-samples.svg)

如果把 `render` 和 `layout` 的宽度加在一起，就把同一批样本算了两遍。我会先找宽的那一块，再沿着它往上看，找出采样时真正运行到的函数。想试试放大某条调用栈，可以打开 [Brendan Gregg 的交互示例](https://www.brendangregg.com/FlameGraphs/cpuflamegraphs.html)。

- 横轴表示采样数。一个函数越宽，说明被采样的次数越多。合并后的调用栈按字母顺序排列，横向位置不表示时间先后。
- 纵轴表示调用栈的深度。每层是一个函数，顶部是采样时正在执行的函数，下面是逐层调用它的父函数。

### 文本处理

处理项目里的文字，我经常要查找、替换和统计。下面两条 `find` 把普通文件和目录两种类型条件同时加在同一对象上，和注释里想找出含指定文字的文件不一致。

```sh
grep -rn "内容"  查找文本.txt  #r操作目录n显示行数,通常与管道符一起使用快速检索输出内容
sed -i 's/192.168.1.1\/index.php/1.1.1.1\/index.htm/g' tcp.sh #-i参数表示直接修改文件,不输出到终端。's'表示替换,'g'表示全局替换 ，\用来转义特殊符号
find . -type f -type d -exec grep -l "hello" {} \;  # 查询当前目录下所有包含hello字符的文件，f代表文件 d代表目录
find . -type f -type d  | xargs grep "hello" #同上执行更高效 通过 xargs 的处理，换行和空白将被空格取代
wc #查看行数，字节，字数
```

### 文件同步和备份

我常用 Syncthing 和 FreeFileSync 做跨平台备份，也会用到 FTP 和历史版本功能。下面是 `rsync` 的传输记录。第二行列了多个路径，还带有删除选项，不能只看“反向同步”几个字就调换目录。

```sh
rsync -av  /home/o1/oracle_da/ o2@10.2.0.5:/home/o2/oracle_da  --progress #同步文件夹不需要一致，最后--是看进度
rsync -av --delete /源文件/  /目标目录/ root@192.168.4.207:/目标目录/  #反向同步调换方向
scp  o2/* o1@10.2.0.4:/home/o1/ #scp同样也可以传输 -r带目录
```

### 磁盘管理

先记下 `ln` 的用法。两行指向同一目录，链接放置的位置不同。创建符号链接用 `-s`，下面的横线是排版字符。

```bash
ln –s  /var/www/test  test \\当前路径创建test 引向/var/www/test 文件夹 
ln –s  /var/www/test   /var/test  \\创建/var/test 引向/var/www/test 文件夹 
```

检查磁盘 I/O。

```shell
iostat 2 1  #2=频率 1=次数 -X详细
iotop #类似top
```

下面是刷新磁盘信息的记录。先看主机编号，再看设备编号。中间列出的两串编号是当时的返回结果。

```bash
ls /sys/class/scsi_host

echo "- - -" > /sys/class/scsi_host/host0/scan

echo "- - -" > /sys/class/scsi_host/host1/scan

echo "- - -" > /sys/class/scsi_host/host2/scan

ls /sys/class/scsi_device

出现 0:0:0:0 1:0:0:0 (此结果因不同配置，结果不同)

执行：echo 1 > /sys/class/scsi_device/0:0:0:0/device/rescan

执行：echo 1 > /sys/class/scsi_device/1:0:0:0/device/rescan

```

### 挂载新磁盘扩容

这段记的是给目录挂一块新盘。先看新磁盘的路径，后面创建分区时还会用到这个设备名。

```
fdisk -l  //分区/查看分区
fdisk /dev/sdc //这里写上一步的磁盘路径
```

交互时输入 `n` 并回车，新建一个分区。再输入 `p` 并回车，选择主分区。输入 `m` 可以查看帮助。我当时沿用后续默认值，最后用 `w` 保存。这个例子创建的是第一个分区，后续格式化的设备是 `/dev/sdc1`。

**这里的格式化和挂载记录不能连用。** 格式化写的是 XFS，挂载命令指向 `/Ddata`，而创建目录和永久挂载条目写的是 `/home`，文件系统又写成了 ext3。

```shell
mkfs.xfs  /dev/sdc1           #格式化分区 -f强制

mkdir  /home                #建立挂载点，建议挂在对应软件的根目录

mount /dev/sdc1 /Ddata    　　　　　#挂载硬盘

vim /etc/fstab                #挂载永久生效 ext3 ext4  xfs  1 1
***************
/dev/sdc1               /home                 ext3    defaults        0 0
***************
mount -a   #刷新挂载
```

如果要删除分区，记得一并检查 `/etc/fstab`，移除之前写入的永久挂载信息。下例把分区路径也写在了分区工具后面，交互记录末尾还多出一次删除选择，不能据此确定操作对象。

```
umount -v /dev/sdc1    #卸载磁盘
fdisk /dev/sdc1      #删除分区
m  
d  
1  
d  
```

### 虚拟机和云环境下的 XFS、LVM 扩容

这里把磁盘分区、LVM 物理卷、逻辑卷和文件系统分开看。第一份记录用的是已有的第二个分区，没有展开调整分区大小的过程。末尾两行分别适用于 XFS 和 ext4，只看与文件系统相符的那一行。

```sh
lsblk#查分区
partprobe #识别新磁盘大小
pvresize /dev/sda2 #扩展物理卷 (PV)
lvextend -l +100%FREE /dev/mapper/rl-root  #扩容LV逻辑卷
xfs_growfs /  #扩展到XFS更目录系统
resize2fs /dev/mapper/rl-root #扩展到EXT4更目录系统
```

我更常用第二种做法。这个例子要看第五个分区，先确认它的大小变化，再看物理卷和逻辑卷。最后一行带了调整文件系统的选项，用到这里，要先看文件系统的实际大小。

```bash
lsblk #查分区
sgdisk -e /dev/sda #刷新主分区表
parted /dev/sda resizepart 5 100% #将5号分区（LVM 分区）扩展这一步很关键扩展后需确保sda5的 SIZE 已经变成了 60G+
pvresize /dev/sda5# 扩容 LVM 物理卷
lvextend -l +100%FREE /dev/mapper/rl-root -r #扩容LV逻辑卷 扩展xfs和ext4和上面一致
```

另一个场景是增加一块磁盘来扩展 LVM。下面把格式化和创建物理卷写在了同一分区上，前后用途冲突，有覆盖数据的风险。这一段只用来辨认新盘、卷组和逻辑卷的关系。

```bash
fdisk  /dev/sdb #初始化新盘分区-n p 1 w
fdisk /dev/sdb #更改分区模式为LVM-t 8e w
mkfs -t xfs /dev/sdb1 #格式化新分区 lvs可以查看vg卷组
pvcreate /dev/sdb1#创建pv物理卷
vgextend centos /dev/sdb1#吧pv添加进vg卷组中
lvextend -l +100%FREE /dev/mapper/centos-root #卷组为使用的卷添加到lv逻辑卷
xfs_growfs /dev/mapper/centos-root #同步到系统
```

需要图形界面时，我会用 GParted 或 Webmin。

```
先删除swap分区->拖动Resize->创建swap->复制uuid->改/etc/fstab 
```

### 对照备份和日志排查改动

先用 `diff` 比较 Web 目录和备份目录。`-r` 用于递归比较。

```text
    diff -r webdir webdir_bak 
```

再用 `find` 按时间和文件类型缩小范围。当时记下的两个时间参数是 `mtime` 和 `ctime`。下例只写了前者，文件名模式前缺少匹配条件。

```text
    find /var/www/html -mtime +0 "*.jsp"
```

接着查启动项。前面几行列出要核对的位置，最后一行会写入配置，和查看已有内容的操作分开读。

```bash
cat /etc/rc.local            排查rc.local文件中 开启后启动需确保文件有 +x 权限且带有 #!/bin/bash 头
ls /etc/init.d               排查init.d目录下添加的自启动脚本 开机按运行级别（Runlevel）执行一次
ls /etc/profile.d            排查profile.d目录下添加的自启动脚本 每次用户登录或打开新交互式 Shell 时
chkconfig --list             centos系统列出自启动项
#列子添加系统变量并设置为脚本添加到启动项
echo 'export M365_LISTEN="0.0.0.0:4141"' | sudo tee /etc/profile.d/m365.sh >/dev/null && source /etc/profile.d/m365.sh
```

下面是添加启动项的例子。

> 如果原来的 `/etc/rc.local` 里已经有其他命令，就不要直接覆盖。用 `sudo nano /etc/rc.local` 打开，把 `M365_LISTEN="0.0.0.0:4141" nohup /home/usnat/m365-copilot2api-linux-amd64 >/home/usnat/m365.log 2>&1 &` 粘贴到 `exit 0` 的上一行即可。

```bash
# 1. 写入 /etc/rc.local（若文件不存在则自动创建并加上 #!/bin/bash 头）
sudo tee /etc/rc.local >/dev/null <<'EOF'
#!/bin/bash
M365_LISTEN="0.0.0.0:4141" nohup /home/usnat/m365-copilot2api-linux-amd64 >/home/usnat/m365.log 2>&1 &
exit 0
EOF

# 2. 赋予执行权限（确保程序和 rc.local 都能运行）
sudo chmod +x /etc/rc.local /home/usnat/m365-copilot2api-linux-amd64

# 3. 启用 rc-local 兼容性（适配 Ubuntu/Debian 等现代系统）
sudo systemctl enable rc-local 2>/dev/null || true


```

要让两个文件的时间戳一致，我记下了 `touch -r test.txt test2.txt`。指定时间戳的例子是 `touch -t 201605171210.20 test.txt`。中文文件名显示乱码时，我还会检查默认语言。

```shell
yum install cjkuni-ukai-fonts #先安装一个中文字体apt-get install ttf-wqy-zenhei
export LANG="en_US.UTF-8" ##英文
export LANG="zh_CN.UTF-8"#中文
vim /etc/locale.conf  ###编辑配置文件然后more永久更 改update-locale LANG=zh_CN.UTF-8
```

用 `rm` 删除的文件如果还被进程打开，有时能尝试找回。下面的筛选词为空，目录切换和列文件也连成了管道，不能据此断定已经定位到目标。要恢复多个目录时，我还记下了 extundelete。

```shell
lsof |grep "" #查看谁再使用文件记住id
cd /proc/$id/fd |ls -l #定位文件然后用cp 序列号拿出文件
```

### 系统日志和磁盘用量

我习惯用 `tail -10f` 跟踪日志。先看分区和日志各用了多少空间。

```text
	df -Th 
	journalctl --disk-usage 
```

这两行记的是清理已有的归档日志，一行按两天算，一行按 500 MB 算。要让限制长期生效，还得看下面的配置文件。

``` 
journalctl --vacuum-time=2d  

journalctl --vacuum-size=500M
```

持久化配置写入 `/etc/systemd/journald.conf`。这里另举了 16M 的例子。

```text
	SystemMaxUse=16M
	ForwardToSyslog=no
```

查登录记录时，我常用 `last`、`lastlog`、`lastb` 和 `who`，分别核对登录历史、最近一次成功登录、失败记录和当前登录用户。不同发行版的日志路径会有差异，下面是我当时常查的位置。

| 日志或记录文件 | 我会查看的内容 |
| --- | --- |
| `/var/log/boot.log` | 系统启动过程中的事件和自检信息 |
| `/var/log/lastlog` | 各用户最近一次成功登录的时间和来源 IP，用 `lastlog` 查看 |
| `/var/log/messages` | 系统和服务的运行消息、错误信息 |
| `/var/log/secure` | 用户和用户组的变更、登录认证等安全事件 |
| `/var/log/btmp` | 登录失败的用户名、时间和来源 IP |
| `/var/log/syslog` | 系统日志，排查故障时重点看警告和错误 |
| `/var/log/wtmp` | 登录、注销、开机和关机记录，用 `last` 查看 |
| `/var/run/utmp` | 当前登录用户的信息，`who`、`w`、`users` 和 `finger` 等命令会用到 |

### MySQL 日志

我用 mycli 做命令补全。这里第一行把基本信息导出到文件，后面三行分别查错误日志、慢查询日志和通用日志的位置。

```
基本信息导出: mysql -uroot -p -S /opt/data/mysql.sock  -e "\s;show global variables;" > /tmp/msyql_baseinfo.txt
错误日志文件路径:  show variables like 'log_error';
慢日志: show variables like 'slow_query_log_file';
日志路径: show variables like 'general_log_file';
```

先看正在执行的 SQL。

```
show processlist; 

```

调试结束后记得关闭 SQL 日志，以免把磁盘写满。我遇到过的日志路径是 `/home/root/mysql/data/mysql/general_log.CSV`。

```
SET GLOBAL log_output = 'TABLE';SET GLOBAL general_log = 'ON'; 
SET GLOBAL log_output = 'FILE'; SET GLOBAL general_log = 'OFF';  //日志关闭
```

### Nginx 日志

我一般先看 `/usr/local/nginx/logs/`、`/var/log/nginx` 和 `/www` 下面的目录。这三行依次统计来源地址、指定地址访问的路径和响应状态。列号对应的是示例里的日志格式。

```
cat access.log | awk '{print $1}'|sort |uniq -c |sort -n -k 1 -r|more #ip访问量统计
cat access.log|grep '103.213.96.234'|awk '{print $7}'|sort | uniq -c |sort -n -k 1 -r |more ##ip访问的路径
cat access.log|awk '{print $9}' |sort|uniq -c |more ##打印响应
```

### 控制服务器的出站流量

有些个人服务器按流量计费。为了避免流量异常或 DDoS 造成额外开销，我记下了一个定时检查出站流量的应急脚本，原意是累计超过 1 TB 时重置计数并关机。

**脚本里有实际的关机操作。** 取数时去掉了单位，再把数值统一放大。输出字段和计量单位一旦不同，判断就可能偏离 1 TB，不能把这个阈值当作已经验证过的计费上限。

```bash
#!/bin/bash
yum install vnstat -y
# 你的流量限制（单位：GB）
LIMIT=1024000  # 将GB转换成MB，再乘以1000

# 获取当前的出站流量（去掉单位，并转换成整数）
OUTGOING=$(vnstat -i eth0 --oneline | awk -F ";" '{gsub(/[a-zA-Z]/,"",$10); printf "%.0f", $10 * 1000}')

# 初始化网络接口根据实际情况修改我是eth0
vnstat -u -i eth0

# 如果流量超过限制
if (( OUTGOING > LIMIT )); then
  # 重置vnstat数据
  vnstat -i eth0 --delete --force
  vnstat -i eth0 --create
  # 重启vnstat服务
  systemctl restart vnstat
  # 关闭机器
  shutdown -h now
fi
```

用 `crontab -e` 编辑定时任务，每 30 分钟检查一次，每月 1 日重置计数。加上 `@reboot` 可以在开机时执行。

```bash
*/30 * * * * /home/jp1/script.sh
0 0 1 * * vnstat --delete --force && vnstat --create
```

定时检查和开机运行是两件事。下面改用服务来记录开机启动的设置，脚本路径留的是占位符。

```bash
sudo nano /etc/systemd/system/start_script.service   ##创建一个定时服务start_script
```

写入服务配置。

```bash
[Unit]
Description=Start Script Service
After=network.target

[Service]
ExecStart=/path/to/your/start_script.sh  ##自己的脚本目录

[Install]
WantedBy=default.target
```

设置自启动，启动服务并查看状态。

```bash
sudo systemctl enable start_script.service
sudo systemctl start start_script.service
sudo systemctl status start_script.service
```

我平时用 Azure 较多，也试过用自动化账户安排虚拟机的关机和启动，节省费用。下面这段记录的是启动操作。

```shell
# 使用系统分配的托管标识连接到Azure,需要先创建一个系统托管标识给自动化资源
Connect-AzAccount -Identity

# 定义虚拟机的资源组和名称
$ResourceGroupName = "dom"
$VmName = "t1"

# 启动虚拟机
Start-AzVM -Name $VmName -ResourceGroupName $ResourceGroupName
```

## 我常用的运维脚本

### 初始化服务器

不装面板时，我会用 kejilion.sh 做初始化。另一个轻量选择是 [shell_raymond9](https://github.com/raymond999999/shell)。

[我常用的运维脚本汇总](https://pan.xlmy.net/%E8%BF%90%E7%BB%B4%E7%AC%94%E8%AE%B0)

### 日常脚本

[快捷运维 kjyw](https://github.com/aqzt/kjyw) 收集了 Shell 和 Python 脚本，包括 Nginx、MySQL、PHP、Redis 和 Nagios 的快速安装脚本。

- [ljohn_ops 运维脚本仓库](https://github.com/Ljohn001/ljohn_ops)
- [LinuxEye 脚本专栏](https://linuxeye.com/category/script/)

### 应急排查工具

[cubic](https://gitee.com/dromara/cubic) 通过 Agent 接入应用，能查看运行指标和动态线程堆栈，也集成了 Arthas。做应急排查时，我还记下了 [LinuxCheck](https://github.com/al0ne/LinuxCheck) 和 [GScan](https://github.com/grayddq/GScan)。

[![Arthas 的线程列表局部，总数为 51，RUNNABLE 为 22，WAITING 为 19，TIMED_WAITING 为 10，下方按行列出线程](threads.png)](threads.png)

*截去图上方的连接信息。*

看这份旧的线程列表，总数是 51。`RUNNABLE`、`WAITING`、`TIMED_WAITING` 三项分别是 22、19、10，正好能对上。下面还列了线程名、状态和 CPU 占用。一次截图适合认字段，要判断某个线程是不是一直很忙，还得和同一时间段的连续记录对照。

[![GScan 旧版示例局部，文件检查和历史记录检查中能看到绿色 OK、红色存在风险以及黄色警告。](review-result.png)](review-result.png)

*[GScan 项目示例](https://github.com/grayddq/GScan/blob/master/pic/2.png)，只保留检查项目和状态。*

再看这张 GScan 的旧图，同一组文件检查里可以同时出现三种颜色。我会把红色、黄色条目各自对应的检查项抄下来，回到机器的变更和维护记录里核实。截图里没有写具体原因，不能光看颜色就把文件删掉。

## 云原生环境

### 中间件配置路径

进容器排查问题时，我会先分清配置是交给 Nacos 统一管理，还是保存在容器里的文件中。下面按中间件列出常用位置，同一行可能同时列出配置文件、数据目录和日志目录。

```bash
MySQL:/etc/my.cnf /var/lib/mysql
Nginx:/etc/nginx/nginx.conf /usr/share/nginx/html /var/log/nginx  
Redis:/etc/redis/redis.conf /var/lib/redis
Apache:/etc/httpd/conf/httpd.conf /var/www/html /var/log/httpd
Tomcat:/etc/tomcat/server.xml /var/lib/tomcat/webapps /var/log/tomcat
RabbitMQ:/etc/rabbitmq/rabbitmq.conf /var/log/rabbitmq
Elasticsearch:/etc/elasticsearch/ /var/lib/elasticsearch/
Zookeeper:/etc/zookeeper/zoo.cfg /var/lib/zookeeper
Memcached:/etc/memcached.conf
PostgreSQL:/etc/postgresql/postgresql.conf /var/lib/postgresql/data
MongoDB:/etc/mongod.conf /var/lib/mongo
Hadoop:/etc/hadoop/hadoop-env.sh /var/lib/hadoop-hdfs
Kafka:/etc/kafka/server.properties /var/lib/kafka-logs  
Solr:/etc/solr/solr.xml /var/solr
Cassandra:/etc/cassandra/cassandra.yaml /var/lib/cassandra
OpenVPN:/etc/openvpn/openvpn.conf
vsftpd:/etc/vsftpd.conf
ProFTPD:/etc/proftpd.conf 
Samba:/etc/samba/smb.conf
Squid:/etc/squid/squid.conf
Bind DNS:/etc/named.conf
DHCP:/etc/dhcp/dhcpd.conf
SSH:/etc/ssh/sshd_config
Rsync:/etc/rsyncd.conf
rsyslog:/etc/rsyslog.conf
Iptables:/etc/sysconfig/iptables
Logrotate:/etc/logrotate.conf /etc/logrotate.d/
Crond:/etc/crontab
Pacemaker:/etc/pacemaker/
Keepalived:/etc/keepalived/keepalived.conf
```

### Kubernetes 基础

我学习时主要对照 [Kuboard 文档](https://kuboard.cn/learning/k8s-basics/kubernetes-basics.html#%E5%AD%A6%E4%B9%A0%E7%9B%AE%E6%A0%87)和[尚硅谷的视频](https://www.bilibili.com/video/BV13Q4y1C7hS)。下面从查资源、读日志写到编辑服务。“所有”和“全局”是当时的简写，读结果还要看查询所在的命名空间和资源类型。

```text
加 "-o wide" 查看的更加详细 
kubectl get po //查看所有pod 
kubectl get nodes     //查看所有的nodes
kubectl get ns  //查看名称空间
kubectl get all //查看全局状态
kubectl get po pod-name -o yaml      //以yaml文件形式显示一个pod的详细信息
kubectl logs -f podname  //看日志
kubectl edit //编辑服务资源 编辑实列如下：
kubectl get service |grep nginx //过滤需要修改的服务
kubectl get service nginx -o yaml //确认一下配置文件
kubectl edit service nginx
```

### 从节点到服务

控制节点（Master）负责调度应用、维护状态、扩缩容和更新。工作节点（Node）可以是虚拟机，也可以是物理机。每个节点上的 Kubelet 负责通信。

我习惯把工作负载和使用场景记在一起。

| 资源 | 我接触过的场景 |
| --- | --- |
| Deployment | 无状态微服务 |
| StatefulSet | 有状态的中间件 |
| DaemonSet | 节点上的日志采集和监控 |

Pod 里可以有一个或多个容器。它们共享 Pod 的 IP 地址和存储卷，卷里可以挂载数据和配置文件。看容器配置时，我还会核对镜像版本和暴露的端口。

我会把 Service 的选择器和 Pod 的标签放在一起看。假设两个工作节点上共有三个 Pod，其中两个标了 `app=web`，另一个标了 `app=job`。给 Service 配上 `app=web` 这个选择器，它就能匹配分布在两个节点上的那两个 Web Pod。

[![Service 按 app=web 选中节点 A 的 Pod 1 和节点 B 的 Pod 2，同在节点 B 上的 Pod 3 标为 app=job，未被选中](service-selector.svg)](service-selector.svg)

这个例子里，Pod 2 和 Pod 3 虽然跑在同一台机器上，却只有 Pod 2 的标签匹配。平时我还用[标签和选择器](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)区分开发、测试和生产环境，或者标记应用版本。

[![Deployment、StatefulSet、DaemonSet 位于 Pod 上方，Pod 下面连到 PVC 和 ConfigMap，右边是 Service](pod-resources.png)](pod-resources.png)

*旧图右下角标注为尚硅谷。 [旧稿原图](https://s1.ax1x.com/2022/07/01/jQRGOs.png)*

上面那张图从 Service 找 Pod，这张图从 Pod 往四周看。上边三种工作负载决定如何维护它，左下角 PVC 和右下角 ConfigMap 分别对应数据与配置，右边的服务再把请求送过来。刚开始读配置时，我会把这几处的名字抄在同一张纸上。

### 启动容器前的检查

1. 在 [Docker Hub](https://registry.hub.docker.com/) 确认镜像，阅读相应的配置文档。
2. 创建 ConfigMap，用配置文件名作为键，文件内容作为值。
3. 准备存储卷和 PVC。我习惯在创建副本集时一起处理。
4. 创建副本集，核对镜像版本、启动命令、环境变量、时区和要挂载的卷。
5. 需要外部访问时，确认服务的访问方式、类型和端口。内部访问可以直接用服务名或 DNS 域名。

### 从一个副本到多个副本

假设一开始只有一个处理网页请求的 Pod，后来想让三个副本一起工作。我会分开核对三件事。

1. 配置里期望几个副本？
2. 已经启动了几个？
3. 其中几个准备好接收请求了？

三个副本都创建了，可能还只有两个准备好。缩回去以后，再核对剩下的副本和 Service 选中的对象。这里说的“扩容”是调整副本数，和前面扩磁盘的含义不同。

[集群基础](https://kubernetes.io/zh-cn/docs/tutorials/kubernetes-basics/create-cluster/cluster-intro/)和[应用扩缩容](https://kubernetes.io/zh-cn/docs/tutorials/kubernetes-basics/scale/scale-intro/)里的示意可以配合这一节看。

### 我的体会

刚接触云原生时，我总感觉一层套着一层。理清这些关系后，再用 KubeSphere 或 Kuboard 面板，操作就顺手了。弱网环境或需要减轻服务器压力时，我也会考虑 KubeEdge 和物联网平台的组合。

即使用上 PaaS 或 SaaS，我还是希望自己能看懂底层架构，出问题时知道从哪份配置查起。这里留一份[云原生全景图](https://landscape.cncf.io/)方便回顾。

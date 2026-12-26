---
title: "Docker 常用命令与实践"
date: 2019-07-21T15:30:00+08:00
draft: false
author: Believe firmly
tags:
  - 网络
categories: []
---

搭 MySQL、Tomcat 或 Redis 环境时，我经常用 Docker 把应用和依赖打包在一起。比如要重建数据库容器，旧数据还能不能读回来？如果服务已经启动，外面却连不上，又该查哪个端口？下面按我搭环境的顺序，从镜像仓库写到容器更新。

<!--more-->

## 镜像仓库与加速配置

Docker 用 Go 编写，按 Apache 2.0 协议开源。刚接触容器时，我先理清镜像、仓库和容器的关系。仓库存放镜像，启动容器要用到镜像。至于容器运行时产生的数据，还得另外考虑存放位置。

最早我拿 iPhone 上的应用打过一个比方，想说的是每个应用都带着自己要用的东西。真正把容器放到 Linux 主机上，网络、挂载目录和对外端口还得逐项看。比如数据库容器删掉重建，能不能读回旧表，得先知道数据存在哪个卷里。

我常翻的资料有 [Docker 命令速查](https://www.jianshu.com/p/2f97f61933b9)、[Docker 从入门到实践](https://yeasy.gitbooks.io/docker_practice/image/dockerfile/references.html) 和 [Dockerfile 参考文档](https://docs.docker.com/engine/reference/builder)。

当时我用过两种办法配置镜像加速，选其中一种就行。第一种是运行脚本。这里保留的是当时用的地址，脚本内容和服务是否仍可用都要另行核对。

```text
    curl -sSL https://get.daocloud.io/daotools/set_mirror.sh | sh -s http://4e70ba5d.m.daocloud.io
```

第二种是手动编辑 `/etc/docker/daemon.json`，保存后重启 Docker 服务。

```json
{

    "registry-mirrors":["https://almtd3fa.mirror.aliyuncs.com"]      

}

```

## 容器的日常操作

### 启动容器并进入交互式终端

创建容器时，我会先定名称，再看端口、挂载目录和环境变量。读挂载关系时，冒号左边是宿主机目录，右边是容器内的目录。给已有容器改名时，我用的是 `rename`。

交互终端要用到两项设置。`-i` 保持标准输入打开，`-t` 分配一个伪终端。下面的 `－i－t` 连写成了全角横线，容器名和要运行的程序之间还少了镜像名。

```text
	docker run －i－t --name <name> 	/bin/bash //-d守护进程，-p指定端口映射，-P映射所有容器端口； -v 将目录挂载到本地 注：冒号":"前面的目录是宿主机目录，后面的目录是容器内目录。-e传参配置环境参数； --link 链接容器
```

### 查看容器进程和 IP 地址

第一行记的是查看容器的选项，其中 `－a` 也用了全角横线。第二行把容器名称和各自的网络地址放在一起输出。

```text
  	 docker  ps －a -l  <name>
  	
  	docker inspect --format='{{.Name}} - {{range.NetworkSettings.Networks}}{{.IPAddress}}{{end}}' $(docker ps -aq)
```

### 启动已停止的容器

下面这条命令用于启动容器。旧笔记里还记着 `-kall`，那是关于关闭容器的零散记录，和这条启动命令无关。

```text
    docker start -i  <name>   
```

### 删除容器

```text
	docker rm <name>
```

### 在前台和后台之间切换

旧笔记在这里写的是 `ctrl+p carl+q`，第二个组合键记串了。[Docker 的 attach 文档](https://docs.docker.com/reference/cli/docker/container/attach/)列出的默认脱离键是依次按 `Ctrl+P` 和 `Ctrl+Q`，适用于带交互终端的情形。

脱离这次终端交互以后，容器里的程序仍可以继续运行。需要再次交互时，我用下面的命令。

```text
    docker attach  <iname> //与该容器交互
```

### 查看日志和进程

先看日志。`docker logs` 后面要给的是容器名或容器 ID。下面的 `<image>` 容易误导人，同一个镜像可以启动多个容器，每个容器都有自己的日志。

```text
	docker logs <image>
```

再对照同一个容器里正在运行的进程。

```text
    docker top <name>
```

### 在运行中的容器里执行命令

第一行只记到容器名，第二行才写出了要在容器里执行的命令。

```text
docker exec <name>
docker exec -it <name> bash //进入交互式shell
```

## 镜像管理与容器配置

查看和删除本地镜像、给镜像打标签，我都记在这一组。打标签相当于给镜像另起一个名字，无须复制一份。中间设置自启动的那行针对已有容器。几条命令省略了操作对象，行尾中文是旁注。

```text
	 docker images

    docker inspect
    docker image rm
    docker update --restart=always 修改这个容器为自启
    docker commit <name> <new id>创建新的镜像
    docker tag 克隆一个镜像 一般用于命名
```

### Docker Compose 常用子命令

查 Compose 时，我常把构建、启动、重启和日志几项放在一起看。下面也混有搜索镜像等 Docker 操作，井号后面是用途说明。

```bash
 search #搜索
 pull#拉取
 push#推送
 build#构建
 down#
 up #启动
 restart#重启
 stop#停止
 rm#删除
 exec #进入
 config#配置文件
 ps#进程
 run #启动
 logs#日志
```

### 用 Dockerfile 创建镜像

第一行在当前目录构建镜像，并给它打上 `nginx:v3` 标签。往下看，选基础镜像用 `FROM`，指定容器启动入口用 `ENTRYPOINT`。这两个名字在下面分别写成了 `FORM` 和 `ENTRYPINT`。

构建时执行的指令和容器启动时执行的程序要分清。`RUN` 属于前者。指定了入口时，`CMD` 可以给它提供默认参数。下面的方括号和注释只示意各项用途。

```bash
docker build -t="nginx:v3" .	 ##命令用于构建一个Docker镜像，并为其指定标签为nginx:v3，镜像的构建内容来自当前目录下的Dockerfile。
FORM  <image>:<tag>##指定容器基础依赖镜像名如 ubuntu:latest 
MAINTAINER <name><emali>##镜像信息
RUN <shell> ##运行指令
EXPOSE <port> //指定容器使用的端口
ENTRYPINT[""] CMD[""] ##前者优先级大于后者，可组合使用
ADD ["<src>" "<dest>"] ##适用于文件	空格的情况
COPY ["<src>" "<dest>"] ##适用于文件路径有空格的情况
ONBUILD [] ##镜像触发器
```

## 网络与端口映射

我会先用 `apt-get` 更新镜像里的环境，装好 `net-tools` 和 `inetutils-ping`，再查看容器使用的网络。

桥接模式通过虚拟网桥联网，主机模式共享宿主机的网络。末行写的是 `node docker`。按“不设置网络”这句旁注来理解，对应的模式名是 `none`，容器内部仍有回环接口。

```text
    docker run --net=xxx//来指定容器使用的网络类型一下是参数类型
    bridge//默认的虚拟网桥，类似nat
    host //容器网络和宿主机一样，类似桥接
    node docker //不设置网络
```

### 检查端口映射

碰到“服务在容器里跑着，外面却连不上”的情况，我会把访问地址和服务监听地址写成两列。用 `-p` 发布端口时，冒号左边是宿主机对外提供的端口，右边是容器里服务监听的端口。两个端口号相同时，最容易忽略这个顺序。

[![Docker 的端口映射从宿主机发布端口指向容器服务端口，冒号左侧属于宿主机，右侧属于容器](port-mapping.svg)](port-mapping.svg)

忘了指定端口时，可以重新创建容器。遇到已有业务在运行的情况，我会先查容器 ID，再把下面两条命令的结果放在一起看。

```shell
docker ps //看id
docker inspect name //看对应配置文件
```

我那次改过 `/var/lib/docker/containers/[CONTAINER ID]/hostconfig.json` 里的 `PortBindings`，还重启了 Docker 服务。现在回看这段记录，我更关心怎么把检查结果和启动时的写法对上。同一组端口，读起来刚好是相反的顺序。

| 从哪里读 | 先看 | 再看 |
| --- | --- | --- |
| 启动参数 `-p` | 冒号左边的宿主机端口 | 冒号右边的容器端口 |
| 检查结果 `PortBindings` | 容器端口和协议 | 对应的 `HostPort`，也就是宿主机端口 |

浏览器要访问的是宿主机端口，也就是表格第一行左边、第二行右边的值。端口发布的示例可查 [Docker 文档](https://docs.docker.com/engine/network/port-publishing/)。下面这条重启命令是我当时改完配置后用的。

```bash
systemctl restart docker
```

## 在容器中使用宿主机代理

与构建镜像时类似，创建容器时可以通过 `run -e http_proxy=...` 传入环境变量，也可以在容器中设置 `http_proxy` 和 `https_proxy`。我会先确认网络模式是 `bridge` 还是 `host`，再选代理地址。

### 在容器里设置代理变量

在容器里设置代理变量是我用得比较多的办法。下面有两组地址，读的时候注意区分协议和端口。

```bash
export ALL_PROXY='socks5://172.17.0.1:1080'
export https_proxy="192.168.18.11:7890"
export http_proxy="192.168.18.11:7890"

```

### 与宿主机共享网络

创建容器时指定 `--network=host`，再在容器里设置代理。

```bash
export ALL_PROXY='socks5://127.0.0.1:1080'
```

在这种模式下，容器和宿主机共享网络，`-p` 端口映射不会生效。

### 映射代理端口

这两行虽然记在一起，连接方向却容易混淆。`-p 1080:1080` 表示从宿主机到容器的端口映射。在常见的 `bridge` 网络里，容器内的 `127.0.0.1` 指向容器自身。两个端口号相同，也不能说明容器能连上宿主机的代理。

```text
docker run  -p 1080:1080 .....
export ALL_PROXY='socks5://127.0.0.1:1080'
```

### 统一配置代理

我也试过把代理设为 `http://172.17.0.1:8123`，让新容器自动取得代理变量，白名单中的地址除外。

下面三段换了示例地址。Docker Compose 里列的是构建参数，Dockerfile 里写的是镜像中的环境变量，最后一行在启动容器时传值。白名单配置没有列在这三段里。

```text
###docker-compose
args:
  - http_proxy=http://proxy.com
  - https_proxy=http://proxy.com
### Dockerfile 
ENV http_proxy http://myproxy:8080
ENV https_proxy http://myproxy:8080
##docker
docker run -e http_proxy=http://myproxy:8080 -e https_proxy=http://myproxy:8080 myimage

```

## 用 Watchtower 更新容器

我让 Watchtower 每隔 24 小时检查一次，命令里把间隔写成了秒数。发现新镜像后，它会拉取镜像、更新容器并清理旧镜像。

```bash
docker run -d --name watchtower --restart=always -v /var/run/docker.sock:/var/run/docker.sock containrrr/watchtower --cleanup --interval 86400  
```

只需要检查一次时，我会临时运行 Watchtower。这次更新结束后会清理旧镜像，只有发生更新的容器才会重启。

```bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock containrrr/watchtower -cR 
```

---
title: "我在工作中常用的 Microsoft 365 和 Azure 服务"
date: 2020-05-15T02:33:00+08:00
draft: false
author: Believe firmly
tags:
  - 云平台
categories: []
---

从收邮件、列待办、跟进项目，到搭建测试环境，我在工作中用到了不少微软服务。其中好几个工具都能管任务，手头这件事到底该放在哪儿？

<!--more-->

## Microsoft 365（M365）从个人待办到团队项目

除了大家熟悉的 Office 三件套、OneDrive 和 Teams，我还常用下面这五个工具。

### To Do 和 Outlook

工作、家务和个人项目，我各建一张清单。早上打开 To Do，把当天要做的事放进“我的一天”，有截止日期的就设个提醒。需要和别人一起做的事，还可以共享清单。

Outlook 主要用来管多个邮箱、归档邮件、找联系人和约会议。任务能和 To Do 同步，在不同设备上查看很方便。涉及同事协作时，我还会用到日历共享、OneDrive、Teams 和 Planner。

### Planner 和 Project

周会上要是有人问“周五能不能上线”，我会先打开 Planner。假设开发已经完成，测试还在进行，发布那张卡片就先留在“待办”里。点开测试卡片，负责人、截止日期和相关文件一目了然，大家就能接着讨论还有什么问题。

[![同一周的示例，看板按待办、进行中和已完成摆放发布、测试和开发，甘特图按周一到周五排出开发、测试和发布的先后顺序](board-and-gantt.svg)](board-and-gantt.svg)

*同一组任务，上方的看板显示当前进度，下方的甘特图显示原定排期。*

要是测试从周四拖到周五，发布还能按计划进行吗？这时我会打开 Project 的甘特图，看看哪些任务要等测试结束才能开始，原定的里程碑会不会受影响。至于人员、设备和预算怎么分配，我会结合报表来判断，再通过 Teams 和 Planner 跟同事沟通。

### 同样是看板，列名却不一样

[![Planner 的 Employee Onboarding 计划，四列分别是录用后安排、技术、文件和入职说明，技术一列有两张卡片。](planner-board.webp)](planner-board.webp)

*微软的入职计划示例，截取看板的前四列。 [Microsoft 支持](https://support.microsoft.com/zh-cn/planner/create-a-plan-in-microsoft-planner)。*

原来的周会例子按进度分列。这张图里，`Technology` 和 `Paperwork` 却是两种工作。上面那张技术卡里又有设备、手机和 VPN 三个小项，卡片下边的 `1/3` 说的是这张卡里做完了几项。接手别人的计划，我会先看列名和右上角的分组方式，再决定往哪儿挪卡片。

| 要记的事情 | 我把它放在哪儿 |
| --- | --- |
| 下午给同事回邮件 | Outlook 里保留来信，To Do 放提醒 |
| 给新同事安排设备 | Planner 里写清负责人、优先级、日期、附件和子任务 |
| 设备没到，会不会推迟培训 | Project 里看依赖、资源和里程碑 |
| 领设备要找哪几个部门签字 | Visio 里画流程，和团队一起核对 |

### 用 Visio 把业务流程讲清楚

遇到一段很难用话说清的业务流程，我就用 Visio 画出来。流程图、网络图、组织结构图和工程图都有相应的模板和形状。需要跟着数据变化时，可以关联 Excel 或 SQL Server，也能通过 Teams 和 OneDrive 分享给同事一起修改。

## 按用途查找 Azure 服务

刚学云平台时，我用 Azure 练习建站。创建一项服务，有时会连带创建好几项资源。后来核对用量时，除了主服务，我还会逐项看关联资源和网络流量。熟悉了一个平台的架构，换到别的平台，很多思路也能沿用。

下面按我写这篇笔记时的服务名称整理。

### 计算和存储

| 要做的事 | 当时用到的服务 |
| --- | --- |
| 运行 Windows 或 Linux 虚拟机，另看磁盘快照与备份 | Azure Virtual Machines（VMs） |
| 托管 Web 应用、RESTful API、移动后端与容器应用 | Azure App Service |
| 按需运行一段代码 | Azure Functions |
| 托管 Kubernetes 集群 | Azure Kubernetes Service（AKS） |
| 保存大量非结构化对象 | Azure Blob Storage |
| 给虚拟机提供持久块存储 | Azure Disk Storage |
| 通过 SMB 共享文件 | Azure Files |
| 存放 NoSQL 表数据 | Azure Table Storage |

### 数据库和网络

关系型数据库方面，我接触过 Azure SQL Database、Azure Database for PostgreSQL 和 Azure Database for MySQL。需要全球分布的多模型数据库时，我关注的是 Azure Cosmos DB。

搭私有网络用 Azure Virtual Network（VNet）。普通的负载均衡和高可用看 Azure Load Balancer，应用层负载均衡和 Web 应用防火墙看 Azure Application Gateway。站点到站点、点到站点或两个 VNet 之间的连接则用 Azure VPN Gateway。

[![Azure Application Gateway 按路径分流，同一域名下的 images 请求送往图片服务器池，video 请求送往视频服务器池](gateway-paths.png)](gateway-paths.png)

*图源为 Microsoft Learn 的 [Azure 应用程序网关概述](https://learn.microsoft.com/zh-cn/azure/application-gateway/overview)。*

我拿一篇带封面和视频的文章来记。读者打开的是同一个域名，浏览器接着要封面，也要视频。沿图中上面那条线，`/images/*` 交给图片服务器。下面那条线，`/video/*` 则交给视频服务器。光看域名分不出它们该去哪儿，网关还要读后面的路径。

专用子网里的实例需要访问互联网时，我会看 Azure NAT Gateway。配置地址时还要分清公共 IP 和专用 IP。虚拟机要用多个入站 IP 时，我记过手动配置和借助负载均衡两种思路。

### 身份、开发和运维

| 类别 | 服务与用途 |
| --- | --- |
| 身份和访问 | Azure Active Directory（Azure AD）管理身份和访问，Azure AD B2C 面向客户身份，Azure Key Vault 管理密钥、机密和证书 |
| 开发和测试 | Azure DevOps 串联开发、测试和交付，Azure DevTest Labs 用来准备开发测试环境 |
| 分析 | Azure Synapse Analytics 整合大数据和数仓，Azure Data Lake Storage 用于大规模数据存储，Azure Databricks 提供基于 Apache Spark 的分析平台 |
| 机器学习 | Azure Machine Learning 用来构建、训练和部署模型 |
| 物联网 | Azure IoT Hub 连接和管理设备，Azure IoT Central 托管物联网应用 |
| 安全 | Azure Security Center 用于统一管理和威胁防护，Azure Sentinel 汇集安全信息和事件（SIEM） |
| 运维 | Azure Monitor 看应用、基础设施和网络，Azure Automation 处理自动化任务，仪表盘集中查看指标和用量 |

当时我也留意过证书、域名、CDN 和 DDoS 防护等服务。

比如我最初用 Azure 练习建站，想的是“开一台虚拟机就够了”。真到看用量时，我会把计算、磁盘、快照、公共 IP 和出站流量分别列出来。停掉测试后，再按这几项回到资源列表核对一遍。以后换一个云平台，服务的名字变了，仍然可以照着这几栏去找。

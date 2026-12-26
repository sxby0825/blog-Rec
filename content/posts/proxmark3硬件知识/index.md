---
title: "Proxmark3 硬件学习资料"
date: 2018-11-10T19:38:00+08:00
draft: false
author: Believe firmly
tags:
  - 极客
categories: []
---

刚接触 Proxmark3 时，我收藏了两份资料。一份是介绍硬件的 PDF 手册，另一份是配合设备使用的开源项目。

<!--more-->

## 硬件资料

翻开[当时收藏的硬件手册](https://pan.baidu.com/s/1RGdvO8SJK4CKGUJPqhAVVw)，我会先拿这张标注图对一遍位置。把 USB 接口朝右放，左手边是方形的高频区，右手边红色线圈圈出的地方是低频区。原图用两个红框把它们分开了。

[![旧款 Proxmark3 的部件标注，左边是 IC 高频读卡区，右边是 ID 低频读卡区，USB 接口和指示灯在右侧](reader-layout.jpg)](reader-layout.jpg)

再看 RDV4 的套件照。零件拆开放在桌上，和装好以后的样子差别挺大。

[![Proxmark3 RDV4 套件平铺图，左边是黑色框架与板件，中间是蓝色和红色小板，右边有排线](rdv4.png)](rdv4.png)

*[Proxmark 3 RDV4 套件原图](https://commons.wikimedia.org/wiki/File:Proxmark_3_RDV4_set.png)由 proxmark.com 提供，采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。*

这两张图各有用处。认区域时看红框，清点配件时看平铺照。要找具体的按钮和接口，我还是先核对手里的板子和手册是不是同一版。

## Proxmark3 Reader

[Proxmark3 Reader](https://github.com/SpenserCai/Proxmark3-Reader) 是配合 Proxmark3 使用的项目，涉及不同类型的 NFC 卡片和证件。

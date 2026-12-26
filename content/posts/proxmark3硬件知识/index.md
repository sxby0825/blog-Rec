---
title: "Proxmark3 硬件学习资料"
date: 2018-11-10T19:38:00+08:00
draft: false
author: Believe firmly
tags:
  - 极客
categories: []
---

刚接触 Proxmark3 时，我收藏了两份资料。认板上的接口和感应区域，翻 PDF 硬件手册。要了解配套软件，再看后面的开源项目。

<!--more-->

## 硬件资料

翻开[当时收藏的硬件手册](https://pan.baidu.com/s/1RGdvO8SJK4CKGUJPqhAVVw)，我先把图里的 USB 接口认准。接口朝右时，左边红框里是方形的高频区，右边红框里是红色线圈圈出的低频区。

[![旧款 Proxmark3 的部件标注，左边是 IC 高频读卡区，右边是 ID 低频读卡区，USB 接口和指示灯在右侧](reader-layout.jpg)](reader-layout.jpg)

再看 RDV4 的套件照。左边是框架和板件，中间有两块不同颜色的小板，右边还能看到排线。零件摊开以后，和装好时的样子差别很大。

[![Proxmark3 RDV4 套件，左边是黑色框架和板件，中间是蓝色、红色小板，右边铺开两条排线](rdv4.png)](rdv4.png)

*[Proxmark 3 RDV4 套件原图](https://commons.wikimedia.org/wiki/File:Proxmark_3_RDV4_set.png)由 proxmark.com 提供，采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。*

我把两张图放在一起，各看一样东西。认区域时看红框，清点配件时看平铺照。要找手里这块板的按钮和接口，还得先确认它和手册是不是同一版。

## Proxmark3 Reader

[Proxmark3 Reader](https://github.com/SpenserCai/Proxmark3-Reader) 是配合 Proxmark3 使用的项目，涉及不同类型的 NFC 卡片和证件。

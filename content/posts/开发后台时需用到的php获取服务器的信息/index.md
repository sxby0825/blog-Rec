---
title: "用 PHP 在后台显示服务器信息"
date: 2017-08-11T14:53:00+08:00
draft: false
tags:
  - php
categories: []
---

做管理后台时，我把服务器信息放在一页。排查问题先看 PHP、Zend 和操作系统，再看 MySQL 相关配置，最后核对脚本能跑多久、服务器显示的时间对不对。下面每段对应页面上的一项。

<!--more-->

## PHP 版本

直接输出 PHP 版本号。

```php
<?PHP echo PHP_VERSION; ?>

```

## Zend 版本

另列 Zend 引擎版本，方便对照。

```php
<?PHP echo zend_version(); ?>
```

## 服务器操作系统

这里显示 PHP 编译时对应的系统标识。

```php
<?PHP echo PHP_OS; ?>

```

## MySQL 支持情况

这一行要问的是，当时的 PHP 环境里有没有 `mysql_close` 这个函数。`function_exists` 接收的是函数名字符串，写成 `'mysql_close'` 才明确。下面少了一对引号，PHP 会把这个名字当常量来解析。即便函数存在，也还没有测试数据库能否连通。

```php
<?php echo function_exists (mysql_close)?"是":"否"; ?>
```

## MySQL 最大连接数

这里读的是 PHP 旧配置项 `mysql.max_links`。取到 `-1` 时页面显示“不限”，其余情况直接输出读到的值。这个数和数据库当前的连接数是两回事。

```php
<?php
echo @get_cfg_var("mysql.max_links")==-1 ? "不限" : @get_cfg_var("mysql.max_links");
?>

```

## 脚本执行时间限制

读出的配置值以秒显示，和脚本实际耗时分开看。

```php
<?PHP echo get_cfg_var("max_execution_time")."秒 "; ?>
```

## 服务器系统时间

按脚本所用时区显示日期和时间。

```php
echo date("Y-m-d G:i:s");

```

---
title: "用 PHP 在后台显示服务器信息"
date: 2017-08-11T14:53:00+08:00
draft: false
tags:
  - php
categories: []
---

做管理后台时，我习惯把服务器的运行信息放在同一页。排查问题时，打开页面就能看到 PHP 和 Zend 的版本、操作系统、MySQL 支持情况以及服务器时间。下面按页面上的项目列出对应的代码片段。

<!--more-->

## PHP 版本

```php
<?PHP echo PHP_VERSION; ?>

```

## Zend 版本

```php
<?PHP echo zend_version(); ?>
```

## 服务器操作系统

```php
<?PHP echo PHP_OS; ?>

```

## MySQL 支持情况

```php
<?php echo function_exists (mysql_close)?"是":"否"; ?>
```

## MySQL 最大连接数

```php
<?php
echo @get_cfg_var("mysql.max_links")==-1 ? "不限" : @get_cfg_var("mysql.max_links");
?>

```

## 脚本执行时间限制

```php
<?PHP echo get_cfg_var("max_execution_time")."秒 "; ?>
```

## 服务器系统时间

```php
echo date("Y-m-d G:i:s");

```

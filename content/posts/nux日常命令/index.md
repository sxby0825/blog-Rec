---
title: "Linux 日常命令速查"
date: 2019-09-11T13:20:00+08:00
draft: false
author: Believe firmly
tags:
  - 笔记
  - linux
categories: []
---

刚接触 Linux 时，光是记命令就让我犯怵。后来我把常用的 50 组命令记了下来，忘了就回来翻一遍。多用几次，再试着把命令用管道串起来，慢慢就顺手了。

<!--more-->

> 这些例子沿用旧笔记的写法。有些行把提示符、命令和参数挤在一起，有时两条命令也连在一行。使用前记得核对空格和换行，尤其要留意删除、关机和修改权限的操作。

忘了命令叫什么时，我就按手头的事找。比如翻一份日志，想从最后几行看起，点 `tail`。想往前回翻几页，点 `less`。已经记得报错里有哪个词，就直接找 `grep`。

| 手头的事 | 点命令名跳到例子 |
| --- | --- |
| 找文件和看目录 | [pwd](#13-pwd)、[ls](#12-ls)、[cd](#14-cd)、[find](#3-find)、[locate](#40-locate)、[whereis](#38-whereis) |
| 读文件和查日志 | [cat](#30-cat)、[less](#43-less)、[tail](#42-tail)、[grep](#2-grep) |
| 编辑和对比文本 | [vim](#7-vim)、[diff](#8-diff)、[sort](#9-sort)、[sed](#5-sed)、[awk](#6-awk)、[xargs](#11-xargs) |
| 压缩和解包 | [tar](#1-tar)、[gzip](#15-gzip)、[bzip2](#16-bzip2)、[unzip](#17-unzip) |
| 复制、移动和整理 | [mkdir](#35-mkdir)、[cp](#28-cp)、[mv](#29-mv)、[rm](#27-rm) |
| 查看进程和资源 | [ps](#22-ps)、[top](#24-top)、[free](#23-free)、[df](#25-df)、[kill](#26-kill) |
| 管理用户和权限 | [su](#44-su)、[passwd](#34-passwd)、[chmod](#32-chmod)、[chown](#33-chown) |
| 联网和传文件 | [ifconfig](#36-ifconfig)、[ping](#48-ping)、[ssh](#4-ssh)、[ftp](#19-ftp)、[wget](#50-wget) |
| 系统和服务 | [uname](#37-uname)、[date](#49-date)、[mount](#31-mount)、[service](#21-service)、[crontab](#20-crontab)、[shutdown](#18-shutdown) |
| 查帮助和管理软件 | [whatis](#39-whatis)、[man](#41-man)、[yum](#46-yum)、[rpm](#47-rpm) |
| 环境变量和数据库 | [export](#10-export)、[mysql](#45-mysql) |

## 1. tar

创建一个新的 tar 归档文件。

```text
$tar cvf archive_name.tar dirname/
```

解开 tar 归档。

```text
$tar xvf archive_name.tar
```

查看归档里有哪些文件。

```text
$tar tvf archive_name.tar
```

## 2. grep

在文件中查找字符串，忽略大小写。

```text
$grep -i"the" demo_file
```

输出匹配的行，以及紧跟着的三行。

```text
$grep -A3 -i"example" demo_text
```

递归查找目录中包含指定字符串的文件。

```text
$grep -r"ramesh" *
```

## 3. find

按文件名查找，忽略大小写。

```text
$find -iname"MyProgram.c"
```

对找到的文件执行指定命令。

```text
$ find -iname"MyProgram.c" -exec md5sum {} \;
```

查找 home 目录下的空文件。

```text
$ find ~ -empty
```

## 4. ssh

登录远程主机。

```text
$ ssh-l jsmith remotehost.example.com
```

调试 SSH 客户端。

```text
$ ssh -v-l jsmith remotehost.example.com
```

查看 SSH 客户端版本。

```text
$ssh -V
```

## 5. sed

从 DOS 系统复制到 Unix 或 Linux 的文本文件，行尾可能是 `\r\n`。用 `sed` 可以把换行符转成 `\n`。

```text
$sed's/.$//' filename
```

按相反的顺序输出文件内容。

```text
$sed -n'1!G; h; p' filename
```

只给非空行添加行号。

```text
$sed'/./=' thegeekstuff.txt | sed'N; s/\n/ /'
```

## 6. awk

删除重复的行。

```text
$awk'!($0 in array) { array[$0]; print}' temp
```

找出 `/etc/passwd` 中 UID 与 GID 相同的记录。

```text
$awk -F':''$3=$4' /etc/passwd
```

按字段输出文件的指定部分。

```text
$awk'{print $2,$5;}' employee.txt
```

## 7. vim

打开文件前，我会先想想自己记得什么。知道行号，就用 `+10` 这样的写法直接定位。只记得某个词，就用 `+/search-term` 去找。只想翻一翻配置，怕顺手改了文件，就用 `-R` 以只读模式打开。

打开文件，直接跳到第 10 行。

```text
$vim +10 filename.txt
```

打开文件，跳到第一个匹配的位置。

```text
$ vim +/search-term filename.txt
```

以只读模式打开文件。

```text
$vim -R /etc/passwd
```

[![彩色 vi 和 Vim 键盘图，左上角单独标出 Esc，字母区 H、J、K、L 四个键上有方向箭头，下面有命令和图例。](vim-keyboard.png)](vim-keyboard.png)

*旧稿所存的中文键盘图，原图为 GIF，保留静态画面。 [旧稿原图](http://www.runoob.com/wp-content/uploads/2015/10/vi-vim-cheat-sheet-sch.gif)*

图里我最先找的是左上角单独放的 Esc，再看字母区连在一起的 `H J K L`。这四个键的方向依次是左、下、上、右。颜色容易记，真要查一个键在什么模式下用，我会接着看图下方的说明。

## 8. diff

比较文件时忽略空白字符。

```text
$diff -w name_list.txt name_list_new.txt
```

## 9. sort

按升序排列文件内容。

```text
$sort names.txt
```

按降序排列文件内容。

```text
$sort -r names.txt
```

按第三个字段对 `/etc/passwd` 中的记录排序。

```text
$sort -t: -k3n /etc/passwd | more
```

## 10. export

筛选名称或内容中包含 `oracle` 的环境变量。

```text
$export | grep ORCALEdeclare -x ORACLE_BASE="/u01/app/oracle"declare -x ORACLE_HOME="/u01/app/oracle/product/10.2.0"declare -x ORACLE_SID="med"declare -x ORACLE_TERM="xterm"
```

设置环境变量。

```text
$export ORACLE_HOME=/u01/app/oracle/product/10.2.0
```

## 11. xargs

把图片文件复制到外部驱动器。

```text
$ls *.jpg | xargs -n1 -i cp {} /external-hard-drive/directory
```

把找到的图片文件打包压缩。

```text
$ find / -name *.jpg -type f -print | xargs tar -cvzf images.tar.gz
```

按文件中列出的 URL 逐个下载页面。

```text
$ cat url-list.txt | xargs wget –c
```

## 12. ls

用 MB、GB 等便于阅读的单位显示文件大小。

```text
$ls-lh-rw-r----- 1rameshteam-dev 8.9MJun 12 15:27arch-linux.txt.gz
```

按最后修改时间升序列出文件。

```text
$ls -ltr
```

在文件名后面显示文件类型标记。

```text
$ls -F
```

## 13. pwd

输出当前工作目录。

## 14. cd

用 `cd -` 在最近使用的两个目录之间切换。

用 `shopt -s cdspell` 启用 `cd` 的拼写检查。

## 15. gzip

创建 `*.gz` 压缩文件。

```text
$gzip test.txt
```

解压 `*.gz` 文件。

```text
$ gzip-d test.txt.gz
```

查看压缩比。

```text
$ gzip-l *.gz     compressed        uncompressed  ratio uncompressed_name237099797575.8% asp-patch-rpms.txt
```

## 16. bzip2

创建 `*.bz2` 压缩文件。

```text
$bzip2 test.txt
```

解压 `*.bz2` 文件。

```text
bzip2-d test.txt.bz2
```

## 17. unzip

解压 `*.zip` 文件。

```text
$unzip test.zip
```

查看 `*.zip` 文件的内容。

```text
$ unzip-l jasper.zipArchive:  jasper.zipLength     Date   Time    Name--------    ----   ----    ----4099511-30-9823:50   META-INF/MANIFEST.MF3216908-25-9821:07   classes_1596408-25-9821:07   classes_names1054208-25-9821:07   classes_ncomp
```

## 18. shutdown

立即关机。

```text
$shutdown -h now
```

安排系统在 10 分钟后关机。

```text
$shutdown -h +10
```

重新启动系统。

```text
$shutdown -r now
```

在重启期间强制执行系统检查。

```text
$shutdown -Fr now
```

## 19. ftp

`ftp` 和 `sftp` 的基本用法相似。这里连接 FTP 服务器，一次下载多个文件。

```text
$ftpIP/hostnameftp> mget *.html
```

查看远程主机上的文件列表。

```text
ftp> mls *.html -/ftptest/features.html/ftptest/index.html/ftptest/othertools.html/ftptest/samplereport.html/ftptest/usage.html
```

## 20. crontab

查看指定用户的定时任务。

```text
$ crontab -u john-l
```

设置一个每十分钟执行一次的任务。

```text
*/10 ** * * /home/ramesh/check-disk-space
```

## 21. service

`service` 可以直接运行 System V 的初始化脚本。脚本一般在 `/etc/init.d` 下，调用时可以省略路径。

查看单个服务的状态。

```text
$service ssh status
```

查看各个服务的状态。

```text
$service --status-all | grep running
```

重启服务。

```text
$service ssh restart
```

## 22. ps

`ps` 用来查看进程信息。我常用下面这几种写法。

列出当前运行的所有进程。

```text
$ps -ef | more
```

用 `H` 选项按树状结构显示进程之间的层级关系。

```text
$ps -efH | more
```

## 23. free

用 `free` 查看内存和交换空间的使用情况。

先看默认输出。

```text
$free             total       usedfree     shared    buffers     cachedMem:3566408158022019861880203988902960-/+ buffers/cache:4732723093136Swap:400017604000176
```

需要换单位时，`-g`、`-m`、`-k` 和 `-b` 分别对应 GB、MB、KB 和字节。

```text
$free -g             total       usedfree     shared    buffers     cachedMem:311000-/+ buffers/cache:02Swap:303
```

加上 `-t`，输出末尾就会多一行汇总。

```text
ramesh@ramesh-laptop:~$free -t             total       used       free     shared    buffers     cachedMem:3566408159214819742600204260912556-/+ buffers/cache:4753323091076Swap:400017604000176Total:756658415921485974436
```

## 24. top

我一般用 `top` 看哪些进程占用了较多 CPU。当时用的版本可以按大写字母 `O` 列出排序字段，再选择要看的那一列。

```text
Current Sort Field:  P  for window 1:DefSelect sortfield viafield letter, typeany otherkeytoreturn  a: PID        = Process Id              v: nDRT       = Dirty Pagescount  d: UID        =User Id                 y: WCHAN      = SleepinginFunction  e:USER       =User Name               z: Flags      = Task Flags  ........
```

只查看指定用户的进程时，加上 `-u`。

```text
$top -u oracle
```

## 25. df

用 `df -k` 查看文件系统的磁盘使用情况。

```text
$ df -kFilesystem1K-blocks      Used Available Use% Mountedon/dev/sda1             29530400   3233104  24797232  12% //dev/sda2120367992501715966408206044% /home
```

加上 `-h`，容量数字更容易读。

```text
$ df -hFilesystem                  Size   Used  Avail Capacity  iused      ifree %iused  Mountedon/dev/disk0s2               232Gi   84Gi  148Gi    37% 21998562   38864868   36%   /devfs187Ki187Ki0Bi100%6480100%   /devmap -hosts0Bi0Bi0Bi100%00100%   /netmap auto_home0Bi0Bi0Bi100%00100%   /home/dev/disk0s4466Gi45Gi421Gi10%1127744409971740%   /Volumes/BOOTCAMP//app@izenesoft.cn/public2.7Ti1.3Ti1.4Ti48%0184467440737095516150%   /Volumes/public
```

用 `-T` 显示文件系统类型。

```text
$ df -TFilesystem    Type1K-blocks      Used Available Use% Mountedon/dev/sda1     ext4    29530400   3233120  24797216  12% //dev/sda2     ext4120367992501715966408206044% /home
```

## 26. kill

我当时用 `ps -ef` 找到进程号，再用 `kill -9 进程号` 强制终止进程。笔记里还记了 `killall`、`pkill` 和 `xkill`。

```text
$ ps -ef |grep vimramesh72437222922:43 pts/200:00:00 vim$kill -97243
```

## 27. rm

删除文件前先确认。

```text
$rm -i filename.txt
```

文件名中用到 Shell 元字符时，先打印文件名，再逐个确认。

```text
$rm -i file*
```

递归删除目录及其全部内容。

```text
$rm -r example
```

## 28. cp

把文件 1 复制到文件 2，同时保留权限、属主和时间戳。

```text
$cp -p file1 file2
```

把 `file1` 复制到 `file2`。如果目标已存在，先询问是否覆盖。

```text
$cp -i file1 file2
```

## 29. mv

将 `file1` 改名为 `file2`，目标已存在时提示是否覆盖。

```text
$mv -i file1 file2
```

使用 `-f` 时不会提示。

`-v` 会显示重命名过程，文件名里带通配符时尤其方便。

```text
$mv -v file1 file2
```

## 30. cat

一次查看多个文件。这里先输出 `file1`，再输出 `file2`。

```text
$cat file1 file2
```

用 `-n` 在每行前面添加行号。

```text
$ cat -n /etc/logrotate.conf1	/var/log/btmp {2	    missingok3	    monthly4	    create0660 root utmp5	    rotate16	}
```

## 31. mount

先创建一个目录，再把文件系统挂载到这个目录。

```text
# mkdir /u01# mount /dev/sdb1 /u01
```

把挂载信息写入 `fstab`，系统重启时就能自动挂载。

```text
/dev/sdb1 /u01 ext2 defaults 0 2
```

## 32. chmod

`chmod` 用来修改文件和目录的权限。

给属主和属组授予读、写、执行权限。

```text
$chmod ug+rwx file.txt
```

移除属组对指定文件的全部权限。

```text
$chmod g-rwx file.txt
```

递归修改目录及其子目录和文件的权限。

```text
$chmod -R ug+rwx file.txt
```

## 33. chown

`chown` 用来修改文件的属主和属组。

把属主改为 `oracle`，同时把属组改为 `db`。

```text
$chownoracle:dbadbora.sh
```

用 `-R` 递归修改目录及其内容。

```text
$chown -R oracle:dba /home/oracle
```

## 34. passwd

在命令行修改自己的密码时，按提示输入旧密码和新密码。

```text
$passwd
```

超级用户也可以为其他用户重设密码。

```text
# passwd USERNAME
```

下面是旧笔记里的一条例子，记录了 root 用户删除指定账户密码的操作。

```text
# passwd -d USERNAME
```

## 35. mkdir

在用户主目录下创建名为 `temp` 的目录。

```text
$mkdir ~/temp
```

用 `-p` 一并创建路径中尚不存在的各级目录。

```text
$ mkdir -p dir1/dir2/dir3/dir4/
```

## 36. ifconfig

用 `ifconfig` 查看和配置 Linux 网络接口。

查看全部网络接口及其状态。

```text
$ ifconfig-a
```

用 `up` 或 `down` 启用或停用指定接口。原稿把这两条命令连在了一行。

```text
$ifconfig eth0 up$ifconfig eth0 down
```

## 37. uname

查看内核名称、主机名、内核版本和处理器类型等系统信息。

```text
$ uname-aLinux john-laptop2.6.32-24-generic#41-Ubuntu SMP Thu Aug 19 01:12:52 UTC 2010 i686 GNU/Linux
```

## 38. whereis

不清楚命令装在哪里时，我会用 `whereis` 查找。这里以 `ls` 为例。

```text
$ whereis lsls:/bin/ls /usr/share/man/man1/ls.1.gz /usr/share/man/man1p/ls.1p.gz
```

如果程序不在默认查找范围内，可以用 `-B` 指定目录。这里到 `/tmp` 下查找 `lsmk`。

```text
$ whereis -u -B /tmp-f lsmklsmk: /tmp/lsmk
```

## 39. whatis

用 `whatis` 查看一条命令的简短说明。

```text
$whatis lsls		(1)  - list directory contents$ whatis ifconfigifconfig(8)         - configure a networkinterface
```

## 40. locate

`locate` 使用 `updatedb` 创建的数据库来查找文件路径。

这里查找路径中包含 `crontab` 的文件。

```text
$locate crontab/etc/anacrontab/etc/crontab/usr/bin/crontab/usr/share/doc/cron/examples/crontab2english.pl.gz/usr/share/man/man1/crontab.1.gz/usr/share/man/man5/anacrontab.5.gz/usr/share/man/man5/crontab.5.gz/usr/share/vim/vim72/syntax/crontab.vim
```

## 41. man

打开某条命令的手册页。

```text
$man crontab
```

同一个名字有时会对应多个手册页，分属不同章节。

```text
$manSECTION-NUMBER commandname
```

我把常用手册的八类内容列在这里。

1. 用户命令
2. 系统调用
3. C 库函数
4. 设备与网络接口
5. 文件格式
6. 游戏与屏保
7. 环境、表、宏
8. 系统管理命令和后台服务

例如，`whatis crontab` 列出了第 1 节和第 5 节。下面直接查看第 5 节。

```text
$whatis crontabcrontab(1)          - maintain crontab filesfor individualusers(V3)crontab(5)          - tablesfor driving cron$ man 5 crontab
```

## 42. tail

`tail` 默认显示文件末尾的 10 行。

```text
$tail filename.txt
```

用 `-n` 指定行数。

```text
$tail -nN filename.txt
```

查日志时，我常用 `-f` 持续查看文件末尾新增的内容，按 `Ctrl+C` 结束。

```text
$ tail-f log-file
```

## 43. less

查看大型日志文件时，我喜欢用 `less` 按需读取内容，省得一次加载整个文件。

```text
$ less huge-log-file.log
```

打开文件后，我常用下面两个按键前后翻页。

```text
CTRL+F – forward onewindowCTRL+B – backward onewindow
```

## 44. su

`su` 用来切换账户，超级用户可以直接切换到其他账户。

```text
$su -USERNAME
```

这个例子里，`john` 以 `raj` 的身份执行 `ls`，执行结束后回到 `john` 的账户。

```text
[john@dev-server]$su - raj -c'ls'[john@dev-server]$
```

切换到指定用户，同时选用指定的 Shell。

```text
$ su-s'SHELLNAME' USERNAME
```

## 45. mysql

本机没有安装 MySQL 服务端时，也可以用客户端连接远程数据库。

连接远程数据库，按提示输入密码。

```text
$mysql -u root -p -h192.168.1.2
```

连接本地数据库。

```text
$mysql -u root -p
```

原例把密码紧接在 `-p` 后面，中间没有空格。

## 46. yum

用 `yum` 安装 Apache。

```text
$yum install httpd
```

更新 Apache。

```text
$yum update httpd
```

卸载 Apache。

```text
$yum remove httpd
```

## 47. rpm

用 `rpm` 安装 Apache。

```text
# rpm -ivh httpd-2.2.3-22.0.1.el5.i386.rpm
```

更新 Apache。

```text
# rpm -uvh httpd-2.2.3-22.0.1.el5.i386.rpm
```

卸载 Apache。

```text
# rpm -ev httpd
```

## 48. ping

向远程主机发送 5 个数据包。

```text
$ping -c5 gmail.com
```

## 49. date

设置系统日期。

```text
# date -s"01/31/2010 23:59:53"
```

修改系统时间后，同步硬件时间和系统时间。

```text
# hwclock –systohc# hwclock --systohc –utc
```

## 50. wget

从网络下载文件。

```text
$wgethttp://prdownloads.sourceforge.net/sourceforge/nagios/nagios-3.2.1.tar.gz
```

下载时指定保存的文件名。

```text
$ wget -O taglist.zip http://www.vim.org/scripts/download_script.php?src_id=7701
```


## 贴在桌面上的速查图

[![深色的命令速查图，左侧按文件、进程、权限和查找分类，右侧两栏是 Vim，右下角有一只企鹅](cli-wallpaper.png)](cli-wallpaper.png)

*旧稿结尾的命令速查壁纸。 [旧稿原图](https://pic2.zhimg.com/v2-9d2a7a7f5e7eb2e55f56b958c0e5066f_1200x500.jpg)*

一口气背完五十组命令挺难，我更喜欢把这种壁纸放在桌面上。最左边看文件和网络，第二列翻进程和权限，右边两列专门留给 Vim。想找具体的写法，还是回到开头的索引，点命令名跳到例子里。

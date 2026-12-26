---
title: "Laravel API 开发笔记"
date: 2019-06-16T20:39:00+08:00
draft: false
author: Believe firmly
tags:
  - 笔记
categories: []
---

用 Postman 查横幅、交表单，两次拿到的 `code` 为什么可能一样？我把当时的 Laravel API 示例分开来读。先看路由把请求交给谁，再看控制器查了什么、提交前检查了什么，最后回到 Postman 对照结果。

<!--more-->

## 在 api.php 中声明路由

我把接口路由集中写在 `api.php` 里。读取数据用 `GET`，创建用 `POST`，更新用 `PUT`，删除用 `DELETE`。

这份路由表只列了读取和提交的例子。读第一条时，先认出路径中代表横幅编号的部分，再到控制器里找同名方法。

```php

header('Access-Control-Allow-Origin:*'); //跨域访问

Route::get('/banner/{banner_id}', 'Api\GetController@banner');

Route::get('/page', 'Api\GetController@page');

Route::get('/cate/{cate_id}', 'Api\GetController@cate');

Route::get('/list/{art_id}', 'Api\GetController@list');

Route::get('/logo/{nav_id}', 'Api\GetController@logo');

Route::post('/book','Api\PostController@Book');

```

## 控制器的公共逻辑

我把返回数据的格式写进 `ApiController`，各个接口的控制器再继承它。查询和提交都返回两个字段，区别在于前者把查询结果放进 `data`，后者放的是一句“提交成功”。

```php
class ApiController extends BaseController
{
        //指定返回数据
    public function  response($data,$code=201)
    {
        return ['code'=>$code,'data'=>$data];
    }

    public function PostApi($code=201)
    {

            return [
                'code'=>$code,
                'data'=>'提交成功'
            ];


    }
}
```

## 两个控制器分别处理什么

### GET 请求

从横幅看起，方法收到编号后按编号查询，再把结果交给公共方法。代码里还留了取全部记录的分支，路由里的编号占位符却没有标为可选，不能据此推断省略编号也能匹配。

```php
class GetController extends   ApiController
{

//banner
    public function banner($banner_id)
    {
        if($banner_id){
        $data = Banner::where('Banner_id',$banner_id)->get();
        }else{
        $data = Banner::get();
        }

       return $this->response($data);
   }
    //亮点
    public function  page()
    {
        $page = Page::where('page_id',1)->get();
        return $this->response($page);
    }
    //设计师
    public function  cate($cate_id)
    {
        if($cate_id){
            $data = Cate::where('cata_id',$cate_id)->get();
        }else{
            $data = Cate::get();
        }
        return $this->response($data);
    }
//楼盘列表
    public function  list($list_id)
    {
        if($list_id){

          $data = DB::table('list')
              ->join('cate', 'list.cate_id', '=', 'cate.cate_id')
              ->where('art_id',$list_id)
              ->get();

//
        }else{
            $data = Word::get();
        }
        return $this->response($data);
    }
    //logo
    public function nav($logo_id)
    {
        if($logo_id){
            $data = Nav::where('nav_id',$logo_id)->get();
        }else{
            $data = Nav::get();
        }

        return $this->response($data);
    }





}

```

对照路由和方法时，我会把参数名、方法名和字段名分开看。

- **logo 路由**指向 `GetController@logo`，路径参数是 `nav_id`，摘录里展示的却是 `nav($logo_id)`。
- **列表路由**的 `art_id` 在方法里用 `$list_id` 接收，查询时用的仍是文章编号。
- **分类查询**写的是 `cata_id`，列表联表时用的是 `cate_id`。

logo 对应的方法和分类字段的实际拼写，得对照当时的项目才能确定。

### POST 请求

提交表单时，`Book` 方法接收经过校验的请求，去掉两个表单辅助字段，补上提交时间。代码最后直接返回成功提示，没有根据 `$re` 区分成功和失败。

```php
//前台提交信息
class PostController extends  ApiController
{
    public function Book(Bookrequest $bookrequest  )
    {
        $input = Input::except('_token', '_method');
        $input['book_time'] = time();
        $re = Book::create($input)->get();
        $re;
        return $this->PostApi();
    }
}

```

## 在 Request 层校验数据

用来校验表单的是前面传给 `Book` 的请求类。先看权限判断，这个例子里直接返回允许。

```php
   public function authorize()
    {
        //权限开启
        return true;
    }

```

接着看入库前的五个必填字段。姓名和电话都有限制，电话还要在表中查重。测试表单时，我会按这里的字段名逐项核对。

```php

   public function rules()
    {
        return [
            'book_name'=>'required|min:2',
            'book_call'=>'required|min:11|max:13|unique:book',
            'book_lp'=>'required|min:1',
            'book_m'=>'required|min:1',
            'book_view'=>'required|min:1'

        ];


    }
    
    
```

## 在 Postman 里核对测试数据

回到开头的问题。一个查横幅，一个交表单，怎么返回的 `code` 都可能是 `201`？沿着图里的两条线看，最后都能追到 `ApiController`。

[![获取横幅经 banner 和 response 返回查询结果，提交表单经 Bookrequest、Book 和 PostApi 返回提交成功，响应体 code 都默认是 201](route-response.svg)](route-response.svg)

图的右边只画了通过校验的情况。遇到和图中不一样的结果，我先在 Postman 里核对请求方法和路径，再按下表回到代码里找原因。

| 要测试的操作 | 核对请求 | 对照代码 |
| --- | --- | --- |
| 获取横幅 | `GET /banner/{banner_id}`，把占位符换成已有的编号 | `banner` 用编号查询，`response` 把结果放进 `data` |
| 提交表单 | `POST /book`，对照 `rules()` 里的五个字段 | 校验规则在 `Bookrequest`，提交逻辑在 `Book`，返回内容看 `PostApi` |

看 `response()` 和 `PostApi()` 的参数，两边都写了 `$code=201`。这解释了为什么两个例子的响应体里会出现同一个数字。实际的 **HTTP 状态码** 要在 Postman 的[响应状态栏](https://learning.postman.com/docs/use/send-requests/response-data/responses/)里看，不能从 JSON 里的 `code` 倒推。

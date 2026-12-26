---
title: "Laravel API 开发笔记"
date: 2019-06-16T20:39:00+08:00
draft: false
author: Believe firmly
tags:
  - 笔记
categories: []
---

写接口时，我先在路由里写清楚要处理的请求，再把公共逻辑、具体业务和入库校验分开。这里留一份当时的 Laravel API 示例。

<!--more-->

## 在 api.php 中声明路由

我把接口路由集中写在 `api.php` 里。读取数据用 `GET`，创建用 `POST`，更新用 `PUT`，删除用 `DELETE`。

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

我把共用的逻辑写进 `ApiController`，再让各个接口的控制器继承它。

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

### POST 请求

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

先处理访问权限。

```php
   public function authorize()
    {
        //权限开启
        return true;
    }

```

再定义入库前各个字段的校验规则。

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

把两个接口放在一起读，有个地方挺有意思。一个查横幅，一个交表单，怎么返回的 `code` 都可能是 `201`？顺着两条路往下找，答案就在前面的 `ApiController` 里。

[![获取横幅经 banner 和 response 返回查询结果，提交表单经 Bookrequest、Book 和 PostApi 返回提交成功，响应体 code 都默认是 201](route-response.svg)](route-response.svg)

这是按上面那段代码画的，右边只画通过校验的情况。要是请求跑出来和图里不一样，我会先在 Postman 里核对方法和路径，再顺着表格找回对应的代码。

| 要测试的操作 | 核对请求 | 对照代码 |
| --- | --- | --- |
| 获取横幅 | `GET /banner/{banner_id}`，把占位符换成已有的编号 | `banner` 用编号查询，`response` 把结果放进 `data` |
| 提交表单 | `POST /book`，对照 `rules()` 里的五个字段 | 校验规则在 `Bookrequest`，提交逻辑在 `Book`，返回内容看 `PostApi` |

看 `response()` 和 `PostApi()` 的参数，两边都写了 `$code=201`。这解释了为什么两个例子的响应体里会出现同一个数字。实际的 **HTTP 状态码** 要在 Postman 的[响应状态栏](https://learning.postman.com/docs/use/send-requests/response-data/responses/)里看，不能从 JSON 里的 `code` 倒推。

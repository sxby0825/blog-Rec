---
title: "Laravel 开发笔记：用文章分类串起后台和模板"
date: 2017-08-09T12:06:00+08:00
draft: false
tags:
  - laravel
  - 笔记
categories: []
---

练习 Laravel 时，我从博客后台的文章分类入手。一个分类既要能增删改，又要能调整顺序、设置父子关系，正好可以把控制器、模板和表单验证串起来。

<!--more-->

## 在控制器里维护分类

### 新增分类

```php
public function store()
    {
   	 //获取用户输入并剔除数组中不需要的元素
        $Input =Input::except('_token','art_img');
 		 // 获取当前时间戳
        $Input['art_time'] = time();

        $re= Word::create($Input);
        if ($re){
            return redirect('list');
        } else{

            return "<script>alert('提交失败');history.go(-1);</script>";
        }

}
```

### 删除分类

```php
    public function show($cate_id)
    {
        $re = Cate::where('cate_id',$cate_id)->delete(); //删除那一条
        if ($re){
            Cate::where('cate_pid',$cate_id)->update(['cate_pid'=>0]);//更新删除剩下的子集分类调整为顶级
            return "<script>alert('删除分类成功');history.go(-1);</script>";
        }else{

            return "<script>alert('修改分类失败');history.go(-1);</script>";
        }
    }
```

### 修改分类

```php
   public function update($cate_id)
    {

        $input = Input::except('_token', '_method', 'sort');//提出传输数据
        $re = Cate::where('cate_id', $cate_id)->update($input);//告诉更新那一条where条件，等于；
        if ($re) {
            return redirect('cate');
        } else {
            return "<script>alert('修改分类失败');history.go(-1);</script>";
        }
    }
```

## 调整排序

处理排序时，我先声明 POST 路由。下面这个例子用的是导航项，修改输入框的值后，`onchange` 事件就会触发 `changeOrder`。

```html
      <input type="text" onchange="changeOrder(this,{{$v->nav_id}})" value="{{$v->nav_order}}">
```

当时项目里还引入了 Uploadify。这里用 JavaScript 异步提交排序数据。

```javascript
    function changeOrder(obj,nav_id){	
        var nav_order = $(obj).val();
        $.post("{{url('admin/navs/changeorder')}}",{'_token':'{{csrf_token()}}','nav_id':nav_id,'nav_order':nav_order},function(data){
            if(data.status == 0){
                layer.msg(data.msg, {icon: 6});
            }else{
                layer.msg(data.msg, {icon: 5});
            }
        });
    }
```

控制器收到请求后，再处理排序。

```php
 public function changeOrder()
    {
        $input = Input::all();
        $navs = Navs::find($input['nav_id']);
        $navs->nav_order = $input['nav_order'];
        $re = $navs->update();
        if($re){
            $data = [
                'status' => 0,
                'msg' => '自定义导航排序更新成功！',
            ];
        }else{
            $data = [
                'status' => 1,
                'msg' => '自定义导航排序更新失败，请稍后重试！',
            ];
        }
        return $data;
    }
```

## 把数据传给前台

先排序、分页，再把结果传到模板。

```php
  	//用orderBy通过ID排倒叙，并用paginate向页面输入10条信息用 调用links方法显示分页信息
   $Word = Word::orderBy('art_id', 'desc')->paginate(1);
  	 //compact页面大范围使用 with部分 传入变量
    return view('admin.list',compact('Word'));
```

### 在模板里显示数据

```html
@extends
@section
@foreach
			//if语句的用法{{--如果父级标题id等于当前子级标题id就默认选中--}}
@if($d->cate_id==$shuju->cate_pid) selected @endif 

{{！！  ！！}}可以将一些敏感元素排除
```

## 表单提交和验证

表单提交时，请求方法要和资源路由一致。下面两种写法都用来模拟 PUT 请求。

```html
  <input type="hidden" name="_method" value="put">
  ————————————————————————————————————————————————
  {{method_field('PUT')}}
```

### 在后台校验字段

```php
    $tiaojian = ['nav_name' =>'required','nav_url'=> 'required'];
    $fanhui   = ['nav_name.required' => '导航名称不能为空', 'nav_url'=>'导航地址不能为空'];    
     $Validator = Validator::make($input,$tiaojian,$fanhui);
```

校验没有通过时，把错误信息返回给模板。

```php
if($validator->passes()){
  returen '1';
}else{
  //返回错误信息到前台接受
  return back()->withErrors($validator);
}
```

### 在模板里显示错误

```html
//如果传过来有错误就会输出信息
   @if(count($errors)>0
            
                //传过来的输出是数组形式所以要循环打印错误
                    @foreach($errors->all() as $error)
                      {{$error}}
                    @endforeach
             
                @endif
            </div>
        @endif
```

## 删除文章前先确认

这里换成删除文章的例子。写点击事件时，我参考了 Uploadify 文档。用户点击删除后，页面先弹出确认框，确认后才向后台提交请求。

```javascript
   function delArt(art_id) {
        layer.confirm('您确定要删除这篇文章吗？', {
            btn: ['确定','取消'] //按钮
        }, function(){
            $.post("{{url('admin/article/')}}/"+art_id,{'_method':'delete','_token':"{{csrf_token()}}"},function (data) {
                if(data.status==0){
                    location.href = location.href;
                    layer.msg(data.msg, {icon: 6});
                }else{
                    layer.msg(data.msg, {icon: 5});
                }
            });
        }, function(){

        });
    }
```

后台控制器的处理方法如下。

```php
 public function destroy($art_id)
    {
        $re = Article::where('art_id',$art_id)->delete();
        if($re){
            $data = [
                'status' => 0,
                'msg' => '文章删除成功！',
            ];
        }else{
            $data = [
                'status' => 1,
                'msg' => '文章删除失败，请稍后重试！',
            ];
        }
        return $data;
    }
```

## 管理子分类

我把整理分类层级的逻辑写在模型里，在控制器里调用 `tree` 方法。

```php
        public function tree()
       {
           $cate = $this->all();
           return $this->getTree($cate, 'cate_name', 'cate_id', 'cate_pid');
       }


    public function getTree($data, $field_name, $field_id = 'id', $field_pid = 'pid', $pid = 0)
    {
        $arr = array();
        foreach ($data as $k => $v) {
            if ($v->$field_pid == $pid) {
                $data[$k]["_" . $field_name] = $data[$k][$field_name];
                $arr[] = $data[$k];
                foreach ($data as $m => $n) {
                    if ($n->$field_pid == $v->$field_id) {
                        $data[$m][$field_name] =  ''.'├─ '.$data[$m][$field_name];
                        $arr[] = $data[$m];
                    }
                }
            }
        }
        return $arr;

    }
```

控制器里这样调用模型。

```php
 public function index()
    {
        $cate = (new Cate)->tree();
        return view('admin.cate')->with('fl', $cate);
    }
```

## 让多个页面共用数据

有些数据每个页面都要用，我就把传递这些数据的逻辑放到构造方法里。

```php
  public function __construct()
    {
   
        $navs = Navs::all();
        View::share('navs',$navs);
   
    }
```

## 网站配置和 Artisan 命令

配置网站时，我还会查这份 [Artisan 常用命令](http://blog.csdn.net/jiandanokok/article/details/72897682)。

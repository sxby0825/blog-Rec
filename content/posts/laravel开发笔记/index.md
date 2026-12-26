---
title: "Laravel 开发笔记：用文章分类串起后台和模板"
date: 2017-08-09T12:06:00+08:00
draft: false
tags:
  - laravel
  - 笔记
categories: []
---

我练习 Laravel 时，从博客后台的文章分类入手。改一个分类，要回填它的上级。删掉一个分类，还得想好下面的子分类放到哪里。把新增、删除、修改和排序连起来看，控制器、模板和表单验证也就串起来了。

<!--more-->

## 在控制器里维护分类

下面几段都来自当时的后台练习。新增、排序和删除文章分别借用了不同的模型，读的时候可以先看每段接收哪个字段、最后把结果交给谁。

### 新增分类

先看新增表单怎样处理。`store()` 去掉 `_token` 和 `art_img`，补上时间戳，再把数据交给 `Word::create($Input)`。写入成功就跳到 `list`。

这一段用的是 Word 和文章字段，后面删改分类用的是 Cate。这里只能看出新增时怎样整理输入，分类本身写进哪个模型，还得回到当时的项目核对。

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

我先按 `cate_id` 删除选中的分类。只有删除成功，才会去找父编号等于这个编号的记录，把它们的 `cate_pid` 改为 `0`。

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

[![删除分类前后，直属子分类升到顶级，下一层仍归原来的父分类](category-parent.svg)](category-parent.svg)

图里删掉的是甲。乙、丙原先都挂在甲下面，现在一起升到顶级。丁的父分类一直是乙，所以这次更新不会改动丁。要是删除本身失败，代码里弹出的提示却是“修改分类失败”。

### 修改分类

修改时，传给方法的分类编号用来定位记录。表单里的 `_token`、`_method` 和 `sort` 不参与这次更新，排序单独处理。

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

我先声明 POST 路由，再把排序输入框和导航项的编号关联起来。这里换用导航举例。改动输入框的值后，`onchange` 事件触发 `changeOrder`。

```html
      <input type="text" onchange="changeOrder(this,{{$v->nav_id}})" value="{{$v->nav_order}}">
```

当时项目里还引入了 Uploadify。这里实际提交排序的是 JavaScript 里的 `$.post`，一起传过去的有令牌、导航编号和新的排序值。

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

控制器按编号找到导航项，写入排序值，再把状态和提示文字返回给上面的回调。前端用状态值区分成功和失败。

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

列表页按文章编号倒序排列，再把结果以 `Word` 这个名字交给 `admin.list`。注释写的是每页 10 条，实际调用 `paginate(1)`，所以每页只取 1 条。

```php
  	//用orderBy通过ID排倒叙，并用paginate向页面输入10条信息用 调用links方法显示分页信息
   $Word = Word::orderBy('art_id', 'desc')->paginate(1);
  	 //compact页面大范围使用 with部分 传入变量
    return view('admin.list',compact('Word'));
```

### 在模板里显示数据

选上级分类时，把候选分类的编号和当前记录的父编号逐个比较。两者相同，就让这一项默认选中。末行是模板输出的随手标记。输出转义和过滤内容是两件事，不能靠这串全角符号过滤敏感内容。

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

以导航表单为例，名称和地址都要填。两项用的都是必填规则。第一条自定义提示按“字段名.规则名”写，第二条只写了字段名，核对提示时要留意这个差别。

```php
    $tiaojian = ['nav_name' =>'required','nav_url'=> 'required'];
    $fanhui   = ['nav_name.required' => '导航名称不能为空', 'nav_url'=>'导航地址不能为空'];    
     $Validator = Validator::make($input,$tiaojian,$fanhui);
```

校验没通过时，我让页面返回表单，把错误信息带回模板。PHP 变量名区分大小写，前面的 `$Validator` 和下面的 `$validator` 要统一才能引用同一个对象。成功分支里的 `returen` 指的是 `return`。

```php
if($validator->passes()){
  returen '1';
}else{
  //返回错误信息到前台接受
  return back()->withErrors($validator);
}
```

### 在模板里显示错误

模板先判断有没有错误，再逐条显示提示。读这段时，外层看条件判断，内层看循环。开头的条件少了右括号，末尾还有重复的条件结束标记。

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

控制器按文章编号删除记录，再返回状态和提示。上面的回调收到成功状态后会刷新当前页。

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

我把整理分类层级的逻辑写在模型里，控制器只调用 `tree` 方法。外层循环先挑出顶级分类，内层循环再把直属子分类排到它后面。这里写了两层循环，没有继续递归查找更深的层级。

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

排好以后，控制器把这份列表交给 `admin.cate`，模板里用 `fl` 取它。

```php
 public function index()
    {
        $cate = (new Cate)->tree();
        return view('admin.cate')->with('fl', $cate);
    }
```

## 让多个页面共用数据

导航栏在好几个页面上都要显示。为了省去每次给模板单独传值的麻烦，我在构造方法里取出所有导航项，再用 `View::share` 共享给视图。

```php
  public function __construct()
    {
   
        $navs = Navs::all();
        View::share('navs',$navs);
   
    }
```

## 网站配置和 Artisan 命令

配置网站时，我还会查这份 [Artisan 常用命令](http://blog.csdn.net/jiandanokok/article/details/72897682)。

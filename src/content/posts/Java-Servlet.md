---
title: Java Servlet 基础
date: 2026-12-03
summary: Java 安全知识点的原理与利用链学习笔记。
category: Java 安全
tags: [Java, Servlet, Tomcat]
---

维基:
:::note
**Servlet**（Server Applet），全称**Java Servlet**。是用[Java](https://zh.wikipedia.org/wiki/Java "Java")编写的[服务器](https://zh.wikipedia.org/wiki/%E6%9C%8D%E5%8A%A1%E5%99%A8 "服务器")端[程序](https://zh.wikipedia.org/wiki/%E7%A8%8B%E5%BA%8F "程序")。其主要功能在于交互式地浏览和修改数据，生成动态[Web](https://zh.wikipedia.org/wiki/Web "Web")内容。狭义的Servlet是指Java语言实现的一个[接口](https://zh.wikipedia.org/wiki/%E4%BB%8B%E9%9D%A2_\(%E8%B3%87%E8%A8%8A%E7%A7%91%E6%8A%80\) "界面 (信息技术)")，广义的Servlet是指任何实现了这个Servlet接口的[类](https://zh.wikipedia.org/wiki/%E7%B1%BB_\(%E8%AE%A1%E7%AE%97%E6%9C%BA%E7%A7%91%E5%AD%A6\) "类 (计算机科学)")，一般情况下，人们将Servlet理解为后者。
:::
Servlet由`javax.servlet.GenericServlet`实现,可以继承这个类来完成自定义的Servlet应用
其中,`javax.servlet.http.HttpServlet`实现了专门响应HTTP的Servlet,这里提到一点,JSP也是`HttpServlet`的拓展

# Servlet项目结构
创建:
![](/img/Java-Servlet/Pasted%20image%2020261203230932.png)

项目结构如下:
![](/img/Java-Servlet/Pasted%20image%2020261203231018.png)
mian/java下是主程序,resources
resources 目录存放资源文件, 并随 war/jar 一起打包
webapp 目录相当于服务器的 www 目录, 客户端可直接访问

webapp/WEB-INF 目录为安全目录, 客户端无法直接访问, 一般存放 web.xml 以及 class 和 lib 文件

一个基本的Servlet写法:
```java
package com.example.demo;  
  
import javax.servlet.*;  
import javax.servlet.http.*;  
import javax.servlet.annotation.*;  
import java.io.IOException;  
import java.io.PrintWriter;  
  
@WebServlet(name="test" ,value="/")  
public class HelloServlet extends HttpServlet{  
    @Override  
    protected void doGet(HttpServletRequest req,HttpServletResponse res) throws IOException,ServletException{  
        PrintWriter pw = response.getWriter();  
        pw.write("<h1>Hello World</h1>");  
        pw.flush();  
    }  
  
}
```
其中,@WebServlet的name可以省略,value指的是指定路由,必须要存在,然后注意这里如果我们设置value为`/`的话其实就是匹配全局`/*`也就是接受所有路径
然后就是一个 Servlet 继承自 HttpServlet 抽象类, HttpServlet 中定义了与 http 请求方法相对应的抽象方法, 以 `do + HTTP 方法动词` 命名
我们可以进行override来进行重写
![](/img/Java-Servlet/Pasted%20image%2020261205145059.png)=

### HttpServletRequest & HttpServletResponse
对于我们上述传入的这两个值,是Servlet对http请求和响应的封装.
其中
HttpServletRequest

- getMethod(): 返回请求方法
- getRequestURI(): 返回请求路径
- getQueryString(): 返回完整请求参数
- getParameter(name): 返回请求参数
- getInputStream(): 获取输入流
- getCookies(): 返回所有 cookie
- getHeader(name): 返回指定 header
- getRemoteAddr(): 返回客户端 ip 地址
另外可以把 HttpServletRequest 当成 map 来用, 一般多用于 Servlet 之间的转发
- getAttribute(key): 设置属性
- setAttribute(key, value): 获取属性
- removeAttribute(key): 删除属性

HttpServletResponse

- setStatus(code): 设置相应代码
- setContentType(type): 设置 body 类型
- setCharacterEncoding(charset): 设置字符编码
- setHeader(name, value): 设置 header
- addCookie(cookie): 设置 cookie
- getOutputStream(): 获取输出流
- getWriter(): 获取字符流


```java
package com.example.demo;  
  
import javax.servlet.*;  
import javax.servlet.http.*;  
import javax.servlet.annotation.*;  
import java.io.IOException;  
import java.io.PrintWriter;  
  
@WebServlet(name="test" ,value="/")  
public class HelloServlet extends HttpServlet{  
    @Override  
    protected void doGet(HttpServletRequest req,HttpServletResponse res) throws IOException,ServletException{  
        String url = req.getRequestURI();  
        String ip = req.getRemoteAddr();  
        PrintWriter pw = res.getWriter();  
        pw.write("<h1>Hello World</h1>");  
        pw.write("MyRequestUrl:"+ url + "<br />");  
        pw.write("my IP:"+ip);  
        pw.flush();  
    }  
  
}
```
![](/img/Java-Servlet/Pasted%20image%2020261205145924.png)

### 重定向和转发
重定向:`response.sendRedirect("http://www.baidu.com/");`
转发
```java
RequestDispatcher rd = request.getRequestDispatcher("/user");
rd.forward(request, response);
```
在转发的时候Servlet会共享HttpServletRequest和HttpServletResponse对象,所以我们可以利用这一点来进行共享数据
HelloServlet.java
```java
package com.example.demo;  
  
import javax.servlet.*;  
import javax.servlet.http.*;  
import javax.servlet.annotation.*;  
import java.io.IOException;  
import java.io.PrintWriter;  
import java.util.HashMap;  
import java.util.Map;  
  
@WebServlet(name="Delete1" ,value="/")  
public class HelloServlet extends HttpServlet{  
    @Override  
    protected void doGet(HttpServletRequest req,HttpServletResponse res) throws IOException,ServletException{  
        Map<String,Object> user = new HashMap<>();  
        String username = req.getParameter("username");  
        String password = req.getParameter("pass");  
        user.put("username",username);  
        user.put("password",password);  
        req.setAttribute("user",user);  
        RequestDispatcher rd = req.getRequestDispatcher("/user");  
        rd.forward(req,res);  
    }  
  
}
```
ServletDemo2.java
```java
package com.example.demo;  
  
import javax.servlet.Servlet;  
import javax.servlet.ServletException;  
import javax.servlet.annotation.*;  
import javax.servlet.http.HttpServlet;  
import javax.servlet.http.HttpServletRequest;  
import javax.servlet.http.HttpServletResponse;  
import java.io.IOException;  
import java.io.PrintWriter;  
import java.util.Map;  
  
@WebServlet(name="Delete2",value = "/user")  
public class ServletDemo2 extends HttpServlet {  
    @Override  
    public void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException, ServletException {  
        Map userMap = (Map) req.getAttribute("user");  
        res.setContentType("text/html");  
        PrintWriter pw = res.getWriter();  
        pw.write("servlet: " + this.getServletName());  
        pw.write("<br />");  
        pw.write("username: " + userMap.get("username"));  
        pw.write("<br />");  
        pw.write("password: " + userMap.get("password"));  
        pw.flush();  
    }  
}
```
![](/img/Java-Servlet/Pasted%20image%2020261205151631.png)
### Session和Cookie

#### Session
Servlet 中使用 HttpSession 来管理 session, session id 由客户端 cookie 中 `JSESSIONID` 的值来确定
HttpSession
- getId(): 返回 session id
- invalidate(): 销毁 session
- setAttribute(name, value): 设置属性
- getAttribute(name): 获取属性
- removeAttribute(name): 删除属性
```java
HttpSession session = request.getSession();
```
设置属性:
```java
session.setAttribute("islogin", true);
```
然后后面也和前面一样getAttribute,然后check就行了

#### Cookie
Servlet 的 cookie 由 Cookie 类实现, 通过带参构造方法实例化对象
- getName(): 获取 cookie 名称
- getValue(): 获取 cookie 值
- setValue(value): 设置 cookie 值
通过 HttpServletResponse 的 addCookie 方法获取 cookie, 通过 HttpServletRequest 的 getCookies 方法获取所有 cookie
因为 cookie 并不是 Servlet 专属, 所以要想获取指定 cookie 需要先把所有 cookie 都遍历一遍才行

## Dispatcher
```canvs
               ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
               |                                       |
               │            /hello    ┌───────────────┐│
               |          ┌──────────>│ HelloServlet  │|
               │          │           └───────────────┘│
┌───────┐    ┌──────────┐ │ /signin   ┌───────────────┐|
│Browser│───>│Dispatcher│─┼──────────>│ SignInServlet ││
└───────┘    └──────────┘ │           └───────────────┘|
               │          │ /         ┌───────────────┐│
               |          └──────────>│ IndexServlet  │|
               │                      └───────────────┘│
               |              Web Server               |
               └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```
看图可以很好理解,Dispatcher就是一个路由转发器,也就是将不同的路由转发给不同的Servlet来进行处理



### Filter

Filter可以对用户的请求进行拦截,然后进行检查和处理之后再去请求资源,在对响应包的方式也是一样的.
![](/img/Java-Servlet/Pasted%20image%2020261205153002.png)

### 创建一个Filter
```java
package com.example.demo;  
  
import javax.servlet.*;  
import javax.servlet.annotation.*;  
import java.io.IOException;  
  
@WebFilter(urlPatterns = "/*")  
public class FilterDemo implements Filter {  
    @Override  
    public void doFilter(ServletRequest servletRequest, ServletResponse servletResponse,FilterChain filterChain) throws IOException, ServletException {  
        System.out.println("before");  
        filterChain.doFilter(servletRequest, servletResponse);  
        System.out.println("after");  
    }  
    @Override  
    public void init(FilterConfig filterConfig) throws ServletException {  
  
    }  
  
    @Override  
    public void destroy() {  
  
    }  
}
```
在低版本jdk中要实现init和destroy方法,高版本不用
其中 `filterChain.doFilter(servletRequest, servletResponse)` 用于将请求传递至下一个 Filter (如果存在多个 Filter) 或 Servlet

![](/img/Java-Servlet/Screenshot%202026-12-05%20at%2015.53.08.png)
Filter 的拦截顺序由在 web.xml 配置时的顺序指定, 如果使用注解配置, 那么顺序与实现 Filter 接口的类名有关
这里就和前面的写法一样,只需要多加几个就可以按照顺序执行了.

### Listener
Listener 即为监听器, 用于监听事件变化并执行相关代码
监听器的相关概念：

- 事件: 方法调用、属性改变、状态改变等。
- 事件源: 被监听的对象( 例如: request、session、servletContext)
- 监听器: 用于监听事件源对象, 事件源对象状态的变化都会触发监听器
- 注册监听器: 将监听器与事件源进行绑定

我们这里先了解用法,后续在tomcat的两个内存马我会再次深入分析
自己的编写的类要实现`ServletRequestListener`接口
```java
public class EvilListener implements ServletRequestListener
```
然后`ServletRequestEvent`来作为监听的请求事件

## JSP

JSP 即 Java Server Pages, 其本质仍然是 Servlet, 服务器在运行 JSP 时会将其动态编译为 Servlet class 来执行

JSP 语法跟 Java 一致

### 标签

代码: `<% ... %>`,

注释: `<%-- JSP Comment --%>`

echo 标签: `<%= var %>`

### 对象
JSP 内置了 Servlet 中的部分对象

- out: 表示 HttpServletResponse 的 PrintWriter
- session: 表示当前 HttpSession 对象
- request: 表示当前 HttpServletRequest 对象

可以直接使用

### import 和 include

导入包: `<%@ page import="java.io.*" %>`

引入其它 JSP 文件: `<%@ include file="config.jsp" %>`
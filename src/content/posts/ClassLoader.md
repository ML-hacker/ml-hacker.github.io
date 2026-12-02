---
title: ClassLoader 类加载器基础
date: 2026-11-30
summary: Java 安全知识点的原理与利用链学习笔记。
category: Java 安全
tags: [Java, ClassLoader, 类加载器, 双亲委派]
---

类加载器是一个负责加载类的对象,每个非数组类和接口都有记录他的`ClassLoader`,因为数组类是由JVM直接生成,引用类型数组使用组件类型的定义类加载器,基本类数组没有加载器
原理如下图:
![](/img/ClassLoader/Pasted%20image%2020261129162426.png)

### Classloader基础
JVM中包含以下四种Classloader
- BootstrapClassloader 由 C++实现,用于加载`/%JAVA_HOME%/lib`下的JAVA核心类,路径也可由 `-Xbootclasspath` 参数指定
- ExtensionClassloader,用于加载拓展类,也就是在`/%jAVA_HOME%/lib/ext`的拓展类由`sun.misc.Launcher$ExtClassLoader`实现,路径也可由 `-Djava.ext.dirs` 参数指定
- AppClassloader,由`sun.misc.Launcher$AppClassLoader`实现,用来加载当前classpath下的class文件,可用`-Djava.class.path` 参数指定
- UserDefineClassloader, 由开发者自己实现,用来加载开发者自己写的拓展类,通过继承`java.lang.ClassLoader`来定义新的加载器

这些类的继承关系:
![](/img/ClassLoader/Pasted%20image%2020261129165000.png)

在ClassLoader这个抽象类中有三个方法我们要着重去看
- loadClass(): 基于双亲委派机制查找 Class, 调用父加载器的 loadClass 方法或自身的 findClass 方法
- findClass(): 根据名称和位置读取字节码, 并调用 defineClass 方法, 具体实现由子类重写
- defineClass(): 把 byte 数组形式的字节码转换成对应的 Class 对象 (真正加载字节码的地方)


### Classloader加载流程以及双亲委派机制
![](/img/ClassLoader/Pasted%20image%2020261129165606.png)
在JAVA中的类是使用`动态加载`的策略,也就是根据程序的需要,一步步加载需要的Class.
Class的加载方式一般分为两种:
- 显式加载,利用`Class.forName`方法来进行加载,或者使用`loadClass()`方法.
- 隐式加载,通过关键字`new`来加载类,或者通过`类.方法`来调用静态方法或者属性

其中,对于Class.forName有两种加载方法
```java
public static Class<?> forName(String className); 
public static Class<?> forName(String name, boolean initialize, ClassLoader loader);
```
着重看一下第二个方法,initialize,可以用来指定是否需要初始化这个类,也就是初始化一个对象(加载static 类的属性以及执行`{}`代码块的代码),loader指的是我们可以指定交给某个ClassLoader来进行加载,那么第一种方法默认的initialize参数为true,所以会自动加载
<mark>🔵注意一个点就是`ClassLoader`的`loadClass`方法不会初始化类</mark>

加载类的时候使用的是双亲委派机制
![](/img/ClassLoader/Pasted%20image%2020261129171247.png)
JDK8中实现的方法是这样的:
```java
protected Class<?> loadClass(String name, boolean resolve)
    throws ClassNotFoundException
{
    synchronized (getClassLoadingLock(name)) {
        //首先，检查该类是否已经加载过
        Class c = findLoadedClass(name);
        if (c == null) {
            //如果 c 为 null，则说明该类没有被加载过
            long t0 = System.nanoTime();
            try {
                if (parent != null) {
                    //当父类的加载器不为空，则通过父类的loadClass来加载该类
                    c = parent.loadClass(name, false);
                } else {
                    //当父类的加载器为空，则调用启动类加载器来加载该类
                    c = findBootstrapClassOrNull(name);
                }
            } catch (ClassNotFoundException e) {
                //非空父类的类加载器无法找到相应的类，则抛出异常
            }

            if (c == null) {
                //当父类加载器无法加载时，则调用findClass方法来加载该类
                //用户可通过覆写该方法，来自定义类加载器
                long t1 = System.nanoTime();
                c = findClass(name);

                //用于统计类加载器相关的信息
                sun.misc.PerfCounter.getParentDelegationTime().addTime(t1 - t0);
                sun.misc.PerfCounter.getFindClassTime().addElapsedTimeFrom(t1);
                sun.misc.PerfCounter.getFindClasses().increment();
            }
        }
        if (resolve) {
            //对类进行link操作
            resolveClass(c);
        }
        return c;
    }
}
```
所以双亲委派机制的加载流程如下:
- 先判断这个类是否已经被加载了,如果已经被加载过了,那就直接返回
- 类加载器在进行加载的时候,他不会直接去加载这个类,而是委派给自己的父加载器去完成,那么按照前面的继承关系,最后都会走到BootstrapClassLoader进行加载.
- 只有当父加载器没办法加载这个类的时候才会交给子加载器进行加载
- 如果子加载器没办法加载这个对象,则会抛出`ClassNotFoundException`异常

	**JVM 判定两个 Java 类是否相同的具体规则**：JVM 不仅要看类的全名是否相同，还要看加载此类的类加载器是否一样。只有两者都相同的情况，才认为两个类是相同的。即使两个类来源于同一个 `Class` 文件，被同一个虚拟机加载，只要加载它们的类加载器不同，那这两个类就必定不相同。



# 自定义ClassLoader

	注意一点,一个 ClassLoader 在实例化时如果没有指定 parent, 那么它的默认 parent 为 AppClassLoader, 可以通过重写对应的带参构造方法来手动指定 parent ClassLoader

Hello.java
```java
import java.io.IOException;  
  
public class Hello {  
    public Hello(){  
        try{  
            Runtime.getRuntime().exec("open -a Calculator");  
        } catch (IOException e) {  
            throw new RuntimeException(e);  
        }  
    }  
  
}
```

Main.java
```java
import java.io.IOException;  
import java.nio.file.Files;  
import java.nio.file.Path;  
import java.nio.file.Paths;  
  
public class Main extends ClassLoader {  
        private final String basePath;  
  
        public Main(String name, String basePath){  
            super();  
            this.basePath = basePath;  
        }  
        @Override  
        protected Class<?> findClass(String name) throws ClassNotFoundException{  
            byte[] arr;  
            try{  
                Path path = Paths.get(this.basePath, name + ".class");  
                byte[] bytes = Files.readAllBytes(path);  
  
                return defineClass(name,bytes,0,bytes.length);  
            } catch (IOException e) {  
                throw new ClassNotFoundException(name,e);  
            }  
        }  
  
  
    public static void main(String[] args) throws Exception {  
        ClassLoader classLoader = new Main("Detect!","/Users/d05tl3/Desktop/project/JAVA/ClassLoader/ClassLoader/");  
        Class clazz = classLoader.loadClass("Hello");  
        clazz.newInstance();  
    }  
}
```

- 注意一下,在JAVA当中,继承构造一个类的时候,必须要先对父类加载器先初始化,如果没有显式调用super,那么编译器也会自动补上

这里是把本地非classpath加载进来,我们也可以使用URLClassLoader进行远程加载

```java
import java.net.URL;  
import java.net.URLClassLoader;  
  
public Class Demo{  
    public static main(String[] args) throws Exception{  
        URL url = new URL("127.0.0.1:8080");  
        URLClassLoader urlClassLoader = new URLClassLoader(new URL[]{url});  
        Class clazz = urlClassLoader.loadClass("hello");  
        clazz.newInstance();  
    }  
        }
```

最后说一下,获取Classloader的常见的几种方法
```java
ClassLoader loader = Thread.currentThread().getContextClassLoader(); 
ClassLoader loader = ClassLoader.getSystemClassLoader(); 
ClassLoader loader = this.getClass().getClassLoader();
```




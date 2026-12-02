---
title: WebSocket学习
date: 2025-03-19
summary: Web 安全知识点的原理分析与实践记录。
category: Web 安全
tags:
- WebSocket
- JavaScript
draft: true
---


Server 
```javascript
var app = require('express')();
var server = require('http').Server(app);
var WebSocket = require('ws');

//实例化server监听8080端口
var wss = new WebSocket.Server({ port : 8080 });

wss.on('connection',function connection(ws){
	console.log('server:Receive Connection.');

	wss.on('message',function incoming(message){
			conosle.log('server: Receive: %s',message);
		});
});

app.get('/',function (req,res){
	res.sendfile(__dirname + '/index.html');


});
app.listen(3000);
```
Client,js
```javascript
<script>
  var ws = new WebSocket('ws://localhost:8080');
  ws.onopen = function () {
    console.log('ws onopen');
    ws.send('from client: hello');
  };
  ws.onmessage = function (e) {
    console.log('ws onmessage');
    console.log('from server: ' + e.data);
  };
</script>
```
![](/img/WebSocket学习/1.png)
可以看到是连接上了

# 如何建立连接
客户端通过HTTP请求与WebSocket服务端协商升级协议。协议升级完成后，后续的数据交换则遵照WebSocket的协议。

## 客户端
协议升级，客户端先以http报文格式请求，注意这里只能用get
![](/img/WebSocket学习/2.png)
```http
GET / HTTP/1.1 
Host: localhost:8080 
Origin: http://127.0.0.1:3000 
Connection: Upgrade 
Upgrade: websocket 
Sec-WebSocket-Version: 13 
Sec-WebSocket-Key: w4v7O6xFTi36lq3RNcgctw==
```
- `Connection: Upgrade`：表示要升级协议
- `Upgrade: websocket`：表示要升级到websocket协议。
- `Sec-WebSocket-Version: 13`：表示websocket的版本。如果服务端不支持该版本，需要返回一个`Sec-WebSocket-Version`header，里面包含服务端支持的版本号。
- `Sec-WebSocket-Key`：与后面服务端响应首部的`Sec-WebSocket-Accept`是配套的，提供基本的防护，比如恶意的连接，或者无意的连接。

![](/img/WebSocket学习/3.png)
### 3、Sec-WebSocket-Accept的计算

`Sec-WebSocket-Accept`根据客户端请求首部的`Sec-WebSocket-Key`计算出来。

计算公式为：

1. 将`Sec-WebSocket-Key`跟`258EAFA5-E914-47DA-95CA-C5AB0DC85B11`拼接。
2. 通过SHA1计算出摘要，并转成base64字符串。

伪代码如下：

```javascript
>toBase64( sha1( Sec-WebSocket-Key + 258EAFA5-E914-47DA-95CA-C5AB0DC85B11 )  )
```

验证下前面的返回结果：

```javascript
const crypto = require('crypto');
const magic = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const secWebSocketKey = 'w4v7O6xFTi36lq3RNcgctw==';

let secWebSocketAccept = crypto.createHash('sha1')
	.update(secWebSocketKey + magic)
	.digest('base64');

console.log(secWebSocketAccept);
// Oy4NRAQ13jhfONC7bP8dTKb4PTU=
```

最后面贴一个数据帧
![](/img/WebSocket学习/4.png)

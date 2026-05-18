# mimotion
![ 刷步数](https://github.com/xunichanghuan/mimotion-run/actions/workflows/run.yml/badge.svg)
[![GitHub forks](https://img.shields.io/github/forks/xunichanghuan/mimotion-run?style=flat-square)](https://github.com/xunichanghuan/mimotion-run/network)
[![GitHub stars](https://img.shields.io/github/stars/xunichanghuan/mimotion-run?style=flat-square)](https://github.com/xunichanghuan/mimotion-run/stargazers)
[![GitHub issues](https://img.shields.io/github/issues/xunichanghuan/mimotion-run?style=flat-square)](https://github.com/xunichanghuan/mimotion-run/issues)

# 小米运动自动刷步数

> 小米运动自动刷步数

## 本地网页使用

```bash
./run-web.sh
```

启动后打开 `http://127.0.0.1:8000`，在页面输入 Zepp Life / 小米运动账号、密码和步数即可提交。

页面里的“模拟走路”会按配速和倍速逐步增加当前步数；勾选“分段提交”后，会每隔 5-15 分钟随机提交当前累计步数，达到目标时再补一次最终步数。

模拟走路参数：

- 配速：每分钟模拟增加的步数，默认 110，接近成年男性普通步行节奏。
- 倍速：把配速按倍数加速，默认 1x，表示按真实时间模拟。
- 提交间隔：每次提交成功后重新随机下一次提交时间，范围 5-15 分钟。
- 最小增量：距离上次成功提交至少增加多少步才允许再次提交，默认 100 步。

## Docker 部署

服务器需要先安装 Docker 和 Docker Compose。进入项目目录后执行：

```bash
cp .env.example .env
```

编辑 `.env`，把域名改成你的实际域名：

```env
ALLOWED_HOSTS=steps.example.com
```

然后启动：

```bash
docker compose up -d --build
```

容器端口只绑定到服务器本机 `127.0.0.1:58427`，公网不能直接通过 `服务器IP:58427` 访问。需要配置域名反向代理到本机端口后访问：

```text
https://你的域名
```

常用命令：

```bash
docker compose logs -f
docker compose ps
docker compose restart
docker compose down
```

如果要改本机反代端口，例如宿主机用 `28000`，修改 `docker-compose.yml`：

```yaml
ports:
  - "127.0.0.1:28000:8000"
```

Nginx 示例：

```nginx
server {
    listen 80;
    server_name steps.example.com;

    location / {
        proxy_pass http://127.0.0.1:58427;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Caddy 示例：

```caddyfile
steps.example.com {
    reverse_proxy 127.0.0.1:58427
}
```

云厂商安全组不需要放行 `58427`，只放行域名入口用的 `80/443`。生产环境建议启用 HTTPS，因为页面会提交账号和密码。

## Github Actions 部署指南

### 一、Fork 此仓库

### 二、设置账号密码
# 20230224新增
添加名为  **CONFIG**的变量: Settings-->Secrets-->New secret ,使用下面json模板配置多账户，支持邮箱,手机号
```
{
  "TG_BOT_TOKEN": "telegram TG_BOT_TOKEN，如果没有，请留空",
  "TG_USER_ID": "telegram TG_USER_ID，如果没有，请留空",
  "SKEY": "酷推skey，如果没有，请留空",
  "SCKEY": "server酱sckey，如果没有，请留空",
  "POSITION": "是否开启企业微信推送，如果没有，请留空",
  "CORPID": "企业ID， 登陆企业微信，在我的企业-->企业信息里查看，如果没有，请留空",
  "CORPSECRET": "企业微信自建自建应用，每个自建应用里都有单独的secret，如果没有，请留空",
  "AGENTID": "填写你的企业微信自建应用ID，不加引号，是个整型常数,就是AgentId，如果没有，请留空",
  "TOUSER": "指定接收消息的成员，成员ID列表（多个接收者用”&#166;”分隔，最多支持1000个）。特殊情况：指定为”@all”，则向该企业应用的全部成员发送如果没有，请留空",
  "TOPARTY": "指定接收消息的部门，部门ID列表，多个接收者用”&#166;”分隔，最多支持100个。当touser为”@all”时填写”@all”，如果没有，请留空",
  "TOTAG": "指定接收消息的标签，标签ID列表，多个接收者用”&#166;”分隔，最多支持100个。当touser为”@all”时填写”@all”，如果没有，请留空",
  "OPEN_GET_WEATHER": "开启根据地区天气情况降低步数，如果没有，请留空",
  "AREA": "设置获取天气的地区（上面开启后必填）如 北京 ，如果没有，请留空",
  "QWEATHER": "此处填写和风天气 Private KEY，申请地址https://console.qweather.com/#/apps，如果没有，请留空",
  "MIMOTION": [
    {
      "max_step": "20000",
      "min_step": "10000",
      "password": "Sitoi",
      "user": "18888xxxxxx"
    },
    {
      "max_step": "多账号 最大步数填写，请参考上面",
      "min_step": "多账号 最小步数填写，请参考上面",
      "password": "多账号 密码填写，请参考上面",
      "user": "多账号 手机号填写，请参考上面"
    }
  ]
}
```
> 添加名为  **PAT** 的变量: Settings-->Secrets-->New secret

| Secrets |  格式  |
| -------- | ----- |
| PAT |   此处**PAT**需要申请，值为github token，教程详见：https://www.jianshu.com/p/bb82b3ad1d11 ,需要repo和workflow权限,此项必填，避免git push的权限错误。 |

**CONFIG**示例
```
{
  "TG_BOT_TOKEN": "",
  "TG_USER_ID": "",
  "SKEY": "",
  "SCKEY": "",
  "POSITION": "",
  "CORPID": "",
  "CORPSECRET": "",
  "AGENTID": "",
  "TOUSER": "",
  "TOPARTY": "",
  "TOTAG": "",
  "OPEN_GET_WEATHER": "",
  "AREA": "",
  "QWEATHER": "",
  "MIMOTION": [
    {
      "max_step": "20000",
      "min_step": "10000",
      "password": "Sitoi",
      "user": "18888xxxxxx"
    },
    {
      "max_step": "多账号 最大步数填写，请参考上面",
      "min_step": "多账号 最小步数填写，请参考上面",
      "password": "多账号 密码填写，请参考上面",
      "user": "多账号 手机号填写，请参考上面"
    }
  ]
}
```

### 三、自定义启动时间

编辑 **random_cron.sh**
修改其中**if**语句的判断时间为UTC时间，即**北京时间-8**，如北京时间8点为UTC时间0点，需要运行的时间-8就是UTC时间



## 注意事项

1. 每天运行七次，由random_cron.sh控制，分钟为随机值

2. 多账户的数量和密码请一定要对上 不然无法使用!!!

3. 启动时间得是UTC时间!

4. server酱注册地址 [点我](https://sct.ftqq.com/)

5. 如果支付宝没有更新步数,到小米运动->设置->账号->注销账号->清空数据,然后重新登录,重新绑定第三方

6. 小米运动不会更新步数，只有关联的会同步！！！！！

7. 请各位在使用时Fork[主分支](https://github.com/xunichanghuan/mimotion-run/)，防止出现不必要的bug.

8. 请注意，账号不是 [小米账号]，而是 [小米运动] 的账号。

## 历史Star数 

[![Stargazers over time](https://starchart.cc/xunichanghuan/mimotion-run.svg)](https://starchart.cc/xunichanghuan/mimotion-run)

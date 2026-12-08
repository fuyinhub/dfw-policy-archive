# DFW 华人商家政策速递存档站 — Amplify 部署说明

> 准备工作已完成，线上服务没动。现在的存档站还在 Oracle ARM 上正常跑（https://policy.runtlyaiflow.com），第 1、2、3 期已发布，下一期是第 4 期。
> 下面这份是 Joy 接下来要做的事，按顺序做。做完第 4 步、稳定一周后，再停 ARM 上的旧容器。
>
> **后端说明（2026-12-08 架构调整）：** 本应用是纯静态站，没有自己的后端。
> 留言和投票用的 2 号后端属于 **link-vault** 应用，表和配置都在 link-vault
> 仓库里（`fuyinhub/link-vault` 的 `migrations/`）；本仓库 `config.js`
> 里填那个后端的地址和 publishable key（见第 2 步）。本仓库 `migrations/`
> 里的文件是参考副本，不随本应用部署。

## ⚠️ 第 0 步：先补 4 个文件（必须，否则网站没有 PDF）

GitHub 连接器传不了二进制文件，所以这 4 个文件**不在仓库里**，要手动补：

| 文件 | 放到仓库里的位置 |
|---|---|
| `issue-001.pdf` | `pdf/issue-001.pdf` |
| `issue-002.pdf` | `pdf/issue-002.pdf` |
| `issue-003.pdf` | `pdf/issue-003.pdf` |
| `wechat-qr.png`（微信二维码） | `wechat-qr.png`（仓库根目录） |

做法：打开 https://github.com/fuyinhub/dfw-policy-archive ，进 `pdf/` 文件夹点 `Add file` → `Upload files`，把 3 个 PDF 拖进去提交；再回根目录同样上传 `wechat-qr.png`。原文件都在 Muse 的工作目录里，找 Muse 要。

## 仓库里有什么

| 文件 | 用途 |
|---|---|
| `index.html` | 存档站首页（由 `build.py` 从 `issues.json` 生成，第 1–3 期） |
| `issues.json` | 每期的期数、日期、重点（新一期发布时先改这里，再跑 `build.py`） |
| `build.py` | 读 `issues.json` 生成 `index.html`（`python3 build.py`） |
| `config.js` | 后端 Data API 地址和 key，**现在是空的占位**；后端接通前留言和投票显示“即将开通”；后端地址和 key 从 link-vault 应用取（见第 2 步） |
| `comments.js` | 匿名留言 + “这个有用”的前端逻辑（原生 JS，无依赖） |
| `amplify.jsonc` | Amplify 应用配置：纯静态站，无后端 |
| `migrations/20261208160000_create_comments_and_useful_votes.sql` | 建表迁移：`comments`（留言）和 `useful_votes`（投票）——**参考副本**，正式部署的版本在 link-vault 仓库的 `migrations/` 里，本文件不随本应用部署 |
| `.gitignore` | 拦住 `.secrets/`、`.amplify/`，机密不进仓库 |

**决定好的规则（2026-12-08）：** 留言匿名（不收集姓名/联系方式）、审核后显示；每期一个“这个有用”按钮带真实计数。计数只来自接口返回的真实行数，后端没接通时不显示假数字。

## 第 1 步：在 Amplify 控制台连接这个仓库建应用（手机上就能做）

1. 打开 AWS Amplify 控制台（已登录的账号），点 **Deploy an app**。
2. 选 GitHub，找到仓库 `fuyinhub/dfw-policy-archive`，分支选 `main`，授权时只选这一个仓库。
3. 构建设置：**构建命令留空**，**构建输出目录填 `/`**（纯静态站，不需要构建）。
4. 点 **Save and deploy**，等一分钟左右，状态变成 Deployed。
5. 打开 Amplify 给的临时地址（`https://main.xxxxx.amplifyapp.com` 样子）：首页能打开、第 1–3 期的 PDF 能打开，就说明静态站好了。**这时留言和投票还是“即将开通”，是正常的，等第 2 步。**

## 第 2 步：接通后端（2 号后端在 link-vault 应用里）

本仓库是纯静态站，没有自己的后端，不用在这里跑 `local backend add`。
留言和投票用的 2 号后端属于 link-vault 应用：先按 link-vault 仓库
`README-deploy.md` 的第 2 步把后端部署好（`aws amplifygen3 deploy` 会
创建后端并应用全部迁移，包括 DFW 的留言和投票表），再回这里填地址。

在有 AWS 凭证的电脑上跑：

```bash
# 1. 在 link-vault 目录里查后端地址和 key（不是 dfw-policy-archive 目录）
cd link-vault
aws amplifygen3 backend info --env production
```

把输出里的后端 URL 填到本仓库 `config.js` 的 `dataApiUrl`，publishable key
填到 `publishableKey`，提交并推送，Amplify 会自动重新部署。之后刷新网站，
留言表单和“这个有用”按钮就可用了。

**红线：** 任何密钥、密码、凭证都不写进仓库，不发在聊天里。`config.js` 里只放 Data API 地址和 publishable key，这两个是公开的。

## 审核留言怎么做

留言默认是“待审”，不会直接显示。审核时在有 AWS 凭证的电脑上直连数据库执行 SQL（Data API 不给匿名用户改数据的权限，所以审核不能在网页上做）：

```sql
-- 通过一条留言（把 12 换成留言的 id）
update public.comments set status = 'approved' where id = 12;
-- 拒绝一条留言
update public.comments set status = 'rejected' where id = 13;
```

每周看一次留言列表，就知道读者最关心哪类政策。数据库备份用 `aws amplifygen3 db dump`。

## 第 3 步：域名改指到 Amplify（Cloudflare 后台，你本人做）

1. 在 Amplify 控制台 → App settings → Custom domains，添加 `policy.runtlyaiflow.com`，按提示拿到要填的 CNAME 目标。
2. 在 Cloudflare 后台把 `policy.runtlyaiflow.com` 的记录改指到 Amplify 给的 CNAME 目标（现在它指着 Oracle ARM 的 Tunnel）。
3. 等 DNS 生效后打开 https://policy.runtlyaiflow.com 验证：首页、3 个 PDF、留一条测试留言、点一次“这个有用”，都正常才算完。
4. 微信群公告里的链接不用改，还是这个地址。

## 第 4 步：稳定一周后，再停 ARM 旧容器

- 新站上线后先跑一周，第 4 期照常走 Space 的发布流程（写稿、Claude 核对、发布框二次确认都不变），确认新路能正常发布一期。
- 一周没问题，再停 ARM 上的 `policy-archive` 容器。**先别删容器和文件**，留着当备用；也别动 DFW Space。

## 以后发新一期（流程不变）

1. Space 里照常写稿、核对、发布确认。
2. 把新 PDF 放进 `pdf/`（如 `issue-004.pdf`），在 `issues.json` 最前面加一期，跑 `python3 build.py` 重新生成 `index.html`。
3. 提交并推送到 GitHub，Amplify 自动重新部署。
4. 打开 https://policy.runtlyaiflow.com 验证首页和 PDF。

## 费用

Amplify Basic 计划 $0/月、无时间限制：最多 25 个应用、2 个后端，超额度会暂停、不会扣费。这个存档站是其中 1 个应用；它用的后端属于 link-vault 应用（2 号共享后端），不单独占名额。

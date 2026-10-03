---
name: feishu-bitable
description: 搭建"项目表单/数据 → 飞书多维表格"完整链路——创建飞书企业自建应用、开通 bitable:app 权限、机器人加表格协作者、四键（FEISHU_APP_ID/APP_SECRET/BITABLE_APP_TOKEN/BITABLE_TABLE_ID）配置落位、代码接线与全链路自检排错。当任务涉及：表单提交存飞书、数据落多维表格、用飞书表格当轻量后台、配置飞书自建应用与权限、机器人协作者授权，或对接任何"能力授权+资源授权"双层权限模型的 SaaS（GitHub/Notion Integration、钉钉应用等同型）时使用。不适用于高并发写入与合规敏感数据需自管的场景。流程型 skill，不持有凭证——四键属项目级资源，落各项目 .env。
---

# 飞书多维表格接入（feishu-bitable）

把项目的表单/数据写入飞书多维表格，让业务方在飞书里直接查看跟进，无需开发后台系统。**选型判断：数据给谁用，就落到谁已经在用的工具里；日千行以内、查询简单、消费方在飞书生态——用本 skill；高并发或合规敏感——上数据库。**

## 心智模型（先建立，再动手）

1. **两层权限**，缺一必报"权限不足"：
   - 应用权限（bitable:app）= 能力授权——该应用**能使用**多维表格功能（类比：考驾照）
   - 机器人加为表格协作者 = 资源授权——这张表**允许它写**（类比：车主同意你开这辆车）
2. **两种凭证性质不同**：
   - APP_ID（公开身份）+ APP_SECRET（密码）——真凭证，只住服务器 `.env`
   - BITABLE_APP_TOKEN / BITABLE_TABLE_ID——只是门牌号，藏在表格 URL（`/base/` 后一串、`table=` 参数）
3. **换票模式（OAuth 简化流）**：ID+Secret 换 2 小时 access_token → 带 Bearer 调 API。Secret 不进代码、不进 git、不出现在任何聊天输出。

链路全景图：`assets/feishu-integration-sequence.png`（上区一次性配置、下区运行时六步；.drawio 源可编辑）。

## 执行流程（七步）

| 步 | 动作 | 产出 |
| --- | --- | --- |
| 1 | 与业务方确认表单字段 → 定表格列名。列名进代码即成强约定，代码侧用 `FIELD_NAMES` 常量集中映射 | 列名清单 |
| 2 | open.feishu.cn → 创建企业自建应用 | APP_ID + APP_SECRET |
| 3 | 开通「查看、评论、编辑和管理多维表格」（bitable:app）→ **创建版本并发布**（草稿态权限不生效，最易漏） | 权限生效 |
| 4 | 飞书云文档建多维表格 → 数据表列名与第 1 步**严格一致**（推荐全「多行文本」+「创建时间」） | 表格 |
| 5 | 表格分享设置 → 应用机器人加为「可编辑」协作者 | 资源授权 |
| 6 | 从表格 URL 抄门牌：APP_TOKEN（`/base/` 后）+ TABLE_ID（`table=` 参数） | 四键齐 |
| 7 | 四键写项目 `.env` → 按 `references/api-cheatsheet.md` 的 TS 参考实现接线 → 跑 probe 自检 | 链路通 |

## 浏览器操作环节的执行者适配（第 2–6 步）

第 2–6 步是网页操作。按当前环境选择执行者，**任何具备浏览器操作能力的 agent 或人工都可执行，本 skill 不绑定特定工具**：

| 执行者 | 用法 |
| --- | --- |
| 当前会话的 agent（有浏览器工具） | 按七步表直接操作；需账号登录态时用带登录态的通道，扫码环节请账号所有者配合 |
| 其他可投递的 agent（远端 assistant、自动化代理等） | 取 `references/web-config-task-template.md`，填占位符后投递给它 |
| 人工 | 同一任务书就是操作清单，照做即可 |

任务书模板含投递适配说明，三种方式通用。

## 验证（第 7 步必做）

```bash
# 在项目根目录执行（读项目 .env 四键）：换票 → 读表头 → 写探测记录 → 删
node ~/.agents/skills/feishu-bitable/scripts/probe.mjs
node ~/.agents/skills/feishu-bitable/scripts/probe.mjs --env path/to/.env   # 显式指定
```

输出 `PROBE PASS` 才算链路可用；失败信息自带对号入座的排错提示。

## 凭证边界

- 四键落**项目侧** `.env`（gitignore 覆盖）；浏览器端变量（`NEXT_PUBLIC_*`/`VITE_*`）中**永远不出现** SECRET
- 共享模式（可选）：多项目复用同一自建应用时，APP_ID/SECRET 可放本 skill 目录 `.env`（键 `FEISHU_SHARED_APP_ID`/`FEISHU_SHARED_APP_SECRET`），表格门牌仍每项目独立。默认项目独立应用。

## 排错对照

| 报错 | 原因 | 修法 |
| --- | --- | --- |
| FieldNameNotFound | 表格列名与代码 FIELD_NAMES 不一致 | 两边严格对齐 |
| 权限不足 / ForbiddenError | 机器人未加表格协作者（最高频） | 表格分享设置加「可编辑」协作者 |
| 99991663 / token 失效 | access_token 过 2 小时 | 重换（缓存 expireAt，提前 5 分钟续） |
| 1300001 app 不存在 | APP_TOKEN 抄错 | 重对 URL `/base/` 后那串 |
| 权限申请未生效 | 开了 scope 没发版 | 应用后台创建版本并发布 |

## 参考文件（按需加载，不必通读）

- `references/api-cheatsheet.md` —— REST 端点、token 缓存模式、TypeScript 参考实现、限流重试
- `references/web-config-task-template.md` —— 浏览器配置任务书模板（占位符填空即用，多执行者通用）
- `assets/feishu-integration-sequence.png` —— 全链路时序图（教学/复盘/给业务方讲解）

## 版本

- 1.1 普适化：执行者适配不绑定特定 agent，任务书模板通用化，行文改 agent 指令视角
- 1.0 初版（2026-09-28，源自 deze-website 官网表单接入实战）

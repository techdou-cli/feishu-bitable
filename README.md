# feishu-bitable

<!-- techdou-show:begin -->

![飞书多维表格接入 — 把项目表单写入飞书多维表格](.github/readme/techdou-show.webp)

给网站表单配置飞书应用和表格权限，让业务人员在多维表格里直接跟进提交。

**可以这样问**

> 把网站的咨询表单接到飞书多维表格。先在测试表验证 API 写入，再提交一条测试表单，核对实际写入的字段。

<!-- techdou-show:end -->


把项目的表单/数据写入飞书多维表格的完整链路技能：创建飞书企业自建应用、开通 bitable:app 权限、机器人协作者授权、四键配置落位、代码接线与 probe 全链路自检排错。让业务方在飞书里直接查看跟进，无需开发后台系统。入口与完整规则见 [SKILL.md](SKILL.md)。

也适用于对接任何"能力授权 + 资源授权"双层权限模型的 SaaS（GitHub / Notion Integration、钉钉应用等同型）。流程型 skill，不持有凭证——四键属项目级资源，落各项目 `.env`。

## 安装与更新

仓库根目录就是标准技能目录；选择宿主支持的 skills 路径安装一次。

```bash
# 多宿主共享路径
git clone https://github.com/techdou/feishu-bitable.git ~/.agents/skills/feishu-bitable

# 或安装到 Claude Code 路径
git clone https://github.com/techdou/feishu-bitable.git ~/.claude/skills/feishu-bitable
```

若目录已是 Git 检出，用 `git pull --ff-only` 更新；出现分叉先合并，不覆盖本地改动。

## 使用

选型判断：数据给谁用，就落到谁已经在用的工具里；日千行以内、查询简单、消费方在飞书生态——用本技能；高并发或合规敏感——上数据库。

执行七步：确认字段 → 创建自建应用 → 开通 bitable:app 权限并**发布版本**（草稿态不生效，最易漏）→ 建表格并对齐列名 → 机器人加「可编辑」协作者 → 从 URL 抄表格门牌 → 四键写 `.env` 接线自检。

```bash
# 链路自检（读项目 .env 四键）：换票 → 读表头 → 写探测记录 → 删
node scripts/probe.mjs
node scripts/probe.mjs --env path/to/.env
```

输出 `PROBE PASS` 才算链路可用；失败信息自带对号入座的排错提示。

## 场景参考

| 用途 | 参考 |
|---|---|
| 全链路时序（一次性配置 + 运行时六步） | `assets/feishu-integration-sequence.png`（.drawio 源可编辑） |
| TypeScript 接线参考实现 | [api-cheatsheet.md](references/api-cheatsheet.md) |
| 浏览器配置环节的任务书模板 | [web-config-task-template.md](references/web-config-task-template.md) |

## 凭证边界

APP_ID + APP_SECRET 是真凭证，只住服务器 `.env`，不进代码、不进 git、不出现在聊天输出；BITABLE_APP_TOKEN / TABLE_ID 只是门牌号，藏在表格 URL。浏览器端变量（`NEXT_PUBLIC_*` / `VITE_*`）中永远不出现 SECRET。

## 维护与来源

MIT 许可见 [LICENSE](LICENSE)。

# feishu-bitable

<!-- techdou-show:begin -->

[English](README.en.md)

![飞书多维表格接入 项目配图](.github/readme/techdou-show.webp)

<!-- techdou-show:end -->

把项目表单接入飞书多维表格，业务人员可以直接在表里跟进提交。这个 Agent Skill 提供飞书应用配置、服务端接线和写入自检的操作清单。完整流程见 [SKILL.md](SKILL.md)。

## 安装与更新

仓库根目录就是技能目录。运行自检脚本需要 Node.js。

```bash
# 多宿主共享目录
git clone https://github.com/techdou-cli/feishu-bitable.git ~/.agents/skills/feishu-bitable

# Claude Code 目录
git clone https://github.com/techdou-cli/feishu-bitable.git ~/.claude/skills/feishu-bitable
```

按宿主选择一个位置安装。已有 Git 检出时用 `git pull --ff-only` 更新。分支有分叉时先处理分叉，并保留本地改动。

## 使用

适合每天约千条以内、查询简单、由飞书团队跟进的表单。高并发或涉及敏感合规要求时，使用项目自管的数据库。核对应用权限和资源授权的方法也可用于 GitHub、Notion 或钉钉等采用两层权限的集成。

1. 和业务方确认表单字段，以 `FIELD_NAMES` 等集中映射维护表单字段与飞书列名的对应关系。
2. 在[飞书开放平台](https://open.feishu.cn/)创建企业自建应用。
3. 开通多维表格权限 `bitable:app`，创建版本并发布。草稿版本的权限不会生效。
4. 创建多维表格并对齐列名。可用多行文本接收表单内容，再加创建时间列。
5. 在表格分享设置里把应用机器人加为「可编辑」协作者。应用权限和表格授权都要配置。
6. 从表格 URL 读取 `/base/` 后的标识和 `table=` 参数，分别填入表格和数据表配置。
7. 将四项配置写入项目服务端的 `.env`，按 [TypeScript 参考实现](references/api-cheatsheet.md)接线，再验证写入。

第 2–6 步可以由拥有网页操作权限的 Agent 或账号所有者完成。需要登录或扫码时，请账号所有者配合。[网页配置任务书模板](references/web-config-task-template.md)也可作人工清单。

## 服务端配置

| 环境变量 | 用途 |
| --- | --- |
| `FEISHU_APP_ID` | 企业自建应用 ID |
| `FEISHU_APP_SECRET` | 企业自建应用密钥 |
| `FEISHU_BITABLE_APP_TOKEN` | 多维表格标识，位于 URL 的 `/base/` 后 |
| `FEISHU_BITABLE_TABLE_ID` | 数据表标识，位于 URL 的 `table=` 参数 |

服务端通过 `POST /open-apis/auth/v3/tenant_access_token/internal` 获取租户访问令牌，随后用 Bearer 认证写入记录。参考实现按响应的 `expire` 缓存令牌并提前刷新。

将项目 `.env` 排除在 Git 之外。密钥只用于服务端，避免在源码、聊天或 `NEXT_PUBLIC_*`、`VITE_*` 等浏览器变量中暴露。默认每个项目使用独立应用。多个项目确需共用应用时，[技能文档](SKILL.md#凭证边界)描述了 `FEISHU_SHARED_APP_ID` 和 `FEISHU_SHARED_APP_SECRET` 的共享模式，表格标识仍按项目配置。

## 验证

在项目根目录执行。第一条读取项目配置，第二条显式指定配置文件。如果当前目录就是技能仓库，可把脚本路径写成 `scripts/probe.mjs`。

```bash
node ~/.agents/skills/feishu-bitable/scripts/probe.mjs
node ~/.agents/skills/feishu-bitable/scripts/probe.mjs --env path/to/.env
```

脚本会请求令牌、读取列名、在第一列写入一条测试记录，然后尝试删除该记录。请使用获准写入的测试表。`PROBE PASS` 表示令牌、读列及写入测试通过。删除失败时脚本仍会报告通过，并提示手动清理。接线后再通过实际表单提交一条测试数据，核对写入的列名、值和提交结果。

| 现象 | 检查项 |
| --- | --- |
| `FieldNameNotFound` | 核对代码字段映射和真实列名 |
| 权限不足 | 核对应用版本是否发布、机器人是否有当前表格的编辑权限 |
| `1300001` | 核对 URL 中的多维表格标识 |
| 令牌失效 | 按令牌有效期刷新缓存 |

## 场景参考

- [表单接入案例时序图](assets/feishu-integration-sequence.png)和[可编辑源文件](assets/feishu-integration-sequence.drawio)记录了一个项目的配置和运行流程。图中换票路径省略了 `/open-apis`，请使用接线参考中的完整路径。授权状态取决于应用权限和表格协作设置。
- [API 与 TypeScript 接线参考](references/api-cheatsheet.md)包含端点、令牌缓存和限流重试。
- [网页配置任务书](references/web-config-task-template.md)列出浏览器操作步骤。

## 维护与来源

初版源自 deze-website 官网表单接入实践。当前技能把网页配置步骤整理成了可复用的模板。项目采用 [MIT 许可](LICENSE)。

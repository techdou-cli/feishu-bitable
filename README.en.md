# feishu-bitable

<!-- techdou-show:begin -->

[简体中文](README.md)

![飞书多维表格接入 project illustration](.github/readme/techdou-show.webp)

<!-- techdou-show:end -->

Send project form submissions to Feishu Bitable so the team can follow up in the table. This Agent Skill covers Feishu app setup, server-side integration, and a write probe. See [SKILL.md](SKILL.md) for the full workflow.

## Installation and updates

The repository root is the skill directory. The probe requires Node.js.

```bash
# Shared location for supported hosts
git clone https://github.com/techdou-cli/feishu-bitable.git ~/.agents/skills/feishu-bitable

# Claude Code location
git clone https://github.com/techdou-cli/feishu-bitable.git ~/.claude/skills/feishu-bitable
```

Choose one location supported by your host. Update an existing checkout with `git pull --ff-only`. Resolve diverged branches while preserving local changes.

## Usage

Use this setup for forms with simple queries, roughly a thousand submissions per day or fewer, and a team that already works in Feishu. Use a project-managed database for high concurrency or sensitive compliance requirements. The same permission checklist can help when integrating with services such as GitHub, Notion, or DingTalk that grant app capabilities and resource access separately.

1. Confirm the form fields with the team. Keep the mapping to Bitable column names in one place in the application, such as a `FIELD_NAMES` constant.
2. Create a custom enterprise app in the [Feishu Open Platform](https://open.feishu.cn/).
3. Enable the `bitable:app` scope, create a release, and publish it. Permissions in a draft release are inactive.
4. Create the Bitable and match its column names to the mapping. Multiline text columns and a creation-time column are a starting point.
5. Add the app bot as a collaborator with edit access in the table's sharing settings. Both the app scope and table access are required.
6. Read the two identifiers from the table URL. The Bitable ID follows `/base/`, and the data table ID is in the `table=` parameter.
7. Set the four values in the project's server-side `.env`, wire up the form with the [TypeScript reference](references/api-cheatsheet.md), and verify the write.

Steps 2–6 can be completed by an agent with authorized browser access or by the account owner. The owner can complete sign-in or QR verification when needed. The [browser setup task template](references/web-config-task-template.md) also works as a manual checklist.

## Server configuration

| Environment variable | Purpose |
| --- | --- |
| `FEISHU_APP_ID` | Custom enterprise app ID |
| `FEISHU_APP_SECRET` | Custom enterprise app secret |
| `FEISHU_BITABLE_APP_TOKEN` | Bitable identifier from the URL after `/base/` |
| `FEISHU_BITABLE_TABLE_ID` | Data table identifier from the URL's `table=` parameter |

The server obtains a tenant access token through `POST /open-apis/auth/v3/tenant_access_token/internal` and sends it as a Bearer token when writing records. The reference implementation uses the response's `expire` value to cache the token and refresh it ahead of expiration.

Keep the project's `.env` out of Git. Keep the app secret on the server and avoid exposing it in source code, chat, or browser variables such as `NEXT_PUBLIC_*` and `VITE_*`. Use a separate app per project by default. The [skill documentation](SKILL.md#凭证边界) describes optional shared app credentials through `FEISHU_SHARED_APP_ID` and `FEISHU_SHARED_APP_SECRET`. The table identifiers still belong to each project.

## Verification

Run the probe from the project root. The first command reads the project configuration. The second points to an explicit configuration file. If you are in the skill checkout, you can use `scripts/probe.mjs` as the script path.

```bash
node ~/.agents/skills/feishu-bitable/scripts/probe.mjs
node ~/.agents/skills/feishu-bitable/scripts/probe.mjs --env path/to/.env
```

The probe requests a token, reads the column names, writes a test record to the first column, and attempts to delete it. Use a test table you are authorized to write to. `PROBE PASS` confirms token acquisition, column access, and the test write. A failed cleanup produces a warning and may leave the record for manual removal. After wiring up the site, submit a test entry through the actual form and check the resulting column names, values, and submission response.

| Symptom | What to check |
| --- | --- |
| `FieldNameNotFound` | Compare the application's field mapping with the table column names |
| Permission denied | Check the app release and the bot's edit access to this table |
| `1300001` | Verify the Bitable identifier in the URL |
| Expired token | Refresh the cached token according to its lifetime |

## References

- The [case-study sequence diagram](assets/feishu-integration-sequence.png) and [editable source](assets/feishu-integration-sequence.drawio) illustrate one project's setup and request flow. The diagram omits `/open-apis` from the token endpoint. Use the complete path in the integration reference. Authorization depends on the app scope and current table access.
- The [API and TypeScript reference](references/api-cheatsheet.md) covers endpoints, token caching, and rate-limit retries.
- The [browser setup task template](references/web-config-task-template.md) lists the web configuration steps.

## License and origin

The first version came from the deze-website contact form integration. The skill now provides a reusable checklist for browser configuration. Released under the [MIT License](LICENSE).

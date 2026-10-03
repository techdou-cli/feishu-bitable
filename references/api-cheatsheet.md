# 飞书多维表格 API 速查（REST / OpenAI 无关，飞书自有协议）

基址 `https://open.feishu.cn`，全部 HTTPS + JSON。

## 1. 换 access_token（每次调用链的第一步）

```
POST /open-apis/auth/v3/tenant_access_token/internal
Content-Type: application/json

{ "app_id": "cli_xxx", "app_secret": "yyy" }

→ 200 { "code": 0, "tenant_access_token": "t-xxx", "expire": 7200 }
```

- expire 单位秒（默认 7200 = 2 小时）
- **token 缓存模式**：进程内存缓存 `{ token, expireAt }`，`expireAt = Date.now() + (expire - 300) * 1000`（提前 5 分钟续，防边界），过期才重换——不要每次请求都换
- 错误码 `99991663` = token 失效/非法，重换即可

## 2. 新增一条记录

```
POST /open-apis/bitable/v1/apps/{APP_TOKEN}/tables/{TABLE_ID}/records
Authorization: Bearer {tenant_access_token}
Content-Type: application/json

{ "fields": { "称呼": "张三", "单位名称": "某公司", "合作意向": "课程合作", "需求说明": "..." } }

→ { "code": 0, "data": { "record": { "record_id": "recxxx", ... } } }
```

- `fields` 的键 = **表格列名**（中文原样）；值支持字符串/数字/数组
- code != 0 时看 `msg`：FieldNameNotFound = 列名不一致

## 3. 读取表格字段（probe 用，核对列名）

```
GET /open-apis/bitable/v1/apps/{APP_TOKEN}/tables/{TABLE_ID}/fields
Authorization: Bearer {token}

→ data.items[].field_name
```

## 4. 删除记录（probe 清理用）

```
DELETE /open-apis/bitable/v1/apps/{APP_TOKEN}/tables/{TABLE_ID}/records/{record_id}
Authorization: Bearer {token}
```

## TypeScript 参考实现（token 缓存 + 写入）

```ts
const FEISHU_BASE = 'https://open.feishu.cn';

let tokenCache: { token: string; expireAt: number } | null = null;

async function getTenantToken(appId: string, appSecret: string): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expireAt) return tokenCache.token;
  const res = await fetch(`${FEISHU_BASE}/open-apis/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
  });
  const data = await res.json();
  if (data.code !== 0) throw new Error(`token: ${data.code} ${data.msg}`);
  tokenCache = { token: data.tenant_access_token, expireAt: Date.now() + (data.expire - 300) * 1000 };
  return tokenCache.token;
}

async function createBitableRecord(
  token: string, appToken: string, tableId: string, fields: Record<string, string>,
): Promise<void> {
  const res = await fetch(
    `${FEISHU_BASE}/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ fields }),
    },
  );
  const data = await res.json();
  if (data.code !== 0) {
    // FieldNameNotFound → 列名不一致；权限不足 → 机器人未加协作者
    throw new Error(`bitable: ${data.code} ${data.msg}`);
  }
}
```

## 限流与重试

- 飞书 API 有频控（QPS 量级），表单场景远碰不到；批量脚本注意串行/小并发
- `91400`（too many request）时退避重试

#!/usr/bin/env node
/**
 * feishu-bitable probe —— 四键配置好后的全链路自检
 *
 * 读项目 .env 的四键（FEISHU_APP_ID / FEISHU_APP_SECRET /
 * FEISHU_BITABLE_APP_TOKEN / FEISHU_BITABLE_TABLE_ID），
 * 依次执行：换 token → 读表字段（列名核对）→ 写一条探测记录 → 删除。
 *
 * 用法：node probe.mjs [--env path/to/.env]   （默认 ./ 或 ../.env 顺序探测）
 * 退出码：0 = PROBE PASS；1 = 失败（错误信息带排错提示）
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE = 'https://open.feishu.cn';

function loadEnv() {
  const argIdx = process.argv.indexOf('--env');
  const candidates =
    argIdx > -1
      ? [process.argv[argIdx + 1]]
      : ['.env', '../.env', '../../.env'];
  for (const c of candidates) {
    const p = resolve(c);
    if (existsSync(p)) {
      const env = {};
      for (const line of readFileSync(p, 'utf8').split('\n')) {
        const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
      return { env, path: p };
    }
  }
  console.error('✗ 找不到 .env（用 --env 指定路径）');
  process.exit(1);
}

const need = (env, k) => {
  if (!env[k]) {
    console.error(`✗ 缺 ${k} —— .env 四键不完整`);
    process.exit(1);
  }
  return env[k];
};

async function api(path, token, init = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  return res.json();
}

const { env, path: envPath } = loadEnv();
console.log(`[probe] env: ${envPath}`);

// ① 换 token
const tokenRes = await api('/open-apis/auth/v3/tenant_access_token/internal', null, {
  method: 'POST',
  body: JSON.stringify({ app_id: need(env, 'FEISHU_APP_ID'), app_secret: need(env, 'FEISHU_APP_SECRET') }),
});
if (tokenRes.code !== 0) {
  console.error(`✗ 换 token 失败：${tokenRes.code} ${tokenRes.msg}（多半是 APP_ID/APP_SECRET 抄错）`);
  process.exit(1);
}
const token = tokenRes.tenant_access_token;
console.log(`[probe] ① token OK（${tokenRes.expire}s 有效）`);

const APP_TOKEN = need(env, 'FEISHU_BITABLE_APP_TOKEN');
const TABLE_ID = need(env, 'FEISHU_BITABLE_TABLE_ID');

// ② 读字段
const fieldsRes = await api(
  `/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/fields?page_size=100`,
  token,
);
if (fieldsRes.code !== 0) {
  console.error(
    `✗ 读表字段失败：${fieldsRes.code} ${fieldsRes.msg}` +
      `\n  排错：app 不存在(1300001)=APP_TOKEN 抄错；权限不足=机器人未加表格协作者（最常漏）`,
  );
  process.exit(1);
}
const cols = (fieldsRes.data?.items ?? []).map((f) => f.field_name);
console.log(`[probe] ② 表字段：${cols.join(' | ')}`);
if (cols.length === 0) {
  console.error('✗ 表没有列？请核对 TABLE_ID 指向的数据表');
  process.exit(1);
}

// ③ 写探测记录
const probeCol = cols[0];
const mark = `probe-${Date.now()}`;
const createRes = await api(
  `/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records`,
  token,
  { method: 'POST', body: JSON.stringify({ fields: { [probeCol]: mark } }) },
);
if (createRes.code !== 0) {
  console.error(
    `✗ 写入失败：${createRes.code} ${createRes.msg}` +
      `\n  排错：FieldNameNotFound=代码字段名与表格列名不一致；权限不足=机器人未加协作者`,
  );
  process.exit(1);
}
const recordId = createRes.data?.record?.record_id;
console.log(`[probe] ③ 写入 OK（列「${probeCol}」← "${mark}"）`);

// ④ 删探测记录
const delRes = await api(
  `/open-apis/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_ID}/records/${recordId}`,
  token,
  { method: 'DELETE' },
);
if (delRes.code !== 0) {
  console.warn(`[probe] ④ 删除探测记录失败（${delRes.msg}），请手动清理表里 "${mark}"`);
} else {
  console.log('[probe] ④ 探测记录已清理');
}

console.log('\nPROBE PASS —— 四键有效、权限链路通、读写正常。可正式接线。');

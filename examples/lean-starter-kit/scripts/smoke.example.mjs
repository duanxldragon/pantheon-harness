#!/usr/bin/env node
/**
 * 隔离运行态冒烟脚本骨架（复制到项目 scripts/smoke.mjs 后按实际接口填充）。
 *
 * 原则：
 * 1. 只连接独立测试端口与隔离库，严禁触碰主库；
 * 2. 必须同时验证“主路径正例”与“权限/参数边界反例”；
 * 3. try/finally 保证任何情况下自动清理本次创建的测试夹具。
 */

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:18080';
const createdIds = [];

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-json response kept in text
  }
  return { status: res.status, json, text };
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`SMOKE FAIL: ${message}`);
  }
}

async function main() {
  try {
    // 1. 健康检查
    const health = await request('/healthz');
    assert(health.status === 200, `expected /healthz 200, got ${health.status}`);

    // 2. 反例：未登录访问受保护接口必须返回 401
    const unauth = await request('/api/v1/protected-resource');
    assert(unauth.status === 401, `expected unauthenticated 401, got ${unauth.status}`);

    // 3. TODO: 登录 -> 主业务 CRUD 正例 -> 记录 createdIds
    // 4. TODO: 受限角色/跨租户访问必须返回 403 -> 非法参数返回 400

    console.log('SMOKE PASS: health + auth boundary verified');
  } finally {
    // 5. 清理本次创建的临时数据（忽略单条清理失败以免掩盖主错误）
    for (const id of createdIds.reverse()) {
      await request(`/api/v1/resource/${id}`, { method: 'DELETE' }).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

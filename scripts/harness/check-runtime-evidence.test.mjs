import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.resolve(TEST_DIR, 'check-runtime-evidence.mjs');

function createFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-evidence-'));
  fs.mkdirSync(path.join(root, 'docs', 'harness', 'tasks'), { recursive: true });
  fs.mkdirSync(path.join(root, '.harness', 'evidence', 'runtime-task'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs', 'harness', 'tasks', 'runtime-task.task.md'),
    ['# Task', '', '## Harness Profile', '', '- Coverage Dimensions:', '  - runtime quality'].join('\n'),
  );
  return root;
}

test('check-runtime-evidence passes when runtime signal exists', () => {
  const root = createFixture();
  fs.writeFileSync(
    path.join(root, '.harness', 'evidence', 'runtime-task', 'commands.json'),
    JSON.stringify({
      taskId: 'runtime-task',
      linkage: { taskPacket: 'docs/harness/tasks/runtime-task.task.md' },
      runtimeLogs: ['logs/run.log'],
      knownGaps: [],
    }),
  );
  const output = execFileSync(process.execPath, [SCRIPT, '--json', '--strict', '--root', root], { encoding: 'utf8' });
  const result = JSON.parse(output);
  assert.equal(result.warningCount, 0);
});

test('check-runtime-evidence warns when runtime-sensitive task has no signal or gap', () => {
  const root = createFixture();
  fs.writeFileSync(
    path.join(root, '.harness', 'evidence', 'runtime-task', 'commands.json'),
    JSON.stringify({
      taskId: 'runtime-task',
      linkage: { taskPacket: 'docs/harness/tasks/runtime-task.task.md' },
      knownGaps: [],
    }),
  );
  const result = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /runtime-sensitive task evidence has no runtime logs\/metrics\/traces\/performance signal/);
});

test('check-runtime-evidence honors explicit runtimeSensitive metadata even without runtime keywords in the task packet', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-evidence-explicit-'));
  fs.mkdirSync(path.join(root, 'docs', 'harness', 'tasks'), { recursive: true });
  fs.mkdirSync(path.join(root, '.harness', 'evidence', 'runtime-task'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'docs', 'harness', 'tasks', 'runtime-task.task.md'),
    ['# Task Packet: runtime-task', '', '## Harness Profile', '', '- Coverage Dimensions:', '  - method-health'].join('\n'),
  );
  fs.writeFileSync(
    path.join(root, '.harness', 'evidence', 'runtime-task', 'commands.json'),
    JSON.stringify({
      taskId: 'runtime-task',
      linkage: { taskPacket: 'docs/harness/tasks/runtime-task.task.md' },
      runtimeSensitive: true,
      knownGaps: [],
    }),
  );

  const result = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /runtime-sensitive task evidence has no runtime logs\/metrics\/traces\/performance signal/);
});

test('check-runtime-evidence rejects lazy local runtimeGap excuses while allowing qualified external hardware blockers', () => {
  const root = createFixture();
  fs.writeFileSync(
    path.join(root, '.harness', 'evidence', 'runtime-task', 'commands.json'),
    JSON.stringify({
      taskId: '2026-12-10-lazy-gap',
      linkage: { taskPacket: 'docs/harness/tasks/runtime-task.task.md' },
      runtimeSensitive: true,
      runtimeGap: 'not tested locally; deferred to hosted CI Playwright',
      knownGaps: [],
    }),
  );
  const lazy = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });
  assert.equal(lazy.status, 1);
  assert.match(lazy.stdout, /cannot be bypassed with prose runtimeGap/);

  fs.writeFileSync(
    path.join(root, '.harness', 'evidence', 'runtime-task', 'commands.json'),
    JSON.stringify({
      taskId: '2026-12-10-external-hw',
      linkage: { taskPacket: 'docs/harness/tasks/runtime-task.task.md' },
      runtimeSensitive: true,
      runtimeGap: 'EXTERNAL_PROVIDER_UNAVAILABLE: physical S3 appliance offline in isolated lab',
      knownGaps: [],
    }),
  );
  const external = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });
  assert.equal(external.status, 0);
});

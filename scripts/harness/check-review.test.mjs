import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.resolve(TEST_DIR, 'check-review.mjs');

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-review-root-'));
  fs.mkdirSync(path.join(root, 'config'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'harness', 'tasks'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'superpowers', 'plans'), { recursive: true });
  fs.mkdirSync(path.join(root, 'openspec', 'changes', 'sample-change'), { recursive: true });
  fs.mkdirSync(path.join(root, '.harness', 'evidence', 'sample'), { recursive: true });
  fs.writeFileSync(path.join(root, 'config', 'method.config.json'), JSON.stringify({ evidenceDir: '.harness/evidence' }));
  fs.writeFileSync(path.join(root, 'docs', 'harness', 'tasks', 'sample.task.md'), '# Task');
  fs.writeFileSync(path.join(root, 'docs', 'superpowers', 'plans', 'sample-plan.md'), '# Plan');
  fs.writeFileSync(path.join(root, '.harness', 'evidence', 'sample', 'commands.json'), '{}');
  return root;
}

function writeReview(root, content) {
  fs.writeFileSync(path.join(root, '.harness', 'evidence', 'sample', 'review.md'), content);
}

function validReview() {
  return ['# Review', '', '## Machine Readable', '```json', JSON.stringify({ taskId: 'sample', verdict: 'approved', structuralReview: { affectedSubgraph: ['route -> handler -> service -> repo'], checks: ['cycle', 'hub'], findings: [], notes: 'none' }, linkage: { taskPacket: 'docs/harness/tasks/sample.task.md', evidence: '.harness/evidence/sample/commands.json', reviewFile: '.harness/evidence/sample/review.md', changeRef: 'openspec/changes/sample-change/', planRefs: ['docs/superpowers/plans/sample-plan.md'] } }, null, 2), '```'].join('\n');
}

test('root check-review accepts a valid review artifact', () => {
  const root = makeFixture();
  writeReview(root, validReview());
  const output = execFileSync(process.execPath, [SCRIPT, '--json', '--strict', '--root', root], { encoding: 'utf8' });
  const result = JSON.parse(output);
  assert.equal(result.errorCount, 0);
  assert.equal(result.fileCount, 1);
});

test('root check-review fails strict mode when no review artifacts exist', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-review-empty-'));
  const result = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });

  assert.equal(result.status, 1);
  assert.match(result.stdout, /No review artifacts found/);
});

test('root check-review fails on invalid verdict', () => {
  const root = makeFixture();
  const payload = JSON.parse(validReview().match(/```json\s*([\s\S]*?)\s*```/m)[1]);
  payload.verdict = 'maybe';
  writeReview(root, ['# Review', '', '## Machine Readable', '```json', JSON.stringify(payload, null, 2), '```'].join('\n'));
  const result = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /root\.verdict must be one of/);
});

test('root check-review fails on malformed structural review metadata', () => {
  const root = makeFixture();
  const payload = JSON.parse(validReview().match(/```json\s*([\s\S]*?)\s*```/m)[1]);
  payload.structuralReview = { checks: ['cycle', 'bad-check'], findings: [1] };
  writeReview(root, ['# Review', '', '## Machine Readable', '```json', JSON.stringify(payload, null, 2), '```'].join('\n'));
  const result = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /structuralReview\.checks\[1\]|structuralReview\.findings\[0\]/);
});


test('root check-review rejects blocked/changes-requested verdicts and L2 primary-agent self-review in strict mode', () => {
  const root = makeFixture();
  const blockedPayload = JSON.parse(validReview().match(/```json\s*([\s\S]*?)\s*```/m)[1]);
  blockedPayload.verdict = 'blocked';
  writeReview(root, ['# Review', '', '## Machine Readable', '```json', JSON.stringify(blockedPayload, null, 2), '```'].join('\n'));
  const blockedRes = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8', windowsHide: true });
  assert.equal(blockedRes.status, 1);
  assert.match(blockedRes.stdout, /cannot pass strict closure/);

  const selfReviewPayload = JSON.parse(validReview().match(/```json\s*([\s\S]*?)\s*```/m)[1]);
  selfReviewPayload.tier = 'L2';
  selfReviewPayload.reviewer = 'Primary agent self-review';
  writeReview(root, ['# Review', '', '## Machine Readable', '```json', JSON.stringify(selfReviewPayload, null, 2), '```'].join('\n'));
  const selfRes = spawnSync(process.execPath, [SCRIPT, '--strict', '--root', root], { encoding: 'utf8', windowsHide: true });
  assert.equal(selfRes.status, 1);
  assert.match(selfRes.stdout, /cannot be closed by primary-agent self-review/);
});

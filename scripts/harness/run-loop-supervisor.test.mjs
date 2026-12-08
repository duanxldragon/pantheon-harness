import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { runSupervisor } from './run-loop-supervisor.mjs';

test('runSupervisor auto-heals a failing check via hidden repair runner and passes on retry', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'loop-supervisor-heal-'));
  const flagFile = path.join(tmpDir, 'bug-fixed.txt');
  const verifierScript = path.join(tmpDir, 'fake-verify.mjs');
  const repairScript = path.join(tmpDir, 'fake-repair.mjs');

  fs.writeFileSync(
    verifierScript,
    `import fs from 'node:fs';
     if (fs.existsSync(${JSON.stringify(flagFile)})) {
       console.log('ALL GATES GREEN');
       process.exit(0);
     }
     console.error('FAIL: expected 403 for restricted operator got 200');
     process.exit(1);`,
    'utf8',
  );

  fs.writeFileSync(
    repairScript,
    `import fs from 'node:fs';
     const promptPath = process.argv[2];
     const brief = fs.readFileSync(promptPath, 'utf8');
     if (brief.includes('expected 403')) {
       fs.writeFileSync(${JSON.stringify(flagFile)}, 'fixed', 'utf8');
     }`,
    'utf8',
  );

  try {
    const res = await runSupervisor({
      root: tmpDir,
      verifyBin: process.execPath,
      verifyArgs: [verifierScript],
      repairBin: process.execPath,
      repairArgs: [repairScript],
      maxAttempts: 3,
      maxIdentical: 2,
      stopHook: false,
      statePath: '.tmp/state.json',
      reportPath: '.tmp/report.json',
      promptOutPath: '.tmp/repair-prompt.md',
    });

    assert.equal(res.ok, true);
    assert.equal(res.status, 'passed');
    assert.equal(res.totalAttempts, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runSupervisor halts early when identical failure fingerprint repeats without progress', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'loop-supervisor-stall-'));
  const verifierScript = path.join(tmpDir, 'always-fail.mjs');
  const noopRepairScript = path.join(tmpDir, 'noop-repair.mjs');

  fs.writeFileSync(verifierScript, `console.error('compile error: undefined symbol Foo'); process.exit(1);`, 'utf8');
  fs.writeFileSync(noopRepairScript, `process.exit(0);`, 'utf8');

  try {
    const res = await runSupervisor({
      root: tmpDir,
      verifyBin: process.execPath,
      verifyArgs: [verifierScript],
      repairBin: process.execPath,
      repairArgs: [noopRepairScript],
      maxAttempts: 5,
      maxIdentical: 2,
      stopHook: false,
      statePath: '.tmp/state.json',
      reportPath: '.tmp/report.json',
      promptOutPath: '.tmp/repair-prompt.md',
    });

    assert.equal(res.ok, false);
    assert.equal(res.status, 'stalled-identical-failure');
    assert.equal(res.totalAttempts, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('runSupervisor stop-hook mode blocks premature stop on red gate and escalates cleanly after budget', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'loop-supervisor-hook-'));
  const verifierScript = path.join(tmpDir, 'hook-fail.mjs');
  fs.writeFileSync(
    verifierScript,
    `console.error('Playwright error: raw i18n key business.deploy.title'); process.exit(1);`,
    'utf8',
  );

  try {
    const first = await runSupervisor({
      root: tmpDir,
      verifyBin: process.execPath,
      verifyArgs: [verifierScript],
      maxAttempts: 2,
      maxIdentical: 3,
      stopHook: true,
      statePath: '.tmp/state.json',
      reportPath: '.tmp/report.json',
      promptOutPath: '.tmp/repair-prompt.md',
    });
    assert.equal(first.decision, 'block');
    assert.match(first.reason, /raw i18n key business\.deploy\.title/);

    const second = await runSupervisor({
      root: tmpDir,
      verifyBin: process.execPath,
      verifyArgs: [verifierScript],
      maxAttempts: 2,
      maxIdentical: 3,
      stopHook: true,
      statePath: '.tmp/state.json',
      reportPath: '.tmp/report.json',
      promptOutPath: '.tmp/repair-prompt.md',
    });
    assert.equal(second.decision, 'block');

    const third = await runSupervisor({
      root: tmpDir,
      verifyBin: process.execPath,
      verifyArgs: [verifierScript],
      maxAttempts: 2,
      maxIdentical: 3,
      stopHook: true,
      statePath: '.tmp/state.json',
      reportPath: '.tmp/report.json',
      promptOutPath: '.tmp/repair-prompt.md',
    });
    assert.equal(third.decision, 'allow');
    assert.equal(third.escalated, true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

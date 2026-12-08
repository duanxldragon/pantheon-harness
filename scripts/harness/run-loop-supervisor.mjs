#!/usr/bin/env node

/**
 * Portable Headless Loop Supervisor & Zero-Popup Stop-Hook Gate (`run-loop-supervisor.mjs`).
 *
 * Eliminates manual "继续" prompting by enforcing a bounded Verify -> Repair -> Retest loop:
 * - Autonomous CLI mode: runs the verification entrypoint (default: `node scripts/verify-slice.mjs`),
 *   extracts structured failure digests, optionally invokes a hidden repair runner (`--repair-bin`),
 *   detects identical-error stagnation, and loops up to `--max-attempts` (default: 3).
 * - Stop-Hook mode (`--stop-hook`): acts as a zero-popup (`windowsHide: true`) agent Stop hook.
 *   Blocks premature turn termination while verification is red (up to `--max-attempts` rounds),
 *   feeding pinpoint failure output back into the agent session automatically.
 */

import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export function parseArgs(argv) {
  const options = {
    root: process.cwd(),
    verifyBin: null,
    verifyArgs: [],
    repairBin: null,
    repairArgs: [],
    maxAttempts: 3,
    maxIdentical: 2,
    stopHook: false,
    exitCodeBlock: false,
    statePath: '.tmp/loop-supervisor-state.json',
    reportPath: '.tmp/verify-slice-report.json',
    promptOutPath: '.tmp/loop-repair-prompt.md',
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--stop-hook') options.stopHook = true;
    else if (arg === '--exit-code-block') options.exitCodeBlock = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--root') options.root = path.resolve(argv[++i] ?? '');
    else if (arg === '--verify-bin') options.verifyBin = argv[++i] ?? null;
    else if (arg === '--verify-arg') options.verifyArgs.push(argv[++i] ?? '');
    else if (arg === '--repair-bin') options.repairBin = argv[++i] ?? null;
    else if (arg === '--repair-arg') options.repairArgs.push(argv[++i] ?? '');
    else if (arg === '--max-attempts') options.maxAttempts = Math.max(1, Number.parseInt(argv[++i] ?? '3', 10));
    else if (arg === '--max-identical') options.maxIdentical = Math.max(1, Number.parseInt(argv[++i] ?? '2', 10));
    else if (arg === '--state') options.statePath = argv[++i] ?? options.statePath;
    else if (arg === '--report') options.reportPath = argv[++i] ?? options.reportPath;
    else if (arg === '--prompt-out') options.promptOutPath = argv[++i] ?? options.promptOutPath;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function runHidden(command, args, { cwd, env = process.env, input = null, timeoutMs = 2400000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: [input !== null ? 'pipe' : 'ignore', 'pipe', 'pipe'],
      shell: false,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          child.kill('SIGTERM');
          setTimeout(() => {
            if (child.exitCode === null) child.kill('SIGKILL');
          }, 4000);
        }, timeoutMs)
      : null;

    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });

    if (input !== null && child.stdin) {
      child.stdin.write(input);
      child.stdin.end();
    }

    child.once('error', (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    child.once('exit', (code, signal) => {
      if (timer) clearTimeout(timer);
      resolve({
        exitCode: timedOut ? 124 : (code ?? (signal ? 1 : 0)),
        timedOut,
        stdout,
        stderr,
      });
    });
  });
}

export function extractFailureDigest({ verifyResult, sliceReport }) {
  const lines = [];
  if (sliceReport && Array.isArray(sliceReport.failedSteps) && sliceReport.failedSteps.length > 0) {
    for (const step of sliceReport.failedSteps) {
      lines.push(`Failed Gate: ${step.name} (command: ${step.command}, exit: ${step.exitCode})`);
      const detail = [step.stderrTail, step.stdoutTail, step.backendStderrTail]
        .filter(Boolean)
        .join('\n')
        .trim();
      if (detail) {
        lines.push(detail.slice(-3000));
      }
    }
  } else {
    lines.push(`Verification exited with code ${verifyResult.exitCode}`);
    const combined = `${verifyResult.stderr ?? ''}\n${verifyResult.stdout ?? ''}`.trim();
    if (combined) {
      lines.push(combined.slice(-3000));
    }
  }
  const digest = lines.join('\n\n').trim();
  const normalizedForHash = digest
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g, '<TS>')
    .replace(/\b\d+ms\b|\b\d+\.\d+s\b/g, '<DUR>')
    .replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:<PORT>');
  const fingerprint = crypto.createHash('sha256').update(normalizedForHash).digest('hex').slice(0, 16);
  return { digest, fingerprint };
}

export function buildRepairPrompt({ attempt, maxAttempts, digest, fingerprint }) {
  return [
    `# Autonomous Repair Brief (Attempt ${attempt}/${maxAttempts} · Fingerprint ${fingerprint})`,
    '',
    'Verification is RED. Do NOT ask the maintainer for mid-task confirmation and do NOT bypass failures with `runtimeGap` or gate weakening.',
    '',
    '## Required Action',
    '1. Diagnose the exact root cause from the failure output below.',
    '2. Apply the minimal surgical code/test fix within authorized In/Out scope.',
    '3. Re-run `npm run verify:slice` until exit code is 0.',
    '',
    '## Failure Digest',
    '```text',
    digest,
    '```',
    '',
  ].join('\n');
}

function resolveDefaultVerifier(root, options) {
  if (options.verifyBin) {
    return { bin: options.verifyBin, args: options.verifyArgs };
  }
  const sliceScript = path.join(root, 'scripts', 'verify-slice.mjs');
  if (fs.existsSync(sliceScript)) {
    return { bin: process.execPath, args: [sliceScript, ...options.verifyArgs] };
  }
  throw new Error('No --verify-bin specified and scripts/verify-slice.mjs was not found in --root');
}

function readJsonIfExists(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export async function runSupervisor(options) {
  const root = path.resolve(options.root);
  const verifier = resolveDefaultVerifier(root, options);
  const stateFile = path.isAbsolute(options.statePath) ? options.statePath : path.join(root, options.statePath);
  const reportFile = path.isAbsolute(options.reportPath) ? options.reportPath : path.join(root, options.reportPath);
  const promptFile = path.isAbsolute(options.promptOutPath) ? options.promptOutPath : path.join(root, options.promptOutPath);

  if (options.stopHook) {
    const prevState = readJsonIfExists(stateFile) ?? { consecutiveBlocks: 0, fingerprints: [] };
    const verifyResult = await runHidden(verifier.bin, verifier.args, { cwd: root });
    if (verifyResult.exitCode === 0) {
      writeJson(stateFile, {
        status: 'passed',
        consecutiveBlocks: 0,
        fingerprints: [],
        updatedAt: new Date().toISOString(),
      });
      return { ok: true, decision: 'allow', attempt: prevState.consecutiveBlocks + 1 };
    }

    const sliceReport = readJsonIfExists(reportFile);
    const { digest, fingerprint } = extractFailureDigest({ verifyResult, sliceReport });
    const nextAttempt = (prevState.consecutiveBlocks ?? 0) + 1;
    const fingerprints = [...(prevState.fingerprints ?? []), fingerprint];
    const identicalCount = fingerprints.filter((fp) => fp === fingerprint).length;

    fs.mkdirSync(path.dirname(promptFile), { recursive: true });
    const repairBrief = buildRepairPrompt({
      attempt: nextAttempt,
      maxAttempts: options.maxAttempts,
      digest,
      fingerprint,
    });
    fs.writeFileSync(promptFile, repairBrief, 'utf8');

    if (nextAttempt > options.maxAttempts || identicalCount > options.maxIdentical) {
      writeJson(stateFile, {
        status: 'escalated',
        consecutiveBlocks: 0,
        fingerprints: [],
        lastFingerprint: fingerprint,
        updatedAt: new Date().toISOString(),
      });
      return {
        ok: false,
        decision: 'allow',
        escalated: true,
        attempt: nextAttempt,
        reason: `Autonomous repair budget exhausted (${nextAttempt - 1}/${options.maxAttempts} attempts, identical error count=${identicalCount}). Present root cause and 2 options to the maintainer.`,
        digest,
      };
    }

    writeJson(stateFile, {
      status: 'blocking-for-repair',
      consecutiveBlocks: nextAttempt,
      fingerprints,
      lastFingerprint: fingerprint,
      updatedAt: new Date().toISOString(),
    });
    return {
      ok: false,
      decision: 'block',
      attempt: nextAttempt,
      maxAttempts: options.maxAttempts,
      fingerprint,
      reason: repairBrief,
    };
  }

  // Autonomous CLI Supervisor Loop
  const attempts = [];
  const fingerprints = [];

  for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
    const verifyResult = await runHidden(verifier.bin, verifier.args, { cwd: root });
    if (verifyResult.exitCode === 0) {
      const summary = {
        ok: true,
        status: 'passed',
        totalAttempts: attempt,
        maxAttempts: options.maxAttempts,
        attempts,
        updatedAt: new Date().toISOString(),
      };
      writeJson(stateFile, summary);
      return summary;
    }

    const sliceReport = readJsonIfExists(reportFile);
    const { digest, fingerprint } = extractFailureDigest({ verifyResult, sliceReport });
    fingerprints.push(fingerprint);
    const identicalCount = fingerprints.filter((fp) => fp === fingerprint).length;
    const repairPrompt = buildRepairPrompt({
      attempt,
      maxAttempts: options.maxAttempts,
      digest,
      fingerprint,
    });
    fs.mkdirSync(path.dirname(promptFile), { recursive: true });
    fs.writeFileSync(promptFile, repairPrompt, 'utf8');

    attempts.push({
      attempt,
      verifyExitCode: verifyResult.exitCode,
      fingerprint,
      digestPreview: digest.slice(0, 1200),
    });

    if (identicalCount >= options.maxIdentical && attempt > 1) {
      const stalled = {
        ok: false,
        status: 'stalled-identical-failure',
        totalAttempts: attempt,
        maxAttempts: options.maxAttempts,
        fingerprint,
        repairPromptPath: promptFile,
        attempts,
        updatedAt: new Date().toISOString(),
      };
      writeJson(stateFile, stalled);
      return stalled;
    }

    if (!options.repairBin) {
      const needsRepair = {
        ok: false,
        status: 'failed-awaiting-repair',
        totalAttempts: attempt,
        maxAttempts: options.maxAttempts,
        fingerprint,
        repairPromptPath: promptFile,
        attempts,
        updatedAt: new Date().toISOString(),
      };
      writeJson(stateFile, needsRepair);
      return needsRepair;
    }

    if (attempt < options.maxAttempts) {
      const repairRes = await runHidden(
        options.repairBin,
        [...options.repairArgs, promptFile],
        { cwd: root, input: repairPrompt },
      );
      attempts.at(-1).repairExitCode = repairRes.exitCode;
    }
  }

  const exhausted = {
    ok: false,
    status: 'budget-exhausted',
    totalAttempts: options.maxAttempts,
    maxAttempts: options.maxAttempts,
    repairPromptPath: promptFile,
    attempts,
    updatedAt: new Date().toISOString(),
  };
  writeJson(stateFile, exhausted);
  return exhausted;
}

function printHelp() {
  console.log(`Usage:
  node scripts/harness/run-loop-supervisor.mjs --root <repo> [options]

Options:
  --verify-bin <exe>     Custom verification binary (defaults to node scripts/verify-slice.mjs)
  --verify-arg <arg>     Repeatable argument passed to verification binary
  --repair-bin <exe>     Hidden headless repair command invoked between failed attempts
  --repair-arg <arg>     Repeatable argument passed before prompt file path
  --max-attempts <n>     Maximum verify/repair rounds (default: 3)
  --max-identical <n>    Stop early when identical failure fingerprint repeats N times (default: 2)
  --stop-hook            Run as zero-popup agent Stop hook (emits JSON decision allow/block)
  --exit-code-block      Exit with code 2 when stop-hook blocks turn completion
  --json                 Emit JSON output
`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return 0;
  }
  const result = await runSupervisor(options);
  if (options.stopHook) {
    console.log(JSON.stringify({ decision: result.decision, reason: result.reason ?? undefined }));
    if (result.decision === 'block' && options.exitCodeBlock) {
      process.stderr.write(`${result.reason}\n`);
      return 2;
    }
    return 0;
  }

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (result.ok) {
    console.log(`[loop:auto] PASS on attempt ${result.totalAttempts}/${result.maxAttempts}`);
  } else {
    console.error(
      `[loop:auto] ${result.status.toUpperCase()} after ${result.totalAttempts}/${result.maxAttempts} attempt(s). Repair brief written to: ${result.repairPromptPath}`,
    );
  }
  return result.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (err) => {
      console.error(`[loop:auto] Fatal error: ${err instanceof Error ? err.message : String(err)}`);
      process.exitCode = 1;
    },
  );
}

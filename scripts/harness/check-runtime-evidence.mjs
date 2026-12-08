#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const DEFAULT_ROOT = process.cwd();
const STRICT_RUNTIME_CLOSURE_FROM = '2026-12-09';
const VALID_EXTERNAL_GAP_PREFIX = /^(?:EXTERNAL_PROVIDER_UNAVAILABLE|EXTERNAL_HARDWARE_BLOCKED):\s*\S+/i;
const FORBIDDEN_LOCAL_EXCUSE =
  /\b(?:not\s+tested\s+locally|deferred\s+to\s+(?:hosted\s+)?ci|hosted\s+ci\s+playwright|skipped\s+locally|local\s+stack\s+not\s+started)\b/i;

function parseArgs(argv) {
  const options = { json: false, strict: false, help: false, root: DEFAULT_ROOT, enforceFrom: STRICT_RUNTIME_CLOSURE_FROM };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--json') options.json = true;
    else if (arg === '--strict') options.strict = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--enforce-from') {
      const value = argv[index + 1];
      if (!value) throw new Error('--enforce-from requires YYYY-MM-DD');
      options.enforceFrom = value;
      index += 1;
    } else if (arg === '--root') {
      const value = argv[index + 1];
      if (!value) throw new Error('--root requires a path');
      options.root = path.resolve(value);
      index += 1;
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  return options;
}

function printHelp() {
  console.log('Usage: node scripts/harness/check-runtime-evidence.mjs [--json] [--strict] [--root <path>]');
}

function discoverEvidenceFiles(root) {
  const files = [];
  const base = path.join(root, '.harness', 'evidence');
  function walk(dirPath) {
    if (!fs.existsSync(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) walk(fullPath);
      else if (entry.isFile() && entry.name === 'commands.json') files.push(fullPath);
    }
  }
  walk(base);
  return files.sort();
}

function containsRuntimeSignal(value) {
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === 'string' && value.trim() !== '';
}

function isEnforcedGeneration(taskId, enforceFrom) {
  const datePrefix = /^(\d{4}-\d{2}-\d{2})-/.exec(String(taskId ?? ''))?.[1];
  if (!datePrefix) return true;
  return datePrefix >= enforceFrom;
}

function collectGapTexts(payload) {
  const texts = [];
  if (Array.isArray(payload.runtimeGap)) texts.push(...payload.runtimeGap.map(String));
  else if (typeof payload.runtimeGap === 'string' && payload.runtimeGap.trim() !== '') texts.push(payload.runtimeGap.trim());
  if (Array.isArray(payload.knownGaps)) {
    for (const gap of payload.knownGaps) {
      if (/runtime|log|metric|trace|performance/i.test(String(gap))) {
        texts.push(String(gap).trim());
      }
    }
  }
  return texts;
}

function isQualifiedExternalGap(gapTexts) {
  if (gapTexts.length === 0) return false;
  return gapTexts.every((text) => VALID_EXTERNAL_GAP_PREFIX.test(text) && !FORBIDDEN_LOCAL_EXCUSE.test(text));
}

function scanFile(filePath, root, enforceFrom = STRICT_RUNTIME_CLOSURE_FROM) {
  const result = { file: path.relative(root, filePath).replaceAll(path.sep, '/'), warnings: [], errors: [] };
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    result.errors.push(`invalid JSON: ${error.message}`);
    return result;
  }

  const taskId = typeof payload.taskId === 'string' ? payload.taskId : path.basename(path.dirname(filePath));
  const taskPacket = typeof payload.linkage?.taskPacket === 'string' ? path.join(root, payload.linkage.taskPacket) : null;
  let runtimeSensitive = payload.runtimeSensitive === true;
  if (taskPacket && fs.existsSync(taskPacket)) {
    const source = fs.readFileSync(taskPacket, 'utf8');
    runtimeSensitive ||= /\bruntime quality\b/i.test(source) || /\blogs\b/i.test(source) || /\bmetrics\b/i.test(source) || /\btraces\b/i.test(source) || /\bperformance\b/i.test(source);
  }

  if (!runtimeSensitive) return result;

  const hasSignal =
    containsRuntimeSignal(payload.runtimeLogs) ||
    containsRuntimeSignal(payload.runtimeMetrics) ||
    containsRuntimeSignal(payload.runtimeTraces) ||
    containsRuntimeSignal(payload.runtimePerformance);
  const gapTexts = collectGapTexts(payload);
  const hasGap = gapTexts.length > 0;

  if (!hasSignal && !hasGap) {
    result.warnings.push({
      taskId,
      reason: 'runtime-sensitive task evidence has no runtime logs/metrics/traces/performance signal and no recorded runtime gap',
    });
  } else if (!hasSignal && hasGap && isEnforcedGeneration(taskId, enforceFrom) && !isQualifiedExternalGap(gapTexts)) {
    result.warnings.push({
      taskId,
      reason:
        'locally verifiable runtime evidence cannot be bypassed with prose runtimeGap; run verify:slice or prefix genuine external hardware unavailability with EXTERNAL_PROVIDER_UNAVAILABLE:',
    });
  }

  return result;
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    return 1;
  }
  if (options.help) return printHelp(), 0;
  const results = discoverEvidenceFiles(options.root).map((file) => scanFile(file, options.root, options.enforceFrom));
  const errorCount = results.reduce((count, result) => count + result.errors.length, 0);
  const warningCount = results.reduce((count, result) => count + result.warnings.length, 0);
  if (options.json) console.log(JSON.stringify({ mode: options.strict ? 'strict' : 'report-only', fileCount: results.length, errorCount, warningCount, results }, null, 2));
  else {
    console.log(`Runtime evidence check (${options.strict ? 'strict' : 'report-only'}): ${results.length} file(s), ${errorCount} error(s), ${warningCount} warning(s)`);
    for (const result of results) {
      for (const error of result.errors) console.log(`error: ${result.file}\n  reason: ${error}`);
      for (const warning of result.warnings) console.log(`warning: ${result.file}\n  task: ${warning.taskId}\n  reason: ${warning.reason}`);
    }
  }
  return options.strict && (errorCount > 0 || warningCount > 0) ? 1 : 0;
}

process.exitCode = main();

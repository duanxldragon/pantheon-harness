#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const REQUIRED_FIELDS = [
  { key: 'targetRepo', labels: ['Target Repo', '目标仓库', '目标仓'] },
  { key: 'layer', labels: ['Layer', '任务层级', '分层归属', '层级'] },
  { key: 'riskTier', labels: ['Risk Tier', '任务档位', '档位'] },
  { key: 'doNotTouch', labels: ['Do Not Touch', '禁止触碰'] },
  { key: 'deliverableSlice', labels: ['Deliverable Slice', '本次唯一交付切片', '唯一交付切片'] },
  { key: 'outOfScope', labels: ['Out of Scope', '明确不做', '明确不做（Out）'] },
  { key: 'mustReuse', labels: ['Must Reuse', '强制复用', '必须复用'] },
  { key: 'minimumRole', labels: ['Minimum Role & Permissions', '最小角色与权限', '受限角色权限'] },
  { key: 'negativeCases', labels: ['Negative / Boundary Cases', '运行态正反例', '反例与边界'] },
  { key: 'uiStates', labels: ['UI States & Prototype', 'UI 六态与交互锚点', 'UI 六态'] },
  { key: 'syncSurface', labels: ['i18n & Contract Sync', '多源 i18n 与契约同步', '同步范围'] },
  { key: 'verificationCommand', labels: ['Verification Command', '验证命令', '完成证据'] },
  { key: 'openQuestions', labels: ['Open Questions', '未决疑问'] },
];

const PLACEHOLDER_PATTERN = /<[^>\r\n]{2,}>|\b(?:TODO|TBD|FIXME)\b|待补充|待确认|待填写/iu;
const RESOLVED_OPEN_QUESTIONS = /^(?:none|n\/a|0|no|nil|无|零|已清零|无未决疑问)(?:[\s（(].*[)）])?\.?$/iu;

function parseArgs(argv) {
  const options = {
    card: null,
    profile: 'generic',
    json: false,
    help: false,
    root: process.cwd(),
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--card') {
      if (!argv[i + 1]) throw new Error('--card requires a file path');
      options.card = argv[++i];
    } else if (arg === '--profile') {
      if (!argv[i + 1]) throw new Error('--profile requires a profile name');
      options.profile = argv[++i];
    } else if (arg === '--root') {
      if (!argv[i + 1]) throw new Error('--root requires a directory path');
      options.root = path.resolve(argv[++i]);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractFieldValue(content, labels) {
  for (const label of labels) {
    const pattern = new RegExp(
      `^(?:[-*]\\s+|【)?${escapeRegex(label)}(?:】)?\\s*[：:]\\s*(.+)$`,
      'imu',
    );
    const match = content.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return null;
}

export function validateIntakeCardText(content, { profile = 'generic' } = {}) {
  const errors = [];
  const warnings = [];
  const extracted = {};

  for (const field of REQUIRED_FIELDS) {
    const value = extractFieldValue(content, field.labels);
    extracted[field.key] = value;
    if (!value) {
      errors.push(`Missing required intake field: ${field.labels[0]}`);
      continue;
    }
    if (PLACEHOLDER_PATTERN.test(value)) {
      errors.push(`Unfilled placeholder in "${field.labels[0]}": ${value}`);
    }
  }

  if (extracted.openQuestions && !PLACEHOLDER_PATTERN.test(extracted.openQuestions)) {
    if (!RESOLVED_OPEN_QUESTIONS.test(extracted.openQuestions)) {
      errors.push(
        `Open Questions must be resolved to "none" before coding starts (found: "${extracted.openQuestions}"). Batch and clarify all questions at intake first.`,
      );
    }
  }

  if (extracted.riskTier && !/^(?:L0|L1|L2|S|M|L)\b/i.test(extracted.riskTier)) {
    errors.push(`Invalid Risk Tier "${extracted.riskTier}" (expected L0, L1, or L2).`);
  }

  if (profile === 'pantheon' && extracted.targetRepo && extracted.layer) {
    const repo = extracted.targetRepo.toLowerCase();
    const layer = extracted.layer.toLowerCase();
    if (
      repo.includes('pantheon-ops') &&
      !layer.includes('business') &&
      !layer.includes('inheritance-sync') &&
      !layer.includes('governance')
    ) {
      errors.push(
        `Layer ownership violation: pantheon-ops only owns business/* or inheritance-sync (found Layer="${extracted.layer}"). Route platform/system/* changes to pantheon-base.`,
      );
    }
    if (repo.includes('pantheon-base') && layer.startsWith('business/')) {
      warnings.push(
        `pantheon-base usually owns platform and system/*, while Layer="${extracted.layer}" targets business/*. Confirm whether this belongs in pantheon-ops.`,
      );
    }
  }

  return {
    ok: errors.length === 0,
    profile,
    fields: extracted,
    errors,
    warnings,
  };
}

function printHelp() {
  console.log(
    'Usage: node scripts/harness/check-intake-card.mjs --card <path> [--profile generic|pantheon] [--root <dir>] [--json]',
  );
}

function main(argv) {
  const options = parseArgs(argv);
  if (options.help) {
    printHelp();
    return 0;
  }
  if (!options.card) {
    throw new Error('--card <path> is required');
  }
  const cardPath = path.isAbsolute(options.card)
    ? options.card
    : path.resolve(options.root, options.card);
  if (!fs.existsSync(cardPath)) {
    throw new Error(`Intake card file not found: ${cardPath}`);
  }
  const content = fs.readFileSync(cardPath, 'utf8');
  const report = validateIntakeCardText(content, { profile: options.profile });

  if (options.json) {
    console.log(JSON.stringify({ card: cardPath, ...report }, null, 2));
  } else if (report.ok) {
    console.log(`OK intake card ready (${options.profile}): ${cardPath}`);
    for (const warning of report.warnings) {
      console.warn(`  warning: ${warning}`);
    }
  } else {
    console.error(`FAIL intake card blocked coding (${report.errors.length} issue(s)): ${cardPath}`);
    for (const err of report.errors) {
      console.error(`  - ${err}`);
    }
    for (const warning of report.warnings) {
      console.warn(`  warning: ${warning}`);
    }
  }
  return report.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`Intake card check failed: ${error.message}`);
    process.exitCode = 1;
  }
}

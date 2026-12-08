import assert from 'node:assert/strict';
import test from 'node:test';
import { validateIntakeCardText } from './check-intake-card.mjs';

const VALID_CARD = `
# Pantheon Intake Card

- Target Repo: pantheon-ops
- Layer: business/deploy
- Risk Tier: L1
- Do Not Touch: foundation-release.lock.json, frontend/src/core/
- Deliverable Slice: Support automatic SSH host key TOFU pinning on first CMDB collect
- Out of Scope: Global sidebar redesign and K8s module changes
- Must Reuse: CredentialResolver, ServiceInstanceStateApplier
- Minimum Role & Permissions: live_deploy_op (business:deploy:task:create, business:cmdb:host:collect)
- Negative / Boundary Cases: Cross-scope host returns 403; mismatched pinned key rejects with cmdbhost.ssh_host_key_mismatch
- UI States & Prototype: loading/empty/error/forbidden/submitting/success covered; 3-step workbench modal
- i18n & Contract Sync: modules/business/cmdb/locales (5 locales) + runtime i18n resources
- Verification Command: npm run verify:slice -- --scope deploy
- Open Questions: none
`;

test('validateIntakeCardText accepts a complete, ambiguity-free Pantheon card', () => {
  const result = validateIntakeCardText(VALID_CARD, { profile: 'pantheon' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, []);
});

test('validateIntakeCardText blocks unresolved Open Questions', () => {
  const card = VALID_CARD.replace('Open Questions: none', 'Open Questions: Should viewer role also trigger probe?');
  const result = validateIntakeCardText(card, { profile: 'pantheon' });
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Open Questions must be resolved to "none"/);
});

test('validateIntakeCardText blocks unfilled template placeholders', () => {
  const card = VALID_CARD.replace('Must Reuse: CredentialResolver, ServiceInstanceStateApplier', 'Must Reuse: <existing helpers>');
  const result = validateIntakeCardText(card, { profile: 'pantheon' });
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Unfilled placeholder/);
});

test('validateIntakeCardText enforces pantheon-ops business-only layer ownership', () => {
  const card = VALID_CARD.replace('Layer: business/deploy', 'Layer: system/iam');
  const result = validateIntakeCardText(card, { profile: 'pantheon' });
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\n'), /Layer ownership violation/);
});

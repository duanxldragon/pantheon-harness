# Task Intake Card Template

> **One card = One session = One independently verifiable vertical slice.**  
> Validate before editing production code: `node scripts/harness/check-intake-card.mjs --card <path>`

```markdown
# Task Intake Card

## 1. Target & Ownership
- Target Repo: <repo-name>
- Layer: <owning-layer>
- Risk Tier: <L0 | L1 | L2>
- Do Not Touch: <protected paths or lockfiles>

## 2. Deliverable Slice (In / Out)
- Deliverable Slice: <one-sentence verifiable outcome>
- Out of Scope: <explicitly excluded work>

## 3. Mandatory Reuse
- Must Reuse: <existing shared helpers, contracts, or components>

## 4. Security, Permissions & Negative Cases
- Minimum Role & Permissions: <least-privilege role/permission keys or N/A>
- Negative / Boundary Cases: <403 / cross-tenant / invalid-input counterexamples>

## 5. UI States & Interaction Anchor
- UI States & Prototype: <loading/empty/error/forbidden/submitting/success + step budget or prototype, or N/A>

## 6. Sync Surface, Verification & Open Questions
- i18n & Contract Sync: <locales / seeds / contracts to sync, or N/A>
- Verification Command: <automated verification command>
- Open Questions: <none>
```

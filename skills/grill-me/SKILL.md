---
name: grill-me
description: >
  Run a relentless single-round interview to sharpen a plan, intake card, design, or proposed change.
  Proactively invoke before coding whenever requirements omit layer ownership, restricted-role RBAC/tenant
  negative cases, UI 6-state/interaction anchors, mandatory shared helper reuse, or i18n/verification sync,
  or when the user mentions grill, grilling, challenge, design review, or plan review.
---

# Grill Me

## Goal

Turn vague optimism into tested assumptions through **one single batched round** of sharp, short questioning before coding begins.

## Trigger Scenarios

- Intake card, plan, or prompt is missing layer/repo ownership, restricted-role RBAC & tenant `403` negative cases, UI 6-state / step budget / prototype anchor, mandatory helper reuse, or multi-source i18n / verification target.
- User says "grill me", "challenge this", "review my plan", or similar.
- PR needs scrutiny before merge.

## Required Output

```text
## Questions (Single-Round Batch — Clarify Once Before Coding)
1. <highest-impact question>
   - Why it matters: ...
   - Bad outcome if ignored: ...
   - Default assumption if reversible: ...

2. <next question>
   - Why it matters: ...
   - Bad outcome if ignored: ...
   - Default assumption if reversible: ...

## Next Step
<one concrete action to lock Open Questions = none and enter autonomous execution>
```

## Rules

- **Batch everything in ONE single round (3–5 questions max)**: NEVER drip-feed questions one per turn across multiple rounds.
- Each question must change an architectural/UX decision or prevent a known failure mode:
  1. Owning repository & layer (`platform / system/*` in Base vs `business/*` in Ops)
  2. Least-privilege role permission codes & cross-tenant/unauthorized `403` negative cases
  3. UI 6-state matrix (`loading/empty/error/forbidden/submitting/success`) & step budget / HTML prototype anchor
  4. Existing shared helpers/components that MUST be reused (zero horizontal copy-paste)
  5. Multi-source i18n sync surface & isolated runtime verification command
- Once answered (`Open Questions: none`), enter autonomous implement -> verify -> auto-fix -> retest execution without mid-flight interruptions.
- Do not provide a full redesign unless asked.

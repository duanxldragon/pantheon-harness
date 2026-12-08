# Workflows

Dynamic workflow patterns and executable loop supervisors for autonomous Head-and-Tail delivery.

## Patterns & Executable Entrypoints

| Pattern | Executable / Entrypoint | Description |
|---|---|---|
| Intake Clarification Gate | `node scripts/harness/check-intake-card.mjs --card <path>` | Blocks coding until all domain boundaries are filled and `Open Questions: none` |
| Loop Until Done (Verify -> Repair -> Retest) | `node scripts/harness/run-loop-supervisor.mjs --root <repo>` | Runs `verify:slice`, extracts failure fingerprints, blocks premature exit or triggers hidden repair up to N attempts |
| Stop-Hook Gate (Zero-Popup Windows Safe) | `node scripts/harness/run-loop-supervisor.mjs --root <repo> --stop-hook` | Prevents an agent turn from terminating while slice verification is red |
| Fan-out and Synthesize | Subagent bounded read-only branches | Parallel exploration or independent L2 review aggregated by primary agent |
| Adversarial Verification | Independent read-only Reviewer vs `In / Out` + negative `403` cases | Findings-first critique on P0/P1 blockers before Maintainer Tail acceptance |

## Usage

See [architecture/methodology/workflow-routing.md](../architecture/methodology/workflow-routing.md) for pattern selection guidance.

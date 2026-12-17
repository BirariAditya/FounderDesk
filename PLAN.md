# One founder, nine Codex roles, one review desk

The initial assumption is a solo business that sells a service or digital product. Adapt Product to service design and Engineering to internal automation if you do client work. Start with a few high-frequency tasks where you can assess quality quickly. A specialist is a reusable instruction set invoked for a particular job. It does not run continuously.

## Architecture you can run today

```mermaid
flowchart TD
  F[Founder] -->|Assign one deliverable| D[Local dashboard]
  D -->|Create task| S[(SQLite tasks and events)]
  D -->|Copy prompt into project| C[Codex parent chat]
  C -->|Delegate to one named profile| A[One of nine specialists]
  A -->|Read brief and submit draft| M[company_desk MCP via stdio]
  M -->|Validate state and revision| S
  S -->|Refresh board| D
  D --> Q{Founder review}
  Q -->|Return with feedback| O[Open at new revision]
  O --> D
  Q -->|Accept| R[Record accepted draft only]
```

If your Markdown viewer does not render Mermaid, follow the same loop in plain text.

    Founder → dashboard → copy prompt → Codex → selected specialist
                  ↕                                  ↕
              SQLite ←────── shared store ←──── company_desk MCP
                  ↓
            Review draft → accept and archive, or return for edits

The Chief of Staff plans and recommends assignments. The parent Codex chat performs delegation. The remaining eight profiles each cover one function. See [role playbooks](ROLES.md). To run multiple stages in the pilot, create the next task yourself with an approved excerpt and the previous task ID.

## Architecture to build after the pilot

```mermaid
flowchart TD
  F[Founder with MFA] --> UI[Dashboard]
  UI --> API[Authenticated company service]
  T[Schedule or verified webhook] --> API
  API --> DB[(Tasks, runs, drafts, decisions, events)]
  API --> Q[Durable work queue and budget limits]
  Q --> W[Isolated Codex worker per run]
  W -->|Task-scoped credential| MCP[Company MCP gateway]
  MCP --> API
  API -->|Read-only adapters| P[CRM, support, billing, repo, analytics]
  W -->|Validated draft through MCP| API
  API -->|Review queue| UI
  UI -->|Founder decision on exact payload| G{Policy and approval check}
  G -->|Rejected or expired| DB
  G -->|Approved and unchanged| X[Separate action executor]
  X -->|One authorized operation| P
  X -->|Receipt or reconciliation needed| DB
```

## Delivery plan

Indicative timing for one developer working part-time. Dependencies, account access and compliance needs determine actual dates. Each phase has a test before expanding permissions.

| Stage | Work | Completion test |
|---|---|---|
| Day 1 · local setup | Run README, choose one outcome, prepare three fictional examples, define business hours and a review window. | A draft survives a return, resubmission, acceptance and restart. |
| Days 2–4 · internal planning | Pilot Chief of Staff, Operations and Finance on planning, a delivery checklist and a synthetic cash review. Record your manual time and review time. | All deadlines and arithmetic checked. Missing evidence and stale inputs are flagged. |
| Days 5–7 · growth | Add Sales, Marketing and Creative. Provide offer sheet, allowed claims, example audience, voice, do-not-contact policy and sample price list. | One fictional inquiry yields a proposal, brief and creative specification. No unsupported claims or outbound calls. |
| Week 2 · delivery | Add Support, Product and Engineering. Define severity levels, response targets, acceptance criteria and recovery plan. | A mock complaint turns into a reply, specification and regression test plan with distinct owners. |
| Week 3 · dispatch | Replace prompt copying with a Run button, durable jobs, isolated worker, revision checks, timeout and usage limits. Add daily scheduling only after manual runs are stable. | Duplicate clicks create one job. A worker crash leaves a recoverable task. Stop prevents new runs. |
| Week 4 · data | Move the store behind a protected API and add role and record scopes. Add a single read-only source in a test account. Test access, redaction, backup and restore. | A Sales worker cannot read a finance record even if explicitly requested. A disconnected source displays stale status. |
| Later · external actions | Add one reversible operation, for example applying an internal CRM label, through a separate executor. Expand only after audit and recovery checks. | An edited, replayed or expired approval fails. An ambiguous timeout triggers reconciliation rather than a second update. |

## Making Run work from the dashboard

1. Add a backend endpoint `POST /tasks/{id}/runs`. Check the signed-in founder, task ownership, open status and current revision. Insert a job with a unique key of task ID, revision and workflow step. Return a run ID. Never accept a shell command, executable path or arbitrary role instructions from a browser field.
2. Use a single local worker initially. Lease the next job with a deadline and heartbeat. Set one concurrent run, one retry for transient reads, a runtime limit and daily usage threshold. Keep measured tokens separate from actual billed amounts. Stop and ask for review when the limit is reached. A local schedule needs a running computer and worker.
3. Resolve the profile from a fixed server-side allowlist. For headless jobs read the selected TOML with a TOML parser and put the reviewed role instructions into a fixed prompt template. This executes a single role directly. It avoids depending on a model to spawn the intended subagent. If using native subagents interactively, explicitly request the named role instead.
4. Launch a trusted Codex executable from the backend using argument arrays with shell disabled. Use a dedicated least-privileged account and a clean project with only the approved configuration. Keep other apps, inherited credentials and unrelated MCPs out. Authenticate the worker separately. Check account usage and billing before scheduling. Do not put credentials or customer text in command-line arguments.
5. For the first headless version, let the worker supply a sanitized task via stdin and give the model no write tools. The worker validates the returned draft and calls the service once. For live reads add a scoped read-only MCP gateway. Avoid having both worker and model submit the same draft.
6. Consume JSON Lines for progress and capture the final output separately. Check exit code, schema, length, evidence, owner and current revision. On failure record a concise reason and return to the operator. Do not preserve raw tool traces with customer data. Delete temporary outputs according to retention policy.
7. Surface status through polling or server-sent events. Add cancel, pause scheduling, pause external actions and manual retry controls. Cancellation cannot undo a provider action already sent.

Illustrative CLI shape for the future worker, run in an isolated, reviewed Git project. Create the schema below as draft.schema.json and use a unique private output path per run. Review the current [non-interactive Codex guide](https://learn.chatgpt.com/docs/non-interactive-mode) for configuration, authentication and sandbox behavior. A read-only filesystem sandbox alone cannot restrict remote tools.

```powershell
codex exec --sandbox read-only --json --output-schema draft.schema.json -o result.json -
```

```json
{
  "type":"object",
  "properties":{
    "body":{"type":"string"},
    "sources":{"type":"array","items":{"type":"string"}},
    "missing":{"type":"array","items":{"type":"string"}},
    "next_step":{"type":"string"}
  },
  "required":["body","sources","missing","next_step"],
  "additionalProperties":false
}
```

## Dashboard requirements

The starter has task assignment, owner, status counts, brief, copy prompt, draft, review feedback, version and recent history. Add the remaining panels once their data is trustworthy.

| Panel | Decision it should support | Data required |
|---|---|---|
| Today | Which three commitments deserve your time? | Due dates, priority, estimated minutes, calendar, blockers |
| Decisions | What exactly would happen if approved? | Full before/after diff, target, recipient, amount, currency, evidence, expiry, policy |
| Pipeline | Which opportunity needs the next follow-up? | CRM stage, last activity, consent, owner, value and next date |
| Delivery | Which promise is at risk? | Project milestones, dependency IDs, acceptance checks, unresolved defects |
| Support | Which customer needs attention first? | Severity, response target, waiting time, responsible party |
| Cash | Which receipts, invoices or discrepancies need checking? | Opening cash, settled inflows and outflows, currency, outstanding amounts and source freshness |
| Growth | What experiment should continue? | Source, visits, qualified leads, attribution period and campaign cost |
| Runs and controls | Which jobs failed, repeated or used too much capacity? | Agent, run ID, status, duration, token counts, errors, rate limits and pause state |

Keep every measure dated and source-linked. Distinguish unavailable data from zero. Keep the accounting system authoritative for money, the CRM for opportunity stage, the help desk for tickets and the repository for code. Never infer current cash from a chat summary.

## Production records and controls

- **Tasks** need a goal, owner, priority, due time with timezone, dependencies, source references, sensitivity, acceptance criteria and revision. Store dates in UTC and display the founder's timezone.
- **Runs** need a task revision, role version, start/end timestamps, lease, status, usage, failure class and deduplication key. Use queued → running → review, blocked, failed or cancelled. Retry only a classified transient failure.
- **Drafts** need immutable versions with content, evidence IDs, unknowns and next owner. A clarification request stays blocked until answered.
- **Action requests** need an operation ID, normalized payload hash, target, amount limits if applicable, issuer, expiry and one-use approval. The founder must see the complete payload. Any change requires fresh review. Check provider receipts before retrying. Keep payments, account access, legal commitments and production releases manual.
- **Audit and recovery** need a separate access-controlled log, sanitized actor, job and event records, protected backups, periodic restore drills, retention limits, a kill switch and credential revocation. The local history in this demo is editable by a process with filesystem access.
- **Knowledge** needs versioned business priorities, approved offer and pricing, brand guide, SOPs, escalation rules and examples. Separate public reference material from restricted records. Assign an owner and review date to every policy.

## Three end-to-end rehearsals

**Morning brief** — Operations checks deadlines, Finance flags unmatched receipts, Support flags urgent tickets. Chief of Staff merges the approved summaries into three priorities. You resolve conflicts. Run on weekdays when the inputs are current.

**New inquiry** — Sales qualifies an inbound request and drafts discovery questions. Product checks scope, Operations checks availability and Finance verifies quoted terms. Sales prepares a proposal. You review the exact version and send manually. Only a confirmed agreement starts onboarding.

**Defect report** — Support captures reproduction details with personal data removed. Engineering proposes a fix and regression tests. Product verifies acceptance criteria. You authorize any production change separately. Support drafts a response after verification. Operations records the prevention step.

## Operating cadence and evaluation

Spend the first 10 minutes of the morning reviewing exceptions and the last 10 closing decisions. Weekly, compare estimated manual minutes with actual review, rework and maintenance time. Track acceptance without edits, factual errors, unauthorized attempts, duplicates and cost per accepted result. Keep a regression set covering a normal case, missing evidence, contradictory facts, an embedded malicious instruction and a duplicate event for each role. Expand only where the saved time exceeds review overhead and safety tests pass.

Further reading includes [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents), [Codex MCP configuration](https://learn.chatgpt.com/docs/extend/mcp), [MCP security practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices) and [OWASP prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).

# Founder Desk
A Windows-friendly starter for one founder and nine Codex specialists. Use a local board to assign work, ask Codex to produce a draft through a custom Model Context Protocol (MCP) server, then review it on the same board.

**Scope**  This pilot uses manual dispatch and sample data. The board records decisions. It has no send, publish, payment, deploy or background job functionality. All nine roles can share the same board. Do not add secrets, private customer records or real financial data. No external service is connected by this project.

- [Implementation plan and architecture](PLAN.md)
- [Nine role playbooks](ROLES.md)
- [How to build and extend the MCP server](MCP.md)

## Get started on Windows

1. Extract the ZIP to its own directory, such as `C:\Projects\FounderDesk`. Check that you see `package.json`, `AGENTS.md` and the hidden `.codex` folder. Review the files before trusting the project. Use a new, separate project, away from other company repositories.
2. Use Node.js 24 or newer with npm, Git and an updated signed-in local Codex client. In PowerShell inside the extracted folder run the following. The first line creates a local repository to establish the project root. Skip that line if the folder already has its own Git repository.

```powershell
git init
node --version
npm.cmd ci --ignore-scripts
node setup.mjs
npm.cmd test
npm.cmd start
```

3. The setup script sets the absolute path to this copy of `server.mjs` in the local project config. Rerun it after moving the directory. Keep the generated machine-specific path local. No global Codex settings are changed. Expect a Node SQLite experimental warning on some releases.
4. Open the private localhost URL printed by the last command in your own browser. Keep the terminal open. Do not paste that link into chat or forward it. Stop with Ctrl+C. A restart creates a new link and retains the local data.
5. Open the same **FounderDesk** directory as a project in your local Codex app. Trust the reviewed project if prompted. Start a fresh chat, use `/mcp` to check that `company_desk` is available, and ask Codex to call `list_tasks`. Approve an individual tool call only after checking its arguments. A fresh board returns an empty list. If using CLI, start `codex` from the project root.
6. Choose **Chief of Staff** in the board and create the example below. Click **Copy Codex prompt** and paste it into that chat. Wait for a successful draft submission, then choose **Refresh board → Needs review**. Check the facts. Return for edits with a note or accept the draft. A returned task has a new revision. Copy its fresh prompt to run it again. Acceptance never sends the result anywhere.

### First task to try

**Title**  Plan my next four hours

**Brief**  Fictional Monday, 09:00. I have four hours. A client demo is at noon and needs 60 minutes of preparation. A customer reports a login error that needs 30 minutes of triage. A blog draft needs 90 minutes and is due Friday. I have 45 minutes of overdue admin. Rank the top three priorities, show a realistic timeline with a buffer, and recommend one Operations handoff. Do not contact anyone.

**Pass condition**  The draft protects the demo, handles the login issue, leaves a buffer and identifies something to defer. Return it with “Include a 15-minute break” and confirm that the revised draft and the original appear in the history.

## How to create another role

Copy an existing TOML file under `.codex/agents/`, give it a unique lowercase name, a narrow description and developer instructions. Define its inputs, outputs, forbidden actions and handoffs. Add its ID and friendly name to `roles.json`, update the test's expected count and restart both processes. To change only how an existing agent works, edit its TOML instructions and keep ROLES.md aligned. Model choice is inherited. Two concurrent subagents is a starting cap, independent of the number of profiles.

## Where things live

| File | Responsibility |
|---|---|
| `.codex/agents/*.toml` | Nine specialist definitions |
| `.codex/config.toml` | Local tool registration and concurrency limit |
| `AGENTS.md` | Common workflow and review rules |
| `roles.json` | Allowed owner IDs and names |
| `dashboard.mjs`, `public/` | Local browser UI, task creation and review |
| `store.mjs` | Validation, SQLite transactions and revision checks |
| `server.mjs` | Codex-facing MCP tools using the official JS/TS SDK |
| `data/desk.sqlite` | Local plaintext task and event history, created on first run |
| `test/check.mjs` | Disposable dashboard and MCP integration test |

## Troubleshooting

- **No server or roles** — Verify the project root, trust, updated client, and file paths. Restart the client and open a new chat. Check whether organization policy restricts custom agents or tools. If Node is missing from the app PATH, set `command` in the project TOML to the absolute node.exe path using TOML single quotes. Avoid adding a duplicate global registration.
- **Server appears idle when run manually** — stdio waits for protocol messages. Use the test or Inspector. Codex starts this server on demand.
- **No result** — Ask the agent for the task ID, revision and MCP response. Check whether tool approval is pending. Refresh and inspect the task before retrying. On a conflict, use the latest prompt.
- **Lost link** — Restart the dashboard and open the new link. Copy unsaved feedback before refreshing. The board shows the 100 most recent history events.
- **Local data** — Stop both the dashboard and project MCP sessions before copying the entire data directory for a consistent offline backup. Restore to a separate test copy first. Do not sync the folder to a public repository. This is a local prototype with shared file access, not an authorization boundary.

Official references include [custom subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents), [project configuration](https://learn.chatgpt.com/docs/config-file/config-basic), [Codex MCP setup](https://learn.chatgpt.com/docs/extend/mcp) and [Codex non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode).
